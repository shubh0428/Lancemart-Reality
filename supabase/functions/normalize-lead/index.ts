// normalize-lead — ingest a raw lead from any source into the Lead Object.
// Input: { source, tenant_id, raw_data }
// Steps: map fields -> normalize phone -> dedupe by phone -> insert/merge -> score -> assign.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders, json } from "../_shared/cors.ts";
import { scoreLead, normalizePhone } from "../_shared/scoring.ts";

type Raw = Record<string, unknown>;

function pick(raw: Raw, keys: string[]): string | null {
  for (const k of keys) {
    const v = raw[k];
    if (v != null && String(v).trim() !== "") return String(v).trim();
  }
  return null;
}

function splitName(full: string | null, first: string | null, last: string | null) {
  if (first || last) return { first_name: first, last_name: last };
  if (!full) return { first_name: null, last_name: null };
  const parts = full.trim().split(/\s+/);
  return { first_name: parts[0] ?? null, last_name: parts.slice(1).join(" ") || null };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const body = await req.json();
    const source: string = body.source ?? "website";
    const tenant_id: string = body.tenant_id;
    const raw: Raw = body.raw_data ?? body.raw ?? {};
    if (!tenant_id) return json({ error: "tenant_id required" }, 400);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // --- map generic fields across source shapes ---
    const name = splitName(
      pick(raw, ["name", "full_name", "fullName", "lead_name"]),
      pick(raw, ["first_name", "firstName"]),
      pick(raw, ["last_name", "lastName"]),
    );
    const phone = normalizePhone(pick(raw, ["phone", "mobile", "phone_number", "contact", "mobileNumber"]));
    const email = pick(raw, ["email", "email_address"]);
    const city = pick(raw, ["city", "town"]);
    const state = pick(raw, ["state", "region"]);
    const budget_max_raw = pick(raw, ["budget", "budget_max", "max_budget"]);
    const mapped = {
      tenant_id,
      source,
      source_id: pick(raw, ["id", "lead_id", "external_id"]),
      source_url: pick(raw, ["source_url", "url", "listing_url"]),
      first_name: name.first_name,
      last_name: name.last_name,
      phone,
      email,
      city,
      state,
      language: pick(raw, ["language", "lang"]) ?? "en",
      budget_min: numberOrNull(pick(raw, ["budget_min", "min_budget"])),
      budget_max: numberOrNull(budget_max_raw),
      timeline: pick(raw, ["timeline", "when"]),
      unit_preference: pick(raw, ["unit", "unit_preference", "bhk", "configuration"]),
      utm_source: pick(raw, ["utm_source"]),
      utm_medium: pick(raw, ["utm_medium"]),
      utm_campaign: pick(raw, ["utm_campaign"]),
      project_id: pick(raw, ["project_id"]),
    };

    // --- duplicate check by phone within tenant ---
    let existing = null;
    if (phone) {
      const { data } = await supabase
        .from("leads")
        .select("id")
        .eq("tenant_id", tenant_id)
        .eq("phone", phone)
        .limit(1)
        .maybeSingle();
      existing = data;
    }

    if (existing) {
      // merge: only fill blanks, bump activity
      const { data: current } = await supabase
        .from("leads")
        .select("*")
        .eq("id", existing.id)
        .single();
      const patch: Raw = {};
      for (const [k, v] of Object.entries(mapped)) {
        if (v != null && (current as Raw)[k] == null) patch[k] = v;
      }
      if (Object.keys(patch).length > 0) {
        await supabase.from("leads").update(patch).eq("id", existing.id);
      }
      await supabase.from("events").insert({
        tenant_id,
        lead_id: existing.id,
        event_type: "lead_created",
        event_data: { duplicate: true, source },
      });
      return json({ lead_id: existing.id, is_duplicate: true, score: current?.score ?? 0 });
    }

    // --- insert new lead ---
    const { data: inserted, error: insErr } = await supabase
      .from("leads")
      .insert(mapped)
      .select("*")
      .single();
    if (insErr || !inserted) return json({ error: insErr?.message ?? "insert failed" }, 500);

    await supabase.from("events").insert({
      tenant_id,
      lead_id: inserted.id,
      event_type: "lead_created",
      event_data: { source },
    });

    // --- score ---
    let project = null;
    if (inserted.project_id) {
      const { data } = await supabase
        .from("projects")
        .select("price_min, price_max")
        .eq("id", inserted.project_id)
        .single();
      project = data;
    }
    const { score, breakdown } = scoreLead(inserted, project, {});
    await supabase.from("leads").update({ score }).eq("id", inserted.id);
    await supabase.from("events").insert({
      tenant_id,
      lead_id: inserted.id,
      event_type: "lead_scored",
      event_data: { score, breakdown },
    });

    // --- assign (best effort) ---
    try {
      const assignUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/assign-lead`;
      await fetch(assignUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
        },
        body: JSON.stringify({ lead_id: inserted.id, tenant_id }),
      });
    } catch (_) { /* assignment is non-fatal */ }

    return json({ lead_id: inserted.id, is_duplicate: false, score });
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});

function numberOrNull(v: string | null): number | null {
  if (v == null) return null;
  const n = Number(String(v).replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}
