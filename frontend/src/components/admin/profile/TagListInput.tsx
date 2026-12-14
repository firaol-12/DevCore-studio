"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface TagListInputProps {
  id: string;
  values: string[];
  onChange: (nextValues: string[]) => void;
  placeholder?: string;
}

export function TagListInput({
  id,
  values,
  onChange,
  placeholder = "Type an item and press Enter",
}: TagListInputProps) {
  const [draft, setDraft] = useState("");

  const addTag = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;

    const alreadyExists = values.some(
      (item) => item.toLowerCase() === cleaned.toLowerCase()
    );
    if (!alreadyExists) {
      onChange([...values, cleaned]);
    }
    setDraft("");
  };

  const removeTag = (target: string) => {
    onChange(values.filter((item) => item !== target));
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              addTag(draft);
            }
          }}
          placeholder={placeholder}
          className="flex-1"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => addTag(draft)}
          disabled={!draft.trim()}
          className="shrink-0 gap-1"
        >
          <Plus className="size-3.5" />
          <span>Add</span>
        </Button>
      </div>

      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((item) => (
            <Badge
              key={item}
              variant="secondary"
              className="gap-1 border border-adm-line bg-adm-fill pr-1 text-xs font-medium text-adm-fg-2"
            >
              <span>{item}</span>
              <button
                type="button"
                onClick={() => removeTag(item)}
                aria-label={`Remove ${item}`}
                className="rounded-sm p-0.5 text-adm-icon hover:bg-adm-line-strong hover:text-adm-fg"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
