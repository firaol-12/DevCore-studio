import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ABOUT_CONTENT } from "@/config/site";

export function AboutCtaBand() {
  return (
    <section className="bg-white pb-16 pt-4 lg:pb-20">
      <div className="container-page">
        <div className="rounded-2xl border border-ah-frost/50 bg-ah-ice p-8 sm:p-12">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-ah-midnight sm:text-3xl">
              {ABOUT_CONTENT.cta.heading}
            </h2>
            <p className="mt-3 text-ah-marine">{ABOUT_CONTENT.cta.body}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                className="h-12 rounded-full bg-cobalt px-7 font-semibold text-white transition-colors hover:bg-cobalt-hover focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2 focus-visible:ring-offset-ah-ice"
              >
                <Link href="/team">Meet Our Team</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-12 rounded-full border border-ah-frost/70 bg-white px-7 font-semibold text-ah-midnight transition-colors hover:bg-ah-ice hover:text-ah-midnight focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2 focus-visible:ring-offset-ah-ice"
              >
                <Link href="/contact">Start a Project</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
