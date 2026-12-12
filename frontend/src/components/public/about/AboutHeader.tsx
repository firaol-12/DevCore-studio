import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ABOUT_CONTENT } from "@/config/site";
import { FadeUp } from "@/components/public/home/FadeUp";

export function AboutHeader() {
  const { intro, headline } = ABOUT_CONTENT;

  return (
    <section className="border-b border-slate-200 bg-slate-50 py-14 lg:py-20">
      <div className="container-page">
        <FadeUp>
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
                About Us
              </li>
            </ol>
          </nav>

          <span className="mt-8 inline-flex items-center rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1D4ED8]">
            About Us
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            <span className="block text-slate-900">{headline.lead}</span>
            <span className="block text-[#1D4ED8]">{headline.accent}</span>
          </h1>
          <p className="mt-6 max-w-3xl text-lg text-slate-600">{intro}</p>
        </FadeUp>
      </div>
    </section>
  );
}
