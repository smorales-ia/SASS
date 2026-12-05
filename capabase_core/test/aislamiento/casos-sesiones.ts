/**
 * RF-04 · casos de la matriz de aislamiento (RF-03, `capabase_core/test/aislamiento.test.ts`) para las rutas de
 * sesiones. Con la sesión de B: `DELETE auth/sessions/<sesión de A>` responde 404 (C6 de la matriz), `GET auth/sessions`
 * no trae ningún id de sesión de A (lo comprueba `fotoA`, que además deja en la foto las sesiones de A para que C8 vea
 * que siguen igual) y cambiar la contraseña o cerrar las demás sesiones de B no toca las de A.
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

/** Una sesión vigente de A por mundo (la clave es el objeto `A` del mundo, compartido por `ctx` y la siembra) */
const sesionDeA = new WeakMap<object, string>();

function sidDeA(A: Datos): string {
  const sid = sesionDeA.get(A);
  if (!sid) throw new Error("falta la sesión de A: sembrar() no corrió");
  return sid;
}

export const casos: Caso[] = [
  { clave: "GET auth/sessions", tipo: "propio", lectura: true, peticion: () => ({ path: "auth/sessions" }) },
  { clave: "DELETE auth/sessions/:id", tipo: "ajeno", peticion: ({ A }) => ({ path: `auth/sessions/${sidDeA(A)}` }) },
  { clave: "POST auth/sessions/close-others", tipo: "propio", peticion: () => ({ path: "auth/sessions/close-others", body: {} }) },
  { clave: "POST auth/password", tipo: "propio", peticion: () => ({ path: "auth/password", body: { current: "secreta123", next: "clave-nueva-de-b" } }) },
];

export async function sembrar({ app, A, sA }: CtxSiembra): Promise<void> {
  const deA = await app.sesiones.listar(sA, "");
  expect(deA.length).toBeGreaterThan(0);
  sesionDeA.set(A, deA[0].id);
}

/** Sesiones vigentes de A (entran a la foto de C8) y, de paso, ninguna aparece en la lista de B */
export async function fotoA({ app, sA, sB }: CtxSiembra): Promise<unknown> {
  const deA = await app.sesiones.listar(sA, "");
  expect(deA.length).toBeGreaterThan(0); // gemelo de presencia: A sí tiene sesiones
  const idsA = deA.map((x) => x.id);
  const deB = await app.sesiones.listar(sB, "");
  expect(deB.filter((x) => idsA.includes(x.id))).toEqual([]);
  return deA;
}
