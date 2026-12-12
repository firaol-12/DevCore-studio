"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { normalizeApiError, type ApiErrorInfo } from "@/lib/admin-api-client";
import {
  archiveAdminProject,
  createAdminProject,
  deleteAdminProject,
  deleteAdminProjectImage,
  featureAdminProject,
  getAdminProjects,
  publishAdminProject,
  reorderAdminProjectImage,
  unarchiveAdminProject,
  unfeatureAdminProject,
  unpublishAdminProject,
  updateAdminProject,
  uploadAdminProjectImage,
  type ProjectUpsertPayload,
} from "@/lib/api/projects";
import { getAdminTeam } from "@/lib/api/team";
import {
  PREVIEW_PROJECTS,
  PREVIEW_TEAM_MEMBERS,
} from "@/lib/mock/overview-preview";
import type { EntityId, Project, TeamMember } from "@/types/admin-models";

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function isProjectPublic(project: Project): boolean {
  return Boolean(project.is_public ?? project.is_published);
}

export function useProjectsCMS() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState<ApiErrorInfo | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [pendingToggleId, setPendingToggleId] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    setIsLoading(true);
    setProjectsError(null);

    const [projectsRes, teamRes] = await Promise.allSettled([
      getAdminProjects(),
      getAdminTeam(),
    ]);

    if (projectsRes.status === "fulfilled") {
      setProjects(projectsRes.value);
    } else {
      setProjects([]);
      setProjectsError(normalizeApiError(projectsRes.reason));
    }

    if (teamRes.status === "fulfilled") {
      setTeamMembers(teamRes.value);
    } else {
      setTeamMembers([]);
    }

    setIsPreviewMode(false);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadProjects();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadProjects]);

  const enablePreviewMode = useCallback(() => {
    setProjects(PREVIEW_PROJECTS);
    setTeamMembers(PREVIEW_TEAM_MEMBERS);
    setProjectsError(null);
    setIsPreviewMode(true);
    toast.info("Loaded temporary projects preview", {
      description:
        "CRUD and visibility toggles run in memory only until the backend API is connected.",
    });
  }, []);

  const exitPreviewMode = useCallback(() => {
    void loadProjects();
  }, [loadProjects]);

  const teamById = useMemo(() => {
    const map = new Map<string, TeamMember>();
    for (const member of teamMembers) {
      map.set(String(member.id), member);
    }
    return map;
  }, [teamMembers]);

  const summary = useMemo(() => {
    const total = projects.length;
    const published = projects.filter((p) => isProjectPublic(p)).length;
    const unpublished = total - published;
    const featured = projects.filter((p) => p.is_featured).length;
    const archived = projects.filter((p) => Boolean(p.is_archived)).length;
    return { total, published, unpublished, featured, archived };
  }, [projects]);

  const addProject = useCallback(
    async (payload: ProjectUpsertPayload): Promise<Project> => {
      if (isPreviewMode) {
        const created: Project = {
          id: `preview-proj-${Date.now()}`,
          slug: slugifyTitle(payload.title) || `project-${Date.now()}`,
          title: payload.title,
          type: payload.type,
          short_description: payload.short_description,
          description: payload.description,
          status: payload.status,
          demo_url: payload.demo_url,
          repo_url: payload.repo_url,
          technologies: payload.technologies,
          contributors: payload.contributors,
          is_public: false,
          is_featured: false,
          is_archived: false,
        };
        setProjects((prev) => [created, ...prev]);
        toast.success("Project added (Temporary Preview)");
        return created;
      }

      try {
        const created = await createAdminProject(payload);
        setProjects((prev) => [created, ...prev]);
        toast.success("Project created");
        return created;
      } catch (error) {
        const info = normalizeApiError(error);
        toast.error("Could not create project", { description: info.message });
        throw error;
      }
    },
    [isPreviewMode]
  );

  const editProject = useCallback(
    async (id: EntityId, payload: ProjectUpsertPayload): Promise<Project> => {
      if (isPreviewMode) {
        let updatedItem: Project | null = null;
        setProjects((prev) =>
          prev.map((item) => {
            if (String(item.id) !== String(id)) return item;
            updatedItem = {
              ...item,
              ...payload,
            };
            return updatedItem;
          })
        );
        toast.success("Project updated (Temporary Preview)");
        return (
          updatedItem ?? {
            id,
            slug: slugifyTitle(payload.title),
            ...payload,
            is_featured: false,
          }
        );
      }

      try {
        const updated = await updateAdminProject(id, payload);
        setProjects((prev) =>
          prev.map((item) =>
            String(item.id) === String(id) ? updated : item
          )
        );
        toast.success("Project updated successfully");
        return updated;
      } catch (error) {
        const info = normalizeApiError(error);
        toast.error("Could not update project", { description: info.message });
        throw error;
      }
    },
    [isPreviewMode]
  );

  const removeProject = useCallback(
    async (id: EntityId): Promise<void> => {
      if (isPreviewMode) {
        setProjects((prev) =>
          prev.filter((item) => String(item.id) !== String(id))
        );
        toast.success("Project deleted (Temporary Preview)");
        return;
      }

      try {
        await deleteAdminProject(id);
        setProjects((prev) =>
          prev.filter((item) => String(item.id) !== String(id))
        );
        toast.success("Project deleted");
      } catch (error) {
        const info = normalizeApiError(error);
        toast.error("Could not delete project", { description: info.message });
        throw error;
      }
    },
    [isPreviewMode]
  );

  const togglePublish = useCallback(
    async (project: Project): Promise<void> => {
      const currentlyPublic = isProjectPublic(project);
      if (isPreviewMode) {
        setProjects((prev) =>
          prev.map((item) =>
            String(item.id) === String(project.id)
              ? {
                  ...item,
                  is_public: !currentlyPublic,
                  is_published: !currentlyPublic,
                }
              : item
          )
        );
        return;
      }

      setPendingToggleId(String(project.id));
      try {
        const updated = currentlyPublic
          ? await unpublishAdminProject(project.id)
          : await publishAdminProject(project.id);
        setProjects((prev) =>
          prev.map((item) =>
            String(item.id) === String(project.id) ? updated : item
          )
        );
        toast.success(
          isProjectPublic(updated)
            ? `"${updated.title}" published to public website`
            : `"${updated.title}" hidden from public website`
        );
      } catch (error) {
        const info = normalizeApiError(error);
        toast.error("Failed to update publication status", {
          description: info.message,
        });
      } finally {
        setPendingToggleId(null);
      }
    },
    [isPreviewMode]
  );

  const toggleFeatured = useCallback(
    async (project: Project): Promise<void> => {
      if (isPreviewMode) {
        setProjects((prev) =>
          prev.map((item) =>
            String(item.id) === String(project.id)
              ? { ...item, is_featured: !item.is_featured }
              : item
          )
        );
        return;
      }

      setPendingToggleId(String(project.id));
      try {
        const updated = project.is_featured
          ? await unfeatureAdminProject(project.id)
          : await featureAdminProject(project.id);
        setProjects((prev) =>
          prev.map((item) =>
            String(item.id) === String(project.id) ? updated : item
          )
        );
        toast.success(
          updated.is_featured
            ? `"${updated.title}" marked as featured`
            : `"${updated.title}" removed from featured`
        );
      } catch (error) {
        const info = normalizeApiError(error);
        toast.error("Failed to update featured status", {
          description: info.message,
        });
      } finally {
        setPendingToggleId(null);
      }
    },
    [isPreviewMode]
  );

  const toggleArchive = useCallback(
    async (project: Project): Promise<void> => {
      if (isPreviewMode) {
        setProjects((prev) =>
          prev.map((item) =>
            String(item.id) === String(project.id)
              ? { ...item, is_archived: !item.is_archived }
              : item
          )
        );
        return;
      }

      setPendingToggleId(String(project.id));
      try {
        const updated = project.is_archived
          ? await unarchiveAdminProject(project.id)
          : await archiveAdminProject(project.id);
        setProjects((prev) =>
          prev.map((item) =>
            String(item.id) === String(project.id) ? updated : item
          )
        );
        toast.success(
          updated.is_archived
            ? `"${updated.title}" archived`
            : `"${updated.title}" restored from archive`
        );
      } catch (error) {
        const info = normalizeApiError(error);
        toast.error("Failed to update archive status", {
          description: info.message,
        });
      } finally {
        setPendingToggleId(null);
      }
    },
    [isPreviewMode]
  );

  const addProjectImage = useCallback(
    async (projectId: EntityId, file: File, order?: number) => {
      const created = await uploadAdminProjectImage(projectId, file, order);
      setProjects((prev) =>
        prev.map((item) =>
          String(item.id) === String(projectId)
            ? { ...item, images: [...(item.images ?? []), created] }
            : item
        )
      );
      toast.success("Gallery image uploaded");
      return created;
    },
    []
  );

  const reorderProjectImage = useCallback(
    async (projectId: EntityId, imageId: EntityId, order: number) => {
      const updated = await reorderAdminProjectImage(projectId, imageId, order);
      setProjects((prev) =>
        prev.map((item) =>
          String(item.id) === String(projectId)
            ? {
                ...item,
                images: (item.images ?? [])
                  .map((img) =>
                    String(img.id) === String(imageId) ? updated : img
                  )
                  .sort((a, b) => a.order - b.order),
              }
            : item
        )
      );
      return updated;
    },
    []
  );

  const removeProjectImage = useCallback(
    async (projectId: EntityId, imageId: EntityId) => {
      await deleteAdminProjectImage(projectId, imageId);
      setProjects((prev) =>
        prev.map((item) =>
          String(item.id) === String(projectId)
            ? {
                ...item,
                images: (item.images ?? []).filter(
                  (img) => String(img.id) !== String(imageId)
                ),
              }
            : item
        )
      );
      toast.success("Gallery image removed");
    },
    []
  );

  const isBackendUnavailable =
    !isPreviewMode && (projectsError?.isNetworkOrMissingRoute ?? false);

  return {
    projects,
    teamMembers,
    teamById,
    summary,
    isLoading,
    projectsError,
    isPreviewMode,
    isBackendUnavailable,
    pendingToggleId,
    refetch: loadProjects,
    enablePreviewMode,
    exitPreviewMode,
    addProject,
    editProject,
    removeProject,
    togglePublish,
    toggleFeatured,
    toggleArchive,
    addProjectImage,
    reorderProjectImage,
    removeProjectImage,
  };
}
