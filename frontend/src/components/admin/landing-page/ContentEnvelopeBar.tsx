"use client";

import { CheckCircle2, Clock, Loader2, Lock, Send } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ContentState } from "@/types/admin-models";

interface ContentEnvelopeBarProps {
  state?: ContentState;
  revision?: number;
  updatedAt?: string | null;
  publishedAt?: string | null;
  publishable?: boolean;
  isAdmin: boolean;
  isSaving: boolean;
  isPublishing: boolean;
  onPublish: () => void;
}

const STATE_BADGE_MAP: Record<
  ContentState,
  { label: string; className: string }
> = {
  unpublished: {
    label: "Unpublished",
    className: "border-adm-line bg-adm-fill text-adm-fg-2",
  },
  modified: {
    label: "Modified Draft",
    className:
      "border border-amber-500/30 bg-amber-500/15 text-amber-800 [[data-theme=dark]_&]:text-amber-300",
  },
  published: {
    label: "Published",
    className:
      "border border-emerald-500/30 bg-emerald-500/15 text-emerald-800 [[data-theme=dark]_&]:text-emerald-300",
  },
};

export function ContentEnvelopeBar({
  state = "unpublished",
  revision,
  updatedAt,
  publishedAt,
  publishable = true,
  isAdmin,
  isSaving,
  isPublishing,
  onPublish,
}: ContentEnvelopeBarProps) {
  const badge = STATE_BADGE_MAP[state];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-adm-line bg-adm-fill px-3.5 py-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2 text-adm-fg-2">
        <Badge variant="outline" className={badge.className}>
          {state === "published" ? (
            <CheckCircle2 className="mr-1 size-3" />
          ) : (
            <Clock className="mr-1 size-3" />
          )}
          {badge.label}
        </Badge>

        {revision !== undefined ? (
          <span className="font-mono text-[11px] text-adm-muted">
            rev {revision}
          </span>
        ) : null}

        {updatedAt ? (
          <span className="text-[11px] text-adm-muted">
            Updated {new Date(updatedAt).toLocaleString()}
          </span>
        ) : null}

        {publishedAt ? (
          <span className="text-[11px] text-adm-muted">
            · Live {new Date(publishedAt).toLocaleString()}
          </span>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        {!publishable ? (
          <span className="text-[11px] text-amber-700 [[data-theme=dark]_&]:text-amber-300">
            Fill required fields to publish
          </span>
        ) : null}

        <Button
          type="button"
          size="sm"
          disabled={!isAdmin || !publishable || isSaving || isPublishing}
          onClick={onPublish}
          title={
            !isAdmin
              ? "Admin role required to publish"
              : !publishable
                ? "Required fields must be filled before publishing"
                : "Publish draft to live site"
          }
          className="rounded-full bg-cobalt text-white transition-transform hover:scale-[1.01] hover:bg-cobalt-hover"
        >
          {isPublishing ? (
            <Loader2 className="mr-1.5 size-3.5 animate-spin" />
          ) : !isAdmin ? (
            <Lock className="mr-1.5 size-3.5" />
          ) : (
            <Send className="mr-1.5 size-3.5" />
          )}
          Publish Live
        </Button>
      </div>
    </div>
  );
}
