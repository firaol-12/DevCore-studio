import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginFormCard } from "@/components/admin/auth/LoginFormCard";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Admin Sign In | DevCore Studio",
  description: "Sign in to access the internal admin dashboard.",
};

function LoginFallback() {
  return (
    <div
      data-admin-root=""
      className="flex min-h-screen items-center justify-center bg-adm-page px-4"
    >
      <Skeleton className="h-96 w-full max-w-md rounded-xl" />
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginFormCard />
    </Suspense>
  );
}
