import Image from "next/image";
import Link from "next/link";

import type { Project, TeamMember } from "@/types/models";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "./ProgressBar";
import { ProjectStatusBadge } from "./ProjectStatusBadge";
import { formatProjectDate, getInitials } from "./project-utils";

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2";

const LABEL = "text-xs font-semibold uppercase tracking-wide text-slate-500";

export function ProjectSidebar({
  project,
  members,
}: {
  project: Project;
  members: TeamMember[];
}) {
  const started = formatProjectDate(project.start_date) ?? "Not specified";
  const completed = project.completion_date
    ? (formatProjectDate(project.completion_date) ?? "Not specified")
    : "In Progress";
  const hasLinks = Boolean(project.live_demo_url || project.github_url);

  return (
    <aside
      aria-label="Project details"
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6"
    >
      <section className="space-y-3">
        <h3 className={LABEL}>Status &amp; Progress</h3>
        <ProjectStatusBadge status={project.status} />
        <ProgressBar value={project.progress} />
      </section>

      <section className="space-y-3">
        <h3 className={LABEL}>Timeline</h3>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-slate-600">Started</dt>
            <dd className="font-medium text-slate-900">{started}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-slate-600">Completed</dt>
            <dd className="font-medium text-slate-900">{completed}</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-3">
        <h3 className={LABEL}>Category</h3>
        <p className="text-sm font-medium text-slate-900">{project.category}</p>
      </section>

      <section className="space-y-3">
        <h3 className={LABEL}>Team Members Involved</h3>
        {members.length > 0 ? (
          <ul className="-mx-2 space-y-1">
            {members.map((member, index) => (
              <li key={member.id}>
                <Link
                  href={`/team/${member.slug}`}
                  className={`flex min-h-[44px] items-center gap-3 rounded-lg px-2 py-1 transition-colors hover:bg-slate-50 ${FOCUS}`}
                >
                  <span
                    className={`relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-semibold text-white ${
                      index % 2 === 0 ? "bg-[#1D4ED8]" : "bg-[#0F172A]"
                    }`}
                  >
                    {member.avatar_url ? (
                      <Image
                        src={member.avatar_url}
                        alt=""
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    ) : (
                      <span aria-hidden="true">
                        {getInitials(member.full_name)}
                      </span>
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-slate-900">
                      {member.full_name}
                    </span>
                    <span className="block truncate text-sm text-slate-600">
                      {member.role}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-600">Team details coming soon.</p>
        )}
      </section>

      {hasLinks && (
        <section className="space-y-3">
          <h3 className={LABEL}>Links</h3>
          <div className="flex flex-col gap-2">
            {project.live_demo_url && (
              <Button
                asChild
                className={`h-11 w-full bg-[#1D4ED8] text-white hover:bg-[#1E40AF] ${FOCUS}`}
              >
                <a
                  href={project.live_demo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Live Demo
                </a>
              </Button>
            )}
            {project.github_url && (
              <Button
                asChild
                variant="outline"
                className={`h-11 w-full text-slate-900 ${FOCUS}`}
              >
                <a
                  href={project.github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View on GitHub
                </a>
              </Button>
            )}
          </div>
        </section>
      )}
    </aside>
  );
}
