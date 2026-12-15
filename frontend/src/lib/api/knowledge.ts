import { apiClient } from "@/lib/admin-api-client";
import type {
  KnowledgeDocument,
  KnowledgeSource,
  KnowledgeStatus,
  KnowledgeSyncResult,
} from "@/types/admin-models";

// PDF parsing and embedding run during the upload request.
const INGEST_TIMEOUT_MS = 180000;

export async function getKnowledgeStatus(): Promise<KnowledgeStatus> {
  const response = await apiClient.get<KnowledgeStatus>("/api/admin/knowledge/status/");
  return response.data;
}

export async function listKnowledgeDocuments(
  source?: KnowledgeSource
): Promise<KnowledgeDocument[]> {
  const response = await apiClient.get<KnowledgeDocument[]>(
    "/api/admin/knowledge/documents/",
    { params: source ? { source } : undefined }
  );
  return response.data;
}

export async function uploadKnowledgePdf(
  file: File,
  title?: string
): Promise<KnowledgeDocument> {
  const formData = new FormData();
  formData.append("file", file);
  if (title?.trim()) formData.append("title", title.trim());
  const response = await apiClient.post<KnowledgeDocument>(
    "/api/admin/knowledge/documents/",
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
      timeout: INGEST_TIMEOUT_MS,
    }
  );
  return response.data;
}

export async function deleteKnowledgeDocument(id: number): Promise<void> {
  await apiClient.delete(`/api/admin/knowledge/documents/${id}/`);
}

export async function syncWebsiteKnowledge(): Promise<KnowledgeSyncResult> {
  const response = await apiClient.post<KnowledgeSyncResult>(
    "/api/admin/knowledge/sync/",
    undefined,
    { timeout: INGEST_TIMEOUT_MS }
  );
  return response.data;
}
