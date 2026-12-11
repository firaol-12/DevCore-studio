"""Serializers for the auth endpoints."""
from django.contrib.auth import get_user_model
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer, TokenRefreshSerializer
from rest_framework_simplejwt.settings import api_settings

GENERIC_LOGIN_FAILURE = "No active account found with the given credentials"


class LoginSerializer(TokenObtainPairSerializer):
    """Email and password login. Every failure returns the same generic message."""

    default_error_messages = {"no_active_account": GENERIC_LOGIN_FAILURE}

    def validate(self, attrs):
        email = attrs.get(self.username_field)
        if isinstance(email, str):
            attrs[self.username_field] = email.strip().lower()
        try:
            data = super().validate(attrs)
        except AuthenticationFailed:
            raise AuthenticationFailed(GENERIC_LOGIN_FAILURE, "no_active_account")
        user = self.user
        data["user"] = {
            "id": user.pk,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
        }
        return data


class ActiveTokenRefreshSerializer(TokenRefreshSerializer):
    """Refresh serializer that also rejects missing or inactive users.

    The blacklist check runs while the refresh token is parsed in the parent
    validate(); the user check runs before any new token is issued.
    """

    def validate(self, attrs):
        # Token parsing raises TokenError for invalid, expired or blacklisted tokens.
        refresh = self.token_class(attrs["refresh"])
        user_id = refresh.payload.get(api_settings.USER_ID_CLAIM)
        user = None
        if user_id is not None:
            user = (
                get_user_model()
                .objects.filter(**{api_settings.USER_ID_FIELD: user_id})
                .first()
            )
        if user is None or not user.is_active:
            raise AuthenticationFailed(
                self.error_messages["no_active_account"], "no_active_account"
            )
        return super().validate(attrs)


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField(write_only=True)


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, trim_whitespace=False)


class InviteSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=255)
    full_name = serializers.CharField(max_length=150)
    role = serializers.ChoiceField(choices=["admin", "member"], default="member")

    def validate_email(self, value):
        value = value.strip().lower()
        if get_user_model().objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value


class MemberSerializer(serializers.ModelSerializer):
    class Meta:
        model = get_user_model()
        fields = ["id", "email", "full_name", "role", "is_active"]
        read_only_fields = fields
