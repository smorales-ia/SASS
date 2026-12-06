/**
 * RF-08 · casos de la matriz de aislamiento (RF-03, `capabase_core/test/aislamiento.test.ts`) para las rutas con sesión
 * de las invitaciones. A tiene una invitación pendiente (sembrada directo con `createToken`, como el editor de RF-03).
 * Con la sesión de B: reenviarla o anularla y pedir un enlace de restablecimiento para el editor de A responden 404
 * (C6 de la matriz), y los enlaces vigentes de A (su invitación y los de sus personas) siguen iguales en la foto de C8.
 */
import { expect } from "vitest";
import type { Capabase, Store } from "../../src/server";
import type { Session } from "../../src/types";
import { createToken, listTokens } from "../../src/auth/tokens";

interface Datos {
  orgId: string;
  editorId: string;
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

/** La invitación pendiente de A por mundo (la clave es el objeto `A` del mundo, compartido por `ctx` y la siembra) */
const invitacionDeA = new WeakMap<object, string>();

function idInvitacionDeA(A: Datos): string {
  const id = invitacionDeA.get(A);
  if (!id) throw new Error("falta la invitación de A: sembrar() no corrió");
  return id;
}

export const casos: Caso[] = [
  { clave: "POST team/invitations/:id/resend", tipo: "ajeno", peticion: ({ A }) => ({ path: `team/invitations/${idInvitacionDeA(A)}/resend`, body: {} }) },
  { clave: "DELETE team/invitations/:id", tipo: "ajeno", peticion: ({ A }) => ({ path: `team/invitations/${idInvitacionDeA(A)}` }) },
  { clave: "POST team/:id/reset-link", tipo: "ajeno", peticion: ({ A }) => ({ path: `team/${A.editorId}/reset-link`, body: {} }) },
];

export async function sembrar({ store, A, sA }: CtxSiembra): Promise<void> {
  const { record } = await createToken(store, { tipo: "invitacion", email: "invitada-a@ejemplo.cl", oid: A.orgId, rol: "editor", invitadoPor: sA.user.id });
  invitacionDeA.set(A, record.id);
}

/** Los enlaces vigentes de A (sin su huella): su invitación pendiente sigue ahí, sin reenviar ni anular */
export async function fotoA({ store, A }: CtxSiembra): Promise<unknown> {
  const deA = await listTokens(store, { oid: A.orgId });
  expect(deA.map((t) => t.id)).toContain(idInvitacionDeA(A)); // gemelo de presencia: la invitación de A existe
  return deA;
}
