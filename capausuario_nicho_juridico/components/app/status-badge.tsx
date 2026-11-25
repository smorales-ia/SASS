import type { JobStatus } from "@capabase/core/client";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { JOB_STATUS_LABELS, JOB_STATUS_TONE, type StatusTone } from "@/lib/status";

const TONE_CLASS: Record<StatusTone, string> = {
  neutral: "bg-muted text-muted-foreground border-border",
  info: "bg-secondary text-secondary-foreground border-border",
  warning: "bg-warning-soft text-warning border-warning/30",
  success: "bg-success-soft text-success border-success/30",
  danger: "bg-danger-soft text-danger border-danger/30",
  progress: "bg-secondary text-foreground border-border",
};

export function StatusBadge({ status, className }: { status: JobStatus; className?: string }) {
  const tone = JOB_STATUS_TONE[status] ?? "neutral";
  return (
    <Badge variant="outline" className={cn(TONE_CLASS[tone], className)}>
      {tone === "progress" ? <span className="size-1.5 animate-pulse rounded-full bg-current" aria-hidden /> : null}
      {JOB_STATUS_LABELS[status] ?? status}
    </Badge>
  );
}

export function ToneBadge({ tone, children, className }: { tone: StatusTone; children: React.ReactNode; className?: string }) {
  return (
    <Badge variant="outline" className={cn(TONE_CLASS[tone], className)}>
      {children}
    </Badge>
  );
}
