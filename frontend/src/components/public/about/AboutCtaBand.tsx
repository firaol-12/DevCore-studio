import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ABOUT_CONTENT } from "@/config/site";

export function AboutCtaBand() {
  return (
    <section className="bg-white pb-16 pt-4 lg:pb-20">
      <div className="container-page">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 sm:p-12">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {ABOUT_CONTENT.cta.heading}
            </h2>
            <p className="mt-3 text-slate-600">{ABOUT_CONTENT.cta.body}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                className="h-12 rounded-full bg-[#1D4ED8] px-7 font-semibold text-white transition-colors hover:bg-[#1E40AF] focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50"
              >
                <Link href="/team">Meet Our Team</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-12 rounded-full border border-slate-300 bg-white px-7 font-semibold text-slate-900 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 focus-visible:ring-offset-slate-50"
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
