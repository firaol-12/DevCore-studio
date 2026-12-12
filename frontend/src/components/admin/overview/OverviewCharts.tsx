"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Activity } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AdminOverviewResponse } from "@/lib/api/overview";
import type { Project } from "@/types/admin-models";

interface OverviewChartsProps {
  overview: AdminOverviewResponse | null;
  projects: Project[];
}

export function OverviewCharts({ overview, projects }: OverviewChartsProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const publishedCount =
    overview?.projects?.published ??
    projects.filter((p) => Boolean(p.is_public ?? p.is_published)).length;
  const archivedCount =
    overview?.projects?.archived ??
    projects.filter((p) => Boolean(p.is_archived)).length;
  const featuredCount =
    overview?.projects?.featured ??
    projects.filter((p) => Boolean(p.is_featured)).length;
  const draftCount =
    overview?.projects?.draft ??
    Math.max(0, projects.length - publishedCount - archivedCount);
  const completedCount = projects.filter(
    (p) => p.status === "completed" || p.status === "Completed"
  ).length;
  const ongoingCount = projects.filter(
    (p) => p.status === "in_progress" || p.status === "Ongoing"
  ).length;

  const totalCount = overview?.projects?.total ?? projects.length;

  const graphPoints = [
    { label: "Total", value: totalCount },
    { label: "Published", value: publishedCount },
    { label: "Completed", value: completedCount },
    { label: "Ongoing", value: ongoingCount },
    { label: "Featured", value: featuredCount },
    { label: "Drafts", value: draftCount },
    { label: "Archived", value: archivedCount },
  ];

  const maxVal = Math.max(1, ...graphPoints.map((p) => p.value));
  const width = 760;
  const height = 180;
  const padX = 36;
  const padTop = 26;
  const padBottom = 28;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const coords = graphPoints.map((pt, idx) => {
    const x = padX + (idx / (graphPoints.length - 1)) * plotW;
    const y = padTop + plotH - (pt.value / maxVal) * plotH;
    const pct =
      totalCount > 0 ? Math.round((pt.value / totalCount) * 100) : 0;
    return { ...pt, x, y, pct };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x} ${c.y}`)
    .join(" ");

  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${
    padTop + plotH
  } L ${coords[0].x} ${padTop + plotH} Z`;

  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.1, ease: "easeOut" }}
    >
      <Card className="border border-slate-200/90 bg-white shadow-xs ring-0">
        <CardHeader className="border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#08131F]">
                <Activity className="size-4 text-[#2E4F6B]" />
                <span>Project Pipeline Graph</span>
              </CardTitle>
              <CardDescription className="text-xs text-[#5F7F98]">
                Hover any point to inspect live volume across project stages
              </CardDescription>
            </div>

            <AnimatePresence mode="wait">
              {activePoint && (
                <motion.div
                  key={activePoint.label}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className="rounded-full border border-[#A9BDC9] bg-[#E8EFF3] px-3 py-1 text-xs font-medium text-[#16314A] tabular-nums"
                >
                  {activePoint.label}: <strong>{activePoint.value}</strong> (
                  {activePoint.pct}%)
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-48 w-full overflow-visible"
            role="img"
            aria-label="Project pipeline line graph"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient
                id="overview-area-grad"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#2E4F6B" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#A9BDC9" stopOpacity="0.03" />
              </linearGradient>
            </defs>

            {/* Horizontal gridlines */}
            {[0, 0.5, 1].map((ratio) => {
              const y = padTop + plotH * (1 - ratio);
              return (
                <line
                  key={ratio}
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="#A9BDC9"
                  strokeOpacity={0.45}
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
              );
            })}

            {/* Active Hover Crosshair */}
            <AnimatePresence>
              {activePoint && (
                <motion.line
                  key="crosshair"
                  x1={activePoint.x}
                  y1={padTop}
                  x2={activePoint.x}
                  y2={padTop + plotH}
                  stroke="#16314A"
                  strokeOpacity={0.35}
                  strokeDasharray="4 4"
                  strokeWidth="1.5"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.12 }}
                />
              )}
            </AnimatePresence>

            {/* Animated Area Fill */}
            <motion.path
              d={areaPath}
              fill="url(#overview-area-grad)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            />

            {/* Animated Line Stroke */}
            <motion.path
              d={linePath}
              fill="none"
              stroke="#16314A"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.85, ease: "easeOut" }}
            />

            {/* Data Points, Labels & Wide Hover Targets */}
            {coords.map((pt, idx) => {
              const isHovered = hoveredIdx === idx;
              return (
                <g
                  key={pt.label}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                >
                  <rect
                    x={pt.x - plotW / (coords.length * 2)}
                    y={padTop}
                    width={plotW / coords.length}
                    height={plotH + padBottom}
                    fill="transparent"
                  />
                  <motion.circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4.5"
                    fill={isHovered ? "#16314A" : "#E8EFF3"}
                    stroke="#2E4F6B"
                    strokeWidth="2.5"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{
                      scale: isHovered ? 1.4 : 1,
                      opacity: 1,
                    }}
                    transition={{ duration: 0.18 }}
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 11}
                    textAnchor="middle"
                    className={
                      isHovered
                        ? "fill-[#08131F] text-[12px] font-bold tabular-nums"
                        : "fill-[#16314A] text-[11px] font-semibold tabular-nums"
                    }
                  >
                    {pt.value}
                  </text>
                  <text
                    x={pt.x}
                    y={height - 6}
                    textAnchor="middle"
                    className={
                      isHovered
                        ? "fill-[#16314A] text-[11px] font-semibold"
                        : "fill-[#5F7F98] text-[11px]"
                    }
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </CardContent>
      </Card>
    </motion.div>
  );
}
