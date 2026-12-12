import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";

import { ProjectsDataSection } from "@/components/public/projects/ProjectsDataSection";
import { ProjectsDirectorySkeleton } from "@/components/public/projects/ProjectsDirectorySkeleton";
import { Button } from "@/components/ui/button";
import { SITE_INFO } from "@/config/site";

export const metadata: Metadata = {
  title: `Projects & Products | ${SITE_INFO.name}`,
  description:
    "Browse the projects and products we have shipped or are building, with status, progress and technologies.",
};

export default function ProjectsPage() {
  return (
    <>
      <section className="border-b border-ah-frost/50 bg-ah-ice py-14 lg:py-20">
        <div className="container-page">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-ah-muted-text">
              <li>
                <Link
                  href="/"
                  className="rounded-md outline-none transition-colors hover:text-cobalt focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true" className="flex items-center">
                <ChevronRight className="size-4 text-ah-muted" />
              </li>
              <li aria-current="page" className="font-medium text-ah-midnight">
                Projects &amp; Products
              </li>
            </ol>
          </nav>

          <span className="mt-8 inline-flex items-center rounded-full border border-ah-frost/50 bg-ah-ice px-3 py-1 text-xs font-semibold text-ah-marine">
            Projects &amp; Products
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-ah-midnight sm:text-4xl lg:text-5xl">
            <span className="block text-ah-midnight">Selected work,</span>
            <span className="block text-cobalt">
              shipped &amp; in production.
            </span>
          </h1>
          <p className="mt-6 max-w-3xl text-lg text-ah-marine">
            Explore the web platforms, mobile apps, AI systems, and engineering
            tools built by our team—filter by status, category, or technology.
          </p>
        </div>
      </section>

      <Suspense fallback={<ProjectsDirectorySkeleton />}>
        <ProjectsDataSection />
      </Suspense>

      <section className="container-page pb-16 lg:pb-20">
        <div className="rounded-2xl border border-ah-frost/20 bg-ah-midnight p-8 sm:p-12">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Have a project you want to build?
              </h2>
              <p className="mt-3 text-ah-frost">
                Tell us what you&apos;re planning—we&apos;ll help scope the
                architecture and next steps.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
              <Button
                asChild
                className="h-12 rounded-full bg-cobalt px-7 font-semibold text-white outline-none transition-colors hover:bg-cobalt-hover focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2 focus-visible:ring-offset-ah-midnight"
              >
                <Link href="/contact">Start a Project</Link>
              </Button>
              <Button
                asChild
                className="h-12 rounded-full border border-ah-frost/40 bg-transparent px-7 font-semibold text-white outline-none transition-colors hover:bg-ah-steel focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2 focus-visible:ring-offset-ah-midnight"
              >
                <Link href="/services">Explore Services</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
