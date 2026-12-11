"""Property test for the admin overview.

Feature: content-landing-page-management, Property 15: Overview consistency

**Validates: Requirements 11.3, 11.5, 11.9**
"""
from django.core.cache import cache
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from content.models import AboutSection, HeroSection, Service, SiteSettings, TeamSectionIntro
from projects.models import Project

# 0 = no row / never published, 1 = published, 2 = modified
_section = st.sampled_from(["missing", "unpublished", "published", "modified"])
_project = st.sampled_from(["published", "draft", "archived_public", "archived_draft"])
_services = st.lists(st.sampled_from(["unpublished", "published", "modified"]), max_size=4)

_FORBIDDEN_KEYS = {
    "email", "password", "username", "is_staff", "is_superuser", "is_admin",
    "last_login", "date_joined", "role", "user", "account", "owner",
}
_ADMIN_EMAIL = "overview-admin@example.com"


def _fields(kind):
    if kind == "published":
        return {"draft_data": {"a": 1}, "published_data": {"a": 1}}
    if kind == "modified":
        return {"draft_data": {"a": 2}, "published_data": {"a": 1}}
    return {"draft_data": {"a": 1}, "published_data": None}


def _walk(node):
    if isinstance(node, dict):
        for k, v in node.items():
            yield k
            yield from _walk(v)
    elif isinstance(node, list):
        for v in node:
            yield from _walk(v)
    else:
        yield node


class OverviewConsistencyPropertyTests(TestCase):
    def setUp(self):
        cache.clear()
        super().setUp()
        self.user = User.objects.create_user(email=_ADMIN_EMAIL, password="pw12345678!Aa")
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    @settings(max_examples=25, deadline=None)
    @given(
        sections=st.lists(_section, min_size=4, max_size=4),
        services=_services,
        projects=st.lists(_project, max_size=6),
    )
    def test_overview_counts_are_consistent(self, sections, services, projects):
        # Feature: content-landing-page-management, Property 15: Overview consistency
        cache.clear()
        for model, kind in zip((SiteSettings, HeroSection, AboutSection, TeamSectionIntro), sections):
            if kind != "missing":
                model.objects.create(singleton_key=1, **_fields(kind))
        for kind in services:
            Service.objects.create(**_fields(kind))
        for i, kind in enumerate(projects):
            Project.objects.create(
                title=f"p{i}",
                is_public=kind in ("published", "archived_public"),
                is_archived=kind.startswith("archived"),
            )

        response = self.client.get("/api/admin/overview/")
        self.assertEqual(response.status_code, 200, response.content)
        data = response.json()

        proj = data["projects"]
        self.assertEqual(proj["total"], len(projects))
        self.assertEqual(proj["published"], projects.count("published"))
        self.assertEqual(proj["draft"], projects.count("draft"))
        self.assertEqual(proj["archived"], sum(k.startswith("archived") for k in projects))
        self.assertEqual(proj["published"] + proj["draft"] + proj["archived"], proj["total"])

        content = data["content"]
        all_states = [("unpublished" if s == "missing" else s) for s in sections] + services
        self.assertEqual(content["total"], 4 + len(services))
        self.assertEqual(content["published"], all_states.count("published"))
        self.assertEqual(content["modified"], all_states.count("modified"))
        self.assertEqual(content["unpublished"], all_states.count("unpublished"))
        self.assertEqual(
            content["published"] + content["modified"] + content["unpublished"], content["total"]
        )

        # No account data anywhere in the response.
        for item in _walk(data):
            if isinstance(item, str):
                self.assertNotIn(item.lower(), _FORBIDDEN_KEYS)
                self.assertNotIn(_ADMIN_EMAIL, item)
        self.assertNotIn(_ADMIN_EMAIL, response.content.decode())
