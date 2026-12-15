import Image from "next/image";
import Link from "next/link";

import type { Project, TeamMember } from "@/types/models";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "./ProgressBar";
import { ProjectStatusBadge } from "./ProjectStatusBadge";
import { formatProjectDate, getInitials } from "./project-utils";

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2";

const LABEL = "text-xs font-semibold uppercase tracking-wide text-pub-muted";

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
    : project.status === "Completed"
      ? "Not specified"
      : "In Progress";
  const hasTimeline = Boolean(project.start_date || project.completion_date);
  const hasLinks = Boolean(project.live_demo_url || project.github_url);

  return (
    <aside
      aria-label="Project details"
      className="space-y-6 rounded-2xl border border-pub-line bg-pub-card p-6"
    >
      <section className="space-y-3">
        <h3 className={LABEL}>Status &amp; Progress</h3>
        <ProjectStatusBadge status={project.status} />
        {project.progress !== null && <ProgressBar value={project.progress} />}
      </section>

      {/* Backend projects have no dates, so the timeline only shows when one is set. */}
      {hasTimeline && (
        <section className="space-y-3">
          <h3 className={LABEL}>Timeline</h3>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-pub-fg-2">Started</dt>
              <dd className="font-medium text-pub-fg">{started}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-pub-fg-2">Completed</dt>
              <dd className="font-medium text-pub-fg">{completed}</dd>
            </div>
          </dl>
        </section>
      )}

      <section className="space-y-3">
        <h3 className={LABEL}>Category</h3>
        <p className="text-sm font-medium text-pub-fg">{project.category}</p>
      </section>

      <section className="space-y-3">
        <h3 className={LABEL}>Team Members Involved</h3>
        {members.length > 0 ? (
          <ul className="-mx-2 space-y-1">
            {members.map((member, index) => (
              <li key={member.id}>
                <Link
                  href={`/team/${member.slug}`}
                  className={`flex min-h-[44px] items-center gap-3 rounded-lg px-2 py-1 transition-colors hover:bg-pub-alt ${FOCUS}`}
                >
                  <span
                    className={`relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-semibold text-white ${
                      index % 2 === 0 ? "bg-cobalt" : "bg-ah-midnight"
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
                    <span className="block truncate font-semibold text-pub-fg">
                      {member.full_name}
                    </span>
                    <span className="block truncate text-sm text-pub-fg-2">
                      {member.role}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-pub-fg-2">Team details coming soon.</p>
        )}
      </section>

      {hasLinks && (
        <section className="space-y-3">
          <h3 className={LABEL}>Links</h3>
          <div className="flex flex-col gap-2">
            {project.live_demo_url && (
              <Button
                asChild
                className={`h-11 w-full bg-cobalt text-white hover:bg-cobalt-hover ${FOCUS}`}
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
                className={`h-11 w-full border-pub-line-strong bg-pub-card text-pub-fg hover:bg-pub-alt ${FOCUS}`}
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
