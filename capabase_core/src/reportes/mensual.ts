/**
 * Vista mensual (#66 RF-74): funciones puras sobre los trabajos de una empresa. Toma los trabajos creados en un mes de
 * America/Santiago (archivados incluidos: siguen contando en el cupo), los cuenta por ítem del mantenedor que agrupa y por
 * etapa, promedia el tiempo en cada etapa y cuenta los datos corregidos por campo. Sin términos de un rubro: el
 * mantenedor, las etapas y los rótulos de los campos vienen del pack.
 */
import { currentStage } from "../engine/stages";
import type { FieldDef, Job, MonthlyReport, StageDef } from "../types";
import { santiagoMonth } from "../util/chile";

const DIA_MS = 86_400_000;

/** Un mes «AAAA-MM» válido (mes de 01 a 12) */
export function mesValido(mes: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(mes);
}

/** El mes anterior a uno «AAAA-MM» */
export function mesAnterior(mes: string): string {
  const [y, m] = mes.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

/** Los trabajos creados en ese mes de America/Santiago */
export function trabajosDelMes<T extends Pick<Job, "createdAt">>(jobs: T[], mes: string): T[] {
  return jobs.filter((j) => santiagoMonth(j.createdAt) === mes);
}

/**
 * Conteo por grupo y etapa: `grupoDe` da el título del ítem del mantenedor que agrupa (o `null`). De mayor a menor
 * total, luego por nombre, y el grupo `null` al final; cada grupo trae todas las etapas del pack, también en 0
 */
export function conteoPorGrupo(jobs: Job[], stages: StageDef[], grupoDe: (j: Job) => string | null): MonthlyReport["byGroup"] {
  const grupos = new Map<string | null, { group: string | null; total: number; counts: Record<string, number> }>();
  for (const j of jobs) {
    const group = grupoDe(j);
    let g = grupos.get(group);
    if (!g) {
      g = { group, total: 0, counts: Object.fromEntries(stages.map((s) => [s.id, 0])) };
      grupos.set(group, g);
    }
    g.total += 1;
    const st = currentStage(j, stages);
    if (st && st in g.counts) g.counts[st] += 1;
  }
  return [...grupos.values()].sort((a, b) => {
    if (a.group === null || b.group === null) return a.group === null ? (b.group === null ? 0 : 1) : -1;
    return b.total - a.total || a.group.localeCompare(b.group, "es");
  });
}

/** Un promedio en días con un decimal, la mitad hacia arriba */
function diasConUnDecimal(ms: number): number {
  return Math.round((ms / DIA_MS) * 10) / 10;
}

/**
 * Tiempo promedio en cada etapa, en el orden del pack: en cada trabajo, la suma de las veces que estuvo en ella (la etapa
 * actual cuenta hasta `ahora`), promediada entre los trabajos que estuvieron en ella. Sin ninguno, `averageDays: null`
 */
export function tiempoPorEtapa(jobs: Job[], stages: StageDef[], ahora: Date): MonthlyReport["stageTimes"] {
  const suma = new Map<string, { ms: number; jobs: number }>();
  for (const j of jobs) {
    const historia = j.stageHistory ?? [];
    const enEste = new Map<string, number>();
    historia.forEach((h, i) => {
      const desde = Date.parse(h.at);
      const hasta = i + 1 < historia.length ? Date.parse(historia[i + 1].at) : ahora.getTime();
      if (Number.isNaN(desde) || Number.isNaN(hasta)) return;
      enEste.set(h.stage, (enEste.get(h.stage) ?? 0) + Math.max(0, hasta - desde));
    });
    for (const [stage, ms] of enEste) {
      const s = suma.get(stage) ?? { ms: 0, jobs: 0 };
      s.ms += ms;
      s.jobs += 1;
      suma.set(stage, s);
    }
  }
  return stages.map((st) => {
    const s = suma.get(st.id);
    return s && s.jobs ? { stage: st.id, averageDays: diasConUnDecimal(s.ms / s.jobs), jobs: s.jobs } : { stage: st.id, averageDays: null, jobs: 0 };
  });
}

/**
 * Datos corregidos por campo: un trabajo cuenta una vez por campo si su historia tiene un cambio con `from` distinto de
 * `null` (una persona cambió un valor que ya había; completar un dato vacío no es corregirlo). Rótulo: el `label` del
 * campo en el pack, o su clave. De más a menos trabajos y luego por rótulo
 */
export function datosCorregidos(jobs: Job[], fields: Pick<FieldDef, "key" | "label">[]): MonthlyReport["corrections"] {
  const cuenta = new Map<string, number>();
  for (const j of jobs) {
    for (const [key, st] of Object.entries(j.fields ?? {})) {
      if ((st?.history ?? []).some((h) => h.from !== null && h.from !== undefined)) cuenta.set(key, (cuenta.get(key) ?? 0) + 1);
    }
  }
  return [...cuenta]
    .map(([field, n]) => ({ field, label: fields.find((f) => f.key === field)?.label ?? field, jobs: n }))
    .sort((a, b) => b.jobs - a.jobs || a.label.localeCompare(b.label, "es"));
}

/** La vista mensual completa de los trabajos de una empresa */
export function reporteMensual(o: { jobs: Job[]; month: string; stages: StageDef[]; fields: Pick<FieldDef, "key" | "label">[]; grupoDe: (j: Job) => string | null; ahora: Date }): MonthlyReport {
  const delMes = trabajosDelMes(o.jobs, o.month);
  return {
    month: o.month,
    total: delMes.length,
    byGroup: conteoPorGrupo(delMes, o.stages, o.grupoDe),
    stageTimes: tiempoPorEtapa(delMes, o.stages, o.ahora),
    corrections: datosCorregidos(delMes, o.fields),
  };
}
