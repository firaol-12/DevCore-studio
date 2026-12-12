"""Property test for the public allow-list of GET /api/public/home/.

Feature: content-landing-page-management, Property 5: Public allow-list

**Validates: Requirements 9.4**
"""
from django.core.cache import cache
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase

from content.models import AboutSection, HeroSection, Service, SiteSettings, TeamSectionIntro

URL = "/api/public/home/"

TOP_LEVEL = {
    "site_settings", "hero", "about", "services", "team_section",
    "featured_projects", "team_preview",
}
ALLOWED = {
    "site_settings": {"team_name", "contact_email", "phone", "social_links", "footer_text", "logo_url"},
    "hero": {"headline", "subheadline", "cta_label", "cta_url"},
    "about": {"intro", "mission", "vision", "values"},
    "services": {"id", "title", "description", "technologies", "order"},
    "team_section": {"heading", "intro"},
}

_text = st.text(alphabet="abcdefghijklmnopqrstuvwxyz ", min_size=1, max_size=20)
_stray_names = st.text(alphabet="abcdefghijklmnopqrstuvwxyz_", min_size=1, max_size=12).map(
    lambda s: "stray_" + s
)
_stray = st.dictionaries(
    _stray_names, st.one_of(_text, st.integers(), st.booleans(), st.none()), max_size=4
)


def _with_stray(base, stray):
    return {**base, **stray}


class PublicAllowListPropertyTests(TestCase):
    def setUp(self):
        super().setUp()
        cache.clear()

    @settings(max_examples=25, deadline=None)
    @given(stray=_stray, n_services=st.integers(0, 3))
    def test_home_emits_only_documented_keys(self, stray, n_services):
        cache.clear()
        published = {
            SiteSettings: {"team_name": "T", "contact_email": "a@b.co"},
            HeroSection: {"headline": "H"},
            AboutSection: {"intro": "I", "values": [{"title": "v", "description": "d"}]},
            TeamSectionIntro: {"heading": "Team"},
        }
        for model, base in published.items():
            row = model.load()
            row.published_data = _with_stray(base, stray)
            row.save()
        for i in range(n_services):
            Service.objects.create(
                draft_data={"title": f"s{i}", "description": "d"},
                published_data=_with_stray(
                    {"title": f"s{i}", "description": "d", "technologies": ["x"], "order": i}, stray
                ),
            )

        response = self.client.get(URL)
        self.assertEqual(response.status_code, 200)
        body = response.json()

        self.assertEqual(set(body), TOP_LEVEL)
        for key in ("site_settings", "hero", "about", "team_section"):
            self.assertIsNotNone(body[key])
            self.assertLessEqual(set(body[key]), ALLOWED[key], key)
        self.assertEqual(len(body["services"]), n_services)
        for service in body["services"]:
            self.assertLessEqual(set(service), ALLOWED["services"])
        for item in body["about"]["values"]:
            self.assertLessEqual(set(item), {"title", "description"})
        for key in ("site_settings", "hero", "about", "team_section"):
            self.assertFalse([k for k in body[key] if k.startswith("stray_")])
