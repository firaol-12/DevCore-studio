import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ABOUT_CONTENT } from "@/config/site";
import { FadeUp } from "@/components/public/home/FadeUp";

export function AboutHeader() {
  const { intro, headline } = ABOUT_CONTENT;

  return (
    <section className="border-b border-ah-frost/50 bg-ah-ice py-14 lg:py-20">
      <div className="container-page">
        <FadeUp>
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
                About Us
              </li>
            </ol>
          </nav>

          <span className="mt-8 inline-flex items-center rounded-full border border-ah-frost/50 bg-ah-ice px-3 py-1 text-xs font-semibold text-ah-marine">
            About Us
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-ah-midnight sm:text-4xl lg:text-5xl">
            <span className="block text-ah-midnight">{headline.lead}</span>
            <span className="block text-cobalt">{headline.accent}</span>
          </h1>
          <p className="mt-6 max-w-3xl text-lg text-ah-marine">{intro}</p>
        </FadeUp>
      </div>
    </section>
  );
}
