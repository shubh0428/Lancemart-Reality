import { createClient } from "@/lib/supabase/server";
import type { Agent, Tenant } from "@/lib/types";

export type UserContext = {
  userId: string;
  email: string | null;
  agent: Agent;
  tenant: Tenant;
};

/**
 * Load the signed-in user's agent + tenant. Returns null when the user is not
 * authenticated or has not completed tenant bootstrap yet.
 */
export async function getUserContext(): Promise<UserContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: agent } = await supabase
    .from("agents")
    .select("*")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!agent) return null;

  const { data: tenant } = await supabase
    .from("tenants")
    .select("*")
    .eq("id", agent.tenant_id)
    .maybeSingle();

  if (!tenant) return null;

  return {
    userId: user.id,
    email: user.email ?? null,
    agent,
    tenant,
  };
}
