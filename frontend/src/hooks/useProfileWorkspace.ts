"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { normalizeApiError, type ApiErrorInfo } from "@/lib/admin-api-client";
import { type WeeklyJournalPayload } from "@/lib/api/journals";
import {
  getMyProfile,
  updateMyProfile,
  type ProfileUpdatePayload,
} from "@/lib/api/profile";
import {
  PREVIEW_MY_PROFILE,
  PREVIEW_WEEKLY_JOURNALS,
} from "@/lib/mock/profile-preview";
import type { EntityId, TeamMember, WeeklyJournal } from "@/types/admin-models";

export function useProfileWorkspace() {
  const [profile, setProfile] = useState<TeamMember | null>(null);
  const [journals, setJournals] = useState<WeeklyJournal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [profileError, setProfileError] = useState<ApiErrorInfo | null>(null);
  const [journalsError, setJournalsError] = useState<ApiErrorInfo | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setIsLoading(true);
    setProfileError(null);
    setJournalsError(null);

    try {
      const loadedProfile = await getMyProfile();
      setProfile(loadedProfile);
    } catch (error) {
      setProfile(null);
      setProfileError(normalizeApiError(error));
    }

    setIsPreviewMode(false);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadWorkspace();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadWorkspace]);

  const enablePreviewMode = useCallback(() => {
    setProfile(PREVIEW_MY_PROFILE);
    setJournals(PREVIEW_WEEKLY_JOURNALS);
    setProfileError(null);
    setJournalsError(null);
    setIsPreviewMode(true);
    toast.info("Loaded temporary profile & journal preview", {
      description:
        "Changes in preview mode remain in memory only and are not saved to the backend.",
    });
  }, []);

  const exitPreviewMode = useCallback(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const saveProfile = useCallback(
    async (payload: ProfileUpdatePayload): Promise<TeamMember> => {
      if (isPreviewMode) {
        const previewPhotoUrl = payload.photoFile
          ? URL.createObjectURL(payload.photoFile)
          : profile?.photo ?? profile?.avatar_url ?? null;

        const updated: TeamMember = {
          ...(profile ?? PREVIEW_MY_PROFILE),
          full_name: payload.full_name,
          title: payload.title,
          bio: payload.bio,
          is_public: payload.is_public,
          skills: payload.skills,
          social_links: payload.social_links,
          photo: previewPhotoUrl,
          avatar_url: previewPhotoUrl,
        };
        setProfile(updated);
        toast.success("Profile updated (Temporary Preview)", {
          description: "Not persisted to backend while in preview mode.",
        });
        return updated;
      }

      try {
        const updated = await updateMyProfile(payload);
        setProfile(updated);
        toast.success("Profile updated successfully");
        return updated;
      } catch (error) {
        const info = normalizeApiError(error);
        toast.error("Could not update profile", { description: info.message });
        throw error;
      }
    },
    [isPreviewMode, profile]
  );

  const addJournal = useCallback(
    async (payload: WeeklyJournalPayload): Promise<WeeklyJournal> => {
      const nowIso = new Date().toISOString();
      const created: WeeklyJournal = {
        id: `local-journal-${Date.now()}`,
        user_id: profile?.id ?? PREVIEW_MY_PROFILE.id,
        ...payload,
        created_at: nowIso,
        updated_at: nowIso,
      };
      setJournals((prev) => [created, ...prev]);
      toast.success("Journal entry saved (Local Session)");
      return created;
    },
    [profile]
  );

  const editJournal = useCallback(
    async (
      id: EntityId,
      payload: WeeklyJournalPayload
    ): Promise<WeeklyJournal> => {
      const nowIso = new Date().toISOString();
      let updatedItem: WeeklyJournal | null = null;
      setJournals((prev) =>
        prev.map((entry) => {
          if (String(entry.id) !== String(id)) return entry;
          updatedItem = {
            ...entry,
            ...payload,
            updated_at: nowIso,
          };
          return updatedItem;
        })
      );
      toast.success("Journal entry updated (Local Session)");
      return (
        updatedItem ?? {
          id,
          user_id: profile?.id ?? PREVIEW_MY_PROFILE.id,
          ...payload,
          created_at: nowIso,
          updated_at: nowIso,
        }
      );
    },
    [profile]
  );

  const removeJournal = useCallback(async (id: EntityId): Promise<void> => {
    setJournals((prev) =>
      prev.filter((entry) => String(entry.id) !== String(id))
    );
    toast.success("Journal entry deleted");
  }, []);

  const isBackendUnavailable = useMemo(
    () =>
      !isPreviewMode &&
      ((profileError?.isNetworkOrMissingRoute ?? false) ||
        (journalsError?.isNetworkOrMissingRoute ?? false)),
    [isPreviewMode, profileError, journalsError]
  );

  return {
    profile,
    journals,
    isLoading,
    profileError,
    journalsError,
    isPreviewMode,
    isBackendUnavailable,
    refetch: loadWorkspace,
    enablePreviewMode,
    exitPreviewMode,
    saveProfile,
    addJournal,
    editJournal,
    removeJournal,
  };
}
