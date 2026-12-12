"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import type { Project, ProjectStatus } from "@/types/models";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProjectCard } from "./ProjectCard";

type StatusFilter = "All" | ProjectStatus;

const ALL_CATEGORIES = "All Categories";
const STATUS_OPTIONS: StatusFilter[] = ["All", "Completed", "Ongoing"];

const FOCUS_RING =
  "outline-none focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2";

function filterButtonClass(active: boolean): string {
  return cn(
    "inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-lg border px-4 text-sm font-medium transition-colors",
    FOCUS_RING,
    active
      ? "border-cobalt bg-cobalt text-white"
      : "border-pub-line bg-pub-alt text-pub-muted hover:border-pub-line-hover hover:text-pub-fg",
  );
}

function matchesQuery(project: Project, needle: string): boolean {
  if (needle === "") return true;
  return [
    project.title,
    project.short_description,
    project.category,
    ...project.technologies,
  ].some((field) => field.toLowerCase().includes(needle));
}

export function ProjectsDirectory({ projects }: { projects: Project[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("All");
  const [category, setCategory] = useState<string>(ALL_CATEGORIES);

  const published = useMemo(
    () => projects.filter((p) => p.is_published),
    [projects],
  );

  const categories = useMemo(
    () =>
      Array.from(new Set(published.map((p) => p.category))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [published],
  );

  const needle = query.trim().toLowerCase();

  // Matches search + category (status applied separately so counts per status are accurate).
  const baseMatches = useMemo(
    () =>
      published.filter(
        (p) =>
          matchesQuery(p, needle) &&
          (category === ALL_CATEGORIES || p.category === category),
      ),
    [published, needle, category],
  );

  const counts: Record<StatusFilter, number> = useMemo(
    () => ({
      All: baseMatches.length,
      Completed: baseMatches.filter((p) => p.status === "Completed").length,
      Ongoing: baseMatches.filter((p) => p.status === "Ongoing").length,
    }),
    [baseMatches],
  );

  const results = useMemo(
    () =>
      status === "All"
        ? baseMatches
        : baseMatches.filter((p) => p.status === status),
    [baseMatches, status],
  );

  function resetFilters() {
    setQuery("");
    setStatus("All");
    setCategory(ALL_CATEGORIES);
  }

  if (published.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-pub-line-strong bg-pub-card px-6 py-16 text-center">
        <p className="text-pub-fg-2">
          Projects will appear here once they are published.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-xl border border-pub-line bg-pub-card p-4">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-pub-icon"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search projects"
            placeholder="Search projects by title, description, or technology..."
            className="h-11 border-pub-line-strong bg-pub-card pl-9 text-pub-fg placeholder:text-pub-muted focus-visible:border-pub-accent focus-visible:ring-pub-accent/30"
          />
        </div>

        <div
          role="group"
          aria-label="Filter by status"
          className="flex flex-wrap gap-2"
        >
          {STATUS_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={status === option}
              onClick={() => setStatus(option)}
              className={cn(
                filterButtonClass(status === option),
                "min-h-[36px] rounded-full px-3.5 text-xs",
              )}
            >
              {option} ({counts[option]})
            </button>
          ))}
        </div>

        <div
          role="group"
          aria-label="Filter by category"
          className="flex flex-wrap gap-2"
        >
          {[ALL_CATEGORIES, ...categories].map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={category === option}
              onClick={() => setCategory(option)}
              className={cn(
                filterButtonClass(category === option),
                "min-h-[36px] rounded-full px-3.5 text-xs",
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <p aria-live="polite" className="text-sm text-pub-muted">
        Showing {results.length} of {published.length} projects
      </p>

      {results.length === 0 ? (
        <div className="rounded-xl border border-dashed border-pub-line-strong bg-pub-card px-6 py-16 text-center">
          <p className="text-pub-fg-2">
            No projects match your current filters.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={resetFilters}
            className="mt-4 h-11 border-pub-line-strong bg-pub-card px-4 text-pub-fg hover:bg-pub-alt"
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {results.map((project) => (
            <li key={project.id} className="flex">
              <div className="w-full">
                <ProjectCard project={project} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
