/**
 * RF-64 · lógica y textos de la sección de cruces de la revisión: diferencias entre documentos sin elegir e insumos de
 * otra persona. Las importaciones de ejecución son relativas o del paquete: este módulo se prueba sin el alias `@/`.
 */
import { cleanRut, normalizeText } from "@capabase/core";
import type { Job } from "@capabase/core/client";
import { shownValue, toEditable, toSubmit, type PackField } from "./field-values";

export const TEXTOS_CRUCES = {
  tituloDiferencias: "Diferencias entre documentos",
  ayudaDiferencias: "Los documentos no dicen lo mismo. Elige el valor que corresponde para cada dato.",
  usar: "Usar este valor",
  usando: "Guardando…",
  tituloOtraPersona: "Insumos de otra persona",
  ayudaOtraPersona: "Quítalos en Insumos o confirma que corresponden, con el motivo.",
  irInsumos: "Ir a los insumos",
  confirmarAbrir: "Confirmar que corresponde",
  dialogoTitulo: "Confirmar que el archivo corresponde",
  motivo: "Motivo",
  confirmar: "Confirmar",
  confirmando: "Confirmando…",
  cancelar: "Cancelar",
} as const;

export interface OpcionDiferencia {
  valor: string;
  mostrado: string;
  archivos: string[];
}

export interface Diferencia {
  campo: string;
  etiqueta: string;
  opciones: OpcionDiferencia[];
}

export interface InsumoDeOtraPersona {
  fileId: string;
  archivo: string;
  rut: string;
}

/** Dos lecturas que el núcleo da por iguales (RUT limpio, texto sin mayúsculas ni tildes) van en la misma opción */
function claveDeValor(campo: PackField, valor: string): string {
  if (campo.type === "rut") return cleanRut(valor);
  if (campo.type === "text" || campo.type === "longtext") return normalizeText(valor);
  return valor;
}

/** Diferencias sin elegir, con sus valores distintos en el orden en que aparecen y los archivos de cada uno */
export function diferenciasPendientes(job: Job, campos: PackField[]): Diferencia[] {
  const out: Diferencia[] = [];
  for (const c of job.crossChecks ?? []) {
    if (c.chosen) continue;
    const campo = campos.find((f) => f.key === c.field);
    if (!campo) continue;
    const opciones: Array<OpcionDiferencia & { clave: string }> = [];
    for (const v of c.values) {
      const clave = claveDeValor(campo, v.value);
      const o = opciones.find((x) => x.clave === clave);
      if (o) {
        if (!o.archivos.includes(v.fileName)) o.archivos.push(v.fileName);
      } else opciones.push({ clave, valor: v.value, mostrado: shownValue(campo, v.value), archivos: [v.fileName] });
    }
    out.push({ campo: c.field, etiqueta: campo.label, opciones: opciones.map(({ valor, mostrado, archivos }) => ({ valor, mostrado, archivos })) });
  }
  return out;
}

/** El valor de un documento como lo envía el formulario de la revisión (un porcentaje lleva «%») */
export function valorParaGuardar(campo: PackField, valor: string): string | null {
  return toSubmit(campo, toEditable(campo, valor));
}

/** Archivos con aviso `otra-persona` y el RUT que se leyó en cada uno */
export function insumosDeOtraPersona(job: Job): InsumoDeOtraPersona[] {
  const out: InsumoDeOtraPersona[] = [];
  for (const i of job.issues ?? []) {
    if (i.code !== "otra-persona" || !i.fileId) continue;
    const f = job.files.find((x) => x.id === i.fileId);
    if (f && !out.some((x) => x.fileId === f.id)) out.push({ fileId: f.id, archivo: f.name, rut: f.identityValue ?? "" });
  }
  return out;
}
