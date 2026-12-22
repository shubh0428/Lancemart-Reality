// assign-lead — route a lead to the best-fit agent.
// Input: { lead_id, tenant_id? }
// Logic: language match -> project specialization -> lowest load today -> team lead.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders, json } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { lead_id } = await req.json();
    if (!lead_id) return json({ error: "lead_id required" }, 400);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: lead, error } = await supabase
      .from("leads")
      .select("id, tenant_id, language, project_id")
      .eq("id", lead_id)
      .single();
    if (error || !lead) return json({ error: "lead not found" }, 404);

    const { data: agents } = await supabase
      .from("agents")
      .select("id, role, languages, specializations, max_leads_per_day")
      .eq("tenant_id", lead.tenant_id)
      .eq("is_active", true);

    if (!agents || agents.length === 0)
      return json({ error: "no active agents" }, 422);

    const lang = lead.language ?? "en";

    // candidate pools, most specific first
    let pool = agents.filter((a) => (a.languages ?? []).includes(lang));
    if (pool.length === 0) pool = agents;

    if (lead.project_id) {
      const specialists = pool.filter((a) =>
        (a.specializations ?? []).includes(lead.project_id!),
      );
      if (specialists.length > 0) pool = specialists;
    }

    // load balance: fewest leads assigned today
    const since = new Date();
    since.setHours(0, 0, 0, 0);

    const loads = await Promise.all(
      pool.map(async (a) => {
        const { count } = await supabase
          .from("leads")
          .select("id", { count: "exact", head: true })
          .eq("assigned_agent_id", a.id)
          .gte("assigned_at", since.toISOString());
        return { agent: a, load: count ?? 0 };
      }),
    );

    // respect daily caps where possible
    const available = loads.filter(
      (l) => l.load < (l.agent.max_leads_per_day ?? 20),
    );
    const ranked = (available.length > 0 ? available : loads).sort(
      (a, b) => a.load - b.load,
    );

    let chosen = ranked[0]?.agent;

    // fallback to a team lead / admin if nothing picked
    if (!chosen) {
      chosen =
        agents.find((a) => a.role === "team_lead" || a.role === "admin") ??
        agents[0];
    }

    await supabase
      .from("leads")
      .update({
        assigned_agent_id: chosen.id,
        assigned_at: new Date().toISOString(),
      })
      .eq("id", lead_id);

    await supabase.from("events").insert({
      tenant_id: lead.tenant_id,
      lead_id,
      agent_id: chosen.id,
      event_type: "lead_assigned",
      event_data: { agent_id: chosen.id, strategy: "auto" },
    });

    return json({ lead_id, assigned_agent_id: chosen.id });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
