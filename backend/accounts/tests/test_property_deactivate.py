"""Property test for member deactivation.
Feature: django-backend-setup, Property 13: Deactivation is effective and idempotent
**Validates: Requirements 9.1, 9.3, 9.7**
"""
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIClient

from accounts.models import Role, User

PASSWORD = "Orig!nal-Pass-8812"


class DeactivationPropertyTest(TestCase):
    @settings(max_examples=100, deadline=None)
    @given(
        start_active=st.booleans(),
        n_tokens=st.integers(1, 3),
        repeats=st.integers(1, 3),
    )
    def test_deactivation_is_effective_and_idempotent(self, start_active, n_tokens, repeats):
        """Feature: django-backend-setup, Property 13: Deactivation is effective and idempotent"""
        target = User.objects.create_user("deact.target@example.com", PASSWORD, full_name="T")
        User.objects.create_user("deact.admin@example.com", PASSWORD, full_name="A", role=Role.ADMIN)

        # Obtain tokens while the target can still log in.
        logins = []
        for _ in range(n_tokens):
            resp = APIClient().post(
                "/api/auth/login/", {"email": target.email, "password": PASSWORD}, format="json"
            )
            self.assertEqual(resp.status_code, 200, resp.content)
            logins.append(resp.data)
        if not start_active:
            User.objects.filter(pk=target.pk).update(is_active=False)

        admin_login = APIClient().post(
            "/api/auth/login/", {"email": "deact.admin@example.com", "password": PASSWORD}, format="json"
        )
        admin = APIClient()
        admin.credentials(HTTP_AUTHORIZATION="Bearer " + admin_login.data["access"])

        for _ in range(repeats):
            resp = admin.post(f"/api/admin/members/{target.pk}/deactivate/")
            self.assertEqual(resp.status_code, 200, resp.content)
            self.assertFalse(resp.data["is_active"])
            target.refresh_from_db()
            self.assertFalse(target.is_active)

            login = APIClient().post(
                "/api/auth/login/", {"email": target.email, "password": PASSWORD}, format="json"
            )
            self.assertEqual(login.status_code, 401)
            for tokens in logins:
                client = APIClient()
                client.credentials(HTTP_AUTHORIZATION="Bearer " + tokens["access"])
                resp = client.post("/api/auth/logout/", {"refresh": tokens["refresh"]}, format="json")
                self.assertEqual(resp.status_code, 401)
                refresh = APIClient().post("/api/auth/refresh/", {"refresh": tokens["refresh"]}, format="json")
                self.assertEqual(refresh.status_code, 401)
