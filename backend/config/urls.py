from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health(_request):
    return JsonResponse({"status": "ok"})


urlpatterns = [
    path("api/health/", health),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("market.urls")),
    # Not /admin/: the frontend owns that path for the marketplace admin screens.
    path("django-admin/", admin.site.urls),
]

if settings.DEBUG:
    # In production nginx serves /media/ straight from the shared volume.
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
