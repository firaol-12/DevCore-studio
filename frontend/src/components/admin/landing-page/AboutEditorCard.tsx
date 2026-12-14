"use client";

import { useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";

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
import type {
  AboutContent,
  AboutValueItem,
  ContentEnvelope,
} from "@/types/admin-models";
import { ContentEnvelopeBar } from "./ContentEnvelopeBar";

interface AboutEditorCardProps {
  envelope: ContentEnvelope<AboutContent> | null;
  publishable?: boolean;
  isAdmin: boolean;
  savingKey: string | null;
  onSave: (
    payload: Partial<AboutContent>,
    expectedRevision?: number
  ) => Promise<unknown>;
  onPublish: (revision?: number) => Promise<unknown>;
}

export function AboutEditorCard({
  envelope,
  publishable,
  isAdmin,
  savingKey,
  onSave,
  onPublish,
}: AboutEditorCardProps) {
  const draft = envelope?.draft;
  const [intro, setIntro] = useState(draft?.intro ?? "");
  const [mission, setMission] = useState(draft?.mission ?? "");
  const [vision, setVision] = useState(draft?.vision ?? "");
  const [values, setValues] = useState<AboutValueItem[]>(
    Array.isArray(draft?.values) ? draft.values : []
  );

  const isSaving = savingKey === "save:about";
  const isPublishing = savingKey === "publish:about";
  const canPublish = publishable ?? Boolean(intro.trim());

  const addValue = () => {
    if (values.length >= 12) return;
    setValues((prev) => [...prev, { title: "", description: "" }]);
  };

  const updateValue = (index: number, patch: Partial<AboutValueItem>) => {
    setValues((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const removeValue = (index: number) => {
    setValues((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(
      {
        intro: intro.trim(),
        mission: mission.trim(),
        vision: vision.trim(),
        values: values
          .map((v) => ({
            title: v.title.trim(),
            description: v.description.trim(),
          }))
          .filter((v) => v.title.length > 0 || v.description.length > 0),
      },
      envelope?.revision
    );
  };

  return (
    <Card className="rounded-2xl border border-adm-line bg-adm-card ring-0">
      <CardHeader className="border-b border-adm-line pb-4">
        <CardTitle className="text-base font-semibold text-adm-fg">
          About Section
        </CardTitle>
        <CardDescription className="text-xs text-adm-muted">
          Company introduction, mission, vision, and core values (max 12).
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
            <Label htmlFor="about-intro">
              Intro <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="about-intro"
              rows={3}
              value={intro}
              onChange={(e) => setIntro(e.target.value)}
              placeholder="Who we are and what we build..."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="about-mission">Mission</Label>
              <Textarea
                id="about-mission"
                rows={3}
                value={mission}
                onChange={(e) => setMission(e.target.value)}
                placeholder="Our mission statement..."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="about-vision">Vision</Label>
              <Textarea
                id="about-vision"
                rows={3}
                value={vision}
                onChange={(e) => setVision(e.target.value)}
                placeholder="Our long-term vision..."
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Core Values ({values.length}/12)</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={values.length >= 12}
                onClick={addValue}
                className="rounded-full border-adm-line-strong text-adm-fg hover:bg-adm-fill"
              >
                <Plus className="mr-1 size-3.5" />
                Add Value
              </Button>
            </div>

            {values.length === 0 ? (
              <p className="text-xs text-adm-muted">No values added yet.</p>
            ) : (
              <div className="space-y-2.5">
                {values.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid gap-2 rounded-lg border border-adm-line bg-adm-fill p-3 sm:grid-cols-[1fr_2fr_auto]"
                  >
                    <Input
                      value={item.title}
                      onChange={(e) =>
                        updateValue(idx, { title: e.target.value })
                      }
                      placeholder="Value title"
                    />
                    <Input
                      value={item.description}
                      onChange={(e) =>
                        updateValue(idx, { description: e.target.value })
                      }
                      placeholder="Short description"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeValue(idx)}
                      aria-label="Remove value"
                    >
                      <Trash2 className="size-4 text-adm-icon" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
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
