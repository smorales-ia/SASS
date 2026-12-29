/**
 * La baja de la empresa cancela primero el cobro en la pasarela (#90 · RF-24). `deleteOrg` la llama después de comprobar
 * el rol y el nombre, y antes de borrar o cambiar cualquier cosa.
 *
 * Qué se cancela con el proveedor elegido (`app.cobro.proveedor`):
 * - la suscripción pagada (`suscripcionExterna`), salvo que la pasarela ya la informó cancelada (`canceladaEnPasarela`)
 *   o que el cobro sea manual (sin `proveedor` o con `manual`);
 * - cada intento sin `anulado` ni `pagado` que no es la pagada.
 *
 * Se cancela con `anular`; si el proveedor no lo trae (Lemon Squeezy), con `cancelar` y solo la pagada. Sin nada que
 * cancelar, no se llama a la pasarela. Una suscripción de una pasarela que no es la elegida responde 409 antes de
 * cualquier llamada (S1 · S2). Si una llamada falla, 502 y el detalle va solo al registro del servidor. Nada se marca en
 * `suscripciones`: un reintento vuelve a anular lo ya anulado, que termina sin cambios (S3).
 */
import { canceladaEnPasarela } from "../plataforma/suscripciones";
import type { Suscripcion } from "../types";
import { HttpError } from "../util/misc";
import type { ProveedorCobro } from "./proveedor";

export const BAJA_PASARELA_CAIDA = "No pudimos cancelar tu suscripción, así que no dimos de baja la cuenta. Vuelve a intentar en unos minutos.";
export const BAJA_NECESITA_REVISION = "Tu suscripción necesita una revisión antes de la baja. Escríbenos para completarla.";

export async function cancelarCobroEnBaja(proveedor: ProveedorCobro, sus: Suscripcion): Promise<void> {
  const pagada = sus.suscripcionExterna;
  const conPagada = !!pagada && !!sus.proveedor && sus.proveedor !== "manual" && !canceladaEnPasarela(sus);
  const intentos = (sus.intentos ?? []).filter((i) => !i.anulado && !i.pagado && i.suscripcionExterna !== pagada);

  // una suscripción de otra pasarela no se puede cancelar desde aquí: se revisa antes de llamar a nada
  if ((conPagada && sus.proveedor !== proveedor.id) || intentos.some((i) => i.proveedor !== proveedor.id)) {
    throw new HttpError(409, BAJA_NECESITA_REVISION);
  }

  const llamadas: Array<() => Promise<void>> = [];
  const anular = proveedor.anular?.bind(proveedor);
  if (anular) {
    if (conPagada) llamadas.push(() => anular(pagada!));
    for (const i of intentos) llamadas.push(() => anular(i.suscripcionExterna));
  } else if (conPagada) {
    llamadas.push(() => proveedor.cancelar(sus));
  }

  for (const llamada of llamadas) {
    try {
      await llamada();
    } catch (e) {
      console.error(`[capabase] ${proveedor.id} no pudo cancelar una suscripción en la baja de ${sus.orgId}: ${(e as Error)?.message ?? e}`);
      throw new HttpError(502, BAJA_PASARELA_CAIDA);
    }
  }
}
