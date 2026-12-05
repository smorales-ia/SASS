/**
 * RF-06 · caso de la matriz de aislamiento (RF-03, `capabase_core/test/aislamiento.test.ts`) para la ruta con sesión de
 * la verificación de correo. Con la sesión de B, `POST auth/verify/resend` solo toca la verificación de B: el enlace de
 * verificación vigente de la admin de A (el de su registro) sigue igual en la foto de C8. `POST auth/verify` es pública
 * y está en la lista permitida de la prueba.
 */
import { expect } from "vitest";
import type { Capabase, Store } from "../../src/server";
import type { Session } from "../../src/types";
import { listTokens } from "../../src/auth/tokens";

interface Datos {
  orgId: string;
}
interface Ctx {
  A: Datos;
  B: Datos;
}
interface CtxSiembra extends Ctx {
  app: Capabase;
  store: Store;
  sA: Session;
  sB: Session;
}
interface Caso {
  clave: string;
  tipo: "ajeno" | "propio";
  lectura?: boolean;
  ultimo?: boolean;
  peticion(ctx: Ctx): { path: string; body?: unknown };
}

export const casos: Caso[] = [{ clave: "POST auth/verify/resend", tipo: "propio", peticion: () => ({ path: "auth/verify/resend", body: {} }) }];

/** Los enlaces de verificación vigentes de la admin de A (sin su huella) */
export async function fotoA({ store, sA }: CtxSiembra): Promise<unknown> {
  const deA = await listTokens(store, { tipo: "verificacion", uid: sA.user.id });
  expect(deA).toHaveLength(1); // gemelo de presencia: el enlace del registro de A existe
  return deA;
}
