from django.contrib import admin

from .models import Category, Inquiry, Listing, Order, OrderItem, Review, SellerProfile, Subscription, SubscriptionPlan


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "slug", "sort_order", "active"]
    prepopulated_fields = {"slug": ("name",)}


@admin.register(SubscriptionPlan)
class PlanAdmin(admin.ModelAdmin):
    list_display = ["name", "key", "price_monthly", "price_yearly", "listing_limit", "active"]


@admin.register(SellerProfile)
class SellerAdmin(admin.ModelAdmin):
    list_display = ["business_name", "city", "verification_status", "plan", "plan_status"]
    list_filter = ["verification_status", "plan_status", "province"]
    search_fields = ["business_name", "phone", "user__email"]


@admin.register(Listing)
class ListingAdmin(admin.ModelAdmin):
    list_display = ["title", "seller", "category", "unit_price", "quantity_available", "status"]
    list_filter = ["status", "category", "province"]
    search_fields = ["title", "seller__business_name"]


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ["order_number", "buyer_name", "seller", "total", "status", "payment_status", "created_date"]
    list_filter = ["status", "payment_status"]
    search_fields = ["order_number", "buyer_name", "buyer_phone"]
    inlines = [OrderItemInline]


admin.site.register([Review, Inquiry, Subscription])
