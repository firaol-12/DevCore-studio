"""Unit tests for login, refresh, logout and password reset endpoints.

Validates: Requirements 14.1, 14.2, 14.3, 14.7, 14.8
"""
from datetime import timedelta

from django.core.cache import cache
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from freezegun import freeze_time
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import User
from accounts.tokens import account_token_generator, build_uid

PASSWORD = "Correct-Horse-9-Battery"
NEW_PASSWORD = "Another-Strong-Pass-42"


class AuthApiTestCase(TestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        self.client = APIClient()
        self.user = User.objects.create_user(
            "member@example.com", password=PASSWORD, full_name="Mem Ber"
        )

    def login(self, email="member@example.com", password=PASSWORD):
        return self.client.post(
            reverse("auth-login"), {"email": email, "password": password}, format="json"
        )


class LoginTests(AuthApiTestCase):
    def test_login_success(self):
        response = self.login()
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["email"], "member@example.com")
        self.assertEqual(response.data["user"]["role"], "member")

    def test_wrong_password_and_unknown_email_give_same_401(self):
        wrong = self.login(password="nope-nope-nope")
        unknown = self.login(email="ghost@example.com")
        self.assertEqual(wrong.status_code, 401)
        self.assertEqual(unknown.status_code, 401)
        self.assertEqual(wrong.data["detail"], unknown.data["detail"])

    def test_inactive_user_gets_same_401(self):
        self.user.is_active = False
        self.user.save()
        response = self.login()
        self.assertEqual(response.status_code, 401)
        self.assertEqual(
            response.data["detail"], self.login(email="ghost@example.com").data["detail"]
        )


class RefreshAndLogoutTests(AuthApiTestCase):
    def test_refresh_success(self):
        refresh = self.login().data["refresh"]
        response = self.client.post(reverse("auth-refresh"), {"refresh": refresh}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)

    def test_blacklisted_refresh_rejected(self):
        data = self.login().data
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {data['access']}")
        logout = self.client.post(reverse("auth-logout"), {"refresh": data["refresh"]}, format="json")
        self.assertEqual(logout.status_code, 205)
        self.client.credentials()
        response = self.client.post(
            reverse("auth-refresh"), {"refresh": data["refresh"]}, format="json"
        )
        self.assertEqual(response.status_code, 401)

    def test_logout_invalid_token_returns_400(self):
        access = self.login().data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        response = self.client.post(reverse("auth-logout"), {"refresh": "garbage"}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_logout_without_access_token_returns_401(self):
        refresh = str(RefreshToken.for_user(self.user))
        response = self.client.post(reverse("auth-logout"), {"refresh": refresh}, format="json")
        self.assertEqual(response.status_code, 401)


class PasswordResetConfirmTests(AuthApiTestCase):
    def confirm(self, uid, token, password=NEW_PASSWORD):
        return self.client.post(
            reverse("auth-password-reset-confirm"),
            {"uid": uid, "token": token, "new_password": password},
            format="json",
        )

    def test_valid_token_sets_password(self):
        token = account_token_generator.make_token(self.user)
        response = self.confirm(build_uid(self.user), token)
        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(NEW_PASSWORD))
        self.assertEqual(self.login(password=NEW_PASSWORD).status_code, 200)

    def test_invalid_token_returns_400(self):
        response = self.confirm(build_uid(self.user), "bad-token")
        self.assertEqual(response.status_code, 400)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(PASSWORD))

    def test_expired_token_returns_400(self):
        with freeze_time(timezone.now()) as frozen:
            token = account_token_generator.make_token(self.user)
            frozen.tick(timedelta(hours=2))
            response = self.confirm(build_uid(self.user), token)
        self.assertEqual(response.status_code, 400)

    def test_reused_token_returns_400(self):
        token = account_token_generator.make_token(self.user)
        uid = build_uid(self.user)
        self.assertEqual(self.confirm(uid, token).status_code, 200)
        self.assertEqual(self.confirm(uid, token, "Yet-Another-Pass-77").status_code, 400)


class PasswordResetThrottleTests(AuthApiTestCase):
    def test_sixth_request_returns_429(self):
        url = reverse("auth-password-reset")
        for _ in range(5):
            response = self.client.post(url, {"email": "member@example.com"}, format="json")
            self.assertEqual(response.status_code, 200)
        response = self.client.post(url, {"email": "member@example.com"}, format="json")
        self.assertEqual(response.status_code, 429)
