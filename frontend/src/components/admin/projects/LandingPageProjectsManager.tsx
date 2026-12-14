"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Eye,
  EyeOff,
  FolderKanban,
  Globe,
  Image as ImageIcon,
  Info,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";

import { BackendStatusBanner } from "@/components/admin/BackendStatusBanner";
import { ProjectDetailDialog } from "@/components/admin/overview/ProjectDetailDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useProjectsCMS } from "@/hooks/useProjectsCMS";
import type { ProjectUpsertPayload } from "@/lib/api/projects";
import { cn } from "@/lib/utils";
import type { Project, ProjectStatus } from "@/types/admin-models";
import { ProjectFormDialog } from "./ProjectFormDialog";

type VisibilityFilter = "all" | "published" | "unpublished";
type StatusFilter = "all" | ProjectStatus;

interface LandingPageProjectsManagerProps {
  isAdmin?: boolean;
}

export function LandingPageProjectsManager({
  isAdmin = false,
}: LandingPageProjectsManagerProps) {
  const {
    projects,
    teamMembers,
    teamById,
    summary,
    isLoading,
    projectsError,
    isPreviewMode,
    isBackendUnavailable,
    pendingToggleId,
    refetch,
    enablePreviewMode,
    exitPreviewMode,
    addProject,
    editProject,
    removeProject,
    togglePublish,
    toggleFeatured,
    toggleArchive,
    addProjectImage,
    reorderProjectImage,
    removeProjectImage,
  } = useProjectsCMS();

  const [searchQuery, setSearchQuery] = useState("");
  const [visibilityFilter, setVisibilityFilter] =
    useState<VisibilityFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [detailProject, setDetailProject] = useState<Project | null>(null);
  const [formState, setFormState] = useState<{
    open: boolean;
    mode: "create" | "edit";
    project: Project | null;
  }>({
    open: false,
    mode: "create",
    project: null,
  });

  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return projects.filter((project) => {
      const isPublic = Boolean(project.is_public ?? project.is_published);
      if (visibilityFilter === "published" && !isPublic) {
        return false;
      }
      if (visibilityFilter === "unpublished" && isPublic) {
        return false;
      }
      if (statusFilter !== "all" && project.status !== statusFilter) {
        return false;
      }

      if (!query) return true;

      const haystack = [
        project.title,
        project.category,
        project.short_description,
        ...project.technologies,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [projects, searchQuery, visibilityFilter, statusFilter]);

  const hasFilters =
    searchQuery.trim().length > 0 ||
    visibilityFilter !== "all" ||
    statusFilter !== "all";

  const clearFilters = () => {
    setSearchQuery("");
    setVisibilityFilter("all");
    setStatusFilter("all");
  };

  const openCreateModal = () => {
    setFormState({ open: true, mode: "create", project: null });
  };

  const openEditModal = (project: Project) => {
    setFormState({ open: true, mode: "edit", project });
  };

  const handleFormSubmit = async (payload: ProjectUpsertPayload) => {
    if (formState.mode === "edit" && formState.project) {
      await editProject(formState.project.id, payload);
    } else {
      await addProject(payload);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      await removeProject(deleteTarget.id);
      setDeleteTarget(null);
    } catch {
      // Toast handled in hook
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <BackendStatusBanner
        isLoading={isLoading}
        isPreviewMode={isPreviewMode}
        isBackendUnavailable={isBackendUnavailable}
        endpointsLabel="/api/admin/projects/"
        previewNote="Project creation, edits, deletions, and publish/feature toggles run in memory only while in preview mode."
        onRetry={refetch}
        onEnablePreview={enablePreviewMode}
        onExitPreview={exitPreviewMode}
      />

      {/* v1.0 Single Source of Truth Scope Banner */}
      <div className="flex items-center gap-2 rounded-xl border border-adm-line bg-adm-fill px-3.5 py-2 text-xs text-adm-fg-2">
        <Info className="size-4 shrink-0 text-adm-icon" />
        <p className="flex-1">
          <span className="font-semibold text-adm-fg">Shared Projects Source of Truth:</span>{" "}
          Projects marked <span className="font-semibold">Published</span> appear on the public website immediately.
        </p>
        <Button
          type="button"
          size="sm"
          onClick={openCreateModal}
          className="shrink-0 gap-1.5 rounded-full bg-cobalt text-xs text-white hover:bg-cobalt-hover"
        >
          <Plus className="size-3.5" />
          <span>Add Project</span>
        </Button>
      </div>

      {/* Visibility & Portfolio Summary Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "All Projects",
            value: summary.total,
            tone: "text-adm-fg",
          },
          {
            label: "Published Live",
            value: summary.published,
            tone: "text-adm-accent",
          },
          {
            label: "Unpublished Drafts",
            value: summary.unpublished,
            tone: "text-adm-fg-2",
          },
          {
            label: "Featured",
            value: summary.featured,
            tone: "text-amber-700",
          },
        ].map((metric) => (
          <Card
            key={metric.label}
            className="rounded-2xl border border-adm-line bg-adm-card ring-0"
          >
            <CardContent className="py-1">
              <p className="font-mono text-[11px] font-semibold tracking-wider text-adm-muted uppercase">
                {metric.label}
              </p>
              {isLoading ? (
                <Skeleton className="mt-1.5 h-7 w-12" />
              ) : (
                <p
                  className={cn(
                    "mt-1 text-2xl font-semibold tabular-nums",
                    metric.tone
                  )}
                >
                  {metric.value}
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Search & Filter Toolbar */}
      <Card className="rounded-2xl border border-adm-line bg-adm-card ring-0">
        <CardHeader className="border-b border-adm-line pb-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-adm-fg">
                <Globe className="size-4 text-adm-accent" />
                <span>Projects & Products</span>
              </CardTitle>
              <CardDescription className="text-xs text-adm-muted">
                Manage all published and unpublished projects synced with the
                public portfolio
              </CardDescription>
            </div>
            <span className="text-xs text-adm-muted tabular-nums">
              {isLoading
                ? "Loading..."
                : `${filteredProjects.length} of ${projects.length} projects`}
            </span>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-adm-icon" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, category, description, or technology..."
                aria-label="Search projects"
                className="pr-8 pl-9"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear project search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-adm-muted hover:bg-adm-fill hover:text-adm-fg"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="w-40">
                <Select
                  value={visibilityFilter}
                  onValueChange={(value) => {
                    if (
                      value === "all" ||
                      value === "published" ||
                      value === "unpublished"
                    ) {
                      setVisibilityFilter(value);
                    }
                  }}
                >
                  <SelectTrigger aria-label="Filter by visibility" className="w-full">
                    <SelectValue>
                      {visibilityFilter === "all"
                        ? "All Visibility"
                        : visibilityFilter === "published"
                          ? "Published Only"
                          : "Unpublished Only"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Visibility</SelectItem>
                    <SelectItem value="published">Published Only</SelectItem>
                    <SelectItem value="unpublished">
                      Unpublished Only
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="w-36">
                <Select
                  value={statusFilter}
                  onValueChange={(value) => {
                    if (
                      value === "all" ||
                      value === "Ongoing" ||
                      value === "Completed"
                    ) {
                      setStatusFilter(value);
                    }
                  }}
                >
                  <SelectTrigger aria-label="Filter by status" className="w-full">
                    <SelectValue>
                      {statusFilter === "all" ? "All Statuses" : statusFilter}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="Ongoing">Ongoing</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="rounded-full border border-adm-line-strong text-xs text-adm-fg hover:bg-adm-fill"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Project Cards List */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Card
              key={idx}
              className="rounded-2xl border border-adm-line bg-adm-card ring-0"
            >
              <CardContent className="space-y-4 py-2">
                <Skeleton className="h-36 w-full rounded-lg" />
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : projectsError && projects.length === 0 ? (
        <Card className="rounded-2xl border border-dashed border-adm-line bg-adm-card ring-0">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="size-8 text-adm-muted" />
            <p className="mt-2.5 text-sm font-medium text-adm-fg">
              Unable to load projects from `/api/admin/projects/`
            </p>
            <p className="mt-1 max-w-md text-xs text-adm-muted">
              {projectsError.message}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={refetch}
              className="mt-4 gap-1.5 rounded-full border-adm-line-strong text-adm-fg hover:bg-adm-fill"
            >
              <RefreshCw className="size-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : filteredProjects.length === 0 ? (
        <Card className="rounded-2xl border border-dashed border-adm-line bg-adm-card ring-0">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <FolderKanban className="size-8 text-adm-muted" />
            <p className="mt-2.5 text-sm font-medium text-adm-fg">
              {hasFilters
                ? "No projects match your filters"
                : "No projects created yet"}
            </p>
            <p className="mt-1 text-xs text-adm-muted">
              {hasFilters
                ? "Try clearing your search or visibility/status filters."
                : "Add your first project to populate the admin dashboard and public portfolio."}
            </p>
            {hasFilters ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearFilters}
                className="mt-4 rounded-full border-adm-line-strong text-adm-fg hover:bg-adm-fill"
              >
                Reset Filters
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={openCreateModal}
                className="mt-4 gap-1.5 rounded-full bg-cobalt text-white hover:bg-cobalt-hover"
              >
                <Plus className="size-3.5" />
                Add Project
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <AnimatePresence mode="popLayout">
            {filteredProjects.map((project) => {
              const isToggling = pendingToggleId === String(project.id);
              const isPublic = Boolean(project.is_public ?? project.is_published);
              const coverUrl =
                project.images?.[0]?.image ?? project.thumbnail_url;
              const progressValue = Math.max(
                0,
                Math.min(100, project.progress ?? 0)
              );

              return (
                <motion.div
                  key={String(project.id)}
                  layout
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card
                    className="flex h-full flex-col overflow-hidden rounded-2xl border border-adm-line bg-adm-card py-0 ring-0 transition-colors hover:border-adm-line-strong"
                  >
                {/* Thumbnail Header */}
                <div className="relative h-40 w-full border-b border-adm-line bg-adm-fill">
                  {coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={coverUrl}
                      alt={project.title}
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="flex size-full flex-col items-center justify-center gap-1 text-adm-muted">
                      <ImageIcon className="size-7" strokeWidth={1.5} />
                      <span className="text-[11px] font-medium">
                        No thumbnail uploaded
                      </span>
                    </div>
                  )}

                  {/* Top Badges */}
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <Badge
                      variant="outline"
                      className={cn(
                        "bg-adm-card text-[11px] font-medium",
                        isPublic
                          ? "border-cobalt/30 text-adm-accent"
                          : "border-adm-line-strong text-adm-muted"
                      )}
                    >
                      {isPublic ? (
                        <Eye className="mr-1 size-3" />
                      ) : (
                        <EyeOff className="mr-1 size-3" />
                      )}
                      {isPublic ? "Published" : "Unpublished"}
                    </Badge>

                    {project.is_featured && (
                      <Badge
                        variant="outline"
                        className="border-amber-300 bg-amber-50/95 text-[11px] font-medium text-amber-800"
                      >
                        <Star className="mr-1 size-3 fill-amber-500 text-amber-500" />
                        Featured
                      </Badge>
                    )}

                    {project.is_archived && (
                      <Badge
                        variant="outline"
                        className="border-adm-line-strong bg-adm-fill text-[11px] font-medium text-adm-muted"
                      >
                        Archived
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-semibold tracking-wider text-adm-accent uppercase">
                          {project.category}
                        </p>
                        <button
                          type="button"
                          onClick={() => setDetailProject(project)}
                          className="mt-0.5 text-left text-base font-semibold text-adm-fg transition-colors hover:text-adm-accent"
                        >
                          {project.title}
                        </button>
                      </div>

                      <Badge
                        variant="outline"
                        className={cn(
                          "shrink-0 text-[11px]",
                          project.status === "Completed"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                        )}
                      >
                        {project.status}
                      </Badge>
                    </div>

                    <p className="line-clamp-2 text-xs leading-relaxed text-adm-fg-2">
                      {project.short_description}
                    </p>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-adm-muted">Progress</span>
                        <span className="font-semibold tabular-nums text-adm-fg">
                          {progressValue}%
                        </span>
                      </div>
                      <Progress
                        value={progressValue}
                        className="w-full [&_[data-slot=progress-indicator]]:bg-cobalt [&_[data-slot=progress-track]]:h-1.5 [&_[data-slot=progress-track]]:bg-adm-fill"
                      />
                    </div>
                  </div>

                  {/* Quick Visibility Controls + CRUD Actions */}
                  <div className="space-y-3 border-t border-adm-line pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-adm-fill px-3 py-2">
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-adm-fg-2">
                        <Switch
                          size="sm"
                          checked={isPublic}
                          disabled={
                            isToggling ||
                            (!isAdmin && !isPreviewMode) ||
                            (!isPublic && Boolean(project.is_archived))
                          }
                          onCheckedChange={() => void togglePublish(project)}
                          aria-label={`Toggle publish status for ${project.title}`}
                        />
                        <span>Published</span>
                      </label>

                      <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-adm-fg-2">
                        <Switch
                          size="sm"
                          checked={project.is_featured}
                          disabled={isToggling || (!isAdmin && !isPreviewMode)}
                          onCheckedChange={() => void toggleFeatured(project)}
                          aria-label={`Toggle featured status for ${project.title}`}
                        />
                        <span>Featured</span>
                      </label>

                      <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-adm-fg-2">
                        <Switch
                          size="sm"
                          checked={Boolean(project.is_archived)}
                          disabled={isToggling || (!isAdmin && !isPreviewMode)}
                          onCheckedChange={() => void toggleArchive(project)}
                          aria-label={`Toggle archive status for ${project.title}`}
                        />
                        <span>Archived</span>
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setDetailProject(project)}
                        className="gap-1.5 text-xs text-adm-fg-2 hover:text-adm-fg"
                      >
                        <Eye className="size-3.5" />
                        <span>Inspect</span>
                      </Button>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditModal(project)}
                          className="gap-1.5 rounded-full border-adm-line-strong text-xs text-adm-fg hover:bg-adm-fill"
                        >
                          <Pencil className="size-3.5" />
                          <span>Edit</span>
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={!isAdmin && !isPreviewMode}
                          onClick={() => setDeleteTarget(project)}
                          className="gap-1.5 rounded-full text-xs"
                        >
                          <Trash2 className="size-3.5" />
                          <span>Delete</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <ProjectDetailDialog
        project={detailProject}
        open={Boolean(detailProject)}
        onOpenChange={(open) => {
          if (!open) setDetailProject(null);
        }}
        teamById={teamById}
      />

      <ProjectFormDialog
        key={`${formState.mode}-${formState.project ? String(formState.project.id) : "new"}-${formState.open ? "open" : "closed"}`}
        open={formState.open}
        onOpenChange={(open) => setFormState((prev) => ({ ...prev, open }))}
        mode={formState.mode}
        initialProject={formState.project}
        teamMembers={teamMembers}
        onSubmit={handleFormSubmit}
        onUploadImage={addProjectImage}
        onReorderImage={reorderProjectImage}
        onDeleteImage={removeProjectImage}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="bg-adm-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete project?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove &ldquo;{deleteTarget?.title}&rdquo;
              from the shared database and remove it from the public website if
              published.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="gap-1.5"
            >
              {isDeleting && <Loader2 className="size-3.5 animate-spin" />}
              <span>Delete Project</span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
