from django.urls import path

from .views import (
    ChatView,
    KnowledgeDocumentDetailView,
    KnowledgeDocumentListView,
    KnowledgeDocumentReplaceView,
    KnowledgeStatusView,
    KnowledgeSyncView,
)

public_urlpatterns = [
    path("", ChatView.as_view(), name="chat"),
]

admin_urlpatterns = [
    path("knowledge/status/", KnowledgeStatusView.as_view(), name="knowledge-status"),
    path("knowledge/sync/", KnowledgeSyncView.as_view(), name="knowledge-sync"),
    path("knowledge/documents/", KnowledgeDocumentListView.as_view(), name="knowledge-document-list"),
    path("knowledge/documents/<int:pk>/", KnowledgeDocumentDetailView.as_view(), name="knowledge-document-detail"),
    path("knowledge/documents/<int:pk>/replace/", KnowledgeDocumentReplaceView.as_view(), name="knowledge-document-replace"),
]
