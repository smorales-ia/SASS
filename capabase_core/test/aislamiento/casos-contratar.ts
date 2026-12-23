/**
 * RF-20 · caso de la matriz de aislamiento (RF-03, `capabase_core/test/aislamiento.test.ts`) para `POST account/subscribe`.
 * `sembrar` le da a B un perfil de facturación completo, así contratar con la sesión de B llega hasta el final (plan
 * próximo de B); la suscripción de A queda igual (`fotoA` entra a la foto de C8). Datos inventados.
 */
import { expect } from "vitest";
import type { Capabase, Store } from "../../src/server";
import type { Org, Session, Suscripcion } from "../../src/types";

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

// RF-56: `estudio` es el plan de la semilla con los límites de antes (30 y 3)
export const casos: Caso[] = [{ clave: "POST account/subscribe", tipo: "propio", peticion: () => ({ path: "account/subscribe", body: { planId: "estudio" } }) }];

/** B con su perfil de facturación completo */
export async function sembrar({ store, B }: CtxSiembra): Promise<void> {
  await store.collection<Org>("orgs").update(B.orgId, (o) => {
    o.perfilFacturacion = { razonSocial: `Razón social de ${B.orgName}`, rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Prueba 456", comuna: "Santiago", correoFacturacion: "pagos-b@ejemplo.cl" };
  });
}

/** La suscripción de A (entra a la foto de C8: contratar con B no le pone plan próximo) */
export async function fotoA({ store, A }: CtxSiembra): Promise<unknown> {
  const deA = await store.paraEmpresa(A.orgId).collection<Suscripcion>("suscripciones").find();
  expect(deA).toHaveLength(1); // gemelo de presencia: A tiene su suscripción
  return deA;
}
