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
      "border-rose-200/90 bg-rose-50 text-rose-800 hover:bg-rose-100/80",
    badgeClasses: "border-rose-200 bg-rose-50 text-rose-700",
    dotClass: "bg-rose-600",
  },
  event: {
    label: "Team Event",
    shortLabel: "Event",
    icon: CalendarDays,
    pillClasses:
      "border-sky-200/90 bg-sky-50 text-sky-800 hover:bg-sky-100/80",
    badgeClasses: "border-sky-200 bg-sky-50 text-sky-700",
    dotClass: "bg-sky-600",
  },
  milestone: {
    label: "Project Milestone",
    shortLabel: "Milestone",
    icon: Flag,
    pillClasses:
      "border-teal-200/90 bg-teal-50 text-teal-800 hover:bg-teal-100/80",
    badgeClasses: "border-teal-200 bg-teal-50 text-teal-700",
    dotClass: "bg-teal-600",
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
