import type { JobStatus } from "@capabase/core/client";
import { CircleAlertIcon, CircleCheckIcon, LoaderIcon, PencilLineIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { STATUS_GROUPS, statusGroup } from "@/lib/jobs";
import { cn } from "@/lib/utils";

const STYLES = {
  listo: "bg-primary text-primary-foreground",
  procesando: "bg-link/12 text-link border-link/30",
  error: "bg-destructive/10 text-destructive border-destructive/30",
  borrador: "bg-transparent text-muted-foreground border-border",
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
