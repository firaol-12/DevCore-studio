"use client";

import { useState } from "react";
import { Loader2, Lock } from "lucide-react";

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
import { Textarea } from "@/components/ui/textarea";
import type { WeeklyJournalPayload } from "@/lib/api/journals";
import type { WeeklyJournal } from "@/types/admin-models";

interface JournalFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initialEntry?: WeeklyJournal | null;
  onSubmit: (payload: WeeklyJournalPayload) => Promise<void>;
}

interface JournalFormErrors {
  title?: string;
  week_range?: string;
  activities_completed?: string;
  accomplishments?: string;
  next_week_plans?: string;
}

export function JournalFormDialog({
  open,
  onOpenChange,
  mode,
  initialEntry,
  onSubmit,
}: JournalFormDialogProps) {
  const [title, setTitle] = useState(() =>
    mode === "edit" && initialEntry ? initialEntry.title : ""
  );
  const [weekRange, setWeekRange] = useState(() =>
    mode === "edit" && initialEntry ? initialEntry.week_range : ""
  );
  const [activitiesCompleted, setActivitiesCompleted] = useState(() =>
    mode === "edit" && initialEntry ? initialEntry.activities_completed : ""
  );
  const [accomplishments, setAccomplishments] = useState(() =>
    mode === "edit" && initialEntry ? initialEntry.accomplishments : ""
  );
  const [challenges, setChallenges] = useState(() =>
    mode === "edit" && initialEntry ? initialEntry.challenges : ""
  );
  const [lessonsLearned, setLessonsLearned] = useState(() =>
    mode === "edit" && initialEntry ? initialEntry.lessons_learned : ""
  );
  const [nextWeekPlans, setNextWeekPlans] = useState(() =>
    mode === "edit" && initialEntry ? initialEntry.next_week_plans : ""
  );
  const [errors, setErrors] = useState<JournalFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): boolean => {
    const nextErrors: JournalFormErrors = {};
    if (!title.trim() || title.trim().length < 3) {
      nextErrors.title = "Title / week identifier is required (min 3 chars).";
    }
    if (!weekRange.trim()) {
      nextErrors.week_range = "Week date range is required.";
    }
    if (!activitiesCompleted.trim()) {
      nextErrors.activities_completed =
        "Please summarize the activities completed this week.";
    }
    if (!accomplishments.trim()) {
      nextErrors.accomplishments =
        "Please record your progress and accomplishments.";
    }
    if (!nextWeekPlans.trim()) {
      nextErrors.next_week_plans = "Please outline next week's plans.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validate() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        week_range: weekRange.trim(),
        activities_completed: activitiesCompleted.trim(),
        accomplishments: accomplishments.trim(),
        challenges: challenges.trim(),
        lessons_learned: lessonsLearned.trim(),
        next_week_plans: nextWeekPlans.trim(),
      });
      onOpenChange(false);
    } catch {
      // Toast handled by hook
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto bg-adm-card p-6 sm:max-w-2xl">
        <DialogHeader className="pr-6">
          <div className="flex items-center gap-1.5 text-xs font-medium text-adm-accent">
            <Lock className="size-3.5" />
            <span>Private to your account</span>
          </div>
          <DialogTitle className="text-base font-semibold text-adm-fg">
            {mode === "edit"
              ? "Edit Weekly Journal Entry"
              : "New Weekly Journal Entry"}
          </DialogTitle>
          <DialogDescription className="text-xs text-adm-muted">
            Document your weekly progress, challenges, lessons learned, and next
            steps. Only you can view or edit your entries.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="journal-title" className="text-xs font-medium">
                Title / Week Identifier <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="journal-title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errors.title)
                    setErrors((prev) => ({ ...prev, title: undefined }));
                }}
                placeholder="e.g., Week 11 — Profile & Journal Module"
                aria-invalid={Boolean(errors.title)}
              />
              {errors.title && (
                <p className="text-xs text-rose-600">{errors.title}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="journal-week-range"
                className="text-xs font-medium"
              >
                Week Date Range <span className="text-rose-600">*</span>
              </Label>
              <Input
                id="journal-week-range"
                value={weekRange}
                onChange={(e) => {
                  setWeekRange(e.target.value);
                  if (errors.week_range) {
                    setErrors((prev) => ({ ...prev, week_range: undefined }));
                  }
                }}
                placeholder="e.g., Dec 08 – Dec 14, 2026"
                aria-invalid={Boolean(errors.week_range)}
              />
              {errors.week_range && (
                <p className="text-xs text-rose-600">{errors.week_range}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="journal-activities" className="text-xs font-medium">
              Main Activities Completed{" "}
              <span className="text-rose-600">*</span>
            </Label>
            <Textarea
              id="journal-activities"
              rows={3}
              value={activitiesCompleted}
              onChange={(e) => {
                setActivitiesCompleted(e.target.value);
                if (errors.activities_completed) {
                  setErrors((prev) => ({
                    ...prev,
                    activities_completed: undefined,
                  }));
                }
              }}
              placeholder="What tasks, features, or meetings did you complete this week?"
              aria-invalid={Boolean(errors.activities_completed)}
            />
            {errors.activities_completed && (
              <p className="text-xs text-rose-600">
                {errors.activities_completed}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="journal-accomplishments"
              className="text-xs font-medium"
            >
              Progress & Accomplishments{" "}
              <span className="text-rose-600">*</span>
            </Label>
            <Textarea
              id="journal-accomplishments"
              rows={3}
              value={accomplishments}
              onChange={(e) => {
                setAccomplishments(e.target.value);
                if (errors.accomplishments) {
                  setErrors((prev) => ({
                    ...prev,
                    accomplishments: undefined,
                  }));
                }
              }}
              placeholder="Key deliverables shipped, milestones reached, or improvements..."
              aria-invalid={Boolean(errors.accomplishments)}
            />
            {errors.accomplishments && (
              <p className="text-xs text-rose-600">{errors.accomplishments}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="journal-challenges"
                className="text-xs font-medium"
              >
                Challenges Encountered
              </Label>
              <Textarea
                id="journal-challenges"
                rows={3}
                value={challenges}
                onChange={(e) => setChallenges(e.target.value)}
                placeholder="Blockers, bugs, or open questions..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="journal-lessons" className="text-xs font-medium">
                Lessons Learned
              </Label>
              <Textarea
                id="journal-lessons"
                rows={3}
                value={lessonsLearned}
                onChange={(e) => setLessonsLearned(e.target.value)}
                placeholder="Technical or process takeaways from this week..."
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="journal-next-plans" className="text-xs font-medium">
              Next Week&apos;s Plans <span className="text-rose-600">*</span>
            </Label>
            <Textarea
              id="journal-next-plans"
              rows={3}
              value={nextWeekPlans}
              onChange={(e) => {
                setNextWeekPlans(e.target.value);
                if (errors.next_week_plans) {
                  setErrors((prev) => ({
                    ...prev,
                    next_week_plans: undefined,
                  }));
                }
              }}
              placeholder="Priorities and concrete goals for next week..."
              aria-invalid={Boolean(errors.next_week_plans)}
            />
            {errors.next_week_plans && (
              <p className="text-xs text-rose-600">{errors.next_week_plans}</p>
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
              <span>{mode === "edit" ? "Save Changes" : "Save Entry"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
