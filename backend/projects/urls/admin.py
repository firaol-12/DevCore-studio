from django.urls import path
from rest_framework.routers import SimpleRouter

from ..views.admin import ProjectImageCreateView, ProjectImageDetailView, ProjectViewSet

router = SimpleRouter()
router.register("projects", ProjectViewSet, basename="admin-project")

urlpatterns = [
    path("projects/<int:pk>/images/", ProjectImageCreateView.as_view(), name="admin-project-image-create"),
    path(
        "projects/<int:pk>/images/<int:image_pk>/",
        ProjectImageDetailView.as_view(),
        name="admin-project-image-detail",
    ),
    *router.urls,
]
