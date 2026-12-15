from django.conf import settings
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import FileExtensionValidator
from rest_framework import serializers

from .models import UPLOAD_EXTENSIONS, KnowledgeChunk, KnowledgeDocument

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


# File signatures: the extension alone is not trusted.
_MAGIC = {"pdf": b"%PDF-", "docx": b"PK\x03\x04"}


def validate_upload(file):
    if file.size > settings.RAG_UPLOAD_MAX_BYTES:
        mb = settings.RAG_UPLOAD_MAX_BYTES // (1024 * 1024)
        raise DjangoValidationError(f"The file must be {mb} MB or smaller.")
    extension = file.name.rsplit(".", 1)[-1].lower() if "." in file.name else ""
    magic = _MAGIC.get(extension)
    if magic is None:
        return  # text files are checked while their text is read
    head = file.read(len(magic))
    file.seek(0)
    if head != magic:
        raise DjangoValidationError(f"The file is not a valid .{extension} file.")


class DocumentUploadSerializer(serializers.Serializer):
    file = serializers.FileField(
        allow_empty_file=False,
        validators=[FileExtensionValidator(UPLOAD_EXTENSIONS), validate_upload],
    )
    title = serializers.CharField(max_length=255, required=False, allow_blank=True, default="")


class KnowledgeChunkSerializer(serializers.ModelSerializer):
    class Meta:
        model = KnowledgeChunk
        fields = ["index", "page", "content"]
        read_only_fields = fields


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


class KnowledgeDocumentDetailSerializer(KnowledgeDocumentSerializer):
    """A document plus the text chunks the chatbot reads from it."""

    chunks = KnowledgeChunkSerializer(many=True, read_only=True)

    class Meta(KnowledgeDocumentSerializer.Meta):
        fields = KnowledgeDocumentSerializer.Meta.fields + ["chunks"]
        read_only_fields = fields
