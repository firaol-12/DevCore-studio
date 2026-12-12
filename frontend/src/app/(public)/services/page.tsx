import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";

import { EngagementProcess } from "@/components/public/services/EngagementProcess";
import { ServicesShowcase } from "@/components/public/services/ServicesShowcase";
import { ServicesShowcaseSkeleton } from "@/components/public/services/ServicesShowcaseSkeleton";
import { Button } from "@/components/ui/button";
import { SITE_INFO } from "@/config/site";

export const metadata: Metadata = {
  title: `Services | ${SITE_INFO.name}`,
  description:
    "Explore the engineering services we offer and how we work with clients from first conversation to delivery.",
};

export default function ServicesPage() {
  return (
    <>
      <section className="border-b border-ah-frost/50 bg-ah-ice py-14 lg:py-20">
        <div className="container-page">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-ah-muted-text">
              <li>
                <Link
                  href="/"
                  className="rounded-md outline-none transition-colors hover:text-ah-midnight focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true" className="flex items-center">
                <ChevronRight className="size-4 text-ah-muted" />
              </li>
              <li aria-current="page" className="font-medium text-ah-midnight">
                Services
              </li>
            </ol>
          </nav>

          <span className="mt-8 inline-flex items-center rounded-full border border-ah-frost/50 bg-ah-ice px-3 py-1 text-xs font-semibold text-ah-marine">
            Services
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-ah-midnight sm:text-4xl lg:text-5xl">
            <span className="block text-ah-midnight">Engineering services</span>
            <span className="block text-cobalt">built for production.</span>
          </h1>
          <p className="mt-6 max-w-3xl text-lg text-ah-marine">
            End-to-end capabilities across web, Flutter mobile, applied AI,
            cybersecurity, and UI/UX—delivered in-house by one cohesive
            engineering team.
          </p>
        </div>
      </section>

      <section className="container-page py-16">
        <Suspense fallback={<ServicesShowcaseSkeleton />}>
          <ServicesShowcase />
        </Suspense>
      </section>

      <EngagementProcess />

      <section>
        <div className="container-page py-16">
          <div className="rounded-2xl border border-ah-frost/20 bg-ah-midnight p-8 sm:p-12 lg:p-16">
            <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  Not sure which service fits your product?
                </h2>
                <p className="mt-3 text-ah-frost">
                  Share your goals and constraints—we&apos;ll recommend the
                  cleanest technical path forward.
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
                  <Link href="/projects">See Our Work</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
