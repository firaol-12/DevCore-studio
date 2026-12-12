"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Calendar,
  ExternalLink,
  FolderGit2,
  Globe,
  Users,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import type { Project, TeamMember } from "@/types/admin-models";

interface ProjectDetailDialogProps {
  project: Project | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamById: Map<string, TeamMember>;
}

function formatDisplayDate(value: string | null | undefined): string {
  if (!value) return "Not set";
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

export function ProjectDetailDialog({
  project,
  open,
  onOpenChange,
  teamById,
}: ProjectDetailDialogProps) {
  if (!project) return null;

  const memberIds = project.contributors ?? project.team_members ?? [];
  const members = memberIds
    .map((id) => ({ id, member: teamById.get(String(id)) }))
    .filter((entry) => entry.member !== undefined || entry.id !== undefined);

  const clampedProgress = Math.max(0, Math.min(100, project.progress ?? 0));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto bg-white p-6 sm:max-w-xl">
        <DialogHeader className="space-y-2 pr-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={
                project.status === "Completed"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }
            >
              {project.status}
            </Badge>
            <Badge
              variant="outline"
              className="border-slate-200 bg-slate-50 text-slate-600"
            >
              {project.category}
            </Badge>
            <Badge
              variant="outline"
              className={
                project.is_published
                  ? "border-teal-200 bg-teal-50 text-teal-800"
                  : "border-slate-200 bg-slate-100 text-slate-600"
              }
            >
              {project.is_published ? "Published" : "Unpublished"}
            </Badge>
          </div>

          <DialogTitle className="text-lg font-semibold text-slate-900">
            {project.title}
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-600">
            {project.short_description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Progress */}
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
            <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-700">
              <span>Completion Progress</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {clampedProgress}%
              </span>
            </div>
            <Progress value={clampedProgress} className="w-full" />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200/80 p-3">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Calendar className="size-3.5" />
                Start Date
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {formatDisplayDate(project.start_date)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200/80 p-3">
              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Calendar className="size-3.5" />
                {project.status === "Completed"
                  ? "Completed Date"
                  : "Expected Completion"}
              </p>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {formatDisplayDate(project.completion_date)}
              </p>
            </div>
          </div>

          {/* Detailed Description */}
          {project.detailed_description && (
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Project Details
              </h4>
              <p className="text-sm leading-relaxed text-slate-700">
                {project.detailed_description}
              </p>
            </div>
          )}

          {/* Technologies */}
          {project.technologies.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Technologies
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {project.technologies.map((tech) => (
                  <Badge
                    key={tech}
                    variant="secondary"
                    className="border border-slate-200/70 bg-slate-100 text-xs font-medium text-slate-700"
                  >
                    {tech}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Involved Team Members */}
          <div className="space-y-2">
            <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <Users className="size-3.5" />
              Team Members ({members.length})
            </h4>
            {members.length === 0 ? (
              <p className="text-xs text-slate-500">No members assigned yet.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {members.map(({ id, member }) => (
                  <div
                    key={String(id)}
                    className="flex items-center gap-2.5 rounded-lg border border-slate-200/80 p-2"
                  >
                    <Avatar size="sm">
                      {member?.avatar_url ? (
                        <AvatarImage
                          src={member.avatar_url}
                          alt={member.full_name}
                        />
                      ) : null}
                      <AvatarFallback className="bg-teal-700/10 text-[10px] font-semibold text-teal-800">
                        {member ? getInitials(member.full_name) : `#${id}`}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-slate-900">
                        {member ? member.full_name : `Member #${id}`}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {member ? member.role : "Team member"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Links */}
          {(project.github_url || project.live_demo_url) && (
            <>
              <Separator />
              <div className="flex flex-wrap gap-2">
                {project.github_url && (
                  <a
                    href={project.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
                  >
                    <FolderGit2 className="size-3.5" />
                    GitHub Repository
                    <ExternalLink className="size-3 text-slate-400" />
                  </a>
                )}
                {project.live_demo_url && (
                  <a
                    href={project.live_demo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
                  >
                    <Globe className="size-3.5" />
                    Live Demo
                    <ExternalLink className="size-3 text-slate-400" />
                  </a>
                )}
              </div>
            </>
          )}
        </div>

        <DialogFooter className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          <Button
            asChild
            className="gap-1.5 bg-teal-700 text-white hover:bg-teal-800"
          >
            <Link href="/admin/landing-page">
              <span>Manage in Landing Page</span>
              <ArrowUpRight className="size-4" />
            </Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
