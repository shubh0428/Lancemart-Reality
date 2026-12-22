import { redirect } from "next/navigation";
import { getUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { LeadsTable } from "@/components/leads/leads-table";

export default async function LeadsPage() {
  const ctx = await getUserContext();
  if (!ctx) redirect("/login");

  const supabase = await createClient();
  const { data: agents } = await supabase
    .from("agents")
    .select("id, name, avatar_url")
    .eq("is_active", true)
    .order("name");

  return (
    <>
      <PageHeader
        title="Leads"
        description="Every lead across all sources, scored and ready to work."
      />
      <LeadsTable agents={agents ?? []} tenantId={ctx.tenant.id} />
    </>
  );
}
