/**
 * Aviso `contrasena_cambiada` (Spec RF-30 · RF-04): tras cada cambio de contraseña, a la persona, con la fecha del
 * cambio en America/Santiago («4 de diciembre de 2026») y un período propio de cada cambio (dos cambios, dos avisos).
 * Un error al emitir no hace fallar el cambio (RN-09): se registra sin la contraseña ni el correo.
 */
import { formatDateLong } from "../util/chile";
import type { Avisos } from "./avisos";

/** «AAAA-MM-DD» del instante en America/Santiago */
function diaEnSantiago(t: Date): string {
  const partes = new Intl.DateTimeFormat("en-US", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(t);
  const p = (tipo: string) => partes.find((x) => x.type === tipo)?.value ?? "";
  return `${p("year")}-${p("month")}-${p("day")}`;
}

export async function avisarContrasenaCambiada(avisos: Pick<Avisos, "emitir">, persona: { id: string; orgId: string }, ahora: Date = new Date()): Promise<void> {
  try {
    await avisos.emitir("contrasena_cambiada", {
      orgId: persona.orgId,
      uid: persona.id,
      fecha: formatDateLong(diaEnSantiago(ahora)),
      periodo: ahora.toISOString(),
    });
  } catch (e) {
    console.error(`[capabase] no se pudo registrar el aviso de contraseña cambiada (persona ${persona.id}): ${e instanceof Error ? e.message : "error desconocido"}`);
  }
}
