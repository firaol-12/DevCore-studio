import { apiClient } from "@/lib/admin-api-client";
import type {
  AboutContent,
  ContentEnvelope,
  ContentPreviewResponse,
  ContentSectionKey,
  EntityId,
  HeroContent,
  ServiceContent,
  ServiceEnvelope,
  SiteSettingsContent,
  TeamSectionContent,
} from "@/types/admin-models";

export type SectionContentMap = {
  "site-settings": SiteSettingsContent;
  hero: HeroContent;
  about: AboutContent;
  "team-section": TeamSectionContent;
};

export async function getContentSection<K extends ContentSectionKey>(
  section: K
): Promise<ContentEnvelope<SectionContentMap[K]>> {
  const response = await apiClient.get<ContentEnvelope<SectionContentMap[K]>>(
    `/api/admin/content/${section}/`
  );
  return response.data;
}

export async function updateContentSection<K extends ContentSectionKey>(
  section: K,
  payload: Partial<SectionContentMap[K]> & { expected_revision?: number }
): Promise<ContentEnvelope<SectionContentMap[K]>> {
  const response = await apiClient.patch<
    ContentEnvelope<SectionContentMap[K]>
  >(`/api/admin/content/${section}/`, payload);
  return response.data;
}

export async function publishContentSection<K extends ContentSectionKey>(
  section: K,
  revision?: number
): Promise<ContentEnvelope<SectionContentMap[K]>> {
  const body = revision !== undefined ? { revision } : {};
  const response = await apiClient.post<ContentEnvelope<SectionContentMap[K]>>(
    `/api/admin/content/${section}/publish/`,
    body
  );
  return response.data;
}

export async function uploadSiteLogo(
  logoFile: File
): Promise<ContentEnvelope<SiteSettingsContent>> {
  const formData = new FormData();
  formData.append("logo", logoFile);
  const response = await apiClient.post<ContentEnvelope<SiteSettingsContent>>(
    "/api/admin/content/site-settings/logo/",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return response.data;
}

export async function deleteSiteLogo(): Promise<
  ContentEnvelope<SiteSettingsContent>
> {
  const response = await apiClient.delete<ContentEnvelope<SiteSettingsContent>>(
    "/api/admin/content/site-settings/logo/"
  );
  return response.data;
}

export async function getAdminServices(): Promise<ServiceEnvelope[]> {
  const response = await apiClient.get<ServiceEnvelope[]>(
    "/api/admin/content/services/"
  );
  return Array.isArray(response.data) ? response.data : [];
}

export async function createAdminService(
  payload: Partial<ServiceContent>
): Promise<ServiceEnvelope> {
  const response = await apiClient.post<ServiceEnvelope>(
    "/api/admin/content/services/",
    payload
  );
  return response.data;
}

export async function updateAdminService(
  id: EntityId,
  payload: Partial<ServiceContent> & { expected_revision?: number }
): Promise<ServiceEnvelope> {
  const response = await apiClient.patch<ServiceEnvelope>(
    `/api/admin/content/services/${id}/`,
    payload
  );
  return response.data;
}

export async function deleteAdminService(id: EntityId): Promise<void> {
  await apiClient.delete(`/api/admin/content/services/${id}/`);
}

export async function publishAdminService(
  id: EntityId,
  revision?: number
): Promise<ServiceEnvelope> {
  const body = revision !== undefined ? { revision } : {};
  const response = await apiClient.post<ServiceEnvelope>(
    `/api/admin/content/services/${id}/publish/`,
    body
  );
  return response.data;
}

export async function unpublishAdminService(
  id: EntityId
): Promise<ServiceEnvelope> {
  const response = await apiClient.post<ServiceEnvelope>(
    `/api/admin/content/services/${id}/unpublish/`,
    {}
  );
  return response.data;
}

export async function publishAllAdminServices(): Promise<ServiceEnvelope[]> {
  const response = await apiClient.post<ServiceEnvelope[]>(
    "/api/admin/content/services/publish-all/",
    {}
  );
  return Array.isArray(response.data) ? response.data : [];
}

export async function reorderAdminServices(
  ids: EntityId[]
): Promise<ServiceEnvelope[]> {
  const response = await apiClient.post<ServiceEnvelope[]>(
    "/api/admin/content/services/reorder/",
    { ids }
  );
  return Array.isArray(response.data) ? response.data : [];
}

export async function getContentPreview(): Promise<ContentPreviewResponse> {
  const response = await apiClient.get<ContentPreviewResponse>(
    "/api/admin/content/preview/"
  );
  return response.data;
}
