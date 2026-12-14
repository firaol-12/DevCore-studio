/**
 * Dark-safe status badge tones for the admin portal.
 *
 * Uses [[data-theme=dark]_&]: arbitrary variants instead of dark: utilities,
 * keyed off the same <html data-theme> attribute the ThemeProvider sets.
 * Apply with cn(STATUS_TONE.success, "your-other-classes").
 */
export const STATUS_TONE = {
  success:
    "border border-emerald-500/30 bg-emerald-500/15 text-emerald-800 [[data-theme=dark]_&]:text-emerald-300",
  warning:
    "border border-amber-500/30 bg-amber-500/15 text-amber-800 [[data-theme=dark]_&]:text-amber-300",
  danger:
    "border border-red-500/30 bg-red-500/15 text-red-700 [[data-theme=dark]_&]:text-red-300",
} as const;
