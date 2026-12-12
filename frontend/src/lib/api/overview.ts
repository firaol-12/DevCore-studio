import { apiClient } from "@/lib/admin-api-client";
import type { ContentState, Project, TeamMember } from "@/types/admin-models";

export interface AdminOverviewResponse {
  members?: {
    total?: number;
    active?: number;
    public?: number;
  };
  projects?: {
    total?: number;
    published?: number;
    draft?: number;
    archived?: number;
    featured?: number;
  };
  content_states?: Record<string, ContentState>;
  contact_messages?: {
    total?: number;
    unread?: number;
    notification_failed?: number;
  };
  recent_profiles?: TeamMember[];
  recent_projects?: Project[];
}

export async function getAdminOverview(): Promise<AdminOverviewResponse> {
  const response = await apiClient.get<AdminOverviewResponse>(
    "/api/admin/overview/"
  );
  return response.data;
}
