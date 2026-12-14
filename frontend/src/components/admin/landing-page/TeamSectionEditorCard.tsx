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
import type { ContentEnvelope, TeamSectionContent } from "@/types/admin-models";
import { ContentEnvelopeBar } from "./ContentEnvelopeBar";

interface TeamSectionEditorCardProps {
  envelope: ContentEnvelope<TeamSectionContent> | null;
  publishable?: boolean;
  isAdmin: boolean;
  savingKey: string | null;
  onSave: (
    payload: Partial<TeamSectionContent>,
    expectedRevision?: number
  ) => Promise<unknown>;
  onPublish: (revision?: number) => Promise<unknown>;
}

export function TeamSectionEditorCard({
  envelope,
  publishable,
  isAdmin,
  savingKey,
  onSave,
  onPublish,
}: TeamSectionEditorCardProps) {
  const draft = envelope?.draft;
  const [heading, setHeading] = useState(draft?.heading ?? "");
  const [intro, setIntro] = useState(draft?.intro ?? "");

  const isSaving = savingKey === "save:team-section";
  const isPublishing = savingKey === "publish:team-section";
  const canPublish = publishable ?? Boolean(heading.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(
      {
        heading: heading.trim(),
        intro: intro.trim(),
      },
      envelope?.revision
    );
  };

  return (
    <Card className="rounded-2xl border border-adm-line bg-adm-card ring-0">
      <CardHeader className="border-b border-adm-line pb-4">
        <CardTitle className="text-base font-semibold text-adm-fg">
          Team Section
        </CardTitle>
        <CardDescription className="text-xs text-adm-muted">
          Heading and introduction displayed above the public team preview.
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
            <Label htmlFor="ts-heading">
              Heading <span className="text-red-500">*</span>
            </Label>
            <Input
              id="ts-heading"
              value={heading}
              onChange={(e) => setHeading(e.target.value)}
              placeholder="Meet the Team"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ts-intro">Intro</Label>
            <Textarea
              id="ts-intro"
              rows={3}
              value={intro}
              onChange={(e) => setIntro(e.target.value)}
              placeholder="A multidisciplinary group of engineers and designers."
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
