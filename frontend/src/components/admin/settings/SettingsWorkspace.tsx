"use client";

import { BackendStatusBanner } from "@/components/admin/BackendStatusBanner";
import { useSettingsData } from "@/hooks/useSettingsData";
import { AccountManagementCard } from "./AccountManagementCard";
import { AccountOverviewCard } from "./AccountOverviewCard";
import { ChangePasswordCard } from "./ChangePasswordCard";
import { PreferencesCard } from "./PreferencesCard";

export function SettingsWorkspace() {
  const {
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
    refetch,
    enablePreviewMode,
    exitPreviewMode,
    savePreferences,
    resetPreferences,
    handleLogout,
  } = useSettingsData();

  return (
    <div className="space-y-6">
      <BackendStatusBanner
        isLoading={isLoading}
        isPreviewMode={isPreviewMode}
        isBackendUnavailable={isBackendUnavailable}
        endpointsLabel="/api/admin/me/profile/ & /api/admin/members/"
        previewNote="Account info uses temporary preview records; local preferences save in browser storage."
        onRetry={refetch}
        onEnablePreview={enablePreviewMode}
        onExitPreview={exitPreviewMode}
      />

      <AccountOverviewCard
        authUser={authUser}
        profile={profile}
        isLoading={isLoading}
        isLoggingOut={isLoggingOut}
        error={authError}
        onRetry={refetch}
        onLogout={handleLogout}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <ChangePasswordCard email={authUser?.email} />

        <PreferencesCard
          key={JSON.stringify(preferences)}
          preferences={preferences}
          onSave={savePreferences}
          onReset={resetPreferences}
        />
      </div>

      <AccountManagementCard
        authUser={authUser}
        teamMembers={teamMembers}
        isLoading={isLoading}
        error={teamError}
        onRetry={refetch}
      />
    </div>
  );
}
