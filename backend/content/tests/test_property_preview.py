"""Property test for the admin preview endpoint.

Feature: content-landing-page-management, Property 11: Preview mirrors draft

**Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5**
"""
from django.core.cache import cache
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from content.models import AboutSection, HeroSection, Service
from content.schemas import ServiceData, HeroData, validate_publishable
from content.services import publish_section, update_draft

_text = st.text(alphabet="abcdefghijklmnopqrstuvwxyz0123456789 ", min_size=1, max_size=30).map(str.strip).filter(bool)
_maybe_text = st.one_of(st.just(""), _text)
_service = st.fixed_dictionaries(
    {"title": _maybe_text, "description": _maybe_text, "order": st.integers(0, 20)}
)
_services = st.lists(
    st.tuples(_service, st.booleans(), _service), min_size=1, max_size=5
)


def _publishable(serializer, data):
    try:
        validate_publishable(serializer, data)
    except Exception:
        return False
    return True


class PreviewMirrorsDraftPropertyTests(TestCase):
    def setUp(self):
        cache.clear()
        user = User.objects.create_user(email="p@x.com", password="pw12345678!Aa")
        self.client = APIClient()
        self.client.force_authenticate(user)

    @settings(max_examples=25, deadline=None)
    @given(
        services=_services,
        hero_published=_text,
        hero_draft=_text,
        about_draft=_text,
    )
    def test_preview_mirrors_draft(self, services, hero_published, hero_draft, about_draft):
        hero = HeroSection.load()
        update_draft(HeroSection, hero, {"headline": hero_published}, None, partial=False)
        publish_section(HeroSection, hero.pk, None)
        update_draft(HeroSection, hero, {"headline": hero_draft}, None, partial=False)
        about = AboutSection.load()
        update_draft(AboutSection, about, {"intro": about_draft}, None, partial=False)

        rows = []
        for first, publish, second in services:
            row = Service.objects.create()
            update_draft(Service, row, first, None, partial=False)
            if publish and _publishable(ServiceData, first):
                publish_section(Service, row.pk, None)
            update_draft(Service, row, second, None, partial=False)
            row.refresh_from_db()
            rows.append(row)

        response = self.client.get("/api/admin/content/preview/")
        self.assertEqual(response.status_code, 200, response.content)
        body = response.json()

        # 8.4 preview flag
        self.assertIs(body["preview"], True)

        # 8.1 draft values, even if published differs
        self.assertEqual(body["hero"]["headline"], hero_draft)
        self.assertEqual(body["about"]["intro"], about_draft)

        # 8.2 every service (published or not) in draft order (order, id)
        expected = sorted(rows, key=lambda r: (r.draft_data.get("order", 0), r.pk))
        self.assertEqual([s["id"] for s in body["services"]], [r.pk for r in expected])
        by_id = {s["id"]: s for s in body["services"]}
        for r in rows:
            self.assertEqual(by_id[r.pk]["title"], r.draft_data.get("title", ""))
            self.assertEqual(by_id[r.pk]["description"], r.draft_data.get("description", ""))

        # 8.3 / 8.5 meta: state, revision, publishable
        meta = body["meta"]
        self.assertEqual([m["id"] for m in meta["services"]], [r.pk for r in expected])
        meta_by_id = {m["id"]: m for m in meta["services"]}
        for r in rows:
            m = meta_by_id[r.pk]
            self.assertEqual(m["state"], r.state)
            self.assertEqual(m["revision"], r.revision)
            self.assertEqual(m["publishable"], _publishable(ServiceData, r.draft_data))

        hero.refresh_from_db()
        hero_meta = meta["sections"]["hero"]
        self.assertEqual(hero_meta["state"], hero.state)
        if hero_draft != hero_published:
            self.assertEqual(hero_meta["state"], "modified")
        self.assertEqual(hero_meta["revision"], hero.revision)
        self.assertEqual(hero_meta["publishable"], _publishable(HeroData, hero.draft_data))
