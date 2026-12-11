from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase
from rest_framework.exceptions import ValidationError

from content import services
from content.models import Service
from content.schemas import MAX_SERVICES


class ServiceLifecycleTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = get_user_model().objects.create_user(
            email="a@example.com", password="pw-12345-xyz"
        )

    def make(self, title="T", description="D", order=0):
        return Service.objects.create(
            draft_data={"title": title, "description": description, "technologies": [], "order": order}
        )

    def test_unpublish_clears_live_copy_keeps_draft_and_invalidates_cache(self):
        s = self.make()
        with self.captureOnCommitCallbacks(execute=True):
            services.publish_all_services(self.user)
        draft = Service.objects.get(pk=s.pk).draft_data
        cache.set(services.HOME_CACHE_KEY, {"x": 1}, 60)
        with self.captureOnCommitCallbacks(execute=True):
            services.unpublish_service(s.pk, self.user)
        s.refresh_from_db()
        self.assertIsNone(s.published_data)
        self.assertIsNone(s.published_at)
        self.assertIsNone(s.published_by)
        self.assertEqual(s.draft_data, draft)
        self.assertIsNone(cache.get(services.HOME_CACHE_KEY))

    def test_reorder_bumps_only_changed_and_leaves_published(self):
        a, b, c = self.make("A", order=0), self.make("B", order=1), self.make("C", order=2)
        services.publish_all_services(self.user)
        services.reorder_services([a.pk, c.pk, b.pk], self.user)
        for s in (a, b, c):
            s.refresh_from_db()
        self.assertEqual((a.revision, b.revision, c.revision), (1, 2, 2))
        self.assertEqual([a.draft_data["order"], c.draft_data["order"], b.draft_data["order"]], [0, 1, 2])
        self.assertEqual(b.published_data["order"], 1)
        self.assertEqual(b.state, "modified")

    def test_reorder_rejects_bad_id_lists_without_change(self):
        a, b = self.make(order=0), self.make(order=1)
        for bad in ([a.pk], [a.pk, a.pk], [a.pk, b.pk, 9999], [a.pk, 9999], "x"):
            with self.assertRaises(ValidationError):
                services.reorder_services(bad, self.user)
        a.refresh_from_db()
        self.assertEqual(a.revision, 1)

    def test_publish_all_is_all_or_nothing_with_errors_keyed_by_id(self):
        ok = self.make("OK")
        bad = self.make("", "")
        with self.assertRaises(services.PublishBlocked) as ctx:
            services.publish_all_services(self.user)
        self.assertEqual(list(ctx.exception.errors), [str(bad.pk)])
        ok.refresh_from_db()
        self.assertIsNone(ok.published_data)

    def test_publish_all_publishes_only_differing_and_orders_publicly(self):
        a, b = self.make("A", order=0), self.make("B", order=1)
        services.publish_all_services(self.user)
        a.refresh_from_db()
        first_at = a.published_at
        services.reorder_services([b.pk, a.pk], self.user)
        cache.set(services.HOME_CACHE_KEY, {"x": 1}, 60)
        with self.captureOnCommitCallbacks(execute=True):
            published = services.publish_all_services(self.user)
        self.assertEqual({r.pk for r in published}, {a.pk, b.pk})
        self.assertIsNone(cache.get(services.HOME_CACHE_KEY))
        again = services.publish_all_services(self.user)
        self.assertEqual(again, [])
        rows = services.sort_published_services(Service.objects.all())
        self.assertEqual([r.pk for r in rows], [b.pk, a.pk])
        a.refresh_from_db()
        self.assertGreater(a.published_at, first_at)

    def test_public_sort_ties_break_by_id(self):
        a, b = self.make(order=0), self.make(order=0)
        services.publish_all_services(self.user)
        rows = services.sort_published_services(Service.objects.order_by("-id"))
        self.assertEqual([r.pk for r in rows], [a.pk, b.pk])

    def test_creation_cap(self):
        Service.objects.bulk_create(Service(draft_data={}) for _ in range(MAX_SERVICES))
        with self.assertRaises(ValidationError):
            services.create_service({"title": "x"}, self.user)
        Service.objects.first().delete()
        self.assertEqual(services.create_service({"title": "x"}, self.user).revision, 1)
