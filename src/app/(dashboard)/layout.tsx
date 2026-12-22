import { redirect } from "next/navigation";
import { getUserContext } from "@/lib/auth";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";
import { MobileBottomNav } from "@/components/dashboard/mobile-nav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getUserContext();
  if (!ctx) redirect("/login");

  const { tenant, agent, email } = ctx;

  return (
    <div className="flex min-h-dvh">
      <Sidebar tenantName={tenant.name} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          tenantName={tenant.name}
          name={agent.name}
          email={email}
          avatarUrl={agent.avatar_url}
          role={agent.role ?? "agent"}
        />
        <main className="flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-8 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
}
