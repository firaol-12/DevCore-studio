"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";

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
import { Textarea } from "@/components/ui/textarea";
import type { ContentEnvelope, HeroContent } from "@/types/admin-models";
import { ContentEnvelopeBar } from "./ContentEnvelopeBar";

interface HeroEditorCardProps {
  envelope: ContentEnvelope<HeroContent> | null;
  publishable?: boolean;
  isAdmin: boolean;
  savingKey: string | null;
  onSave: (
    payload: Partial<HeroContent>,
    expectedRevision?: number
  ) => Promise<unknown>;
  onPublish: (revision?: number) => Promise<unknown>;
}

export function HeroEditorCard({
  envelope,
  publishable,
  isAdmin,
  savingKey,
  onSave,
  onPublish,
}: HeroEditorCardProps) {
  const draft = envelope?.draft;
  const [headline, setHeadline] = useState(draft?.headline ?? "");
  const [subheadline, setSubheadline] = useState(draft?.subheadline ?? "");
  const [ctaLabel, setCtaLabel] = useState(draft?.cta_label ?? "");
  const [ctaUrl, setCtaUrl] = useState(draft?.cta_url ?? "");

  const isSaving = savingKey === "save:hero";
  const isPublishing = savingKey === "publish:hero";
  const canPublish = publishable ?? Boolean(headline.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(
      {
        headline: headline.trim(),
        subheadline: subheadline.trim(),
        cta_label: ctaLabel.trim(),
        cta_url: ctaUrl.trim(),
      },
      envelope?.revision
    );
  };

  return (
    <Card className="rounded-2xl border border-adm-line bg-adm-card ring-0">
      <CardHeader className="border-b border-adm-line pb-4">
        <CardTitle className="text-base font-semibold text-adm-fg">
          Hero Section
        </CardTitle>
        <CardDescription className="text-xs text-adm-muted">
          Main landing page headline, subheadline, and call-to-action button.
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

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="hero-headline">
              Headline <span className="text-red-500">*</span>
            </Label>
            <Input
              id="hero-headline"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="We build reliable digital products."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="hero-subheadline">Subheadline</Label>
            <Textarea
              id="hero-subheadline"
              rows={3}
              value={subheadline}
              onChange={(e) => setSubheadline(e.target.value)}
              placeholder="Full-stack engineering and product design for ambitious teams."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="hero-cta-label">CTA Label</Label>
              <Input
                id="hero-cta-label"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                placeholder="Start a project"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="hero-cta-url">CTA URL</Label>
              <Input
                id="hero-cta-url"
                value={ctaUrl}
                onChange={(e) => setCtaUrl(e.target.value)}
                placeholder="#contact, /projects, or https://..."
              />
              <p className="text-[11px] text-adm-muted">
                Accepts http(s) URL, <code>/path</code>, or{" "}
                <code>#anchor</code>.
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={isSaving}
              className="rounded-full border border-adm-line-strong text-adm-fg hover:bg-adm-fill"
              variant="outline"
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
