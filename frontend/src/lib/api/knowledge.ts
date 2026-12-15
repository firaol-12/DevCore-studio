import { apiClient } from "@/lib/admin-api-client";
import type {
  KnowledgeDocument,
  KnowledgeDocumentDetail,
  KnowledgeSource,
  KnowledgeStatus,
  KnowledgeSyncResult,
} from "@/types/admin-models";

// Text extraction and embedding run during the upload request.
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

/** A document with the text chunks the chatbot reads from it. */
export async function getKnowledgeDocument(id: number): Promise<KnowledgeDocumentDetail> {
  const response = await apiClient.get<KnowledgeDocumentDetail>(
    `/api/admin/knowledge/documents/${id}/`
  );
  return response.data;
}

function uploadForm(file: File, title?: string): FormData {
  const formData = new FormData();
  formData.append("file", file);
  if (title?.trim()) formData.append("title", title.trim());
  return formData;
}

const MULTIPART = {
  headers: { "Content-Type": "multipart/form-data" },
  timeout: INGEST_TIMEOUT_MS,
};

export async function uploadKnowledgeDocument(
  file: File,
  title?: string
): Promise<KnowledgeDocument> {
  const response = await apiClient.post<KnowledgeDocument>(
    "/api/admin/knowledge/documents/",
    uploadForm(file, title),
    MULTIPART
  );
  return response.data;
}

/** Upload a new version of an outdated document; the old file and its text are replaced. */
export async function replaceKnowledgeDocument(
  id: number,
  file: File
): Promise<KnowledgeDocument> {
  const response = await apiClient.post<KnowledgeDocument>(
    `/api/admin/knowledge/documents/${id}/replace/`,
    uploadForm(file),
    MULTIPART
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
