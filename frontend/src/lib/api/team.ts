import { apiClient } from "@/lib/admin-api-client";
import {
  extractListResults,
  type ApiListResponse,
  type EntityId,
  type SocialLink,
  type TeamMember,
} from "@/types/admin-models";

export interface InviteMemberPayload {
  email: string;
  full_name: string;
  role?: "admin" | "member";
}

export interface MemberProfileUpdatePayload {
  full_name: string;
  title: string;
  bio: string;
  is_public: boolean;
  skills: string[];
  social_links: SocialLink[];
  photoFile?: File | null;
}

export function buildProfileFormData(
  payload: MemberProfileUpdatePayload
): FormData {
  const formData = new FormData();
  formData.append("full_name", payload.full_name);
  formData.append("title", payload.title);
  formData.append("bio", payload.bio);
  formData.append("is_public", String(payload.is_public));
  formData.append("skills", JSON.stringify(payload.skills));
  formData.append("social_links", JSON.stringify(payload.social_links));
  if (payload.photoFile) {
    formData.append("photo", payload.photoFile);
  }
  return formData;
}

export async function getAdminTeam(search?: string): Promise<TeamMember[]> {
  const response = await apiClient.get<ApiListResponse<TeamMember>>(
    "/api/admin/members/",
    { params: search ? { search } : undefined }
  );
  return extractListResults(response.data);
}

export async function inviteAdminMember(
  payload: InviteMemberPayload
): Promise<TeamMember> {
  const response = await apiClient.post<TeamMember>(
    "/api/admin/members/invite/",
    payload
  );
  return response.data;
}

export async function deactivateAdminMember(id: EntityId): Promise<void> {
  await apiClient.post(`/api/admin/members/${id}/deactivate/`, {});
}

export async function getAdminMemberProfile(
  id: EntityId
): Promise<TeamMember> {
  const response = await apiClient.get<TeamMember>(
    `/api/admin/members/${id}/profile/`
  );
  return response.data;
}

export async function updateAdminMemberProfile(
  id: EntityId,
  payload: MemberProfileUpdatePayload
): Promise<TeamMember> {
  if (payload.photoFile) {
    const response = await apiClient.patch<TeamMember>(
      `/api/admin/members/${id}/profile/`,
      buildProfileFormData(payload),
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return response.data;
  }

  const { photoFile: _ignored, ...jsonPayload } = payload;
  void _ignored;
  const response = await apiClient.patch<TeamMember>(
    `/api/admin/members/${id}/profile/`,
    jsonPayload
  );
  return response.data;
}
