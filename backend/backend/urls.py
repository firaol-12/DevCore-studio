from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from chatbot import urls as chatbot_urls

urlpatterns = [
    path("api/auth/", include("accounts.urls.auth")),
    path("api/admin/", include("accounts.urls.admin")),
    path("api/admin/", include("profiles.urls.admin")),
    path("api/admin/", include("projects.urls.admin")),
    path("api/admin/", include("content.urls.admin")),
    path("api/public/", include("accounts.urls.public")),
    path("api/public/", include("profiles.urls.public")),
    path("api/public/", include("projects.urls.public")),
    path("api/public/", include("content.urls.public")),
    path("api/chat/", include(chatbot_urls.public_urlpatterns)),
    path("api/admin/", include(chatbot_urls.admin_urlpatterns)),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
]

if settings.MEDIA_STORAGE == "filesystem":
    # No-op unless DEBUG is on; production media is served by S3/Cloudinary.
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

handler404 = "backend.exceptions.handler404"
handler500 = "backend.exceptions.handler500"
