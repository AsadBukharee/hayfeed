from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core import mail
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from .models import Category, Listing, Order, SellerProfile, Subscription, SubscriptionPlan

User = get_user_model()
PASSWORD = "harvest-moon-42"


class MarketTestCase(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Wheat Straw", slug="wheat-straw")
        self.plan = SubscriptionPlan.objects.create(
            key="basic", name="Basic", price_monthly=1500, price_yearly=15000, listing_limit=2
        )
        self.admin = User.objects.create_superuser("admin@test.pk", PASSWORD)
        self.seller_user = User.objects.create_user("seller@test.pk", PASSWORD, full_name="Seller One")
        self.buyer = User.objects.create_user("buyer@test.pk", PASSWORD, full_name="Buyer One")
        self.seller = SellerProfile.objects.create(
            user=self.seller_user, business_name="Ravi Farms", phone="03001234567", city="Okara",
            province="Punjab", verification_status="verified",
            trial_ends_date=timezone.localdate() + timedelta(days=30),
        )
        self.listing = self.make_listing()

    def make_listing(self, **extra):
        values = dict(
            seller=self.seller, category=self.category, title="Clean wheat straw bales",
            description="Machine baled, dry and stored under cover.", unit="bale", unit_price=600,
            quantity_available=100, min_order_quantity=10, city="Okara", province="Punjab",
            delivery_available=True, status="active", wholesale_price=550, wholesale_min_qty=50,
        )
        values.update(extra)
        return Listing.objects.create(**values)

    def order_body(self, qty=10, **extra):
        body = dict(
            items=[{"listingId": self.listing.id, "qty": qty}], deliveryOption="delivery", paymentMethod="cod",
            contactName="Buyer One", contactPhone="03007654321", address="Chak 12", city="Sahiwal",
        )
        body.update(extra)
        return body

    def place(self, **kwargs):
        self.client.force_authenticate(self.buyer)
        return self.client.post("/api/checkout/", self.order_body(**kwargs), format="json")


class AuthTests(MarketTestCase):
    def test_register_login_and_me(self):
        response = self.client.post(
            "/api/auth/register/",
            {"email": "New@Test.pk", "password": PASSWORD, "full_name": "New Person"},
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["user"]["email"], "new@test.pk")
        self.assertEqual(response.data["user"]["role"], "user")

        login = self.client.post("/api/auth/login/", {"email": "new@test.pk", "password": PASSWORD}, format="json")
        self.assertEqual(login.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")
        self.assertEqual(self.client.get("/api/auth/me/").data["full_name"], "New Person")

    def test_register_cannot_choose_role(self):
        response = self.client.post(
            "/api/auth/register/",
            {"email": "x@test.pk", "password": PASSWORD, "full_name": "Sneaky", "role": "admin"},
            format="json",
        )
        self.assertEqual(response.data["user"]["role"], "user")

    def test_wrong_password_has_readable_message(self):
        response = self.client.post("/api/auth/login/", {"email": "buyer@test.pk", "password": "nope"}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("do not match", response.data["message"])

    def test_password_reset_round_trip(self):
        self.client.post("/api/auth/password/forgot/", {"email": "buyer@test.pk"}, format="json")
        self.assertEqual(len(mail.outbox), 1)
        token = mail.outbox[0].body.split("token=")[1].split()[0]
        response = self.client.post(
            "/api/auth/password/reset/", {"token": token, "password": "a-brand-new-pass-9"}, format="json"
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.buyer.refresh_from_db()
        self.assertTrue(self.buyer.check_password("a-brand-new-pass-9"))
        # The link is single-use.
        again = self.client.post(
            "/api/auth/password/reset/", {"token": token, "password": "another-pass-10"}, format="json"
        )
        self.assertEqual(again.status_code, 400)

    def test_forgot_password_does_not_reveal_accounts(self):
        response = self.client.post("/api/auth/password/forgot/", {"email": "nobody@test.pk"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(mail.outbox), 0)


class CatalogueTests(MarketTestCase):
    def test_search_filters_by_category_slug_and_hides_unapproved(self):
        self.make_listing(title="Pending lot of straw", status="pending")
        response = self.client.get("/api/catalog/listings/", {"category": "wheat-straw"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual([item["title"] for item in response.data["items"]], ["Clean wheat straw bales"])
        self.assertEqual(response.data["total"], 1)

    def test_listings_of_a_lapsed_seller_are_hidden(self):
        self.seller.trial_ends_date = timezone.localdate() - timedelta(days=1)
        self.seller.save()
        self.assertEqual(self.client.get("/api/catalog/listings/").data["total"], 0)
        self.assertIsNone(self.client.get(f"/api/catalog/listings/{self.listing.id}/").data["listing"])

    def test_pagination_cursor(self):
        for n in range(3):
            self.make_listing(title=f"Extra straw lot {n}")
        first = self.client.get("/api/catalog/listings/", {"limit": 2}).data
        self.assertTrue(first["has_more"])
        second = self.client.get("/api/catalog/listings/", {"limit": 2, "cursor": first["next_cursor"]}).data
        self.assertFalse(second["has_more"])
        self.assertEqual(len({i["id"] for i in first["items"] + second["items"]}), 4)

    def test_listing_page_counts_views_but_not_the_sellers_own(self):
        self.client.get(f"/api/catalog/listings/{self.listing.id}/")
        self.client.force_authenticate(self.seller_user)
        self.client.get(f"/api/catalog/listings/{self.listing.id}/")
        self.listing.refresh_from_db()
        self.assertEqual(self.listing.views, 1)

    def test_stats_are_real_counts(self):
        data = self.client.get("/api/stats/").data
        self.assertEqual((data["sellers"], data["listings"], data["orders_delivered"]), (1, 1, 0))

    def test_only_admin_edits_categories(self):
        self.client.force_authenticate(self.buyer)
        self.assertEqual(self.client.post("/api/categories/", {"name": "Hay"}, format="json").status_code, 403)
        self.client.force_authenticate(self.admin)
        created = self.client.post("/api/categories/", {"name": "Oat Hay"}, format="json")
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(created.data["slug"], "oat-hay")


class OrderTests(MarketTestCase):
    def test_order_reserves_stock_and_adds_delivery_fee(self):
        response = self.place(qty=10)
        self.assertEqual(response.status_code, 201, response.data)
        order = Order.objects.get()
        self.assertEqual(order.subtotal, 6000)
        self.assertEqual(order.total, 8500)
        self.listing.refresh_from_db()
        self.assertEqual(self.listing.quantity_available, 90)

    def test_wholesale_price_applies_from_the_wholesale_quantity(self):
        self.place(qty=50)
        self.assertEqual(Order.objects.get().subtotal, 50 * 550)

    def test_rules_reject_bad_baskets(self):
        self.assertIn("minimum order", self.place(qty=5).data["message"])
        self.assertIn("in stock", self.place(qty=500).data["message"])
        self.assertIn("delivery address", self.place(address="").data["message"])
        self.listing.delivery_available = False
        self.listing.save()
        self.assertIn("pickup only", self.place().data["message"])
        self.assertEqual(Order.objects.count(), 0)

    def test_seller_cannot_buy_own_listing(self):
        self.client.force_authenticate(self.seller_user)
        response = self.client.post("/api/checkout/", self.order_body(), format="json")
        self.assertEqual(response.status_code, 400)

    def test_selling_the_last_stock_marks_the_listing_sold_out_and_cancel_restores_it(self):
        self.place(qty=95)
        self.listing.refresh_from_db()
        self.assertEqual(self.listing.status, "sold_out")
        order = Order.objects.get()
        response = self.client.post(f"/api/orders/{order.id}/status/", {"status": "cancelled"}, format="json")
        self.assertEqual(response.status_code, 200, response.data)
        self.listing.refresh_from_db()
        self.assertEqual((self.listing.status, self.listing.quantity_available), ("active", 100))

    def test_status_flow_is_enforced_per_role(self):
        self.place()
        order = Order.objects.get()
        url = f"/api/orders/{order.id}/status/"
        # The buyer cannot confirm, and nobody can skip ahead.
        self.assertEqual(self.client.post(url, {"status": "confirmed"}, format="json").status_code, 400)
        self.client.force_authenticate(self.seller_user)
        self.assertEqual(self.client.post(url, {"status": "delivered"}, format="json").status_code, 400)
        for step in ["confirmed", "preparing", "shipped", "delivered"]:
            self.assertEqual(self.client.post(url, {"status": step}, format="json").status_code, 200)
        order.refresh_from_db()
        self.assertEqual(order.payment_status, "paid")
        self.assertEqual([h["status"] for h in order.status_history][-1], "delivered")
        # A stranger cannot touch it.
        self.client.force_authenticate(User.objects.create_user("other@test.pk", PASSWORD))
        self.assertEqual(self.client.post(url, {"status": "returned"}, format="json").status_code, 403)

    def test_orders_are_private(self):
        self.place()
        order = Order.objects.get()
        self.client.force_authenticate(User.objects.create_user("other@test.pk", PASSWORD))
        self.assertEqual(self.client.get(f"/api/orders/{order.id}/").status_code, 404)
        self.client.force_authenticate(self.seller_user)
        self.assertEqual(self.client.get(f"/api/orders/{order.id}/").status_code, 200)

    def test_review_only_after_delivery_and_only_once(self):
        self.place()
        order = Order.objects.get()
        body = {"orderId": order.id, "listingId": self.listing.id, "rating": 4, "comment": "Dry and clean."}
        self.assertEqual(self.client.post("/api/reviews/submit/", body, format="json").status_code, 400)
        order.status = "delivered"
        order.save()
        self.assertEqual(self.client.post("/api/reviews/submit/", body, format="json").status_code, 201)
        self.assertEqual(self.client.post("/api/reviews/submit/", body, format="json").status_code, 400)
        self.listing.refresh_from_db()
        self.seller.refresh_from_db()
        self.assertEqual((self.listing.rating_avg, self.seller.review_count), (4.0, 1))


class SellerTests(MarketTestCase):
    LISTING = dict(
        title="Fresh rice straw bales", description="Pressed paddy straw, stored dry in the shed.",
        unit="bale", unit_price=400, quantity_available=50, min_order_quantity=5, city="Okara", province="Punjab",
    )

    def body(self):
        return {**self.LISTING, "category_id": self.category.id}

    def test_new_profile_starts_a_trial_awaiting_verification(self):
        self.client.force_authenticate(self.buyer)
        response = self.client.put(
            "/api/seller/profile/",
            {"business_name": "Buyer Turned Seller", "phone": "03001112223", "city": "Multan"},
            format="json",
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data["plan_status"], "trial")
        self.assertEqual(response.data["verification_status"], "pending")
        self.assertFalse(response.data["verified"])

    def test_new_listing_waits_for_approval_and_respects_the_plan_limit(self):
        self.client.force_authenticate(self.seller_user)
        self.seller.plan, self.seller.plan_status = "basic", "active"
        self.seller.subscription_ends_date = timezone.localdate() + timedelta(days=10)
        self.seller.save()
        created = self.client.post("/api/seller/listings/", self.body(), format="json")
        self.assertEqual(created.status_code, 201, created.data)
        self.assertEqual(created.data["status"], "pending")
        over = self.client.post("/api/seller/listings/", self.body(), format="json")
        self.assertEqual(over.status_code, 402)

    def test_lapsed_trial_blocks_new_listings(self):
        self.seller.trial_ends_date = timezone.localdate() - timedelta(days=1)
        self.seller.save()
        self.client.force_authenticate(self.seller_user)
        self.assertEqual(self.client.post("/api/seller/listings/", self.body(), format="json").status_code, 402)

    def test_seller_cannot_self_approve_or_edit_others(self):
        pending = self.make_listing(status="pending")
        self.client.force_authenticate(self.seller_user)
        response = self.client.post(f"/api/seller/listings/{pending.id}/action/", {"action": "activate"}, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.client.patch(f"/api/listings/{pending.id}/", {"status": "active"}, format="json").status_code, 403)
        self.client.force_authenticate(self.buyer)
        self.assertEqual(
            self.client.post(f"/api/seller/listings/{self.listing.id}/", self.body(), format="json").status_code, 400
        )

    def test_plan_request_then_admin_activation(self):
        self.client.force_authenticate(self.seller_user)
        requested = self.client.post(
            "/api/seller/subscriptions/", {"planKey": "basic", "billingCycle": "yearly"}, format="json"
        )
        self.assertEqual(requested.status_code, 201, requested.data)
        self.assertEqual(requested.data["price"], 15000)
        url = f"/api/subscriptions/{requested.data['id']}/activate/"
        self.assertEqual(self.client.post(url).status_code, 403)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.post(url).status_code, 200)
        self.seller.refresh_from_db()
        self.assertEqual((self.seller.plan, self.seller.plan_status), ("basic", "active"))
        self.assertEqual(self.seller.subscription_ends_date, timezone.localdate() + timedelta(days=365))
        self.assertEqual(Subscription.objects.get().status, "active")


class InquiryAndAdminTests(MarketTestCase):
    def test_visitors_can_contact_but_listing_enquiries_need_an_account(self):
        contact = {"type": "contact", "message": "Do you deliver to Quetta?", "email": "visitor@test.pk"}
        self.assertEqual(self.client.post("/api/inquiries/send/", contact, format="json").status_code, 201)
        no_reply_to = {"type": "contact", "message": "Do you deliver to Quetta?"}
        self.assertEqual(self.client.post("/api/inquiries/send/", no_reply_to, format="json").status_code, 400)
        product = {"type": "product", "message": "Is this still available?", "listingId": self.listing.id}
        self.assertEqual(self.client.post("/api/inquiries/send/", product, format="json").status_code, 401)
        self.client.force_authenticate(self.buyer)
        sent = self.client.post("/api/inquiries/send/", product, format="json")
        self.assertEqual(sent.status_code, 201)
        self.assertEqual(sent.data["seller_user_id"], self.seller_user.id)

    def test_seller_sees_and_updates_only_their_enquiries(self):
        self.client.force_authenticate(self.buyer)
        sent = self.client.post(
            "/api/inquiries/send/",
            {"type": "product", "message": "Is this still available?", "listingId": self.listing.id},
            format="json",
        ).data
        other = User.objects.create_user("other@test.pk", PASSWORD)
        self.client.force_authenticate(other)
        self.assertEqual(self.client.patch(f"/api/inquiries/{sent['id']}/", {"status": "closed"}, format="json").status_code, 404)
        self.client.force_authenticate(self.seller_user)
        self.assertEqual(self.client.patch(f"/api/inquiries/{sent['id']}/", {"status": "responded"}, format="json").status_code, 200)

    def test_admin_only_endpoints(self):
        self.client.force_authenticate(self.buyer)
        self.assertEqual(self.client.get("/api/users/").status_code, 403)
        self.assertEqual(self.client.post(f"/api/users/{self.buyer.id}/role/", {"role": "admin"}, format="json").status_code, 403)
        self.assertEqual(
            self.client.patch(f"/api/seller-profiles/{self.seller.id}/", {"verification_status": "verified"}, format="json").status_code,
            403,
        )
        self.client.force_authenticate(self.admin)
        self.assertEqual(len(self.client.get("/api/users/").data), 3)
        self.assertEqual(self.client.post(f"/api/users/{self.admin.id}/role/", {"role": "user"}, format="json").status_code, 400)

    def test_admin_invite_sends_a_set_password_link(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post("/api/users/invite/", {"email": "invited@test.pk", "role": "user"}, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        self.assertIn("reset-password?token=", mail.outbox[0].body)
        self.assertFalse(User.objects.get(email="invited@test.pk").has_usable_password())

    def test_admin_verification_shows_on_listings(self):
        self.seller.verification_status = "pending"
        self.seller.save()
        self.client.force_authenticate(self.admin)
        self.client.patch(f"/api/seller-profiles/{self.seller.id}/", {"verification_status": "verified"}, format="json")
        self.assertTrue(self.client.get(f"/api/catalog/listings/{self.listing.id}/").data["listing"]["seller_verified"])


@override_settings(MEDIA_ROOT="/tmp/hayfeed-test-media")
class UploadTests(MarketTestCase):
    def test_rejects_non_images(self):
        from django.core.files.uploadedfile import SimpleUploadedFile

        self.client.force_authenticate(self.buyer)
        fake = SimpleUploadedFile("photo.png", b"<script>alert(1)</script>", content_type="image/png")
        self.assertEqual(self.client.post("/api/uploads/", {"file": fake}, format="multipart").status_code, 400)

    def test_accepts_png_and_renames_it(self):
        import io

        from django.core.files.uploadedfile import SimpleUploadedFile
        from PIL import Image

        buffer = io.BytesIO()
        Image.new("RGB", (4, 4), "green").save(buffer, "PNG")
        self.client.force_authenticate(self.buyer)
        upload = SimpleUploadedFile("../../evil.png", buffer.getvalue(), content_type="image/png")
        response = self.client.post("/api/uploads/", {"file": upload}, format="multipart")
        self.assertEqual(response.status_code, 201, response.data)
        self.assertRegex(response.data["file_url"], r"^/media/uploads/\d{4}/\d{2}/[0-9a-f]{32}\.png$")
