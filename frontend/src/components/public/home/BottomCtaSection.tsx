import Link from "next/link";

import { Button } from "@/components/ui/button";

export function BottomCtaSection() {
  return (
    <section className="bg-white py-20">
      <div className="container-page">
        <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-8 text-white sm:p-12 lg:p-16">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Have a project in mind? Let&apos;s build it together.
            </h2>
            <p className="mt-4 text-lg text-slate-300">
              Tell us what you are trying to build. We will review your idea and
              get back to you with a clear next step.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                className="h-11 bg-[#1D4ED8] px-6 text-base text-white hover:bg-[#1E40AF] focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1120]"
              >
                <Link href="/contact">Start a Project</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-11 border-slate-600 bg-transparent px-6 text-base text-white hover:bg-slate-800 hover:text-white focus-visible:ring-2 focus-visible:ring-blue-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1120]"
              >
                <Link href="/services">Explore Services</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
