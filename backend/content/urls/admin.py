from django.urls import path
from rest_framework.routers import SimpleRouter

from ..views.admin import (
    AboutPublishView,
    AboutSectionView,
    HeroPublishView,
    HeroSectionView,
    OverviewView,
    PreviewView,
    ServiceViewSet,
    SiteSettingsLogoView,
    SiteSettingsPublishView,
    SiteSettingsView,
    TeamSectionPublishView,
    TeamSectionView,
)

router = SimpleRouter()
router.register("content/services", ServiceViewSet, basename="admin-content-service")

# Collection routes (reorder/, publish-all/) are registered by the router before
# the detail routes; ServiceViewSet.lookup_value_regex = r"\d+" prevents collisions.
urlpatterns = [
    path("content/preview/", PreviewView.as_view(), name="admin-content-preview"),
    path("overview/", OverviewView.as_view(), name="admin-overview"),
    path("content/site-settings/", SiteSettingsView.as_view(), name="admin-content-site-settings"),
    path("content/site-settings/logo/", SiteSettingsLogoView.as_view(), name="admin-content-site-settings-logo"),
    path(
        "content/site-settings/publish/",
        SiteSettingsPublishView.as_view(),
        name="admin-content-site-settings-publish",
    ),
    path("content/hero/", HeroSectionView.as_view(), name="admin-content-hero"),
    path("content/hero/publish/", HeroPublishView.as_view(), name="admin-content-hero-publish"),
    path("content/about/", AboutSectionView.as_view(), name="admin-content-about"),
    path("content/about/publish/", AboutPublishView.as_view(), name="admin-content-about-publish"),
    path("content/team-section/", TeamSectionView.as_view(), name="admin-content-team-section"),
    path(
        "content/team-section/publish/",
        TeamSectionPublishView.as_view(),
        name="admin-content-team-section-publish",
    ),
    *router.urls,
]
