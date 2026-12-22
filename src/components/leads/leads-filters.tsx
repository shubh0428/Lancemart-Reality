"use client";

import * as React from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { STAGES, SOURCES, LANGUAGES } from "@/lib/constants";
import { useQueryParams } from "@/lib/use-query-params";

type AgentOpt = { id: string; name: string };

export function LeadsFilters({ agents }: { agents: AgentOpt[] }) {
  const { get, setParams } = useQueryParams();
  const [search, setSearch] = React.useState(get("q") ?? "");

  // debounce search → url
  React.useEffect(() => {
    const t = setTimeout(() => {
      if ((get("q") ?? "") !== search) setParams({ q: search }, { resetPage: true });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  React.useEffect(() => {
    setSearch(get("q") ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [get("q")]);

  const activeCount = [
    get("stage"),
    get("source"),
    get("agent"),
    get("lang"),
    get("scoreMin"),
    get("scoreMax"),
    get("from"),
    get("to"),
  ].filter(Boolean).length;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-[220px] flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone or email…"
          className="pl-9"
        />
      </div>

      <Select value={get("stage") ?? "all"} onValueChange={(v) => setParams({ stage: v }, { resetPage: true })}>
        <SelectTrigger className="w-[150px]"><SelectValue placeholder="Stage" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All stages</SelectItem>
          {STAGES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
        </SelectContent>
      </Select>

      <Select value={get("source") ?? "all"} onValueChange={(v) => setParams({ source: v }, { resetPage: true })}>
        <SelectTrigger className="w-[140px]"><SelectValue placeholder="Source" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All sources</SelectItem>
          {SOURCES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
        </SelectContent>
      </Select>

      <Select value={get("agent") ?? "all"} onValueChange={(v) => setParams({ agent: v }, { resetPage: true })}>
        <SelectTrigger className="w-[150px]"><SelectValue placeholder="Agent" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All agents</SelectItem>
          <SelectItem value="unassigned">Unassigned</SelectItem>
          {agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
        </SelectContent>
      </Select>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="gap-2">
            <SlidersHorizontal className="size-4" />
            More
            {activeCount > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                {activeCount}
              </span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-72 space-y-4">
          <div className="space-y-2">
            <Label className="text-xs">Language</Label>
            <Select value={get("lang") ?? "all"} onValueChange={(v) => setParams({ lang: v }, { resetPage: true })}>
              <SelectTrigger><SelectValue placeholder="Language" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any language</SelectItem>
                {LANGUAGES.map((l) => <SelectItem key={l.value} value={l.value}>{l.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Score range</Label>
            <div className="flex items-center gap-2">
              <Input
                type="number" min={0} max={100} placeholder="Min"
                defaultValue={get("scoreMin") ?? ""}
                onBlur={(e) => setParams({ scoreMin: e.target.value || null }, { resetPage: true })}
              />
              <span className="text-muted-foreground">–</span>
              <Input
                type="number" min={0} max={100} placeholder="Max"
                defaultValue={get("scoreMax") ?? ""}
                onBlur={(e) => setParams({ scoreMax: e.target.value || null }, { resetPage: true })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Created between</Label>
            <div className="flex items-center gap-2">
              <Input
                type="date" defaultValue={get("from")?.slice(0, 10) ?? ""}
                onChange={(e) => setParams({ from: e.target.value ? new Date(e.target.value).toISOString() : null }, { resetPage: true })}
              />
              <Input
                type="date" defaultValue={get("to")?.slice(0, 10) ?? ""}
                onChange={(e) => setParams({ to: e.target.value ? new Date(e.target.value + "T23:59:59").toISOString() : null }, { resetPage: true })}
              />
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {(activeCount > 0 || search) && (
        <Button
          variant="ghost"
          className="gap-1.5 text-muted-foreground"
          onClick={() => {
            setSearch("");
            setParams(
              { q: null, stage: null, source: null, agent: null, lang: null, scoreMin: null, scoreMax: null, from: null, to: null, page: null },
            );
          }}
        >
          <X className="size-4" /> Clear
        </Button>
      )}
    </div>
  );
}
