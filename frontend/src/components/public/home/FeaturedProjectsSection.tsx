import Link from "next/link";

import type { Project } from "@/types/models";
import { Button } from "@/components/ui/button";
import { ProjectsCarousel, type CarouselProject } from "./ProjectsCarousel";

const MAX_PROJECTS = 3;

function selectProjects(projects: Project[]): CarouselProject[] {
  const published = projects.filter((p) => p.is_published === true);
  const featured = published.filter((p) => p.is_featured === true);
  return (featured.length > 0 ? featured : published)
    .slice(0, MAX_PROJECTS)
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      short_description: p.short_description,
      category: p.category,
      status: p.status,
      technologies: p.technologies,
      thumbnail_url: p.thumbnail_url,
      live_demo_url: p.live_demo_url,
    }));
}

export function FeaturedProjectsSection({
  projects,
}: {
  projects: Project[];
}) {
  const items = selectProjects(projects);

  return (
    <section
      className="border-y border-pub-line bg-pub-alt"
      aria-labelledby="featured-projects-heading"
    >
      <div className="container-page grid grid-cols-1 items-center gap-10 py-20 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-4">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-pub-muted">
            SELECTED WORK
          </p>
          <h2
            id="featured-projects-heading"
            className="mt-3 text-3xl font-bold tracking-tight text-pub-fg sm:text-4xl"
          >
            Projects &amp; Products
          </h2>
          <p className="mt-4 text-pub-fg-2">
            A look at what we have built and shipped for clients and for
            ourselves.
          </p>
          <Button
            asChild
            className="mt-8 h-11 rounded-full bg-pub-inverse px-6 font-semibold text-pub-on-inverse outline-none hover:bg-pub-inverse-hover focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2"
          >
            <Link href="/projects">See Them All</Link>
          </Button>
        </div>

        <div className="lg:col-span-8">
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-pub-line-strong bg-pub-card px-6 py-16 text-center">
              <p className="text-pub-fg-2">
                Projects will appear here once they are published.
              </p>
            </div>
          ) : (
            <ProjectsCarousel projects={items} />
          )}
        </div>
      </div>
    </section>
  );
}
