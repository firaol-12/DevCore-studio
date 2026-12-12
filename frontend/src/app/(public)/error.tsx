"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";

function getDigest(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "digest" in error) {
    const digest = (error as { digest?: unknown }).digest;
    return typeof digest === "string" && digest.length > 0 ? digest : undefined;
  }
  return undefined;
}

export default function PublicError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest = getDigest(error);

  return (
    <div className="container-page py-16">
      <div
        role="alert"
        className="mx-auto max-w-xl rounded-2xl border border-pub-line bg-pub-card p-8 text-center sm:p-10"
      >
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle className="size-7" aria-hidden="true" />
        </div>
        <h1 className="mt-6 text-2xl font-bold tracking-tight text-pub-fg sm:text-3xl">
          Something went wrong
        </h1>
        <p className="mt-3 text-pub-fg-2">
          We hit an unexpected problem loading this page. Please try again, or head back to the
          home page.
        </p>
        {digest ? (
          <p className="mt-4 font-mono text-xs text-pub-muted">Reference: {digest}</p>
        ) : null}
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button
            type="button"
            onClick={() => retry()}
            className="h-11 rounded-full bg-cobalt px-5 text-white hover:bg-cobalt-hover"
          >
            Try Again
          </Button>
          <Button asChild variant="outline" className="h-11 rounded-full border-pub-line-strong bg-pub-card px-5 text-pub-fg hover:bg-pub-alt hover:text-pub-fg">
            <Link href="/">Back to Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
