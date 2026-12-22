// score-lead — recompute a lead's AI score.
// Input: { lead_id }
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders, json } from "../_shared/cors.ts";
import { scoreLead } from "../_shared/scoring.ts";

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
      .select("*")
      .eq("id", lead_id)
      .single();
    if (error || !lead) return json({ error: "lead not found" }, 404);

    let project = null;
    if (lead.project_id) {
      const { data } = await supabase
        .from("projects")
        .select("price_min, price_max")
        .eq("id", lead.project_id)
        .single();
      project = data;
    }

    // has the lead ever replied inbound?
    const { count: replies } = await supabase
      .from("conversations")
      .select("id", { count: "exact", head: true })
      .eq("lead_id", lead_id)
      .eq("direction", "inbound");

    const { score, breakdown } = scoreLead(lead, project, {
      hasReplied: (replies ?? 0) > 0,
    });

    await supabase.from("leads").update({ score }).eq("id", lead_id);
    await supabase.from("events").insert({
      tenant_id: lead.tenant_id,
      lead_id,
      event_type: "lead_scored",
      event_data: { score, breakdown },
    });

    return json({ lead_id, score, breakdown });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
