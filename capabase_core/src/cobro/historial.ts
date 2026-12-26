/**
 * Historial de cobros y factura de la empresa (Spec RF-22 · RF-13 · RN-01 · RN-05 · respuestas RF-22 · P1 y P2). Lo usan
 * `GET account/payments` y `GET account/payments/:id/invoice`, solo para un admin (el rol lo mira la ruta antes de
 * llamar aquí, también con la cuenta suspendida). Solo lee: los cobros de la empresa por `paraEmpresa` y el PDF que subió
 * el operador del almacenamiento. Un cobro de otra empresa responde igual que uno inexistente.
 */
import type { CobrosPlataforma } from "../plataforma/cobros";
import type { FileStorage } from "../storage/storage";
import type { Store } from "../store/store";
import type { Cobro, CobroHistorial } from "../types";
import { HttpError } from "../util/misc";

export const COBRO_NO_EXISTE = "El cobro no existe";
export const COBRO_SIN_FACTURA = "El cobro no tiene factura";

/**
 * Los cobros de la empresa, del más nuevo al más viejo, con los campos de RF-22 (sin proveedor, medio ni archivo). Si
 * alguno es en dólares (Lemon Squeezy, RF-44), cada ítem dice su `moneda` (uno guardado sin moneda es CLP); con todos en
 * pesos la lista sale como antes, sin la clave
 */
export async function historialDe(cobros: Pick<CobrosPlataforma, "deEmpresa">, orgId: string): Promise<CobroHistorial[]> {
  const lista = await cobros.deEmpresa(orgId);
  const conMoneda = lista.some((c) => c.moneda === "USD");
  return lista.map((c) => ({
    id: c.id,
    fecha: c.fecha,
    ...(c.periodo !== undefined ? { periodo: c.periodo } : {}),
    monto: c.monto,
    ...(conMoneda ? { moneda: c.moneda === "USD" ? ("USD" as const) : ("CLP" as const) } : {}),
    estado: c.estado,
    ...(c.factura ? { folio: c.factura.folio } : {}),
  }));
}

/** El PDF de la factura de un cobro de la empresa; ajeno o inexistente → 404 «El cobro no existe»; sin factura → 404 propio */
export async function facturaDe(store: Store, storage: FileStorage, orgId: string, id: string): Promise<{ data: Buffer; fileName: string }> {
  const cobro = await store.paraEmpresa(orgId).collection<Cobro>("cobros").get(id);
  if (!cobro) throw new HttpError(404, COBRO_NO_EXISTE);
  if (!cobro.factura) throw new HttpError(404, COBRO_SIN_FACTURA);
  return { data: await storage.get(cobro.factura.archivo), fileName: `factura-${cobro.factura.folio}.pdf` };
}
