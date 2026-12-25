/**
 * Informe final en la misma operación (#66 RF-71): funciones puras de la pantalla del cierre. Reciben el pack como dato
 * (el de `api.pack()` en la pantalla o el de `lib/pack.ts` en las pruebas): este módulo no importa `lib/pack.ts`.
 */
import type { GeneratedOutput, Job } from "@capabase/core";

/** Plantillas del nicho: el borrador que sale con la escritura y el definitivo que lo reemplaza */
const BORRADOR = "informe-final";
const DEFINITIVO = "informe-final-cierre";

/** Lo mínimo del pack que usan estas funciones (`Pack` y `PackInfo` lo cumplen) */
interface PackCierre {
  fields: Array<{ key: string; label: string }>;
  templates: Array<{ id: string; fields?: string[]; closing?: { templateId: string } }>;
}

/** Claves de la plantilla de cierre que la plantilla de la operación no tiene, en su orden; sin cierre, `[]` */
export function camposDelCierre(p: PackCierre, templateId: string): string[] {
  const t = p.templates.find((x) => x.id === templateId);
  if (!t?.closing) return [];
  const propios = new Set(t.fields ?? []);
  return (p.templates.find((x) => x.id === t.closing!.templateId)?.fields ?? []).filter((k) => !propios.has(k));
}

/** El definitivo y el borrador vigentes, y el historial de los dos (más recientes primero) */
export function estadoInformeFinal(job: Pick<Job, "outputs">): {
  definitivo: GeneratedOutput | null;
  borrador: GeneratedOutput | null;
  historial: Array<{ rotulo: string; salida: GeneratedOutput }>;
} {
  const salidas = job.outputs ?? [];
  const ultima = (id: string) => salidas.filter((o) => o.templateId === id).at(-1) ?? null;
  const historial = salidas
    .filter((o) => o.templateId === DEFINITIVO || o.templateId === BORRADOR)
    .reverse()
    .map((o) => ({
      rotulo: o.templateId === DEFINITIVO ? `Definitivo · versión ${o.version}` : o.replacedBy ? "Borrador · reemplazado" : `Borrador · versión ${o.version}`,
      salida: o,
    }));
  return { definitivo: ultima(DEFINITIVO), borrador: ultima(BORRADOR), historial };
}

/** Etiquetas de los campos propios del cierre que esperan confirmación */
export function pendientesDelCierre(p: PackCierre, job: Pick<Job, "templateId" | "fields">): string[] {
  return camposDelCierre(p, job.templateId)
    .filter((k) => job.fields?.[k]?.requiresConfirmation && !job.fields[k].confirmed)
    .map((k) => p.fields.find((f) => f.key === k)?.label ?? k);
}

/** Se puede generar el informe: escritura generada, papeles leídos, nada en curso y sin errores en el cierre */
export function puedeGenerarInforme(job: Pick<Job, "status" | "closing">): boolean {
  const c = job.closing;
  return job.status === "generada" && !!c && ["pendiente_revision", "generada", "error_generacion"].includes(c.status) && !c.issues.some((i) => i.level === "error");
}

/** Solo se enlaza un enlace http o https: nunca uno que ejecute código */
export function enlaceSeguro(valor: string | null | undefined): boolean {
  return !!valor && /^https?:\/\/\S+$/i.test(valor.trim());
}
