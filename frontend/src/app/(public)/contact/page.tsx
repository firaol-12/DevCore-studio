import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";

import { ContactForm } from "@/components/public/contact/ContactForm";
import { ContactFormSkeleton } from "@/components/public/contact/ContactFormSkeleton";
import { ContactInfoPanel } from "@/components/public/contact/ContactInfoPanel";
import { SITE_INFO } from "@/config/site";

export const metadata: Metadata = {
  title: `Contact | ${SITE_INFO.name}`,
  description:
    "Get in touch with our team to discuss your project, ask a question, or start a conversation.",
};

export default function ContactPage() {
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
                Contact
              </li>
            </ol>
          </nav>

          <span className="mt-8 inline-flex items-center rounded-full border border-ah-frost/50 bg-ah-ice px-3 py-1 text-xs font-semibold text-ah-marine">
            Contact Us
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-ah-midnight sm:text-4xl lg:text-5xl">
            <span className="block text-ah-midnight">Let&apos;s build</span>
            <span className="block text-cobalt">something together.</span>
          </h1>
          <p className="mt-6 max-w-3xl text-lg text-ah-marine">
            Share what you&apos;re planning—whether it&apos;s a web platform,
            Flutter mobile app, AI integration, or security review—and our team
            will respond with clear next steps.
          </p>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <ContactInfoPanel />
          </div>
          <div className="rounded-2xl border border-ah-frost/50 bg-white p-6 sm:p-8 lg:col-span-7">
            <h2 className="text-xl font-bold text-ah-midnight">Send us a message</h2>
            <p className="mb-6 mt-2 text-ah-marine">
              Tell us about your scope, timeline, or goals and we&apos;ll follow
              up within 1–2 business days.
            </p>
            <Suspense fallback={<ContactFormSkeleton />}>
              <ContactForm />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}
