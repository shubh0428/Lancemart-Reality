// Shared lead-scoring logic (Deno / edge runtime).

type Lead = {
  source: string;
  budget_min: number | null;
  budget_max: number | null;
  timeline: string | null;
  walkthrough_opened: boolean | null;
  brochure_opened: boolean | null;
  created_at: string | null;
};

type Project = {
  price_min: number | null;
  price_max: number | null;
} | null;

const SOURCE_QUALITY: Record<string, number> = {
  website: 25,
  google: 24,
  referral: 22,
  walkin: 20,
  "99acres": 18,
  magicbricks: 18,
  housing: 17,
  meta: 15,
  csv: 10,
};

const TIMELINE_SCORE: Record<string, number> = {
  immediate: 20,
  "3_months": 14,
  investment: 12,
  "6_months": 10,
  "1_year": 5,
};

/** returns a 0-100 score plus a breakdown for transparency */
export function scoreLead(
  lead: Lead,
  project: Project,
  opts: { hasReplied?: boolean } = {},
): { score: number; breakdown: Record<string, number> } {
  const breakdown: Record<string, number> = {};

  // 1. source quality
  breakdown.source = SOURCE_QUALITY[lead.source] ?? 12;

  // 2. budget match against the project range
  if (project?.price_min && project?.price_max && lead.budget_max) {
    const lo = project.price_min;
    const hi = project.price_max;
    const b = lead.budget_max;
    if (b >= lo && b <= hi * 1.05) breakdown.budget = 25;
    else if (b >= lo * 0.8 && b <= hi * 1.25) breakdown.budget = 15;
    else breakdown.budget = 5;
  } else {
    breakdown.budget = lead.budget_max ? 10 : 6;
  }

  // 3. timeline
  breakdown.timeline = lead.timeline ? (TIMELINE_SCORE[lead.timeline] ?? 6) : 6;

  // 4. engagement
  let engagement = 0;
  if (lead.walkthrough_opened) engagement += 15;
  if (lead.brochure_opened) engagement += 10;
  if (opts.hasReplied) engagement += 20;
  breakdown.engagement = Math.min(engagement, 30);

  // 5. recency decay (newer = higher, up to 10)
  if (lead.created_at) {
    const ageDays =
      (Date.now() - new Date(lead.created_at).getTime()) / 86_400_000;
    breakdown.recency = Math.max(0, Math.round(10 - ageDays * 0.7));
  } else {
    breakdown.recency = 10;
  }

  const total = Object.values(breakdown).reduce((a, b) => a + b, 0);
  return { score: Math.max(0, Math.min(100, Math.round(total))), breakdown };
}

/** Normalize an Indian phone number to E.164 (+91 default). */
export function normalizePhone(raw?: string | null): string | null {
  if (!raw) return null;
  let d = String(raw).replace(/[^\d+]/g, "");
  if (d.startsWith("+")) return "+" + d.slice(1).replace(/\D/g, "");
  d = d.replace(/\D/g, "");
  if (d.length === 10) return "+91" + d;
  if (d.length === 11 && d.startsWith("0")) return "+91" + d.slice(1);
  if (d.length === 12 && d.startsWith("91")) return "+" + d;
  if (d.length > 0) return "+" + d;
  return null;
}
