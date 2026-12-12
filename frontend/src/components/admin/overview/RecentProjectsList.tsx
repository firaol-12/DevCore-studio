"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Eye,
  FolderOpen,
  RefreshCw,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import type { ApiErrorInfo } from "@/lib/admin-api-client";
import { cn } from "@/lib/utils";
import type { Project, ProjectStatus, TeamMember } from "@/types/admin-models";
import { ProjectDetailDialog } from "./ProjectDetailDialog";

interface RecentProjectsListProps {
  projects: Project[];
  teamById: Map<string, TeamMember>;
  isLoading: boolean;
  error: ApiErrorInfo | null;
  onRetry: () => void;
}

type StatusFilter = "All" | ProjectStatus;

function formatShortDate(value: string | null | undefined): string {
  if (!value) return "TBD";
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function RecentProjectsList({
  projects,
  teamById,
  isLoading,
  error,
  onRetry,
}: RecentProjectsListProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const filteredProjects = useMemo(() => {
    const sorted = [...projects].sort((a, b) => {
      // Ongoing projects first, then newest start_date
      if (a.status !== b.status) {
        return a.status === "Ongoing" ? -1 : 1;
      }
      return (b.start_date || "").localeCompare(a.start_date || "");
    });

    if (statusFilter === "All") return sorted;
    return sorted.filter((p) => p.status === statusFilter);
  }, [projects, statusFilter]);

  return (
    <>
      <Card className="border border-slate-200/90 bg-white shadow-xs ring-0">
        <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="text-base font-semibold text-slate-900">
              Recent & Ongoing Projects
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Active delivery progress, timelines, and assigned team members
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Filter projects by status"
              className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
            >
              {(["All", "Ongoing", "Completed"] as StatusFilter[]).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                      statusFilter === tab
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    {tab}
                  </button>
                )
              )}
            </div>

            <Button
              asChild
              variant="ghost"
              size="sm"
              className="gap-1 text-xs text-teal-700 hover:bg-teal-50 hover:text-teal-800"
            >
              <Link href="/admin/landing-page">
                <span>All Projects</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-200/80 p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-52" />
                      <Skeleton className="h-3.5 w-80 max-w-full" />
                    </div>
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </div>
                  <div className="mt-4 space-y-2">
                    <Skeleton className="h-1.5 w-full rounded-full" />
                    <div className="flex items-center justify-between">
                      <Skeleton className="h-3 w-36" />
                      <Skeleton className="h-6 w-20" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : error && projects.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-4 py-10 text-center">
              <AlertCircle className="size-8 text-slate-400" />
              <p className="mt-2.5 text-sm font-medium text-slate-900">
                Unable to load projects from `/api/admin/projects/`
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                {error.message}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRetry}
                className="mt-4 gap-1.5"
              >
                <RefreshCw className="size-3.5" />
                Retry
              </Button>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-4 py-10 text-center">
              <FolderOpen className="size-8 text-slate-400" />
              <p className="mt-2.5 text-sm font-medium text-slate-900">
                No {statusFilter === "All" ? "" : `${statusFilter.toLowerCase()} `}
                projects found
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {projects.length === 0
                  ? "Projects added in Update Landing Page will appear here automatically."
                  : "Try switching the status filter above to view other projects."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {filteredProjects.map((project) => {
                  const progressValue = Math.max(
                    0,
                    Math.min(100, project.progress ?? 0)
                  );
                  const memberIds =
                    project.contributors ?? project.team_members ?? [];
                  const visibleMemberIds = memberIds.slice(0, 4);
                  const extraMembersCount =
                    memberIds.length - visibleMemberIds.length;

                  return (
                    <motion.article
                      key={String(project.id)}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="group rounded-xl border border-slate-200/90 bg-white p-4 transition-colors hover:border-teal-300/80 hover:bg-slate-50/40"
                    >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedProject(project)}
                            className="text-left text-sm font-semibold text-slate-900 transition-colors hover:text-teal-700 focus-visible:underline focus-visible:outline-none"
                          >
                            {project.title}
                          </button>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-[11px] font-medium",
                              project.status === "Completed"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-amber-200 bg-amber-50 text-amber-800"
                            )}
                          >
                            {project.status}
                          </Badge>
                          {project.category && (
                            <span className="text-[11px] font-medium text-slate-400">
                              {project.category}
                            </span>
                          )}
                        </div>
                        <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                          {project.short_description}
                        </p>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedProject(project)}
                        className="shrink-0 gap-1.5 border-slate-200 text-xs text-slate-700 hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-800"
                      >
                        <Eye className="size-3.5" />
                        <span>Details</span>
                      </Button>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3.5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-500">
                          Progress
                        </span>
                        <span className="font-semibold text-slate-800 tabular-nums">
                          {progressValue}%
                        </span>
                      </div>
                      <Progress
                        value={progressValue}
                        className="w-full [&_[data-slot=progress-indicator]]:bg-teal-700 [&_[data-slot=progress-track]]:h-1.5 [&_[data-slot=progress-track]]:bg-slate-100"
                      />
                    </div>

                    {/* Footer Meta: Dates & Team Members */}
                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="size-3.5 text-slate-400" />
                          Start:{" "}
                          <strong className="font-medium text-slate-700">
                            {formatShortDate(project.start_date)}
                          </strong>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="size-3.5 text-slate-400" />
                          {project.status === "Completed"
                            ? "Completed:"
                            : "Expected:"}{" "}
                          <strong className="font-medium text-slate-700">
                            {formatShortDate(project.completion_date)}
                          </strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {memberIds.length === 0 ? (
                          <span className="text-xs text-slate-400">
                            Unassigned
                          </span>
                        ) : (
                          <>
                            <div className="flex -space-x-2">
                              {visibleMemberIds.map((memberId) => {
                                const member = teamById.get(String(memberId));
                                const label = member
                                  ? member.full_name
                                  : `Member #${memberId}`;
                                return (
                                  <Avatar
                                    key={String(memberId)}
                                    size="sm"
                                    title={label}
                                    className="ring-2 ring-white"
                                  >
                                    {member?.avatar_url ? (
                                      <AvatarImage
                                        src={member.avatar_url}
                                        alt={label}
                                      />
                                    ) : null}
                                    <AvatarFallback className="bg-teal-700/10 text-[10px] font-semibold text-teal-800">
                                      {member
                                        ? getInitials(member.full_name)
                                        : `#${memberId}`}
                                    </AvatarFallback>
                                  </Avatar>
                                );
                              })}
                              {extraMembersCount > 0 && (
                                <span className="flex size-6 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600 ring-2 ring-white">
                                  +{extraMembersCount}
                                </span>
                              )}
                            </div>
                            <span className="hidden text-xs text-slate-500 md:inline">
                              {memberIds
                                .slice(0, 2)
                                .map(
                                  (id) =>
                                    teamById.get(String(id))?.full_name.split(
                                      " "
                                    )[0] ?? `#${id}`
                                )
                                .join(", ")}
                              {memberIds.length > 2
                                ? ` +${memberIds.length - 2}`
                                : ""}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </motion.article>
                );
              })}
              </AnimatePresence>
            </div>
          )}
        </CardContent>
      </Card>

      <ProjectDetailDialog
        project={selectedProject}
        open={Boolean(selectedProject)}
        onOpenChange={(open) => {
          if (!open) setSelectedProject(null);
        }}
        teamById={teamById}
      />
    </>
  );
}
