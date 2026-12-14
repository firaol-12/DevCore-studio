"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  ExternalLink,
  Globe,
  Link2,
  Loader2,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  UserCircle,
  X,
} from "lucide-react";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { ApiErrorInfo } from "@/lib/admin-api-client";
import type { ProfileUpdatePayload } from "@/lib/api/profile";
import type {
  SocialLink,
  SocialPlatform,
  TeamMember,
} from "@/types/admin-models";
import { TagListInput } from "./TagListInput";

interface PersonalProfileSectionProps {
  profile: TeamMember | null;
  isLoading: boolean;
  error: ApiErrorInfo | null;
  onRetry: () => void;
  onSaveProfile: (payload: ProfileUpdatePayload) => Promise<TeamMember>;
}

interface ProfileFormErrors {
  full_name?: string;
  photo?: string;
}

const PLATFORMS: SocialPlatform[] = [
  "github",
  "linkedin",
  "portfolio",
  "twitter",
  "other",
];

function getInitials(name?: string): string {
  if (!name) return "ME";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function PersonalProfileSection({
  profile,
  isLoading,
  error,
  onRetry,
  onSaveProfile,
}: PersonalProfileSectionProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [fullName, setFullName] = useState("");
  const [title, setTitle] = useState("");
  const [bio, setBio] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [skills, setSkills] = useState<string[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<ProfileFormErrors>({});

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const startEditing = () => {
    if (!profile) return;
    setFullName(profile.full_name || "");
    setTitle(profile.title || profile.role || "");
    setBio(profile.bio || profile.short_bio || "");
    setIsPublic(profile.is_public ?? true);
    setSkills([...(profile.skills ?? [])]);

    if (Array.isArray(profile.social_links) && profile.social_links.length > 0) {
      setSocialLinks(profile.social_links.map((s) => ({ ...s })));
    } else {
      const legacy: SocialLink[] = [];
      if (profile.github_url) {
        legacy.push({ platform: "github", url: profile.github_url });
      }
      if (profile.linkedin_url) {
        legacy.push({ platform: "linkedin", url: profile.linkedin_url });
      }
      if (profile.portfolio_url) {
        legacy.push({ platform: "portfolio", url: profile.portfolio_url });
      }
      setSocialLinks(legacy);
    }

    setPhotoFile(null);
    setPhotoPreviewUrl(null);
    setFormErrors({});
    setIsEditing(true);
  };

  const cancelEditing = () => {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
    setFormErrors({});
    setIsEditing(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setFormErrors((prev) => ({
        ...prev,
        photo: "Please upload a JPEG, PNG, or WebP image.",
      }));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormErrors((prev) => ({
        ...prev,
        photo: "Profile photo must be 5 MB or smaller.",
      }));
      return;
    }

    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }

    setFormErrors((prev) => ({ ...prev, photo: undefined }));
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  };

  const clearPendingPhoto = () => {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSaving) return;

    if (!fullName.trim() || fullName.trim().length < 2) {
      setFormErrors({
        full_name: "Full name is required (at least 2 characters).",
      });
      return;
    }

    setIsSaving(true);
    try {
      await onSaveProfile({
        full_name: fullName.trim(),
        title: title.trim(),
        bio: bio.trim(),
        is_public: isPublic,
        skills,
        social_links: socialLinks
          .map((item) => ({
            platform: item.platform,
            url: item.url.trim(),
          }))
          .filter((item) => item.url.length > 0),
        photoFile,
      });

      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
      setPhotoFile(null);
      setPhotoPreviewUrl(null);
      setIsEditing(false);
    } catch {
      // Handled by useProfileWorkspace
    } finally {
      setIsSaving(false);
    }
  };

  const displayPhoto =
    photoPreviewUrl ?? profile?.photo ?? profile?.avatar_url ?? undefined;

  return (
    <Card className="rounded-2xl border border-adm-line bg-adm-card ring-0">
      <CardHeader className="border-b border-adm-line pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-adm-fg">
              <UserCircle className="size-4 text-adm-accent" />
              <span>My Profile</span>
            </CardTitle>
            <CardDescription className="text-xs text-adm-muted">
              Synced with{" "}
              <code className="font-mono text-[11px]">
                /api/admin/me/profile/
              </code>
            </CardDescription>
          </div>

          {profile && !isEditing ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={startEditing}
              className="gap-1.5"
            >
              <Pencil className="size-3.5" />
              <span>Edit Profile</span>
            </Button>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
        ) : error && !profile ? (
          <div className={`flex flex-wrap items-center justify-between gap-3 rounded-lg px-4 py-3 text-xs ${STATUS_TONE.danger}`}>
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              <span>{error.message}</span>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>
              <RefreshCw className="mr-1.5 size-3.5" />
              Retry
            </Button>
          </div>
        ) : !profile ? (
          <p className="text-xs text-adm-muted">No profile loaded.</p>
        ) : isEditing ? (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
            <div className="flex flex-wrap items-center gap-4">
              <Avatar className="size-16 border border-adm-line">
                <AvatarImage src={displayPhoto} alt={fullName} />
                <AvatarFallback className="bg-cobalt/10 text-sm font-semibold text-adm-accent">
                  {getInitials(fullName)}
                </AvatarFallback>
              </Avatar>

              <div className="space-y-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="mr-1.5 size-3.5" />
                    Upload Photo
                  </Button>
                  {photoFile ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={clearPendingPhoto}
                    >
                      <X className="mr-1 size-3.5" />
                      Clear
                    </Button>
                  ) : null}
                </div>
                {formErrors.photo ? (
                  <p className="text-xs text-rose-600">{formErrors.photo}</p>
                ) : (
                  <p className="text-[11px] text-adm-muted">
                    JPEG, PNG, or WebP (max 5 MB)
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="prof-name">
                  Full Name <span className="text-rose-500">*</span>
                </Label>
                <Input
                  id="prof-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
                {formErrors.full_name ? (
                  <p className="text-xs text-rose-600">
                    {formErrors.full_name}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prof-title">Title</Label>
                <Input
                  id="prof-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Senior Backend Engineer"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prof-bio">Bio</Label>
              <Textarea
                id="prof-bio"
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell visitors about your background and focus..."
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-adm-line bg-adm-fill px-3.5 py-2.5">
              <div>
                <p className="text-xs font-medium text-adm-fg">
                  Public Profile Visibility
                </p>
                <p className="text-[11px] text-adm-muted">
                  Show your profile on the public team page
                </p>
              </div>
              <Switch checked={isPublic} onCheckedChange={setIsPublic} />
            </div>

            <div className="space-y-1.5">
              <Label>Skills</Label>
              <TagListInput
                id="prof-skills"
                values={skills}
                onChange={setSkills}
                placeholder="Add skill (e.g. TypeScript, PostgreSQL)"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Social Links</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setSocialLinks((prev) => [
                      ...prev,
                      { platform: "github", url: "" },
                    ])
                  }
                >
                  <Plus className="mr-1 size-3.5" />
                  Add Link
                </Button>
              </div>

              {socialLinks.map((link, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Select
                    value={link.platform}
                    onValueChange={(val) =>
                      setSocialLinks((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, platform: val as SocialPlatform }
                            : item
                        )
                      )
                    }
                  >
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PLATFORMS.map((p) => (
                        <SelectItem key={p} value={p}>
                          {p}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    value={link.url}
                    onChange={(e) =>
                      setSocialLinks((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, url: e.target.value } : item
                        )
                      )
                    }
                    placeholder="https://..."
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setSocialLinks((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 className="size-4 text-adm-icon" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={cancelEditing}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                className="rounded-full bg-cobalt text-white hover:bg-cobalt-hover"
              >
                {isSaving ? (
                  <Loader2 className="mr-1.5 size-4 animate-spin" />
                ) : (
                  <Save className="mr-1.5 size-4" />
                )}
                Save Profile
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <Avatar className="size-16 border border-adm-line">
                  <AvatarImage src={displayPhoto} alt={profile.full_name} />
                  <AvatarFallback className="bg-cobalt/10 text-sm font-semibold text-adm-accent">
                    {getInitials(profile.full_name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-base font-semibold text-adm-fg">
                    {profile.full_name}
                  </h3>
                  <p className="text-xs font-medium text-adm-accent">
                    {profile.title || profile.role}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-adm-muted">
                    <Mail className="size-3" />
                    <span>{profile.email}</span>
                  </p>
                </div>
              </div>

              <Badge
                variant="outline"
                className={
                  profile.is_public !== false
                    ? STATUS_TONE.success
                    : "border-adm-line bg-adm-fill text-[11px] text-adm-muted"
                }
              >
                <Globe className="mr-1 size-3" />
                {profile.is_public !== false ? "Public Profile" : "Hidden"}
              </Badge>
            </div>

            <Separator className="bg-adm-line" />

            <div>
              <p className="mb-1 font-mono text-[11px] uppercase tracking-wider text-adm-muted">
                Bio
              </p>
              <p className="text-xs leading-relaxed text-adm-fg-2">
                {profile.bio || profile.short_bio || "No bio added yet."}
              </p>
            </div>

            <div>
              <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-adm-muted">
                Skills
              </p>
              {profile.skills.length === 0 ? (
                <p className="text-xs text-adm-muted">No skills added yet.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {profile.skills.map((skill) => (
                    <Badge
                      key={skill}
                      variant="secondary"
                      className="text-xs font-normal"
                    >
                      {skill}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {(profile.social_links?.length ?? 0) > 0 && (
              <div>
                <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-adm-muted">
                  Social Links
                </p>
                <div className="flex flex-wrap gap-2">
                  {profile.social_links?.map((link, idx) => (
                    <a
                      key={`${link.platform}-${idx}`}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-adm-line px-3 py-1.5 text-xs font-medium text-adm-fg-2 hover:bg-adm-fill"
                    >
                      <Link2 className="size-3.5" />
                      <span className="capitalize">{link.platform}</span>
                      <ExternalLink className="size-3 text-adm-icon" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
