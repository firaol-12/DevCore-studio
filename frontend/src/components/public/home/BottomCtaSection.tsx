import Link from "next/link";

import { SITE_INFO } from "@/config/site";

import { QuickInquiryForm } from "./QuickInquiryForm";
import { Reveal } from "./motion";

const DARK_FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-ah-frost focus-visible:ring-offset-2 focus-visible:ring-offset-ah-midnight";

export function BottomCtaSection() {
  return (
    <section className="relative overflow-hidden bg-ah-midnight text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-40 size-[32rem] rounded-full bg-[radial-gradient(circle,rgba(29,78,216,0.30),transparent_65%)]"
      />
      <div className="container-page relative py-20">
        <Reveal scale={0.98} y={0}>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-ah-frost">
                {"LET'S TALK"}
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                <span className="block text-white">Every great product starts with</span>
                <span className="block text-ah-frost">a real conversation.</span>
              </h2>
              <p className="mt-4 text-ah-frost">
                Tell us what you are trying to build. We will review it and reply
                with a clear next step.
              </p>
              <div className="mt-8 rounded-xl border border-ah-frost/20 bg-ah-steel/70 p-5">
                <p className="text-xs text-ah-frost">Email us directly</p>
                <a
                  href={`mailto:${SITE_INFO.contactEmail}`}
                  className={`mt-1 inline-block break-all rounded-sm font-semibold text-white hover:text-ah-frost ${DARK_FOCUS}`}
                >
                  {SITE_INFO.contactEmail}
                </a>
                <div>
                  <Link
                    href="/contact"
                    className={`mt-4 inline-flex h-10 items-center rounded-full border border-ah-frost/40 px-5 text-sm font-semibold text-white hover:bg-ah-steel ${DARK_FOCUS}`}
                  >
                    Open Full Contact Page
                  </Link>
                </div>
              </div>
            </div>
            <div className="lg:col-span-7">
              <QuickInquiryForm />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
