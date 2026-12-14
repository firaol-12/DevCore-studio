"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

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
import { Textarea } from "@/components/ui/textarea";
import type {
  CalendarEvent,
  CalendarEventPayload,
  CalendarEventType,
  Project,
} from "@/types/admin-models";
import { EVENT_TYPE_META, toIsoDate } from "./calendar-utils";

interface CalendarEventFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initialEvent?: CalendarEvent | null;
  defaultDate?: string;
  projects: Project[];
  onSubmit: (payload: CalendarEventPayload) => Promise<void>;
}

interface FormErrors {
  title?: string;
  event_date?: string;
  description?: string;
}

const NONE_PROJECT_VALUE = "__none__";

export function CalendarEventFormDialog({
  open,
  onOpenChange,
  mode,
  initialEvent,
  defaultDate,
  projects,
  onSubmit,
}: CalendarEventFormDialogProps) {
  const [title, setTitle] = useState(() =>
    mode === "edit" && initialEvent ? initialEvent.title : ""
  );
  const [eventType, setEventType] = useState<CalendarEventType>(() =>
    mode === "edit" && initialEvent ? initialEvent.event_type : "event"
  );
  const [eventDate, setEventDate] = useState(() =>
    mode === "edit" && initialEvent
      ? initialEvent.event_date
      : defaultDate || toIsoDate(new Date())
  );
  const [projectId, setProjectId] = useState<string>(() =>
    mode === "edit" &&
    initialEvent &&
    initialEvent.project_id !== null &&
    initialEvent.project_id !== undefined
      ? String(initialEvent.project_id)
      : NONE_PROJECT_VALUE
  );
  const [description, setDescription] = useState(() =>
    mode === "edit" && initialEvent ? initialEvent.description || "" : ""
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      nextErrors.title = "Event title is required.";
    } else if (trimmedTitle.length < 3) {
      nextErrors.title = "Title must be at least 3 characters.";
    }

    if (!eventDate) {
      nextErrors.event_date = "Event date is required.";
    }

    if (description.trim().length > 1000) {
      nextErrors.description = "Description cannot exceed 1000 characters.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const matchedProject =
        projectId !== NONE_PROJECT_VALUE
          ? projects.find((p) => String(p.id) === projectId)
          : undefined;

      const payload: CalendarEventPayload = {
        title: title.trim(),
        event_type: eventType,
        event_date: eventDate,
        description: description.trim(),
        project_id: matchedProject ? matchedProject.id : null,
      };

      await onSubmit(payload);
      onOpenChange(false);
    } catch {
      // Toast error is handled by the caller hook
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-adm-card p-6 sm:max-w-md">
        <DialogHeader className="pr-6">
          <DialogTitle className="text-base font-semibold text-adm-fg">
            {mode === "edit" ? "Edit Calendar Event" : "Create Calendar Event"}
          </DialogTitle>
          <DialogDescription className="text-xs text-adm-muted">
            {mode === "edit"
              ? "Update event details, date, or linked project."
              : "Schedule a project deadline, team event, or milestone."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="calendar-event-title" className="text-xs font-medium">
              Event Title <span className="text-rose-600">*</span>
            </Label>
            <Input
              id="calendar-event-title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="e.g., Sprint Review or Release Deadline"
              aria-invalid={Boolean(errors.title)}
            />
            {errors.title && (
              <p className="text-xs text-rose-600">{errors.title}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="calendar-event-type"
                className="text-xs font-medium"
              >
                Event Type <span className="text-rose-600">*</span>
              </Label>
              <Select
                value={eventType}
                onValueChange={(value) => {
                  if (
                    value === "deadline" ||
                    value === "event" ||
                    value === "milestone"
                  ) {
                    setEventType(value);
                  }
                }}
              >
                <SelectTrigger id="calendar-event-type" className="w-full">
                  <SelectValue>
                    {EVENT_TYPE_META[eventType].label}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="event">Team Event</SelectItem>
                  <SelectItem value="deadline">Project Deadline</SelectItem>
                  <SelectItem value="milestone">Project Milestone</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="calendar-event-date"
                className="text-xs font-medium"
              >
                Date <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="calendar-event-date"
                type="date"
                value={eventDate}
                onChange={(e) => {
                  setEventDate(e.target.value);
                  if (errors.event_date) {
                    setErrors((prev) => ({ ...prev, event_date: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.event_date)}
              />
              {errors.event_date && (
                <p className="text-xs text-rose-600">{errors.event_date}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="calendar-event-project"
              className="text-xs font-medium"
            >
              Related Project (Optional)
            </Label>
            <Select
              value={projectId}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  setProjectId(value);
                }
              }}
            >
              <SelectTrigger id="calendar-event-project" className="w-full">
                <SelectValue>
                  {projectId === NONE_PROJECT_VALUE
                    ? "No linked project"
                    : projects.find((p) => String(p.id) === projectId)?.title ??
                      "Select a project"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE_PROJECT_VALUE}>
                  No linked project
                </SelectItem>
                {projects.map((project) => (
                  <SelectItem key={String(project.id)} value={String(project.id)}>
                    {project.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="calendar-event-description"
              className="text-xs font-medium"
            >
              Description
            </Label>
            <Textarea
              id="calendar-event-description"
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description) {
                  setErrors((prev) => ({ ...prev, description: undefined }));
                }
              }}
              placeholder="Add context, agenda, or deliverable notes..."
              aria-invalid={Boolean(errors.description)}
            />
            {errors.description && (
              <p className="text-xs text-rose-600">{errors.description}</p>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="gap-1.5 rounded-full bg-cobalt text-white hover:bg-cobalt-hover"
            >
              {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
              <span>{mode === "edit" ? "Save Changes" : "Create Event"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
