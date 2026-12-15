"""Public chat endpoint and admin knowledge-base endpoints."""
import logging

from django.conf import settings
from django.db.models import Count
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.generics import DestroyAPIView, ListCreateAPIView
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdmin

from . import ingest, rag
from .models import KnowledgeChunk, KnowledgeDocument
from .serializers import (
    ChatRequestSerializer,
    ChatResponseSerializer,
    KnowledgeDocumentSerializer,
    PdfUploadSerializer,
)
from .throttles import ChatBurstThrottle, ChatThrottle

logger = logging.getLogger(__name__)

SyncResultSerializer = inline_serializer(
    "KnowledgeSyncResult",
    fields={
        "created": serializers.IntegerField(),
        "updated": serializers.IntegerField(),
        "removed": serializers.IntegerField(),
        "total": serializers.IntegerField(),
    },
)


class ChatView(APIView):
    """Answer a visitor question from the knowledge base (POST /api/chat/)."""

    authentication_classes = []
    permission_classes = [AllowAny]
    parser_classes = [JSONParser]
    throttle_classes = [ChatBurstThrottle, ChatThrottle]

    @extend_schema(request=ChatRequestSerializer, responses={200: ChatResponseSerializer})
    def post(self, request):
        serializer = ChatRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            result = rag.answer(
                serializer.validated_data["message"], serializer.validated_data["history"]
            )
        except rag.ChatUnavailable as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        return Response(result)


class KnowledgeDocumentListView(ListCreateAPIView):
    """List knowledge documents (``?source=pdf|site``) or upload a PDF (multipart ``file``)."""

    permission_classes = [IsAdmin]
    serializer_class = KnowledgeDocumentSerializer
    parser_classes = [MultiPartParser, FormParser]
    pagination_class = None

    def get_queryset(self):
        qs = KnowledgeDocument.objects.select_related("uploaded_by").order_by("-updated_at", "-id")
        source = self.request.query_params.get("source")
        if source in KnowledgeDocument.Source.values:
            qs = qs.filter(source=source)
        return qs

    @extend_schema(request=PdfUploadSerializer, responses={201: KnowledgeDocumentSerializer})
    def post(self, request, *args, **kwargs):
        upload = PdfUploadSerializer(data=request.data)
        upload.is_valid(raise_exception=True)
        try:
            document = ingest.ingest_pdf(
                upload.validated_data["file"], upload.validated_data["title"], request.user
            )
        except ingest.IngestError as exc:
            return Response({"file": [str(exc)]}, status=status.HTTP_400_BAD_REQUEST)
        data = KnowledgeDocumentSerializer(document, context=self.get_serializer_context()).data
        return Response(data, status=status.HTTP_201_CREATED)


class KnowledgeDocumentDetailView(DestroyAPIView):
    """Delete an uploaded PDF. Website documents follow the published content instead."""

    permission_classes = [IsAdmin]
    serializer_class = KnowledgeDocumentSerializer
    queryset = KnowledgeDocument.objects.filter(source=KnowledgeDocument.Source.PDF)

    def perform_destroy(self, instance):
        ingest.delete_document(instance)


class KnowledgeSyncView(APIView):
    """Re-index the published website content now (changed parts only)."""

    permission_classes = [IsAdmin]

    @extend_schema(request=None, responses={200: SyncResultSerializer})
    def post(self, request):
        result = ingest.sync_site_content()
        if result.get("skipped"):
            return Response(
                {"detail": "A sync is already running. Try again in a moment."},
                status=status.HTTP_409_CONFLICT,
            )
        return Response(result)


class KnowledgeStatusView(APIView):
    """Chatbot configuration and knowledge-base totals for the admin page."""

    permission_classes = [IsAdmin]

    @extend_schema(
        responses=inline_serializer(
            "KnowledgeStatus",
            fields={
                "llm_configured": serializers.BooleanField(),
                "model": serializers.CharField(),
                "fallback_models": serializers.ListField(child=serializers.CharField()),
                "embedding_model": serializers.CharField(),
                "documents": serializers.DictField(child=serializers.IntegerField()),
                "chunks": serializers.IntegerField(),
                "pdf_max_bytes": serializers.IntegerField(),
            },
        )
    )
    def get(self, request):
        per_source = {
            row["source"]: row["n"]
            for row in KnowledgeDocument.objects.values("source").annotate(n=Count("id"))
        }
        return Response({
            "llm_configured": bool(settings.OPENROUTER_API_KEY),
            "model": settings.OPENROUTER_MODEL,
            "fallback_models": settings.OPENROUTER_FALLBACK_MODELS,
            "embedding_model": settings.RAG_EMBEDDING_MODEL,
            "documents": {s: per_source.get(s, 0) for s in KnowledgeDocument.Source.values},
            "chunks": KnowledgeChunk.objects.count(),
            "pdf_max_bytes": settings.RAG_PDF_MAX_BYTES,
        })
