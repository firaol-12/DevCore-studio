from django.urls import path

from ..views.public import PublicProjectDetailView, PublicProjectListView

urlpatterns = [
    path("projects/", PublicProjectListView.as_view(), name="public-project-list"),
    path("projects/<slug:slug>/", PublicProjectDetailView.as_view(), name="public-project-detail"),
]
