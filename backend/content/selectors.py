"""Query helpers for the landing page: published/draft sections and the two public lists."""
from profiles.views.public import public_team_profiles
from projects.views.public import public_projects

from .models import AboutSection, HeroSection, Service, SiteSettings, TeamSectionIntro
from .schemas import AboutData, HeroData, ServiceData, SiteSettingsData, TeamSectionData

HOME_LIST_LIMIT = 6

SINGLETONS = (
    ("site_settings", SiteSettings, SiteSettingsData),
    ("hero", HeroSection, HeroData),
    ("about", AboutSection, AboutData),
    ("team_section", TeamSectionIntro, TeamSectionData),
)


def _service_dict(row, data):
    clean = ServiceData(data).data
    return {
        "id": row.pk,
        "title": clean["title"],
        "description": clean["description"],
        "technologies": list(clean["technologies"]),
        "order": clean["order"],
    }


def _sorted_services(rows, field):
    items = [_service_dict(row, getattr(row, field)) for row in rows]
    return sorted(items, key=lambda s: (s["order"], s["id"]))


def _logo_url(logo):
    return logo.url if logo and logo.name else None


def _sections(data_field, logo_field, only_published):
    out = {}
    for key, model, serializer in SINGLETONS:
        qs = model.objects.filter(singleton_key=1)
        if only_published:
            qs = qs.filter(published_data__isnull=False)
        row = qs.first()
        if row is None:
            out[key] = None
            continue
        data = dict(serializer(getattr(row, data_field)).data)
        if model is SiteSettings:
            data["logo_url"] = _logo_url(getattr(row, logo_field))
        out[key] = data
    services = Service.objects.all()
    if only_published:
        services = services.filter(published_data__isnull=False)
    out["services"] = _sorted_services(services, data_field)
    return out


def published_sections() -> dict:
    """Live content only (published_data / published_logo). Never reads drafts.

    Plain dicts; logo_url is relative so the result is safe to cache."""
    return _sections("published_data", "published_logo", only_published=True)


def draft_sections() -> dict:
    """Draft content (draft_data / draft_logo), every service row, for the preview."""
    return _sections("draft_data", "draft_logo", only_published=False)


def featured_projects():
    """Up to 6 public, non-archived, featured projects, newest first."""
    return (
        public_projects()
        .filter(is_featured=True)
        .prefetch_related("technologies", "images")
        .order_by("-created_at", "-id")[:HOME_LIST_LIMIT]
    )


def team_preview():
    """Up to 6 public profiles of active users, in display order."""
    return public_team_profiles()[:HOME_LIST_LIMIT]
