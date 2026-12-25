"use client";

import { useEffect, useState } from "react";
import { currentStage } from "@capabase/core";
import { api, type Job } from "@capabase/core/client";
import { Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { Stepper, type StepperStep } from "@/components/app/stepper";
import { useSession } from "@/components/session-provider";
import { enCurso, proximoPaso, responsableMostrado, rotuloEtapa } from "@/lib/etapas";
import { errorMessage } from "@/lib/format";
import { camposDelCierre } from "@/lib/informe-final";
import { useResource } from "@/lib/use-resource";

type StepId = "insumos" | "revision" | "escritura" | "visto-bueno" | "informe-final";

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

export function OperationHeader({
  job: jobProp,
  current,
  actions,
  eyebrow,
  onJobChange,
}: {
  job: Job;
  current: StepId;
  actions?: React.ReactNode;
  eyebrow?: string;
  /** Recibe la operación tras cambiar su etapa o su responsable */
  onJobChange?: (j: Job) => void;
}) {
  const { pack } = useSession();
  // el cambio de etapa o de responsable se ve al tiro, aunque la pantalla no vuelva a pedir la operación
  const [updated, setUpdated] = useState<Job | null>(null);
  useEffect(() => setUpdated(null), [jobProp.id, jobProp.updatedAt]);
  const job = updated && updated.id === jobProp.id ? updated : jobProp;
  const titles = useSelectionTitles(job);
  const template = pack.templates.find((t) => t.id === job.templateId);
  const hasFields = Object.keys(job.fields).length > 0;
  const hasOutputs = job.outputs.length > 0;
  const noun = outputNoun(job);
  const mainOutput = job.outputs.some((o) => o.templateId === job.templateId);
  const steps: StepperStep[] = [
    { id: "insumos", label: "Insumos", href: `/operaciones/${job.id}/insumos`, enabled: true, done: hasFields },
    { id: "revision", label: "Revisión", href: `/operaciones/${job.id}/revision`, enabled: hasFields, done: hasOutputs && job.status === "generada" },
    { id: "escritura", label: noun.singular === "escritura" ? "Escritura" : "Informe", href: `/operaciones/${job.id}`, enabled: hasOutputs || job.status === "generando", done: hasOutputs },
    { id: "visto-bueno", label: "Cotejo", href: `/operaciones/${job.id}/visto-bueno`, enabled: hasOutputs, done: job.comparisons.some((c) => c.allMatch) },
    // #66 RF-71: el informe final se cierra en la misma operación; una operación aparte de informe final no tiene este paso
    ...(camposDelCierre(pack, job.templateId).length
      ? [
          {
            id: "informe-final",
            label: "Informe final",
            href: `/operaciones/${job.id}/informe-final`,
            enabled: (mainOutput && job.status === "generada") || !!job.closing,
            done: job.closing?.status === "generada",
          },
        ]
      : []),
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
      <EtapaYResponsable
        job={job}
        onJob={(j) => {
          setUpdated(j);
          onJobChange?.(j);
        }}
      />
      <Stepper steps={steps} current={current} />
    </div>
  );
}

/**
 * #66 RF-67: etapa, responsable y próximo paso de la operación. Un editor o admin los cambia con su selector (Regla D:
 * deshabilitado con «Guardando…» mientras guarda; con error vuelve a habilitarse con el valor anterior y el mensaje junto
 * a él); un lector los ve como texto
 */
function EtapaYResponsable({ job, onJob }: { job: Job; onJob: (j: Job) => void }) {
  const { pack, canEdit } = useSession();
  const etapas = pack.stages ?? [];
  const equipo = useResource(() => api.team(), []);
  const miembros = (equipo.data?.miembros ?? []).map((m) => ({ id: m.id, name: m.name }));
  const [saving, setSaving] = useState<"etapa" | "responsable" | null>(null);
  const [error, setError] = useState<{ campo: "etapa" | "responsable"; mensaje: string } | null>(null);
  if (!etapas.length) return null;
  const etapa = currentStage(job, etapas);
  const responsableId = job.assignee ?? job.createdBy;
  const responsable = responsableMostrado(job, miembros);
  const siguiente = proximoPaso(etapas, etapa);

  async function guardar(campo: "etapa" | "responsable", patch: { stage?: string; assignee?: string }) {
    setSaving(campo);
    setError(null);
    try {
      onJob(await api.updateJob(job.id, patch));
    } catch (e) {
      setError({ campo, mensaje: errorMessage(e) });
    } finally {
      setSaving(null);
    }
  }

  return (
    <section aria-label="Etapa y responsable" className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-3">
      <div className="flex min-w-0 flex-col gap-1">
        {canEdit ? (
          <>
            <Label htmlFor="op-etapa" className="text-xs">
              Etapa
            </Label>
            <Select value={etapa ?? ""} onValueChange={(v) => void guardar("etapa", { stage: v })} disabled={saving !== null}>
              <SelectTrigger id="op-etapa" className="w-full data-[size=default]:h-11 sm:data-[size=default]:h-8">
                <SelectValue placeholder={rotuloEtapa(etapas, etapa)} />
              </SelectTrigger>
              <SelectContent position="popper">
                {etapas.map((s) => (
                  <SelectItem key={s.id} value={s.id} className="min-h-11 sm:min-h-0">
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <EnVueloOError activo={saving === "etapa"} mensaje={error?.campo === "etapa" ? error.mensaje : null} />
          </>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">Etapa</p>
            <p className="text-sm font-semibold break-words text-primary">{rotuloEtapa(etapas, etapa)}</p>
          </>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        {/* «Sin dato» solo con el equipo cargado: no se deriva de una lista vacía mientras carga o si falló */}
        {equipo.loading && !equipo.data ? (
          <>
            <p className="text-xs text-muted-foreground">Responsable</p>
            <div role="status">
              <Skeleton className="h-11 w-full sm:h-8" aria-hidden />
              <span className="sr-only">Cargando…</span>
            </div>
          </>
        ) : equipo.error && !equipo.data ? (
          <>
            <p className="text-xs text-muted-foreground">Responsable</p>
            <p role="alert" className="text-xs break-words text-danger">
              {errorMessage(equipo.error)}
            </p>
            <Button type="button" size="sm" variant="outline" className="h-11 w-fit sm:h-8" onClick={() => void equipo.reload()}>
              <RotateCcw data-icon="inline-start" aria-hidden /> Reintentar
            </Button>
          </>
        ) : canEdit && miembros.length ? (
          <>
            <Label htmlFor="op-responsable" className="text-xs">
              Responsable
            </Label>
            <Select value={miembros.some((m) => m.id === responsableId) ? responsableId : ""} onValueChange={(v) => void guardar("responsable", { assignee: v })} disabled={saving !== null}>
              <SelectTrigger id="op-responsable" className="w-full data-[size=default]:h-11 sm:data-[size=default]:h-8">
                <SelectValue placeholder={responsable} />
              </SelectTrigger>
              <SelectContent position="popper">
                {miembros.map((m) => (
                  <SelectItem key={m.id} value={m.id} className="min-h-11 sm:min-h-0">
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <EnVueloOError activo={saving === "responsable"} mensaje={error?.campo === "responsable" ? error.mensaje : null} />
          </>
        ) : (
          <>
            <p className="text-xs text-muted-foreground">Responsable</p>
            <p className="text-sm font-semibold break-words text-primary">{responsable}</p>
          </>
        )}
      </div>
      <div className="flex min-w-0 flex-col justify-end gap-1">{siguiente ? <p className="text-sm break-words text-muted-foreground">{siguiente}</p> : null}</div>
    </section>
  );
}

function EnVueloOError({ activo, mensaje }: { activo: boolean; mensaje: string | null }) {
  if (activo)
    return (
      <p role="status" className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" aria-hidden /> {enCurso}
      </p>
    );
  return mensaje ? (
    <p role="alert" className="text-xs text-danger">
      {mensaje}
    </p>
  ) : null;
}
