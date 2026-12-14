"use client";

import { useState } from "react";
import {
  Calendar,
  FolderKanban,
  Loader2,
  Pencil,
  Trash2,
  User,
} from "lucide-react";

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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CalendarEvent, EntityId, Project } from "@/types/admin-models";
import { EVENT_TYPE_META, formatReadableDate } from "./calendar-utils";

interface CalendarEventDetailDialogProps {
  event: CalendarEvent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectsById: Map<string, Project>;
  onEdit: (event: CalendarEvent) => void;
  onDelete: (id: EntityId) => Promise<void>;
}

export function CalendarEventDetailDialog({
  event,
  open,
  onOpenChange,
  projectsById,
  onEdit,
  onDelete,
}: CalendarEventDetailDialogProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (!event) return null;

  const meta = EVENT_TYPE_META[event.event_type];
  const TypeIcon = meta.icon;
  const linkedProject =
    event.project_id !== null && event.project_id !== undefined
      ? projectsById.get(String(event.project_id))
      : undefined;

  const handleConfirmDelete = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await onDelete(event.id);
      setConfirmOpen(false);
      onOpenChange(false);
    } catch {
      // Toast handled in hook
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="bg-adm-card p-6 sm:max-w-md">
          <DialogHeader className="space-y-2 pr-6">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={meta.badgeClasses}>
                <TypeIcon className="mr-1 size-3" />
                {meta.label}
              </Badge>
            </div>
            <DialogTitle className="text-base font-semibold text-adm-fg">
              {event.title}
            </DialogTitle>
            <DialogDescription className="flex items-center gap-1.5 text-xs text-adm-muted">
              <Calendar className="size-3.5" />
              {formatReadableDate(event.event_date)}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-lg border border-adm-line bg-adm-fill p-3.5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-adm-muted">
                Details
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-adm-fg-2">
                {event.description || "No description provided for this event."}
              </p>
            </div>

            <div className="grid gap-2.5 text-xs text-adm-fg-2">
              {linkedProject && (
                <div className="flex items-center gap-2 rounded-lg border border-adm-line px-3 py-2">
                  <FolderKanban className="size-4 shrink-0 text-adm-accent" />
                  <span>
                    Project:{" "}
                    <strong className="font-medium text-adm-fg">
                      {linkedProject.title}
                    </strong>
                  </span>
                </div>
              )}

              {event.created_by && (
                <div className="flex items-center gap-2 rounded-lg border border-adm-line px-3 py-2">
                  <User className="size-4 shrink-0 text-adm-icon" />
                  <span>
                    Created by:{" "}
                    <strong className="font-medium text-adm-fg">
                      {String(event.created_by)}
                    </strong>
                  </span>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setConfirmOpen(true)}
              className="gap-1.5"
            >
              <Trash2 className="size-3.5" />
              <span>Delete</span>
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
              >
                Close
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onEdit(event);
                }}
                className="gap-1.5 rounded-full bg-cobalt text-white hover:bg-cobalt-hover"
              >
                <Pencil className="size-3.5" />
                <span>Edit</span>
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete calendar event?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove &ldquo;{event.title}&rdquo; scheduled
              for {formatReadableDate(event.event_date)}.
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
              <span>Delete Event</span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
