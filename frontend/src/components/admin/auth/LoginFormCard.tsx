"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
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
import { loginAuth, requestPasswordReset } from "@/lib/api/auth";

interface LoginErrors {
  email?: string;
  password?: string;
}

export function LoginFormCard() {
  const router = useRouter();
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#08131F] via-[#16314A] to-[#2E4F6B] px-4 py-10 text-[#08131F]">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="w-full max-w-md space-y-6"
      >
        {/* Brand Identity */}
        <div className="flex flex-col items-center text-center">
          <div className="flex size-11 items-center justify-center rounded-xl bg-[#E8EFF3] text-[#16314A] shadow-md">
            <Building2 className="size-5" strokeWidth={2} />
          </div>
          <h1 className="mt-3 text-xl font-semibold tracking-tight text-[#E8EFF3]">
            Company Portal
          </h1>
          <p className="mt-1 text-xs text-[#A9BDC9]">
            Internal Admin & Team Workspace
          </p>
        </div>

        <Card className="border border-[#A9BDC9]/40 bg-white/95 shadow-xl ring-0 backdrop-blur">
          <CardHeader className="border-b border-[#E8EFF3] pb-4">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-[#08131F]">
              <Lock className="size-4 text-[#2E4F6B]" />
              <span>Sign in to your account</span>
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Authenticate via{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">
                /api/auth/login/
              </code>{" "}
              to access the dashboard
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 pt-5">
            {sessionExpired && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-950"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-700" />
                <span>
                  Your session expired or requires authentication. Please sign
                  in again.
                </span>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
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
                      className="text-xs font-medium text-teal-700 hover:text-teal-800"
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
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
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
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                  If an account matches <strong>{email}</strong>, a reset link
                  has been sent.
                </div>
              )}

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full gap-1.5 bg-[#16314A] text-[#E8EFF3] transition-colors hover:bg-[#2E4F6B]"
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
                  className="w-full text-xs text-slate-600"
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

          <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-3 text-xs text-slate-500">
            <Link
              href="/"
              className="inline-flex items-center gap-1 transition-colors hover:text-slate-900"
            >
              <ArrowLeft className="size-3.5" />
              <span>Public Website</span>
            </Link>

            <Link
              href="/admin"
              className="font-medium text-teal-700 transition-colors hover:text-teal-800"
            >
              Dashboard Preview →
            </Link>
          </CardFooter>
        </Card>
      </motion.div>
      <Toaster richColors position="top-right" theme="light" />
    </div>
  );
}
