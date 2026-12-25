/**
 * Reportes del nicho (#66 RF-74): funciones puras de la exportación a Excel de Operaciones y de la vista mensual
 * (`/reportes`). Las pantallas no importan `lib/pack.ts` (usa `node:path`): las etapas llegan por `api.pack()`.
 */
import type { JobListQuery, MonthlyReport } from "@capabase/core/client";
import { consultaOperaciones, type FiltrosOperaciones } from "./lista-operaciones";

/** Lo que falta se muestra igual que en la lista */
const SIN_DATO = "Sin dato";

/** Textos del botón de exportar (Regla D: el texto en curso termina en «…») */
export const textoExportar = "Exportar a Excel";
export const enCursoExportar = "Exportando\u2026";

/** La consulta de `api.exportJobs`: la misma de la lista con esos filtros, sin página ni tamaño de página */
export function consultaExportacion(f: FiltrosOperaciones): Omit<JobListQuery, "page" | "pageSize"> {
  const filtros: JobListQuery = { ...consultaOperaciones(f) };
  delete filtros.page;
  delete filtros.pageSize;
  return filtros;
}

const MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const mesSantiago = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit" });

/** El mes de la vista: el de `?mes=` si es «AAAA-MM» válido; si no, el mes de America/Santiago de `ahora` */
export function mesInicial(mes: string | null | undefined, ahora: Date): string {
  if (mes && MES.test(mes)) return mes;
  const p = Object.fromEntries(mesSantiago.formatToParts(ahora).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}`;
}

/** Nombre del archivo descargado: «operaciones-AAAA-MM-DD.xlsx» con el día de America/Santiago de `ahora` */
export function nombreExportacion(ahora: Date): string {
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit" }).format(ahora);
  return `operaciones-${dia}.xlsx`;
}

const unDecimal = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 });

/** «1 día», «{n} días» con coma decimal, o «Sin dato» sin promedio */
function dias(promedio: number | null): string {
  if (promedio === null) return SIN_DATO;
  return `${unDecimal.format(promedio)} ${promedio === 1 ? "día" : "días"}`;
}

/** Lo que muestra la vista mensual: los grupos con todas sus etapas, los tiempos por etapa y los datos corregidos */
export function vistaMensual(
  reporte: MonthlyReport,
  etapas: Array<{ id: string; label: string }>,
): {
  vacia: boolean;
  grupos: Array<{ nombre: string; total: number; etapas: Array<{ rotulo: string; total: number }> }>;
  tiempos: string[];
  corregidos: Array<{ rotulo: string; total: number }>;
} {
  const rotulo = (id: string) => etapas.find((e) => e.id === id)?.label ?? id;
  return {
    vacia: reporte.total === 0,
    grupos: reporte.byGroup.map((g) => ({
      nombre: g.group ?? SIN_DATO,
      total: g.total,
      etapas: etapas.map((e) => ({ rotulo: e.label, total: g.counts[e.id] ?? 0 })),
    })),
    tiempos: reporte.stageTimes.map((t) => `${rotulo(t.stage)}: ${dias(t.averageDays)}`),
    corregidos: reporte.corrections.map((c) => ({ rotulo: c.label, total: c.jobs })),
  };
}
