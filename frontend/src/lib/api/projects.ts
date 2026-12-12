import { apiClient } from "@/lib/admin-api-client";
import {
  extractListResults,
  type ApiListResponse,
  type EntityId,
  type Project,
  type ProjectImage,
  type ProjectType,
} from "@/types/admin-models";

export interface ProjectUpsertPayload {
  title: string;
  type: ProjectType;
  short_description: string;
  description: string;
  status: "in_progress" | "completed";
  demo_url: string | null;
  repo_url: string | null;
  technologies: string[];
  contributors: EntityId[];
}

export interface ProjectQueryFilters {
  search?: string;
  is_public?: boolean;
  is_featured?: boolean;
  is_archived?: boolean;
  status?: "in_progress" | "completed";
  type?: ProjectType;
}

export async function getAdminProjects(
  filters?: ProjectQueryFilters
): Promise<Project[]> {
  const params: Record<string, string> = {};
  if (filters?.search) params.search = filters.search;
  if (filters?.is_public !== undefined) {
    params.is_public = String(filters.is_public);
  }
  if (filters?.is_featured !== undefined) {
    params.is_featured = String(filters.is_featured);
  }
  if (filters?.is_archived !== undefined) {
    params.is_archived = String(filters.is_archived);
  }
  if (filters?.status) params.status = filters.status;
  if (filters?.type) params.type = filters.type;

  const response = await apiClient.get<ApiListResponse<Project>>(
    "/api/admin/projects/",
    { params }
  );
  return extractListResults(response.data);
}

export async function createAdminProject(
  payload: ProjectUpsertPayload
): Promise<Project> {
  const response = await apiClient.post<Project>(
    "/api/admin/projects/",
    payload
  );
  return response.data;
}

export async function updateAdminProject(
  id: EntityId,
  payload: Partial<ProjectUpsertPayload>
): Promise<Project> {
  const response = await apiClient.patch<Project>(
    `/api/admin/projects/${id}/`,
    payload
  );
  return response.data;
}

export async function deleteAdminProject(id: EntityId): Promise<void> {
  await apiClient.delete(`/api/admin/projects/${id}/`);
}

export async function publishAdminProject(id: EntityId): Promise<Project> {
  const response = await apiClient.post<Project>(
    `/api/admin/projects/${id}/publish/`,
    {}
  );
  return response.data;
}

export async function unpublishAdminProject(id: EntityId): Promise<Project> {
  const response = await apiClient.post<Project>(
    `/api/admin/projects/${id}/unpublish/`,
    {}
  );
  return response.data;
}

export async function featureAdminProject(id: EntityId): Promise<Project> {
  const response = await apiClient.post<Project>(
    `/api/admin/projects/${id}/feature/`,
    {}
  );
  return response.data;
}

export async function unfeatureAdminProject(id: EntityId): Promise<Project> {
  const response = await apiClient.post<Project>(
    `/api/admin/projects/${id}/unfeature/`,
    {}
  );
  return response.data;
}

export async function archiveAdminProject(id: EntityId): Promise<Project> {
  const response = await apiClient.post<Project>(
    `/api/admin/projects/${id}/archive/`,
    {}
  );
  return response.data;
}

export async function unarchiveAdminProject(id: EntityId): Promise<Project> {
  const response = await apiClient.post<Project>(
    `/api/admin/projects/${id}/unarchive/`,
    {}
  );
  return response.data;
}

export async function uploadAdminProjectImage(
  projectId: EntityId,
  imageFile: File,
  order?: number
): Promise<ProjectImage> {
  const formData = new FormData();
  formData.append("image", imageFile);
  if (order !== undefined) {
    formData.append("order", String(order));
  }
  const response = await apiClient.post<ProjectImage>(
    `/api/admin/projects/${projectId}/images/`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
}

export async function reorderAdminProjectImage(
  projectId: EntityId,
  imageId: EntityId,
  order: number
): Promise<ProjectImage> {
  const response = await apiClient.patch<ProjectImage>(
    `/api/admin/projects/${projectId}/images/${imageId}/`,
    { order }
  );
  return response.data;
}

export async function deleteAdminProjectImage(
  projectId: EntityId,
  imageId: EntityId
): Promise<void> {
  await apiClient.delete(
    `/api/admin/projects/${projectId}/images/${imageId}/`
  );
}
