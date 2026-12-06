/**
 * RF-31 · casos de la matriz de aislamiento (RF-03, `capabase_core/test/aislamiento.test.ts`) para las rutas de la
 * bienvenida. Con la sesión de B: `GET onboarding` responde 200 con el estado de B y no trae marcadores de A (C7 de la
 * matriz); omitir `equipo` y ocultar la lista escriben solo en el registro de `orgs` de B, y el de A queda igual (entra a
 * la foto de C8 con su campo `bienvenida`, que la siembra fija antes).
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

type OrgConBienvenida = { id: string; bienvenida?: Record<string, true> };

export const casos: Caso[] = [
  { clave: "GET onboarding", tipo: "propio", lectura: true, peticion: () => ({ path: "onboarding" }) },
  { clave: "POST onboarding/skip", tipo: "propio", peticion: () => ({ path: "onboarding/skip", body: { paso: "equipo" } }) },
  { clave: "POST onboarding/hide", tipo: "propio", peticion: () => ({ path: "onboarding/hide", body: {} }) },
];

/** A con la lista visible y sin omitir: si una ruta de B escribiera en A, la foto de C8 cambiaría */
export async function sembrar({ store, A }: CtxSiembra): Promise<void> {
  await store.collection<OrgConBienvenida>("orgs").update(A.orgId, (o) => {
    o.bienvenida = { equipoHecho: true };
  });
}

/** La bienvenida de A: sigue sin `equipoOmitido` ni `oculta` */
export async function fotoA({ store, A }: CtxSiembra): Promise<unknown> {
  const org = await store.collection<OrgConBienvenida>("orgs").get(A.orgId);
  expect(org?.bienvenida).toEqual({ equipoHecho: true }); // gemelo de presencia: la siembra de A está
  return org?.bienvenida;
}
