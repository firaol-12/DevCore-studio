import type { Metadata } from "next";
import Link from "next/link";

import { SITE_INFO } from "@/config/site";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: `Page Not Found | ${SITE_INFO.name}`,
  robots: { index: false, follow: false },
};

function BrandMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="28" height="28" rx="6" fill="#1D4ED8" />
      <path d="M9 8h6a6 6 0 0 1 0 12H9V8Z" fill="#FFFFFF" />
      <rect x="12" y="11.5" width="3" height="5" fill="#1D4ED8" />
    </svg>
  );
}

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 py-16 text-center text-slate-900">
      <Link href="/" className="inline-flex items-center gap-2.5 font-semibold text-slate-900">
        <BrandMark />
        <span>{SITE_INFO.name}</span>
      </Link>
      <p className="mt-12 font-mono text-7xl font-semibold tracking-tight text-[#1D4ED8] sm:text-8xl">
        404
      </p>
      <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Page not found</h1>
      <p className="mx-auto mt-4 max-w-md text-slate-600">
        The page you are looking for does not exist, may have moved, or the address was mistyped.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button asChild className="h-11 bg-[#1D4ED8] px-5 text-white hover:bg-[#1E40AF]">
          <Link href="/">Go Home</Link>
        </Button>
        <Button asChild variant="outline" className="h-11 px-5">
          <Link href="/projects">Browse Projects</Link>
        </Button>
      </div>
    </main>
  );
}
