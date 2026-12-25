/**
 * Etapas de la operación en las pantallas (#66 RF-67): funciones puras sobre las etapas del pack (`pack.stages`, que llegan
 * por `api.pack()`). Las pantallas no importan `lib/pack.ts` (usa `node:path`).
 */
import type { StageDef, StageHistoryEntry } from "@capabase/core";

/** Lo que falta se muestra igual que en la revisión y en la lista */
export const SIN_DATO = "Sin dato";

/** Texto en vuelo de los selectores de etapa y responsable (Regla D) */
export const enCurso = "Guardando\u2026";

const DIA_MS = 86_400_000;

/** El rótulo de una etapa, o «Sin dato» si no hay o el pack ya no la tiene */
export function rotuloEtapa(stages: StageDef[], stageId: string | undefined | null): string {
  return stages.find((s) => s.id === stageId)?.label ?? SIN_DATO;
}

/** «Próximo paso: {etapa siguiente}» según el `next` del pack; `null` si la etapa no tiene siguiente */
export function proximoPaso(stages: StageDef[], stageId: string | undefined | null): string | null {
  const next = stages.find((s) => s.id === stageId)?.next;
  const label = stages.find((s) => s.id === next)?.label;
  return label ? `Próximo paso: ${label}` : null;
}

/**
 * Tiempo en cada etapa, en el orden en que la operación entró a cada una por primera vez: la suma de las veces que estuvo
 * en ella, en días enteros hacia abajo («1 día», «{n} días»). La etapa actual cuenta hasta `ahora`. Sin historia, `[]`
 */
export function tiempoPorEtapa(stages: StageDef[], history: StageHistoryEntry[] | undefined, ahora: Date): string[] {
  if (!history?.length) return [];
  const total = new Map<string, number>();
  history.forEach((h, i) => {
    const desde = new Date(h.at).getTime();
    const hasta = i + 1 < history.length ? new Date(history[i + 1].at).getTime() : ahora.getTime();
    total.set(h.stage, (total.get(h.stage) ?? 0) + Math.max(0, hasta - desde));
  });
  return [...total].map(([stage, ms]) => {
    const dias = Math.floor(ms / DIA_MS);
    return `${stages.find((s) => s.id === stage)?.label ?? stage}: ${dias} ${dias === 1 ? "día" : "días"}`;
  });
}

/** Los dos grupos de Inicio con su conteo y el enlace a la lista filtrada por su etapa */
export function gruposInicio(byStage: Record<string, number> | undefined): Array<{ rotulo: string; total: number; href: string }> {
  return [
    { rotulo: "Vistos buenos pendientes", total: byStage?.en_visto_bueno ?? 0, href: "/operaciones?etapa=en_visto_bueno" },
    { rotulo: "Informes por cerrar", total: byStage?.en_conservador ?? 0, href: "/operaciones?etapa=en_conservador" },
  ];
}

/** El nombre del responsable (el asignado o, si no hay, quien creó la operación); «Sin dato» si ya no está en el equipo */
export function responsableMostrado(job: { assignee?: string; createdBy?: string }, miembros: Array<{ id: string; name: string }>): string {
  const id = job.assignee ?? job.createdBy;
  return miembros.find((m) => m.id === id)?.name ?? SIN_DATO;
}

/** Opciones del filtro de etapa: «Todas las etapas» y las del pack, en orden */
export function opcionesEtapa(stages: StageDef[]): Array<{ value: string; label: string }> {
  return [{ value: "todas", label: "Todas las etapas" }, ...stages.map((s) => ({ value: s.id, label: s.label }))];
}
