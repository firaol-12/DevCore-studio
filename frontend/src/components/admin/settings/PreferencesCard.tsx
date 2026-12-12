"use client";

import { useState } from "react";
import { RotateCcw, Save, SlidersHorizontal } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { WorkspacePreferences } from "@/hooks/useSettingsData";

interface PreferencesCardProps {
  preferences: WorkspacePreferences;
  onSave: (next: WorkspacePreferences) => void;
  onReset: () => void;
}

const ROUTE_LABELS: Record<WorkspacePreferences["defaultLandingRoute"], string> = {
  "/admin": "Overview",
  "/admin/landing-page": "Update Landing Page",
  "/admin/profile": "My Profile",
};

export function PreferencesCard({
  preferences,
  onSave,
  onReset,
}: PreferencesCardProps) {
  const [draft, setDraft] = useState<WorkspacePreferences>(preferences);

  const isDirty =
    draft.compactTables !== preferences.compactTables ||
    draft.showWeekendColumns !== preferences.showWeekendColumns ||
    draft.toastNotifications !== preferences.toastNotifications ||
    draft.defaultLandingRoute !== preferences.defaultLandingRoute;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSave(draft);
  };

  return (
    <Card className="border border-slate-200/90 bg-white shadow-xs ring-0">
      <CardHeader className="border-b border-slate-100 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <SlidersHorizontal className="size-4 text-teal-700" />
              <span>Account Preferences</span>
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Customize your local dashboard behavior and notification display
            </CardDescription>
          </div>

          <Badge
            variant="outline"
            className="border-slate-200 bg-slate-50 text-[11px] text-slate-600"
          >
            Saved Locally in Browser
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200/80 p-3.5">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Compact Table Rows
                </p>
                <p className="text-[11px] text-slate-500">
                  Reduce vertical padding in team and project tables.
                </p>
              </div>
              <Switch
                checked={draft.compactTables}
                onCheckedChange={(checked) =>
                  setDraft((prev) => ({ ...prev, compactTables: checked }))
                }
                aria-label="Compact table rows"
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200/80 p-3.5">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Show Calendar Weekend Columns
                </p>
                <p className="text-[11px] text-slate-500">
                  Include Saturday and Sunday columns on the Team Calendar.
                </p>
              </div>
              <Switch
                checked={draft.showWeekendColumns}
                onCheckedChange={(checked) =>
                  setDraft((prev) => ({ ...prev, showWeekendColumns: checked }))
                }
                aria-label="Show calendar weekend columns"
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-lg border border-slate-200/80 p-3.5">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Action Toast Notifications
                </p>
                <p className="text-[11px] text-slate-500">
                  Display confirmation banners after saving or deleting items.
                </p>
              </div>
              <Switch
                checked={draft.toastNotifications}
                onCheckedChange={(checked) =>
                  setDraft((prev) => ({ ...prev, toastNotifications: checked }))
                }
                aria-label="Enable toast notifications"
              />
            </div>

            <div className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200/80 p-3.5 sm:flex-row sm:items-center">
              <div>
                <Label
                  htmlFor="settings-default-route"
                  className="text-xs font-semibold text-slate-900"
                >
                  Default Workspace View
                </Label>
                <p className="text-[11px] text-slate-500">
                  Preferred landing section after signing in.
                </p>
              </div>
              <div className="w-full sm:w-52">
                <Select
                  value={draft.defaultLandingRoute}
                  onValueChange={(value) => {
                    if (
                      value === "/admin" ||
                      value === "/admin/landing-page" ||
                      value === "/admin/profile"
                    ) {
                      setDraft((prev) => ({
                        ...prev,
                        defaultLandingRoute: value,
                      }));
                    }
                  }}
                >
                  <SelectTrigger id="settings-default-route" className="w-full">
                    <SelectValue>
                      {ROUTE_LABELS[draft.defaultLandingRoute]}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="/admin">Overview</SelectItem>
                    <SelectItem value="/admin/landing-page">
                      Update Landing Page
                    </SelectItem>
                    <SelectItem value="/admin/profile">My Profile</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="gap-1.5 text-xs text-slate-600"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset Defaults</span>
            </Button>

            <Button
              type="submit"
              size="sm"
              disabled={!isDirty}
              className="gap-1.5 bg-teal-700 text-xs text-white hover:bg-teal-800 disabled:opacity-50"
            >
              <Save className="size-3.5" />
              <span>Save Preferences</span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
