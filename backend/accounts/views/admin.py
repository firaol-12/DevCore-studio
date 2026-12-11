"""Admin endpoints: invite and deactivate members."""
from django.contrib.auth import get_user_model
from django.http import Http404
from drf_spectacular.utils import OpenApiResponse, extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.exceptions import AuthenticationFailed, NotAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..permissions import IsAdmin
from ..serializers import InviteSerializer, MemberSerializer
from ..services import MailerError, SelfDeactivationError, deactivate_member, invite_member

DetailSerializer = inline_serializer("AdminDetail", {"detail": serializers.CharField()})


class InviteMemberView(APIView):
    permission_classes = [IsAdmin]

    @extend_schema(
        request=InviteSerializer,
        responses={
            201: MemberSerializer,
            400: DetailSerializer,
            401: DetailSerializer,
            403: DetailSerializer,
            502: DetailSerializer,
        },
        summary="Invite a new member by email (admin only)",
    )
    def post(self, request):
        serializer = InviteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        try:
            user = invite_member(data["email"], data["full_name"], data.get("role"))
        except MailerError:
            return Response(
                {"detail": "The invite email could not be sent. Please try again later."},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        return Response(MemberSerializer(user).data, status=status.HTTP_201_CREATED)


class DeactivateMemberView(APIView):
    """Deactivate a member. Anyone who is not an admin (including anonymous) gets 404."""

    permission_classes = [IsAdmin]

    def permission_denied(self, request, message=None, code=None):
        raise Http404

    def handle_exception(self, exc):
        # Bad, expired or missing credentials must not reveal this endpoint either.
        if isinstance(exc, (NotAuthenticated, AuthenticationFailed)):
            exc = Http404()
        return super().handle_exception(exc)

    @extend_schema(
        request=None,
        responses={
            200: MemberSerializer,
            400: DetailSerializer,
            404: DetailSerializer,
        },
        summary="Deactivate a member and revoke their refresh tokens (admin only)",
    )
    def post(self, request, pk):
        target = get_user_model().objects.filter(pk=pk).first()
        if target is None:
            raise Http404
        try:
            deactivate_member(request.user, target)
        except SelfDeactivationError:
            return Response(
                {"detail": "You cannot deactivate your own account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(MemberSerializer(target).data, status=status.HTTP_200_OK)
