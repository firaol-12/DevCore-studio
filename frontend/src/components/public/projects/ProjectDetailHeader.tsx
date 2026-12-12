import Link from "next/link";
import { ExternalLink } from "lucide-react";

import type { Project } from "@/types/models";
import { Button } from "@/components/ui/button";
import { ProjectMedia } from "./ProjectMedia";
import { ProjectStatusBadge } from "./ProjectStatusBadge";

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2";

function GitHubIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="size-4"
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

export function ProjectDetailHeader({ project }: { project: Project }) {
  return (
    <>
      <section className="border-b border-ah-frost/50 bg-ah-ice py-10 lg:py-14">
        <div className="container-page">
          <Link
            href="/projects"
            className={`inline-flex min-h-[44px] items-center rounded-md text-sm font-medium text-ah-muted-text transition-colors hover:text-ah-midnight ${FOCUS}`}
          >
            <span aria-hidden="true" className="mr-1">
              ←
            </span>
            Back to Projects &amp; Products
          </Link>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold uppercase tracking-wide text-ah-muted-text">
              {project.category}
            </span>
            <ProjectStatusBadge status={project.status} />
            {project.is_featured && (
              <span className="text-xs font-medium text-ah-muted-text">
                ★ Featured
              </span>
            )}
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-ah-midnight sm:text-4xl lg:text-5xl">
            {project.title}
          </h1>
          <p className="mt-5 max-w-3xl text-lg text-ah-marine">
            {project.short_description}
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            {project.live_demo_url && (
              <Button
                asChild
                className={`h-11 bg-cobalt px-5 text-white hover:bg-cobalt-hover ${FOCUS}`}
              >
                <a
                  href={project.live_demo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Live Demo
                  <ExternalLink aria-hidden="true" />
                </a>
              </Button>
            )}
            {project.github_url && (
              <Button
                asChild
                variant="outline"
                className={`h-11 border-ah-frost/70 px-5 text-ah-midnight hover:bg-ah-ice ${FOCUS}`}
              >
                <a
                  href={project.github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <GitHubIcon />
                  View on GitHub
                </a>
              </Button>
            )}
            <Button
              asChild
              variant="outline"
              className={`h-11 border-ah-frost/70 px-5 text-ah-midnight hover:bg-ah-ice ${FOCUS}`}
            >
              <Link href="/contact">Start a Similar Project</Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="container-page pt-8 lg:pt-10">
        <div className="w-full overflow-hidden rounded-2xl border border-ah-frost/50">
          <ProjectMedia
            project={project}
            priority
            sizes="(min-width: 1280px) 1200px, 100vw"
            className="aspect-[16/9] max-h-[420px] w-full sm:aspect-[21/9]"
          />
        </div>
      </div>
    </>
  );
}
