import Link from "next/link";

import type { Project } from "@/types/models";
import { ProjectStatusBadge } from "@/components/public/projects/ProjectStatusBadge";

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2";

export function MemberProjects({ projects }: { projects: Project[] }) {
  const published = projects.filter((p) => p.is_published === true);

  return (
    <section aria-labelledby="member-projects-heading">
      <h2
        id="member-projects-heading"
        className="text-2xl font-bold tracking-tight text-pub-fg"
      >
        Projects &amp; Contributions
      </h2>
      {published.length === 0 ? (
        <p className="mt-5 text-pub-fg-2">No published projects to show yet.</p>
      ) : (
        <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {published.map((project) => (
            <li
              key={project.id}
              className="flex flex-col rounded-xl border border-pub-line bg-pub-card p-5 transition-colors hover:border-pub-line-hover"
            >
              <div className="flex flex-wrap items-center gap-2">
                <ProjectStatusBadge status={project.status} />
                <span className="text-xs font-semibold uppercase tracking-wide text-pub-muted">
                  {project.category}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-pub-fg">
                {project.title}
              </h3>
              <p className="mt-2 line-clamp-3 text-sm text-pub-fg-2">
                {project.short_description}
              </p>
              <Link
                href={`/projects/${project.slug}`}
                className={`mt-auto inline-flex min-h-[44px] items-center self-start rounded-md pt-3 text-sm font-semibold text-pub-fg hover:text-pub-accent ${FOCUS}`}
              >
                View Project
                <span className="sr-only"> {project.title}</span>
                <span aria-hidden="true" className="ml-1">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
