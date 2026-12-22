"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight, Loader2, Users } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { fetchLeads, type LeadFilters } from "@/lib/data/leads";
import { useQueryParams } from "@/lib/use-query-params";
import { cn } from "@/lib/utils";
import { fullName, timeAgo, initials } from "@/lib/format";
import { STAGES, SOURCE_MAP } from "@/lib/constants";
import type { LeadWithRelations } from "@/lib/types";
import { StageBadge, SourceBadge, ScoreBadge } from "@/components/leads/badges";
import { LeadsFilters } from "@/components/leads/leads-filters";
import { LeadDrawer } from "@/components/leads/lead-drawer";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

const PAGE_SIZE = 50;

type AgentOpt = { id: string; name: string; avatar_url?: string | null };

export function LeadsTable({
  agents,
  tenantId,
}: {
  agents: AgentOpt[];
  tenantId: string;
}) {
  const { get, setParams } = useQueryParams();
  const qc = useQueryClient();
  const supabase = React.useMemo(() => createClient(), []);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [busy, setBusy] = React.useState(false);

  const page = Number(get("page") ?? 0);
  const sort = get("sort") ?? "created_at";
  const dir = (get("dir") ?? "desc") as "asc" | "desc";

  const filters: LeadFilters = {
    q: get("q"),
    stage: get("stage"),
    source: get("source"),
    agent: get("agent"),
    lang: get("lang"),
    scoreMin: get("scoreMin") ? Number(get("scoreMin")) : undefined,
    scoreMax: get("scoreMax") ? Number(get("scoreMax")) : undefined,
    from: get("from"),
    to: get("to"),
    sort,
    dir,
    page,
    pageSize: PAGE_SIZE,
  };

  const queryKey = ["leads", filters];
  const { data, isLoading, isFetching } = useQuery({
    queryKey,
    queryFn: () => fetchLeads(filters),
    placeholderData: (prev) => prev,
  });

  const rows = (data?.rows ?? []) as unknown as LeadWithRelations[];
  const count = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));

  // realtime
  React.useEffect(() => {
    const ch = supabase
      .channel("leads-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "leads" }, () =>
        qc.invalidateQueries({ queryKey: ["leads"] }),
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [supabase, qc]);

  React.useEffect(() => setSelected(new Set()), [page, sort, dir, data]);

  function toggleSort(col: string) {
    if (sort === col) setParams({ dir: dir === "asc" ? "desc" : "asc" });
    else setParams({ sort: col, dir: "asc" });
  }

  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.id));
  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allOnPage) rows.forEach((r) => next.delete(r.id));
      else rows.forEach((r) => next.add(r.id));
      return next;
    });
  }
  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function bulkAssign(agentId: string) {
    setBusy(true);
    const ids = [...selected];
    const { error } = await supabase
      .from("leads")
      .update({ assigned_agent_id: agentId, assigned_at: new Date().toISOString() })
      .in("id", ids);
    if (error) toast.error(error.message);
    else {
      await Promise.all(
        ids.map((id) =>
          supabase.from("events").insert({
            tenant_id: tenantId, lead_id: id, event_type: "lead_assigned",
            event_data: { agent_id: agentId, bulk: true },
          }),
        ),
      );
      toast.success(`Assigned ${ids.length} lead${ids.length > 1 ? "s" : ""}`);
      setSelected(new Set());
      qc.invalidateQueries({ queryKey: ["leads"] });
    }
    setBusy(false);
  }

  async function bulkStage(stage: string) {
    setBusy(true);
    const ids = [...selected];
    const { error } = await supabase.from("leads").update({ stage }).in("id", ids);
    if (error) toast.error(error.message);
    else {
      await Promise.all(
        ids.map((id) =>
          supabase.from("events").insert({
            tenant_id: tenantId, lead_id: id, event_type: "stage_changed",
            event_data: { stage, bulk: true },
          }),
        ),
      );
      toast.success(`Moved ${ids.length} lead${ids.length > 1 ? "s" : ""}`);
      setSelected(new Set());
      qc.invalidateQueries({ queryKey: ["leads"] });
    }
    setBusy(false);
  }

  function exportCsv() {
    const chosen = rows.filter((r) => selected.size === 0 || selected.has(r.id));
    const headers = ["Name", "Phone", "Email", "Source", "Stage", "Score", "Agent", "City", "Created"];
    const lines = chosen.map((r) =>
      [
        fullName(r.first_name, r.last_name),
        r.phone ?? "",
        r.email ?? "",
        SOURCE_MAP[r.source]?.label ?? r.source,
        r.stage,
        r.score,
        r.assigned_agent?.name ?? "",
        r.city ?? "",
        r.created_at ?? "",
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(","),
    );
    const csv = [headers.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${chosen.length} leads`);
  }

  return (
    <div className="space-y-4">
      <LeadsFilters agents={agents} />

      {/* bulk action bar */}
      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-accent/40 px-3 py-2">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <div className="mx-1 h-5 w-px bg-border" />
          <Select onValueChange={bulkAssign} disabled={busy}>
            <SelectTrigger className="h-8 w-[150px]"><SelectValue placeholder="Assign to…" /></SelectTrigger>
            <SelectContent>
              {agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select onValueChange={bulkStage} disabled={busy}>
            <SelectTrigger className="h-8 w-[150px]"><SelectValue placeholder="Change stage…" /></SelectTrigger>
            <SelectContent>
              {STAGES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button size="sm" variant="outline" onClick={exportCsv} disabled={busy}>Export CSV</Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
          {busy && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        </div>
      )}

      {/* table */}
      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                <th className="w-10 px-3 py-3">
                  <Checkbox checked={allOnPage} onCheckedChange={toggleAll} aria-label="Select all" />
                </th>
                <Th label="Lead" col="first_name" sort={sort} dir={dir} onSort={toggleSort} />
                <Th label="Source" col="source" sort={sort} dir={dir} onSort={toggleSort} />
                <Th label="Score" col="score" sort={sort} dir={dir} onSort={toggleSort} />
                <Th label="Stage" col="stage" sort={sort} dir={dir} onSort={toggleSort} />
                <th className="px-3 py-3 font-medium">Agent</th>
                <Th label="Created" col="created_at" sort={sort} dir={dir} onSort={toggleSort} />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i} className="border-b">
                    <td colSpan={7} className="px-3 py-3"><Skeleton className="h-8 w-full" /></td>
                  </tr>
                ))
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-16">
                    <div className="flex flex-col items-center gap-2 text-center text-muted-foreground">
                      <Users className="size-8 opacity-40" />
                      <p className="text-sm font-medium">No leads match your filters</p>
                      <p className="text-xs">Try clearing filters or adjusting your search.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((lead) => (
                  <tr
                    key={lead.id}
                    onClick={() => setParams({ lead: lead.id })}
                    className={cn(
                      "group cursor-pointer border-b transition-colors hover:bg-accent/40",
                      selected.has(lead.id) && "bg-primary/5",
                    )}
                  >
                    <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={selected.has(lead.id)}
                        onCheckedChange={() => toggleOne(lead.id)}
                        aria-label="Select row"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-medium">{fullName(lead.first_name, lead.last_name)}</div>
                      <div className="text-xs text-muted-foreground">
                        {lead.phone ?? lead.email ?? "No contact"}
                      </div>
                    </td>
                    <td className="px-3 py-3"><SourceBadge source={lead.source} /></td>
                    <td className="px-3 py-3"><ScoreBadge score={lead.score ?? 0} /></td>
                    <td className="px-3 py-3"><StageBadge stage={lead.stage ?? "new"} /></td>
                    <td className="px-3 py-3">
                      {lead.assigned_agent ? (
                        <div className="flex items-center gap-2">
                          <Avatar className="size-6">
                            {lead.assigned_agent.avatar_url && (
                              <AvatarImage src={lead.assigned_agent.avatar_url} />
                            )}
                            <AvatarFallback className="bg-muted text-[10px]">
                              {initials(lead.assigned_agent.name)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-xs">{lead.assigned_agent.name}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Unassigned</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
                      {timeAgo(lead.created_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* footer / pagination */}
        <div className="flex items-center justify-between border-t px-3 py-2.5 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            {isFetching && <Loader2 className="size-3.5 animate-spin" />}
            <span className="text-xs">
              {count === 0 ? "0 leads" : `${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, count)} of ${count}`}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline" size="icon" className="size-8"
              disabled={page <= 0}
              onClick={() => setParams({ page: page - 1 })}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="px-2 text-xs text-muted-foreground">
              Page {page + 1} / {totalPages}
            </span>
            <Button
              variant="outline" size="icon" className="size-8"
              disabled={page + 1 >= totalPages}
              onClick={() => setParams({ page: page + 1 })}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      <LeadDrawer agents={agents} tenantId={tenantId} />
    </div>
  );
}

function Th({
  label, col, sort, dir, onSort,
}: {
  label: string; col: string; sort: string; dir: "asc" | "desc"; onSort: (c: string) => void;
}) {
  const active = sort === col;
  return (
    <th className="px-3 py-3 font-medium">
      <button
        onClick={() => onSort(col)}
        className={cn("inline-flex items-center gap-1 hover:text-foreground", active && "text-foreground")}
      >
        {label}
        {active ? (
          dir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />
        ) : (
          <ArrowUpDown className="size-3 opacity-40" />
        )}
      </button>
    </th>
  );
}
