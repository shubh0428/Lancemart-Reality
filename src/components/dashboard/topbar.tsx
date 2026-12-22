"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { ThemeToggle } from "@/components/dashboard/theme-toggle";
import { UserMenu } from "@/components/dashboard/user-menu";
import { MobileNavTrigger } from "@/components/dashboard/mobile-nav";

export function Topbar({
  tenantName,
  name,
  email,
  avatarUrl,
  role,
}: {
  tenantName: string;
  name: string;
  email: string | null;
  avatarUrl: string | null;
  role: string;
}) {
  const router = useRouter();
  const [q, setQ] = React.useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const query = q.trim();
    router.push(query ? `/leads?q=${encodeURIComponent(query)}` : "/leads");
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-md sm:px-6">
      <MobileNavTrigger tenantName={tenantName} />

      <form onSubmit={submit} className="relative hidden max-w-md flex-1 sm:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search leads by name, phone or email…"
          className="h-9 w-full rounded-lg border bg-muted/40 pl-9 pr-3 text-sm outline-none transition focus:border-ring focus:bg-background focus:ring-2 focus:ring-ring/30"
        />
      </form>

      <div className="flex-1 sm:hidden" />

      <div className="flex items-center gap-1.5">
        <ThemeToggle />
        <div className="mx-1 h-6 w-px bg-border" />
        <UserMenu name={name} email={email} avatarUrl={avatarUrl} role={role} />
      </div>
    </header>
  );
}
