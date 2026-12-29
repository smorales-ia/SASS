/**
 * RF-24 · casos de la matriz de aislamiento (RF-03, `capabase_core/test/aislamiento.test.ts`) para `POST account/change-plan`,
 * `POST account/cancel` y `POST account/resume`. Las tres rutas no llevan ids: con la sesión de B solo miran y cambian la
 * suscripción de B (en la matriz B sigue en prueba, así que responden la regla del estado) y la de A queda igual (`fotoA`
 * entra a la foto de C8). No siembran nada: `sembrar` no cambia B para no alterar los casos de otros bloques. Datos
 * inventados.
 */
import { expect } from "vitest";
import type { Capabase, Store } from "../../src/server";
import type { Session, Suscripcion } from "../../src/types";

interface Datos {
  orgId: string;
  orgName: string;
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

export const casos: Caso[] = [
  // RF-56: `estudio` es el plan de la semilla con los límites de antes (30 y 3)
  { clave: "POST account/change-plan", tipo: "propio", peticion: () => ({ path: "account/change-plan", body: { planId: "estudio" } }) },
  { clave: "POST account/cancel", tipo: "propio", peticion: () => ({ path: "account/cancel", body: {} }) },
  { clave: "POST account/resume", tipo: "propio", peticion: () => ({ path: "account/resume", body: {} }) },
];

/** La suscripción de A (entra a la foto de C8: cambiar, cancelar o reanudar con B no la toca) */
export async function fotoA({ store, A }: CtxSiembra): Promise<unknown> {
  const deA = await store.paraEmpresa(A.orgId).collection<Suscripcion>("suscripciones").find();
  expect(deA).toHaveLength(1); // gemelo de presencia: A tiene su suscripción
  return deA;
}
