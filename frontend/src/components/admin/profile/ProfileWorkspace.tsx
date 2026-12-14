"use client";

import { BookOpen, UserCircle } from "lucide-react";

import { BackendStatusBanner } from "@/components/admin/BackendStatusBanner";
import { PrivateWeeklyJournalSection } from "@/components/admin/journal/PrivateWeeklyJournalSection";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useProfileWorkspace } from "@/hooks/useProfileWorkspace";
import { PersonalProfileSection } from "./PersonalProfileSection";

export function ProfileWorkspace() {
  const {
    profile,
    journals,
    isLoading,
    profileError,
    journalsError,
    isPreviewMode,
    isBackendUnavailable,
    refetch,
    enablePreviewMode,
    exitPreviewMode,
    saveProfile,
    addJournal,
    editJournal,
    removeJournal,
  } = useProfileWorkspace();

  return (
    <div className="space-y-6">
      <BackendStatusBanner
        isLoading={isLoading}
        isPreviewMode={isPreviewMode}
        isBackendUnavailable={isBackendUnavailable}
        endpointsLabel="/api/admin/profile/ & /api/admin/journals/"
        previewNote="Profile edits and private journal entries remain in memory only while previewing without the backend."
        onRetry={refetch}
        onEnablePreview={enablePreviewMode}
        onExitPreview={exitPreviewMode}
      />

      <Tabs defaultValue="profile" className="space-y-5">
        <TabsList className="inline-flex h-auto flex-wrap gap-1 rounded-full border border-adm-line bg-adm-fill p-1">
          <TabsTrigger
            value="profile"
            className="gap-2 rounded-full px-3.5 py-1.5 text-sm text-adm-fg-2 hover:text-adm-fg data-[state=active]:bg-cobalt data-[state=active]:text-white data-[state=active]:shadow-none"
          >
            <UserCircle className="size-4" />
            <span>Personal Profile</span>
          </TabsTrigger>

          <TabsTrigger
            value="journal"
            className="gap-2 rounded-full px-3.5 py-1.5 text-sm text-adm-fg-2 hover:text-adm-fg data-[state=active]:bg-cobalt data-[state=active]:text-white data-[state=active]:shadow-none"
          >
            <BookOpen className="size-4" />
            <span>Private Weekly Journal</span>
            <Badge
              variant="secondary"
              className="ml-0.5 bg-adm-fill px-1.5 text-[10px] text-adm-fg-2 tabular-nums data-[state=active]:bg-white/20 data-[state=active]:text-white"
            >
              {journals.length}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <PersonalProfileSection
            profile={profile}
            isLoading={isLoading}
            error={profileError}
            onRetry={refetch}
            onSaveProfile={saveProfile}
          />
        </TabsContent>

        <TabsContent value="journal">
          <PrivateWeeklyJournalSection
            journals={journals}
            isLoading={isLoading}
            error={journalsError}
            onRetry={refetch}
            onAddJournal={addJournal}
            onEditJournal={editJournal}
            onDeleteJournal={removeJournal}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
