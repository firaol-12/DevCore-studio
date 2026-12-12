"""Property test for rejected admin invites.
Feature: django-backend-setup, Property 12: Rejected invites leave no trace
**Validates: Requirements 8.5, 8.6**
"""
from django.core import mail
from django.urls import reverse
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIClient

from accounts.models import User

_local = st.text(alphabet="abcdefghijklmnopqrstuvwxyz0123456789", min_size=1, max_size=12)
_valid_email = st.builds(lambda local: f"{local}@example.com", _local)
_invalid_email = st.one_of(
    st.just(""),
    _local,  # no "@"
    st.builds(lambda local: f"{local}@", _local),
    st.builds(lambda local: f"@{local}.com", _local),
    st.builds(lambda local: f"{local} {local}@example.com", _local),
)
_invalid_role = st.text(min_size=1, max_size=10).filter(lambda r: r not in ("admin", "member"))
_casing = st.lists(st.booleans(), min_size=40, max_size=40)


def _recase(email, flags):
    return "".join(c.upper() if flags[i % len(flags)] else c.lower() for i, c in enumerate(email))


class RejectedInvitePropertyTest(TestCase):
    def setUp(self):
        admin = User.objects.filter(email="admin-root@example.com").first()
        if admin is None:
            admin = User.objects.create_user("admin-root@example.com", password="Passw0rd!long1",
                                             full_name="Root", role="admin")
        self.client = APIClient()
        self.client.force_authenticate(admin)
        self.url = reverse("admin-member-invite")

    def _assert_rejected(self, payload):
        before = User.objects.count()
        mail.outbox.clear()
        response = self.client.post(self.url, payload, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(User.objects.count(), before)
        self.assertEqual(len(mail.outbox), 0)

    @settings(max_examples=100, deadline=None)
    @given(local=_local, flags=_casing)
    def test_duplicate_email_any_casing_rejected(self, local, flags):
        """Feature: django-backend-setup, Property 12: Rejected invites leave no trace"""
        existing = f"{local}@example.com"
        User.objects.get_or_create(email=existing, defaults={"full_name": "Existing"})
        self._assert_rejected({"email": _recase(existing, flags), "full_name": "Dup"})

    @settings(max_examples=100, deadline=None)
    @given(email=_invalid_email)
    def test_invalid_email_rejected(self, email):
        """Feature: django-backend-setup, Property 12: Rejected invites leave no trace"""
        self._assert_rejected({"email": email, "full_name": "Bad Email"})

    @settings(max_examples=100, deadline=None)
    @given(email=_valid_email, role=_invalid_role)
    def test_invalid_role_rejected(self, email, role):
        """Feature: django-backend-setup, Property 12: Rejected invites leave no trace"""
        self._assert_rejected({"email": email, "full_name": "Bad Role", "role": role})
