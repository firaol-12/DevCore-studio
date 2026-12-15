"""Knowledge base of the RAG chatbot: source documents and their embedded chunks."""
import uuid

from django.conf import settings
from django.db import models
from pgvector.django import VectorField

# Output size of BAAI/bge-small-en-v1.5. Changing the embedding model to one
# with another size needs a migration and a full re-index.
EMBEDDING_DIMENSIONS = 384


def knowledge_pdf_path(instance, filename):
    # Random name: never echoes the client's file name into storage paths.
    return f"knowledge/pdfs/{uuid.uuid4().hex}.pdf"


class KnowledgeDocument(models.Model):
    class Source(models.TextChoices):
        SITE = "site", "Website content"
        PDF = "pdf", "Uploaded PDF"

    source = models.CharField(max_length=10, choices=Source.choices)
    title = models.CharField(max_length=255)
    # Website documents: stable key such as "project:12" used to detect changes.
    site_key = models.CharField(max_length=100, unique=True, null=True, blank=True)
    # Public page the content comes from (e.g. "/projects/my-app"); blank for PDFs.
    url = models.CharField(max_length=300, blank=True)
    file = models.FileField(upload_to=knowledge_pdf_path, null=True, blank=True)
    original_filename = models.CharField(max_length=255, blank=True)
    file_size = models.PositiveIntegerField(default=0)
    content_hash = models.CharField(max_length=64)
    page_count = models.PositiveIntegerField(default=0)
    chunk_count = models.PositiveIntegerField(default=0)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="knowledge_documents",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["source", "title", "id"]

    def __str__(self):
        return f"{self.source}:{self.title}"


class KnowledgeChunk(models.Model):
    document = models.ForeignKey(
        KnowledgeDocument, on_delete=models.CASCADE, related_name="chunks"
    )
    index = models.PositiveIntegerField()
    page = models.PositiveIntegerField(null=True, blank=True)
    content = models.TextField()
    embedding = VectorField(dimensions=EMBEDDING_DIMENSIONS)

    class Meta:
        ordering = ["document_id", "index"]
        # The HNSW index is created in migration 0001 with raw SQL (PostgreSQL only).

    def __str__(self):
        return f"{self.document_id}:{self.index}"
