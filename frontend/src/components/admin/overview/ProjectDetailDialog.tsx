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
      <DialogContent className="max-h-[90vh] overflow-y-auto p-6 sm:max-w-xl">
        <DialogHeader className="space-y-2 pr-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={
                project.status === "Completed"
                  ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-800 [[data-theme=dark]_&]:text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/15 text-amber-800 [[data-theme=dark]_&]:text-amber-300"
              }
            >
              {project.status}
            </Badge>
            <Badge
              variant="outline"
              className="border-adm-line bg-adm-fill text-adm-fg-2"
            >
              {project.category}
            </Badge>
            <Badge
              variant="outline"
              className={
                project.is_published
                  ? "border-cobalt/30 bg-cobalt/10 text-adm-accent"
                  : "border-adm-line bg-adm-fill text-adm-muted"
              }
            >
              {project.is_published ? "Published" : "Unpublished"}
            </Badge>
          </div>

          <DialogTitle className="text-lg font-semibold text-adm-fg">
            {project.title}
          </DialogTitle>
          <DialogDescription className="text-sm text-adm-fg-2">
            {project.short_description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Progress */}
          <div className="rounded-xl border border-adm-line bg-adm-fill/60 p-3.5">
            <div className="mb-2 flex items-center justify-between text-xs font-medium text-adm-fg-2">
              <span>Completion Progress</span>
              <span className="font-semibold text-adm-fg tabular-nums">
                {clampedProgress}%
              </span>
            </div>
            <Progress
              value={clampedProgress}
              className="w-full [&_[data-slot=progress-indicator]]:bg-cobalt [&_[data-slot=progress-track]]:bg-adm-fill"
            />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-adm-line p-3">
              <p className="flex items-center gap-1.5 text-xs font-medium text-adm-muted">
                <Calendar className="size-3.5" />
                Start Date
              </p>
              <p className="mt-1 text-sm font-medium text-adm-fg">
                {formatDisplayDate(project.start_date)}
              </p>
            </div>
            <div className="rounded-xl border border-adm-line p-3">
              <p className="flex items-center gap-1.5 text-xs font-medium text-adm-muted">
                <Calendar className="size-3.5" />
                {project.status === "Completed"
                  ? "Completed Date"
                  : "Expected Completion"}
              </p>
              <p className="mt-1 text-sm font-medium text-adm-fg">
                {formatDisplayDate(project.completion_date)}
              </p>
            </div>
          </div>

          {/* Detailed Description */}
          {project.detailed_description && (
            <div className="space-y-1.5">
              <h4 className="font-mono text-[11px] uppercase tracking-wider text-adm-muted">
                Project Details
              </h4>
              <p className="text-sm leading-relaxed text-adm-fg-2">
                {project.detailed_description}
              </p>
            </div>
          )}

          {/* Technologies */}
          {project.technologies.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-mono text-[11px] uppercase tracking-wider text-adm-muted">
                Technologies
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {project.technologies.map((tech) => (
                  <Badge
                    key={tech}
                    variant="secondary"
                    className="border border-adm-line bg-adm-fill text-xs font-medium text-adm-fg-2"
                  >
                    {tech}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Involved Team Members */}
          <div className="space-y-2">
            <h4 className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-adm-muted">
              <Users className="size-3.5" />
              Team Members ({members.length})
            </h4>
            {members.length === 0 ? (
              <p className="text-xs text-adm-muted">No members assigned yet.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {members.map(({ id, member }) => (
                  <div
                    key={String(id)}
                    className="flex items-center gap-2.5 rounded-xl border border-adm-line p-2"
                  >
                    <Avatar size="sm">
                      {member?.avatar_url ? (
                        <AvatarImage
                          src={member.avatar_url}
                          alt={member.full_name}
                        />
                      ) : null}
                      <AvatarFallback className="bg-cobalt text-[10px] font-semibold text-white">
                        {member ? getInitials(member.full_name) : `#${id}`}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-adm-fg">
                        {member ? member.full_name : `Member #${id}`}
                      </p>
                      <p className="truncate text-[11px] text-adm-muted">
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
                    className="inline-flex items-center gap-1.5 rounded-full border border-adm-line-strong px-3 py-1.5 text-xs font-medium text-adm-fg-2 transition-colors hover:bg-adm-fill hover:text-adm-fg"
                  >
                    <FolderGit2 className="size-3.5" />
                    GitHub Repository
                    <ExternalLink className="size-3 text-adm-icon" />
                  </a>
                )}
                {project.live_demo_url && (
                  <a
                    href={project.live_demo_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-adm-line-strong px-3 py-1.5 text-xs font-medium text-adm-fg-2 transition-colors hover:bg-adm-fill hover:text-adm-fg"
                  >
                    <Globe className="size-3.5" />
                    Live Demo
                    <ExternalLink className="size-3 text-adm-icon" />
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
            className="rounded-full border-adm-line-strong text-adm-fg hover:bg-adm-fill"
          >
            Close
          </Button>
          <Button
            asChild
            className="gap-1.5 rounded-full bg-cobalt text-white hover:bg-cobalt-hover"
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
