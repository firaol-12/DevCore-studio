import { apiClient } from "@/lib/admin-api-client";
import {
  buildProfileFormData,
  type MemberProfileUpdatePayload,
} from "@/lib/api/team";
import type { TeamMember } from "@/types/admin-models";

export type ProfileUpdatePayload = MemberProfileUpdatePayload;

export async function getMyProfile(): Promise<TeamMember> {
  const response = await apiClient.get<TeamMember>("/api/admin/me/profile/");
  return response.data;
}

export async function updateMyProfile(
  payload: ProfileUpdatePayload
): Promise<TeamMember> {
  if (payload.photoFile) {
    const response = await apiClient.patch<TeamMember>(
      "/api/admin/me/profile/",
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
    "/api/admin/me/profile/",
    jsonPayload
  );
  return response.data;
}
