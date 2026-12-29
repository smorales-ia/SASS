import type { JobListQuery, JobSummary } from "@capabase/core/client";

/** Operaciones por página de la lista */
export const PAGE_SIZE = 15;

/** Lo que falta se muestra igual que en la revisión */
const SIN_DATO = "Sin dato";

/** Los datos de una operación en la lista y en Inicio (RF-62) */
export interface FilaOperacion {
  identificador: string;
  comprador: string;
  mutuaria: string;
  proyecto: string;
  /** Rótulo de la etapa (#66 RF-67) */
  etapa: string;
}

/**
 * La fila de una operación (RF-62 · S1–S3): su identificador corto, el comprador que se escribió al crearla (con el
 * segundo comprador confirmado, «{comprador} y {segundo comprador}»), la mutuaria y el proyecto elegidos y su etapa
 * (#66 RF-67, con las etapas del pack: `pack.stages`).
 */
export function filaOperacion(j: JobSummary, etapas: Array<{ id: string; label: string }> = []): FilaOperacion {
  const segundo = j.listValues?.["comprador2.tiene"] === "true" ? j.listValues?.["comprador2.nombre"]?.trim() : "";
  return {
    identificador: j.code,
    comprador: segundo ? `${j.name} y ${segundo}` : j.name,
    mutuaria: j.selectionTitles?.mutuarias || SIN_DATO,
    proyecto: j.selectionTitles?.proyectos || SIN_DATO,
    etapa: etapas.find((e) => e.id === j.stage)?.label ?? SIN_DATO,
  };
}

/** Los filtros de la pantalla de operaciones */
export interface FiltrosOperaciones {
  q: string;
  status: string;
  template: string;
  mutuaria: string;
  proyecto: string;
  from: string;
  to: string;
  page: number;
  ver: "activas" | "archivadas";
  /** Etapa (#66 RF-67); «todas» o sin el campo no filtra */
  etapa?: string;
}

/** La consulta de `api.listJobs` que arman los filtros: «todos» y «todas» no filtran */
export function consultaOperaciones(f: FiltrosOperaciones): JobListQuery {
  const selections: Record<string, string> = {};
  if (f.mutuaria && f.mutuaria !== "todas") selections.mutuarias = f.mutuaria;
  if (f.proyecto && f.proyecto !== "todos") selections.proyectos = f.proyecto;
  return {
    ...(f.q ? { q: f.q } : {}),
    ...(f.status && f.status !== "todos" ? { status: f.status } : {}),
    ...(f.template && f.template !== "todas" ? { template: f.template } : {}),
    ...(f.from ? { from: f.from } : {}),
    ...(f.to ? { to: f.to } : {}),
    page: f.page,
    pageSize: PAGE_SIZE,
    ...(Object.keys(selections).length ? { selections } : {}),
    ...(f.ver === "archivadas" ? { archived: true } : {}),
    ...(f.etapa && f.etapa !== "todas" ? { stage: f.etapa } : {}),
  };
}

/** Lo que hace el botón de archivo de una operación y sus textos (Regla D: el texto en curso termina en «…») */
export interface AccionArchivo {
  archived: boolean;
  etiqueta: string;
  enCurso: string;
  aria: string;
  aviso: string;
}

/** Archivar una activa o recuperar una archivada (RF-62 · S7) */
export function accionArchivo(j: Pick<JobSummary, "name" | "archivedAt">): AccionArchivo {
  return j.archivedAt
    ? {
        archived: false,
        etiqueta: "Recuperar",
        enCurso: "Recuperando\u2026",
        aria: `Recuperar la operación de ${j.name}`,
        aviso: `Recuperaste la operación de ${j.name}.`,
      }
    : {
        archived: true,
        etiqueta: "Archivar",
        enCurso: "Archivando\u2026",
        aria: `Archivar la operación de ${j.name}`,
        aviso: `Archivaste la operación de ${j.name}.`,
      };
}
