"""Unit tests for logo handling and publish-all atomicity / reorder validation.

**Validates: Requirements 5.2, 5.9, 5.10, 6.6, 6.9, 7.1, 7.5, 7.6, 7.7, 7.8**
"""
import io
import shutil
import tempfile
from unittest import mock

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.storage import default_storage
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.exceptions import ValidationError

from content import services
from content.models import Service, SiteSettings

_MEDIA_ROOT = tempfile.mkdtemp(prefix="lp-logo-tests-")

SITE_DATA = {"team_name": "Team", "contact_email": "team@example.com"}


def image_upload(name="logo.png", color="red"):
    buf = io.BytesIO()
    Image.new("RGB", (8, 8), color).save(buf, format="PNG")
    return SimpleUploadedFile(name, buf.getvalue(), content_type="image/png")


@override_settings(MEDIA_ROOT=_MEDIA_ROOT)
class LogoHandlingTests(TestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(_MEDIA_ROOT, ignore_errors=True)

    def setUp(self):
        cache.clear()
        self.user = get_user_model().objects.create_user(
            email="logo@example.com", password="pw-12345-xyz"
        )
        site = SiteSettings.load()
        services.update_draft(SiteSettings, site, SITE_DATA, self.user, partial=False)

    def _set_logo(self, color="red"):
        with self.captureOnCommitCallbacks(execute=True):
            row = services.set_draft_logo(self.user, image_upload(color=color))
        return row.draft_logo.name

    def _publish(self):
        with self.captureOnCommitCallbacks(execute=True):
            services.publish_section(SiteSettings, SiteSettings.load().pk, self.user)
        return SiteSettings.objects.get(pk=SiteSettings.load().pk)

    def test_draft_logo_does_not_touch_published_logo(self):
        name = self._set_logo()
        row = SiteSettings.load()
        self.assertEqual(row.draft_logo.name, name)
        self.assertFalse(row.published_logo)
        self.assertTrue(default_storage.exists(name))

    def test_new_draft_logo_keeps_published_logo(self):
        first = self._set_logo("red")
        self._publish()
        second = self._set_logo("blue")
        row = SiteSettings.load()
        self.assertNotEqual(first, second)
        self.assertEqual(row.draft_logo.name, second)
        self.assertEqual(row.published_logo.name, first)

    def test_publish_copies_logo_reference(self):
        name = self._set_logo()
        row = self._publish()
        self.assertEqual(row.published_logo.name, name)
        self.assertEqual(row.draft_logo.name, name)
        self.assertEqual(row.state, "published")

    def test_clear_draft_then_publish_removes_live_logo(self):
        name = self._set_logo()
        self._publish()
        with self.captureOnCommitCallbacks(execute=True):
            services.clear_draft_logo(self.user)
        # Live logo still present until publish; its file is kept.
        self.assertEqual(SiteSettings.load().published_logo.name, name)
        self.assertTrue(default_storage.exists(name))
        row = self._publish()
        self.assertFalse(row.published_logo)
        self.assertFalse(default_storage.exists(name))

    def test_db_save_failure_deletes_stored_file(self):
        with mock.patch.object(SiteSettings, "save", side_effect=RuntimeError("db down")):
            with self.assertRaises(RuntimeError):
                services.set_draft_logo(self.user, image_upload())
        _dirs, files = default_storage.listdir("content/logos")
        self.assertEqual(files, [])
        self.assertFalse(SiteSettings.load().draft_logo)

    def test_published_logo_using_old_draft_file_prevents_deletion(self):
        old = self._set_logo("red")
        self._publish()
        new = self._set_logo("blue")
        self.assertNotEqual(old, new)
        self.assertTrue(default_storage.exists(old))  # live logo still references it
        with self.captureOnCommitCallbacks(execute=True):
            services.clear_draft_logo(self.user)
        self.assertTrue(default_storage.exists(old))
        self.assertFalse(default_storage.exists(new))  # unreferenced draft file removed

    def test_replaced_unpublished_draft_file_is_deleted(self):
        first = self._set_logo("red")
        second = self._set_logo("blue")
        self.assertFalse(default_storage.exists(first))
        self.assertTrue(default_storage.exists(second))


class PublishAllAndReorderTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = get_user_model().objects.create_user(
            email="pall@example.com", password="pw-12345-xyz"
        )
        cache.delete(services.HOME_CACHE_KEY)

    def _service(self, title="T", description="D"):
        return services.create_service(
            {"title": title, "description": description}, self.user
        )

    def test_publish_all_with_one_invalid_service_writes_nothing(self):
        good = self._service("Good", "Fine")
        bad = self._service("", "")
        cache.set(services.HOME_CACHE_KEY, {"s": 1}, 600)
        with self.captureOnCommitCallbacks(execute=True) as callbacks:
            with self.assertRaises(services.PublishBlocked) as ctx:
                services.publish_all_services(self.user)
        self.assertEqual(callbacks, [])
        self.assertEqual(set(ctx.exception.errors), {str(bad.pk)})
        self.assertIn("title", ctx.exception.errors[str(bad.pk)])
        self.assertIsNone(Service.objects.get(pk=good.pk).published_data)
        self.assertIsNone(Service.objects.get(pk=bad.pk).published_data)
        self.assertEqual(cache.get(services.HOME_CACHE_KEY), {"s": 1})

    def test_publish_all_publishes_every_valid_service(self):
        a, b = self._service("A", "a"), self._service("B", "b")
        with self.captureOnCommitCallbacks(execute=True):
            published = services.publish_all_services(self.user)
        self.assertEqual({r.pk for r in published}, {a.pk, b.pk})
        for row in Service.objects.all():
            self.assertEqual(row.state, "published")

    def test_reorder_sets_draft_order_only(self):
        a, b = self._service("A", "a"), self._service("B", "b")
        services.reorder_services([b.pk, a.pk], self.user)
        self.assertEqual(Service.objects.get(pk=b.pk).draft_data["order"], 0)
        self.assertEqual(Service.objects.get(pk=a.pk).draft_data["order"], 1)
        self.assertIsNone(Service.objects.get(pk=a.pk).published_data)

    def test_reorder_rejects_invalid_id_lists(self):
        a, b = self._service("A", "a"), self._service("B", "b")
        before = {r.pk: (r.draft_data, r.revision) for r in Service.objects.all()}
        bad_inputs = [
            "not-a-list",
            [a.pk],  # missing one
            [a.pk, a.pk],  # duplicate
            [a.pk, b.pk, b.pk + 1000],  # unknown
            [a.pk, "x"],  # non-integer
            [a.pk, True],  # bool is not an id
        ]
        for ids in bad_inputs:
            with self.subTest(ids=ids):
                with self.assertRaises(ValidationError) as ctx:
                    services.reorder_services(ids, self.user)
                self.assertIn("ids", ctx.exception.detail)
        after = {r.pk: (r.draft_data, r.revision) for r in Service.objects.all()}
        self.assertEqual(before, after)
