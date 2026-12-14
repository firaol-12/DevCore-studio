"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  Loader2,
  LogOut,
  Mail,
  RefreshCw,
  Shield,
  UserCheck,
} from "lucide-react";

import { STATUS_TONE } from "@/components/admin/ui/status-tone";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { ApiErrorInfo } from "@/lib/admin-api-client";
import type { AuthUser } from "@/lib/api/auth";
import type { TeamMember } from "@/types/admin-models";

interface AccountOverviewCardProps {
  authUser: AuthUser | null;
  profile: TeamMember | null;
  isLoading: boolean;
  isLoggingOut: boolean;
  error: ApiErrorInfo | null;
  onRetry: () => void;
  onLogout: () => Promise<void>;
}

function getInitials(name?: string): string {
  if (!name) return "AD";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AccountOverviewCard({
  authUser,
  profile,
  isLoading,
  isLoggingOut,
  error,
  onRetry,
  onLogout,
}: AccountOverviewCardProps) {
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  const displayName =
    profile?.full_name || authUser?.full_name || "Unauthenticated Session";
  const displayEmail = profile?.email || authUser?.email || "Not connected";
  const displayRole = profile?.role || authUser?.role || "Unknown role";
  const isActive = profile?.is_active ?? authUser?.is_active ?? false;
  const isAuthenticated = Boolean(authUser || profile);

  return (
    <>
      <Card className="rounded-2xl border border-adm-line bg-adm-card ring-0">
        <CardHeader className="border-b border-adm-line pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-adm-fg">
                <UserCheck className="size-4 text-adm-accent" />
                <span>Account Information</span>
              </CardTitle>
              <CardDescription className="text-xs text-adm-muted">
                Active session details from `/api/auth/me/` and
                `/api/admin/profile/`
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
              >
                <Link href="/admin/profile">
                  <span>Edit Profile</span>
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </Button>

              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={!isAuthenticated || isLoggingOut}
                onClick={() => setConfirmLogoutOpen(true)}
                className="gap-1.5 text-xs"
              >
                <LogOut className="size-3.5" />
                <span>Logout</span>
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-5">
          {isLoading ? (
            <div className="flex items-center gap-4">
              <Skeleton className="size-14 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-3.5 w-60" />
              </div>
            </div>
          ) : error && !isAuthenticated ? (
            <div className="flex flex-col items-start justify-between gap-3 rounded-lg border border-dashed border-adm-line bg-adm-fill p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-adm-icon" />
                <div className="text-xs">
                  <p className="font-medium text-adm-fg">
                    No active session loaded from `/api/auth/me/`
                  </p>
                  <p className="mt-0.5 text-adm-muted">{error.message}</p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRetry}
                className="shrink-0 gap-1.5 text-xs"
              >
                <RefreshCw className="size-3.5" />
                <span>Retry</span>
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex items-center gap-3 sm:col-span-2">
                <Avatar size="lg" className="size-12 border border-adm-line">
                  {profile?.avatar_url ? (
                    <AvatarImage src={profile.avatar_url} alt={displayName} />
                  ) : null}
                  <AvatarFallback className="bg-cobalt/10 text-sm font-semibold text-adm-accent">
                    {getInitials(displayName)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-adm-fg">
                      {displayName}
                    </p>
                    <Badge
                      variant="outline"
                      className={
                        isActive
                          ? `text-[10px] ${STATUS_TONE.success}`
                          : "border-adm-line bg-adm-fill text-[10px] text-adm-muted"
                      }
                    >
                      {isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-adm-muted">
                    <Mail className="size-3.5 shrink-0" />
                    <span>{displayEmail}</span>
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-adm-line bg-adm-fill px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-adm-muted">
                  Assigned Role
                </p>
                <p className="mt-0.5 truncate text-sm font-medium text-adm-fg">
                  {displayRole}
                </p>
              </div>

              <div className="rounded-lg border border-adm-line bg-adm-fill px-3.5 py-2.5">
                <p className="flex items-center gap-1 text-[11px] font-medium text-adm-muted">
                  <Shield className="size-3" />
                  <span>Access Tier</span>
                </p>
                <p className="mt-0.5 text-sm font-medium text-adm-fg">
                  {authUser?.is_staff || authUser?.is_superuser
                    ? "Authorized Admin"
                    : "Team Member"}
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={confirmLogoutOpen} onOpenChange={setConfirmLogoutOpen}>
        <AlertDialogContent className="bg-adm-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Sign out of Admin Dashboard?</AlertDialogTitle>
            <AlertDialogDescription>
              Your current session will end and you will need to sign in again
              to access private dashboard sections and weekly journals.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoggingOut}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isLoggingOut}
              onClick={() => void onLogout()}
              className="gap-1.5"
            >
              {isLoggingOut && <Loader2 className="size-3.5 animate-spin" />}
              <span>Sign Out</span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
