"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { normalizeApiError, type ApiErrorInfo } from "@/lib/admin-api-client";
import { getAdminProjects } from "@/lib/api/projects";
import {
  deactivateAdminMember,
  getAdminTeam,
  inviteAdminMember,
  updateAdminMemberProfile,
  type InviteMemberPayload,
  type MemberProfileUpdatePayload,
} from "@/lib/api/team";
import {
  PREVIEW_PROJECTS,
  PREVIEW_TEAM_MEMBERS,
} from "@/lib/mock/overview-preview";
import type { EntityId, Project, TeamMember } from "@/types/admin-models";

export function useTeamData() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [teamError, setTeamError] = useState<ApiErrorInfo | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const loadTeam = useCallback(async (search?: string) => {
    setIsLoading(true);
    setTeamError(null);

    const [teamRes, projectsRes] = await Promise.allSettled([
      getAdminTeam(search),
      getAdminProjects(),
    ]);

    if (teamRes.status === "fulfilled") {
      setMembers(teamRes.value);
    } else {
      setMembers([]);
      setTeamError(normalizeApiError(teamRes.reason));
    }

    if (projectsRes.status === "fulfilled") {
      setProjects(projectsRes.value);
    } else {
      setProjects([]);
    }

    setIsPreviewMode(false);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTeam();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadTeam]);

  const enablePreviewMode = useCallback(() => {
    setMembers(PREVIEW_TEAM_MEMBERS);
    setProjects(PREVIEW_PROJECTS);
    setTeamError(null);
    setIsPreviewMode(true);
    toast.info("Loaded temporary team preview data", {
      description:
        "Preview mode uses local sample records and is not connected to the backend.",
    });
  }, []);

  const exitPreviewMode = useCallback(() => {
    void loadTeam();
  }, [loadTeam]);

  const inviteMember = useCallback(
    async (payload: InviteMemberPayload): Promise<TeamMember> => {
      try {
        const created = await inviteAdminMember(payload);
        setMembers((prev) => [created, ...prev]);
        toast.success("Invitation sent", {
          description: `Set-password link emailed to ${payload.email}.`,
        });
        return created;
      } catch (err) {
        const info = normalizeApiError(err);
        toast.error("Could not invite member", { description: info.message });
        throw err;
      }
    },
    []
  );

  const deactivateMember = useCallback(async (id: EntityId): Promise<void> => {
    try {
      await deactivateAdminMember(id);
      setMembers((prev) =>
        prev.map((m) =>
          String(m.id) === String(id) ? { ...m, is_active: false } : m
        )
      );
      toast.success("Member deactivated");
    } catch (err) {
      const info = normalizeApiError(err);
      toast.error("Could not deactivate member", { description: info.message });
      throw err;
    }
  }, []);

  const updateMemberProfile = useCallback(
    async (
      id: EntityId,
      payload: MemberProfileUpdatePayload
    ): Promise<TeamMember> => {
      try {
        const updated = await updateAdminMemberProfile(id, payload);
        setMembers((prev) =>
          prev.map((m) => (String(m.id) === String(id) ? updated : m))
        );
        toast.success("Member profile updated");
        return updated;
      } catch (err) {
        const info = normalizeApiError(err);
        toast.error("Could not update member profile", {
          description: info.message,
        });
        throw err;
      }
    },
    []
  );

  const projectsById = useMemo(() => {
    const map = new Map<string, Project>();
    for (const project of projects) {
      map.set(String(project.id), project);
    }
    return map;
  }, [projects]);

  const roles = useMemo(() => {
    const set = new Set<string>();
    for (const member of members) {
      const label = (member.title || member.role || "").trim();
      if (label) {
        set.add(label);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [members]);

  const isBackendUnavailable =
    !isPreviewMode && (teamError?.isNetworkOrMissingRoute ?? false);

  return {
    members,
    projectsById,
    roles,
    isLoading,
    teamError,
    isPreviewMode,
    isBackendUnavailable,
    refetch: loadTeam,
    enablePreviewMode,
    exitPreviewMode,
    inviteMember,
    deactivateMember,
    updateMemberProfile,
  };
}
