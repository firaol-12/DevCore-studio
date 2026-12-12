import { apiClient } from "@/lib/admin-api-client";
import {
  extractListResults,
  type ApiListResponse,
  type EntityId,
  type WeeklyJournal,
} from "@/types/admin-models";

export interface WeeklyJournalPayload {
  title: string;
  week_range: string;
  activities_completed: string;
  accomplishments: string;
  challenges: string;
  lessons_learned: string;
  next_week_plans: string;
}

export async function getMyJournals(): Promise<WeeklyJournal[]> {
  const response = await apiClient.get<ApiListResponse<WeeklyJournal>>(
    "/api/admin/journals/"
  );
  return extractListResults(response.data);
}

export async function createJournalEntry(
  payload: WeeklyJournalPayload
): Promise<WeeklyJournal> {
  const response = await apiClient.post<WeeklyJournal>(
    "/api/admin/journals/",
    payload
  );
  return response.data;
}

export async function updateJournalEntry(
  id: EntityId,
  payload: Partial<WeeklyJournalPayload>
): Promise<WeeklyJournal> {
  const response = await apiClient.patch<WeeklyJournal>(
    `/api/admin/journals/${id}/`,
    payload
  );
  return response.data;
}

export async function deleteJournalEntry(id: EntityId): Promise<void> {
  await apiClient.delete(`/api/admin/journals/${id}/`);
}
