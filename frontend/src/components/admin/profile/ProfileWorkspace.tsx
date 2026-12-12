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
        <TabsList className="h-10 border border-slate-200 bg-white p-1">
          <TabsTrigger
            value="profile"
            className="gap-2 px-4 text-xs font-medium data-active:bg-teal-50 data-active:text-teal-800"
          >
            <UserCircle className="size-4" />
            <span>Personal Profile</span>
          </TabsTrigger>

          <TabsTrigger
            value="journal"
            className="gap-2 px-4 text-xs font-medium data-active:bg-teal-50 data-active:text-teal-800"
          >
            <BookOpen className="size-4" />
            <span>Private Weekly Journal</span>
            <Badge
              variant="secondary"
              className="ml-0.5 bg-slate-100 px-1.5 text-[10px] text-slate-700 tabular-nums"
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
