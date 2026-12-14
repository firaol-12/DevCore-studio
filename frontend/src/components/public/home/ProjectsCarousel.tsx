"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";

import type { Project } from "@/types/models";
import { cn } from "@/lib/utils";
import { AnimatedProjectPreview } from "./AnimatedProjectPreview";

export type CarouselProject = Pick<
  Project,
  | "id"
  | "slug"
  | "title"
  | "short_description"
  | "category"
  | "status"
  | "technologies"
  | "thumbnail_url"
  | "live_demo_url"
>;

/** Hostname of the live demo URL, else a devcore.studio path for the wireframe. */
export function previewLabel(
  project: Pick<CarouselProject, "slug" | "live_demo_url">,
): string {
  if (project.live_demo_url) {
    try {
      const url = new URL(project.live_demo_url);
      if (url.protocol === "http:" || url.protocol === "https:") {
        return url.hostname.replace(/^www\./, "");
      }
    } catch {
      // Not a valid URL; use the fallback below.
    }
  }
  return `devcore.studio/${project.slug}`;
}

const MAX_TECH = 4;
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const controlClass =
  "grid size-11 place-items-center rounded-full border border-ah-frost/30 text-white outline-none transition-colors hover:bg-ah-steel focus-visible:ring-2 focus-visible:ring-ah-frost focus-visible:ring-offset-2 focus-visible:ring-offset-ah-midnight";

function StatusBadge({ status }: { status: CarouselProject["status"] }) {
  const completed = status === "Completed";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        completed
          ? "bg-emerald-500/15 text-emerald-300"
          : "bg-amber-500/15 text-amber-300",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          completed ? "bg-emerald-400" : "bg-amber-400",
        )}
      />
      {status}
    </span>
  );
}

export function ProjectsCarousel({
  projects,
}: {
  projects: CarouselProject[];
}) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const reduceMotion = useReducedMotion() ?? false;
  const rootRef = useRef<HTMLDivElement>(null);
  const inView = useInView(rootRef);

  const total = projects.length;
  if (total === 0) return null;

  const safeIndex = Math.min(index, total - 1);
  const project = projects[safeIndex];
  const multiple = total > 1;
  const pad = (n: number) => String(n).padStart(2, "0");

  const go = (step: 1 | -1) => {
    setDirection(step);
    setIndex((safeIndex + step + total) % total);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!multiple) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    }
  };

  const shift = reduceMotion ? 0 : 24 * direction;
  const techs = project.technologies.slice(0, MAX_TECH);
  const extra = project.technologies.length - techs.length;

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured projects"
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="relative overflow-hidden rounded-2xl border border-ah-frost/20 bg-ah-midnight text-white shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2 focus-visible:ring-offset-pub-alt"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.article
          key={project.id}
          role="group"
          aria-roledescription="slide"
          aria-label={`${safeIndex + 1} of ${total}`}
          initial={{ opacity: 0, x: shift }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -shift }}
          transition={{ duration: reduceMotion ? 0.15 : 0.35, ease: EASE }}
          className="grid grid-cols-1 md:grid-cols-2"
        >
          <div className="relative aspect-video min-h-[240px] overflow-hidden md:aspect-auto md:min-h-[320px]">
            {project.thumbnail_url ? (
              <Image
                src={project.thumbnail_url}
                alt={project.title}
                fill
                sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            ) : (
              <div className="relative flex h-full min-h-[240px] items-center justify-center p-6 pt-12 sm:p-8 sm:pt-12 md:min-h-[320px]">
                <span
                  aria-hidden="true"
                  className="absolute left-3 top-3 rounded border border-ah-frost/30 bg-ah-midnight/80 px-2 py-0.5 font-mono text-xs text-ah-frost"
                >
                  {project.category}
                </span>
                <AnimatedProjectPreview
                  category={project.category}
                  title={project.title}
                  active={inView}
                  urlLabel={previewLabel(project)}
                />
              </div>
            )}
          </div>

          <div className="flex flex-col p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <StatusBadge status={project.status} />
              <span className="text-xs text-ah-frost">{project.category}</span>
            </div>
            <h3 className="mt-4 text-2xl font-bold">{project.title}</h3>
            <p className="mt-3 line-clamp-4 text-ah-frost">
              {project.short_description}
            </p>
            {techs.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Technologies">
                {techs.map((tech) => (
                  <li
                    key={tech}
                    className="rounded-full border border-ah-frost/30 px-2.5 py-0.5 font-mono text-xs text-ah-frost"
                  >
                    {tech}
                  </li>
                ))}
                {extra > 0 && (
                  <li className="rounded-full border border-ah-frost/30 px-2.5 py-0.5 font-mono text-xs text-ah-frost">
                    +{extra}
                  </li>
                )}
              </ul>
            )}
            <Link
              href={`/projects/${project.slug}`}
              className="mt-auto self-start rounded-md pt-6 font-semibold text-white outline-none hover:text-ah-frost focus-visible:ring-2 focus-visible:ring-ah-frost focus-visible:ring-offset-2 focus-visible:ring-offset-ah-midnight"
            >
              View Project
              <span className="sr-only">: {project.title}</span>{" "}
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </motion.article>
      </AnimatePresence>

      {multiple && (
        <div className="flex items-center justify-end gap-3 px-6 pb-6">
          <p
            aria-live="polite"
            className="font-mono text-sm text-ah-frost"
          >
            <span aria-hidden="true">
              {pad(safeIndex + 1)} / {pad(total)}
            </span>
            <span className="sr-only">
              Project {safeIndex + 1} of {total}
            </span>
          </p>
          <button
            type="button"
            aria-label="Previous project"
            onClick={() => go(-1)}
            className={controlClass}
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next project"
            onClick={() => go(1)}
            className={controlClass}
          >
            <ArrowRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
