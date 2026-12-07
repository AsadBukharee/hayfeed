from datetime import timedelta
from decimal import Decimal

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone
from django.utils.text import slugify

PROVINCES = [
    "Punjab",
    "Sindh",
    "Khyber Pakhtunkhwa",
    "Balochistan",
    "Islamabad Capital Territory",
    "Azad Kashmir",
    "Gilgit-Baltistan",
]
PROVINCE_CHOICES = [(p, p) for p in PROVINCES]

money = dict(max_digits=12, decimal_places=2)


class Timestamped(models.Model):
    created_date = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_date = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Category(Timestamped):
    name = models.CharField(max_length=120)
    name_urdu = models.CharField(max_length=120, blank=True)
    slug = models.SlugField(max_length=140, unique=True, blank=True)
    description = models.TextField(blank=True)
    image = models.CharField(max_length=500, blank=True)
    sort_order = models.IntegerField(default=0)
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ["sort_order", "name"]
        verbose_name_plural = "categories"

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name) or "category"
            slug, n = base, 2
            while Category.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug, n = f"{base}-{n}", n + 1
            self.slug = slug
        super().save(*args, **kwargs)


class SubscriptionPlan(Timestamped):
    key = models.SlugField(max_length=40, unique=True)
    name = models.CharField(max_length=80)
    description = models.CharField(max_length=300, blank=True)
    price_monthly = models.DecimalField(**money, default=0)
    price_yearly = models.DecimalField(**money, default=0)
    listing_limit = models.PositiveIntegerField(default=5)
    features = models.JSONField(default=list, blank=True)
    visibility_rank = models.PositiveIntegerField(default=1)
    trial_days = models.PositiveIntegerField(default=60)
    featured_badge = models.BooleanField(default=False)
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ["price_monthly"]

    def __str__(self):
        return self.name


class SellerProfile(Timestamped):
    class Verification(models.TextChoices):
        UNVERIFIED = "unverified"
        PENDING = "pending"
        VERIFIED = "verified"
        REJECTED = "rejected"

    class PlanStatus(models.TextChoices):
        TRIAL = "trial"
        ACTIVE = "active"
        EXPIRED = "expired"
        CANCELLED = "cancelled"

    TRIAL_PLAN = "trial"
    TRIAL_LISTING_LIMIT = 5

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="seller_profile")
    business_name = models.CharField(max_length=120)
    owner_name = models.CharField(max_length=120, blank=True)
    phone = models.CharField(max_length=24)
    whatsapp = models.CharField(max_length=24, blank=True)
    email = models.EmailField(blank=True)
    bio = models.TextField(blank=True)
    profile_image = models.CharField(max_length=500, blank=True)
    city = models.CharField(max_length=80)
    district = models.CharField(max_length=80, blank=True)
    province = models.CharField(max_length=40, choices=PROVINCE_CHOICES, default="Punjab")
    address = models.CharField(max_length=300, blank=True)
    verification_status = models.CharField(
        max_length=12, choices=Verification.choices, default=Verification.PENDING
    )
    verification_note = models.CharField(max_length=300, blank=True)
    documents = models.JSONField(default=list, blank=True)
    plan = models.CharField(max_length=40, default=TRIAL_PLAN)
    plan_status = models.CharField(max_length=10, choices=PlanStatus.choices, default=PlanStatus.TRIAL)
    trial_ends_date = models.DateField(null=True, blank=True)
    subscription_ends_date = models.DateField(null=True, blank=True)
    rating_avg = models.FloatField(default=0)
    review_count = models.PositiveIntegerField(default=0)
    export_ready = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_date"]

    def __str__(self):
        return self.business_name

    @property
    def verified(self):
        return self.verification_status == self.Verification.VERIFIED

    @property
    def plan_lapsed(self):
        today = timezone.localdate()
        if self.plan_status in (self.PlanStatus.EXPIRED, self.PlanStatus.CANCELLED):
            return True
        if self.plan_status == self.PlanStatus.TRIAL:
            return bool(self.trial_ends_date and self.trial_ends_date < today)
        return bool(self.subscription_ends_date and self.subscription_ends_date < today)

    @property
    def listing_limit(self):
        plan = SubscriptionPlan.objects.filter(key=self.plan).first()
        return plan.listing_limit if plan and plan.listing_limit else self.TRIAL_LISTING_LIMIT

    def start_trial(self):
        self.plan = self.TRIAL_PLAN
        self.plan_status = self.PlanStatus.TRIAL
        self.trial_ends_date = timezone.localdate() + timedelta(days=settings.TRIAL_DAYS)


class Listing(Timestamped):
    class Unit(models.TextChoices):
        BALE = "bale"
        KG = "kg"
        TON = "ton"

    class Status(models.TextChoices):
        PENDING = "pending"
        ACTIVE = "active"
        PAUSED = "paused"
        REJECTED = "rejected"
        SOLD_OUT = "sold_out"

    # Listings that count against the seller's plan limit.
    COUNTED_STATUSES = (Status.ACTIVE, Status.PENDING)

    seller = models.ForeignKey(SellerProfile, on_delete=models.CASCADE, related_name="listings")
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="listings")
    title = models.CharField(max_length=140)
    description = models.TextField()
    quality_details = models.TextField(blank=True)
    images = models.JSONField(default=list, blank=True)
    bale_weight_kg = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    unit = models.CharField(max_length=5, choices=Unit.choices, default=Unit.BALE)
    unit_price = models.DecimalField(**money, validators=[MinValueValidator(Decimal("0.01"))])
    quantity_available = models.PositiveIntegerField(default=0)
    min_order_quantity = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])
    city = models.CharField(max_length=80)
    district = models.CharField(max_length=80, blank=True)
    province = models.CharField(max_length=40, choices=PROVINCE_CHOICES)
    packaging_type = models.CharField(max_length=80, blank=True)
    packaging_details = models.CharField(max_length=500, blank=True)
    moisture_level = models.CharField(max_length=120, blank=True)
    delivery_available = models.BooleanField(default=False)
    transport_notes = models.CharField(max_length=500, blank=True)
    wholesale_price = models.DecimalField(**money, null=True, blank=True)
    wholesale_min_qty = models.PositiveIntegerField(null=True, blank=True)
    export_available = models.BooleanField(default=False)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING, db_index=True)
    rejection_note = models.CharField(max_length=300, blank=True)
    featured = models.BooleanField(default=False)
    views = models.PositiveIntegerField(default=0)
    rating_avg = models.FloatField(default=0)
    review_count = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-created_date"]

    def __str__(self):
        return self.title

    def price_for(self, qty):
        """Wholesale price applies once the order reaches the seller's wholesale quantity."""
        if self.wholesale_price and self.wholesale_min_qty and qty >= self.wholesale_min_qty:
            return self.wholesale_price
        return self.unit_price


class Order(Timestamped):
    class Status(models.TextChoices):
        PENDING = "pending"
        CONFIRMED = "confirmed"
        PREPARING = "preparing"
        SHIPPED = "shipped"
        DELIVERED = "delivered"
        CANCELLED = "cancelled"
        RETURN_REQUESTED = "return_requested"
        RETURNED = "returned"

    class Delivery(models.TextChoices):
        DELIVERY = "delivery"
        PICKUP = "pickup"

    class PaymentMethod(models.TextChoices):
        COD = "cod"
        BANK_TRANSFER = "bank_transfer"
        ON_PICKUP = "on_pickup"

    class PaymentStatus(models.TextChoices):
        UNPAID = "unpaid"
        PENDING = "pending"
        PAID = "paid"
        REFUNDED = "refunded"

    order_number = models.CharField(max_length=24, unique=True)
    buyer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="orders")
    buyer_name = models.CharField(max_length=80)
    buyer_phone = models.CharField(max_length=24)
    buyer_email = models.EmailField(blank=True)
    seller = models.ForeignKey(SellerProfile, on_delete=models.PROTECT, related_name="orders")
    subtotal = models.DecimalField(**money)
    delivery_charge = models.DecimalField(**money, default=0)
    total = models.DecimalField(**money)
    delivery_option = models.CharField(max_length=10, choices=Delivery.choices, default=Delivery.DELIVERY)
    delivery_address = models.CharField(max_length=300, blank=True)
    delivery_city = models.CharField(max_length=80, blank=True)
    delivery_district = models.CharField(max_length=80, blank=True)
    delivery_province = models.CharField(max_length=80, blank=True)
    delivery_notes = models.CharField(max_length=400, blank=True)
    payment_method = models.CharField(max_length=15, choices=PaymentMethod.choices, default=PaymentMethod.COD)
    payment_status = models.CharField(max_length=10, choices=PaymentStatus.choices, default=PaymentStatus.UNPAID)
    status = models.CharField(max_length=18, choices=Status.choices, default=Status.PENDING, db_index=True)
    cancel_reason = models.CharField(max_length=300, blank=True)
    return_reason = models.CharField(max_length=300, blank=True)
    status_history = models.JSONField(default=list, blank=True)

    class Meta:
        ordering = ["-created_date"]

    def __str__(self):
        return self.order_number

    def record(self, status, note=""):
        self.status = status
        self.status_history = [
            *self.status_history,
            {"status": status, "at": timezone.now().isoformat(), "note": note or ""},
        ]


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    # A deleted listing must not erase the buyer's order history, so the line keeps its own copy.
    listing = models.ForeignKey(Listing, on_delete=models.SET_NULL, null=True, related_name="order_items")
    title = models.CharField(max_length=140)
    unit = models.CharField(max_length=5)
    unit_price = models.DecimalField(**money)
    qty = models.PositiveIntegerField()
    bale_weight_kg = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    line_total = models.DecimalField(**money)

    class Meta:
        ordering = ["id"]


class Review(Timestamped):
    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name="reviews")
    seller = models.ForeignKey(SellerProfile, on_delete=models.CASCADE, related_name="reviews")
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="reviews")
    buyer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews")
    buyer_name = models.CharField(max_length=120, blank=True)
    listing_title = models.CharField(max_length=140, blank=True)
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField()
    photos = models.JSONField(default=list, blank=True)
    verified_purchase = models.BooleanField(default=True)
    hidden = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_date"]
        constraints = [
            models.UniqueConstraint(fields=["order", "listing", "buyer"], name="one_review_per_purchase")
        ]


class Inquiry(Timestamped):
    class Type(models.TextChoices):
        PRODUCT = "product"
        SAMPLE = "sample"
        EXPORT = "export"
        REPORT = "report"
        CONTACT = "contact"

    class Status(models.TextChoices):
        NEW = "new"
        RESPONDED = "responded"
        CLOSED = "closed"

    type = models.CharField(max_length=10, choices=Type.choices, default=Type.PRODUCT)
    listing = models.ForeignKey(Listing, on_delete=models.SET_NULL, null=True, blank=True, related_name="inquiries")
    listing_title = models.CharField(max_length=140, blank=True)
    seller = models.ForeignKey(
        SellerProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name="inquiries"
    )
    buyer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="inquiries"
    )
    name = models.CharField(max_length=80, blank=True)
    phone = models.CharField(max_length=24, blank=True)
    email = models.EmailField(blank=True)
    quantity = models.CharField(max_length=80, blank=True)
    destination_country = models.CharField(max_length=80, blank=True)
    message = models.TextField()
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.NEW)

    class Meta:
        ordering = ["-created_date"]
        verbose_name_plural = "inquiries"


class Subscription(Timestamped):
    class Status(models.TextChoices):
        TRIAL = "trial"
        PENDING_PAYMENT = "pending_payment"
        ACTIVE = "active"
        EXPIRED = "expired"
        CANCELLED = "cancelled"

    class Cycle(models.TextChoices):
        MONTHLY = "monthly"
        YEARLY = "yearly"

    seller = models.ForeignKey(SellerProfile, on_delete=models.CASCADE, related_name="subscriptions")
    plan = models.ForeignKey(SubscriptionPlan, on_delete=models.PROTECT, related_name="subscriptions")
    price = models.DecimalField(**money)
    billing_cycle = models.CharField(max_length=8, choices=Cycle.choices, default=Cycle.MONTHLY)
    started_date = models.DateField(null=True, blank=True)
    ends_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.PENDING_PAYMENT)
    payment_status = models.CharField(
        max_length=10, choices=Order.PaymentStatus.choices, default=Order.PaymentStatus.UNPAID
    )
    payment_method = models.CharField(max_length=40, blank=True)
    notes = models.CharField(max_length=300, blank=True)

    class Meta:
        ordering = ["-created_date"]
