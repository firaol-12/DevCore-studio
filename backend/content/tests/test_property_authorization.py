"""Property test for authorization on content publishing endpoints.
Feature: content-landing-page-management, Property 6: Authorization
**Validates: Requirements 15.1, 15.2, 15.3, 15.4**
"""
from django.core.cache import cache
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIClient

from accounts.models import Role, User
from content.models import AboutSection, HeroSection, Service, SiteSettings, TeamSectionIntro

BASE = "/api/admin/content/"

# (method, path template, expected status when publisher is allowed to proceed)
ENDPOINTS = [
    ("post", "site-settings/publish/"),
    ("post", "hero/publish/"),
    ("post", "about/publish/"),
    ("post", "team-section/publish/"),
    ("post", "services/{id}/publish/"),
    ("post", "services/{id}/unpublish/"),
    ("post", "services/publish-all/"),
    ("delete", "services/{id}/"),
]


def _snapshot():
    services = [
        (s.pk, s.draft_data, s.published_data, s.revision) for s in Service.objects.order_by("pk")
    ]
    singles = [
        (m.pk, m.draft_data, m.published_data, m.revision)
        for m in (SiteSettings, HeroSection, AboutSection, TeamSectionIntro)
        for m in m.objects.order_by("pk")
    ]
    return services, singles


class AuthorizationPropertyTest(TestCase):
    def setUp(self):
        cache.clear()

    @settings(max_examples=30, deadline=None)
    @given(
        endpoint=st.sampled_from(ENDPOINTS),
        title=st.text(alphabet="abcdefghij ", min_size=1, max_size=20).filter(lambda s: s.strip()),
        published=st.booleans(),
    )

    def test_authorization(self, endpoint, title, published):
        """Feature: content-landing-page-management, Property 6: Authorization"""
        method, template = endpoint
        member = User.objects.create_user(
            email="member@example.com", password="pw-12345-xyz", role=Role.MEMBER
        )
        admin = User.objects.create_user(
            email="admin@example.com", password="pw-12345-xyz", role=Role.ADMIN
        )
        svc = Service.objects.create(
            draft_data={"title": title.strip(), "description": "d", "technologies": [], "order": 0},
            published_data=(
                {"title": title.strip(), "description": "d", "technologies": [], "order": 0}
                if published
                else None
            ),
        )
        url = BASE + template.format(id=svc.pk)
        before = _snapshot()

        # Anonymous -> 401, no change (15.1)
        anon = APIClient()
        self.assertEqual(getattr(anon, method)(url).status_code, 401)
        self.assertEqual(_snapshot(), before)

        # Member without CanPublish -> 403, no change (15.2, 15.3)
        client = APIClient()
        client.force_authenticate(member)
        self.assertEqual(getattr(client, method)(url).status_code, 403)
        self.assertEqual(_snapshot(), before)

        # Publisher passes the permission check (15.4): never 401/403.
        client = APIClient()
        client.force_authenticate(admin)
        response = getattr(client, method)(url)
        self.assertNotIn(response.status_code, (401, 403))
