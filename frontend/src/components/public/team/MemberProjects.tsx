import Link from "next/link";

import type { Project } from "@/types/models";
import { ProjectStatusBadge } from "@/components/public/projects/ProjectStatusBadge";

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2";

export function MemberProjects({ projects }: { projects: Project[] }) {
  const published = projects.filter((p) => p.is_published === true);

  return (
    <section aria-labelledby="member-projects-heading">
      <h2
        id="member-projects-heading"
        className="text-2xl font-bold tracking-tight text-ah-midnight"
      >
        Projects &amp; Contributions
      </h2>
      {published.length === 0 ? (
        <p className="mt-5 text-ah-marine">No published projects to show yet.</p>
      ) : (
        <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {published.map((project) => (
            <li
              key={project.id}
              className="flex flex-col rounded-xl border border-ah-frost/50 bg-white p-5 transition-colors hover:border-ah-muted/60"
            >
              <div className="flex flex-wrap items-center gap-2">
                <ProjectStatusBadge status={project.status} />
                <span className="text-xs font-semibold uppercase tracking-wide text-ah-muted-text">
                  {project.category}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-ah-midnight">
                {project.title}
              </h3>
              <p className="mt-2 line-clamp-3 text-sm text-ah-marine">
                {project.short_description}
              </p>
              <Link
                href={`/projects/${project.slug}`}
                className={`mt-auto inline-flex min-h-[44px] items-center self-start rounded-md pt-3 text-sm font-semibold text-ah-midnight hover:text-cobalt ${FOCUS}`}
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
