import { cn } from "@/lib/utils";
import { STAGE_MAP, SOURCE_MAP, scoreTone, scoreBg } from "@/lib/constants";

export function StageBadge({ stage, className }: { stage: string; className?: string }) {
  const s = STAGE_MAP[stage] ?? {
    label: stage,
    className: "bg-muted text-muted-foreground border-border",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        s.className,
        className,
      )}
    >
      {s.label}
    </span>
  );
}

export function SourceBadge({ source }: { source: string }) {
  const s = SOURCE_MAP[source];
  return (
    <span className="inline-flex items-center rounded-md border bg-muted/50 px-2 py-0.5 text-xs font-medium text-muted-foreground">
      {s?.label ?? source}
    </span>
  );
}

export function ScoreBadge({ score }: { score: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-12 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full transition-all", scoreBg(score))}
          style={{ width: `${Math.max(4, Math.min(100, score))}%` }}
        />
      </div>
      <span className={cn("font-mono text-xs font-semibold tabular-nums", scoreTone(score))}>
        {score}
      </span>
    </div>
  );
}
