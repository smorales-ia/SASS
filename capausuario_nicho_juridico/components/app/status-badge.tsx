import type { JobStatus } from "@capabase/core/client";
import { cn } from "@/lib/utils";
import { JOB_STATUS_LABELS, JOB_STATUS_TONE, type StatusTone } from "@/lib/status";

/** Píldoras de estado: rectángulo suave con texto en negrita, como en el diseño de v0 */
const TONE_CLASS: Record<StatusTone, string> = {
  neutral: "border border-border bg-card text-muted-foreground",
  info: "bg-muted text-primary",
  warning: "bg-warning-soft text-warning",
  success: "bg-success-soft text-success",
  danger: "bg-danger-soft text-danger",
  progress: "bg-brand/15 text-primary",
};

export function StatusBadge({ status, className }: { status: JobStatus; className?: string }) {
  const tone = JOB_STATUS_TONE[status] ?? "neutral";
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold whitespace-nowrap", TONE_CLASS[tone], className)}>
      {tone === "progress" ? <span className="size-1.5 animate-pulse rounded-full bg-brand" aria-hidden /> : null}
      {JOB_STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function ToneBadge({ tone, children, className }: { tone: StatusTone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap [&>svg]:size-3", TONE_CLASS[tone], className)}>
      {children}
    </span>
  );
}
