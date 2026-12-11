from django.core.cache import cache
from django.contrib import admin
from django.test import RequestFactory, TestCase

from content.models import (
    AboutSection,
    ContactMessage,
    HeroSection,
    Service,
    SiteSettings,
    TeamSectionIntro,
)


class ContentAdminSiteTests(TestCase):
    def setUp(self):
        cache.clear()
        self.request = RequestFactory().get("/")

    def test_all_models_registered(self):
        for model in (SiteSettings, HeroSection, AboutSection, TeamSectionIntro, Service, ContactMessage):
            self.assertIn(model, admin.site._registry)

    def test_contact_message_admin(self):
        ma = admin.site._registry[ContactMessage]
        self.assertIn("ip_address", ma.readonly_fields)
        self.assertFalse(ma.has_add_permission(self.request))

    def test_singletons_add_and_delete(self):
        for model in (SiteSettings, HeroSection, AboutSection, TeamSectionIntro):
            ma = admin.site._registry[model]
            self.assertTrue(ma.has_add_permission(self.request))  # no row yet
            obj = model.load()
            self.assertFalse(ma.has_add_permission(self.request))
            self.assertFalse(ma.has_delete_permission(self.request, obj))
