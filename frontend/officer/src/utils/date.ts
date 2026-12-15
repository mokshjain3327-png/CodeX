export function getDaysSince(isoTimestamp: string, referenceDate: Date = new Date()): number {
  const parsed = Date.parse(isoTimestamp);
  if (Number.isNaN(parsed)) return 0;
  const diffMs = referenceDate.getTime() - parsed;
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function formatShortDate(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelativeTime(isoTimestamp: string | null, now: Date = new Date()): string {
  if (!isoTimestamp) return "Not refreshed yet";
  const parsed = Date.parse(isoTimestamp);
  if (Number.isNaN(parsed)) return "Unknown";
  const diffSeconds = Math.max(0, Math.floor((now.getTime() - parsed) / 1000));
  if (diffSeconds < 10) return "Just now";
  if (diffSeconds < 60) return `${diffSeconds}s ago`;
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} min ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return formatDateTime(isoTimestamp);
}

export type DateRangePreset = "all" | "7d" | "30d" | "90d";

export function isWithinDateRange(
  isoTimestamp: string,
  range: DateRangePreset,
  referenceDate: Date = new Date(),
): boolean {
  if (range === "all") return true;
  const days = getDaysSince(isoTimestamp, referenceDate);
  if (range === "7d") return days <= 7;
  if (range === "30d") return days <= 30;
  if (range === "90d") return days <= 90;
  return true;
}
