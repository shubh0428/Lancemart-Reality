"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  UserPlus,
  Zap,
  CalendarCheck,
  Flame,
  IndianRupee,
  AlarmClock,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { formatINR, timeAgo, fullName, formatDuration } from "@/lib/format";
import { SOURCE_MAP, scoreTone } from "@/lib/constants";
import { StageBadge } from "@/components/leads/badges";
import { Skeleton } from "@/components/ui/skeleton";

type Metrics = {
  new_leads_24h: number;
  speed_to_lead_seconds: number | null;
  viewings_week: number;
  active_deals: number;
  revenue_mtd: number;
  overdue_followups: number;
  total_leads: number;
  by_day: { day: string; count: number }[];
  by_source: { source: string; count: number }[];
  pipeline: { stage: string; count: number }[];
  recent: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    source: string;
    stage: string;
    score: number;
    created_at: string;
    agent_name: string | null;
  }[];
};

const PIPELINE_ORDER = [
  "new",
  "contacted",
  "qualified",
  "viewing_booked",
  "viewing_done",
  "booking",
  "closed_won",
];

export function DashboardView() {
  const supabase = React.useMemo(() => createClient(), []);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["dashboard_metrics"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("dashboard_metrics");
      if (error) throw error;
      return data as unknown as Metrics;
    },
  });

  // realtime: refetch when leads/events change
  React.useEffect(() => {
    const channel = supabase
      .channel("dashboard-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "leads" }, () => refetch())
      .on("postgres_changes", { event: "*", schema: "public", table: "events" }, () => refetch())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, refetch]);

  const cards: {
    label: string;
    value: string;
    icon: LucideIcon;
    tone: string;
    sub?: string;
  }[] = [
    {
      label: "New leads (24h)",
      value: data ? String(data.new_leads_24h) : "—",
      icon: UserPlus,
      tone: "text-info bg-info/12",
    },
    {
      label: "Speed to lead",
      value:
        data?.speed_to_lead_seconds != null
          ? formatDuration(Math.round(data.speed_to_lead_seconds))
          : "—",
      icon: Zap,
      tone: "text-primary bg-primary/12",
      sub: "avg first response",
    },
    {
      label: "Viewings booked",
      value: data ? String(data.viewings_week) : "—",
      icon: CalendarCheck,
      tone: "text-warning bg-warning/12",
      sub: "this week",
    },
    {
      label: "Active deals",
      value: data ? String(data.active_deals) : "—",
      icon: Flame,
      tone: "text-success bg-success/12",
    },
    {
      label: "Revenue MTD",
      value: data ? formatINR(data.revenue_mtd) : "—",
      icon: IndianRupee,
      tone: "text-success bg-success/12",
      sub: "closed won",
    },
    {
      label: "Overdue follow-ups",
      value: data ? String(data.overdue_followups) : "—",
      icon: AlarmClock,
      tone: "text-destructive bg-destructive/10",
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => (
          <div
            key={c.label}
            className="rounded-2xl border bg-card p-4 shadow-xs transition-shadow hover:shadow-sm"
          >
            <div className={cn("mb-3 flex size-9 items-center justify-center rounded-lg", c.tone)}>
              <c.icon className="size-[18px]" />
            </div>
            {isLoading ? (
              <Skeleton className="h-7 w-16" />
            ) : (
              <div className="font-heading text-2xl font-semibold tracking-tight tabular-nums">
                {c.value}
              </div>
            )}
            <div className="mt-1 text-xs font-medium text-muted-foreground">{c.label}</div>
            {c.sub && <div className="text-[11px] text-muted-foreground/70">{c.sub}</div>}
          </div>
        ))}
      </div>

      {/* charts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border bg-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-heading text-sm font-semibold">Lead flow</h3>
              <p className="text-xs text-muted-foreground">Last 14 days</p>
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              {data?.total_leads ?? 0} total
            </span>
          </div>
          <div className="h-56">
            {isLoading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.by_day ?? []} margin={{ left: -24, right: 8, top: 4 }}>
                  <defs>
                    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                  <XAxis
                    dataKey="day"
                    tickFormatter={(d) => new Date(d).getDate().toString()}
                    tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                    tickLine={false}
                    axisLine={false}
                    width={32}
                  />
                  <RTooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="var(--color-primary)"
                    strokeWidth={2}
                    fill="url(#g)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border bg-card p-5">
          <h3 className="mb-4 font-heading text-sm font-semibold">Leads by source</h3>
          <div className="h-56">
            {isLoading ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={(data?.by_source ?? []).map((s) => ({
                    ...s,
                    label: SOURCE_MAP[s.source]?.label ?? s.source,
                  }))}
                  layout="vertical"
                  margin={{ left: 0, right: 12 }}
                >
                  <XAxis type="number" hide allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                    tickLine={false}
                    axisLine={false}
                    width={78}
                  />
                  <RTooltip content={<ChartTooltip />} cursor={{ fill: "var(--color-muted)" }} />
                  <Bar dataKey="count" fill="var(--color-primary)" radius={[0, 6, 6, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* pipeline + recent */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border bg-card p-5 lg:col-span-2">
          <h3 className="mb-4 font-heading text-sm font-semibold">Pipeline</h3>
          <PipelineFunnel pipeline={data?.pipeline ?? []} loading={isLoading} />
        </div>

        <div className="rounded-2xl border bg-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-heading text-sm font-semibold">Recent leads</h3>
            <Link href="/leads" className="text-xs font-medium text-primary hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-1">
            {isLoading
              ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-11 w-full" />)
              : (data?.recent ?? []).map((l) => (
                  <Link
                    key={l.id}
                    href={`/leads?lead=${l.id}`}
                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 transition-colors hover:bg-accent/60"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">
                        {fullName(l.first_name, l.last_name)}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {SOURCE_MAP[l.source]?.label ?? l.source} · {timeAgo(l.created_at)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn("font-mono text-xs font-semibold", scoreTone(l.score))}>
                        {l.score}
                      </span>
                      <StageBadge stage={l.stage} />
                    </div>
                  </Link>
                ))}
            {!isLoading && (data?.recent?.length ?? 0) === 0 && (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No leads yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs shadow-md">
      {label && typeof label === "string" && label.includes("-") && (
        <div className="mb-0.5 font-medium">
          {new Date(label).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
        </div>
      )}
      <div className="flex items-center gap-1.5">
        <span className="font-semibold text-primary">{payload[0].value}</span>
        <span className="text-muted-foreground">leads</span>
      </div>
    </div>
  );
}

function PipelineFunnel({
  pipeline,
  loading,
}: {
  pipeline: { stage: string; count: number }[];
  loading: boolean;
}) {
  const map = Object.fromEntries(pipeline.map((p) => [p.stage, p.count]));
  const max = Math.max(1, ...PIPELINE_ORDER.map((s) => map[s] ?? 0));
  if (loading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-2.5">
      {PIPELINE_ORDER.map((stage) => {
        const n = map[stage] ?? 0;
        return (
          <div key={stage} className="flex items-center gap-3">
            <div className="w-28 shrink-0">
              <StageBadge stage={stage} />
            </div>
            <div className="h-7 flex-1 overflow-hidden rounded-md bg-muted/50">
              <div
                className="flex h-full items-center justify-end rounded-md bg-primary/80 px-2 transition-all"
                style={{ width: `${Math.max(n ? 8 : 0, (n / max) * 100)}%` }}
              >
                {n > 0 && (
                  <span className="text-xs font-semibold text-primary-foreground">{n}</span>
                )}
              </div>
            </div>
            {n === 0 && <span className="w-6 text-xs text-muted-foreground">0</span>}
          </div>
        );
      })}
    </div>
  );
}
