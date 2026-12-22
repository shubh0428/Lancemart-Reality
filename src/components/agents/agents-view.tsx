"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Mail, Phone, Pencil, UserCog, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";
import { LANGUAGES, LANGUAGE_MAP, AGENT_ROLES } from "@/lib/constants";
import type { Agent, Project } from "@/lib/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { MultiSelect } from "@/components/ui/multi-select";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

const ROLE_STYLE: Record<string, string> = {
  admin: "bg-primary/15 text-primary",
  team_lead: "bg-info/15 text-info",
  agent: "bg-muted text-muted-foreground",
};

export function AgentsView({
  projects,
  tenantId,
}: {
  projects: Project[];
  tenantId: string;
}) {
  const supabase = React.useMemo(() => createClient(), []);
  const { data: agents, isLoading } = useQuery({
    queryKey: ["agents"],
    queryFn: async () => {
      const { data, error } = await supabase.from("agents").select("*").order("created_at");
      if (error) throw error;
      return data as Agent[];
    },
  });

  const [editing, setEditing] = React.useState<Agent | null>(null);
  const [open, setOpen] = React.useState(false);

  function openNew() { setEditing(null); setOpen(true); }
  function openEdit(a: Agent) { setEditing(a); setOpen(true); }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button onClick={openNew}><Plus className="size-4" /> Add agent</Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 w-full rounded-2xl" />)}
        </div>
      ) : (agents?.length ?? 0) === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed py-16 text-center">
          <UserCog className="size-10 text-muted-foreground/40" />
          <div>
            <p className="font-medium">No agents yet</p>
            <p className="text-sm text-muted-foreground">Add your sales team to start routing leads.</p>
          </div>
          <Button onClick={openNew}><Plus className="size-4" /> Add your first agent</Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {agents!.map((a) => (
            <div key={a.id} className="group relative rounded-2xl border bg-card p-4 shadow-xs transition-shadow hover:shadow-sm">
              <button
                onClick={() => openEdit(a)}
                className="absolute right-3 top-3 flex size-8 items-center justify-center rounded-lg text-muted-foreground opacity-0 transition hover:bg-accent group-hover:opacity-100"
                aria-label="Edit agent"
              >
                <Pencil className="size-4" />
              </button>
              <div className="flex items-center gap-3">
                <Avatar className="size-11 border">
                  {a.avatar_url && <AvatarImage src={a.avatar_url} />}
                  <AvatarFallback className="bg-primary/15 font-semibold text-primary">
                    {initials(a.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{a.name}</span>
                    {!a.is_active && (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">Inactive</span>
                    )}
                  </div>
                  <span className={cn("mt-0.5 inline-flex rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide", ROLE_STYLE[a.role ?? "agent"])}>
                    {(a.role ?? "agent").replace("_", " ")}
                  </span>
                </div>
              </div>

              <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                {a.email && <div className="flex items-center gap-2"><Mail className="size-3.5" /> <span className="truncate">{a.email}</span></div>}
                {a.phone && <div className="flex items-center gap-2"><Phone className="size-3.5" /> {a.phone}</div>}
              </div>

              {(a.languages?.length ?? 0) > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {a.languages!.map((l) => (
                    <span key={l} className="rounded bg-secondary px-1.5 py-0.5 text-[11px] font-medium">
                      {LANGUAGE_MAP[l]?.label ?? l}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-3 border-t pt-2 text-xs text-muted-foreground">
                Capacity: <span className="font-medium text-foreground">{a.max_leads_per_day}</span> leads/day
              </div>
            </div>
          ))}
        </div>
      )}

      <AgentDialog
        open={open}
        onOpenChange={setOpen}
        agent={editing}
        projects={projects}
        tenantId={tenantId}
      />
    </div>
  );
}

function AgentDialog({
  open, onOpenChange, agent, projects, tenantId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  agent: Agent | null;
  projects: Project[];
  tenantId: string;
}) {
  const supabase = React.useMemo(() => createClient(), []);
  const qc = useQueryClient();
  const [busy, setBusy] = React.useState(false);

  const [form, setForm] = React.useState({
    name: "", email: "", phone: "", role: "agent",
    languages: ["en"] as string[], specializations: [] as string[],
    max_leads_per_day: 20, is_active: true,
  });

  React.useEffect(() => {
    if (open) {
      setForm({
        name: agent?.name ?? "",
        email: agent?.email ?? "",
        phone: agent?.phone ?? "",
        role: agent?.role ?? "agent",
        languages: agent?.languages ?? ["en"],
        specializations: agent?.specializations ?? [],
        max_leads_per_day: agent?.max_leads_per_day ?? 20,
        is_active: agent?.is_active ?? true,
      });
    }
  }, [open, agent]);

  async function save() {
    if (!form.name.trim()) { toast.error("Name is required"); return; }
    setBusy(true);
    const payload = {
      name: form.name.trim(),
      email: form.email.trim() || null,
      phone: form.phone.trim() || null,
      role: form.role,
      languages: form.languages,
      specializations: form.specializations,
      max_leads_per_day: Number(form.max_leads_per_day) || 20,
      is_active: form.is_active,
    };
    const { error } = agent
      ? await supabase.from("agents").update(payload).eq("id", agent.id)
      : await supabase.from("agents").insert({ ...payload, tenant_id: tenantId });
    if (error) toast.error(error.message);
    else {
      toast.success(agent ? "Agent updated" : "Agent added");
      qc.invalidateQueries({ queryKey: ["agents"] });
      onOpenChange(false);
    }
    setBusy(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{agent ? "Edit agent" : "Add agent"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Name</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Priya Sharma" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Role</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {AGENT_ROLES.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Max leads/day</Label>
              <Input
                type="number" min={1}
                value={form.max_leads_per_day}
                onChange={(e) => setForm({ ...form, max_leads_per_day: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Languages</Label>
            <MultiSelect
              options={LANGUAGES}
              value={form.languages}
              onChange={(v) => setForm({ ...form, languages: v })}
              placeholder="Select languages"
            />
          </div>
          <div className="space-y-2">
            <Label>Project specializations</Label>
            <MultiSelect
              options={projects.map((p) => ({ value: p.id, label: p.name }))}
              value={form.specializations}
              onChange={(v) => setForm({ ...form, specializations: v })}
              placeholder="All projects"
            />
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <Label className="cursor-pointer">Active</Label>
              <p className="text-xs text-muted-foreground">Inactive agents don&apos;t receive new leads.</p>
            </div>
            <Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button onClick={save} disabled={busy}>
            {busy && <Loader2 className="size-4 animate-spin" />}
            {agent ? "Save changes" : "Add agent"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
