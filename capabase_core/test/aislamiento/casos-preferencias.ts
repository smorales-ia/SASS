/**
 * RF-27 · casos de la matriz de aislamiento (RF-03, `capabase_core/test/aislamiento.test.ts`) para las preferencias de
 * avisos. La admin de A tiene `trabajo_listo` apagado; con la sesión de B, `GET notifications/preferences` no trae
 * nada de A (C7 de la matriz) y `PUT notifications/preferences` cambia solo las de B: los registros de `users` de A
 * siguen iguales en la foto de C8 (`fotoA` además deja la preferencia de A a la vista).
 */
import { expect } from "vitest";
import type { Capabase, Store } from "../../src/server";
import type { Session, User } from "../../src/types";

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

export const casos: Caso[] = [
  { clave: "GET notifications/preferences", tipo: "propio", lectura: true, peticion: () => ({ path: "notifications/preferences" }) },
  { clave: "PUT notifications/preferences", tipo: "propio", peticion: () => ({ path: "notifications/preferences", body: { correo: { trabajo_listo: true, cuota_80: false } } }) },
];

export async function sembrar({ store, sA }: CtxSiembra): Promise<void> {
  await store.collection<User>("users").update(sA.user.id, (u) => {
    u.preferenciasAvisos = { trabajo_listo: false };
  });
}

/** La preferencia de la admin de A (sigue apagada) y lo que B ve de las suyas */
export async function fotoA({ app, sA, sB }: CtxSiembra): Promise<unknown> {
  const deA = await app.avisos.preferencias.listar(sA.user.id);
  const trabajoListoA = deA.items.find((i) => i.evento === "trabajo_listo");
  expect(trabajoListoA?.correo).toBe(false); // gemelo de presencia: A sí tiene su preferencia
  const deB = await app.avisos.preferencias.listar(sB.user.id);
  expect(deB.items.length).toBe(deA.items.length);
  return deA;
}
