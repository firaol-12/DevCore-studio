"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { normalizeApiError, type ApiErrorInfo } from "@/lib/admin-api-client";
import {
  getAdminOverview,
  type AdminOverviewResponse,
} from "@/lib/api/overview";
import { getAdminProjects } from "@/lib/api/projects";
import { getAdminTeam } from "@/lib/api/team";
import {
  buildPreviewCalendarEvents,
  PREVIEW_PROJECTS,
  PREVIEW_TEAM_MEMBERS,
} from "@/lib/mock/overview-preview";
import type {
  CalendarEvent,
  CalendarEventPayload,
  EntityId,
  Project,
  TeamMember,
} from "@/types/admin-models";

export interface ProjectStatistics {
  total: number;
  completed: number;
  ongoing: number;
  completionRate: number;
}

export function useOverviewData() {
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState<ApiErrorInfo | null>(null);
  const [calendarError, setCalendarError] = useState<ApiErrorInfo | null>(null);
  const [teamError, setTeamError] = useState<ApiErrorInfo | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const loadLiveOverview = useCallback(async () => {
    setIsLoading(true);
    setProjectsError(null);
    setCalendarError(null);
    setTeamError(null);

    const [overviewRes, projectsRes, teamRes] = await Promise.allSettled([
      getAdminOverview(),
      getAdminProjects(),
      getAdminTeam(),
    ]);

    if (overviewRes.status === "fulfilled") {
      setOverview(overviewRes.value);
    } else {
      setOverview(null);
    }

    if (projectsRes.status === "fulfilled") {
      setProjects(projectsRes.value);
    } else if (
      overviewRes.status === "fulfilled" &&
      Array.isArray(overviewRes.value.recent_projects)
    ) {
      setProjects(overviewRes.value.recent_projects);
    } else {
      setProjects([]);
      setProjectsError(normalizeApiError(projectsRes.reason));
    }

    if (teamRes.status === "fulfilled") {
      setTeamMembers(teamRes.value);
    } else {
      setTeamMembers([]);
      setTeamError(normalizeApiError(teamRes.reason));
    }

    setIsPreviewMode(false);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadLiveOverview();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadLiveOverview]);

  const enablePreviewMode = useCallback(() => {
    setProjects(PREVIEW_PROJECTS);
    setTeamMembers(PREVIEW_TEAM_MEMBERS);
    setCalendarEvents(buildPreviewCalendarEvents());
    setProjectsError(null);
    setCalendarError(null);
    setTeamError(null);
    setIsPreviewMode(true);
    toast.info("Loaded temporary preview data", {
      description:
        "Changes in preview mode stay in memory and are not persisted to the backend.",
    });
  }, []);

  const exitPreviewMode = useCallback(() => {
    void loadLiveOverview();
  }, [loadLiveOverview]);

  const stats: ProjectStatistics = useMemo(() => {
    const total = projects.length;
    const completed = projects.filter(
      (p) => p.status === "completed" || p.status === "Completed"
    ).length;
    const ongoing = projects.filter(
      (p) => p.status === "in_progress" || p.status === "Ongoing"
    ).length;
    const completionRate =
      total > 0 ? Math.round((completed / total) * 100) : 0;

    return { total, completed, ongoing, completionRate };
  }, [projects]);

  const teamById = useMemo(() => {
    const map = new Map<string, TeamMember>();
    for (const member of teamMembers) {
      map.set(String(member.id), member);
    }
    return map;
  }, [teamMembers]);

  const addEvent = useCallback(
    async (payload: CalendarEventPayload): Promise<CalendarEvent> => {
      const created: CalendarEvent = {
        id: `local-${Date.now()}`,
        title: payload.title,
        description: payload.description,
        event_type: payload.event_type,
        event_date: payload.event_date,
        project_id: payload.project_id ?? null,
        created_by: isPreviewMode ? "Current Preview User" : "Local Session",
      };
      setCalendarEvents((prev) => [...prev, created]);
      toast.success("Event added (Local Session)", {
        description: "Team calendar events are stored in memory.",
      });
      return created;
    },
    [isPreviewMode]
  );

  const editEvent = useCallback(
    async (
      id: EntityId,
      payload: CalendarEventPayload
    ): Promise<CalendarEvent> => {
      let updatedEvent: CalendarEvent | null = null;
      setCalendarEvents((prev) =>
        prev.map((item) => {
          if (String(item.id) !== String(id)) return item;
          updatedEvent = {
            ...item,
            ...payload,
            project_id: payload.project_id ?? null,
          };
          return updatedEvent;
        })
      );
      toast.success("Calendar event updated (Local Session)");
      return (
        updatedEvent ?? {
          id,
          ...payload,
          project_id: payload.project_id ?? null,
        }
      );
    },
    []
  );

  const removeEvent = useCallback(async (id: EntityId): Promise<void> => {
    setCalendarEvents((prev) =>
      prev.filter((item) => String(item.id) !== String(id))
    );
    toast.success("Calendar event deleted");
  }, []);

  const isBackendUnavailable =
    !isPreviewMode && (projectsError?.isNetworkOrMissingRoute ?? false);

  return {
    overview,
    projects,
    teamMembers,
    teamById,
    calendarEvents,
    stats,
    isLoading,
    projectsError,
    calendarError,
    teamError,
    isPreviewMode,
    isBackendUnavailable,
    refetch: loadLiveOverview,
    enablePreviewMode,
    exitPreviewMode,
    addEvent,
    editEvent,
    removeEvent,
  };
}
