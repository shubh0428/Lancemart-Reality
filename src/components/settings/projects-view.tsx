"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Building2, MapPin, Loader2, Archive, ArchiveRestore } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { formatRange, formatDate } from "@/lib/format";
import type { Project } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

export function ProjectsView({ tenantId }: { tenantId: string }) {
  const supabase = React.useMemo(() => createClient(), []);
  const qc = useQueryClient();
  const { data: projects, isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => {
      const { data, error } = await supabase.from("projects").select("*").order("created_at");
      if (error) throw error;
      return data as Project[];
    },
  });

  const [editing, setEditing] = React.useState<Project | null>(null);
  const [open, setOpen] = React.useState(false);

  async function toggleArchive(p: Project) {
    const status = p.status === "archived" ? "active" : "archived";
    const { error } = await supabase.from("projects").update({ status }).eq("id", p.id);
    if (error) toast.error(error.message);
    else {
      toast.success(status === "archived" ? "Project archived" : "Project restored");
      qc.invalidateQueries({ queryKey: ["projects"] });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button onClick={() => { setEditing(null); setOpen(true); }}>
          <Plus className="size-4" /> Add project
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}
        </div>
      ) : (projects?.length ?? 0) === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed py-16 text-center">
          <Building2 className="size-10 text-muted-foreground/40" />
          <div>
            <p className="font-medium">No projects yet</p>
            <p className="text-sm text-muted-foreground">Add your towers or developments to attach leads to them.</p>
          </div>
          <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="size-4" /> Add project</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {projects!.map((p) => (
            <div
              key={p.id}
              className={cn(
                "flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between",
                p.status === "archived" && "opacity-60",
              )}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{p.name}</span>
                  {p.rera_number && (
                    <span className="rounded bg-success/12 px-1.5 py-0.5 text-[10px] font-medium text-success">
                      RERA
                    </span>
                  )}
                  {p.status === "archived" && (
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">Archived</span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {(p.location || p.city) && (
                    <span className="flex items-center gap-1"><MapPin className="size-3" /> {[p.location, p.city].filter(Boolean).join(", ")}</span>
                  )}
                  <span>{formatRange(p.price_min, p.price_max)}</span>
                  {p.total_units != null && <span>{p.sold_units ?? 0}/{p.total_units} units</span>}
                  {p.possession_date && <span>Possession {formatDate(p.possession_date, "MMM yyyy")}</span>}
                </div>
                {(p.unit_types?.length ?? 0) > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {p.unit_types!.map((u) => (
                      <span key={u} className="rounded bg-secondary px-1.5 py-0.5 text-[11px] font-medium">{u}</span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" onClick={() => toggleArchive(p)} aria-label="Archive">
                  {p.status === "archived" ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
                </Button>
                <Button variant="ghost" size="icon" onClick={() => { setEditing(p); setOpen(true); }} aria-label="Edit">
                  <Pencil className="size-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ProjectDialog open={open} onOpenChange={setOpen} project={editing} tenantId={tenantId} />
    </div>
  );
}

function ProjectDialog({
  open, onOpenChange, project, tenantId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  project: Project | null;
  tenantId: string;
}) {
  const supabase = React.useMemo(() => createClient(), []);
  const qc = useQueryClient();
  const [busy, setBusy] = React.useState(false);
  const [form, setForm] = React.useState({
    name: "", location: "", city: "", state: "", rera_number: "",
    possession_date: "", total_units: "", price_min: "", price_max: "", unit_types: "",
  });

  React.useEffect(() => {
    if (open) {
      setForm({
        name: project?.name ?? "",
        location: project?.location ?? "",
        city: project?.city ?? "",
        state: project?.state ?? "",
        rera_number: project?.rera_number ?? "",
        possession_date: project?.possession_date ?? "",
        total_units: project?.total_units != null ? String(project.total_units) : "",
        price_min: project?.price_min != null ? String(project.price_min) : "",
        price_max: project?.price_max != null ? String(project.price_max) : "",
        unit_types: (project?.unit_types ?? []).join(", "),
      });
    }
  }, [open, project]);

  async function save() {
    if (!form.name.trim()) { toast.error("Project name is required"); return; }
    setBusy(true);
    const payload = {
      name: form.name.trim(),
      location: form.location.trim() || null,
      city: form.city.trim() || null,
      state: form.state.trim() || null,
      rera_number: form.rera_number.trim() || null,
      possession_date: form.possession_date || null,
      total_units: form.total_units ? Number(form.total_units) : null,
      price_min: form.price_min ? Number(form.price_min) : null,
      price_max: form.price_max ? Number(form.price_max) : null,
      unit_types: form.unit_types ? form.unit_types.split(",").map((s) => s.trim()).filter(Boolean) : [],
    };
    const { error } = project
      ? await supabase.from("projects").update(payload).eq("id", project.id)
      : await supabase.from("projects").insert({ ...payload, tenant_id: tenantId });
    if (error) toast.error(error.message);
    else {
      toast.success(project ? "Project updated" : "Project added");
      qc.invalidateQueries({ queryKey: ["projects"] });
      onOpenChange(false);
    }
    setBusy(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{project ? "Edit project" : "Add project"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Name</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Skyline Towers" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Location / area</Label>
              <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Wakad" />
            </div>
            <div className="space-y-2">
              <Label>City</Label>
              <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Pune" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>State</Label>
              <Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="Maharashtra" />
            </div>
            <div className="space-y-2">
              <Label>RERA number</Label>
              <Input value={form.rera_number} onChange={(e) => setForm({ ...form, rera_number: e.target.value })} placeholder="P52100…" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Price min (₹)</Label>
              <Input type="number" value={form.price_min} onChange={(e) => setForm({ ...form, price_min: e.target.value })} placeholder="7500000" />
            </div>
            <div className="space-y-2">
              <Label>Price max (₹)</Label>
              <Input type="number" value={form.price_max} onChange={(e) => setForm({ ...form, price_max: e.target.value })} placeholder="12500000" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Total units</Label>
              <Input type="number" value={form.total_units} onChange={(e) => setForm({ ...form, total_units: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Possession date</Label>
              <Input type="date" value={form.possession_date} onChange={(e) => setForm({ ...form, possession_date: e.target.value })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Unit types <span className="text-muted-foreground">(comma separated)</span></Label>
            <Input value={form.unit_types} onChange={(e) => setForm({ ...form, unit_types: e.target.value })} placeholder="2BHK, 3BHK, 4BHK" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button onClick={save} disabled={busy}>
            {busy && <Loader2 className="size-4 animate-spin" />}
            {project ? "Save changes" : "Add project"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
