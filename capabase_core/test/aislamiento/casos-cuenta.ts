/**
 * RF-11 · caso de la matriz de aislamiento (RF-03, `capabase_core/test/aislamiento.test.ts`) para `GET account`. Con la
 * sesión de B, `GET account` responde 200 con la cuenta de B: no trae marcadores de A (C7 de la matriz) ni el id de la
 * suscripción de A (`fotoA` lo comprueba), y la suscripción de A queda igual (entra a la foto de C8). `GET plans` es
 * pública y está en la lista permitida de la prueba.
 */
import { expect } from "vitest";
import type { Capabase, Store } from "../../src/server";
import type { Session } from "../../src/types";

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

export const casos: Caso[] = [{ clave: "GET account", tipo: "propio", lectura: true, peticion: () => ({ path: "account" }) }];

/** La suscripción de A (entra a la foto de C8) y, de paso, la cuenta de B no trae su id */
export async function fotoA({ app, store, sA, sB }: CtxSiembra): Promise<unknown> {
  const deA = await store.paraEmpresa(sA.org.id).collection<{ id: string; orgId: string }>("suscripciones").find();
  expect(deA).toHaveLength(1); // gemelo de presencia: A tiene su suscripción
  const deB = await app.store.paraEmpresa(sB.org.id).collection<{ id: string }>("suscripciones").find();
  if (deB.length) {
    const cuentaB = JSON.stringify(await app.account(sB));
    expect(cuentaB.includes(deA[0].id)).toBe(false);
    expect(cuentaB.includes(sA.org.id)).toBe(false);
  }
  return deA;
}
