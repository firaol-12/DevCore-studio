import type { LucideIcon } from "lucide-react";
import { AlertCircle, CalendarDays, Flag } from "lucide-react";

import type { CalendarEventType } from "@/types/admin-models";

export interface CalendarDayCell {
  date: Date;
  iso: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

export interface EventTypeVisual {
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  pillClasses: string;
  badgeClasses: string;
  dotClass: string;
}

export const EVENT_TYPE_META: Record<CalendarEventType, EventTypeVisual> = {
  deadline: {
    label: "Project Deadline",
    shortLabel: "Deadline",
    icon: AlertCircle,
    pillClasses:
      "border-red-500/30 bg-red-500/15 text-red-700 [[data-theme=dark]_&]:text-red-300 hover:bg-red-500/20",
    badgeClasses:
      "border-red-500/30 bg-red-500/15 text-red-700 [[data-theme=dark]_&]:text-red-300",
    dotClass: "bg-red-500",
  },
  event: {
    label: "Team Event",
    shortLabel: "Event",
    icon: CalendarDays,
    pillClasses:
      "border-cobalt/30 bg-cobalt/10 text-adm-accent hover:bg-cobalt/15",
    badgeClasses: "border-cobalt/30 bg-cobalt/10 text-adm-accent",
    dotClass: "bg-cobalt",
  },
  milestone: {
    label: "Project Milestone",
    shortLabel: "Milestone",
    icon: Flag,
    pillClasses:
      "border-amber-500/30 bg-amber-500/15 text-amber-800 [[data-theme=dark]_&]:text-amber-300 hover:bg-amber-500/20",
    badgeClasses:
      "border-amber-500/30 bg-amber-500/15 text-amber-800 [[data-theme=dark]_&]:text-amber-300",
    dotClass: "bg-amber-500",
  },
};

export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatReadableDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function getMonthGrid(
  year: number,
  monthIndex: number,
  todayIso?: string
): CalendarDayCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstOfMonth.getDay(); // 0 = Sun
  const gridStart = new Date(year, monthIndex, 1 - startWeekday);

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const cellDate = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i
    );
    const iso = toIsoDate(cellDate);
    cells.push({
      date: cellDate,
      iso,
      dayNumber: cellDate.getDate(),
      isCurrentMonth: cellDate.getMonth() === monthIndex,
      isToday: Boolean(todayIso && iso === todayIso),
    });
  }

  return cells;
}

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
