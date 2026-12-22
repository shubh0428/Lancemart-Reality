import type { Database } from "./supabase/database.types";

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];

export type Tenant = Tables<"tenants">;
export type Project = Tables<"projects">;
export type Agent = Tables<"agents">;
export type Lead = Tables<"leads">;
export type Conversation = Tables<"conversations">;
export type EventRow = Tables<"events">;
export type ConsentLog = Tables<"consent_log">;

export type LeadStage =
  | "new"
  | "contacted"
  | "qualified"
  | "viewing_booked"
  | "viewing_done"
  | "booking"
  | "closed_won"
  | "closed_lost";

export type LeadSource =
  | "99acres"
  | "magicbricks"
  | "housing"
  | "meta"
  | "google"
  | "website"
  | "walkin"
  | "referral"
  | "csv";

export type LeadWithRelations = Lead & {
  assigned_agent?: Pick<Agent, "id" | "name" | "avatar_url"> | null;
  project?: Pick<Project, "id" | "name"> | null;
};
