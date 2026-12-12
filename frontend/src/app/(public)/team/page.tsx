import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";

import { TeamDataSection } from "@/components/public/team/TeamDataSection";
import { TeamDirectorySkeleton } from "@/components/public/team/TeamDirectorySkeleton";
import { SITE_INFO } from "@/config/site";

export const metadata: Metadata = {
  title: `Our Team | ${SITE_INFO.name}`,
  description:
    "Meet the people behind our work, with their roles, skills and the projects they have contributed to.",
};

export default function TeamPage() {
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
                Our Team
              </li>
            </ol>
          </nav>

          <span className="mt-8 inline-flex items-center rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1D4ED8]">
            Our Team
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            <span className="block text-[#0B1120]">The engineers</span>
            <span className="block text-[#1D4ED8]">behind the code.</span>
          </h1>
          <p className="mt-6 max-w-3xl text-lg text-slate-600">
            Meet the four-person studio behind DevCore Studio—search by name,
            role, or skill, and open any profile to explore their work.
          </p>
        </div>
      </section>

      <Suspense fallback={<TeamDirectorySkeleton />}>
        <TeamDataSection />
      </Suspense>
    </>
  );
}
