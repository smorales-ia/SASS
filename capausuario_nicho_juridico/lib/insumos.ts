/**
 * Insumos completos de una operación (RF-63): qué insumos exige la mutuaria, cuáles llegaron y cuáles faltan, el correo
 * para pedirlos (la app no lo envía: lo copia o lo abre la persona) y el texto de las páginas que no se pudieron leer.
 * Funciones puras: las usan la pantalla de insumos y el mantenedor «Mutuarias».
 */
import type { DocumentTypeDef, StoredFile } from "@capabase/core/client";
import { docTypeOf } from "./documents";

/** Campo del mantenedor «Mutuarias» con los ids de los tipos exigidos, separados por coma */
export const CAMPO_INSUMOS_EXIGIDOS = "insumosExigidos";

/** Lee el valor guardado en el mantenedor: ids sin espacios ni vacíos */
export function leerInsumosExigidos(valor: string | undefined): string[] {
  return (valor ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** El valor que se guarda en el mantenedor */
export function escribirInsumosExigidos(ids: string[]): string {
  return ids.join(",");
}

/**
 * Los ids exigidos por la mutuaria, en el orden de `tipos` (los que la plantilla acepta). Un id fuera de `tipos` se
 * ignora; sin ninguno válido valen los que el pack marca obligatorios (la ODE).
 */
export function insumosExigidos(valor: string | undefined, tipos: DocumentTypeDef[]): string[] {
  const ids = leerInsumosExigidos(valor);
  const elegidos = tipos.filter((t) => ids.includes(t.id)).map((t) => t.id);
  return elegidos.length ? elegidos : tipos.filter((t) => t.required).map((t) => t.id);
}

/** Recibidos y faltantes: el tipo de cada archivo es el detectado o, antes de leer, el que sugiere su nombre */
export function estadoInsumos(
  archivos: Array<Pick<StoredFile, "name" | "documentType">>,
  tipos: DocumentTypeDef[],
  exigidos: string[],
): { recibidos: DocumentTypeDef[]; faltantes: DocumentTypeDef[]; resumen: string } {
  const presentes = new Set(archivos.map((a) => docTypeOf(a, tipos).type?.id).filter(Boolean));
  const pedidos = tipos.filter((t) => exigidos.includes(t.id));
  const recibidos = pedidos.filter((t) => presentes.has(t.id));
  const faltantes = pedidos.filter((t) => !presentes.has(t.id));
  return { recibidos, faltantes, resumen: `Recibidos: ${recibidos.length} de ${pedidos.length}` };
}

/** Correo para pedir lo que falta: sin destinatario; la persona lo copia o lo abre en su programa y lo envía ella */
export function correoInsumosFaltantes(operacion: string, faltantes: DocumentTypeDef[]): { asunto: string; cuerpo: string; mailto: string } {
  const asunto = `Insumos pendientes: ${operacion}`;
  const cuerpo = [
    "Hola:",
    "",
    `Para preparar la escritura de la operación ${operacion} faltan estos documentos:`,
    ...faltantes.map((t) => `- ${t.name}`),
    "",
    "Puedes enviarlos respondiendo a este correo.",
    "",
    "Gracias.",
  ].join("\n");
  return { asunto, cuerpo, mailto: `mailto:?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}` };
}

/** «No se pudo leer la página 3.» · «No se pudieron leer las páginas 2, 4 y 5.» */
export function textoPaginasSinLeer(paginas: number[]): string {
  if (paginas.length === 1) return `No se pudo leer la página ${paginas[0]}.`;
  const lista = `${paginas.slice(0, -1).join(", ")} y ${paginas[paginas.length - 1]}`;
  return `No se pudieron leer las páginas ${lista}.`;
}

/** Al terminar la lectura, la pantalla pasa sola a la revisión solo si no quedó ninguna página sin leer */
export function pasarSolaALaRevision(archivos: Array<{ unreadablePages?: number[] }>): boolean {
  return !archivos.some((a) => (a.unreadablePages?.length ?? 0) > 0);
}
