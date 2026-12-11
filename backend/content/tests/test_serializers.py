from django.core.cache import cache
from django.test import TestCase

from content.models import HeroSection, Service, SiteSettings
from content.serializers import (
    HeroEnvelopeSerializer,
    PublicHeroSerializer,
    PublicServiceSerializer,
    PublicSiteSettingsSerializer,
    ServiceEnvelopeSerializer,
    SiteSettingsEnvelopeSerializer,
)


class ContentSerializerTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_envelope_unpublished_and_modified(self):
        hero = HeroSection.load()
        hero.draft_data = {"headline": "D"}
        data = HeroEnvelopeSerializer(hero).data
        self.assertEqual(data["state"], "unpublished")
        self.assertIsNone(data["published"])
        self.assertEqual(data["draft"]["headline"], "D")
        hero.published_data = {"headline": "P"}
        self.assertEqual(HeroEnvelopeSerializer(hero).data["state"], "modified")

    def test_site_settings_envelope_has_logo_url(self):
        s = SiteSettings.load()
        data = SiteSettingsEnvelopeSerializer(s).data
        self.assertIsNone(data["draft"]["logo_url"])

    def test_service_envelope_has_id(self):
        svc = Service.objects.create(draft_data={"title": "T"})
        self.assertEqual(ServiceEnvelopeSerializer(svc).data["id"], svc.id)

    def test_public_serializers_drop_stray_keys_and_draft(self):
        hero = HeroSection.load()
        hero.draft_data = {"headline": "DRAFT-ONLY"}
        hero.published_data = {"headline": "Live", "secret": "x"}
        out = PublicHeroSerializer(hero).data
        self.assertEqual(out["headline"], "Live")
        self.assertNotIn("secret", out)
        self.assertNotIn("DRAFT-ONLY", str(out))

    def test_public_service_and_settings(self):
        svc = Service.objects.create(published_data={"title": "A", "order": 2, "x": 1})
        out = PublicServiceSerializer(svc).data
        self.assertEqual(set(out), {"id", "title", "description", "technologies", "order"})
        s = SiteSettings.load()
        s.published_data = {"team_name": "N"}
        out = PublicSiteSettingsSerializer(s).data
        self.assertIsNone(out["logo_url"])
        self.assertEqual(out["team_name"], "N")
