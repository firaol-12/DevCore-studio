"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { ApiErrorInfo } from "@/lib/admin-api-client";
import { cn } from "@/lib/utils";
import type {
  CalendarEvent,
  CalendarEventPayload,
  CalendarEventType,
  EntityId,
  Project,
} from "@/types/admin-models";
import {
  EVENT_TYPE_META,
  formatReadableDate,
  getMonthGrid,
  toIsoDate,
  WEEKDAY_LABELS,
} from "./calendar-utils";
import { CalendarEventDetailDialog } from "./CalendarEventDetailDialog";
import { CalendarEventFormDialog } from "./CalendarEventFormDialog";

interface TeamCalendarProps {
  events: CalendarEvent[];
  projects: Project[];
  isLoading: boolean;
  error: ApiErrorInfo | null;
  onRetry: () => void;
  onAddEvent: (payload: CalendarEventPayload) => Promise<CalendarEvent>;
  onEditEvent: (
    id: EntityId,
    payload: CalendarEventPayload
  ) => Promise<CalendarEvent>;
  onDeleteEvent: (id: EntityId) => Promise<void>;
}

type EventTypeFilter = "all" | CalendarEventType;

export function TeamCalendar({
  events,
  projects,
  isLoading,
  error,
  onRetry,
  onAddEvent,
  onEditEvent,
  onDeleteEvent,
}: TeamCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(() => toIsoDate(today), [today]);
  const [viewDate, setViewDate] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDayIso, setSelectedDayIso] = useState(() => toIsoDate(today));
  const [typeFilter, setTypeFilter] = useState<EventTypeFilter>("all");

  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [formState, setFormState] = useState<{
    open: boolean;
    mode: "create" | "edit";
    event: CalendarEvent | null;
    defaultDate: string;
  }>({
    open: false,
    mode: "create",
    event: null,
    defaultDate: todayIso,
  });

  const year = viewDate.getFullYear();
  const monthIndex = viewDate.getMonth();
  const monthLabel = viewDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const monthCells = useMemo(
    () => getMonthGrid(year, monthIndex, todayIso),
    [year, monthIndex, todayIso]
  );

  const projectsById = useMemo(() => {
    const map = new Map<string, Project>();
    for (const p of projects) {
      map.set(String(p.id), p);
    }
    return map;
  }, [projects]);

  const filteredEvents = useMemo(() => {
    if (typeFilter === "all") return events;
    return events.filter((e) => e.event_type === typeFilter);
  }, [events, typeFilter]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of filteredEvents) {
      const key = ev.event_date;
      const existing = map.get(key);
      if (existing) {
        existing.push(ev);
      } else {
        map.set(key, [ev]);
      }
    }
    return map;
  }, [filteredEvents]);

  const selectedDayEvents = useMemo(
    () => eventsByDate.get(selectedDayIso) ?? [],
    [eventsByDate, selectedDayIso]
  );

  const handlePrevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleJumpToday = () => {
    const now = new Date();
    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDayIso(toIsoDate(now));
  };

  const openCreateModal = (dateIso?: string) => {
    setFormState({
      open: true,
      mode: "create",
      event: null,
      defaultDate: dateIso || selectedDayIso || toIsoDate(new Date()),
    });
  };

  const openEditModal = (event: CalendarEvent) => {
    setFormState({
      open: true,
      mode: "edit",
      event,
      defaultDate: event.event_date,
    });
  };

  const handleFormSubmit = async (payload: CalendarEventPayload) => {
    if (formState.mode === "edit" && formState.event) {
      await onEditEvent(formState.event.id, payload);
    } else {
      await onAddEvent(payload);
    }
    setSelectedDayIso(payload.event_date);
  };

  return (
    <>
      <Card className="rounded-2xl border border-adm-line bg-adm-card ring-0">
        <CardHeader className="space-y-4 border-b border-adm-line pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-adm-fg">
                <CalendarIcon className="size-4 text-adm-icon" />
                <span>Team Calendar</span>
              </CardTitle>
              <CardDescription className="text-xs text-adm-fg-2">
                Project deadlines, team events, and delivery milestones
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center rounded-lg border border-adm-line bg-adm-card p-0.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={handlePrevMonth}
                  aria-label="Previous month"
                  className="text-adm-fg-2 hover:bg-adm-fill focus-visible:ring-adm-accent/50"
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <span className="min-w-[128px] px-2 text-center text-xs font-semibold text-adm-fg">
                  {monthLabel}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={handleNextMonth}
                  aria-label="Next month"
                  className="text-adm-fg-2 hover:bg-adm-fill focus-visible:ring-adm-accent/50"
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleJumpToday}
                className="text-xs text-adm-fg-2 hover:bg-adm-fill focus-visible:ring-adm-accent/50"
              >
                Today
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={() => openCreateModal()}
                className="gap-1.5 rounded-full bg-cobalt text-xs text-white hover:bg-cobalt-hover focus-visible:ring-adm-accent/50"
              >
                <Plus className="size-3.5" />
                <span>Add Event</span>
              </Button>
            </div>
          </div>

          {/* Filter & Legend Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter calendar events by type"
              className="inline-flex flex-wrap rounded-lg border border-adm-line bg-adm-fill p-0.5"
            >
              {(
                [
                  { id: "all", label: "All" },
                  { id: "deadline", label: "Deadlines" },
                  { id: "event", label: "Team Events" },
                  { id: "milestone", label: "Milestones" },
                ] as { id: EventTypeFilter; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTypeFilter(item.id)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    typeFilter === item.id
                      ? "border border-adm-line bg-adm-card text-adm-fg"
                      : "text-adm-fg-2 hover:text-adm-fg"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-adm-fg-2">
              {(["deadline", "event", "milestone"] as CalendarEventType[]).map(
                (type) => (
                  <span key={type} className="inline-flex items-center gap-1.5">
                    <span
                      className={cn(
                        "size-2 rounded-full",
                        EVENT_TYPE_META[type].dotClass
                      )}
                    />
                    {EVENT_TYPE_META[type].shortLabel}
                  </span>
                )
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          {isLoading ? (
            <div className="space-y-3">
              <div className="grid grid-cols-7 gap-2">
                {WEEKDAY_LABELS.map((day) => (
                  <Skeleton key={day} className="h-5 w-full" />
                ))}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 35 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-20 w-full rounded-lg" />
                ))}
              </div>
            </div>
          ) : error && events.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-adm-line bg-adm-fill px-4 py-10 text-center">
              <AlertCircle className="size-8 text-adm-muted" />
              <p className="mt-2.5 text-sm font-medium text-adm-fg">
                Unable to load calendar events from `/api/admin/calendar/`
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
            </div>
          ) : (
            <div className="space-y-4">
              {/* Weekday Header */}
              <div className="grid grid-cols-7 border-b border-adm-line pb-2 text-center">
                {WEEKDAY_LABELS.map((weekday) => (
                  <span
                    key={weekday}
                    className="font-mono text-[11px] uppercase tracking-wider text-adm-muted"
                  >
                    {weekday}
                  </span>
                ))}
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                {monthCells.map((cell) => {
                  const dayEvents = eventsByDate.get(cell.iso) ?? [];
                  const isSelected = cell.iso === selectedDayIso;

                  return (
                    <div
                      key={cell.iso}
                      onClick={() => setSelectedDayIso(cell.iso)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedDayIso(cell.iso);
                        }
                      }}
                      aria-label={`${cell.iso}, ${dayEvents.length} events`}
                      className={cn(
                        "group relative flex min-h-[56px] cursor-pointer flex-col rounded-lg border p-1.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-adm-accent/50 sm:min-h-[68px] sm:p-2",
                        cell.isCurrentMonth
                          ? "border-adm-line bg-adm-card hover:border-adm-line-strong"
                          : "border-adm-line bg-adm-fill text-adm-muted hover:border-adm-line-strong",
                        cell.isToday &&
                          "border-cobalt/40 bg-cobalt/10 ring-1 ring-cobalt/30",
                        isSelected &&
                          !cell.isToday &&
                          "border-cobalt/40 bg-cobalt/10"
                      )}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={cn(
                            "inline-flex size-6 items-center justify-center rounded-full text-xs font-medium tabular-nums",
                            cell.isToday
                              ? "bg-cobalt font-semibold text-white"
                              : cell.isCurrentMonth
                                ? "text-adm-fg-2"
                                : "text-adm-muted"
                          )}
                        >
                          {cell.dayNumber}
                        </span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openCreateModal(cell.iso);
                          }}
                          aria-label={`Add event on ${cell.iso}`}
                          className="hidden size-5 items-center justify-center rounded text-adm-muted opacity-0 transition-opacity group-hover:opacity-100 hover:bg-adm-fill hover:text-adm-fg sm:inline-flex"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>

                      {/* Desktop Event Pills */}
                      <div className="mt-1 hidden space-y-1 sm:block">
                        {dayEvents.slice(0, 2).map((ev) => {
                          const meta = EVENT_TYPE_META[ev.event_type];
                          return (
                            <button
                              key={String(ev.id)}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDayIso(cell.iso);
                                setSelectedEvent(ev);
                              }}
                              className={cn(
                                "block w-full truncate rounded border px-1.5 py-0.5 text-left text-[11px] font-medium transition-colors",
                                meta.pillClasses
                              )}
                              title={ev.title}
                            >
                              {ev.title}
                            </button>
                          );
                        })}
                        {dayEvents.length > 2 && (
                          <p className="px-1 text-[10px] font-medium text-adm-muted">
                            +{dayEvents.length - 2} more
                          </p>
                        )}
                      </div>

                      {/* Mobile Compact Event Dots */}
                      {dayEvents.length > 0 && (
                        <div className="mt-auto flex flex-wrap gap-1 pt-1 sm:hidden">
                          {dayEvents.slice(0, 3).map((ev) => (
                            <span
                              key={String(ev.id)}
                              className={cn(
                                "size-1.5 rounded-full",
                                EVENT_TYPE_META[ev.event_type].dotClass
                              )}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Selected Day Agenda Panel (great on mobile & quick desktop inspection) */}
              <div className="rounded-xl border border-adm-line bg-adm-fill p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-wider text-adm-muted">
                      Selected Date
                    </p>
                    <h3 className="text-sm font-semibold text-adm-fg">
                      {formatReadableDate(selectedDayIso)}
                    </h3>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openCreateModal(selectedDayIso)}
                    className="gap-1.5 bg-adm-card text-xs"
                  >
                    <Plus className="size-3.5" />
                    <span>Schedule on this day</span>
                  </Button>
                </div>

                {selectedDayEvents.length === 0 ? (
                  <p className="mt-3 text-xs text-adm-muted">
                    No events scheduled for this date.
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {selectedDayEvents.map((ev) => {
                      const meta = EVENT_TYPE_META[ev.event_type];
                      const TypeIcon = meta.icon;
                      return (
                        <button
                          key={String(ev.id)}
                          type="button"
                          onClick={() => setSelectedEvent(ev)}
                          className="flex w-full items-start justify-between gap-3 rounded-lg border border-adm-line bg-adm-card p-3 text-left transition-colors hover:border-adm-line-strong hover:bg-adm-fill/60"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge
                                variant="outline"
                                className={cn("text-[10px]", meta.badgeClasses)}
                              >
                                <TypeIcon className="mr-1 size-3" />
                                {meta.shortLabel}
                              </Badge>
                              <span className="truncate text-sm font-medium text-adm-fg">
                                {ev.title}
                              </span>
                            </div>
                            {ev.description && (
                              <p className="line-clamp-1 text-xs text-adm-muted">
                                {ev.description}
                              </p>
                            )}
                          </div>
                          <span className="shrink-0 text-xs font-medium text-adm-accent">
                            View
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <CalendarEventDetailDialog
        event={selectedEvent}
        open={Boolean(selectedEvent)}
        onOpenChange={(open) => {
          if (!open) setSelectedEvent(null);
        }}
        projectsById={projectsById}
        onEdit={openEditModal}
        onDelete={onDeleteEvent}
      />

      <CalendarEventFormDialog
        key={`${formState.mode}-${formState.event ? String(formState.event.id) : "new"}-${formState.defaultDate}-${formState.open ? "open" : "closed"}`}
        open={formState.open}
        onOpenChange={(open) =>
          setFormState((prev) => ({ ...prev, open }))
        }
        mode={formState.mode}
        initialEvent={formState.event}
        defaultDate={formState.defaultDate}
        projects={projects}
        onSubmit={handleFormSubmit}
      />
    </>
  );
}
