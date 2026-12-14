"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Clock3, FolderKanban } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProjectStatistics } from "@/hooks/useOverviewData";

interface ProjectStatsCardsProps {
  stats: ProjectStatistics;
  isLoading: boolean;
}

function AnimatedCounter({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const start = 0;
    const duration = 550;
    const t0 = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (value - start) * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [value]);

  return <>{display}</>;
}

export function ProjectStatsCards({
  stats,
  isLoading,
}: ProjectStatsCardsProps) {
  const cards = [
    {
      label: "Total Projects",
      value: stats.total,
      caption:
        stats.total === 0
          ? "No projects loaded"
          : `${stats.completionRate}% overall completion rate`,
      icon: FolderKanban,
      iconClasses: "bg-adm-fill text-adm-accent",
    },
    {
      label: "Completed Projects",
      value: stats.completed,
      caption:
        stats.total === 0
          ? "Awaiting project data"
          : `${stats.completed} of ${stats.total} delivered`,
      icon: CheckCircle2,
      iconClasses: "bg-emerald-500/15 text-emerald-700 [[data-theme=dark]_&]:text-emerald-300",
    },
    {
      label: "Ongoing Projects",
      value: stats.ongoing,
      caption:
        stats.ongoing === 0
          ? "No active builds in progress"
          : `${stats.ongoing} currently in active development`,
      icon: Clock3,
      iconClasses: "bg-amber-500/15 text-amber-700 [[data-theme=dark]_&]:text-amber-300",
    },
  ];

  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <Card
            key={idx}
            className="rounded-2xl border-adm-line bg-adm-card ring-0"
          >
            <CardContent className="flex items-start justify-between gap-4 py-1">
              <div className="space-y-2.5">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-8 w-14" />
                <Skeleton className="h-3.5 w-40" />
              </div>
              <Skeleton className="size-10 rounded-lg" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <section aria-label="Project statistics">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((item, idx) => {
          const Icon = item.icon;
          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -2 }}
              transition={{
                duration: 0.35,
                delay: idx * 0.08,
                ease: "easeOut",
              }}
            >
              <Card className="rounded-2xl border-adm-line bg-adm-card ring-0 transition-colors hover:border-adm-line-strong">
                <CardContent className="flex items-start justify-between gap-4 py-1">
                  <div className="min-w-0 space-y-1">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-adm-muted">
                      {item.label}
                    </p>
                    <p className="text-3xl font-semibold tracking-tight text-adm-fg tabular-nums">
                      <AnimatedCounter value={item.value} />
                    </p>
                    <p className="truncate text-xs text-adm-muted">
                      {item.caption}
                    </p>
                  </div>

                  <div
                    className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${item.iconClasses}`}
                  >
                    <Icon className="size-5" />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
