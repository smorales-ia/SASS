import type { JobStatus } from "@capabase/core/client";
import { CircleAlertIcon, CircleCheckIcon, LoaderIcon, PencilLineIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { STATUS_GROUPS, statusGroup } from "@/lib/jobs";
import { cn } from "@/lib/utils";

const STYLES = {
  listo: "border-success/25 bg-success-surface text-success-foreground",
  procesando: "border-primary/25 bg-accent text-accent-foreground",
  error: "border-destructive/30 bg-destructive/10 text-destructive",
  borrador: "border-border bg-transparent text-muted-foreground",
} as const;

const ICONS = { listo: CircleCheckIcon, procesando: LoaderIcon, error: CircleAlertIcon, borrador: PencilLineIcon } as const;

export function StatusBadge({ status, className }: { status: JobStatus; className?: string }) {
  const group = statusGroup(status);
  const Icon = ICONS[group];
  return (
    <Badge variant="outline" className={cn(STYLES[group], className)}>
      <Icon className={cn(group === "procesando" && "animate-spin [animation-duration:2s]")} aria-hidden />
      {STATUS_GROUPS[group].label}
    </Badge>
  );
}
