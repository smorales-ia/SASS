"use client";

import type { Job } from "@capabase/core/client";
import { Check, Circle, FileText, LoaderCircle, ShieldCheck, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

/**
 * Línea de tiempo del proceso, como la pantalla «proceso» de v0: cabecera con el avance y una lista
 * vertical de hitos. Los hitos salen de `job.steps`; se muestran solo los que correspondan al tramo
 * (leer y analizar en la lectura; redactar y formato en la generación).
 */
export function ProcessTimeline({
  job,
  title,
  lead,
  stepIds,
  labels = {},
  pct,
  hint,
  children,
}: {
  job: Job;
  title: string;
  lead: string;
  stepIds: Job["steps"][number]["id"][];
  labels?: Partial<Record<Job["steps"][number]["id"], string>>;
  /** Avance 0–100 ya ajustado al tramo */
  pct: number;
  hint?: string;
  children?: React.ReactNode;
}) {
  const steps = job.steps.filter((s) => stepIds.includes(s.id));
  return (
    <Card className="mx-auto w-full max-w-3xl overflow-hidden py-0">
      <CardHeader className="border-b border-border bg-muted/60 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-card text-primary">
            <FileText className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <CardTitle className="truncate text-base font-semibold text-primary">{job.name}</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {job.files.length} {job.files.length === 1 ? "insumo" : "insumos"} · {lead}
            </p>
          </div>
        </div>
        <div className="mt-5 flex items-center justify-between text-sm">
          <span className="font-semibold text-primary">{title}</span>
          <span className="font-bold text-primary tabular-nums">{pct}%</span>
        </div>
        <Progress value={pct} className="mt-2 h-2" aria-label={title} />
      </CardHeader>
      <CardContent className="p-5 sm:p-7">
        <ol className="relative ml-3 flex flex-col border-l border-border pl-7" aria-live="polite">
          {steps.map((s) => {
            const complete = s.status === "hecho";
            const active = s.status === "en_curso";
            const failed = s.status === "error";
            return (
              <li key={s.id} className="relative pb-7 last:pb-0">
                <span
                  className={cn(
                    "absolute top-0.5 -left-[2.1rem] grid size-6 place-items-center rounded-full",
                    complete ? "bg-primary text-primary-foreground" : active ? "bg-brand text-brand-foreground" : failed ? "bg-danger text-white" : "bg-muted text-muted-foreground",
                  )}
                  aria-hidden
                >
                  {complete ? <Check className="size-3.5" /> : active ? <LoaderCircle className="size-3.5 animate-spin" /> : failed ? <X className="size-3.5" /> : <Circle className="size-3" />}
                </span>
                <span className={cn("text-sm", active || complete ? "font-semibold text-primary" : failed ? "font-semibold text-danger" : "text-muted-foreground")}>{labels[s.id] ?? s.label}</span>
                <span className="sr-only">{complete ? " (listo)" : active ? " (en curso)" : failed ? " (con error)" : " (pendiente)"}</span>
              </li>
            );
          })}
        </ol>
        {hint ? <p className="mt-7 rounded-md bg-muted px-4 py-3 text-sm text-primary">{hint}</p> : null}
        <div className="mt-6 flex flex-col gap-4 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-link" aria-hidden />
            <p className="text-sm leading-5 text-muted-foreground">Puedes volver al inicio mientras trabajamos. Nada se genera ni se envía sin tu aprobación.</p>
          </div>
          {children}
        </div>
      </CardContent>
    </Card>
  );
}
