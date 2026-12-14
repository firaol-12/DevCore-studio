"use client";

import { AlertCircle, Lock, RefreshCw, ShieldAlert, Users } from "lucide-react";

import { STATUS_TONE } from "@/components/admin/ui/status-tone";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ApiErrorInfo } from "@/lib/admin-api-client";
import type { AuthUser } from "@/lib/api/auth";
import { cn } from "@/lib/utils";
import type { TeamMember } from "@/types/admin-models";

interface AccountManagementCardProps {
  authUser: AuthUser | null;
  teamMembers: TeamMember[];
  isLoading: boolean;
  error: ApiErrorInfo | null;
  onRetry: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AccountManagementCard({
  authUser,
  teamMembers,
  isLoading,
  error,
  onRetry,
}: AccountManagementCardProps) {
  const isAdminAuthorized = authUser?.role === "admin";

  return (
    <Card className="rounded-2xl border border-adm-line bg-adm-card ring-0">
      <CardHeader className="border-b border-adm-line pb-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-adm-fg">
              <Users className="size-4 text-adm-accent" />
              <span>Role-Restricted Account Management</span>
            </CardTitle>
            <CardDescription className="text-xs text-adm-muted">
              Team accounts overview from `/api/admin/members/`
            </CardDescription>
          </div>

          <Badge
            variant="outline"
            className={
              isAdminAuthorized
                ? `text-[11px] ${STATUS_TONE.success}`
                : "border-adm-line bg-adm-fill text-[11px] text-adm-muted"
            }
          >
            <Lock className="mr-1 size-3" />
            {isAdminAuthorized
              ? "Admin Access Detected"
              : "Admin Authorization Required"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-5">
        <div className="flex items-start gap-2.5 rounded-lg border border-adm-line bg-adm-fill px-3.5 py-2.5 text-xs text-adm-fg-2">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-500" />
          <p>
            <strong className="text-adm-fg">Role-Restricted Actions:</strong> Accounts are loaded from{" "}
            <code className="rounded bg-adm-card px-1 py-0.5 font-mono text-[11px]">
              GET /api/admin/members/
            </code>
            . Admins can invite new members and deactivate accounts from the{" "}
            <strong className="text-adm-fg">Team Members</strong> page.
          </p>
        </div>

        {isLoading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        ) : error && teamMembers.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-adm-line bg-adm-fill px-4 py-8 text-center">
            <AlertCircle className="size-7 text-adm-icon" />
            <p className="mt-2 text-sm font-medium text-adm-fg">
              Unable to load team accounts
            </p>
            <p className="mt-1 max-w-md text-xs text-adm-muted">
              {error.message}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="mt-3 gap-1.5 text-xs"
            >
              <RefreshCw className="size-3.5" />
              Retry
            </Button>
          </div>
        ) : teamMembers.length === 0 ? (
          <div className="rounded-lg border border-dashed border-adm-line py-8 text-center text-xs text-adm-muted">
            No team accounts returned by the backend.
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-adm-line">
            <Table>
              <TableHeader>
                <TableRow className="bg-adm-fill hover:bg-adm-fill">
                  <TableHead className="pl-4 font-mono text-[11px] uppercase tracking-wider text-adm-muted">Account</TableHead>
                  <TableHead className="font-mono text-[11px] uppercase tracking-wider text-adm-muted">Role</TableHead>
                  <TableHead className="font-mono text-[11px] uppercase tracking-wider text-adm-muted">Status</TableHead>
                  <TableHead className="pr-4 text-right font-mono text-[11px] uppercase tracking-wider text-adm-muted">Management</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {teamMembers.map((member) => {
                  const isCurrentUser =
                    authUser && String(authUser.id) === String(member.id);
                  return (
                    <TableRow key={String(member.id)} className="border-adm-line hover:bg-adm-fill/60">
                      <TableCell className="pl-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar size="sm" className="border border-adm-line">
                            {member.avatar_url ? (
                              <AvatarImage
                                src={member.avatar_url}
                                alt={member.full_name}
                              />
                            ) : null}
                            <AvatarFallback className="bg-cobalt/10 text-[10px] font-semibold text-adm-accent">
                              {getInitials(member.full_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-adm-fg">
                              {member.full_name}
                              {isCurrentUser && (
                                <span className="ml-1.5 text-[10px] font-semibold text-adm-accent">
                                  (You)
                                </span>
                              )}
                            </p>
                            <p className="truncate text-[11px] text-adm-muted">
                              {member.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-adm-fg-2">
                        {member.role}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px]",
                            member.is_active
                              ? STATUS_TONE.success
                              : "border-adm-line bg-adm-fill text-adm-muted"
                          )}
                        >
                          {member.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <span className="inline-flex items-center gap-1 text-[11px] text-adm-muted">
                          <Lock className="size-3" />
                          <span>Pending API</span>
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
