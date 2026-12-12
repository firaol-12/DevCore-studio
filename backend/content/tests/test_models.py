from django.core.cache import cache
from django.db import IntegrityError, transaction
from django.db.models import ProtectedError
from django.test import TestCase

from content.models import (
    AboutSection,
    HeroSection,
    PublishableContent,
    Service,
    SiteSettings,
    TeamSectionIntro,
)

SINGLETONS = [SiteSettings, HeroSection, AboutSection, TeamSectionIntro]


class SingletonModelTests(TestCase):
    """Property 7: Singleton. Validates: Requirements 1.3, 1.4, 1.5, 1.6, 2.8."""
    def setUp(self):
        cache.clear()


    def test_load_creates_once_and_returns_same_row(self):
        for model in SINGLETONS:
            with self.subTest(model=model.__name__):
                self.assertEqual(model.objects.count(), 0)
                first = model.load()
                second = model.load()
                self.assertEqual(first.pk, second.pk)
                self.assertEqual(model.objects.count(), 1)

    def test_second_create_raises_integrity_error(self):
        for model in SINGLETONS:
            with self.subTest(model=model.__name__):
                model.load()
                with self.assertRaises(IntegrityError), transaction.atomic():
                    model.objects.create()
                self.assertEqual(model.objects.count(), 1)

    def test_delete_raises_protected_error(self):
        for model in SINGLETONS:
            with self.subTest(model=model.__name__):
                obj = model.load()
                with self.assertRaises(ProtectedError):
                    obj.delete()
                self.assertEqual(model.objects.count(), 1)

    def test_load_for_update_returns_row(self):
        with transaction.atomic():
            obj = HeroSection.load(for_update=True)
        self.assertEqual(obj.pk, HeroSection.load().pk)


class SnapshotTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_site_settings_snapshot_includes_logo_names(self):
        s = SiteSettings.load()
        self.assertEqual(s.snapshot(), {"data": {}, "logo": None})
        self.assertIsNone(s.published_snapshot())

        s.draft_data = {"a": 1}
        s.draft_logo.name = "content/logos/d.png"
        s.published_data = {"a": 1}
        s.published_logo.name = "content/logos/p.png"
        self.assertEqual(s.snapshot(), {"data": {"a": 1}, "logo": "content/logos/d.png"})
        self.assertEqual(s.published_snapshot(), {"data": {"a": 1}, "logo": "content/logos/p.png"})
        self.assertEqual(s.state, PublishableContent.State.MODIFIED.value)

        s.published_logo.name = "content/logos/d.png"
        self.assertEqual(s.state, PublishableContent.State.PUBLISHED.value)

    def test_state_transitions_for_plain_content(self):
        svc = Service(draft_data={"x": 1})
        self.assertEqual(svc.state, "unpublished")
        svc.published_data = {"x": 1}
        self.assertEqual(svc.state, "published")
        svc.draft_data = {"x": 2}
        self.assertEqual(svc.state, "modified")
