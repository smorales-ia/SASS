/**
 * RF-22 · casos de la matriz de aislamiento (RF-03, `capabase_core/test/aislamiento.test.ts`) para `GET account/payments`
 * y `GET account/payments/:id/invoice`. `sembrar` deja en A un cobro con factura (folio y PDF inventados, subidos como lo
 * hace el operador): con la sesión de B, el historial no lo trae (C7 de la matriz) y su factura responde 404 como si no
 * existiera (C6); `fotoA` entra a la foto de C8 (el cobro de A y su PDF quedan iguales). Datos inventados.
 */
import { expect } from "vitest";
import type { Capabase, Store } from "../../src/server";
import type { Cobro, Session } from "../../src/types";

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

/** El cobro de A con factura: su id va en la ruta ajena */
const COBRO_A = "cob_aislamiento_a";
const PDF_A = Buffer.from("%PDF-1.4\n% factura inventada de A\n");

export const casos: Caso[] = [
  { clave: "GET account/payments", tipo: "propio", lectura: true, peticion: () => ({ path: "account/payments" }) },
  { clave: "GET account/payments/:id/invoice", tipo: "ajeno", peticion: () => ({ path: `account/payments/${COBRO_A}/invoice` }) },
];

/** Un cobro pagado de A con su factura, registrada como lo hace el operador (`CobrosPlataforma.guardarFactura`) */
export async function sembrar({ app, store, A }: CtxSiembra): Promise<void> {
  await store.paraEmpresa(A.orgId).collection<Cobro>("cobros").insert({ id: COBRO_A, orgId: A.orgId, monto: "29000", moneda: "CLP", estado: "pagado", proveedor: "manual", fecha: "2026-11-05", periodo: "2026-11", medio: "transferencia", registradoPor: "op_prueba" });
  await app.cobrosPlataforma.guardarFactura({ id: "op_prueba" }, COBRO_A, "F-AISLAMIENTO-A", PDF_A);
}

/** Los cobros de A y el PDF de su factura (entran a la foto de C8) */
export async function fotoA({ app, store, A }: CtxSiembra): Promise<unknown> {
  const cobros = await store.paraEmpresa(A.orgId).collection<Cobro>("cobros").find();
  const conFactura = cobros.find((c) => c.id === COBRO_A);
  expect(conFactura?.factura?.folio).toBe("F-AISLAMIENTO-A"); // gemelo de presencia: A tiene su cobro con factura
  const pdf = await app.storage.get(conFactura!.factura!.archivo);
  return { cobros, pdf: pdf.toString("base64") };
}
