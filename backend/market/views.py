import uuid
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.files.storage import default_storage
from django.core.mail import send_mail
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from PIL import Image, UnidentifiedImageError
from rest_framework import mixins, permissions, serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.emails import send_invite
from accounts.serializers import UserSerializer
from config.exceptions import Conflict

from . import services
from .models import Category, Inquiry, Listing, Order, Review, SellerProfile, Subscription, SubscriptionPlan
from .permissions import IsAdminRole, ReadOnlyOrAdmin
from .serializers import (
    CategorySerializer,
    InquiryCreateSerializer,
    InquirySerializer,
    ListingAdminSerializer,
    ListingSearchSerializer,
    ListingSerializer,
    ListingWriteSerializer,
    OrderSerializer,
    OrderStatusSerializer,
    PlaceOrderSerializer,
    PlanSerializer,
    ReviewCreateSerializer,
    ReviewSerializer,
    SellerAdminSerializer,
    SellerPrivateSerializer,
    SellerProfileWriteSerializer,
    SellerPublicSerializer,
    SubscriptionSerializer,
)

User = get_user_model()


def is_admin(user):
    return bool(user and user.is_authenticated and user.is_admin)


def public_listings():
    """Listings a visitor may see: approved, and from a seller whose trial or plan is current."""
    today = timezone.localdate()
    current = Q(seller__plan_status=SellerProfile.PlanStatus.TRIAL) & (
        Q(seller__trial_ends_date__isnull=True) | Q(seller__trial_ends_date__gte=today)
    ) | Q(seller__plan_status=SellerProfile.PlanStatus.ACTIVE) & (
        Q(seller__subscription_ends_date__isnull=True) | Q(seller__subscription_ends_date__gte=today)
    )
    return Listing.objects.select_related("seller", "category").filter(current, status=Listing.Status.ACTIVE)


class PublicView(APIView):
    permission_classes = [permissions.AllowAny]


# ---- public catalogue ------------------------------------------------------------------------


class HomeView(PublicView):
    def get(self, request):
        return Response(
            {
                "categories": CategorySerializer(Category.objects.filter(active=True)[:12], many=True).data,
                "listings": ListingSerializer(
                    public_listings().order_by("-featured", "-created_date")[:8], many=True
                ).data,
            }
        )


class StatsView(PublicView):
    """Real marketplace numbers for the home page — never hard-coded."""

    def get(self, request):
        listings = public_listings()
        return Response(
            {
                "sellers": SellerProfile.objects.filter(
                    verification_status=SellerProfile.Verification.VERIFIED, listings__in=listings
                )
                .distinct()
                .count(),
                "listings": listings.count(),
                "provinces": listings.values("province").distinct().count(),
                "orders_delivered": Order.objects.filter(status=Order.Status.DELIVERED).count(),
            }
        )


class ConfigView(PublicView):
    def get(self, request):
        return Response({"delivery_fee": settings.DELIVERY_FEE, "trial_days": settings.TRIAL_DAYS})


class ListingSearchView(PublicView):
    SORTS = {
        "newest": ("-created_date", "-id"),
        "price_asc": ("unit_price", "-id"),
        "price_desc": ("-unit_price", "-id"),
        "rating": ("-rating_avg", "-review_count", "-id"),
    }

    def get(self, request):
        params = ListingSearchSerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        data = params.validated_data
        queryset = public_listings()

        if data.get("category"):
            category = data["category"]
            match = Q(category__slug=category)
            if category.isdigit():
                match |= Q(category_id=int(category))
            queryset = queryset.filter(match)
        if data.get("province"):
            queryset = queryset.filter(province=data["province"])
        if data.get("verifiedOnly"):
            queryset = queryset.filter(seller__verification_status=SellerProfile.Verification.VERIFIED)
        if data.get("exportOnly"):
            queryset = queryset.filter(export_available=True)
        if data.get("minPrice") is not None:
            queryset = queryset.filter(unit_price__gte=data["minPrice"])
        if data.get("maxPrice") is not None:
            queryset = queryset.filter(unit_price__lte=data["maxPrice"])
        if data.get("q"):
            q = data["q"].strip()
            queryset = queryset.filter(
                Q(title__icontains=q)
                | Q(category__name__icontains=q)
                | Q(category__name_urdu__icontains=q)
                | Q(description__icontains=q)
                | Q(seller__business_name__icontains=q)
                | Q(city__icontains=q)
                | Q(district__icontains=q)
            )

        total = queryset.count()
        offset, limit = data.get("cursor", 0), data.get("limit", 12)
        page = queryset.order_by(*self.SORTS[data.get("sort", "newest")])[offset : offset + limit]
        next_offset = offset + limit
        return Response(
            {
                "items": ListingSerializer(page, many=True).data,
                "total": total,
                "has_more": next_offset < total,
                "next_cursor": next_offset if next_offset < total else None,
            }
        )


class ListingPageView(PublicView):
    def get(self, request, pk):
        listing = Listing.objects.select_related("seller", "category").filter(pk=pk).first()
        user = request.user
        visible = listing and (
            public_listings().filter(pk=pk).exists()
            or is_admin(user)
            or (user.is_authenticated and listing.seller.user_id == user.id)
        )
        if not visible:
            return Response({"listing": None})
        if not (user.is_authenticated and listing.seller.user_id == user.id):
            services.count_view(listing)
        related = public_listings().filter(category=listing.category).exclude(pk=listing.pk)[:4]
        return Response(
            {
                "listing": ListingSerializer(listing).data,
                "seller": SellerPublicSerializer(listing.seller).data,
                "reviews": ReviewSerializer(listing.reviews.filter(hidden=False)[:12], many=True).data,
                "related": ListingSerializer(related, many=True).data,
            }
        )


class SellerPageView(PublicView):
    def get(self, request, pk):
        seller = SellerProfile.objects.filter(pk=pk).first()
        if not seller:
            return Response({"seller": None})
        return Response(
            {
                "seller": SellerPublicSerializer(seller).data,
                "listings": ListingSerializer(public_listings().filter(seller=seller)[:24], many=True).data,
                "reviews": ReviewSerializer(seller.reviews.filter(hidden=False)[:20], many=True).data,
            }
        )


# ---- buying ----------------------------------------------------------------------------------


class PlaceOrderView(APIView):
    def post(self, request):
        body = PlaceOrderSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        orders = services.place_order(request.user, body.validated_data)
        return Response(
            {
                "orders": [
                    {
                        "id": o.id,
                        "order_number": o.order_number,
                        "total": o.total,
                        "seller_name": o.seller.business_name,
                    }
                    for o in orders
                ]
            },
            status=status.HTTP_201_CREATED,
        )


class OrderStatusView(APIView):
    def post(self, request, pk):
        body = OrderStatusSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        order = services.change_order_status(
            request.user, pk, body.validated_data["status"], body.validated_data.get("note", "")
        )
        return Response(OrderSerializer(order).data)


class ReviewCreateView(APIView):
    def post(self, request):
        body = ReviewCreateSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        review = services.submit_review(request.user, body.validated_data)
        return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)


class InquiryCreateView(PublicView):
    throttle_scope = "inquiry"
    OPEN_TYPES = {Inquiry.Type.CONTACT, Inquiry.Type.EXPORT}

    def post(self, request):
        body = InquiryCreateSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        data = body.validated_data
        if not request.user.is_authenticated:
            if data["type"] not in self.OPEN_TYPES or data.get("listingId"):
                return Response(
                    {"message": "Sign in to contact a seller about a listing."},
                    status=status.HTTP_401_UNAUTHORIZED,
                )
            if not data.get("email") and not data.get("phone"):
                raise serializers.ValidationError("Leave an email address or phone number so we can reply.")
        inquiry = services.create_inquiry(request.user, data)
        return Response(InquirySerializer(inquiry).data, status=status.HTTP_201_CREATED)


class BuyerOrdersView(APIView):
    def get(self, request):
        orders = (
            Order.objects.filter(buyer=request.user).select_related("seller").prefetch_related("items")[:50]
        )
        inquiries = Inquiry.objects.filter(buyer=request.user).select_related("seller")[:30]
        return Response(
            {
                "orders": OrderSerializer(orders, many=True).data,
                "inquiries": InquirySerializer(inquiries, many=True).data,
            }
        )


# ---- selling ---------------------------------------------------------------------------------


class SellerWorkspaceView(APIView):
    def get(self, request):
        seller = services.seller_of(request.user)
        if not seller:
            return Response({"profile": None, "listings": [], "orders": [], "inquiries": [], "reviews": []})
        return Response(
            {
                "profile": SellerPrivateSerializer(seller).data,
                "listing_limit": seller.listing_limit,
                "listings": ListingSerializer(
                    seller.listings.select_related("seller", "category")[:100], many=True
                ).data,
                "orders": OrderSerializer(
                    seller.orders.select_related("seller").prefetch_related("items")[:50], many=True
                ).data,
                "inquiries": InquirySerializer(seller.inquiries.select_related("seller")[:50], many=True).data,
                "reviews": ReviewSerializer(seller.reviews.filter(hidden=False)[:20], many=True).data,
            }
        )


class SellerProfileView(APIView):
    def get(self, request):
        seller = services.seller_of(request.user)
        return Response(SellerPrivateSerializer(seller).data if seller else None)

    def put(self, request):
        seller = services.seller_of(request.user)
        body = SellerProfileWriteSerializer(seller, data=request.data)
        body.is_valid(raise_exception=True)
        data = body.validated_data
        defaults = {
            "owner_name": data.get("owner_name") or request.user.full_name,
            "whatsapp": data.get("whatsapp") or data["phone"],
            "district": data.get("district") or data["city"],
            "email": request.user.email,
        }
        if seller:
            seller = body.save(**defaults)
        else:
            seller = SellerProfile(user=request.user, **{**data, **defaults})
            seller.start_trial()
            seller.save()
        return Response(SellerPrivateSerializer(seller).data)


class SellerListingView(APIView):
    """Create a listing, or update one of the caller's own."""

    def post(self, request, pk=None):
        listing = get_object_or_404(Listing.objects.select_related("seller"), pk=pk) if pk else None
        body = ListingWriteSerializer(listing, data=request.data)
        body.is_valid(raise_exception=True)
        saved = services.save_listing(request.user, body, listing)
        return Response(ListingSerializer(saved).data, status=status.HTTP_200_OK if pk else status.HTTP_201_CREATED)


class SellerListingActionView(APIView):
    def post(self, request, pk):
        action_name = request.data.get("action")
        if action_name not in {"pause", "activate", "sold_out", "delete"}:
            raise serializers.ValidationError("Unknown listing action.")
        listing = get_object_or_404(Listing.objects.select_related("seller", "category"), pk=pk)
        result = services.listing_action(request.user, listing, action_name)
        return Response(ListingSerializer(result).data if result else {"ok": True})


class SellerSubscriptionView(APIView):
    def post(self, request):
        cycle = request.data.get("billingCycle")
        if cycle not in Subscription.Cycle.values:
            raise serializers.ValidationError("Choose monthly or yearly billing.")
        plan = SubscriptionPlan.objects.filter(key=request.data.get("planKey"), active=True).first()
        if not plan:
            return Response({"message": "Plan not found."}, status=status.HTTP_404_NOT_FOUND)
        subscription = services.request_subscription(request.user, plan, cycle)
        return Response(SubscriptionSerializer(subscription).data, status=status.HTTP_201_CREATED)


class UploadView(APIView):
    """Image upload for listing photos, profile pictures and review photos."""

    parser_classes = [MultiPartParser]
    throttle_scope = "upload"
    FORMATS = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}

    def post(self, request):
        upload = request.FILES.get("file")
        if not upload:
            raise serializers.ValidationError("Choose an image to upload.")
        if upload.size > settings.MAX_IMAGE_UPLOAD_BYTES:
            raise serializers.ValidationError("Images must be 5 MB or smaller.")
        try:
            image_format = Image.open(upload).format
        except (UnidentifiedImageError, OSError):
            image_format = None
        if image_format not in self.FORMATS:
            raise serializers.ValidationError("Upload a JPG, PNG or WebP image.")
        upload.seek(0)
        # The stored name is ours alone: nothing from the client's filename reaches the disk.
        name = Path("uploads") / timezone.now().strftime("%Y/%m") / f"{uuid.uuid4().hex}{self.FORMATS[image_format]}"
        saved = default_storage.save(str(name), upload)
        return Response({"file_url": settings.MEDIA_URL + saved}, status=status.HTTP_201_CREATED)


# ---- record endpoints used by the dashboards -------------------------------------------------


class FilteredListMixin:
    """`?field=value` equality filters from an allow-list, plus `?sort=` and `?limit=`."""

    filter_map = {}
    sort_fields = {"created_date"}
    max_limit = 300

    def filter_queryset(self, queryset):
        params = self.request.query_params
        for name, lookup in self.filter_map.items():
            if name in params:
                value = params[name]
                if value in ("true", "false"):
                    value = value == "true"
                try:
                    queryset = queryset.filter(**{lookup: value})
                except (ValueError, TypeError):
                    return queryset.none()
        sort = params.get("sort", "")
        if sort.lstrip("-") in self.sort_fields:
            queryset = queryset.order_by(sort)
        return queryset

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())
        try:
            limit = min(int(request.query_params.get("limit", 100)), self.max_limit)
        except ValueError:
            limit = 100
        return Response(self.get_serializer(queryset[: max(limit, 1)], many=True).data)


class CategoryViewSet(FilteredListMixin, viewsets.ModelViewSet):
    serializer_class = CategorySerializer
    permission_classes = [ReadOnlyOrAdmin]
    filter_map = {"active": "active"}
    sort_fields = {"sort_order", "name", "created_date"}

    def get_queryset(self):
        queryset = Category.objects.all()
        return queryset if is_admin(self.request.user) else queryset.filter(active=True)

    def perform_destroy(self, instance):
        if instance.listings.exists():
            raise Conflict("This category still has listings. Hide it instead of deleting it.")
        instance.delete()


class PlanViewSet(FilteredListMixin, mixins.UpdateModelMixin, viewsets.ReadOnlyModelViewSet):
    serializer_class = PlanSerializer
    permission_classes = [ReadOnlyOrAdmin]
    filter_map = {"active": "active", "key": "key"}
    sort_fields = {"price_monthly"}

    def get_queryset(self):
        queryset = SubscriptionPlan.objects.all()
        return queryset if is_admin(self.request.user) else queryset.filter(active=True)


class ListingViewSet(FilteredListMixin, mixins.UpdateModelMixin, viewsets.ReadOnlyModelViewSet):
    """Admins see and moderate everything; a seller sees their own (public browsing uses /listings/)."""

    filter_map = {"status": "status", "seller_user_id": "seller__user_id"}

    def get_queryset(self):
        queryset = Listing.objects.select_related("seller", "category")
        user = self.request.user
        return queryset if user.is_admin else queryset.filter(seller__user=user)

    def get_permissions(self):
        return [IsAdminRole()] if self.request.method not in permissions.SAFE_METHODS else super().get_permissions()

    def get_serializer_class(self):
        return ListingSerializer if self.request.method in permissions.SAFE_METHODS else ListingAdminSerializer

    def update(self, request, *args, **kwargs):
        listing = self.get_object()
        body = ListingAdminSerializer(listing, data=request.data, partial=True)
        body.is_valid(raise_exception=True)
        going_live = (
            body.validated_data.get("status") == Listing.Status.ACTIVE
            and listing.status not in Listing.COUNTED_STATUSES
        )
        if going_live:
            services.ensure_can_publish(listing.seller, listing)
        body.save()
        return Response(ListingSerializer(listing).data)


class SellerProfileViewSet(FilteredListMixin, mixins.UpdateModelMixin, viewsets.ReadOnlyModelViewSet):
    filter_map = {"user_id": "user_id", "verification_status": "verification_status"}

    def get_queryset(self):
        user = self.request.user
        return SellerProfile.objects.all() if user.is_admin else SellerProfile.objects.filter(user=user)

    def get_permissions(self):
        return [IsAdminRole()] if self.request.method not in permissions.SAFE_METHODS else super().get_permissions()

    def get_serializer_class(self):
        return SellerPrivateSerializer if self.request.method in permissions.SAFE_METHODS else SellerAdminSerializer

    def update(self, request, *args, **kwargs):
        seller = self.get_object()
        body = SellerAdminSerializer(seller, data=request.data, partial=True)
        body.is_valid(raise_exception=True)
        body.save()
        return Response(SellerPrivateSerializer(seller).data)


class OrderViewSet(FilteredListMixin, mixins.UpdateModelMixin, viewsets.ReadOnlyModelViewSet):
    serializer_class = OrderSerializer
    filter_map = {"status": "status", "buyer_id": "buyer_id"}

    def get_queryset(self):
        queryset = Order.objects.select_related("seller").prefetch_related("items")
        user = self.request.user
        return queryset if user.is_admin else queryset.filter(Q(buyer=user) | Q(seller__user=user))

    def get_permissions(self):
        return [IsAdminRole()] if self.request.method not in permissions.SAFE_METHODS else super().get_permissions()

    def update(self, request, *args, **kwargs):
        """Admin corrections. A status change still goes through the order rules (history, stock)."""
        order = self.get_object()
        new_status = request.data.get("status")
        if new_status and new_status != order.status:
            if new_status not in Order.Status.values:
                raise serializers.ValidationError("Unknown order status.")
            order = services.change_order_status(request.user, order.pk, new_status, "Updated by admin")
        payment = request.data.get("payment_status")
        if payment:
            if payment not in Order.PaymentStatus.values:
                raise serializers.ValidationError("Unknown payment status.")
            order.payment_status = payment
            order.save(update_fields=["payment_status", "updated_date"])
        return Response(OrderSerializer(order).data)


class InquiryViewSet(FilteredListMixin, mixins.UpdateModelMixin, viewsets.ReadOnlyModelViewSet):
    serializer_class = InquirySerializer
    filter_map = {"status": "status", "type": "type", "buyer_id": "buyer_id"}

    def get_queryset(self):
        queryset = Inquiry.objects.select_related("seller")
        user = self.request.user
        return queryset if user.is_admin else queryset.filter(Q(buyer=user) | Q(seller__user=user))

    def update(self, request, *args, **kwargs):
        inquiry = self.get_object()
        user = request.user
        if not (user.is_admin or (inquiry.seller and inquiry.seller.user_id == user.id)):
            self.permission_denied(request, message="Only the seller can update this enquiry.")
        new_status = request.data.get("status")
        if new_status not in Inquiry.Status.values:
            raise serializers.ValidationError("Unknown enquiry status.")
        inquiry.status = new_status
        inquiry.save(update_fields=["status", "updated_date"])
        return Response(InquirySerializer(inquiry).data)

    @action(detail=True, methods=["post"], permission_classes=[IsAdminRole])
    def reply(self, request, pk=None):
        inquiry = self.get_object()
        message = str(request.data.get("message", "")).strip()
        if len(message) < 2 or len(message) > 2000:
            raise serializers.ValidationError("Write a reply of up to 2000 characters.")
        if not inquiry.email:
            raise Conflict("This enquiry has no email address to reply to.")
        try:
            send_mail("Re: your message to hayfeed.pk", message, settings.DEFAULT_FROM_EMAIL, [inquiry.email])
        except Exception:
            raise Conflict("The email could not be sent. Check the mail settings and try again.")
        inquiry.status = Inquiry.Status.RESPONDED
        inquiry.save(update_fields=["status", "updated_date"])
        return Response({"ok": True})


class ReviewViewSet(FilteredListMixin, viewsets.ReadOnlyModelViewSet):
    serializer_class = ReviewSerializer
    filter_map = {"order_id": "order_id", "listing_id": "listing_id", "buyer_id": "buyer_id"}

    def get_queryset(self):
        user = self.request.user
        return Review.objects.all() if user.is_admin else Review.objects.filter(buyer=user)


class SubscriptionViewSet(FilteredListMixin, viewsets.ReadOnlyModelViewSet):
    serializer_class = SubscriptionSerializer
    filter_map = {"status": "status"}

    def get_queryset(self):
        queryset = Subscription.objects.select_related("seller", "plan")
        user = self.request.user
        return queryset if user.is_admin else queryset.filter(seller__user=user)

    @action(detail=True, methods=["post"], permission_classes=[IsAdminRole])
    def activate(self, request, pk=None):
        return Response(SubscriptionSerializer(services.activate_subscription(self.get_object())).data)

    @action(detail=True, methods=["post"], permission_classes=[IsAdminRole])
    def cancel(self, request, pk=None):
        return Response(SubscriptionSerializer(services.cancel_subscription(self.get_object())).data)


class UserViewSet(FilteredListMixin, viewsets.ReadOnlyModelViewSet):
    serializer_class = UserSerializer
    permission_classes = [IsAdminRole]
    queryset = User.objects.all()

    @action(detail=False, methods=["post"])
    def invite(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        role = request.data.get("role")
        serializers.EmailField().run_validation(email)
        if role not in User.Role.values:
            raise serializers.ValidationError("Choose a role for the invite.")
        if User.objects.filter(email=email).exists():
            raise Conflict("Someone with this email already has an account.")
        user = User.objects.create_user(email=email, role=role)
        if not send_invite(user, request.user):
            user.delete()
            raise Conflict("The invite email could not be sent. Check the mail settings and try again.")
        return Response({"ok": True}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def role(self, request, pk=None):
        target = self.get_object()
        role = request.data.get("role")
        if role not in User.Role.values:
            raise serializers.ValidationError("Unknown role.")
        if target.pk == request.user.pk:
            raise Conflict("You can't change your own role.")
        target.role = role
        target.save(update_fields=["role"])
        return Response(UserSerializer(target).data)
