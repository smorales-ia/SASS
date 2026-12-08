/**
 * RF-19 · casos de la matriz de aislamiento (RF-03, `capabase_core/test/aislamiento.test.ts`) para `GET` y
 * `PUT account/billing-profile`. `sembrar` guarda en el registro de `orgs` de A un perfil cuya razón social lleva el nombre
 * de A (un marcador de A): con la sesión de B, leer responde el perfil de B, sin marcadores de A (C7 de la matriz), y
 * guardar escribe solo el de B (`fotoA` entra a la foto de C8: el perfil de A queda igual). Datos inventados.
 */
import { expect } from "vitest";
import type { Capabase, Store } from "../../src/server";
import type { Org, PerfilFacturacion, Session } from "../../src/types";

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

const perfilDe = (razonSocial: string, correo: string): PerfilFacturacion => ({
  razonSocial,
  rut: "11.111.111-1",
  giro: "Servicios de prueba",
  direccion: "Calle Prueba 123",
  comuna: "Santiago",
  correoFacturacion: correo,
});

export const casos: Caso[] = [
  { clave: "GET account/billing-profile", tipo: "propio", lectura: true, peticion: () => ({ path: "account/billing-profile" }) },
  { clave: "PUT account/billing-profile", tipo: "propio", peticion: ({ B }) => ({ path: "account/billing-profile", body: perfilDe(`Razón social de ${B.orgName}`, "pagos-b@ejemplo.cl") }) },
];

/** El perfil de A, con su marcador en la razón social */
export async function sembrar({ store, A }: CtxSiembra): Promise<void> {
  await store.collection<Org>("orgs").update(A.orgId, (o) => void (o.perfilFacturacion = perfilDe(`Razón social de ${A.orgName}`, "pagos-a@ejemplo.cl")));
}

/** El perfil de A (entra a la foto de C8) */
export async function fotoA({ store, A }: CtxSiembra): Promise<unknown> {
  const perfil = (await store.collection<Org>("orgs").get(A.orgId))?.perfilFacturacion;
  expect(perfil?.razonSocial).toContain(A.orgName); // gemelo de presencia: A tiene su perfil
  return perfil;
}
