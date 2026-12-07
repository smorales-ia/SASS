/**
 * «Primera vez» (respuesta RF-37 · P1): el admin sin `lastLoginAt` ve el asistente una sola vez por persona y
 * navegador. La marca vive en `localStorage` con el id de la persona y el valor `"1"`, sin datos personales.
 */
import type { EstadoBienvenida, PublicUser } from "@capabase/core/client";

export const claveVista = (userId: string) => `capabase:bienvenida-vista:${userId}`;

/** Si el navegador ya mostró el asistente a esta persona. Sin `localStorage` disponible, se da por visto. */
export function yaVista(userId: string): boolean {
  try {
    return window.localStorage.getItem(claveVista(userId)) !== null;
  } catch {
    return true;
  }
}

/** Deja la marca de que el asistente ya se mostró en este navegador. */
export function marcarVista(userId: string): void {
  try {
    window.localStorage.setItem(claveVista(userId), "1");
  } catch {
    /* sin localStorage (modo privado o bloqueado): el asistente no se vuelve a abrir solo */
  }
}

/** La tarjeta del inicio abre el asistente: admin sin ingreso previo, lista visible, `listo` sin hacer y sin marca. */
export function esPrimeraVez(user: Pick<PublicUser, "id" | "role" | "lastLoginAt">, estado: EstadoBienvenida): boolean {
  if (user.role !== "admin" || user.lastLoginAt) return false;
  if (estado.oculta) return false;
  if (estado.pasos.some((p) => p.id === "listo" && p.hecho)) return false;
  return !yaVista(user.id);
}
