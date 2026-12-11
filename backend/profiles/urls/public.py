from django.urls import path

from ..views.public import PublicTeamDetailView, PublicTeamListView

urlpatterns = [
    path("team/", PublicTeamListView.as_view(), name="public-team-list"),
    path("team/<slug:slug>/", PublicTeamDetailView.as_view(), name="public-team-detail"),
]
