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
      <section className="border-b border-pub-line bg-pub-alt py-14 lg:py-20">
        <div className="container-page">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-pub-muted">
              <li>
                <Link
                  href="/"
                  className="rounded-md outline-none transition-colors hover:text-pub-fg focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2 focus-visible:ring-offset-pub-alt"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true" className="flex items-center">
                <ChevronRight className="size-4 text-pub-icon" />
              </li>
              <li aria-current="page" className="font-medium text-pub-fg">
                Contact
              </li>
            </ol>
          </nav>

          <span className="mt-8 inline-flex items-center rounded-full border border-pub-line bg-pub-alt px-3 py-1 text-xs font-semibold text-pub-fg-2">
            Contact Us
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-pub-fg sm:text-4xl lg:text-5xl">
            <span className="block text-pub-fg">Let&apos;s build</span>
            <span className="block text-pub-accent">something together.</span>
          </h1>
          <p className="mt-6 max-w-3xl text-lg text-pub-fg-2">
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
          <div className="rounded-2xl border border-pub-line bg-pub-card p-6 sm:p-8 lg:col-span-7">
            <h2 className="text-xl font-bold text-pub-fg">Send us a message</h2>
            <p className="mb-6 mt-2 text-pub-fg-2">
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
