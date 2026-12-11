"""Property test for the admin endpoint access matrix.
Feature: django-backend-setup, Property 10: Admin endpoint access matrix
**Validates: Requirements 7.8, 8.7, 9.6**
"""
from django.core import mail
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIClient

from accounts.models import Role, User

INVITE_URL = "/api/admin/members/invite/"


def _deactivate_url(pk):
    return f"/api/admin/members/{pk}/deactivate/"


class AdminAccessMatrixPropertyTest(TestCase):
    @settings(max_examples=100, deadline=None)
    @given(
        anonymous=st.booleans(),
        target_role=st.sampled_from([Role.ADMIN, Role.MEMBER]),
        target_active=st.booleans(),
        invite_local=st.text(alphabet="abcdefghijklmnopqrstuvwxyz0123456789", min_size=1, max_size=12),
        invite_role=st.sampled_from([Role.ADMIN, Role.MEMBER]),
        full_name=st.text(min_size=1, max_size=30),
        missing_id=st.booleans(),
    )
    def test_non_admin_callers_are_rejected_without_side_effects(
        self, anonymous, target_role, target_active, invite_local, invite_role,
        full_name, missing_id,
    ):
        """Feature: django-backend-setup, Property 10: Admin endpoint access matrix"""
        caller = None
        if not anonymous:
            caller, _ = User.objects.get_or_create(
                email="caller@example.com",
                defaults={"role": Role.MEMBER, "is_active": True, "full_name": "Caller"},
            )
        target, _ = User.objects.get_or_create(email="target@example.com")
        target.role, target.is_active = target_role, target_active
        target.save()

        client = APIClient()
        if caller is not None:
            client.force_authenticate(user=caller)

        users_before = User.objects.count()
        mail.outbox.clear()
        invite_email = f"{invite_local}@invited.example.com"

        response = client.post(
            INVITE_URL,
            {"email": invite_email, "full_name": full_name, "role": invite_role},
            format="json",
        )
        self.assertEqual(response.status_code, 401 if anonymous else 403)
        self.assertEqual(User.objects.count(), users_before)
        self.assertFalse(User.objects.filter(email=invite_email).exists())
        self.assertEqual(len(mail.outbox), 0)

        pk = target.pk + 1000 if missing_id else target.pk
        response = client.post(_deactivate_url(pk))
        self.assertEqual(response.status_code, 404)
        target.refresh_from_db()
        self.assertEqual(target.is_active, target_active)
        self.assertEqual(target.role, target_role)
        self.assertEqual(User.objects.count(), users_before)
