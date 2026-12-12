import type { Project } from "@/types/models";

export function ProjectOverview({ project }: { project: Project }) {
  const paragraphs = (project.detailed_description ?? "")
    .replace(/\r\n?/g, "\n")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="space-y-12">
      <section aria-labelledby="project-overview-heading">
        <h2
          id="project-overview-heading"
          className="text-2xl font-bold tracking-tight text-ah-midnight"
        >
          Project Overview
        </h2>
        <div className="mt-5 max-w-prose space-y-4 leading-relaxed text-ah-marine">
          {paragraphs.length > 0 ? (
            paragraphs.map((p, i) => (
              <p key={i} className="whitespace-pre-line">
                {p}
              </p>
            ))
          ) : (
            <p>A detailed description will be available soon.</p>
          )}
        </div>
      </section>

      <section aria-labelledby="project-tech-heading">
        <h2
          id="project-tech-heading"
          className="text-2xl font-bold tracking-tight text-ah-midnight"
        >
          Technology Stack
        </h2>
        {project.technologies.length > 0 ? (
          <ul className="mt-5 flex flex-wrap gap-2">
            {project.technologies.map((tech) => (
              <li
                key={tech}
                className="rounded-md border border-ah-frost/50 bg-ah-ice px-3 py-1 font-mono text-sm text-ah-marine"
              >
                {tech}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-5 leading-relaxed text-ah-marine">
            Technology details will be added soon.
          </p>
        )}
      </section>
    </div>
  );
}
