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
    className: "border-slate-200 bg-slate-100 text-slate-700",
  },
  modified: {
    label: "Modified Draft",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  published: {
    label: "Published",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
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
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2 text-slate-600">
        <Badge variant="outline" className={badge.className}>
          {state === "published" ? (
            <CheckCircle2 className="mr-1 size-3" />
          ) : (
            <Clock className="mr-1 size-3" />
          )}
          {badge.label}
        </Badge>

        {revision !== undefined ? (
          <span className="font-mono text-[11px] text-slate-500">
            rev {revision}
          </span>
        ) : null}

        {updatedAt ? (
          <span className="text-[11px] text-slate-500">
            Updated {new Date(updatedAt).toLocaleString()}
          </span>
        ) : null}

        {publishedAt ? (
          <span className="text-[11px] text-slate-500">
            · Live {new Date(publishedAt).toLocaleString()}
          </span>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        {!publishable ? (
          <span className="text-[11px] text-amber-700">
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
          className="bg-[#16314A] text-[#E8EFF3] transition-transform hover:scale-[1.01] hover:bg-[#2E4F6B]"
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
