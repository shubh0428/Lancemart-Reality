import { createClient } from "@/lib/supabase/client";

export const LEAD_SELECT =
  "*, assigned_agent:agents!leads_assigned_agent_id_fkey(id,name,avatar_url), project:projects(id,name)";

export type LeadFilters = {
  q?: string;
  stage?: string;
  source?: string;
  agent?: string;
  lang?: string;
  scoreMin?: number;
  scoreMax?: number;
  from?: string;
  to?: string;
  sort?: string;
  dir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
};

export async function fetchLeads(filters: LeadFilters) {
  const supabase = createClient();
  const pageSize = filters.pageSize ?? 50;
  const page = filters.page ?? 0;

  let query = supabase.from("leads").select(LEAD_SELECT, { count: "exact" });

  if (filters.q) {
    const q = filters.q.replace(/,/g, " ").trim();
    query = query.or(
      `first_name.ilike.%${q}%,last_name.ilike.%${q}%,phone.ilike.%${q}%,email.ilike.%${q}%`,
    );
  }
  if (filters.stage && filters.stage !== "all") query = query.eq("stage", filters.stage);
  if (filters.source && filters.source !== "all") query = query.eq("source", filters.source);
  if (filters.agent && filters.agent !== "all") {
    if (filters.agent === "unassigned") query = query.is("assigned_agent_id", null);
    else query = query.eq("assigned_agent_id", filters.agent);
  }
  if (filters.lang && filters.lang !== "all") query = query.eq("language", filters.lang);
  if (filters.scoreMin != null) query = query.gte("score", filters.scoreMin);
  if (filters.scoreMax != null) query = query.lte("score", filters.scoreMax);
  if (filters.from) query = query.gte("created_at", filters.from);
  if (filters.to) query = query.lte("created_at", filters.to);

  const sort = filters.sort ?? "created_at";
  const ascending = (filters.dir ?? "desc") === "asc";
  query = query.order(sort, { ascending, nullsFirst: false });

  query = query.range(page * pageSize, page * pageSize + pageSize - 1);

  const { data, count, error } = await query;
  if (error) throw error;
  return { rows: data ?? [], count: count ?? 0 };
}

/** log an event (best-effort) */
export async function logEvent(
  tenantId: string,
  leadId: string,
  eventType: string,
  data: Record<string, unknown> = {},
) {
  const supabase = createClient();
  await supabase.from("events").insert({
    tenant_id: tenantId,
    lead_id: leadId,
    event_type: eventType,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    event_data: data as any,
  });
}
