"""API tests for the public home endpoint, admin preview/overview and home cache invalidation.

**Validates: Requirements 8.7, 8.8, 8.9, 9.2, 9.3, 9.5, 9.6, 9.9, 9.10, 9.11,
10.1, 10.2, 10.4, 10.5, 10.6, 10.7, 11.6, 11.8, 11.10**
"""
from datetime import timedelta
from unittest import mock

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import connection
from django.test import TestCase, override_settings
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import Role
from content import services
from content.models import HeroSection, Service, SiteSettings
from profiles.models import MemberProfile
from projects.models import Project

HOME = "/api/public/home/"
PREVIEW = "/api/admin/content/preview/"
OVERVIEW = "/api/admin/overview/"
ADMIN = "/api/admin/content/"
HERO = {"headline": "Live", "subheadline": "S", "cta_label": "Go", "cta_url": "https://x.example/"}
SERVICE = {"title": "Web", "description": "Sites", "technologies": ["Django"], "order": 0}
SECTION_KEYS = {
    "site_settings", "hero", "about", "services", "team_section",
    "featured_projects", "team_preview",
}


def client_for(user):
    c = APIClient()
    c.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(user).access_token}")
    return c


class Base(TestCase):
    def setUp(self):
        cache.clear()
        User = get_user_model()
        self.admin = User.objects.create_user(
            email="admin@example.com", password="pw-12345-xyz", role=Role.ADMIN
        )
        self.admin_client = client_for(self.admin)
        self.anon = APIClient()
        self._n = 0

    def make_profile(self, name="Member", *, public=True, active=True, order=0):
        self._n += 1
        u = get_user_model().objects.create_user(
            email=f"u{self._n}@example.com", password="pw-12345-xyz", is_active=active
        )
        p = MemberProfile.for_user(u)
        p.full_name, p.is_public, p.display_order = name, public, order
        p.save()
        return p

    def publish_hero(self):
        r = self.admin_client.put(f"{ADMIN}hero/", {"headline": "Live", "subheadline": "S",
                                  "cta_label": "Go", "cta_url": "https://x.example/"}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        r = self.admin_client.post(f"{ADMIN}hero/publish/", {}, format="json")
        self.assertEqual(r.status_code, 200, r.content)

    def make_service(self, data=None):
        r = self.admin_client.post(f"{ADMIN}services/", data or SERVICE, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        return r.json()["id"] if "id" in r.json() else r.json()["draft"].get("id")


class HomeEndpointTests(Base):
    def test_anonymous_never_published_returns_nulls_and_empty_lists(self):
        r = self.anon.get(HOME)
        self.assertEqual(r.status_code, 200)
        body = r.json()
        self.assertEqual(set(body), SECTION_KEYS)
        for k in ("site_settings", "hero", "about", "team_section"):
            self.assertIsNone(body[k], k)
        for k in ("services", "featured_projects", "team_preview"):
            self.assertEqual(body[k], [], k)

    def test_invalid_authorization_header_still_200(self):
        for header in ("Bearer not-a-token", "Garbage", "Bearer "):
            r = APIClient().get(HOME, HTTP_AUTHORIZATION=header)
            self.assertEqual(r.status_code, 200, header)

    def test_featured_projects_filter_cap_and_order(self):
        now = timezone.now()
        for i in range(8):
            p = Project.objects.create(title=f"F{i}", is_public=True, is_featured=True)
            Project.objects.filter(pk=p.pk).update(created_at=now + timedelta(minutes=i))
        Project.objects.create(title="NotFeatured", is_public=True)
        Project.objects.create(title="Private", is_featured=True)
        Project.objects.create(title="Archived", is_public=True, is_featured=True, is_archived=True)
        titles = [p["title"] for p in self.anon.get(HOME).json()["featured_projects"]]
        self.assertEqual(titles, [f"F{i}" for i in range(7, 1, -1)])

    def test_team_preview_filter_cap_and_display_order(self):
        for i in range(8):
            self.make_profile(f"P{i}", order=10 - i)
        self.make_profile("Hidden", public=False, order=0)
        self.make_profile("Inactive", active=False, order=0)
        names = [p["full_name"] for p in self.anon.get(HOME).json()["team_preview"]]
        self.assertEqual(names, ["P7", "P6", "P5", "P4", "P3", "P2"])

    def test_logo_url_is_absolute(self):
        ss = SiteSettings.load()
        ss.published_data = {"team_name": "T", "contact_email": "a@b.co"}
        ss.published_logo = "content/logos/x.png"
        ss.save()
        url = self.anon.get(HOME).json()["site_settings"]["logo_url"]
        self.assertTrue(url.startswith("http://testserver/"), url)

    @override_settings(CONTENT_HOME_CACHE_SECONDS=60)
    def test_query_ceilings_miss_and_hit(self):
        self.publish_hero()
        cache.clear()
        with CaptureQueriesContext(connection) as miss:
            self.assertEqual(self.anon.get(HOME).status_code, 200)
        self.assertLessEqual(len(miss), 10)
        with CaptureQueriesContext(connection) as hit:
            self.assertEqual(self.anon.get(HOME).status_code, 200)
        self.assertLessEqual(len(hit), 4)

    @override_settings(CONTENT_HOME_CACHE_SECONDS=60)
    def test_cache_backend_errors_do_not_break_endpoint(self):
        with mock.patch.object(services.cache, "get", side_effect=RuntimeError("down")), \
                mock.patch.object(services.cache, "set", side_effect=RuntimeError("down")):
            r = self.anon.get(HOME)
        self.assertEqual(r.status_code, 200)


@override_settings(CONTENT_HOME_CACHE_SECONDS=60)
class HomeCacheInvalidationTests(Base):
    def warm(self):
        r = self.anon.get(HOME)
        self.assertEqual(r.status_code, 200)
        self.assertIsNotNone(cache.get(services.HOME_CACHE_KEY))
        return r.json()

    def test_hit_serves_stale_until_invalidated(self):
        self.warm()
        # Direct DB change bypasses the services layer, so the cached copy is still served.
        hero = HeroSection.load()
        hero.published_data = HERO
        hero.save()
        self.assertIsNone(self.anon.get(HOME).json()["hero"])
        cache.clear()
        self.assertEqual(self.anon.get(HOME).json()["hero"]["headline"], "Live")

    def test_publish_invalidates(self):
        self.warm()
        with self.captureOnCommitCallbacks(execute=True):
            self.publish_hero()
        self.assertIsNone(cache.get(services.HOME_CACHE_KEY))
        self.assertEqual(self.anon.get(HOME).json()["hero"]["headline"], "Live")

    def test_unpublish_and_delete_service_invalidate(self):
        with self.captureOnCommitCallbacks(execute=True):
            sid = self.make_service()
            r = self.admin_client.post(f"{ADMIN}services/{sid}/publish/", {}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(len(self.warm()["services"]), 1)
        with self.captureOnCommitCallbacks(execute=True):
            r = self.admin_client.post(f"{ADMIN}services/{sid}/unpublish/", {}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        self.assertIsNone(cache.get(services.HOME_CACHE_KEY))
        self.assertEqual(self.anon.get(HOME).json()["services"], [])

        with self.captureOnCommitCallbacks(execute=True):
            self.admin_client.post(f"{ADMIN}services/{sid}/publish/", {}, format="json")
        self.assertEqual(len(self.warm()["services"]), 1)
        with self.captureOnCommitCallbacks(execute=True):
            r = self.admin_client.delete(f"{ADMIN}services/{sid}/")
        self.assertEqual(r.status_code, 204, r.content)
        self.assertIsNone(cache.get(services.HOME_CACHE_KEY))
        self.assertEqual(self.anon.get(HOME).json()["services"], [])

    def test_publish_all_invalidates(self):
        with self.captureOnCommitCallbacks(execute=True):
            self.make_service()
        self.warm()
        with self.captureOnCommitCallbacks(execute=True):
            r = self.admin_client.post(f"{ADMIN}services/publish-all/", {}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        self.assertIsNone(cache.get(services.HOME_CACHE_KEY))
        self.assertEqual(len(self.anon.get(HOME).json()["services"]), 1)

    def test_draft_edits_do_not_invalidate(self):
        self.warm()
        with self.captureOnCommitCallbacks(execute=True):
            r = self.admin_client.put(f"{ADMIN}hero/", {"headline": "Draft only"}, format="json")
            self.make_service()
        self.assertEqual(r.status_code, 200, r.content)
        self.assertIsNotNone(cache.get(services.HOME_CACHE_KEY))
        body = self.anon.get(HOME).json()
        self.assertIsNone(body["hero"])
        self.assertEqual(body["services"], [])

    def test_lists_are_live_even_when_sections_cached(self):
        self.warm()
        Project.objects.create(title="Now", is_public=True, is_featured=True)
        self.assertEqual(len(self.anon.get(HOME).json()["featured_projects"]), 1)


class PreviewEndpointTests(Base):
    def test_requires_authentication(self):
        self.assertEqual(self.anon.get(PREVIEW).status_code, 401)

    def test_headers_and_draft_content(self):
        self.admin_client.put(f"{ADMIN}hero/", {"headline": "Draft"}, format="json")
        r = self.admin_client.get(PREVIEW)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r["Cache-Control"], "no-store")
        body = r.json()
        self.assertIs(body["preview"], True)
        self.assertEqual(body["hero"]["headline"], "Draft")
        self.assertIsNone(self.anon.get(HOME).json()["hero"])


class OverviewEndpointTests(Base):
    def test_requires_authentication(self):
        self.assertEqual(self.anon.get(OVERVIEW).status_code, 401)

    def test_counts(self):
        self.make_profile("Pub", public=True)
        self.make_profile("Priv", public=False)
        self.make_profile("Gone", public=True, active=False)
        Project.objects.create(title="pub", is_public=True, is_featured=True)
        Project.objects.create(title="draft")
        Project.objects.create(title="arch", is_archived=True)
        d = self.admin_client.get(OVERVIEW).json()
        self.assertEqual(d["members"], {"total": 4, "active": 3, "public_profiles": 2})
        self.assertEqual(
            d["projects"],
            {"total": 3, "published": 1, "draft": 1, "archived": 1, "featured": 1},
        )
        self.assertEqual(d["content"]["total"], 4)
        self.assertEqual(d["content"]["unpublished"], 4)
        self.assertEqual(d["contact_messages"]["total"], 0)

    def test_content_counts_follow_state(self):
        self.publish_hero()
        self.make_service()
        self.admin_client.put(f"{ADMIN}hero/", {"headline": "Changed"}, format="json")
        c = self.admin_client.get(OVERVIEW).json()["content"]
        self.assertEqual(c, {"published": 0, "modified": 1, "unpublished": 4, "total": 5})

    def test_recent_lists_five_newest_first(self):
        now = timezone.now()
        for i in range(7):
            p = Project.objects.create(title=f"R{i}")
            Project.objects.filter(pk=p.pk).update(updated_at=now + timedelta(minutes=i))
            prof = self.make_profile(f"M{i}")
            MemberProfile.objects.filter(pk=prof.pk).update(updated_at=now + timedelta(minutes=i))
        d = self.admin_client.get(OVERVIEW).json()
        self.assertEqual([p["title"] for p in d["recent_projects"]],
                         [f"R{i}" for i in range(6, 1, -1)])
        self.assertEqual([p["full_name"] for p in d["recent_profiles"]],
                         [f"M{i}" for i in range(6, 1, -1)])
