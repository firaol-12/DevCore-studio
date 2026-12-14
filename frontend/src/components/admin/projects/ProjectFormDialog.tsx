"use client";

import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";

import { TagListInput } from "@/components/admin/profile/TagListInput";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import type { ProjectUpsertPayload } from "@/lib/api/projects";
import { cn } from "@/lib/utils";
import type {
  EntityId,
  Project,
  ProjectImage,
  ProjectType,
  TeamMember,
} from "@/types/admin-models";

interface ProjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initialProject?: Project | null;
  teamMembers: TeamMember[];
  onSubmit: (payload: ProjectUpsertPayload) => Promise<void>;
  onUploadImage?: (
    projectId: EntityId,
    file: File,
    order?: number
  ) => Promise<ProjectImage>;
  onReorderImage?: (
    projectId: EntityId,
    imageId: EntityId,
    order: number
  ) => Promise<ProjectImage>;
  onDeleteImage?: (projectId: EntityId, imageId: EntityId) => Promise<void>;
}

interface ProjectFormErrors {
  title?: string;
  demo_url?: string;
  repo_url?: string;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function normalizeStatus(
  status?: string
): "in_progress" | "completed" {
  if (status === "completed" || status === "Completed") return "completed";
  return "in_progress";
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  mode,
  initialProject,
  teamMembers,
  onSubmit,
  onUploadImage,
  onReorderImage,
  onDeleteImage,
}: ProjectFormDialogProps) {
  const imageInputRef = useRef<HTMLInputElement>(null);

  const editSource = mode === "edit" ? initialProject : null;
  const [title, setTitle] = useState(editSource?.title ?? "");
  const [type, setType] = useState<ProjectType>(editSource?.type ?? "project");
  const [status, setStatus] = useState<"in_progress" | "completed">(
    normalizeStatus(editSource?.status)
  );
  const [shortDescription, setShortDescription] = useState(
    editSource?.short_description ?? ""
  );
  const [description, setDescription] = useState(
    editSource?.description ?? editSource?.detailed_description ?? ""
  );
  const [demoUrl, setDemoUrl] = useState(
    editSource?.demo_url ?? editSource?.live_demo_url ?? ""
  );
  const [repoUrl, setRepoUrl] = useState(
    editSource?.repo_url ?? editSource?.github_url ?? ""
  );
  const [technologies, setTechnologies] = useState<string[]>(
    Array.isArray(editSource?.technologies) ? editSource.technologies : []
  );
  const [contributors, setContributors] = useState<EntityId[]>(
    Array.isArray(editSource?.contributors)
      ? editSource.contributors
      : Array.isArray(editSource?.team_members)
        ? editSource.team_members
        : []
  );
  const [images, setImages] = useState<ProjectImage[]>(
    Array.isArray(editSource?.images)
      ? [...editSource.images].sort((a, b) => a.order - b.order)
      : []
  );

  const [errors, setErrors] = useState<ProjectFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isImageBusy, setIsImageBusy] = useState(false);

  const validate = (): boolean => {
    const next: ProjectFormErrors = {};
    if (!title.trim()) {
      next.title = "Project title is required.";
    }
    if (demoUrl.trim() && !isValidHttpUrl(demoUrl.trim())) {
      next.demo_url = "Enter a valid http(s) URL.";
    }
    if (repoUrl.trim() && !isValidHttpUrl(repoUrl.trim())) {
      next.repo_url = "Enter a valid http(s) URL.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const toggleContributor = (id: EntityId) => {
    setContributors((prev) =>
      prev.some((c) => String(c) === String(id))
        ? prev.filter((c) => String(c) !== String(id))
        : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        type,
        short_description: shortDescription.trim(),
        description: description.trim(),
        status,
        demo_url: demoUrl.trim() || null,
        repo_url: repoUrl.trim() || null,
        technologies,
        contributors,
      });
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !initialProject || !onUploadImage) return;
    setIsImageBusy(true);
    try {
      const created = await onUploadImage(
        initialProject.id,
        file,
        images.length
      );
      setImages((prev) => [...prev, created]);
    } finally {
      setIsImageBusy(false);
    }
  };

  const handleMoveImage = async (index: number, direction: -1 | 1) => {
    if (!initialProject || !onReorderImage) return;
    const target = index + direction;
    if (target < 0 || target >= images.length) return;

    const next = [...images];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);

    setIsImageBusy(true);
    try {
      await Promise.all(
        next.map((img, idx) =>
          onReorderImage(initialProject.id, img.id, idx)
        )
      );
      setImages(next.map((img, idx) => ({ ...img, order: idx })));
    } finally {
      setIsImageBusy(false);
    }
  };

  const handleDeleteImage = async (imageId: EntityId) => {
    if (!initialProject || !onDeleteImage) return;
    setIsImageBusy(true);
    try {
      await onDeleteImage(initialProject.id, imageId);
      setImages((prev) =>
        prev.filter((img) => String(img.id) !== String(imageId))
      );
    } finally {
      setIsImageBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {mode === "edit" ? "Edit Project" : "Create New Project"}
          </DialogTitle>
          <DialogDescription className="text-xs text-adm-muted">
            Matches{" "}
            <code className="rounded bg-adm-fill px-1 py-0.5 font-mono text-[11px] text-adm-fg-2">
              /api/admin/projects/
            </code>{" "}
            schema. Publishing, featuring, and archiving are controlled from the
            project list.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="proj-title">
                Title <span className="text-red-500">*</span>
              </Label>
              <Input
                id="proj-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Portfolio Platform"
              />
              {errors.title ? (
                <p className="text-xs text-red-600">{errors.title}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select
                value={type}
                onValueChange={(v) => setType(v as ProjectType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="project">project</SelectItem>
                  <SelectItem value="product">product</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={status}
                onValueChange={(v) =>
                  setStatus(v as "in_progress" | "completed")
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="in_progress">in_progress</SelectItem>
                  <SelectItem value="completed">completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="proj-short-desc">Short Description</Label>
            <Input
              id="proj-short-desc"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Concise one-line summary for project cards"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="proj-desc">Description</Label>
            <Textarea
              id="proj-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Full technical case study, architecture, and outcomes..."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="proj-demo-url">Demo URL</Label>
              <Input
                id="proj-demo-url"
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                placeholder="https://demo.example.com"
              />
              {errors.demo_url ? (
                <p className="text-xs text-red-600">{errors.demo_url}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="proj-repo-url">Repo URL</Label>
              <Input
                id="proj-repo-url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/org/repo"
              />
              {errors.repo_url ? (
                <p className="text-xs text-red-600">{errors.repo_url}</p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Technologies</Label>
            <TagListInput
              id="proj-technologies"
              values={technologies}
              onChange={setTechnologies}
              placeholder="Add technology (e.g. TypeScript, Django)"
            />
          </div>

          <div className="space-y-2">
            <Label>Contributors</Label>
            {teamMembers.length === 0 ? (
              <p className="text-xs text-adm-muted">
                No team members loaded.
              </p>
            ) : (
              <div className="grid max-h-40 gap-2 overflow-y-auto rounded-lg border border-adm-line p-2.5 sm:grid-cols-2">
                {teamMembers.map((member) => {
                  const selected = contributors.some(
                    (id) => String(id) === String(member.id)
                  );
                  return (
                    <button
                      key={String(member.id)}
                      type="button"
                      onClick={() => toggleContributor(member.id)}
                      className={cn(
                        "flex items-center justify-between rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors",
                        selected
                          ? "border-cobalt/30 bg-cobalt/10 text-adm-accent"
                          : "border-adm-line bg-adm-card text-adm-fg-2 hover:bg-adm-fill"
                      )}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Avatar className="size-6">
                          <AvatarImage src={member.avatar_url ?? undefined} />
                          <AvatarFallback className="text-[10px]">
                            {getInitials(member.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="truncate font-medium">
                          {member.full_name}
                        </span>
                      </span>
                      {selected ? (
                        <Check className="size-3.5 shrink-0 text-adm-accent" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {mode === "edit" && initialProject ? (
            <>
              <Separator />
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Label>Gallery Images ({images.length})</Label>
                  <div>
                    <input
                      ref={imageInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => void handleUploadImage(e)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isImageBusy || !onUploadImage}
                      onClick={() => imageInputRef.current?.click()}
                      className="rounded-full border-adm-line-strong text-adm-fg hover:bg-adm-fill"
                    >
                      {isImageBusy ? (
                        <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                      ) : (
                        <Upload className="mr-1.5 size-3.5" />
                      )}
                      Upload Image
                    </Button>
                  </div>
                </div>

                {images.length === 0 ? (
                  <p className="flex items-center gap-1.5 text-xs text-adm-muted">
                    <ImageIcon className="size-3.5" />
                    No gallery images uploaded yet.
                  </p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {images.map((img, idx) => (
                      <div
                        key={String(img.id)}
                        className="flex items-center justify-between gap-2 rounded-lg border border-adm-line p-2"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.image}
                          alt={`Gallery ${idx + 1}`}
                          className="size-12 rounded object-cover"
                        />
                        <span className="font-mono text-[11px] text-adm-muted">
                          #{img.order}
                        </span>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={idx === 0 || isImageBusy}
                            onClick={() => void handleMoveImage(idx, -1)}
                          >
                            <ArrowUp className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={idx === images.length - 1 || isImageBusy}
                            onClick={() => void handleMoveImage(idx, 1)}
                          >
                            <ArrowDown className="size-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={isImageBusy}
                            onClick={() => void handleDeleteImage(img.id)}
                            className="text-red-600 hover:bg-red-500/10"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-full border-adm-line-strong text-adm-fg hover:bg-adm-fill"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="rounded-full bg-cobalt text-white hover:bg-cobalt-hover"
            >
              {isSubmitting ? (
                <Loader2 className="mr-1.5 size-4 animate-spin" />
              ) : null}
              {mode === "edit" ? "Save Changes" : "Create Project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
