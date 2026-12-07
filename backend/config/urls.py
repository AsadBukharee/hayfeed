from django.conf import settings
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path, re_path
from django.views.static import serve


def health(_request):
    return JsonResponse({"status": "ok"})


urlpatterns = [
    path("api/health/", health),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("market.urls")),
    # Not /admin/: the frontend owns that path for the marketplace admin screens.
    path("django-admin/", admin.site.urls),
    # Uploaded photos. Django serves them itself so the backend works on its own,
    # whatever sits in front of it.
    re_path(r"^media/(?P<path>.*)$", serve, {"document_root": settings.MEDIA_ROOT}),
]
