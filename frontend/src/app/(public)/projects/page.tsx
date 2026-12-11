import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";

import { ProjectsDataSection } from "@/components/public/projects/ProjectsDataSection";
import { ProjectsDirectorySkeleton } from "@/components/public/projects/ProjectsDirectorySkeleton";
import { SITE_INFO } from "@/config/site";

export const metadata: Metadata = {
  title: `Projects & Products | ${SITE_INFO.name}`,
  description:
    "Browse the projects and products we have shipped or are building, with status, progress and technologies.",
};

export default function ProjectsPage() {
  return (
    <>
      <section className="border-b border-slate-200 bg-slate-50 py-14 lg:py-20">
        <div className="container-page">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-slate-600">
              <li>
                <Link
                  href="/"
                  className="rounded-md outline-none transition-colors hover:text-[#1D4ED8] focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true" className="flex items-center">
                <ChevronRight className="size-4 text-slate-400" />
              </li>
              <li aria-current="page" className="font-medium text-slate-900">
                Projects &amp; Products
              </li>
            </ol>
          </nav>

          <span className="mt-8 inline-flex items-center rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1D4ED8]">
            Projects &amp; Products
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Selected work, shipped and in progress.
          </h1>
          <p className="mt-6 max-w-3xl text-lg text-slate-600">
            Browse our projects and products, filter by status or technology,
            and open any entry for the full story.
          </p>
        </div>
      </section>

      <Suspense fallback={<ProjectsDirectorySkeleton />}>
        <ProjectsDataSection />
      </Suspense>
    </>
  );
}
