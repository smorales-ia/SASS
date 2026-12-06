/**
 * RF-25 · casos de la matriz de aislamiento (RF-03, `capabase_core/test/aislamiento.test.ts`) para las rutas del canal
 * app de los avisos. Con la sesión de B: `POST notifications/<aviso de A>/read` responde 404 (C6 de la matriz),
 * `GET notifications` no trae ningún aviso de A (lo comprueba `fotoA`) y `POST notifications/read-all` no toca los de A
 * (`fotoA` deja los avisos de A en la foto de C8). Los avisos se siembran directo en la colección, con datos inventados.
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

/** El aviso de app de A por mundo (la clave es el objeto `A` del mundo, compartido por `ctx` y la siembra) */
const avisoDeA = new WeakMap<object, string>();

function idDeA(A: Datos): string {
  const id = avisoDeA.get(A);
  if (!id) throw new Error("falta el aviso de A: sembrar() no corrió");
  return id;
}

export const casos: Caso[] = [
  { clave: "GET notifications", tipo: "propio", lectura: true, peticion: () => ({ path: "notifications" }) },
  { clave: "POST notifications/:id/read", tipo: "ajeno", peticion: ({ A }) => ({ path: `notifications/${idDeA(A)}/read`, body: {} }) },
  { clave: "POST notifications/read-all", tipo: "propio", peticion: () => ({ path: "notifications/read-all", body: {} }) },
];

function aviso(id: string, s: Session) {
  return { id, orgId: s.org.id, uid: s.user.id, evento: "cuenta_reactivada", canal: "app", estado: "enviado", intentos: 0, asunto: "Tu cuenta está activa", cuerpo: "Aviso de prueba de la matriz.", clave: `clave-${id}`, creado: "2026-12-01T10:00:00.000Z" };
}

export async function sembrar({ store, A, sA, sB }: CtxSiembra): Promise<void> {
  const idA = `av_matriz_a_${sA.org.id}`;
  await store.paraEmpresa(sA.org.id).collection<{ id: string }>("avisos").insert(aviso(idA, sA));
  await store.paraEmpresa(sB.org.id).collection<{ id: string }>("avisos").insert(aviso(`av_matriz_b_${sB.org.id}`, sB));
  avisoDeA.set(A, idA);
}

/** Avisos de A (entran a la foto de C8) y, de paso, ninguno aparece en la lista de B */
export async function fotoA({ app, store, A, sA, sB }: CtxSiembra): Promise<unknown> {
  const deA = await store.paraEmpresa(sA.org.id).collection<{ id: string }>("avisos").find();
  expect(deA.map((x) => x.id)).toContain(idDeA(A)); // gemelo de presencia: A sí tiene su aviso
  const deB = await app.avisos.listar(sB.org.id, sB.user.id);
  expect(deB.items.filter((x) => deA.some((a) => a.id === x.id))).toEqual([]);
  return deA;
}
