import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ABOUT_CONTENT } from "@/config/site";
import { FadeUp } from "@/components/public/home/FadeUp";

export function AboutHeader() {
  const { intro, headline } = ABOUT_CONTENT;

  return (
    <section className="border-b border-pub-line bg-pub-alt py-14 lg:py-20">
      <div className="container-page">
        <FadeUp>
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-pub-muted">
              <li>
                <Link
                  href="/"
                  className="rounded-md outline-none transition-colors hover:text-pub-fg focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true" className="flex items-center">
                <ChevronRight className="size-4 text-pub-icon" />
              </li>
              <li aria-current="page" className="font-medium text-pub-fg">
                About Us
              </li>
            </ol>
          </nav>

          <span className="mt-8 inline-flex items-center rounded-full border border-pub-line bg-pub-alt px-3 py-1 text-xs font-semibold text-pub-fg-2">
            About Us
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-pub-fg sm:text-4xl lg:text-5xl">
            <span className="block text-pub-fg">{headline.lead}</span>
            <span className="block text-pub-accent">{headline.accent}</span>
          </h1>
          <p className="mt-6 max-w-3xl text-lg text-pub-fg-2">{intro}</p>
        </FadeUp>
      </div>
    </section>
  );
}
