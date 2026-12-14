"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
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
import { loginAuth, requestPasswordReset } from "@/lib/api/auth";

interface LoginErrors {
  email?: string;
  password?: string;
}

export function LoginFormCard() {
  const router = useRouter();
  const { resolved } = useTheme();
  const searchParams = useSearchParams();
  const sessionExpired = searchParams.get("reason") === "session_expired";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const validate = (): boolean => {
    const nextErrors: LoginErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (!password) {
      nextErrors.password = "Password is required.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isResetMode) {
      const trimmedEmail = email.trim();
      if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        setErrors({ email: "Enter a valid email address." });
        return;
      }
      setSubmitError(null);
      setIsSubmitting(true);
      try {
        await requestPasswordReset(trimmedEmail);
        setResetSent(true);
        toast.success("Password reset email sent", {
          description:
            "If an account exists for that email, check your inbox for the reset link.",
        });
      } catch (error) {
        const info = normalizeApiError(error);
        setSubmitError(info.message);
        toast.error("Request failed", { description: info.message });
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!validate() || isSubmitting) return;

    setSubmitError(null);
    setIsSubmitting(true);
    try {
      await loginAuth({
        email: email.trim(),
        password,
      });
      toast.success("Signed in successfully");
      router.push("/admin");
    } catch (error) {
      const info = normalizeApiError(error);
      setSubmitError(info.message);
      toast.error("Sign in failed", { description: info.message });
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
      <div
        data-public-root
        className="contents"
      >
        <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
          <ThemeToggle tone="light" />
        </div>
      </div>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-md space-y-6"
      >
        {/* Brand Identity */}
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
              <Lock className="size-4 text-adm-icon" />
              <span>Sign in to your account</span>
            </CardTitle>
            <CardDescription className="text-xs text-adm-muted">
              Authenticate via{" "}
              <code className="rounded bg-adm-fill px-1 py-0.5 font-mono text-[11px] text-adm-fg-2">
                /api/auth/login/
              </code>{" "}
              to access the dashboard
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 pt-5">
            {sessionExpired && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/15 px-3.5 py-2.5 text-xs text-amber-800 [[data-theme=dark]_&]:text-amber-300"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-700 [[data-theme=dark]_&]:text-amber-400" />
                <span>
                  Your session expired or requires authentication. Please sign
                  in again.
                </span>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-700 [[data-theme=dark]_&]:text-red-300"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-600 [[data-theme=dark]_&]:text-red-400" />
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-email" className="text-xs font-medium">
                  Work Email
                </Label>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email)
                      setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  placeholder="zikra@companyportal.dev"
                  aria-invalid={Boolean(errors.email)}
                />
                {errors.email && (
                  <p className="text-xs text-rose-600">{errors.email}</p>
                )}
              </div>

              {!isResetMode && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label
                      htmlFor="login-password"
                      className="text-xs font-medium"
                    >
                      Password
                    </Label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsResetMode(true);
                        setResetSent(false);
                        setSubmitError(null);
                        setErrors({});
                      }}
                      className="text-xs font-medium text-adm-accent hover:text-adm-accent/80"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password)
                          setErrors((prev) => ({
                            ...prev,
                            password: undefined,
                          }));
                      }}
                      placeholder="Enter your password"
                      aria-invalid={Boolean(errors.password)}
                      className="pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 text-adm-icon hover:text-adm-fg-2"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="text-xs text-rose-600">{errors.password}</p>
                  )}
                </div>
              )}

              {isResetMode && resetSent && (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-800 [[data-theme=dark]_&]:text-emerald-300">
                  If an account matches <strong>{email}</strong>, a reset link
                  has been sent.
                </div>
              )}

              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full gap-1.5 rounded-full bg-cobalt text-white hover:bg-cobalt-hover"
              >
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                <span>
                  {isResetMode ? "Send Reset Link" : "Sign In"}
                </span>
              </Button>

              {isResetMode && (
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full text-xs text-adm-fg-2"
                  onClick={() => {
                    setIsResetMode(false);
                    setResetSent(false);
                    setSubmitError(null);
                  }}
                >
                  Back to Sign In
                </Button>
              )}
            </form>
          </CardContent>

          <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-adm-line bg-adm-fill px-6 py-3 text-xs text-adm-muted">
            <Link
              href="/"
              className="inline-flex items-center gap-1 transition-colors hover:text-adm-fg"
            >
              <ArrowLeft className="size-3.5" />
              <span>Public Website</span>
            </Link>

            <Link
              href="/admin"
              className="font-medium text-adm-accent transition-colors hover:text-adm-accent/80"
            >
              Dashboard Preview →
            </Link>
          </CardFooter>
        </Card>
      </motion.div>
      <Toaster richColors position="top-right" theme={resolved} />
    </div>
  );
}
