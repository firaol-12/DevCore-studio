from unittest import mock

from django.core.cache import cache
from django.test import RequestFactory, TestCase, override_settings

from content import services
from content.models import HeroSection, Service, SiteSettings


def req():
    return RequestFactory().get("/api/public/home/")


HERO = {"headline": "H", "subheadline": "S", "cta_label": "Go", "cta_url": "https://x.example/"}


@override_settings(CONTENT_HOME_CACHE_SECONDS=30)
class HomePayloadTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_never_published_is_null_and_lists_empty(self):
        p = services.build_home_payload(req())
        self.assertIsNone(p["hero"])
        self.assertIsNone(p["site_settings"])
        self.assertEqual(p["services"], [])
        self.assertEqual(list(p["featured_projects"]), [])
        self.assertEqual(list(p["team_preview"]), [])

    def test_published_hero_only_and_drafts_hidden(self):
        hero = HeroSection.load()
        hero.draft_data = HERO
        hero.published_data = {**HERO, "headline": "Live"}
        hero.save()
        p = services.build_home_payload(req())
        self.assertEqual(p["hero"]["headline"], "Live")

    def test_cache_hit_query_ceiling_and_miss_ceiling(self):
        with _Count(self, 10):
            services.build_home_payload(req())
        with _Count(self, 4):
            services.build_home_payload(req())

    def test_logo_url_absolute_and_cache_stays_relative(self):
        ss = SiteSettings.load()
        ss.published_data = {"team_name": "T", "contact_email": "a@b.co"}
        ss.published_logo = "content/logos/x.png"
        ss.save()
        p = services.build_home_payload(req())
        self.assertTrue(p["site_settings"]["logo_url"].startswith("http://testserver/"))
        self.assertFalse(cache.get(services.HOME_CACHE_KEY)["site_settings"]["logo_url"].startswith("http"))

    def test_cache_errors_are_ignored(self):
        with mock.patch.object(services.cache, "get", side_effect=RuntimeError), \
                mock.patch.object(services.cache, "set", side_effect=RuntimeError):
            p = services.build_home_payload(req())
        self.assertIn("hero", p)

    @override_settings(CONTENT_HOME_CACHE_SECONDS=0)
    def test_zero_ttl_does_not_cache(self):
        services.build_home_payload(req())
        self.assertIsNone(cache.get(services.HOME_CACHE_KEY))


class _Count:
    def __init__(self, tc, limit):
        self.tc, self.limit = tc, limit

    def __enter__(self):
        from django.db import connection
        from django.test.utils import CaptureQueriesContext
        self.ctx = CaptureQueriesContext(connection)
        self.ctx.__enter__()

    def __exit__(self, *a):
        self.ctx.__exit__(*a)
        self.tc.assertLessEqual(len(self.ctx.captured_queries), self.limit)


class PreviewPayloadTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_preview_shows_drafts_meta_and_skips_cache(self):
        hero = HeroSection.load()
        hero.draft_data = HERO
        hero.save()
        Service.objects.create(draft_data={"title": "B", "description": "d", "technologies": [], "order": 1})
        a = Service.objects.create(draft_data={"title": "A", "description": "d", "technologies": [], "order": 0})
        cache.set(services.HOME_CACHE_KEY, {"sentinel": 1}, 60)
        p = services.build_preview_payload(req())
        self.assertIs(p["preview"], True)
        self.assertEqual(p["hero"]["headline"], "H")
        self.assertEqual([s["title"] for s in p["services"]], ["A", "B"])
        self.assertEqual(p["meta"]["services"][0]["id"], a.pk)
        self.assertEqual(p["meta"]["services"][0]["state"], "unpublished")
        self.assertTrue(p["meta"]["sections"]["hero"]["publishable"])
        self.assertFalse(p["meta"]["sections"]["about"]["publishable"])
        self.assertEqual(cache.get(services.HOME_CACHE_KEY), {"sentinel": 1})
