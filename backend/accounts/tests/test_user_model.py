"""Unit tests for the custom User model and its manager.
Validates: Requirements 3.3, 3.7, 3.8
"""
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.test import TestCase

from accounts.models import Role

User = get_user_model()


class UserManagerTests(TestCase):
    def test_create_user_without_email_raises_validation_error(self):
        for email in (None, "", "   "):
            with self.subTest(email=email):
                with self.assertRaises(ValidationError):
                    User.objects.create_user(email=email, password="pw12345!")

    def test_create_superuser_sets_admin_role_and_flags(self):
        user = User.objects.create_superuser(email="root@example.com", password="pw12345!")
        self.assertEqual(user.role, Role.ADMIN)
        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_superuser)

    def test_create_superuser_overrides_conflicting_role(self):
        user = User.objects.create_superuser(
            email="root2@example.com", password="pw12345!", role=Role.MEMBER
        )
        self.assertEqual(user.role, Role.ADMIN)

    def test_create_user_default_role_is_member(self):
        user = User.objects.create_user(email="m@example.com", password="pw12345!")
        self.assertEqual(user.role, Role.MEMBER)
        self.assertFalse(user.is_staff)
        self.assertFalse(user.is_superuser)

    def test_create_user_without_password_has_unusable_password(self):
        user = User.objects.create_user(email="nopw@example.com")
        self.assertFalse(user.has_usable_password())

    def test_create_user_with_password_stores_hash(self):
        user = User.objects.create_user(email="pw@example.com", password="pw12345!")
        self.assertNotEqual(user.password, "pw12345!")
        self.assertTrue(user.check_password("pw12345!"))
