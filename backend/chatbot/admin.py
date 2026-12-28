from django.contrib import admin

from .models import KnowledgeDocument


@admin.register(KnowledgeDocument)
class KnowledgeDocumentAdmin(admin.ModelAdmin):
    list_display = ("title", "source", "url", "page_count", "chunk_count", "updated_at")
    list_filter = ("source",)
    search_fields = ("title", "original_filename")
    readonly_fields = [f.name for f in KnowledgeDocument._meta.fields]
