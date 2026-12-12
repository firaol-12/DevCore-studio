"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { normalizeApiError, type ApiErrorInfo } from "@/lib/admin-api-client";
import { getAuthMe, logoutAuth, type AuthUser } from "@/lib/api/auth";
import { getMyProfile } from "@/lib/api/profile";
import { getAdminTeam } from "@/lib/api/team";
import { PREVIEW_TEAM_MEMBERS } from "@/lib/mock/overview-preview";
import { PREVIEW_MY_PROFILE } from "@/lib/mock/profile-preview";
import type { TeamMember } from "@/types/admin-models";

export interface WorkspacePreferences {
  compactTables: boolean;
  showWeekendColumns: boolean;
  toastNotifications: boolean;
  defaultLandingRoute: "/admin" | "/admin/landing-page" | "/admin/profile";
}

export const DEFAULT_PREFERENCES: WorkspacePreferences = {
  compactTables: false,
  showWeekendColumns: true,
  toastNotifications: true,
  defaultLandingRoute: "/admin",
};

const PREFERENCES_STORAGE_KEY = "zikra_admin_workspace_preferences_v1";

function readStoredPreferences(): WorkspacePreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<WorkspacePreferences>;
    return {
      compactTables:
        typeof parsed.compactTables === "boolean"
          ? parsed.compactTables
          : DEFAULT_PREFERENCES.compactTables,
      showWeekendColumns:
        typeof parsed.showWeekendColumns === "boolean"
          ? parsed.showWeekendColumns
          : DEFAULT_PREFERENCES.showWeekendColumns,
      toastNotifications:
        typeof parsed.toastNotifications === "boolean"
          ? parsed.toastNotifications
          : DEFAULT_PREFERENCES.toastNotifications,
      defaultLandingRoute:
        parsed.defaultLandingRoute === "/admin" ||
        parsed.defaultLandingRoute === "/admin/landing-page" ||
        parsed.defaultLandingRoute === "/admin/profile"
          ? parsed.defaultLandingRoute
          : DEFAULT_PREFERENCES.defaultLandingRoute,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function useSettingsData() {
  const router = useRouter();
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<TeamMember | null>(null);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [preferences, setPreferences] = useState<WorkspacePreferences>(() =>
    readStoredPreferences()
  );

  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [authError, setAuthError] = useState<ApiErrorInfo | null>(null);
  const [teamError, setTeamError] = useState<ApiErrorInfo | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const loadSettings = useCallback(async () => {
    setIsLoading(true);
    setAuthError(null);
    setTeamError(null);

    const [meRes, profileRes, teamRes] = await Promise.allSettled([
      getAuthMe(),
      getMyProfile(),
      getAdminTeam(),
    ]);

    if (meRes.status === "fulfilled") {
      setAuthUser(meRes.value);
    } else {
      setAuthUser(null);
      setAuthError(normalizeApiError(meRes.reason));
    }

    if (profileRes.status === "fulfilled") {
      setProfile(profileRes.value);
    } else {
      setProfile(null);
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
      void loadSettings();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSettings]);

  const enablePreviewMode = useCallback(() => {
    setAuthUser({
      id: PREVIEW_MY_PROFILE.id,
      email: PREVIEW_MY_PROFILE.email,
      full_name: PREVIEW_MY_PROFILE.full_name,
      role: PREVIEW_MY_PROFILE.role,
      is_active: PREVIEW_MY_PROFILE.is_active,
      is_staff: true,
    });
    setProfile(PREVIEW_MY_PROFILE);
    setTeamMembers(PREVIEW_TEAM_MEMBERS);
    setAuthError(null);
    setTeamError(null);
    setIsPreviewMode(true);
    toast.info("Loaded temporary settings preview", {
      description:
        "Account data uses local SRS sample records; workspace preferences save to browser localStorage.",
    });
  }, []);

  const exitPreviewMode = useCallback(() => {
    void loadSettings();
  }, [loadSettings]);

  const savePreferences = useCallback((next: WorkspacePreferences) => {
    setPreferences(next);
    try {
      window.localStorage.setItem(
        PREFERENCES_STORAGE_KEY,
        JSON.stringify(next)
      );
      toast.success("Workspace preferences saved", {
        description: "Stored locally in this browser.",
      });
    } catch {
      toast.error("Unable to persist preferences in browser storage");
    }
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
    try {
      window.localStorage.removeItem(PREFERENCES_STORAGE_KEY);
      toast.success("Preferences restored to defaults");
    } catch {
      toast.error("Unable to clear stored preferences");
    }
  }, []);

  const handleLogout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    if (isPreviewMode) {
      setIsPreviewMode(false);
      setAuthUser(null);
      setProfile(null);
      setIsLoggingOut(false);
      toast.info("Exited temporary preview session");
      return;
    }

    try {
      await logoutAuth();
      setAuthUser(null);
      setProfile(null);
      toast.success("Signed out successfully");
      router.push("/login");
    } catch (error) {
      const info = normalizeApiError(error);
      if (info.isNetworkOrMissingRoute) {
        setAuthUser(null);
        setProfile(null);
        toast.info("Backend logout endpoint unavailable", {
          description:
            "Cleared local session state and navigated to the login page.",
        });
        router.push("/login");
      } else {
        toast.error("Could not complete logout", { description: info.message });
      }
    } finally {
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, isPreviewMode, router]);

  const isBackendUnavailable = useMemo(
    () =>
      !isPreviewMode &&
      ((authError?.isNetworkOrMissingRoute ?? false) ||
        (teamError?.isNetworkOrMissingRoute ?? false)),
    [isPreviewMode, authError, teamError]
  );

  return {
    authUser,
    profile,
    teamMembers,
    preferences,
    isLoading,
    isLoggingOut,
    authError,
    teamError,
    isPreviewMode,
    isBackendUnavailable,
    refetch: loadSettings,
    enablePreviewMode,
    exitPreviewMode,
    savePreferences,
    resetPreferences,
    handleLogout,
  };
}
