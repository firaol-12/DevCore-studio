"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  KeyRound,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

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
import { Toaster } from "@/components/ui/sonner";
import { normalizeApiError } from "@/lib/admin-api-client";
import { confirmPasswordReset } from "@/lib/api/auth";

function ResetPasswordContent() {
  const router = useRouter();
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50/90 px-4 py-10 text-slate-900">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="flex size-11 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
            <Building2 className="size-5" strokeWidth={2} />
          </div>
          <h1 className="mt-3 text-xl font-semibold tracking-tight text-slate-900">
            Company Portal
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Set or Reset Your Account Password
          </p>
        </div>

        <Card className="border border-slate-200/90 bg-white shadow-xs ring-0">
          <CardHeader className="border-b border-slate-100 pb-4">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <KeyRound className="size-4 text-teal-700" />
              <span>Choose a new password</span>
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Completes account activation or password reset via{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">
                /api/auth/password-reset/confirm/
              </code>
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 pt-5">
            {missingParams && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-700" />
                <span>
                  This reset link is missing <code>uid</code> or{" "}
                  <code>token</code> query parameters. Request a new link from
                  the login page.
                </span>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {isSuccess ? (
              <div className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs text-emerald-900">
                <CheckCircle2 className="size-4 shrink-0 text-emerald-700" />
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
                  className="w-full gap-1.5 bg-teal-700 text-white hover:bg-teal-800"
                >
                  {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                  <span>Save Password</span>
                </Button>
              </form>
            )}
          </CardContent>

          <CardFooter className="border-t border-slate-100 bg-slate-50/70 px-6 py-3 text-xs text-slate-500">
            <Link
              href="/login"
              className="inline-flex items-center gap-1 transition-colors hover:text-slate-900"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back to Sign In</span>
            </Link>
          </CardFooter>
        </Card>
      </div>
      <Toaster richColors position="top-right" theme="light" />
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-xs text-slate-500">
          Loading reset form...
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
