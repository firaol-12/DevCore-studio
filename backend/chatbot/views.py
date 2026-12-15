"""Public chat endpoint and admin knowledge-base endpoints."""
import logging

from django.conf import settings
from django.db.models import Count
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.exceptions import ValidationError
from rest_framework.generics import GenericAPIView, ListCreateAPIView, RetrieveDestroyAPIView
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsAdmin

from . import ingest, rag
from .models import UPLOAD_EXTENSIONS, KnowledgeChunk, KnowledgeDocument
from .serializers import (
    ChatRequestSerializer,
    ChatResponseSerializer,
    DocumentUploadSerializer,
    KnowledgeDocumentDetailSerializer,
    KnowledgeDocumentSerializer,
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
    """List knowledge documents (``?source=pdf|site``) or upload a file (multipart ``file``)."""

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

    @extend_schema(request=DocumentUploadSerializer, responses={201: KnowledgeDocumentSerializer})
    def post(self, request, *args, **kwargs):
        return _ingest_upload(request, self.get_serializer_context(), replace=None)


def _ingest_upload(request, context, replace):
    upload = DocumentUploadSerializer(data=request.data)
    upload.is_valid(raise_exception=True)
    try:
        document = ingest.ingest_document(
            upload.validated_data["file"], upload.validated_data["title"], request.user, replace=replace
        )
    except ingest.IngestError as exc:
        return Response({"file": [str(exc)]}, status=status.HTTP_400_BAD_REQUEST)
    data = KnowledgeDocumentSerializer(document, context=context).data
    return Response(data, status=status.HTTP_200_OK if replace else status.HTTP_201_CREATED)


class KnowledgeDocumentDetailView(RetrieveDestroyAPIView):
    """View a document with the text the chatbot reads from it, or delete an uploaded file.

    Website documents can be viewed but not deleted: they follow the published content.
    """

    permission_classes = [IsAdmin]
    serializer_class = KnowledgeDocumentDetailSerializer
    queryset = KnowledgeDocument.objects.select_related("uploaded_by").prefetch_related("chunks")

    def perform_destroy(self, instance):
        if instance.source != KnowledgeDocument.Source.PDF:
            raise ValidationError(
                {"detail": "Website content can't be deleted here. Unpublish it on the website instead."}
            )
        ingest.delete_document(instance)


class KnowledgeDocumentReplaceView(GenericAPIView):
    """Upload a new version of an outdated file. The old file and its chunks are replaced."""

    permission_classes = [IsAdmin]
    serializer_class = DocumentUploadSerializer
    parser_classes = [MultiPartParser, FormParser]
    queryset = KnowledgeDocument.objects.filter(source=KnowledgeDocument.Source.PDF)

    @extend_schema(request=DocumentUploadSerializer, responses={200: KnowledgeDocumentSerializer})
    def post(self, request, *args, **kwargs):
        return _ingest_upload(request, self.get_serializer_context(), replace=self.get_object())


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
                "upload_max_bytes": serializers.IntegerField(),
                "upload_extensions": serializers.ListField(child=serializers.CharField()),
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
            "upload_max_bytes": settings.RAG_UPLOAD_MAX_BYTES,
            "upload_extensions": UPLOAD_EXTENSIONS,
        })
