"""Unit tests for admin permissions, invite and deactivate endpoints.

**Validates: Requirements 14.4, 14.5, 14.6, 14.7**
"""
from unittest import mock

from django.core import mail
from django.test import TestCase
from rest_framework.test import APIClient, APIRequestFactory
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import Role, User
from accounts.permissions import CanPublish, IsAdmin, IsOwnerOrAdmin

PASSWORD = "Orig!nal-Pass-8812"
INVITE_URL = "/api/admin/members/invite/"


def deactivate_url(pk):
    return f"/api/admin/members/{pk}/deactivate/"


class AdminTestBase(TestCase):
    def setUp(self):
        self.admin = User.objects.create_user("admin@example.com", PASSWORD, full_name="Admin", role=Role.ADMIN)
        self.member = User.objects.create_user("member@example.com", PASSWORD, full_name="Member")
        self.admin_client = self.client_for(self.admin)
        self.member_client = self.client_for(self.member)
        self.anon_client = APIClient()

    @staticmethod
    def client_for(user):
        client = APIClient()
        client.force_authenticate(user)
        return client


class PermissionClassTests(AdminTestBase):
    def _request(self, user):
        request = APIRequestFactory().get("/")
        request.user = user
        return request

    def test_is_admin(self):
        perm = IsAdmin()
        self.assertTrue(perm.has_permission(self._request(self.admin), None))
        self.assertFalse(perm.has_permission(self._request(self.member), None))
        from django.contrib.auth.models import AnonymousUser

        self.assertFalse(perm.has_permission(self._request(AnonymousUser()), None))

    def test_can_publish_admin_only(self):
        perm = CanPublish()
        self.assertTrue(perm.has_permission(self._request(self.admin), None))
        self.assertFalse(perm.has_permission(self._request(self.member), None))

    def test_is_owner_or_admin_object_permission(self):
        perm = IsOwnerOrAdmin()
        other = User.objects.create_user("other@example.com", PASSWORD, full_name="O")
        self.assertTrue(perm.has_object_permission(self._request(self.admin), None, other))
        self.assertTrue(perm.has_object_permission(self._request(self.member), None, self.member))
        self.assertFalse(perm.has_object_permission(self._request(self.member), None, other))

    def test_inactive_admin_denied(self):
        self.admin.is_active = False
        self.assertFalse(IsAdmin().has_permission(self._request(self.admin), None))

    def test_invite_denies_member_403_and_anonymous_401(self):
        self.assertEqual(self.member_client.post(INVITE_URL, {}, format="json").status_code, 403)
        self.assertEqual(self.anon_client.post(INVITE_URL, {}, format="json").status_code, 401)

    def test_deactivate_hides_endpoint_with_404(self):
        url = deactivate_url(self.member.pk)
        self.assertEqual(self.member_client.post(url).status_code, 404)
        self.assertEqual(self.anon_client.post(url).status_code, 404)


class InviteTests(AdminTestBase):
    def payload(self, **kw):
        data = {"email": "new@example.com", "full_name": "New Person", "role": "member"}
        data.update(kw)
        return data

    def test_invite_success_sends_email(self):
        resp = self.admin_client.post(INVITE_URL, self.payload(), format="json")
        self.assertEqual(resp.status_code, 201)
        self.assertEqual(resp.data["email"], "new@example.com")
        self.assertEqual(resp.data["role"], "member")
        self.assertFalse(resp.data["is_active"])
        user = User.objects.get(email="new@example.com")
        self.assertFalse(user.is_active)
        self.assertFalse(user.has_usable_password())
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ["new@example.com"])
        self.assertIn("reset-password?uid=", mail.outbox[0].body)

    def test_invite_admin_role(self):
        resp = self.admin_client.post(INVITE_URL, self.payload(role="admin"), format="json")
        self.assertEqual(resp.status_code, 201)
        self.assertEqual(User.objects.get(email="new@example.com").role, Role.ADMIN)

    def test_duplicate_email_rejected(self):
        resp = self.admin_client.post(INVITE_URL, self.payload(email="MEMBER@example.com"), format="json")
        self.assertEqual(resp.status_code, 400)
        self.assertIn("email", resp.data)
        self.assertEqual(len(mail.outbox), 0)
        self.assertEqual(User.objects.count(), 2)

    def test_invalid_role_rejected(self):
        resp = self.admin_client.post(INVITE_URL, self.payload(role="superuser"), format="json")
        self.assertEqual(resp.status_code, 400)
        self.assertIn("role", resp.data)
        self.assertFalse(User.objects.filter(email="new@example.com").exists())

    def test_mail_failure_returns_502_and_rolls_back(self):
        with mock.patch("accounts.services.send_mail", side_effect=Exception("smtp down")):
            resp = self.admin_client.post(INVITE_URL, self.payload(), format="json")
        self.assertEqual(resp.status_code, 502)
        self.assertFalse(User.objects.filter(email="new@example.com").exists())

    def test_member_denied(self):
        resp = self.member_client.post(INVITE_URL, self.payload(), format="json")
        self.assertEqual(resp.status_code, 403)
        self.assertFalse(User.objects.filter(email="new@example.com").exists())
        self.assertEqual(len(mail.outbox), 0)


class DeactivateTests(AdminTestBase):
    def test_deactivate_success(self):
        resp = self.admin_client.post(deactivate_url(self.member.pk))
        self.assertEqual(resp.status_code, 200)
        self.assertFalse(resp.data["is_active"])
        self.member.refresh_from_db()
        self.assertFalse(self.member.is_active)

    def test_self_deactivation_returns_400(self):
        resp = self.admin_client.post(deactivate_url(self.admin.pk))
        self.assertEqual(resp.status_code, 400)
        self.admin.refresh_from_db()
        self.assertTrue(self.admin.is_active)

    def test_unknown_id_returns_404(self):
        self.assertEqual(self.admin_client.post(deactivate_url(999999)).status_code, 404)

    def test_tokens_revoked(self):
        refresh = RefreshToken.for_user(self.member)
        self.assertEqual(BlacklistedToken.objects.count(), 0)
        self.admin_client.post(deactivate_url(self.member.pk))
        self.assertTrue(BlacklistedToken.objects.filter(token__jti=refresh["jti"]).exists())
        resp = APIClient().post("/api/auth/refresh/", {"refresh": str(refresh)}, format="json")
        self.assertEqual(resp.status_code, 401)

    def test_member_and_anonymous_get_404_and_user_unchanged(self):
        target = User.objects.create_user("target@example.com", PASSWORD, full_name="T")
        url = deactivate_url(target.pk)
        self.assertEqual(self.member_client.post(url).status_code, 404)
        self.assertEqual(self.anon_client.post(url).status_code, 404)
        target.refresh_from_db()
        self.assertTrue(target.is_active)
