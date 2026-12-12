"""Property test for the IsOwnerOrAdmin decision rule.
Feature: django-backend-setup, Property 9: IsOwnerOrAdmin decision rule
**Validates: Requirements 7.3, 7.4, 7.5**
"""
from types import SimpleNamespace

from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase

from accounts.models import Role, User
from accounts.permissions import IsOwnerOrAdmin

# How the object relates to the request user.
RELATIONS = [
    "self_user",       # the object is the request User itself
    "other_user",      # the object is a different User
    "user_attr_self",  # obj.user is the request User
    "user_attr_other",
    "owner_attr_self",  # obj.owner is the request User
    "owner_attr_other",
    "no_owner",        # neither attribute present
]
OWNED_BY_REQUESTER = {"self_user", "user_attr_self", "owner_attr_self"}


class IsOwnerOrAdminPropertyTest(TestCase):
    @settings(max_examples=100, deadline=None)
    @given(
        role=st.sampled_from([Role.ADMIN, Role.MEMBER]),
        is_active=st.booleans(),
        relation=st.sampled_from(RELATIONS),
        other_role=st.sampled_from([Role.ADMIN, Role.MEMBER]),
    )
    def test_decision_rule(self, role, is_active, relation, other_role):
        """Feature: django-backend-setup, Property 9: IsOwnerOrAdmin decision rule"""
        requester = User.objects.create_user(
            email="requester@example.com", password="pw", role=role, is_active=is_active
        )
        other = User.objects.create_user(
            email="other@example.com", password="pw", role=other_role
        )

        if relation == "self_user":
            obj = requester
        elif relation == "other_user":
            obj = other
        elif relation == "user_attr_self":
            obj = SimpleNamespace(user=requester)
        elif relation == "user_attr_other":
            obj = SimpleNamespace(user=other)
        elif relation == "owner_attr_self":
            obj = SimpleNamespace(owner=requester)
        elif relation == "owner_attr_other":
            obj = SimpleNamespace(owner=other)
        else:
            obj = SimpleNamespace()

        request = SimpleNamespace(user=requester)
        granted = IsOwnerOrAdmin().has_object_permission(request, None, obj)

        expected = is_active and (
            role == Role.ADMIN or relation in OWNED_BY_REQUESTER
        )
        self.assertEqual(granted, expected)
