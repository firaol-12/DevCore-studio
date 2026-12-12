import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginFormCard } from "@/components/admin/auth/LoginFormCard";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Admin Sign In | Company Portal",
  description: "Sign in to access the internal admin dashboard.",
};

function LoginFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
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
