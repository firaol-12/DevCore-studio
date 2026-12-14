"use client";

import { useRef, useState } from "react";
import { Image as ImageIcon, Loader2, Plus, Save, Trash2, Upload } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type {
  ContentEnvelope,
  SiteSettingsContent,
  SocialLink,
  SocialPlatform,
} from "@/types/admin-models";
import { ContentEnvelopeBar } from "./ContentEnvelopeBar";

interface SiteSettingsEditorCardProps {
  envelope: ContentEnvelope<SiteSettingsContent> | null;
  publishable?: boolean;
  isAdmin: boolean;
  savingKey: string | null;
  onSave: (
    payload: Partial<SiteSettingsContent>,
    expectedRevision?: number
  ) => Promise<unknown>;
  onPublish: (revision?: number) => Promise<unknown>;
  onUploadLogo: (file: File) => Promise<unknown>;
  onRemoveLogo: () => Promise<unknown>;
}

const PLATFORMS: SocialPlatform[] = [
  "github",
  "linkedin",
  "portfolio",
  "twitter",
  "other",
];

const ALLOWED_LOGO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_LOGO_BYTES = 2 * 1024 * 1024;

export function SiteSettingsEditorCard({
  envelope,
  publishable,
  isAdmin,
  savingKey,
  onSave,
  onPublish,
  onUploadLogo,
  onRemoveLogo,
}: SiteSettingsEditorCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const draft = envelope?.draft;
  const [teamName, setTeamName] = useState(draft?.team_name ?? "");
  const [contactEmail, setContactEmail] = useState(draft?.contact_email ?? "");
  const [phone, setPhone] = useState(draft?.phone ?? "");
  const [footerText, setFooterText] = useState(draft?.footer_text ?? "");
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>(
    Array.isArray(draft?.social_links) ? draft.social_links : []
  );

  const isSaving = savingKey === "save:site-settings";
  const isPublishing = savingKey === "publish:site-settings";
  const isLogoBusy = savingKey === "logo";
  const canPublish =
    publishable ?? Boolean(teamName.trim() && contactEmail.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(
      {
        team_name: teamName.trim(),
        contact_email: contactEmail.trim(),
        phone: phone.trim(),
        footer_text: footerText.trim(),
        social_links: socialLinks
          .map((item) => ({
            platform: item.platform,
            url: item.url.trim(),
          }))
          .filter((item) => item.url.length > 0),
      },
      envelope?.revision
    );
  };

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_LOGO_TYPES.includes(file.type)) {
      toast.error("Invalid logo format", {
        description: "Only JPEG, PNG, or WebP images are allowed (no SVG).",
      });
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      toast.error("Logo too large", {
        description: "Maximum allowed file size is 2 MB.",
      });
      return;
    }
    await onUploadLogo(file);
  };

  const addSocialLink = () => {
    if (socialLinks.length >= 10) return;
    setSocialLinks((prev) => [...prev, { platform: "github", url: "" }]);
  };

  const updateSocialLink = (
    index: number,
    patch: Partial<SocialLink>
  ) => {
    setSocialLinks((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const removeSocialLink = (index: number) => {
    setSocialLinks((prev) => prev.filter((_, idx) => idx !== index));
  };

  return (
    <Card className="rounded-2xl border border-adm-line bg-adm-card ring-0">
      <CardHeader className="border-b border-adm-line pb-4">
        <CardTitle className="text-base font-semibold text-adm-fg">
          Site Settings &amp; Logo
        </CardTitle>
        <CardDescription className="text-xs text-adm-muted">
          Team name, contact details, social links, footer text, and brand logo.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        <ContentEnvelopeBar
          state={envelope?.state}
          revision={envelope?.revision}
          updatedAt={envelope?.updated_at}
          publishedAt={envelope?.published_at}
          publishable={canPublish}
          isAdmin={isAdmin}
          isSaving={isSaving}
          isPublishing={isPublishing}
          onPublish={() => void onPublish(envelope?.revision)}
        />

        {/* Logo uploader */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-adm-line bg-adm-fill p-3.5">
          <div className="flex items-center gap-3">
            <div className="flex size-14 items-center justify-center overflow-hidden rounded-lg border border-adm-line bg-adm-card">
              {envelope?.draft?.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={envelope.draft.logo_url}
                  alt="Site logo"
                  className="h-full w-full object-contain"
                />
              ) : (
                <ImageIcon className="size-5 text-adm-icon" />
              )}
            </div>
            <div>
              <p className="text-xs font-medium text-adm-fg">Draft Logo</p>
              <p className="text-[11px] text-adm-muted">
                JPEG, PNG, or WebP · Max 2 MB (no SVG)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => void handleLogoChange(e)}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLogoBusy}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full border-adm-line-strong text-adm-fg hover:bg-adm-fill"
            >
              {isLogoBusy ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <Upload className="mr-1.5 size-3.5" />
              )}
              Upload Logo
            </Button>
            {envelope?.draft?.logo_url ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isLogoBusy}
                onClick={() => void onRemoveLogo()}
                className="rounded-full border-adm-line-strong text-red-600 hover:bg-red-500/10 hover:text-red-600"
              >
                <Trash2 className="mr-1.5 size-3.5" />
                Clear
              </Button>
            ) : null}
          </div>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ss-team-name">
                Team Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="ss-team-name"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Acme Engineering"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ss-contact-email">
                Contact Email <span className="text-red-500">*</span>
              </Label>
              <Input
                id="ss-contact-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="hello@company.com"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ss-phone">Phone</Label>
            <Input
              id="ss-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (555) 123-4567"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Social Links ({socialLinks.length}/10)</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={socialLinks.length >= 10}
                onClick={addSocialLink}
                className="rounded-full border-adm-line-strong text-adm-fg hover:bg-adm-fill"
              >
                <Plus className="mr-1 size-3.5" />
                Add Link
              </Button>
            </div>

            {socialLinks.length === 0 ? (
              <p className="text-xs text-adm-muted">
                No social links added yet.
              </p>
            ) : (
              <div className="space-y-2">
                {socialLinks.map((link, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Select
                      value={link.platform}
                      onValueChange={(val) =>
                        updateSocialLink(index, {
                          platform: val as SocialPlatform,
                        })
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
                        updateSocialLink(index, { url: e.target.value })
                      }
                      placeholder="https://..."
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeSocialLink(index)}
                      aria-label="Remove social link"
                    >
                      <Trash2 className="size-4 text-adm-icon" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ss-footer">Footer Text</Label>
            <Textarea
              id="ss-footer"
              rows={2}
              value={footerText}
              onChange={(e) => setFooterText(e.target.value)}
              placeholder="© 2026 Company Name. All rights reserved."
            />
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={isSaving}
              variant="outline"
              className="rounded-full border-adm-line-strong text-adm-fg hover:bg-adm-fill"
            >
              {isSaving ? (
                <Loader2 className="mr-1.5 size-4 animate-spin" />
              ) : (
                <Save className="mr-1.5 size-4" />
              )}
              Save Draft
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
