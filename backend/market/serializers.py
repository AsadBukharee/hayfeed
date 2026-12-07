"""Read serializers keep the flat field names the frontend already uses
(`seller_name`, `category_id`, `created_date`…) on top of a normalised schema."""
from rest_framework import serializers

from .models import (
    PROVINCES,
    Category,
    Inquiry,
    Listing,
    Order,
    OrderItem,
    Review,
    SellerProfile,
    Subscription,
    SubscriptionPlan,
)


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name", "name_urdu", "slug", "description", "image", "sort_order", "active", "created_date"]
        read_only_fields = ["id", "created_date"]
        extra_kwargs = {"slug": {"required": False, "allow_blank": True}}


class PlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubscriptionPlan
        fields = [
            "id", "key", "name", "description", "price_monthly", "price_yearly", "listing_limit",
            "features", "visibility_rank", "trial_days", "featured_badge", "active",
        ]
        read_only_fields = ["id", "key"]


class SellerPublicSerializer(serializers.ModelSerializer):
    """What any visitor may see about a seller."""

    user_id = serializers.IntegerField(read_only=True)
    verified = serializers.BooleanField(read_only=True)

    class Meta:
        model = SellerProfile
        fields = [
            "id", "user_id", "business_name", "owner_name", "phone", "whatsapp", "bio", "profile_image",
            "city", "district", "province", "verification_status", "verified", "plan",
            "rating_avg", "review_count", "export_ready", "created_date",
        ]


class SellerPrivateSerializer(SellerPublicSerializer):
    """The seller's own view (and the admin's): adds contact, plan and verification details."""

    class Meta(SellerPublicSerializer.Meta):
        fields = SellerPublicSerializer.Meta.fields + [
            "email", "address", "verification_note", "plan_status", "trial_ends_date", "subscription_ends_date",
        ]


class SellerProfileWriteSerializer(serializers.ModelSerializer):
    phone = serializers.CharField(min_length=7, max_length=24)
    province = serializers.ChoiceField(choices=PROVINCES, required=False)

    class Meta:
        model = SellerProfile
        fields = [
            "business_name", "owner_name", "phone", "whatsapp", "city", "district", "province",
            "address", "bio", "profile_image", "export_ready",
        ]
        extra_kwargs = {"business_name": {"min_length": 2}, "city": {"min_length": 2}}


class SellerAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = SellerProfile
        fields = ["verification_status", "verification_note", "plan", "plan_status", "subscription_ends_date"]


class ListingSerializer(serializers.ModelSerializer):
    category_id = serializers.IntegerField(read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    seller_profile_id = serializers.IntegerField(source="seller_id", read_only=True)
    seller_user_id = serializers.IntegerField(source="seller.user_id", read_only=True)
    seller_name = serializers.CharField(source="seller.business_name", read_only=True)
    seller_phone = serializers.CharField(source="seller.phone", read_only=True)
    seller_whatsapp = serializers.SerializerMethodField()
    seller_verified = serializers.BooleanField(source="seller.verified", read_only=True)

    class Meta:
        model = Listing
        fields = [
            "id", "title", "category_id", "category_name", "category_slug", "description", "quality_details",
            "images", "bale_weight_kg", "unit", "unit_price", "quantity_available", "min_order_quantity",
            "city", "district", "province", "packaging_type", "packaging_details", "moisture_level",
            "delivery_available", "transport_notes", "wholesale_price", "wholesale_min_qty", "export_available",
            "seller_profile_id", "seller_user_id", "seller_name", "seller_phone", "seller_whatsapp",
            "seller_verified", "status", "rejection_note", "featured", "views", "rating_avg", "review_count",
            "created_date",
        ]

    def get_seller_whatsapp(self, listing):
        return listing.seller.whatsapp or listing.seller.phone


class ListingWriteSerializer(serializers.ModelSerializer):
    category_id = serializers.PrimaryKeyRelatedField(source="category", queryset=Category.objects.filter(active=True))
    title = serializers.CharField(min_length=5, max_length=140)
    description = serializers.CharField(min_length=20, max_length=4000)
    images = serializers.ListField(child=serializers.CharField(max_length=600), max_length=6, required=False)
    province = serializers.ChoiceField(choices=PROVINCES)

    class Meta:
        model = Listing
        fields = [
            "title", "category_id", "description", "quality_details", "images", "bale_weight_kg", "unit",
            "unit_price", "quantity_available", "min_order_quantity", "city", "district", "province",
            "packaging_type", "packaging_details", "moisture_level", "delivery_available", "transport_notes",
            "wholesale_price", "wholesale_min_qty", "export_available",
        ]

    def validate(self, attrs):
        price, wholesale = attrs.get("unit_price"), attrs.get("wholesale_price")
        if wholesale and price and wholesale >= price:
            raise serializers.ValidationError("The wholesale price must be lower than the regular price.")
        if wholesale and not attrs.get("wholesale_min_qty"):
            raise serializers.ValidationError("Set the quantity from which the wholesale price applies.")
        return attrs


class ListingAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Listing
        fields = ["status", "rejection_note", "featured"]


class OrderItemSerializer(serializers.ModelSerializer):
    listing_id = serializers.IntegerField(read_only=True)

    class Meta:
        model = OrderItem
        fields = ["listing_id", "title", "unit", "unit_price", "qty", "bale_weight_kg", "line_total"]


class OrderSerializer(serializers.ModelSerializer):
    buyer_id = serializers.IntegerField(read_only=True)
    seller_profile_id = serializers.IntegerField(source="seller_id", read_only=True)
    seller_user_id = serializers.IntegerField(source="seller.user_id", read_only=True)
    seller_name = serializers.CharField(source="seller.business_name", read_only=True)
    seller_phone = serializers.CharField(source="seller.phone", read_only=True)
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "order_number", "buyer_id", "buyer_name", "buyer_phone", "buyer_email", "seller_user_id",
            "seller_profile_id", "seller_name", "seller_phone", "items", "subtotal", "delivery_charge", "total",
            "delivery_option", "delivery_address", "delivery_city", "delivery_district", "delivery_province",
            "delivery_notes", "payment_method", "payment_status", "status", "cancel_reason", "return_reason",
            "status_history", "created_date",
        ]


class ReviewSerializer(serializers.ModelSerializer):
    listing_id = serializers.IntegerField(read_only=True)
    order_id = serializers.IntegerField(read_only=True)
    buyer_id = serializers.IntegerField(read_only=True)
    seller_profile_id = serializers.IntegerField(source="seller_id", read_only=True)

    class Meta:
        model = Review
        fields = [
            "id", "listing_id", "listing_title", "seller_profile_id", "order_id", "buyer_id", "buyer_name",
            "rating", "comment", "photos", "verified_purchase", "hidden", "created_date",
        ]


class InquirySerializer(serializers.ModelSerializer):
    listing_id = serializers.IntegerField(read_only=True)
    buyer_id = serializers.IntegerField(read_only=True)
    seller_profile_id = serializers.IntegerField(source="seller_id", read_only=True)
    seller_user_id = serializers.IntegerField(source="seller.user_id", read_only=True, default=None)
    seller_name = serializers.CharField(source="seller.business_name", read_only=True, default="")

    class Meta:
        model = Inquiry
        fields = [
            "id", "type", "listing_id", "listing_title", "seller_profile_id", "seller_user_id", "seller_name",
            "buyer_id", "name", "phone", "email", "quantity", "destination_country", "message", "status",
            "created_date",
        ]


class SubscriptionSerializer(serializers.ModelSerializer):
    seller_profile_id = serializers.IntegerField(source="seller_id", read_only=True)
    seller_user_id = serializers.IntegerField(source="seller.user_id", read_only=True)
    seller_name = serializers.CharField(source="seller.business_name", read_only=True)
    plan_key = serializers.CharField(source="plan.key", read_only=True)
    plan_name = serializers.CharField(source="plan.name", read_only=True)

    class Meta:
        model = Subscription
        fields = [
            "id", "seller_user_id", "seller_profile_id", "seller_name", "plan_key", "plan_name", "price",
            "billing_cycle", "started_date", "ends_date", "status", "payment_status", "payment_method", "notes",
            "created_date",
        ]


# ---- request bodies --------------------------------------------------------------------------


class ListingSearchSerializer(serializers.Serializer):
    q = serializers.CharField(max_length=120, required=False, allow_blank=True)
    category = serializers.CharField(max_length=140, required=False, allow_blank=True)
    province = serializers.CharField(max_length=80, required=False, allow_blank=True)
    sort = serializers.ChoiceField(choices=["newest", "price_asc", "price_desc", "rating"], required=False)
    verifiedOnly = serializers.BooleanField(required=False)
    exportOnly = serializers.BooleanField(required=False)
    minPrice = serializers.DecimalField(max_digits=12, decimal_places=2, required=False)
    maxPrice = serializers.DecimalField(max_digits=12, decimal_places=2, required=False)
    limit = serializers.IntegerField(min_value=1, max_value=48, required=False)
    cursor = serializers.IntegerField(min_value=0, required=False)


class CartLineSerializer(serializers.Serializer):
    listingId = serializers.IntegerField()
    qty = serializers.IntegerField(min_value=1, max_value=100000)


class PlaceOrderSerializer(serializers.Serializer):
    items = CartLineSerializer(many=True, allow_empty=False, max_length=30)
    deliveryOption = serializers.ChoiceField(choices=Order.Delivery.values)
    paymentMethod = serializers.ChoiceField(choices=Order.PaymentMethod.values)
    contactName = serializers.CharField(min_length=2, max_length=80)
    contactPhone = serializers.CharField(min_length=7, max_length=24)
    address = serializers.CharField(max_length=300, required=False, allow_blank=True)
    city = serializers.CharField(max_length=80, required=False, allow_blank=True)
    district = serializers.CharField(max_length=80, required=False, allow_blank=True)
    province = serializers.CharField(max_length=80, required=False, allow_blank=True)
    notes = serializers.CharField(max_length=400, required=False, allow_blank=True)

    def validate(self, attrs):
        if attrs["deliveryOption"] == Order.Delivery.DELIVERY:
            if not attrs.get("address") or not attrs.get("city"):
                raise serializers.ValidationError("Add a delivery address and city so the seller knows where to deliver.")
            if attrs["paymentMethod"] == Order.PaymentMethod.ON_PICKUP:
                raise serializers.ValidationError("Pay at pickup is only available when you collect the order yourself.")
        elif attrs["paymentMethod"] == Order.PaymentMethod.COD:
            raise serializers.ValidationError("Cash on delivery is only available for delivered orders.")
        return attrs


class OrderStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=[s for s in Order.Status.values if s != Order.Status.PENDING])
    note = serializers.CharField(max_length=300, required=False, allow_blank=True)


class ReviewCreateSerializer(serializers.Serializer):
    orderId = serializers.IntegerField()
    listingId = serializers.IntegerField()
    rating = serializers.IntegerField(min_value=1, max_value=5)
    comment = serializers.CharField(min_length=3, max_length=1200)
    photos = serializers.ListField(child=serializers.CharField(max_length=600), max_length=4, required=False)


class InquiryCreateSerializer(serializers.Serializer):
    type = serializers.ChoiceField(choices=Inquiry.Type.values)
    listingId = serializers.IntegerField(required=False, allow_null=True)
    message = serializers.CharField(min_length=5, max_length=1500)
    quantity = serializers.CharField(max_length=80, required=False, allow_blank=True)
    destinationCountry = serializers.CharField(max_length=80, required=False, allow_blank=True)
    phone = serializers.CharField(max_length=24, required=False, allow_blank=True)
    name = serializers.CharField(max_length=80, required=False, allow_blank=True)
    email = serializers.EmailField(max_length=120, required=False, allow_blank=True)
