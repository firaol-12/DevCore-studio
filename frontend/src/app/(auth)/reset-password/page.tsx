"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

import { AdminBrandMark } from "@/components/admin/layout/AdminBrandMark";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTheme } from "@/components/providers/ThemeProvider";
import { ThemeToggle } from "@/components/public/ThemeToggle";
import { Toaster } from "@/components/ui/sonner";
import { normalizeApiError } from "@/lib/admin-api-client";
import { confirmPasswordReset } from "@/lib/api/auth";

function ResetPasswordContent() {
  const router = useRouter();
  const { resolved } = useTheme();
  const searchParams = useSearchParams();
  const uid = searchParams.get("uid") ?? "";
  const token = searchParams.get("token") ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const missingParams = !uid || !token;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (missingParams) return;

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await confirmPasswordReset({
        uid,
        token,
        new_password: newPassword,
      });
      setIsSuccess(true);
      toast.success("Password updated", {
        description: "You can now sign in with your new password.",
      });
      window.setTimeout(() => {
        router.push("/login");
      }, 1200);
    } catch (err) {
      const info = normalizeApiError(err);
      setError(info.message);
      toast.error("Could not reset password", { description: info.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      data-admin-root=""
      className="relative flex min-h-screen flex-col items-center justify-center bg-adm-page px-4 py-10 text-adm-fg"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(29,78,216,0.08),transparent_60%)]"
      />
      <div data-public-root className="contents">
        <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
          <ThemeToggle tone="light" />
        </div>
      </div>
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <AdminBrandMark size={44} />
          <h1 className="mt-3 text-xl font-semibold tracking-tight text-adm-fg">
            DevCore Studio
          </h1>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-adm-muted">
            Admin Workspace
          </p>
        </div>

        <Card className="rounded-2xl border border-adm-line bg-adm-card shadow-none ring-0">
          <CardHeader className="border-b border-adm-line pb-4">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-adm-fg">
              <KeyRound className="size-4 text-adm-icon" />
              <span>Choose a new password</span>
            </CardTitle>
            <CardDescription className="text-xs text-adm-muted">
              Completes account activation or password reset via{" "}
              <code className="rounded bg-adm-fill px-1 py-0.5 font-mono text-[11px] text-adm-fg-2">
                /api/auth/password-reset/confirm/
              </code>
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 pt-5">
            {missingParams && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/15 px-3.5 py-2.5 text-xs text-amber-800 [[data-theme=dark]_&]:text-amber-300">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-700 [[data-theme=dark]_&]:text-amber-400" />
                <span>
                  This reset link is missing <code>uid</code> or{" "}
                  <code>token</code> query parameters. Request a new link from
                  the login page.
                </span>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-700 [[data-theme=dark]_&]:text-red-300">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-600 [[data-theme=dark]_&]:text-red-400" />
                <span>{error}</span>
              </div>
            )}

            {isSuccess ? (
              <div className="flex items-center gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-3.5 py-3 text-xs text-emerald-800 [[data-theme=dark]_&]:text-emerald-300">
                <CheckCircle2 className="size-4 shrink-0 text-emerald-700 [[data-theme=dark]_&]:text-emerald-400" />
                <span>Password saved! Redirecting to sign in...</span>
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="new-password" className="text-xs font-medium">
                    New Password
                  </Label>
                  <Input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    disabled={missingParams}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="confirm-password"
                    className="text-xs font-medium"
                  >
                    Confirm Password
                  </Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    disabled={missingParams}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={missingParams || isSubmitting}
                  className="h-11 w-full gap-1.5 rounded-full bg-cobalt text-white hover:bg-cobalt-hover"
                >
                  {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                  <span>Save Password</span>
                </Button>
              </form>
            )}
          </CardContent>

          <CardFooter className="border-t border-adm-line bg-adm-fill px-6 py-3 text-xs text-adm-muted">
            <Link
              href="/login"
              className="inline-flex items-center gap-1 transition-colors hover:text-adm-fg"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back to Sign In</span>
            </Link>
          </CardFooter>
        </Card>
      </div>
      <Toaster richColors position="top-right" theme={resolved} />
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div
          data-admin-root=""
          className="flex min-h-screen items-center justify-center bg-adm-page text-xs text-adm-muted"
        >
          Loading reset form...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
