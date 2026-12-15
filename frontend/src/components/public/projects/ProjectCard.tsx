"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useInView } from "framer-motion";
import { ExternalLink } from "lucide-react";

import type { Project } from "@/types/models";
import { AnimatedProjectPreview } from "@/components/public/home/AnimatedProjectPreview";
import { ProgressBar } from "./ProgressBar";
import { ProjectStatusBadge } from "./ProjectStatusBadge";
import { getTechOverflow } from "./project-utils";

const MAX_TECH = 4;

const ICON_LINK_CLASS =
  "inline-flex size-11 items-center justify-center rounded-md text-pub-muted outline-none transition-colors hover:text-pub-fg focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2";

function GithubMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.34.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.4-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

/** Hostname of the live demo URL (http/https only), else a devcore.studio path. */
function previewLabel(project: Pick<Project, "slug" | "live_demo_url">): string {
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

const HOVER_SCALE =
  "transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100";

export function ProjectCard({ project }: { project: Project }) {
  const { visible, overflow } = getTechOverflow(project.technologies, MAX_TECH);
  const frameRef = useRef<HTMLDivElement>(null);
  const inView = useInView(frameRef, { margin: "0px 0px -10% 0px" });

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-pub-line bg-pub-card transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-pub-line-hover hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div
        ref={frameRef}
        className="relative aspect-[16/10] overflow-hidden bg-ah-midnight"
      >
        {project.thumbnail_url ? (
          <div className={`absolute inset-0 ${HOVER_SCALE}`}>
            <Image
              src={project.thumbnail_url}
              alt={project.title}
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        ) : (
          <div
            className={`absolute inset-0 flex items-center justify-center p-5 pt-10 ${HOVER_SCALE}`}
          >
            <AnimatedProjectPreview
              category={project.category}
              title={project.title}
              urlLabel={previewLabel(project)}
              active={inView}
            />
          </div>
        )}
        <span
          aria-hidden="true"
          className="absolute left-3 top-3 z-10 rounded-full bg-ah-midnight/80 px-2.5 py-0.5 font-mono text-[11px] text-ah-frost"
        >
          {project.category}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <ProjectStatusBadge status={project.status} />
          {project.is_featured && (
            <span className="inline-flex items-center rounded-full border border-pub-line bg-pub-alt px-2 py-0.5 text-xs font-medium text-pub-fg-2">
              Featured
            </span>
          )}
          <span className="text-xs text-pub-muted">{project.category}</span>
        </div>

        <h3 className="text-lg font-bold text-pub-fg">{project.title}</h3>

        <p className="line-clamp-3 text-sm text-pub-fg-2">
          {project.short_description}
        </p>

        {visible.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Technologies">
            {visible.map((tech) => (
              <li
                key={tech}
                className="rounded border border-pub-line bg-pub-alt px-2 py-0.5 font-mono text-xs text-pub-fg-2"
              >
                {tech}
              </li>
            ))}
            {overflow > 0 && (
              <li className="rounded border border-pub-line bg-pub-alt px-2 py-0.5 font-mono text-xs text-pub-fg-2">
                <span aria-hidden="true">+{overflow}</span>
                <span className="sr-only">and {overflow} more</span>
              </li>
            )}
          </ul>
        )}

        {project.status === "Ongoing" && project.progress !== null && (
          <ProgressBar value={project.progress} />
        )}

        <div className="mt-auto flex items-center justify-between border-t border-pub-line pt-4">
          <Link
            href={`/projects/${project.slug}`}
            className="inline-flex min-h-[44px] items-center rounded-md text-sm font-semibold text-pub-fg outline-none transition-colors hover:text-pub-accent focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2"
          >
            <span aria-hidden="true">View Details →</span>
            <span className="sr-only">View Details: {project.title}</span>
          </Link>

          <div className="flex items-center">
            {project.live_demo_url && (
              <a
                href={project.live_demo_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open live demo of ${project.title}`}
                className={ICON_LINK_CLASS}
              >
                <ExternalLink className="size-5" aria-hidden="true" />
              </a>
            )}
            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`View ${project.title} on GitHub`}
                className={ICON_LINK_CLASS}
              >
                <GithubMark className="size-5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
