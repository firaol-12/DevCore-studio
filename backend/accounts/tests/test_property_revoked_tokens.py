"""Property test for revoked refresh tokens.
Feature: django-backend-setup, Property 5: Revoked refresh tokens are unusable
**Validates: Requirements 5.2, 5.3, 5.6, 6.7, 9.2**
"""
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIClient
from accounts.models import Role, User
from accounts.tokens import account_token_generator, build_uid
PASSWORD = "Orig!nal-Pass-8812"
NEW_PASSWORD = "Zx9!reset-Pass-4471"
class RevokedTokensPropertyTest(TestCase):
    def _login(self, client, email, password=PASSWORD):
        resp = client.post("/api/auth/login/", {"email": email, "password": password}, format="json")
        self.assertEqual(resp.status_code, 200, resp.content)
        return resp.data
    def _refresh_status(self, refresh):
        return APIClient().post("/api/auth/refresh/", {"refresh": refresh}, format="json").status_code
    def _make_user(self, n_tokens):
        user = User.objects.create_user("revoke.member@example.com", PASSWORD, full_name="M")
        logins = [self._login(APIClient(), user.email) for _ in range(n_tokens)]
        return user, logins
    @settings(max_examples=100, deadline=None)
    @given(n_tokens=st.integers(1, 4), data=st.data())
    def test_logout_revokes_only_that_token(self, n_tokens, data):
        """Feature: django-backend-setup, Property 5: Revoked refresh tokens are unusable"""
        user, logins = self._make_user(n_tokens)
        idx = data.draw(st.integers(0, n_tokens - 1))
        for login in logins:
            self.assertEqual(self._refresh_status(login["refresh"]), 200)
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION="Bearer " + logins[idx]["access"])
        resp = client.post("/api/auth/logout/", {"refresh": logins[idx]["refresh"]}, format="json")
        self.assertEqual(resp.status_code, 205)
        self.assertEqual(self._refresh_status(logins[idx]["refresh"]), 401)
    @settings(max_examples=100, deadline=None)
    @given(n_tokens=st.integers(1, 4))
    def test_deactivation_revokes_all_tokens(self, n_tokens):
        """Feature: django-backend-setup, Property 5: Revoked refresh tokens are unusable"""
        user, logins = self._make_user(n_tokens)
        User.objects.create_user("revoke.admin@example.com", PASSWORD, full_name="A", role=Role.ADMIN)
        admin_login = self._login(APIClient(), "revoke.admin@example.com")
        client = APIClient()
        client.credentials(HTTP_AUTHORIZATION="Bearer " + admin_login["access"])
        resp = client.post(f"/api/admin/members/{user.pk}/deactivate/")
        self.assertEqual(resp.status_code, 200, resp.content)
        for login in logins:
            self.assertEqual(self._refresh_status(login["refresh"]), 401)
    @settings(max_examples=100, deadline=None)
    @given(n_tokens=st.integers(1, 4))
    def test_password_reset_confirm_revokes_all_tokens(self, n_tokens):
        """Feature: django-backend-setup, Property 5: Revoked refresh tokens are unusable"""
        user, logins = self._make_user(n_tokens)
        payload = {
            "uid": build_uid(user),
            "token": account_token_generator.make_token(user),
            "new_password": NEW_PASSWORD,
        }
        resp = APIClient().post("/api/auth/password-reset/confirm/", payload, format="json")
        self.assertEqual(resp.status_code, 200, resp.content)
        for login in logins:
            self.assertEqual(self._refresh_status(login["refresh"]), 401)
