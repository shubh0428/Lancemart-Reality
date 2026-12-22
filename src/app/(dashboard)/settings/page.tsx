import { redirect } from "next/navigation";
import { getUserContext } from "@/lib/auth";
import { PageHeader } from "@/components/page-header";
import { SettingsTabs } from "@/components/settings/settings-tabs";
import { SettingsView } from "@/components/settings/settings-view";

export default async function SettingsPage() {
  const ctx = await getUserContext();
  if (!ctx) redirect("/login");

  return (
    <>
      <PageHeader title="Settings" description="Manage your workspace, branding and projects." />
      <SettingsTabs />
      <SettingsView tenant={ctx.tenant} email={ctx.email} />
    </>
  );
}
