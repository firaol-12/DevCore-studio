"""Property test for the password reset request endpoint.
Feature: django-backend-setup, Property 6: Password reset request is uniform and mails only active users
**Validates: Requirements 6.1, 6.2**
"""
from django.conf import settings as dj_settings
from django.core import mail
from django.core.cache import cache
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIClient

from accounts.models import User

_local = st.text(
    alphabet="abcdefghijklmnopqrstuvwxyz0123456789._-", min_size=1, max_size=15
).filter(lambda s: s[0].isalnum() and s[-1].isalnum() and ".." not in s)
_domain = st.text(alphabet="abcdefghijklmnopqrstuvwxyz0123456789", min_size=1, max_size=10)
_email = st.builds(lambda a, b, c: f"{a}@{b}.{c}", _local, _domain, st.sampled_from(["com", "org", "io"]))
# state: 'active' user exists, 'inactive' user exists, 'unknown' no user
_case = st.tuples(_email, st.sampled_from(["active", "inactive", "unknown"]), st.booleans())


class PasswordResetRequestPropertyTest(TestCase):
    # Feature: django-backend-setup, Property 6: Password reset request is uniform and mails only active users
    @settings(max_examples=100, deadline=None)
    @given(case=_case)
    def test_uniform_response_and_mail_only_for_active(self, case):
        email, state, upper = case
        cache.clear()  # reset the 5/hour throttle between examples
        mail.outbox.clear()
        if state != "unknown":
            User.objects.create_user(
                email=email, password="Str0ng-pass-123", is_active=(state == "active")
            )
        submitted = email.upper() if upper else email
        client = APIClient()
        response = client.post("/api/auth/password-reset/", {"email": submitted}, format="json")

        # Uniform response for every address
        self.assertEqual(response.status_code, 200)
        baseline = APIClient().post(
            "/api/auth/password-reset/", {"email": "nobody-zzz@nowhere.example"}, format="json"
        )
        self.assertEqual(response.json(), baseline.json())

        # Mail only for active users (baseline address is unknown, so it adds none)
        if state == "active":
            self.assertEqual(len(mail.outbox), 1)
            msg = mail.outbox[0]
            self.assertIn(email.lower(), [r.lower() for r in msg.to])
            self.assertIn(dj_settings.FRONTEND_BASE_URL.rstrip("/"), msg.body)
            self.assertIn("token=", msg.body)
        else:
            self.assertEqual(len(mail.outbox), 0)
