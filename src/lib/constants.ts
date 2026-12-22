import type { LeadStage, LeadSource } from "./types";

export const STAGES: {
  value: LeadStage;
  label: string;
  /** tailwind classes for the badge */
  className: string;
}[] = [
  { value: "new", label: "New", className: "bg-info/15 text-info border-info/25" },
  { value: "contacted", label: "Contacted", className: "bg-muted text-muted-foreground border-border" },
  { value: "qualified", label: "Qualified", className: "bg-primary/15 text-primary border-primary/30" },
  { value: "viewing_booked", label: "Viewing booked", className: "bg-warning/15 text-warning border-warning/30" },
  { value: "viewing_done", label: "Viewing done", className: "bg-warning/20 text-warning border-warning/30" },
  { value: "booking", label: "Booking", className: "bg-success/15 text-success border-success/30" },
  { value: "closed_won", label: "Closed won", className: "bg-success/20 text-success border-success/40" },
  { value: "closed_lost", label: "Closed lost", className: "bg-destructive/12 text-destructive border-destructive/25" },
];

export const STAGE_MAP = Object.fromEntries(STAGES.map((s) => [s.value, s]));

export const SOURCES: { value: LeadSource; label: string }[] = [
  { value: "99acres", label: "99acres" },
  { value: "magicbricks", label: "MagicBricks" },
  { value: "housing", label: "Housing.com" },
  { value: "meta", label: "Meta Ads" },
  { value: "google", label: "Google Ads" },
  { value: "website", label: "Website" },
  { value: "walkin", label: "Walk-in" },
  { value: "referral", label: "Referral" },
  { value: "csv", label: "CSV import" },
];

export const SOURCE_MAP = Object.fromEntries(SOURCES.map((s) => [s.value, s]));

export const TIMELINES = [
  { value: "immediate", label: "Immediate" },
  { value: "3_months", label: "Within 3 months" },
  { value: "6_months", label: "Within 6 months" },
  { value: "1_year", label: "Within a year" },
  { value: "investment", label: "Investment" },
];

export const TIMELINE_MAP = Object.fromEntries(TIMELINES.map((t) => [t.value, t]));

export const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "hi", label: "Hindi" },
  { value: "mr", label: "Marathi" },
  { value: "gu", label: "Gujarati" },
  { value: "ta", label: "Tamil" },
  { value: "te", label: "Telugu" },
  { value: "kn", label: "Kannada" },
  { value: "bn", label: "Bengali" },
];

export const LANGUAGE_MAP = Object.fromEntries(LANGUAGES.map((l) => [l.value, l]));

export const AGENT_ROLES = [
  { value: "agent", label: "Agent" },
  { value: "team_lead", label: "Team lead" },
  { value: "admin", label: "Admin" },
];

export function scoreTone(score: number) {
  if (score >= 75) return "text-success";
  if (score >= 45) return "text-warning";
  return "text-muted-foreground";
}

export function scoreBg(score: number) {
  if (score >= 75) return "bg-success";
  if (score >= 45) return "bg-warning";
  return "bg-muted-foreground/40";
}
