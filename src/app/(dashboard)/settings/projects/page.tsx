import { redirect } from "next/navigation";
import { getUserContext } from "@/lib/auth";
import { PageHeader } from "@/components/page-header";
import { SettingsTabs } from "@/components/settings/settings-tabs";
import { ProjectsView } from "@/components/settings/projects-view";

export default async function ProjectsSettingsPage() {
  const ctx = await getUserContext();
  if (!ctx) redirect("/login");

  return (
    <>
      <PageHeader title="Settings" description="Manage your workspace, branding and projects." />
      <SettingsTabs />
      <ProjectsView tenantId={ctx.tenant.id} />
    </>
  );
}
