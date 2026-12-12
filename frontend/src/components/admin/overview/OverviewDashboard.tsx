"use client";

import { MotionConfig, motion } from "framer-motion";
import { Mail, FileText, Users } from "lucide-react";

import { BackendStatusBanner } from "@/components/admin/BackendStatusBanner";
import { TeamCalendar } from "@/components/admin/calendar/TeamCalendar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useOverviewData } from "@/hooks/useOverviewData";
import { OverviewCharts } from "./OverviewCharts";
import { ProjectStatsCards } from "./ProjectStatsCards";
import { RecentProjectsList } from "./RecentProjectsList";

export function OverviewDashboard() {
  const {
    overview,
    projects,
    teamById,
    calendarEvents,
    stats,
    isLoading,
    projectsError,
    calendarError,
    isPreviewMode,
    isBackendUnavailable,
    refetch,
    enablePreviewMode,
    exitPreviewMode,
    addEvent,
    editEvent,
    removeEvent,
  } = useOverviewData();

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-6">
        <BackendStatusBanner
          isLoading={isLoading}
          isPreviewMode={isPreviewMode}
          isBackendUnavailable={isBackendUnavailable}
          endpointsLabel="/api/admin/overview/, /api/admin/projects/ & /api/admin/members/"
          onRetry={refetch}
          onEnablePreview={enablePreviewMode}
          onExitPreview={exitPreviewMode}
        />

        {/* 1. Dynamic Animated Project Statistics Cards */}
        <ProjectStatsCards stats={stats} isLoading={isLoading} />

        {/* 2. Motion Graph: Project Pipeline */}
        {!isLoading && (
          <OverviewCharts overview={overview} projects={projects} />
        )}

        {/* 3. Backend Overview Counts (Members, Content States, Contact Messages) */}
        {overview && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.2, ease: "easeOut" }}
            className="grid gap-4 sm:grid-cols-3"
          >
            <Card className="border border-slate-200/90 bg-white shadow-xs ring-0">
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Team Members
                  </p>
                  <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                    {overview.members?.total ?? 0}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {overview.members?.public ?? 0} public ·{" "}
                    {overview.members?.active ?? 0} active
                  </p>
                </div>
                <Users className="size-5 text-[#2E4F6B]" />
              </CardContent>
            </Card>

            <Card className="border border-slate-200/90 bg-white shadow-xs ring-0">
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Contact Messages
                  </p>
                  <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                    {overview.contact_messages?.total ?? 0}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {overview.contact_messages?.unread ?? 0} unread ·{" "}
                    {overview.contact_messages?.notification_failed ?? 0} failed
                  </p>
                </div>
                <Mail className="size-5 text-[#2E4F6B]" />
              </CardContent>
            </Card>

            <Card className="border border-slate-200/90 bg-white shadow-xs ring-0">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-slate-500">
                    Landing Page Content
                  </p>
                  <FileText className="size-4 text-[#2E4F6B]" />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {overview.content_states ? (
                    Object.entries(overview.content_states).map(([key, st]) => (
                      <Badge
                        key={key}
                        variant="outline"
                        className="text-[10px] font-normal"
                      >
                        {key}: {st}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">No state data</span>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* 4. Recent & Ongoing Projects + Interactive Team Calendar */}
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="xl:col-span-5">
            <RecentProjectsList
              projects={projects}
              teamById={teamById}
              isLoading={isLoading}
              error={projectsError}
              onRetry={refetch}
            />
          </div>

          <div className="xl:col-span-7">
            <TeamCalendar
              events={calendarEvents}
              projects={projects}
              isLoading={isLoading}
              error={calendarError}
              onRetry={refetch}
              onAddEvent={addEvent}
              onEditEvent={editEvent}
              onDeleteEvent={removeEvent}
            />
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
