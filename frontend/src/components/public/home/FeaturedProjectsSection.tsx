import Image from "next/image";
import Link from "next/link";

import type { Project } from "@/types/models";
import { cn } from "@/lib/utils";

const MAX_PROJECTS = 3;
const MAX_TECH = 4;

function selectProjects(projects: Project[]): Project[] {
  const published = projects.filter((p) => p.is_published === true);
  const featured = published.filter((p) => p.is_featured === true);
  return (featured.length > 0 ? featured : published).slice(0, MAX_PROJECTS);
}

function StatusBadge({ status }: { status: Project["status"] }) {
  const completed = status === "Completed";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        completed
          ? "bg-status-completed-soft text-status-completed-text"
          : "bg-status-ongoing-soft text-status-ongoing-text",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          completed ? "bg-status-completed" : "bg-status-ongoing",
        )}
      />
      {status}
    </span>
  );
}

function MediaPlaceholder({ project }: { project: Project }) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 flex flex-col justify-between bg-[#0B1120] p-4"
      style={{
        backgroundImage:
          "linear-gradient(rgba(148,163,184,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.08) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      <span className="w-fit rounded border border-slate-600 px-2 py-0.5 font-mono text-xs text-slate-300">
        {project.category}
      </span>
      <span className="truncate font-mono text-sm text-slate-400">
        {project.slug}
      </span>
    </div>
  );
}

export function FeaturedProjectsSection({
  projects,
}: {
  projects: Project[];
}) {
  const items = selectProjects(projects);

  return (
    <section className="border-y border-slate-200 bg-slate-50 py-20">
      <div className="container-page">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#1D4ED8]">
              Selected Work
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Projects &amp; Products
            </h2>
          </div>
          <Link
            href="/projects"
            className="inline-flex min-h-[44px] items-center rounded-md text-sm font-medium text-[#1D4ED8] outline-none transition-colors hover:text-[#1E40AF] focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
          >
            View All Projects →
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <p className="text-slate-600">
              Projects will appear here once they are published.
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map((project) => (
              <li key={project.id} className="flex">
                <article className="flex w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300">
                  <div className="relative aspect-video">
                    {project.thumbnail_url ? (
                      <Image
                        src={project.thumbnail_url}
                        alt={project.title}
                        fill
                        sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                        className="object-cover"
                      />
                    ) : (
                      <MediaPlaceholder project={project} />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={project.status} />
                      <span className="text-xs text-slate-600">
                        {project.category}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900">
                      {project.title}
                    </h3>
                    <p className="line-clamp-3 text-sm text-slate-600">
                      {project.short_description}
                    </p>
                    {project.technologies.length > 0 && (
                      <ul className="flex flex-wrap gap-1.5">
                        {project.technologies.slice(0, MAX_TECH).map((tech) => (
                          <li
                            key={tech}
                            className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs text-slate-700"
                          >
                            {tech}
                          </li>
                        ))}
                      </ul>
                    )}
                    <Link
                      href={`/projects/${project.slug}`}
                      className="mt-auto inline-flex min-h-[44px] items-center pt-2 text-sm font-medium text-[#1D4ED8] outline-none transition-colors hover:text-[#1E40AF] focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
                    >
                      View Project →
                    </Link>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
