"""Property test for service ordering.

Feature: content-landing-page-management, Property 10: Ordering

**Validates: Requirements 6.10, 6.11**
"""
from django.core.cache import cache
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase

from content.models import Service
from content.selectors import published_sections
from content.services import publish_all_services, reorder_services

_text = st.text(alphabet="abcdefghijklmnopqrstuvwxyz0123456789", min_size=1, max_size=20)


def _make_service(title, order):
    return Service.objects.create(draft_data={"title": title, "description": "d", "order": order})


class ServiceOrderingPropertyTests(TestCase):
    def setUp(self):
        cache.clear()

    @settings(max_examples=25, deadline=None)
    @given(orders=st.lists(st.integers(0, 5), min_size=1, max_size=8))
    def test_public_services_sorted_by_order_then_id(self, orders):
        for i, order in enumerate(orders):
            _make_service(f"s{i}", order)
        publish_all_services(None)

        got = published_sections()["services"]
        keys = [(s["order"], s["id"]) for s in got]
        self.assertEqual(keys, sorted(keys))
        self.assertEqual(len(got), len(orders))

    @settings(max_examples=25, deadline=None)
    @given(
        data=st.data(),
        orders=st.lists(st.integers(0, 5), min_size=1, max_size=8),
    )
    def test_reorder_then_publish_matches_submitted_ids(self, data, orders):
        ids = [_make_service(f"s{i}", o).pk for i, o in enumerate(orders)]
        publish_all_services(None)

        submitted = data.draw(st.permutations(ids))
        reorder_services(list(submitted), None)
        publish_all_services(None)

        self.assertEqual([s["id"] for s in published_sections()["services"]], list(submitted))
