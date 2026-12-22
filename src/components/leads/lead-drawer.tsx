"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Phone, Mail, MapPin, Languages, Building2, IndianRupee, Clock,
  MessageSquare, StickyNote, CalendarPlus, Activity, Eye, FileText, Loader2, Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { LEAD_SELECT } from "@/lib/data/leads";
import { useQueryParams } from "@/lib/use-query-params";
import { cn } from "@/lib/utils";
import {
  fullName, initials, timeAgo, formatDateTime, formatRange, formatDuration,
} from "@/lib/format";
import { STAGES, TIMELINE_MAP, LANGUAGE_MAP, scoreTone } from "@/lib/constants";
import type { LeadWithRelations, Conversation, EventRow } from "@/lib/types";
import { StageBadge, SourceBadge } from "@/components/leads/badges";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";

type AgentOpt = { id: string; name: string; avatar_url?: string | null };

const EVENT_LABELS: Record<string, string> = {
  lead_created: "Lead created",
  lead_scored: "Score updated",
  lead_assigned: "Assigned",
  message_sent: "Message sent",
  note_added: "Note added",
  call_made: "Call logged",
  viewing_booked: "Viewing booked",
  booking_confirmed: "Booking confirmed",
  stage_changed: "Stage changed",
  consent_captured: "Consent captured",
  walkthrough_opened: "Walkthrough opened",
  followup_scheduled: "Follow-up scheduled",
};

export function LeadDrawer({ agents, tenantId }: { agents: AgentOpt[]; tenantId: string }) {
  const { get, setParams } = useQueryParams();
  const leadId = get("lead");
  const open = Boolean(leadId);

  return (
    <Sheet open={open} onOpenChange={(o) => !o && setParams({ lead: null })}>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-y-auto p-0 scrollbar-thin sm:max-w-xl"
      >
        {leadId && <DrawerBody leadId={leadId} agents={agents} tenantId={tenantId} />}
      </SheetContent>
    </Sheet>
  );
}

function DrawerBody({ leadId, agents, tenantId }: { leadId: string; agents: AgentOpt[]; tenantId: string }) {
  const supabase = React.useMemo(() => createClient(), []);
  const qc = useQueryClient();
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const { data: lead, isLoading } = useQuery({
    queryKey: ["lead", leadId],
    queryFn: async () => {
      const { data, error } = await supabase.from("leads").select(LEAD_SELECT).eq("id", leadId).single();
      if (error) throw error;
      return data as unknown as LeadWithRelations;
    },
  });

  const { data: conversations } = useQuery({
    queryKey: ["lead-conversations", leadId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("conversations")
        .select("*, agent:agents(name)")
        .eq("lead_id", leadId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data as unknown as (Conversation & { agent: { name: string } | null })[];
    },
  });

  const { data: events } = useQuery({
    queryKey: ["lead-events", leadId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*, agent:agents(name)")
        .eq("lead_id", leadId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as (EventRow & { agent: { name: string } | null })[];
    },
  });

  function invalidate() {
    qc.invalidateQueries({ queryKey: ["lead", leadId] });
    qc.invalidateQueries({ queryKey: ["lead-conversations", leadId] });
    qc.invalidateQueries({ queryKey: ["lead-events", leadId] });
    qc.invalidateQueries({ queryKey: ["leads"] });
    qc.invalidateQueries({ queryKey: ["dashboard_metrics"] });
  }

  async function changeStage(stage: string) {
    setBusy(true);
    const { error } = await supabase.from("leads").update({ stage }).eq("id", leadId);
    if (error) toast.error(error.message);
    else {
      await supabase.from("events").insert({ tenant_id: tenantId, lead_id: leadId, event_type: "stage_changed", event_data: { stage } });
      toast.success("Stage updated");
      invalidate();
    }
    setBusy(false);
  }

  async function reassign(agentId: string) {
    setBusy(true);
    const { error } = await supabase
      .from("leads")
      .update({ assigned_agent_id: agentId, assigned_at: new Date().toISOString() })
      .eq("id", leadId);
    if (error) toast.error(error.message);
    else {
      await supabase.from("events").insert({ tenant_id: tenantId, lead_id: leadId, event_type: "lead_assigned", event_data: { agent_id: agentId } });
      toast.success("Lead reassigned");
      invalidate();
    }
    setBusy(false);
  }

  async function addNote() {
    if (!note.trim()) return;
    setBusy(true);
    const { error } = await supabase.from("conversations").insert({
      tenant_id: tenantId, lead_id: leadId, channel: "note", direction: "system", content: note.trim(),
    });
    if (error) toast.error(error.message);
    else {
      await supabase.from("events").insert({ tenant_id: tenantId, lead_id: leadId, event_type: "note_added", event_data: {} });
      setNote("");
      toast.success("Note added");
      invalidate();
    }
    setBusy(false);
  }

  async function scheduleFollowup(whenISO: string) {
    setBusy(true);
    const { error } = await supabase
      .from("leads")
      .update({ next_action_at: whenISO, next_action: "Follow up" })
      .eq("id", leadId);
    if (error) toast.error(error.message);
    else {
      await supabase.from("events").insert({ tenant_id: tenantId, lead_id: leadId, event_type: "followup_scheduled", event_data: { at: whenISO } });
      toast.success("Follow-up scheduled");
      invalidate();
    }
    setBusy(false);
  }

  if (isLoading || !lead) {
    return (
      <div className="space-y-4 p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const name = fullName(lead.first_name, lead.last_name);
  const rooms = Array.isArray(lead.walkthrough_rooms_viewed)
    ? (lead.walkthrough_rooms_viewed as string[])
    : [];

  return (
    <div>
      {/* header */}
      <SheetHeader className="space-y-0 border-b p-5">
        <div className="flex items-start gap-3">
          <Avatar className="size-12 border">
            <AvatarFallback className="bg-primary/15 font-semibold text-primary">
              {initials(name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <SheetTitle className="truncate text-lg">{name}</SheetTitle>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <SourceBadge source={lead.source} />
              <StageBadge stage={lead.stage ?? "new"} />
            </div>
          </div>
          <div className="text-right">
            <div className={cn("font-heading text-2xl font-semibold tabular-nums", scoreTone(lead.score ?? 0))}>
              {lead.score ?? 0}
            </div>
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Sparkles className="size-3" /> AI score
            </div>
          </div>
        </div>
      </SheetHeader>

      <div className="space-y-5 p-5">
        {/* quick actions */}
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Stage</label>
            <Select value={lead.stage ?? "new"} onValueChange={changeStage} disabled={busy}>
              <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                {STAGES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Assigned agent</label>
            <Select value={lead.assigned_agent_id ?? ""} onValueChange={reassign} disabled={busy}>
              <SelectTrigger className="h-9"><SelectValue placeholder="Unassigned" /></SelectTrigger>
              <SelectContent>
                {agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* contact facts */}
        <div className="grid grid-cols-1 gap-2 rounded-xl border bg-muted/20 p-3 text-sm sm:grid-cols-2">
          <Fact icon={Phone} label="Phone" value={lead.phone} href={lead.phone ? `tel:${lead.phone}` : undefined} />
          <Fact icon={Mail} label="Email" value={lead.email} href={lead.email ? `mailto:${lead.email}` : undefined} />
          <Fact icon={MapPin} label="Location" value={[lead.city, lead.state].filter(Boolean).join(", ") || null} />
          <Fact icon={Languages} label="Language" value={LANGUAGE_MAP[lead.language ?? "en"]?.label ?? lead.language} />
          <Fact icon={Building2} label="Project" value={lead.project?.name ?? null} />
          <Fact icon={IndianRupee} label="Budget" value={formatRange(lead.budget_min, lead.budget_max)} />
          <Fact icon={Clock} label="Timeline" value={lead.timeline ? (TIMELINE_MAP[lead.timeline]?.label ?? lead.timeline) : null} />
          <Fact icon={Eye} label="Purpose" value={lead.purpose ?? null} />
        </div>

        {/* engagement */}
        <div className="rounded-xl border p-3">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Engagement</div>
          <div className="flex flex-wrap gap-4 text-sm">
            <Stat icon={Eye} label="Walkthrough" value={lead.walkthrough_opened ? formatDuration(lead.walkthrough_time_seconds) : "Not opened"} active={!!lead.walkthrough_opened} />
            <Stat icon={FileText} label="Brochure" value={lead.brochure_opened ? "Opened" : "Not opened"} active={!!lead.brochure_opened} />
          </div>
          {rooms.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {rooms.map((r, i) => (
                <span key={i} className="rounded-md bg-primary/10 px-2 py-0.5 text-xs text-primary">{r}</span>
              ))}
            </div>
          )}
        </div>

        {/* tabs: timeline / activity */}
        <Tabs defaultValue="timeline">
          <TabsList className="w-full">
            <TabsTrigger value="timeline" className="flex-1"><MessageSquare className="size-4" /> Timeline</TabsTrigger>
            <TabsTrigger value="activity" className="flex-1"><Activity className="size-4" /> Activity</TabsTrigger>
          </TabsList>

          <TabsContent value="timeline" className="space-y-3 pt-3">
            {/* add note */}
            <div className="space-y-2 rounded-xl border p-3">
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add an internal note…"
                rows={2}
                className="resize-none"
              />
              <div className="flex items-center justify-between">
                <FollowupButton onSchedule={scheduleFollowup} disabled={busy} current={lead.next_action_at} />
                <Button size="sm" onClick={addNote} disabled={busy || !note.trim()}>
                  {busy ? <Loader2 className="size-4 animate-spin" /> : <StickyNote className="size-4" />}
                  Add note
                </Button>
              </div>
            </div>

            {(conversations?.length ?? 0) === 0 ? (
              <EmptyMini icon={MessageSquare} text="No messages or notes yet." />
            ) : (
              <ol className="space-y-3">
                {conversations!.map((c) => (
                  <li key={c.id} className="flex gap-3">
                    <div className={cn(
                      "mt-1 flex size-7 shrink-0 items-center justify-center rounded-full",
                      c.direction === "inbound" ? "bg-info/15 text-info" :
                      c.channel === "note" ? "bg-muted text-muted-foreground" : "bg-primary/15 text-primary",
                    )}>
                      {c.channel === "note" ? <StickyNote className="size-3.5" /> : <MessageSquare className="size-3.5" />}
                    </div>
                    <div className="min-w-0 flex-1 rounded-lg border bg-card px-3 py-2">
                      <div className="mb-0.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium capitalize">
                          {c.channel}{c.agent?.name ? ` · ${c.agent.name}` : ""}
                        </span>
                        <span className="text-[11px] text-muted-foreground">{timeAgo(c.created_at)}</span>
                      </div>
                      <p className="whitespace-pre-wrap text-sm text-foreground/90">{c.content}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </TabsContent>

          <TabsContent value="activity" className="pt-3">
            {(events?.length ?? 0) === 0 ? (
              <EmptyMini icon={Activity} text="No activity logged yet." />
            ) : (
              <ol className="relative space-y-4 border-l pl-4">
                {events!.map((e) => (
                  <li key={e.id} className="relative">
                    <span className="absolute -left-[22px] top-1 size-2.5 rounded-full border-2 border-background bg-primary" />
                    <div className="text-sm font-medium">{EVENT_LABELS[e.event_type] ?? e.event_type}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatDateTime(e.created_at)}{e.agent?.name ? ` · ${e.agent.name}` : ""}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function Fact({
  icon: Icon, label, value, href,
}: { icon: any; label: string; value?: string | null; href?: string }) {
  const content = value || "—";
  return (
    <div className="flex items-center gap-2">
      <Icon className="size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
        {href && value ? (
          <a href={href} className="truncate text-sm font-medium text-primary hover:underline">{content}</a>
        ) : (
          <div className="truncate text-sm font-medium">{content}</div>
        )}
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, active }: { icon: any; label: string; value: string; active: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <Icon className={cn("size-4", active ? "text-success" : "text-muted-foreground")} />
      <div>
        <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
        <div className="text-sm font-medium">{value}</div>
      </div>
    </div>
  );
}

function EmptyMini({ icon: Icon, text }: { icon: any; text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center text-muted-foreground">
      <Icon className="size-7 opacity-40" />
      <p className="text-sm">{text}</p>
    </div>
  );
}

function FollowupButton({
  onSchedule, disabled, current,
}: { onSchedule: (iso: string) => void; disabled: boolean; current?: string | null }) {
  const ref = React.useRef<HTMLInputElement>(null);
  return (
    <div className="flex items-center gap-2">
      <Button
        type="button" size="sm" variant="outline"
        onClick={() => ref.current?.showPicker?.()}
        disabled={disabled}
      >
        <CalendarPlus className="size-4" />
        {current ? "Reschedule" : "Follow-up"}
      </Button>
      <input
        ref={ref}
        type="datetime-local"
        className="sr-only"
        onChange={(e) => e.target.value && onSchedule(new Date(e.target.value).toISOString())}
      />
      {current && <span className="text-[11px] text-muted-foreground">{formatDateTime(current)}</span>}
    </div>
  );
}
