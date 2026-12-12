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
      <section className="border-b border-slate-200 bg-slate-50 py-14 lg:py-20">
        <div className="container-page">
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
                Contact
              </li>
            </ol>
          </nav>

          <span className="mt-8 inline-flex items-center rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1D4ED8]">
            Contact Us
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            <span className="block text-[#0B1120]">Let&apos;s build</span>
            <span className="block text-[#1D4ED8]">something together.</span>
          </h1>
          <p className="mt-6 max-w-3xl text-lg text-slate-600">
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
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
            <h2 className="text-xl font-bold text-slate-900">Send us a message</h2>
            <p className="mb-6 mt-2 text-slate-600">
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
