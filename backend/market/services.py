"""Marketplace rules: ordering, order status moves, reviews, plans. Views stay thin."""
import secrets
from collections import OrderedDict
from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.db import transaction
from django.db.models import Avg, Count, F
from django.utils import timezone
from rest_framework.exceptions import NotFound, PermissionDenied

from config.exceptions import Conflict, PaymentRequired

from .models import Inquiry, Listing, Order, OrderItem, Review, SellerProfile, Subscription

S = Order.Status

# Who may move an order from one status to which next ones.
SELLER_MOVES = {
    S.PENDING: {S.CONFIRMED, S.CANCELLED},
    S.CONFIRMED: {S.PREPARING, S.CANCELLED},
    S.PREPARING: {S.SHIPPED},
    S.SHIPPED: {S.DELIVERED},
    S.RETURN_REQUESTED: {S.RETURNED, S.DELIVERED},
}
BUYER_MOVES = {
    S.PENDING: {S.CANCELLED},
    S.CONFIRMED: {S.CANCELLED},
    S.DELIVERED: {S.RETURN_REQUESTED},
}
# Statuses in which the ordered stock is no longer held for the buyer.
STOCK_RELEASED = {S.CANCELLED, S.RETURNED}


def _order_number():
    stamp = timezone.localdate().strftime("%y%m%d")
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    return f"HAY-{stamp}-{''.join(secrets.choice(alphabet) for _ in range(5))}"


def _unit_word(listing, qty):
    return listing.unit if listing.unit == "kg" or qty == 1 else f"{listing.unit}s"


@transaction.atomic
def place_order(user, data):
    """Create one order per seller from a basket, reserving stock under row locks."""
    wanted = OrderedDict()
    for line in data["items"]:
        wanted[line["listingId"]] = wanted.get(line["listingId"], 0) + line["qty"]

    listings = {
        l.id: l
        for l in Listing.objects.select_for_update().select_related("seller").filter(id__in=wanted.keys())
    }
    delivery = data["deliveryOption"] == Order.Delivery.DELIVERY
    groups = OrderedDict()

    for listing_id, qty in wanted.items():
        listing = listings.get(listing_id)
        if not listing:
            raise Conflict("A product in your basket is no longer available. Remove it and try again.")
        if listing.status != Listing.Status.ACTIVE:
            raise Conflict(f'"{listing.title}" is not available right now.')
        if listing.seller.user_id == user.id:
            raise Conflict(f'"{listing.title}" is your own listing — you cannot order it.')
        if qty < listing.min_order_quantity:
            raise Conflict(
                f'"{listing.title}" has a minimum order of {listing.min_order_quantity} '
                f"{_unit_word(listing, listing.min_order_quantity)}."
            )
        if qty > listing.quantity_available:
            raise Conflict(
                f'Only {listing.quantity_available} {_unit_word(listing, listing.quantity_available)} '
                f'of "{listing.title}" are in stock.'
            )
        if delivery and not listing.delivery_available:
            raise Conflict(f'"{listing.title}" is pickup only — the seller does not arrange delivery.')
        groups.setdefault(listing.seller_id, []).append((listing, qty))

    created = []
    for lines in groups.values():
        seller = lines[0][0].seller
        priced = [(listing, qty, listing.price_for(qty)) for listing, qty in lines]
        subtotal = sum((price * qty for _, qty, price in priced), Decimal("0"))
        delivery_charge = Decimal(settings.DELIVERY_FEE) if delivery else Decimal("0")

        order = Order(
            order_number=_order_number(),
            buyer=user,
            buyer_name=data["contactName"],
            buyer_phone=data["contactPhone"],
            buyer_email=user.email,
            seller=seller,
            subtotal=subtotal,
            delivery_charge=delivery_charge,
            total=subtotal + delivery_charge,
            delivery_option=data["deliveryOption"],
            delivery_address=data.get("address", "") if delivery else "",
            delivery_city=data.get("city", "") if delivery else "",
            delivery_district=data.get("district", "") if delivery else "",
            delivery_province=data.get("province", "") if delivery else "",
            delivery_notes=data.get("notes", ""),
            payment_method=data["paymentMethod"],
        )
        order.record(S.PENDING, "Order placed")
        order.save()

        for listing, qty, price in priced:
            OrderItem.objects.create(
                order=order,
                listing=listing,
                title=listing.title,
                unit=listing.unit,
                unit_price=price,
                qty=qty,
                bale_weight_kg=listing.bale_weight_kg,
                line_total=price * qty,
            )
            listing.quantity_available -= qty
            if listing.quantity_available < listing.min_order_quantity:
                listing.status = Listing.Status.SOLD_OUT
            listing.save(update_fields=["quantity_available", "status", "updated_date"])
        created.append(order)

    if not user.phone:
        user.phone = data["contactPhone"]
        user.save(update_fields=["phone"])
    return created


def _restock(order):
    for item in order.items.select_related("listing"):
        if not item.listing_id:
            continue
        listing = Listing.objects.select_for_update().get(pk=item.listing_id)
        listing.quantity_available += item.qty
        if listing.status == Listing.Status.SOLD_OUT and listing.quantity_available >= listing.min_order_quantity:
            listing.status = Listing.Status.ACTIVE
        listing.save(update_fields=["quantity_available", "status", "updated_date"])


@transaction.atomic
def change_order_status(user, order_id, status, note=""):
    try:
        order = Order.objects.select_for_update().select_related("seller").get(pk=order_id)
    except Order.DoesNotExist:
        raise NotFound("This order could not be found.")

    is_buyer = order.buyer_id == user.id
    is_seller = order.seller.user_id == user.id
    if not (user.is_admin or is_buyer or is_seller):
        raise PermissionDenied("This is not your order.")
    if status == order.status:
        return order

    if not user.is_admin:
        allowed = set()
        if is_seller:
            allowed |= SELLER_MOVES.get(order.status, set())
        if is_buyer:
            allowed |= BUYER_MOVES.get(order.status, set())
        if status not in allowed:
            if status == S.CANCELLED:
                raise Conflict("This order has already moved on and can no longer be cancelled.")
            raise Conflict(f"This order cannot be marked {status.replace('_', ' ')} from its current status.")

    was_released = order.status in STOCK_RELEASED
    order.record(status, note)
    if status == S.CANCELLED:
        order.cancel_reason = note or ""
    elif status == S.RETURN_REQUESTED:
        order.return_reason = note or ""
    elif status == S.DELIVERED and order.payment_status == Order.PaymentStatus.UNPAID:
        order.payment_status = Order.PaymentStatus.PAID
    elif status == S.RETURNED and order.payment_status == Order.PaymentStatus.PAID:
        order.payment_status = Order.PaymentStatus.REFUNDED
    order.save()

    if status in STOCK_RELEASED and not was_released:
        _restock(order)
    return order


def _refresh_ratings(listing, seller):
    for target, reviews in (
        (listing, Review.objects.filter(listing=listing, hidden=False)),
        (seller, Review.objects.filter(seller=seller, hidden=False)),
    ):
        stats = reviews.aggregate(avg=Avg("rating"), n=Count("id"))
        target.rating_avg = round(stats["avg"] or 0, 1)
        target.review_count = stats["n"]
        target.save(update_fields=["rating_avg", "review_count"])


@transaction.atomic
def submit_review(user, data):
    order = Order.objects.select_related("seller").filter(pk=data["orderId"]).first()
    if not order or order.buyer_id != user.id:
        raise PermissionDenied("Only the buyer can review this order.")
    if order.status != S.DELIVERED:
        raise Conflict("You can review once the order is delivered.")
    item = order.items.filter(listing_id=data["listingId"]).select_related("listing").first()
    if not item or not item.listing:
        raise Conflict("That product is not part of this order.")
    if Review.objects.filter(order=order, listing=item.listing, buyer=user).exists():
        raise Conflict("You have already reviewed this purchase.")

    review = Review.objects.create(
        listing=item.listing,
        seller=order.seller,
        order=order,
        buyer=user,
        buyer_name=user.full_name or "Verified buyer",
        listing_title=item.title,
        rating=data["rating"],
        comment=data["comment"],
        photos=data.get("photos", []),
    )
    _refresh_ratings(item.listing, order.seller)
    return review


def create_inquiry(user, data):
    """Contact and export enquiries are open to visitors; anything about a listing needs an account."""
    listing = None
    if data.get("listingId"):
        listing = Listing.objects.select_related("seller").filter(pk=data["listingId"]).first()
    signed_in = bool(user and user.is_authenticated)
    return Inquiry.objects.create(
        type=data["type"],
        listing=listing,
        listing_title=listing.title if listing else "",
        seller=listing.seller if listing else None,
        buyer=user if signed_in else None,
        name=data.get("name") or (user.full_name if signed_in else ""),
        phone=data.get("phone") or (user.phone if signed_in else ""),
        email=user.email if signed_in else data.get("email", ""),
        quantity=data.get("quantity", ""),
        destination_country=data.get("destinationCountry", ""),
        message=data["message"],
    )


# ---- sellers ---------------------------------------------------------------------------------


def seller_of(user):
    return SellerProfile.objects.filter(user=user).first()


def _counted(seller, exclude=None):
    queryset = seller.listings.filter(status__in=Listing.COUNTED_STATUSES)
    return (queryset.exclude(pk=exclude.pk) if exclude else queryset).count()


def ensure_can_publish(seller, listing=None):
    """A listing may go (or stay) live only on a current plan and within its listing limit."""
    if seller.plan_lapsed:
        raise PaymentRequired("Your free trial has ended. Choose a plan to publish listings.")
    limit = seller.listing_limit
    if _counted(seller, exclude=listing) >= limit:
        raise PaymentRequired(f"Your {seller.plan} plan allows {limit} live listings. Upgrade to add more.")


@transaction.atomic
def save_listing(user, serializer, listing=None):
    seller = seller_of(user)
    if not seller:
        raise Conflict("Please complete your seller profile first.")
    if listing is None:
        ensure_can_publish(seller)
        return serializer.save(seller=seller, status=Listing.Status.PENDING)
    if listing.seller_id != seller.id:
        raise PermissionDenied("This is not your listing.")
    updated = serializer.save()
    # Restocking a sold-out lot puts it back on the floor without another approval round.
    if updated.status == Listing.Status.SOLD_OUT and updated.quantity_available >= updated.min_order_quantity:
        ensure_can_publish(seller, updated)
        updated.status = Listing.Status.ACTIVE
        updated.save(update_fields=["status"])
    return updated


@transaction.atomic
def listing_action(user, listing, action):
    if listing.seller.user_id != user.id and not user.is_admin:
        raise PermissionDenied("This is not your listing.")
    if action == "delete":
        listing.delete()
        return None
    if action == "activate":
        if listing.status in (Listing.Status.PENDING, Listing.Status.REJECTED) and not user.is_admin:
            raise Conflict("This listing is waiting for approval by our team before it can go live.")
        if listing.quantity_available < listing.min_order_quantity:
            raise Conflict("Add stock before putting this listing back on the floor.")
        if listing.status not in Listing.COUNTED_STATUSES:
            ensure_can_publish(listing.seller, listing)
        listing.status = Listing.Status.ACTIVE
    elif action == "pause":
        listing.status = Listing.Status.PAUSED
    else:
        listing.status = Listing.Status.SOLD_OUT
    listing.save(update_fields=["status", "updated_date"])
    return listing


def _period_end(start, cycle):
    return start + timedelta(days=365 if cycle == Subscription.Cycle.YEARLY else 30)


def request_subscription(user, plan, cycle):
    seller = seller_of(user)
    if not seller:
        raise Conflict("Create your seller profile first.")
    pending = seller.subscriptions.filter(status=Subscription.Status.PENDING_PAYMENT)
    # Asking again replaces the earlier unpaid request instead of stacking duplicates for the admin.
    pending.update(status=Subscription.Status.CANCELLED)
    return Subscription.objects.create(
        seller=seller,
        plan=plan,
        price=plan.price_yearly if cycle == Subscription.Cycle.YEARLY else plan.price_monthly,
        billing_cycle=cycle,
        notes="Requested from the plans page — pay offline, admin activates",
    )


@transaction.atomic
def activate_subscription(subscription):
    """The paid period starts on the day the payment is confirmed, not the day it was requested."""
    today = timezone.localdate()
    seller = subscription.seller
    seller.subscriptions.filter(status=Subscription.Status.ACTIVE).exclude(pk=subscription.pk).update(
        status=Subscription.Status.EXPIRED
    )
    subscription.started_date = today
    subscription.ends_date = _period_end(today, subscription.billing_cycle)
    subscription.status = Subscription.Status.ACTIVE
    subscription.payment_status = Order.PaymentStatus.PAID
    subscription.save()
    seller.plan = subscription.plan.key
    seller.plan_status = SellerProfile.PlanStatus.ACTIVE
    seller.subscription_ends_date = subscription.ends_date
    seller.save(update_fields=["plan", "plan_status", "subscription_ends_date", "updated_date"])
    return subscription


@transaction.atomic
def cancel_subscription(subscription):
    was_active = subscription.status == Subscription.Status.ACTIVE
    subscription.status = Subscription.Status.CANCELLED
    subscription.save(update_fields=["status", "updated_date"])
    if was_active:
        seller = subscription.seller
        seller.plan_status = SellerProfile.PlanStatus.CANCELLED
        seller.save(update_fields=["plan_status", "updated_date"])
    return subscription


def count_view(listing):
    Listing.objects.filter(pk=listing.pk).update(views=F("views") + 1)
