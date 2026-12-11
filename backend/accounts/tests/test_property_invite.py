"""Property test for the admin invite endpoint.
Feature: django-backend-setup, Property 11: Invite creates an inactive user and sends one link
**Validates: Requirements 8.1, 8.2, 8.3**
"""
from django.conf import settings as dj_settings
from django.core import mail
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIClient

from accounts.models import Role, User

_local = st.text(
    alphabet="abcdefghijklmnopqrstuvwxyz0123456789._-", min_size=1, max_size=15
).filter(lambda s: s[0].isalnum() and s[-1].isalnum() and ".." not in s)
_domain = st.text(alphabet="abcdefghijklmnopqrstuvwxyz0123456789", min_size=1, max_size=10)
_email = st.builds(lambda a, b, c: f"{a}@{b}.{c}", _local, _domain, st.sampled_from(["com", "org", "io"]))
_full_name = st.text(
    alphabet=st.characters(blacklist_categories=("Cs", "Cc", "Zl", "Zp")), min_size=1, max_size=150
).filter(lambda s: s.strip() != "")
_role = st.sampled_from([None, "admin", "member"])


class InvitePropertyTest(TestCase):
    # Feature: django-backend-setup, Property 11: Invite creates an inactive user and sends one link
    @settings(max_examples=100, deadline=None)
    @given(email=_email, full_name=_full_name, role=_role)
    def test_invite_creates_inactive_user_and_sends_one_link(self, email, full_name, role):
        mail.outbox.clear()
        admin, _ = User.objects.get_or_create(
            email="admin-prop11@example.com",
            defaults={"role": Role.ADMIN, "full_name": "Admin"},
        )
        before = User.objects.count()
        client = APIClient()
        client.force_authenticate(user=admin)
        payload = {"email": email, "full_name": full_name}
        if role is not None:
            payload["role"] = role

        response = client.post("/api/admin/members/invite/", payload, format="json")

        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(User.objects.count(), before + 1)
        user = User.objects.get(email__iexact=email)
        self.assertFalse(user.is_active)
        self.assertEqual(user.role, role or "member")

        self.assertEqual(len(mail.outbox), 1)
        msg = mail.outbox[0]
        self.assertEqual([r.lower() for r in msg.to], [email.lower()])
        self.assertIn(dj_settings.FRONTEND_BASE_URL.rstrip("/"), msg.body)
        self.assertIn("token=", msg.body)
