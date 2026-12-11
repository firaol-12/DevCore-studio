const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Formats an ISO date ("yyyy-mm-dd" or ISO timestamp prefix) without using
 * Date or Intl, so output is identical on server and client.
 * Returns "12 Mar 2025", "Mar 2025" (day absent/zero), or null if invalid.
 */
export function formatProjectDate(iso: string | null): string | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  const monthName = MONTHS[month - 1];
  if (match[3] === undefined) return `${monthName} ${year}`;
  const day = Number(match[3]);
  if (day < 1 || day > 31) return null;
  return `${day} ${monthName} ${year}`;
}

/** Up to two uppercase initials (first and last word). "?" when empty. */
export function getInitials(fullName: string): string {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = Array.from(parts[0])[0] ?? "";
  const last =
    parts.length > 1 ? (Array.from(parts[parts.length - 1])[0] ?? "") : "";
  return (first + last).toUpperCase() || "?";
}

export function getTechOverflow(
  technologies: string[],
  max: number,
): { visible: string[]; overflow: number } {
  const limit = Math.max(0, Math.floor(max));
  return {
    visible: technologies.slice(0, limit),
    overflow: Math.max(0, technologies.length - limit),
  };
}
