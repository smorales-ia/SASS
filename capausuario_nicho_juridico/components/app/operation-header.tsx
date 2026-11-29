"use client";

import { api, type Job } from "@capabase/core/client";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { Stepper, type StepperStep } from "@/components/app/stepper";
import { useSession } from "@/components/session-provider";
import { useResource } from "@/lib/use-resource";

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

/** Nombre del documento que produce la plantilla, para los rótulos de la interfaz */
export function outputNoun(job: Pick<Job, "templateId">): { singular: string; article: string } {
  return job.templateId === "informe-final-cierre" ? { singular: "informe final", article: "el" } : { singular: "escritura", article: "la" };
}

export function OperationHeader({ job, current, actions, eyebrow }: { job: Job; current: StepId; actions?: React.ReactNode; eyebrow?: string }) {
  const { pack } = useSession();
  const titles = useSelectionTitles(job);
  const template = pack.templates.find((t) => t.id === job.templateId);
  const hasFields = Object.keys(job.fields).length > 0;
  const hasOutputs = job.outputs.length > 0;
  const noun = outputNoun(job);
  const steps: StepperStep[] = [
    { id: "insumos", label: "Insumos", href: `/operaciones/${job.id}/insumos`, enabled: true, done: hasFields },
    { id: "revision", label: "Revisión", href: `/operaciones/${job.id}/revision`, enabled: hasFields, done: hasOutputs && job.status === "generada" },
    { id: "escritura", label: noun.singular === "escritura" ? "Escritura" : "Informe", href: `/operaciones/${job.id}`, enabled: hasOutputs || job.status === "generando", done: hasOutputs },
    { id: "visto-bueno", label: "Cotejo", href: `/operaciones/${job.id}/visto-bueno`, enabled: hasOutputs, done: job.comparisons.some((c) => c.allMatch) },
  ];
  const sub = [template?.name, titles.mutuarias, titles.proyectos].filter(Boolean).join(" · ");

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow ?? "Operación"}
        title={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="min-w-0 break-words">{job.name}</span>
            <StatusBadge status={job.status} className="font-sans text-xs tracking-normal" />
          </span>
        }
        description={sub || undefined}
        actions={actions}
      />
      <Stepper steps={steps} current={current} />
    </div>
  );
}
