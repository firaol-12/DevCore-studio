from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("api/auth/", include("accounts.urls.auth")),
    path("api/admin/", include("accounts.urls.admin")),
    path("api/public/", include("accounts.urls.public")),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
]

handler404 = "backend.exceptions.handler404"
handler500 = "backend.exceptions.handler500"
