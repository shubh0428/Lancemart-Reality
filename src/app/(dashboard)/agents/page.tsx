import { redirect } from "next/navigation";
import { getUserContext } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/page-header";
import { AgentsView } from "@/components/agents/agents-view";

export default async function AgentsPage() {
  const ctx = await getUserContext();
  if (!ctx) redirect("/login");

  const supabase = await createClient();
  const { data: projects } = await supabase
    .from("projects")
    .select("*")
    .order("name");

  return (
    <>
      <PageHeader
        title="Team"
        description="Manage your sales agents, their languages and specializations."
      />
      <AgentsView projects={projects ?? []} tenantId={ctx.tenant.id} />
    </>
  );
}
