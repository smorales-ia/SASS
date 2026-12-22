/**
 * Aviso `contrasena_cambiada` (Spec RF-30 · RF-04): tras cada cambio de contraseña, a la persona, con la fecha del
 * cambio en America/Santiago («4 de diciembre de 2026») y un período propio de cada cambio (dos cambios, dos avisos).
 * Un error al emitir no hace fallar el cambio (RN-09): se registra sin la contraseña ni el correo.
 */
import { formatDateLong, santiagoDay } from "../util/chile";
import type { Avisos } from "./avisos";

export async function avisarContrasenaCambiada(avisos: Pick<Avisos, "emitir">, persona: { id: string; orgId: string }, ahora: Date = new Date()): Promise<void> {
  try {
    await avisos.emitir("contrasena_cambiada", {
      orgId: persona.orgId,
      uid: persona.id,
      fecha: formatDateLong(santiagoDay(ahora)),
      periodo: ahora.toISOString(),
    });
  } catch (e) {
    console.error(`[capabase] no se pudo registrar el aviso de contraseña cambiada (persona ${persona.id}): ${e instanceof Error ? e.message : "error desconocido"}`);
  }
}
