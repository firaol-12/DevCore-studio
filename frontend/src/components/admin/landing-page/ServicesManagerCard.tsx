"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  EyeOff,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Send,
  Trash2,
} from "lucide-react";

import { TagListInput } from "@/components/admin/profile/TagListInput";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";
import type {
  ContentPreviewMetaEntry,
  EntityId,
  ServiceContent,
  ServiceEnvelope,
} from "@/types/admin-models";

interface ServicesManagerCardProps {
  services: ServiceEnvelope[];
  serviceMeta?: Record<string, ContentPreviewMetaEntry>;
  isAdmin: boolean;
  savingKey: string | null;
  onAdd: (payload: Partial<ServiceContent>) => Promise<unknown>;
  onSave: (
    id: EntityId,
    payload: Partial<ServiceContent>,
    expectedRevision?: number
  ) => Promise<unknown>;
  onDelete: (id: EntityId) => Promise<unknown>;
  onPublish: (id: EntityId, revision?: number) => Promise<unknown>;
  onUnpublish: (id: EntityId) => Promise<unknown>;
  onPublishAll: () => Promise<unknown>;
  onReorder: (ids: EntityId[]) => Promise<unknown>;
}

export function ServicesManagerCard({
  services,
  serviceMeta,
  isAdmin,
  savingKey,
  onAdd,
  onSave,
  onDelete,
  onPublish,
  onUnpublish,
  onPublishAll,
  onReorder,
}: ServicesManagerCardProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceEnvelope | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [technologies, setTechnologies] = useState<string[]>([]);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setDescription("");
    setTechnologies([]);
    setDialogOpen(true);
  };

  const openEdit = (service: ServiceEnvelope) => {
    setEditing(service);
    setTitle(service.draft.title ?? "");
    setDescription(service.draft.description ?? "");
    setTechnologies(
      Array.isArray(service.draft.technologies)
        ? service.draft.technologies
        : []
    );
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Partial<ServiceContent> = {
      title: title.trim(),
      description: description.trim(),
      technologies: technologies.slice(0, 20),
    };

    if (editing) {
      await onSave(editing.id, payload, editing.revision);
    } else {
      await onAdd({ ...payload, order: services.length });
    }
    setDialogOpen(false);
  };

  const moveService = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= services.length) return;
    const next = [...services];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    await onReorder(next.map((s) => s.id));
  };

  const isFormBusy =
    savingKey === "service:create" ||
    (editing !== null && savingKey === `service:${editing.id}`);

  return (
    <Card className="rounded-2xl border border-adm-line bg-adm-card ring-0">
      <CardHeader className="border-b border-adm-line pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-semibold text-adm-fg">
              Services ({services.length}/50)
            </CardTitle>
            <CardDescription className="text-xs text-adm-muted">
              Manage service offerings, order, and live publication.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!isAdmin || services.length === 0 || savingKey === "services:publish-all"}
              onClick={() => void onPublishAll()}
              title={
                !isAdmin
                  ? "Admin role required to publish services"
                  : "Publish all changed services"
              }
              className="rounded-full border-adm-line-strong text-adm-fg hover:bg-adm-fill"
            >
              {savingKey === "services:publish-all" ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : !isAdmin ? (
                <Lock className="mr-1.5 size-3.5" />
              ) : (
                <Send className="mr-1.5 size-3.5" />
              )}
              Publish All Changed
            </Button>

            <Button
              type="button"
              size="sm"
              disabled={services.length >= 50}
              onClick={openCreate}
              className="rounded-full bg-cobalt text-white hover:bg-cobalt-hover"
            >
              <Plus className="mr-1.5 size-3.5" />
              Add Service
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {services.length === 0 ? (
          <div className="rounded-lg border border-dashed border-adm-line py-10 text-center text-xs text-adm-muted">
            No services yet. Click &ldquo;Add Service&rdquo; to create your first
            service draft.
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {services.map((service, index) => {
                const meta = serviceMeta?.[String(service.id)];
                const publishable =
                  meta?.publishable ??
                  Boolean(
                    service.draft.title?.trim() &&
                      service.draft.description?.trim()
                  );
                const isBusy = savingKey === `service:${service.id}`;

                return (
                  <motion.div
                    key={String(service.id)}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="flex flex-col gap-3 rounded-lg border border-adm-line bg-adm-fill p-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-adm-fg">
                        {service.draft.title || "Untitled service"}
                      </span>
                      <Badge variant="outline" className="text-[11px]">
                        {service.state}
                      </Badge>
                      <span className="font-mono text-[11px] text-adm-muted">
                        rev {service.revision}
                      </span>
                    </div>

                    <p className="text-xs text-adm-fg-2">
                      {service.draft.description || "No description"}
                    </p>

                    {service.draft.technologies?.length ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {service.draft.technologies.map((tech) => (
                          <Badge
                            key={tech}
                            variant="secondary"
                            className="text-[11px] font-normal"
                          >
                            {tech}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={index === 0 || savingKey === "services:reorder"}
                      onClick={() => void moveService(index, -1)}
                      aria-label="Move up"
                    >
                      <ArrowUp className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={
                        index === services.length - 1 ||
                        savingKey === "services:reorder"
                      }
                      onClick={() => void moveService(index, 1)}
                      aria-label="Move down"
                    >
                      <ArrowDown className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(service)}
                      className="rounded-full border-adm-line-strong text-adm-fg hover:bg-adm-fill"
                    >
                      <Pencil className="mr-1 size-3.5" />
                      Edit
                    </Button>

                    {service.published ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!isAdmin || isBusy}
                        onClick={() => void onUnpublish(service.id)}
                        className="rounded-full border-adm-line-strong text-adm-fg hover:bg-adm-fill"
                      >
                        <EyeOff className="mr-1 size-3.5" />
                        Unpublish
                      </Button>
                    ) : null}

                    {service.state !== "published" ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={!isAdmin || !publishable || isBusy}
                        onClick={() =>
                          void onPublish(service.id, service.revision)
                        }
                        className="rounded-full bg-cobalt text-white hover:bg-cobalt-hover"
                      >
                        <Send className="mr-1 size-3.5" />
                        Publish
                      </Button>
                    ) : null}

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={!isAdmin || isBusy}
                      onClick={() => void onDelete(service.id)}
                      aria-label="Delete service"
                      className="text-red-600 hover:bg-red-500/10 hover:text-red-600"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </motion.div>
              );
            })}
            </AnimatePresence>
          </div>
        )}
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Service Draft" : "New Service Draft"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Title and description are required before publishing.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="svc-title">
                Title <span className="text-red-500">*</span>
              </Label>
              <Input
                id="svc-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Web Platform Engineering"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="svc-desc">
                Description <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="svc-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="End-to-end architecture, API design, and deployment."
              />
            </div>

            <div className="space-y-1.5">
              <Label>Technologies ({technologies.length}/20)</Label>
              <TagListInput
                id="svc-technologies"
                values={technologies}
                onChange={(next) => setTechnologies(next.slice(0, 20))}
                placeholder="Add technology (e.g. Next.js, Django)"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                className="rounded-full border-adm-line-strong text-adm-fg hover:bg-adm-fill"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isFormBusy}
                className="rounded-full bg-cobalt text-white hover:bg-cobalt-hover"
              >
                {isFormBusy ? (
                  <Loader2 className="mr-1.5 size-4 animate-spin" />
                ) : null}
                Save Draft
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
