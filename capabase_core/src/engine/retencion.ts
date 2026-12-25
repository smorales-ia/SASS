/**
 * Registro y eliminación (#66 RF-75): lo que la baja de un trabajo, la purga por retención y la anonimización tienen en
 * común, sin términos de un rubro. El motor (`engine/capabase.ts`) guarda y borra; aquí viven las listas y las funciones
 * puras.
 */
import type { Job, StoredFile } from "../types";
import { jobCode } from "../util/misc";

/**
 * Colecciones por empresa (abiertas con `paraEmpresa`) cuyos registros llevan `jobId`: la limpieza de un trabajo borra
 * sus registros y, de cada uno, los archivos internos cuyas rutas guardan los campos de `rutas`. Los registros sin
 * `jobId` no se tocan
 */
export const COLECCIONES_DE_TRABAJO: readonly { coleccion: string; rutas: readonly string[] }[] = [
  { coleccion: "correos_entrada", rutas: ["attachmentPath"] },
  { coleccion: "enlaces_seguimiento", rutas: [] },
];

/** Una vista del mismo documento por la misma persona dentro de esta ventana no deja otra línea (10 minutos) */
export const VENTANA_VISTA_MS = 600_000;

/** Acciones de las líneas de acceso de la bitácora de la empresa */
export const ACCION_DOCUMENTO_VISTO = "documento visto";
export const ACCION_DOCUMENTO_DESCARGADO = "documento descargado";

/** Plazo de retención válido: un entero de 0 (indefinida) a 3650 días */
export function plazoRetencionValido(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 3650;
}

/** Modo de retención válido */
export function modoRetencionValido(v: unknown): v is "borrar" | "anonimizar" {
  return v === "borrar" || v === "anonimizar";
}

/**
 * Las rutas (relativas a la raíz de la carpeta de entrega) que la app escribió para un trabajo: las salidas entregadas y
 * las copias de los insumos subidos que guardan `folderCopy`, también las de insumos ya quitados (`copiasSueltas`)
 */
export function copiasRegistradas(job: Pick<Job, "files" | "outputs" | "copiasSueltas">): string[] {
  const rutas = [...(job.outputs ?? []).map((o) => o.deliveredTo), ...(job.files ?? []).map((f) => f.folderCopy), ...(job.copiasSueltas ?? [])];
  return [...new Set(rutas.filter((r): r is string => !!r))];
}

/** Insumos subidos antes de `folderCopy`: solo se borra en la carpeta un archivo con su nombre y los mismos bytes */
export function insumosSinCopiaRegistrada(job: Pick<Job, "files">): StoredFile[] {
  return (job.files ?? []).filter((f) => f.via === "upload" && !f.folderCopy);
}

/**
 * El trabajo anonimizado: conserva su id, su empresa, la plantilla, el estado, el avance, las cuatro fechas, la etapa y
 * su historia sin personas, y de los mantenedores solo los de `conserva` (con el título de su versión). Su nombre pasa a
 * su identificador corto y todo lo demás queda vacío; queda archivado. No cambia `updatedAt`
 */
export function anonimizarTrabajo(job: Job, conserva: ReadonlyArray<{ id: string; titleField: string }>, ahora: string): Job {
  const selections: Record<string, string> = {};
  const selectionSnapshots: Record<string, Record<string, string>> = {};
  for (const { id, titleField } of conserva) {
    const item = job.selections?.[id];
    if (!item) continue;
    selections[id] = item;
    const titulo = job.selectionSnapshots?.[id]?.[titleField];
    if (titulo !== undefined) selectionSnapshots[id] = { [titleField]: titulo };
  }
  return {
    id: job.id,
    orgId: job.orgId,
    createdBy: "",
    name: jobCode(job.id),
    templateId: job.templateId,
    status: job.status,
    params: {},
    selections,
    selectionSnapshots,
    files: [],
    fields: {},
    issues: [],
    outputs: [],
    comparisons: [],
    steps: [],
    progress: job.progress,
    audit: [],
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    archivedAt: job.archivedAt ?? ahora,
    anonymizedAt: ahora,
    ...(job.startedAt !== undefined ? { startedAt: job.startedAt } : {}),
    ...(job.finishedAt !== undefined ? { finishedAt: job.finishedAt } : {}),
    ...(job.stage !== undefined ? { stage: job.stage } : {}),
    ...(job.stageHistory !== undefined ? { stageHistory: job.stageHistory.map((h) => ({ stage: h.stage, at: h.at, by: "" })) } : {}),
  };
}
