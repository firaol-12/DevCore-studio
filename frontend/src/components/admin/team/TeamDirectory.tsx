"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Eye,
  LayoutGrid,
  Loader2,
  RefreshCw,
  Search,
  Table as TableIcon,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import { BackendStatusBanner } from "@/components/admin/BackendStatusBanner";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAdminSession } from "@/hooks/useAdminSession";
import { useTeamData } from "@/hooks/useTeamData";
import { cn } from "@/lib/utils";
import type { TeamMember } from "@/types/admin-models";
import { MemberDetailDialog } from "./MemberDetailDialog";

type ViewMode = "grid" | "table";
const ALL_ROLES = "__all_roles__";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function TeamDirectory() {
  const { user } = useAdminSession();
  const isAdmin = user?.role === "admin";

  const {
    members,
    projectsById,
    roles,
    isLoading,
    teamError,
    isPreviewMode,
    isBackendUnavailable,
    refetch,
    enablePreviewMode,
    exitPreviewMode,
    inviteMember,
    deactivateMember,
    updateMemberProfile,
  } = useTeamData();

  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>(ALL_ROLES);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState<"member" | "admin">("member");
  const [isInviting, setIsInviting] = useState(false);

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !inviteName.trim() || isInviting) return;
    setIsInviting(true);
    try {
      await inviteMember({
        email: inviteEmail.trim(),
        full_name: inviteName.trim(),
        role: inviteRole,
      });
      setInviteEmail("");
      setInviteName("");
      setInviteRole("member");
      setInviteOpen(false);
    } finally {
      setIsInviting(false);
    }
  };

  const filteredMembers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return members.filter((member) => {
      const roleLabel = (member.title || member.role || "").trim();
      if (roleFilter !== ALL_ROLES && roleLabel !== roleFilter) {
        return false;
      }

      if (!query) return true;

      const haystack = [
        member.full_name,
        member.title ?? "",
        member.role ?? "",
        member.bio ?? "",
        member.short_bio ?? "",
        member.responsibilities ?? "",
        member.email,
        ...(member.skills ?? []),
        ...(member.tools ?? []),
        ...(member.expertise ?? []),
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [members, searchQuery, roleFilter]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || roleFilter !== ALL_ROLES;

  const clearFilters = () => {
    setSearchQuery("");
    setRoleFilter(ALL_ROLES);
  };

  return (
    <div className="space-y-6">
      <BackendStatusBanner
        isLoading={isLoading}
        isPreviewMode={isPreviewMode}
        isBackendUnavailable={isBackendUnavailable}
        endpointsLabel="/api/admin/members/"
        previewNote="Directory profiles are read-only preview records."
        onRetry={refetch}
        onEnablePreview={enablePreviewMode}
        onExitPreview={exitPreviewMode}
      />

      {/* Search, Role Filter & Layout Toolbar */}
      <Card className="border border-slate-200/90 bg-white shadow-xs ring-0">
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <Users className="size-4 text-teal-700" />
                <span>Team Directory</span>
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Browse team members, roles, responsibilities, skills, and
                project contributions
              </CardDescription>
            </div>

            <div className="flex items-center gap-2">
              {isAdmin && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setInviteOpen(true)}
                  className="gap-1.5 bg-[#16314A] text-[#E8EFF3] hover:bg-[#2E4F6B]"
                >
                  <UserPlus className="size-3.5" />
                  <span>Invite Member</span>
                </Button>
              )}

              <span className="text-xs text-slate-500 tabular-nums">
                {isLoading
                  ? "Loading..."
                  : `${filteredMembers.length} of ${members.length} members`}
              </span>

              <div
                role="group"
                aria-label="Toggle directory layout"
                className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-label="Card grid view"
                  aria-pressed={viewMode === "grid"}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
                    viewMode === "grid"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <LayoutGrid className="size-3.5" />
                  <span className="hidden sm:inline">Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  aria-label="Table view"
                  aria-pressed={viewMode === "table"}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
                    viewMode === "table"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <TableIcon className="size-3.5" />
                  <span className="hidden sm:inline">Table</span>
                </button>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, role, responsibility, or skill..."
                aria-label="Search team members"
                className="pr-8 pl-9"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <div className="w-full sm:w-60">
              <Select
                value={roleFilter}
                onValueChange={(value) => {
                  if (typeof value === "string") {
                    setRoleFilter(value);
                  }
                }}
              >
                <SelectTrigger aria-label="Filter by role" className="w-full">
                  <SelectValue>
                    {roleFilter === ALL_ROLES ? "All Roles" : roleFilter}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_ROLES}>All Roles</SelectItem>
                  {roles.map((role) => (
                    <SelectItem key={role} value={role}>
                      {role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="shrink-0 text-xs text-slate-600 hover:text-slate-900"
              >
                Clear filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Content Area: Loading / Error / Empty / Grid or Table */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Card
              key={idx}
              className="border border-slate-200/90 bg-white shadow-xs ring-0"
            >
              <CardContent className="space-y-4 py-2">
                <div className="flex items-center gap-3">
                  <Skeleton className="size-12 rounded-full" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3.5 w-24" />
                  </div>
                </div>
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-8 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : teamError && members.length === 0 ? (
        <Card className="border border-dashed border-slate-200 bg-white shadow-xs ring-0">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <AlertCircle className="size-8 text-slate-400" />
            <p className="mt-2.5 text-sm font-medium text-slate-900">
              Unable to load team members from `/api/admin/team/`
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              {teamError.message}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              className="mt-4 gap-1.5"
            >
              <RefreshCw className="size-3.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : filteredMembers.length === 0 ? (
        <Card className="border border-dashed border-slate-200 bg-white shadow-xs ring-0">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Users className="size-8 text-slate-400" />
            <p className="mt-2.5 text-sm font-medium text-slate-900">
              No matching team members found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {hasActiveFilters
                ? "Try adjusting your search query or selected role filter."
                : "No team member profiles have been returned by the backend yet."}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearFilters}
                className="mt-4"
              >
                Reset Filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : viewMode === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filteredMembers.map((member) => (
              <motion.div
                key={String(member.id)}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.2 }}
              >
                <Card
                  className="group flex h-full flex-col border border-slate-200/90 bg-white shadow-xs ring-0 transition-colors hover:border-teal-300/80"
                >
              <CardContent className="flex flex-1 flex-col justify-between gap-4 py-1">
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar
                        size="lg"
                        className="size-12 shrink-0 border border-slate-200"
                      >
                        {member.avatar_url ? (
                          <AvatarImage
                            src={member.avatar_url}
                            alt={member.full_name}
                          />
                        ) : null}
                        <AvatarFallback className="bg-teal-700/10 text-sm font-semibold text-teal-800">
                          {getInitials(member.full_name)}
                        </AvatarFallback>
                      </Avatar>

                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => setSelectedMember(member)}
                          className="truncate text-left text-sm font-semibold text-slate-900 transition-colors hover:text-teal-700 focus-visible:underline focus-visible:outline-none"
                        >
                          {member.full_name}
                        </button>
                        <p className="truncate text-xs font-medium text-teal-800">
                          {member.role}
                        </p>
                      </div>
                    </div>

                    <Badge
                      variant="outline"
                      className={cn(
                        "shrink-0 text-[10px]",
                        member.is_active
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-slate-100 text-slate-500"
                      )}
                    >
                      {member.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>

                  <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {member.bio ||
                      member.short_bio ||
                      "No biography provided."}
                  </p>

                  <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2">
                    <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                      Main Responsibility
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-700">
                      {member.responsibilities || "Not specified"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="flex min-w-0 flex-wrap gap-1">
                    {member.skills.slice(0, 2).map((skill) => (
                      <Badge
                        key={skill}
                        variant="secondary"
                        className="bg-slate-100 text-[10px] font-medium text-slate-700"
                      >
                        {skill}
                      </Badge>
                    ))}
                    {member.skills.length > 2 && (
                      <span className="self-center text-[10px] font-medium text-slate-400">
                        +{member.skills.length - 2}
                      </span>
                    )}
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedMember(member)}
                    className="shrink-0 gap-1.5 border-slate-200 text-xs text-slate-700 hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-800"
                  >
                    <Eye className="size-3.5" />
                    <span>View Details</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <Card className="border border-slate-200/90 bg-white shadow-xs ring-0">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
                  <TableHead className="pl-4">Member</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="hidden md:table-cell">
                    Short Bio
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">
                    Main Responsibility
                  </TableHead>
                  <TableHead className="pr-4 text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMembers.map((member) => (
                  <TableRow
                    key={String(member.id)}
                    className="cursor-pointer hover:bg-slate-50/70"
                    onClick={() => setSelectedMember(member)}
                  >
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-3">
                        <Avatar size="default" className="border border-slate-200">
                          {member.avatar_url ? (
                            <AvatarImage
                              src={member.avatar_url}
                              alt={member.full_name}
                            />
                          ) : null}
                          <AvatarFallback className="bg-teal-700/10 text-xs font-semibold text-teal-800">
                            {getInitials(member.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {member.full_name}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {member.email}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-teal-800">
                      {member.title || member.role}
                    </TableCell>
                    <TableCell className="hidden max-w-xs truncate text-xs text-slate-600 md:table-cell">
                      {member.bio || member.short_bio}
                    </TableCell>
                    <TableCell className="hidden max-w-xs truncate text-xs text-slate-600 lg:table-cell">
                      {member.responsibilities}
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedMember(member);
                        }}
                        className="gap-1.5 text-xs"
                      >
                        <Eye className="size-3.5" />
                        <span>View</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <MemberDetailDialog
        key={selectedMember ? String(selectedMember.id) : "none"}
        member={selectedMember}
        open={Boolean(selectedMember)}
        onOpenChange={(open) => {
          if (!open) setSelectedMember(null);
        }}
        projectsById={projectsById}
        isAdmin={isAdmin}
        onDeactivate={deactivateMember}
        onUpdateProfile={async (id, payload) => {
          const updated = await updateMemberProfile(id, payload);
          setSelectedMember(updated);
          return updated;
        }}
      />

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
            <DialogDescription className="text-xs">
              Creates an inactive account and emails a set-password link via{" "}
              <code className="font-mono text-[11px]">
                /api/admin/members/invite/
              </code>
              .
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => void handleInviteSubmit(e)}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="invite-name">Full Name</Label>
              <Input
                id="invite-name"
                required
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="Jane Doe"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="invite-email">Work Email</Label>
              <Input
                id="invite-email"
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="jane@company.com"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select
                value={inviteRole}
                onValueChange={(v) => setInviteRole(v as "member" | "admin")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">member</SelectItem>
                  <SelectItem value="admin">admin</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setInviteOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isInviting}
                className="bg-teal-700 text-white hover:bg-teal-800"
              >
                {isInviting ? (
                  <Loader2 className="mr-1.5 size-4 animate-spin" />
                ) : null}
                Send Invite
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
