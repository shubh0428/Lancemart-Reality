import { getUserContext } from "@/lib/auth";
import { PageHeader } from "@/components/page-header";
import { DashboardView } from "@/components/dashboard/dashboard-view";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const ctx = await getUserContext();
  const first = ctx?.agent.name?.split(" ")[0] ?? "there";

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${first}`}
        description="Here's what's happening across your pipeline today."
      />
      <DashboardView />
    </>
  );
}
