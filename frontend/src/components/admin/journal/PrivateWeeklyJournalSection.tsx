"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Loader2,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import type { ApiErrorInfo } from "@/lib/admin-api-client";
import type { WeeklyJournalPayload } from "@/lib/api/journals";
import { cn } from "@/lib/utils";
import type { EntityId, WeeklyJournal } from "@/types/admin-models";
import { JournalFormDialog } from "./JournalFormDialog";

interface PrivateWeeklyJournalSectionProps {
  journals: WeeklyJournal[];
  isLoading: boolean;
  error: ApiErrorInfo | null;
  onRetry: () => void;
  onAddJournal: (payload: WeeklyJournalPayload) => Promise<WeeklyJournal>;
  onEditJournal: (
    id: EntityId,
    payload: WeeklyJournalPayload
  ) => Promise<WeeklyJournal>;
  onDeleteJournal: (id: EntityId) => Promise<void>;
}

const ALL_MONTHS = "__all_months__";

function formatTimestamp(iso: string | undefined): string {
  if (!iso) return "Unknown";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getMonthKey(iso: string | undefined): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);
  if (Number.isNaN(date.getTime())) return monthKey;
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export function PrivateWeeklyJournalSection({
  journals,
  isLoading,
  error,
  onRetry,
  onAddJournal,
  onEditJournal,
  onDeleteJournal,
}: PrivateWeeklyJournalSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [monthFilter, setMonthFilter] = useState<string>(ALL_MONTHS);
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [selectedId, setSelectedId] = useState<EntityId | null>(null);

  const [formState, setFormState] = useState<{
    open: boolean;
    mode: "create" | "edit";
    entry: WeeklyJournal | null;
  }>({
    open: false,
    mode: "create",
    entry: null,
  });

  const [deleteTarget, setDeleteTarget] = useState<WeeklyJournal | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const availableMonths = useMemo(() => {
    const keys = new Set<string>();
    for (const entry of journals) {
      const key = getMonthKey(entry.created_at);
      if (key) keys.add(key);
    }
    return Array.from(keys).sort((a, b) => b.localeCompare(a));
  }, [journals]);

  const filteredJournals = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = journals.filter((entry) => {
      if (monthFilter !== ALL_MONTHS) {
        if (getMonthKey(entry.created_at) !== monthFilter) return false;
      }

      if (!query) return true;

      const haystack = [
        entry.title,
        entry.week_range,
        entry.activities_completed,
        entry.accomplishments,
        entry.challenges,
        entry.lessons_learned,
        entry.next_week_plans,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });

    return filtered.sort((a, b) => {
      const timeA = new Date(a.created_at).getTime() || 0;
      const timeB = new Date(b.created_at).getTime() || 0;
      return sortOrder === "newest" ? timeB - timeA : timeA - timeB;
    });
  }, [journals, searchQuery, monthFilter, sortOrder]);

  const activeEntry = useMemo(() => {
    if (filteredJournals.length === 0) return null;
    if (selectedId !== null) {
      const found = filteredJournals.find(
        (item) => String(item.id) === String(selectedId)
      );
      if (found) return found;
    }
    return filteredJournals[0];
  }, [filteredJournals, selectedId]);

  const hasFilters = searchQuery.trim().length > 0 || monthFilter !== ALL_MONTHS;

  const openCreate = () => {
    setFormState({ open: true, mode: "create", entry: null });
  };

  const openEdit = (entry: WeeklyJournal) => {
    setFormState({ open: true, mode: "edit", entry });
  };

  const handleFormSubmit = async (payload: WeeklyJournalPayload) => {
    if (formState.mode === "edit" && formState.entry) {
      const updated = await onEditJournal(formState.entry.id, payload);
      setSelectedId(updated.id);
    } else {
      const created = await onAddJournal(payload);
      setSelectedId(created.id);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDeleteJournal(deleteTarget.id);
      if (selectedId && String(selectedId) === String(deleteTarget.id)) {
        setSelectedId(null);
      }
      setDeleteTarget(null);
    } catch {
      // Toast handled in hook
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Strict Privacy Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-adm-line bg-adm-fill px-4 py-3 text-adm-fg-2 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 sm:items-center">
          <Lock className="mt-0.5 size-4 shrink-0 text-adm-accent sm:mt-0" />
          <div className="text-xs">
            <span className="font-semibold text-adm-fg">Private Weekly Journal:</span>{" "}
            Entries belong strictly to your authenticated account and are never
            visible to other team members or on the public website.
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={openCreate}
          className="shrink-0 gap-1.5 rounded-full bg-cobalt text-xs text-white hover:bg-cobalt-hover"
        >
          <Plus className="size-3.5" />
          <span>New Journal Entry</span>
        </Button>
      </div>

      {/* Search & Filter Toolbar */}
      <Card className="rounded-2xl border border-adm-line bg-adm-card ring-0">
        <CardContent className="pt-1">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-adm-icon" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search entries by title, week, activities, accomplishments, or plans..."
                aria-label="Search weekly journal entries"
                className="pr-8 pl-9"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear journal search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-adm-icon hover:bg-adm-fill hover:text-adm-fg"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="w-44">
                <Select
                  value={monthFilter}
                  onValueChange={(value) => {
                    if (typeof value === "string") setMonthFilter(value);
                  }}
                >
                  <SelectTrigger aria-label="Filter by month" className="w-full">
                    <SelectValue>
                      {monthFilter === ALL_MONTHS
                        ? "All Months"
                        : formatMonthLabel(monthFilter)}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_MONTHS}>All Months</SelectItem>
                    {availableMonths.map((key) => (
                      <SelectItem key={key} value={key}>
                        {formatMonthLabel(key)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="w-36">
                <Select
                  value={sortOrder}
                  onValueChange={(value) => {
                    if (value === "newest" || value === "oldest") {
                      setSortOrder(value);
                    }
                  }}
                >
                  <SelectTrigger aria-label="Sort entries" className="w-full">
                    <SelectValue>
                      {sortOrder === "newest" ? "Newest First" : "Oldest First"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest First</SelectItem>
                    <SelectItem value="oldest">Oldest First</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setMonthFilter(ALL_MONTHS);
                  }}
                  className="text-xs text-adm-fg-2"
                >
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Workspace: Entry List + Structured Reader */}
      {isLoading ? (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
          <Skeleton className="h-96 w-full rounded-xl lg:col-span-7" />
        </div>
      ) : error && journals.length === 0 ? (
        <Card className="rounded-2xl border border-dashed border-adm-line bg-adm-card ring-0">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="size-8 text-adm-icon" />
            <p className="mt-2.5 text-sm font-medium text-adm-fg">
              Unable to load private journals from `/api/admin/journals/`
            </p>
            <p className="mt-1 max-w-md text-xs text-adm-muted">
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
          </CardContent>
        </Card>
      ) : filteredJournals.length === 0 ? (
        <Card className="rounded-2xl border border-dashed border-adm-line bg-adm-card ring-0">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <BookOpen className="size-8 text-adm-icon" />
            <p className="mt-2.5 text-sm font-medium text-adm-fg">
              {hasFilters
                ? "No journal entries match your search or filter"
                : "Your weekly journal is empty"}
            </p>
            <p className="mt-1 text-xs text-adm-muted">
              {hasFilters
                ? "Try clearing your search terms or month filter."
                : "Capture your weekly activities, wins, challenges, and plans privately."}
            </p>
            {hasFilters ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setMonthFilter(ALL_MONTHS);
                }}
                className="mt-4"
              >
                Reset Filters
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={openCreate}
                className="mt-4 gap-1.5 rounded-full bg-cobalt text-white hover:bg-cobalt-hover"
              >
                <Plus className="size-3.5" />
                Write First Entry
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Previous Entries Sidebar List */}
          <div className="space-y-2.5 lg:col-span-5">
            {filteredJournals.map((entry) => {
              const isSelected = activeEntry?.id === entry.id;
              return (
                <button
                  key={String(entry.id)}
                  type="button"
                  onClick={() => setSelectedId(entry.id)}
                  className={cn(
                    "w-full rounded-xl border p-4 text-left transition-colors",
                    isSelected
                      ? "border-cobalt/40 bg-cobalt/10 ring-1 ring-cobalt/30"
                      : "border-adm-line bg-adm-card hover:border-adm-line-strong"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-1 text-sm font-semibold text-adm-fg">
                      {entry.title}
                    </p>
                    <Badge
                      variant="outline"
                      className="shrink-0 border-adm-line bg-adm-fill text-[10px] text-adm-muted"
                    >
                      {entry.week_range}
                    </Badge>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-adm-fg-2">
                    {entry.activities_completed}
                  </p>
                  <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-adm-muted">
                    <Calendar className="size-3" />
                    <span>Created {formatTimestamp(entry.created_at)}</span>
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active Entry Reader */}
          {activeEntry && (
            <Card className="rounded-2xl border border-adm-line bg-adm-card ring-0 lg:col-span-7">
              <CardHeader className="border-b border-adm-line pb-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="outline"
                        className="border-cobalt/30 bg-cobalt/10 text-xs text-adm-accent"
                      >
                        {activeEntry.week_range}
                      </Badge>
                      <span className="text-xs text-adm-muted">
                        Created {formatTimestamp(activeEntry.created_at)}
                      </span>
                    </div>
                    <CardTitle className="text-base font-semibold text-adm-fg">
                      {activeEntry.title}
                    </CardTitle>
                    <CardDescription className="text-xs text-adm-muted">
                      Last updated {formatTimestamp(activeEntry.updated_at)}
                    </CardDescription>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(activeEntry)}
                      className="gap-1.5 text-xs"
                    >
                      <Pencil className="size-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => setDeleteTarget(activeEntry)}
                      className="gap-1.5 text-xs"
                    >
                      <Trash2 className="size-3.5" />
                      <span>Delete</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-5">
                <JournalFieldBlock
                  label="Activities Completed"
                  content={activeEntry.activities_completed}
                />
                <Separator className="bg-adm-line" />
                <JournalFieldBlock
                  label="Progress & Accomplishments"
                  content={activeEntry.accomplishments}
                />
                <Separator className="bg-adm-line" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <JournalFieldBlock
                    label="Challenges Encountered"
                    content={activeEntry.challenges}
                    emptyText="No challenges recorded."
                  />
                  <JournalFieldBlock
                    label="Lessons Learned"
                    content={activeEntry.lessons_learned}
                    emptyText="No lessons recorded."
                  />
                </div>
                <Separator className="bg-adm-line" />
                <JournalFieldBlock
                  label="Next Week's Plans"
                  content={activeEntry.next_week_plans}
                />
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <JournalFormDialog
        key={`${formState.mode}-${formState.entry ? String(formState.entry.id) : "new"}-${formState.open ? "open" : "closed"}`}
        open={formState.open}
        onOpenChange={(open) => setFormState((prev) => ({ ...prev, open }))}
        mode={formState.mode}
        initialEntry={formState.entry}
        onSubmit={handleFormSubmit}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="bg-adm-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete journal entry?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &ldquo;{deleteTarget?.title}&rdquo; (
              {deleteTarget?.week_range}). This action cannot be undone.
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
              <span>Delete Entry</span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function JournalFieldBlock({
  label,
  content,
  emptyText = "Not specified.",
}: {
  label: string;
  content: string;
  emptyText?: string;
}) {
  return (
    <div className="space-y-1">
      <h4 className="font-mono text-xs uppercase tracking-wider text-adm-muted">
        {label}
      </h4>
      <p className="text-sm leading-relaxed whitespace-pre-line text-adm-fg-2">
        {content?.trim() ? content : emptyText}
      </p>
    </div>
  );
}
