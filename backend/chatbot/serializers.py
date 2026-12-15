from django.conf import settings
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import FileExtensionValidator
from rest_framework import serializers

from .models import KnowledgeDocument

MAX_MESSAGE_CHARS = 1000
MAX_HISTORY_TURNS = 10
MAX_HISTORY_CHARS = 4000


class ChatTurnSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=["user", "assistant"])
    content = serializers.CharField(max_length=MAX_HISTORY_CHARS, trim_whitespace=True)


class ChatRequestSerializer(serializers.Serializer):
    message = serializers.CharField(max_length=MAX_MESSAGE_CHARS, trim_whitespace=True)
    history = ChatTurnSerializer(many=True, required=False, default=list)

    def validate_history(self, value):
        # Keep the latest turns only; older ones add cost without helping much.
        return [dict(turn) for turn in value][-MAX_HISTORY_TURNS:]


class ChatResponseSerializer(serializers.Serializer):
    reply = serializers.CharField()
    sources = serializers.ListField(child=serializers.CharField())


def validate_pdf(file):
    if file.size > settings.RAG_PDF_MAX_BYTES:
        mb = settings.RAG_PDF_MAX_BYTES // (1024 * 1024)
        raise DjangoValidationError(f"The PDF must be {mb} MB or smaller.")
    head = file.read(5)
    file.seek(0)
    if head != b"%PDF-":
        raise DjangoValidationError("The file is not a valid PDF.")


class PdfUploadSerializer(serializers.Serializer):
    file = serializers.FileField(
        allow_empty_file=False,
        validators=[FileExtensionValidator(["pdf"]), validate_pdf],
    )
    title = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")


class KnowledgeDocumentSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()
    uploaded_by = serializers.SerializerMethodField()

    class Meta:
        model = KnowledgeDocument
        fields = [
            "id", "source", "title", "url", "file_url", "original_filename", "file_size",
            "page_count", "chunk_count", "uploaded_by", "created_at", "updated_at",
        ]
        read_only_fields = fields

    def get_file_url(self, obj) -> str | None:
        if not obj.file or not obj.file.name:
            return None
        url = obj.file.url
        request = self.context.get("request")
        return request.build_absolute_uri(url) if request and url.startswith("/") else url

    def get_uploaded_by(self, obj) -> str | None:
        user = obj.uploaded_by
        return (user.full_name or user.email) if user else None
