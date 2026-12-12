import { apiClient } from "@/lib/admin-api-client";
import {
  extractListResults,
  type ApiListResponse,
  type CalendarEvent,
  type CalendarEventPayload,
  type EntityId,
} from "@/types/admin-models";

export async function getCalendarEvents(): Promise<CalendarEvent[]> {
  const response = await apiClient.get<ApiListResponse<CalendarEvent>>(
    "/api/admin/calendar/"
  );
  return extractListResults(response.data);
}

export async function createCalendarEvent(
  payload: CalendarEventPayload
): Promise<CalendarEvent> {
  const response = await apiClient.post<CalendarEvent>(
    "/api/admin/calendar/",
    payload
  );
  return response.data;
}

export async function updateCalendarEvent(
  id: EntityId,
  payload: Partial<CalendarEventPayload>
): Promise<CalendarEvent> {
  const response = await apiClient.patch<CalendarEvent>(
    `/api/admin/calendar/${id}/`,
    payload
  );
  return response.data;
}

export async function deleteCalendarEvent(id: EntityId): Promise<void> {
  await apiClient.delete(`/api/admin/calendar/${id}/`);
}
