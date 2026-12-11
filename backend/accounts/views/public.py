"""Public endpoints that need no authentication."""
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

HealthResponseSerializer = inline_serializer("HealthResponse", {"status": serializers.CharField()})


class HealthView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(responses={200: HealthResponseSerializer}, auth=[], summary="Health check")
    def get(self, request):
        return Response({"status": "ok"})
