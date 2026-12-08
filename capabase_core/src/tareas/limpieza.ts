/**
 * Tarea diaria `limpieza` (Spec RF-28): borra los tokens vencidos, las sesiones vencidas hace más de 30 días y los
 * intentos de ingreso viejos. Cada borrado vive en el módulo que abre su colección (`auth/tokens.ts`,
 * `auth/sesiones.ts`, `auth/intentos.ts`); aquí solo se llaman y se junta lo borrado.
 */
import type { Intentos } from "../auth/intentos";
import type { Sesiones } from "../auth/sesiones";
import { deleteExpiredTokens } from "../auth/tokens";
import type { Store } from "../store/store";

export interface DepsLimpieza {
  store: Store;
  sesiones: Pick<Sesiones, "borrarVencidas">;
  intentos: Pick<Intentos, "borrarViejos">;
}

/** Lo borrado de cada colección */
export async function limpiar(deps: DepsLimpieza, ahora: Date): Promise<{ tokens: number; sesiones: number; intentos: number }> {
  const tokens = await deleteExpiredTokens(deps.store, ahora);
  const sesiones = await deps.sesiones.borrarVencidas(ahora);
  const intentos = await deps.intentos.borrarViejos(ahora);
  return { tokens, sesiones, intentos };
}
