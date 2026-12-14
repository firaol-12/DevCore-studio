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
      <div className="space-y-5">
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
            className="grid gap-4 sm:grid-cols-3 xl:gap-5"
          >
            <Card className="rounded-2xl border-adm-line bg-adm-card ring-0">
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-adm-muted">
                    Team Members
                  </p>
                  <p className="mt-1 text-2xl font-bold text-adm-fg tabular-nums">
                    {overview.members?.total ?? 0}
                  </p>
                  <p className="text-[11px] text-adm-muted">
                    {overview.members?.public ?? 0} public ·{" "}
                    {overview.members?.active ?? 0} active
                  </p>
                </div>
                <Users className="size-5 text-adm-icon" />
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-adm-line bg-adm-card ring-0">
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-adm-muted">
                    Contact Messages
                  </p>
                  <p className="mt-1 text-2xl font-bold text-adm-fg tabular-nums">
                    {overview.contact_messages?.total ?? 0}
                  </p>
                  <p className="text-[11px] text-adm-muted">
                    {overview.contact_messages?.unread ?? 0} unread ·{" "}
                    {overview.contact_messages?.notification_failed ?? 0} failed
                  </p>
                </div>
                <Mail className="size-5 text-adm-icon" />
              </CardContent>
            </Card>

            <Card className="rounded-2xl border-adm-line bg-adm-card ring-0">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-adm-muted">
                    Landing Page Content
                  </p>
                  <FileText className="size-4 text-adm-icon" />
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {overview.content_states ? (
                    Object.entries(overview.content_states).map(([key, st]) => (
                      <Badge
                        key={key}
                        variant="outline"
                        className="border-adm-line bg-adm-fill text-[10px] font-normal text-adm-fg-2"
                      >
                        {key}: {st}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-adm-muted">No state data</span>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* 4. Recent & Ongoing Projects + Interactive Team Calendar */}
        <div className="grid gap-5 xl:grid-cols-12 xl:items-start">
          <div className="xl:col-span-5 xl:sticky xl:top-20">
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
