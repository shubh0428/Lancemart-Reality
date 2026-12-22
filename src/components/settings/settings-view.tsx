"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import type { Tenant } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { BrandMark } from "@/components/brand";

const TIMEZONES = [
  "Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Asia/Karachi",
  "Europe/London", "America/New_York", "America/Los_Angeles", "UTC",
];

const PRESET_COLORS = ["#D4A843", "#2563EB", "#059669", "#DC2626", "#7C3AED", "#0891B2", "#DB2777", "#EA580C"];

export function SettingsView({ tenant, email }: { tenant: Tenant; email: string | null }) {
  const supabase = React.useMemo(() => createClient(), []);
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [form, setForm] = React.useState({
    name: tenant.name,
    primary_color: tenant.primary_color ?? "#D4A843",
    timezone: tenant.timezone ?? "Asia/Kolkata",
    logo_url: tenant.logo_url ?? "",
  });

  async function save() {
    setBusy(true);
    const { error } = await supabase
      .from("tenants")
      .update({
        name: form.name.trim(),
        primary_color: form.primary_color,
        timezone: form.timezone,
        logo_url: form.logo_url.trim() || null,
      })
      .eq("id", tenant.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Settings saved");
      router.refresh();
    }
    setBusy(false);
  }

  return (
    <div className="max-w-2xl space-y-6">
      {/* workspace */}
      <section className="rounded-2xl border bg-card p-5">
        <h2 className="font-heading text-sm font-semibold">Workspace</h2>
        <p className="mb-4 text-xs text-muted-foreground">Basic details for your developer account.</p>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Workspace name</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Slug</Label>
              <Input value={tenant.slug} disabled className="font-mono text-sm" />
            </div>
            <div className="space-y-2">
              <Label>Plan</Label>
              <Input value={(tenant.plan ?? "trial").toUpperCase()} disabled />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Owner email</Label>
            <Input value={email ?? ""} disabled />
          </div>
        </div>
      </section>

      {/* branding */}
      <section className="rounded-2xl border bg-card p-5">
        <h2 className="font-heading text-sm font-semibold">Branding</h2>
        <p className="mb-4 text-xs text-muted-foreground">Colors and logo used across your dashboard.</p>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Primary color</Label>
            <div className="flex flex-wrap items-center gap-2">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, primary_color: c })}
                  className="flex size-8 items-center justify-center rounded-lg border shadow-xs"
                  style={{ backgroundColor: c }}
                  aria-label={c}
                >
                  {form.primary_color.toLowerCase() === c.toLowerCase() && (
                    <Check className="size-4 text-white" />
                  )}
                </button>
              ))}
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.primary_color}
                  onChange={(e) => setForm({ ...form, primary_color: e.target.value })}
                  className="size-8 cursor-pointer rounded border bg-transparent"
                />
                <Input
                  value={form.primary_color}
                  onChange={(e) => setForm({ ...form, primary_color: e.target.value })}
                  className="w-28 font-mono text-sm"
                />
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Logo URL</Label>
            <div className="flex items-center gap-3">
              {form.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.logo_url} alt="logo" className="size-10 rounded-lg border object-contain" />
              ) : (
                <BrandMark />
              )}
              <Input
                value={form.logo_url}
                onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
                placeholder="https://…/logo.png"
              />
            </div>
          </div>
        </div>
      </section>

      {/* localization */}
      <section className="rounded-2xl border bg-card p-5">
        <h2 className="font-heading text-sm font-semibold">Localization</h2>
        <p className="mb-4 text-xs text-muted-foreground">Timezone used for scheduling and quiet hours.</p>
        <div className="space-y-2">
          <Label>Timezone</Label>
          <Select value={form.timezone} onValueChange={(v) => setForm({ ...form, timezone: v })}>
            <SelectTrigger className="sm:w-72"><SelectValue /></SelectTrigger>
            <SelectContent>
              {TIMEZONES.map((tz) => <SelectItem key={tz} value={tz}>{tz}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </section>

      <div className="flex justify-end">
        <Button onClick={save} disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          Save changes
        </Button>
      </div>
    </div>
  );
}
