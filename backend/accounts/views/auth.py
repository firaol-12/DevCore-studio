"""Authentication endpoints: login, refresh, logout and password reset."""
from django.core.exceptions import ValidationError as DjangoValidationError
from drf_spectacular.utils import OpenApiResponse, extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from ..serializers import (
    ActiveTokenRefreshSerializer,
    LoginSerializer,
    LogoutSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
)
from ..services import InvalidResetTokenError, confirm_password_reset, request_password_reset
from ..throttles import PasswordResetThrottle

RESET_REQUEST_MESSAGE = "If an account with that email exists, a password reset link has been sent."
INVALID_TOKEN_MESSAGE = "Invalid or expired token."

DetailSerializer = inline_serializer("Detail", {"detail": serializers.CharField()})
LoginResponseSerializer = inline_serializer(
    "LoginResponse",
    {
        "access": serializers.CharField(),
        "refresh": serializers.CharField(),
        "user": inline_serializer(
            "LoginUser",
            {
                "id": serializers.IntegerField(),
                "email": serializers.EmailField(),
                "full_name": serializers.CharField(),
                "role": serializers.CharField(),
            },
        ),
    },
)
RefreshResponseSerializer = inline_serializer("RefreshResponse", {"access": serializers.CharField()})


@extend_schema(
    request=LoginSerializer,
    responses={200: LoginResponseSerializer, 401: DetailSerializer},
    auth=[],
    summary="Log in with email and password",
)
class LoginView(TokenObtainPairView):
    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = LoginSerializer


@extend_schema(
    request=ActiveTokenRefreshSerializer,
    responses={200: RefreshResponseSerializer, 401: DetailSerializer},
    auth=[],
    summary="Exchange a refresh token for a new access token",
)
class RefreshView(TokenRefreshView):
    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = ActiveTokenRefreshSerializer


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    @extend_schema(
        request=LogoutSerializer,
        responses={205: OpenApiResponse(description="Refresh token revoked."), 400: DetailSerializer, 401: DetailSerializer},
        summary="Revoke a refresh token",
    )
    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            RefreshToken(serializer.validated_data["refresh"]).blacklist()
        except TokenError:
            return Response({"detail": "Invalid or expired token."}, status=status.HTTP_400_BAD_REQUEST)
        return Response(status=status.HTTP_205_RESET_CONTENT)


class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [PasswordResetThrottle]

    @extend_schema(
        request=PasswordResetRequestSerializer,
        responses={200: DetailSerializer, 429: DetailSerializer},
        auth=[],
        summary="Request a password reset email",
    )
    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        request_password_reset(serializer.validated_data["email"])
        return Response({"detail": RESET_REQUEST_MESSAGE}, status=status.HTTP_200_OK)


class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(
        request=PasswordResetConfirmSerializer,
        responses={200: DetailSerializer, 400: DetailSerializer},
        auth=[],
        summary="Set a new password using a reset or invite token",
    )
    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            confirm_password_reset(data["uid"], data["token"], data["new_password"])
        except InvalidResetTokenError:
            return Response({"detail": INVALID_TOKEN_MESSAGE}, status=status.HTTP_400_BAD_REQUEST)
        except DjangoValidationError as exc:
            return Response({"new_password": list(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"detail": "Password has been set."}, status=status.HTTP_200_OK)
