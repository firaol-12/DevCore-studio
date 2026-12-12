"""Property test for role validation.

Feature: django-backend-setup, Property 3: Role validation

**Validates: Requirements 3.3, 8.3, 8.6**
"""
from django.core.exceptions import ValidationError
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase

from accounts.models import User
from accounts.serializers import InviteSerializer

_VALID = {"admin", "member"}
_roles = st.one_of(
    st.text(max_size=20),
    st.sampled_from(["admin", "member", "Admin", "MEMBER", " admin", "member ", "", "owner"]),
)


class RoleValidationPropertyTests(TestCase):
    @settings(max_examples=100, deadline=None)
    @given(role=_roles)
    def test_model_and_serializer_accept_iff_admin_or_member(self, role):
        # Feature: django-backend-setup, Property 3: Role validation
        user = User(email="role@example.com", full_name="Role Test", role=role)
        user.set_password("S3cure-pass-word!")
        try:
            user.full_clean()
            model_ok = True
        except ValidationError as exc:
            self.assertIn("role", exc.message_dict)
            model_ok = False

        serializer = InviteSerializer(
            data={"email": "invitee@example.com", "full_name": "Invitee", "role": role}
        )
        serializer_ok = serializer.is_valid()
        if not serializer_ok:
            self.assertIn("role", serializer.errors)

        expected = role in _VALID
        self.assertEqual(model_ok, expected)
        self.assertEqual(serializer_ok, expected)

    @settings(max_examples=100, deadline=None)
    @given(name=st.text(min_size=1, max_size=20))
    def test_user_without_role_defaults_to_member(self, name):
        # Feature: django-backend-setup, Property 3: Role validation
        user = User.objects.create_user(email="default@example.com", password="x", full_name=name)
        user.refresh_from_db()
        self.assertEqual(user.role, "member")
