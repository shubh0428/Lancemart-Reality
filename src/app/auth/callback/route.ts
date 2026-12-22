import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ensureTenant } from "@/app/(auth)/actions";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // make sure the user has a tenant (OAuth signups land here)
      await ensureTenant();
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
