"""Property test for the IsAdmin and CanPublish permission classes.
Feature: django-backend-setup, Property 8: IsAdmin and CanPublish decision rule
**Validates: Requirements 7.1, 7.2, 7.6**
"""
from django.contrib.auth.models import AnonymousUser
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIRequestFactory

from accounts.models import Role, User
from accounts.permissions import CanPublish, IsAdmin


class AdminPermissionPropertyTest(TestCase):
    @settings(max_examples=100, deadline=None)
    @given(role=st.sampled_from([Role.ADMIN, Role.MEMBER]), active=st.booleans(),
           anonymous=st.booleans())
    def test_is_admin_and_can_publish_decision_rule(self, role, active, anonymous):
        """Feature: django-backend-setup, Property 8: IsAdmin and CanPublish decision rule"""
        if anonymous:
            user = AnonymousUser()
        else:
            user = User(email="perm@example.com", role=role, is_active=active)
        request = APIRequestFactory().get("/")
        request.user = user
        expected = (not anonymous) and active and role == Role.ADMIN
        self.assertIs(IsAdmin().has_permission(request, None), expected)
        self.assertIs(CanPublish().has_permission(request, None), expected)
