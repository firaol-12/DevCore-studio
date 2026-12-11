"""Property test for draft leakage.
Feature: content-landing-page-management, Property 4: No draft leakage
**Validates: Requirements 4.3, 4.4, 4.5, 8.9, 10.3**
"""
import json

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import override_settings
from hypothesis import HealthCheck, given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIClient

from accounts.models import Role
from content import services
from content.models import AboutSection, HeroSection, Service, SiteSettings, TeamSectionIntro

HOME = "/api/public/home/"
PREVIEW = "/api/admin/content/preview/"

_suffix = st.text(alphabet="abcdefghijklmnopqrstuvwxyz", min_size=6, max_size=20)
_SETTINGS = dict(
    max_examples=25, deadline=None,
    suppress_health_check=[HealthCheck.too_slow, HealthCheck.differing_executors],
)

LIVE = {
    SiteSettings: {"team_name": "Live team", "contact_email": "live@example.com"},
    HeroSection: {"headline": "Live headline"},
    AboutSection: {"intro": "Live intro"},
    TeamSectionIntro: {"heading": "Live heading"},
}
# Draft-only field per section, used to inject sentinels.
FIELDS = {
    SiteSettings: "footer_text",
    HeroSection: "subheadline",
    AboutSection: "mission",
    TeamSectionIntro: "intro",
}


class DraftLeakageTests(TestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        self.user, _ = get_user_model().objects.get_or_create(
            email="leak-admin@example.com",
            defaults={"full_name": "Leak", "role": Role.ADMIN},
        )
        self.client = APIClient()

    def _publish_baseline(self):
        with self.captureOnCommitCallbacks(execute=True):
            for model, data in LIVE.items():
                services.update_draft(model, model.load(), data, self.user, partial=False)
                services.publish_section(model, model.load().pk, self.user)
            svc = services.create_service(
                {"title": "Live service", "description": "live desc", "order": 0}, self.user
            )
            services.publish_section(Service, svc.pk, self.user)
        return svc

    def _write_sentinels(self, sentinel):
        """Put the sentinel only into drafts (every section plus a never-published service)."""
        for model, field in FIELDS.items():
            services.update_draft(
                model, model.load(), {field: sentinel}, self.user, partial=True
            )
        services.create_service(
            {"title": sentinel, "description": sentinel, "technologies": []}, self.user
        )

    def _home_text(self):
        resp = self.client.get(HOME)
        self.assertEqual(resp.status_code, 200, resp.content)
        return json.dumps(resp.json())

    @settings(**_SETTINGS)
    @given(suffix=_suffix, edits=st.lists(_suffix, max_size=3))
    def test_sentinel_only_in_drafts_never_in_home(self, suffix, edits):
        cache.clear()
        sentinel = "SENTINEL" + suffix
        self._publish_baseline()
        self._write_sentinels(sentinel)
        self.assertNotIn(sentinel, self._home_text())

        # Modified state: further draft edits, including to the published service.
        svc = Service.objects.exclude(published_data=None).first()
        for e in edits:
            s2 = "SENTINEL" + e
            services.update_draft(
                Service, svc, {"title": s2, "description": s2}, self.user, partial=True
            )
            self.assertEqual(svc.__class__.objects.get(pk=svc.pk).state, "modified")
            text = self._home_text()
            self.assertNotIn(s2, text)
            self.assertNotIn(sentinel, text)
        self.assertIn("Live service", self._home_text())

    @settings(**_SETTINGS)
    @given(suffix=_suffix)
    def test_overwritten_draft_keeps_published_value(self, suffix):
        cache.clear()
        sentinel = "SENTINEL" + suffix
        self._publish_baseline()
        for model, data in LIVE.items():
            field = next(iter(data))
            services.update_draft(model, model.load(), {field: sentinel}, self.user, partial=True)
        svc = Service.objects.exclude(published_data=None).first()
        services.update_draft(Service, svc, {"title": sentinel}, self.user, partial=True)

        data = self.client.get(HOME).json()
        self.assertNotIn(sentinel, json.dumps(data))
        self.assertEqual(data["site_settings"]["team_name"], "Live team")
        self.assertEqual(data["hero"]["headline"], "Live headline")
        self.assertEqual(data["about"]["intro"], "Live intro")
        self.assertEqual(data["team_section"]["heading"], "Live heading")
        self.assertEqual([s["title"] for s in data["services"]], ["Live service"])

    @override_settings(CONTENT_HOME_CACHE_SECONDS=60)
    @settings(**_SETTINGS)
    @given(suffix=_suffix)
    def test_cache_holds_only_published_data(self, suffix):
        cache.clear()
        sentinel = "SENTINEL" + suffix
        self._publish_baseline()
        self._write_sentinels(sentinel)
        self.assertNotIn(sentinel, self._home_text())  # fills the cache
        cached = cache.get(services.HOME_CACHE_KEY)
        self.assertIsNotNone(cached)
        self.assertNotIn(sentinel, json.dumps(cached, default=str))
        # A second request is served from the cache and still leaks nothing.
        self.assertNotIn(sentinel, self._home_text())

    @settings(**_SETTINGS)
    @given(suffix=_suffix)
    def test_anonymous_preview_is_unauthorized(self, suffix):
        sentinel = "SENTINEL" + suffix
        self._write_sentinels(sentinel)
        resp = APIClient().get(PREVIEW)
        self.assertEqual(resp.status_code, 401)
        self.assertNotIn(sentinel, resp.content.decode())
