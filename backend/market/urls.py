from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register("categories", views.CategoryViewSet, basename="category")
router.register("plans", views.PlanViewSet, basename="plan")
router.register("listings", views.ListingViewSet, basename="listing")
router.register("seller-profiles", views.SellerProfileViewSet, basename="seller-profile")
router.register("orders", views.OrderViewSet, basename="order")
router.register("inquiries", views.InquiryViewSet, basename="inquiry")
router.register("reviews", views.ReviewViewSet, basename="review")
router.register("subscriptions", views.SubscriptionViewSet, basename="subscription")
router.register("users", views.UserViewSet, basename="user")

urlpatterns = [
    # Public catalogue
    path("home/", views.HomeView.as_view()),
    path("stats/", views.StatsView.as_view()),
    path("config/", views.ConfigView.as_view()),
    path("catalog/listings/", views.ListingSearchView.as_view()),
    path("catalog/listings/<int:pk>/", views.ListingPageView.as_view()),
    path("catalog/sellers/<int:pk>/", views.SellerPageView.as_view()),
    # Buying
    path("checkout/", views.PlaceOrderView.as_view()),
    path("orders/<int:pk>/status/", views.OrderStatusView.as_view()),
    path("reviews/submit/", views.ReviewCreateView.as_view()),
    path("inquiries/send/", views.InquiryCreateView.as_view()),
    path("me/orders/", views.BuyerOrdersView.as_view()),
    # Selling
    path("seller/workspace/", views.SellerWorkspaceView.as_view()),
    path("seller/profile/", views.SellerProfileView.as_view()),
    path("seller/listings/", views.SellerListingView.as_view()),
    path("seller/listings/<int:pk>/", views.SellerListingView.as_view()),
    path("seller/listings/<int:pk>/action/", views.SellerListingActionView.as_view()),
    path("seller/subscriptions/", views.SellerSubscriptionView.as_view()),
    path("uploads/", views.UploadView.as_view()),
    # Records (dashboards and admin)
    path("", include(router.urls)),
]
