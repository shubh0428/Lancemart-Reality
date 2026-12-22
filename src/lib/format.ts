import { formatDistanceToNow, format } from "date-fns";

/** Indian-style compact currency: 12,50,000 -> ₹12.5L, 1,20,00,000 -> ₹1.2Cr */
export function formatINR(value?: number | null, opts?: { compact?: boolean }) {
  if (value == null) return "—";
  const compact = opts?.compact ?? true;
  if (compact) {
    if (value >= 1_00_00_000) return `₹${(value / 1_00_00_000).toFixed(2).replace(/\.00$/, "")}Cr`;
    if (value >= 1_00_000) return `₹${(value / 1_00_000).toFixed(2).replace(/\.00$/, "")}L`;
    if (value >= 1_000) return `₹${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatRange(min?: number | null, max?: number | null) {
  if (min == null && max == null) return "—";
  if (min != null && max != null) return `${formatINR(min)} – ${formatINR(max)}`;
  return formatINR(min ?? max);
}

export function timeAgo(date?: string | null) {
  if (!date) return "—";
  try {
    return formatDistanceToNow(new Date(date), { addSuffix: true });
  } catch {
    return "—";
  }
}

export function formatDate(date?: string | null, pattern = "d MMM yyyy") {
  if (!date) return "—";
  try {
    return format(new Date(date), pattern);
  } catch {
    return "—";
  }
}

export function formatDateTime(date?: string | null) {
  return formatDate(date, "d MMM yyyy, h:mm a");
}

export function fullName(first?: string | null, last?: string | null) {
  return [first, last].filter(Boolean).join(" ") || "Unknown";
}

export function initials(name?: string | null) {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function formatDuration(seconds?: number | null) {
  if (!seconds) return "0s";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}
