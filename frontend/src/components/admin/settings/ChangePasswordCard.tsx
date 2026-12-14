"use client";

import { useState } from "react";
import { KeyRound, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { normalizeApiError } from "@/lib/admin-api-client";
import { requestPasswordReset } from "@/lib/api/auth";

interface ChangePasswordCardProps {
  email?: string;
}

export function ChangePasswordCard({ email }: ChangePasswordCardProps) {
  const [targetEmail, setTargetEmail] = useState(email ?? "");
  const [isSending, setIsSending] = useState(false);

  const effectiveEmail = targetEmail.trim() || email || "";

  const handleSendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveEmail || isSending) return;
    setIsSending(true);
    try {
      await requestPasswordReset(effectiveEmail);
      toast.success("Password reset link sent", {
        description: `Check ${effectiveEmail} for the reset link (rate-limited to 5/hour).`,
      });
    } catch (err) {
      const info = normalizeApiError(err);
      toast.error("Could not send reset link", { description: info.message });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Card className="rounded-2xl border border-adm-line bg-adm-card ring-0">
      <CardHeader className="border-b border-adm-line pb-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold text-adm-fg">
          <KeyRound className="size-4 text-adm-accent" />
          <span>Reset Password</span>
        </CardTitle>
        <CardDescription className="text-xs text-adm-muted">
          Send a password reset link via{" "}
          <code className="font-mono text-[11px]">
            POST /api/auth/password-reset/
          </code>
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-5">
        <form onSubmit={(e) => void handleSendReset(e)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reset-email" className="text-xs font-medium">
              Account Email
            </Label>
            <Input
              id="reset-email"
              type="email"
              required
              value={effectiveEmail}
              onChange={(e) => setTargetEmail(e.target.value)}
              placeholder="you@company.com"
            />
          </div>

          <Button
            type="submit"
            disabled={!effectiveEmail || isSending}
            className="w-full gap-1.5 rounded-full bg-cobalt text-white hover:bg-cobalt-hover"
          >
            {isSending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Mail className="size-4" />
            )}
            <span>Email Password Reset Link</span>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
