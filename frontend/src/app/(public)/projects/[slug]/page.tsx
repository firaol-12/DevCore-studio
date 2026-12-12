import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProjectDetailHeader } from "@/components/public/projects/ProjectDetailHeader";
import { ProjectOverview } from "@/components/public/projects/ProjectOverview";
import { ProjectSidebar } from "@/components/public/projects/ProjectSidebar";
import { SITE_INFO } from "@/config/site";
import { getPublicProjectBySlug, getPublicProjects } from "@/lib/api-client";

import { loadProjectDetail } from "./data";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    const projects = await getPublicProjects();
    const params = projects.map((p) => ({ slug: p.slug }));
    return params.length > 0 ? params : [{ slug: "__placeholder__" }];
  } catch {
    return [{ slug: "__placeholder__" }];
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  if (slug === "__placeholder__") {
    return {
      title: `Project Not Found | ${SITE_INFO.name}`,
      robots: { index: false },
    };
  }
  const project = await getPublicProjectBySlug(slug);
  if (!project || project.is_published !== true) {
    return {
      title: `Project Not Found | ${SITE_INFO.name}`,
      robots: { index: false },
    };
  }
  return {
    title: `${project.title} | ${SITE_INFO.name}`,
    description: project.short_description,
  };
}

export default async function ProjectDetailPage({ params }: PageProps) {
  // Resolved before any streaming starts so unknown slugs get a real 404 status.
  const { slug } = await params;
  if (slug === "__placeholder__") notFound();
  const detail = await loadProjectDetail(slug);
  if (!detail) notFound();
  const { project, involved } = detail;

  return (
    <>
      <ProjectDetailHeader project={project} />
      <section className="container-page py-10 lg:py-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <ProjectOverview project={project} />
          </div>
          <div className="self-start lg:sticky lg:top-24 lg:col-span-4">
            <ProjectSidebar project={project} members={involved} />
          </div>
        </div>
      </section>
    </>
  );
}
