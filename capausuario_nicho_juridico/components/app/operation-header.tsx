"use client";

import Link from "next/link";
import { api, type Job } from "@capabase/core/client";
import { Check } from "lucide-react";
import { StatusBadge } from "@/components/app/status-badge";
import { useSession } from "@/components/session-provider";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";

type StepId = "insumos" | "revision" | "escritura" | "visto-bueno";

/** Nombres de la mutuaria y el proyecto elegidos (de la versión congelada o del mantenedor vigente) */
export function useSelectionTitles(job: Job | undefined) {
  const { pack } = useSession();
  const key = job ? JSON.stringify(job.selections) : "";
  const res = useResource(async () => {
    if (!job) return {} as Record<string, string>;
    const out: Record<string, string> = {};
    for (const [cat, itemId] of Object.entries(job.selections)) {
      const def = pack.catalogs.find((c) => c.id === cat);
      const title = def?.titleField ?? "nombre";
      const snap = job.selectionSnapshots?.[cat];
      if (snap?.[title]) {
        out[cat] = snap[title];
        continue;
      }
      try {
        const items = await api.listCatalog(cat);
        out[cat] = items.find((i) => i.id === itemId)?.data[title] ?? "";
      } catch {
        out[cat] = "";
      }
    }
    return out;
  }, [key]);
  return res.data ?? {};
}

export function OperationHeader({ job, current, actions }: { job: Job; current: StepId; actions?: React.ReactNode }) {
  const titles = useSelectionTitles(job);
  const hasFields = Object.keys(job.fields).length > 0;
  const hasOutputs = job.outputs.length > 0;
  const steps: Array<{ id: StepId; label: string; href: string; enabled: boolean; done: boolean }> = [
    { id: "insumos", label: "Insumos", href: `/operaciones/${job.id}/insumos`, enabled: true, done: hasFields },
    { id: "revision", label: "Revisión", href: `/operaciones/${job.id}/revision`, enabled: hasFields, done: hasOutputs && job.status === "generada" },
    { id: "escritura", label: "Escritura", href: `/operaciones/${job.id}`, enabled: hasOutputs || job.status === "generando", done: hasOutputs },
    { id: "visto-bueno", label: "Visto bueno", href: `/operaciones/${job.id}/visto-bueno`, enabled: hasOutputs, done: job.comparisons.some((c) => c.allMatch) },
  ];
  const sub = [titles.mutuarias, titles.proyectos].filter(Boolean).join(" · ");

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Operación</p>
          <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl font-semibold">
            <span className="min-w-0 break-words">{job.name}</span>
            <StatusBadge status={job.status} className="font-sans" />
          </h1>
          {sub ? <p className="text-sm text-muted-foreground">{sub}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <nav aria-label="Etapas de la operación">
        <ol className="flex flex-wrap items-center gap-1 text-sm">
          {steps.map((s, i) => {
            const isCurrent = s.id === current;
            const inner = (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 transition-colors",
                  isCurrent ? "border-ink bg-ink text-ink-foreground dark:border-primary dark:bg-primary dark:text-primary-foreground" : "bg-card",
                  !s.enabled && !isCurrent && "opacity-50",
                )}
              >
                <span
                  className={cn(
                    "flex size-4 items-center justify-center rounded-full text-[0.65rem] font-semibold",
                    s.done ? "bg-success text-white" : isCurrent ? "bg-white/20" : "bg-muted text-muted-foreground",
                  )}
                  aria-hidden
                >
                  {s.done ? <Check className="size-3" /> : i + 1}
                </span>
                {s.label}
                {s.done ? <span className="sr-only">(completada)</span> : null}
              </span>
            );
            return (
              <li key={s.id} className="flex items-center gap-1">
                {s.enabled && !isCurrent ? (
                  <Link href={s.href} className="rounded-full outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring">
                    {inner}
                  </Link>
                ) : (
                  <span aria-current={isCurrent ? "step" : undefined}>{inner}</span>
                )}
                {i < steps.length - 1 ? <span className="mx-0.5 h-px w-3 bg-border sm:w-6" aria-hidden /> : null}
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}
