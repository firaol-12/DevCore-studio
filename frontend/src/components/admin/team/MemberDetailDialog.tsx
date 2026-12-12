"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Award,
  Briefcase,
  ExternalLink,
  FolderGit2,
  FolderKanban,
  Globe,
  Link2,
  Loader2,
  Mail,
  Pencil,
  ShieldCheck,
  Sparkles,
  User,
  Wrench,
} from "lucide-react";

import { TagListInput } from "@/components/admin/profile/TagListInput";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { MemberProfileUpdatePayload } from "@/lib/api/team";
import type { Project, TeamMember } from "@/types/admin-models";

interface MemberDetailDialogProps {
  member: TeamMember | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectsById: Map<string, Project>;
  isAdmin?: boolean;
  onDeactivate?: (id: string | number) => Promise<void>;
  onUpdateProfile?: (
    id: string | number,
    payload: MemberProfileUpdatePayload
  ) => Promise<TeamMember>;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MemberDetailDialog({
  member,
  open,
  onOpenChange,
  projectsById,
  isAdmin = false,
  onDeactivate,
  onUpdateProfile,
}: MemberDetailDialogProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editName, setEditName] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editPublic, setEditPublic] = useState(true);
  const [editSkills, setEditSkills] = useState<string[]>([]);

  if (!member) return null;

  const startEdit = () => {
    setEditName(member.full_name || "");
    setEditTitle(member.title || member.role || "");
    setEditBio(member.bio || member.short_bio || "");
    setEditPublic(member.is_public ?? true);
    setEditSkills([...(member.skills ?? [])]);
    setIsEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateProfile || isSaving) return;
    setIsSaving(true);
    try {
      await onUpdateProfile(member.id, {
        full_name: editName.trim(),
        title: editTitle.trim(),
        bio: editBio.trim(),
        is_public: editPublic,
        skills: editSkills,
        social_links: member.social_links ?? [],
      });
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const workedProjects = (member.projects_worked_on ?? []).map((projectId) => ({
    id: projectId,
    project: projectsById.get(String(projectId)),
  }));

  const tools = member.tools ?? [];
  const expertise = member.expertise ?? [];
  const achievements = member.achievements ?? [];
  const socialLinks = member.social_links ?? [];

  const hasSocialLinks = Boolean(
    socialLinks.length > 0 ||
      member.github_url ||
      member.linkedin_url ||
      member.portfolio_url
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto bg-white p-6 sm:max-w-2xl">
        {/* Header / Personal Identity */}
        <DialogHeader className="pr-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar size="lg" className="size-16 border border-slate-200">
              {member.avatar_url ? (
                <AvatarImage src={member.avatar_url} alt={member.full_name} />
              ) : null}
              <AvatarFallback className="bg-teal-700/10 text-base font-semibold text-teal-800">
                {getInitials(member.full_name)}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="text-lg font-semibold text-slate-900">
                  {member.full_name}
                </DialogTitle>
                <Badge
                  variant="outline"
                  className={
                    member.is_active
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-slate-100 text-slate-600"
                  }
                >
                  {member.is_active ? "Active Member" : "Inactive"}
                </Badge>
              </div>
              <DialogDescription className="text-sm font-medium text-teal-800">
                {member.role}
              </DialogDescription>
              {member.email && (
                <a
                  href={`mailto:${member.email}`}
                  className="inline-flex items-center gap-1.5 text-xs text-slate-500 transition-colors hover:text-slate-900"
                >
                  <Mail className="size-3.5" />
                  <span>{member.email}</span>
                </a>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5 pt-1">
          {/* 1. Personal Information */}
          <section className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <User className="size-3.5 text-teal-700" />
              Personal Information
            </h3>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] font-medium text-slate-500">
                  Full Name
                </dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900">
                  {member.full_name}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-500">
                  Email Address
                </dt>
                <dd className="mt-0.5 text-sm text-slate-800">
                  {member.email || "Not provided"}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[11px] font-medium text-slate-500">
                  Biography
                </dt>
                <dd className="mt-0.5 text-sm leading-relaxed text-slate-700">
                  {member.bio || member.short_bio || "No biography available."}
                </dd>
              </div>
            </dl>
          </section>

          {/* 2. Professional Information */}
          <section className="space-y-3 rounded-xl border border-slate-200/80 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <Briefcase className="size-3.5 text-teal-700" />
              Professional Information
            </h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-medium text-slate-500">Title / Role</p>
                <p className="mt-0.5 text-sm font-medium text-slate-900">
                  {member.title || member.role}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-500">
                  Main Responsibilities
                </p>
                <p className="mt-0.5 text-sm text-slate-700">
                  {member.responsibilities || "Not specified"}
                </p>
              </div>
            </div>

            <Separator className="bg-slate-100" />

            <div className="space-y-3">
              <div>
                <p className="mb-1.5 text-[11px] font-medium text-slate-500">
                  Skills
                </p>
                {member.skills.length === 0 ? (
                  <p className="text-xs text-slate-400">No skills listed.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {member.skills.map((skill) => (
                      <Badge
                        key={skill}
                        variant="secondary"
                        className="border border-slate-200/70 bg-slate-100 text-xs font-medium text-slate-700"
                      >
                        {skill}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                    <Wrench className="size-3" />
                    Tools
                  </p>
                  {tools.length === 0 ? (
                    <p className="text-xs text-slate-400">No tools listed.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {tools.map((tool) => (
                        <Badge
                          key={tool}
                          variant="outline"
                          className="border-slate-200 bg-white text-xs text-slate-700"
                        >
                          {tool}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <p className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                    <Sparkles className="size-3" />
                    Expertise
                  </p>
                  {expertise.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No expertise listed.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {expertise.map((area) => (
                        <Badge
                          key={area}
                          variant="outline"
                          className="border-teal-200 bg-teal-50/70 text-xs text-teal-800"
                        >
                          {area}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Contributions & Activities */}
          <section className="space-y-3 rounded-xl border border-slate-200/80 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <FolderKanban className="size-3.5 text-teal-700" />
              Contributions & Activities
            </h3>

            <div>
              <p className="mb-2 text-[11px] font-medium text-slate-500">
                Projects Worked On ({workedProjects.length})
              </p>
              {workedProjects.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No projects linked yet.
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {workedProjects.map(({ id, project }) => (
                    <div
                      key={String(id)}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/50 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-slate-900">
                          {project ? project.title : `Project #${id}`}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {project ? project.category : "Linked project"}
                        </p>
                      </div>
                      {project && (
                        <Badge
                          variant="outline"
                          className={
                            project.status === "Completed"
                              ? "shrink-0 border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700"
                              : "shrink-0 border-amber-200 bg-amber-50 text-[10px] text-amber-800"
                          }
                        >
                          {project.status}
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="mb-1 text-[11px] font-medium text-slate-500">
                Project Responsibilities
              </p>
              <p className="text-xs leading-relaxed text-slate-700">
                {member.responsibilities || "Not specified."}
              </p>
            </div>

            <div>
              <p className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <Award className="size-3" />
                Achievements
              </p>
              {achievements.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No achievements recorded yet.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {achievements.map((achievement, idx) => (
                    <li
                      key={`${achievement}-${idx}`}
                      className="flex items-start gap-2 text-xs text-slate-700"
                    >
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-teal-600" />
                      <span>{achievement}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* 4. Social & Professional Links */}
          <section className="space-y-2.5 rounded-xl border border-slate-200/80 p-4">
            <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Social & Professional Links
            </h3>
            {!hasSocialLinks ? (
              <p className="text-xs text-slate-400">
                No external links added yet.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {socialLinks.map((link, idx) => (
                  <a
                    key={`${link.platform}-${idx}`}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
                  >
                    <Link2 className="size-3.5" />
                    <span className="capitalize">{link.platform}</span>
                    <ExternalLink className="size-3 text-slate-400" />
                  </a>
                ))}
                {member.github_url && (
                  <a
                    href={member.github_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
                  >
                    <FolderGit2 className="size-3.5" />
                    <span>GitHub</span>
                    <ExternalLink className="size-3 text-slate-400" />
                  </a>
                )}
                {member.linkedin_url && (
                  <a
                    href={member.linkedin_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
                  >
                    <Link2 className="size-3.5" />
                    <span>LinkedIn</span>
                    <ExternalLink className="size-3 text-slate-400" />
                  </a>
                )}
                {member.portfolio_url && (
                  <a
                    href={member.portfolio_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
                  >
                    <Globe className="size-3.5" />
                    <span>Portfolio</span>
                    <ExternalLink className="size-3 text-slate-400" />
                  </a>
                )}
              </div>
            )}
          </section>

          {/* Read-only authorization boundary notice */}
          <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-teal-700" />
            <p>
              Directory views are read-only. You can update your own information
              in{" "}
              <Link
                href="/admin/profile"
                onClick={() => onOpenChange(false)}
                className="font-medium text-teal-700 underline underline-offset-2 hover:text-teal-800"
              >
                My Profile
              </Link>
              ; editing another member&apos;s details is restricted to
              authorized administrators.
            </p>
          </div>
        </div>

        <DialogFooter className="mt-2 flex-wrap justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && onUpdateProfile && !isEditing && (
              <Button
                type="button"
                variant="outline"
                onClick={startEdit}
                className="gap-1.5"
              >
                <Pencil className="size-3.5" />
                Edit Profile
              </Button>
            )}
            {isAdmin && member.is_active && onDeactivate && !isEditing && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  void onDeactivate(member.id).then(() => onOpenChange(false));
                }}
              >
                Deactivate Account
              </Button>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setIsEditing(false);
              onOpenChange(false);
            }}
          >
            Close
          </Button>
        </DialogFooter>

        {isEditing && (
          <form
            onSubmit={(e) => void handleSaveEdit(e)}
            className="mt-4 space-y-4 border-t border-slate-200 pt-4"
          >
            <p className="text-xs font-semibold text-slate-900">
              Admin Edit Member Profile
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Full Name</Label>
                <Input
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Title</Label>
                <Input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Bio</Label>
              <Textarea
                rows={3}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
              <span className="text-xs font-medium text-slate-700">
                Public Profile
              </span>
              <Switch checked={editPublic} onCheckedChange={setEditPublic} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Skills</Label>
              <TagListInput
                id="admin-member-skills"
                values={editSkills}
                onChange={setEditSkills}
                placeholder="Add skill"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsEditing(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSaving}
                className="bg-teal-700 text-white hover:bg-teal-800"
              >
                {isSaving && <Loader2 className="mr-1.5 size-3.5 animate-spin" />}
                Save Member Profile
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
