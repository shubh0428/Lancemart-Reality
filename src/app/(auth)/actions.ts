"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { error?: string } | undefined;

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const redirectTo = String(formData.get("redirect") || "/");

  if (!email || !password) return { error: "Email and password are required." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  redirect(redirectTo || "/");
}

export async function signupAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const fullName = String(formData.get("full_name") || "").trim();
  const company = String(formData.get("company") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");

  if (!fullName || !company || !email || !password)
    return { error: "All fields are required." };
  if (password.length < 6)
    return { error: "Password must be at least 6 characters." };

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, company } },
  });
  if (error) return { error: error.message };

  // With autoconfirm on, a session is returned immediately. If email
  // confirmation is required, there is no session yet.
  if (!data.session) {
    // ensure we have a session to run the bootstrap RPC
    const { error: signInErr } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (signInErr) {
      // email confirmation flow — tenant is created on first login instead
      return {
        error:
          "Check your email to confirm your account, then sign in to finish setup.",
      };
    }
  }

  const { error: rpcError } = await supabase.rpc("create_tenant_for_user", {
    p_name: company,
    p_slug: company,
    p_full_name: fullName,
  });
  if (rpcError) return { error: rpcError.message };

  revalidatePath("/", "layout");
  redirect("/");
}

export async function forgotPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = String(formData.get("email") || "").trim();
  if (!email) return { error: "Email is required." };

  const supabase = await createClient();
  const origin = String(formData.get("origin") || "");
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/settings`,
  });
  if (error) return { error: error.message };
  return { error: undefined };
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

/**
 * Ensure a tenant exists for the current user (used after OAuth / email-confirm
 * sign-in where signup bootstrap may not have run).
 */
export async function ensureTenant(company?: string, fullName?: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data: agent } = await supabase
    .from("agents")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (agent) return;

  const name =
    company ||
    (user.user_metadata?.company as string) ||
    `${(user.email || "my").split("@")[0]}'s workspace`;
  await supabase.rpc("create_tenant_for_user", {
    p_name: name,
    p_slug: name,
    p_full_name:
      fullName || (user.user_metadata?.full_name as string) || undefined,
  });
}
