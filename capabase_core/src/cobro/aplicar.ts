/**
 * Punto único que aplica los eventos de pago (Spec RF-18 · RN-05 · respuestas RF-18 · P1–P3, RF-20 · P1, RF-23 · P3,
 * INT-1 · P3). Lo llaman la notificación del proveedor (`POST cobro/:proveedor/notificacion`), el pago manual de la
 * consola (`POST plataforma/orgs/:id/payments`) y, después, la sincronización; ningún otro lugar cambia una cuenta por un
 * pago. Es el único que abre la colección de plataforma `eventos_cobro`.
 *
 * Cada evento se registra primero en `eventos_cobro` con id `<proveedor>:<id externo>`: si ese id ya existe (también con
 * dos llamadas a la vez: en los stores de archivo y Postgres el segundo `insert` choca con «Duplicado»), el evento no se
 * vuelve a aplicar. El registro va antes de los efectos con `terminado: false` y pasa a `terminado: true` cuando terminan
 * (#91): si un efecto falla después, el evento se vuelve a aplicar cuando llega otra vez (notificación o sincronización),
 * sin duplicar el cobro, el período ni los avisos. Un registro guardado antes, sin el campo, cuenta como terminado.
 *
 * - `pago_confirmado`: un cobro `pagado` en la empresa (salvo que ya exista el cobro con ese id, el que registró el
 *   operador), período nuevo, proveedor, el plan que se pagó, estado y salida de la mora (`plataforma/suscripciones.ts`),
 *   aviso `pago_recibido` y, si la cuenta salió de una suspensión por impago o cancelación, `cuenta_reactivada`. Con
 *   `suscripcionExterna` (#63 RF-18), el plan sale de la suscripción pagada o de su intento; si no calza con ninguno, solo
 *   queda el cobro y se avisa a los operadores (`operador_pago_sin_plan`). El primero que calza de una empresa que llegó
 *   desde el embudo de venta le avisa `plan_contratado` (issue #82, `embudo/conversion.ts`), sin esperarlo.
 * - `pago_rechazado`: desde `activa` o `prueba` la cuenta entra en mora (`cobro/morosidad.ts`: `pago_pendiente` con
 *   `morosaDesde` y `motivoMora`, y el `pago_fallido` del día 0); ya en mora o suspendida, no cambia ni avisa. Un rechazo
 *   con `fecha` anterior a un pago ya cobrado no cambia nada (#63 RF-23), ni uno de otra suscripción que la pagada (#91).
 *   Una devolución (`devuelto`) deja el cobro devuelto en `devuelto` (#91), entra con el motivo fijo de la devolución y,
 *   si dejó la cuenta en mora, avisa a los operadores (`operador_pago_devuelto`).
 * - Un `pago_confirmado` de una empresa que no existe queda registrado y avisa a los operadores
 *   (`operador_pago_sin_plan`, #91); los demás eventos de una empresa que no existe solo quedan registrados.
 * - `suscripcion_cancelada`: no cambia el estado ni corta una mora (respuesta RF-23 · P5). Si es la suscripción pagada
 *   (`suscripcionExterna`), queda anotada y una cuenta `activa` pasa a cancelarse al fin del período (#63 RF-23,
 *   `plataforma/suscripciones.ts`); la de un intento abandonado u otra suscripción solo queda registrada.
 *
 * Devuelve cuántos eventos fueron nuevos (los que no estaban en `eventos_cobro`): lo anota la sincronización de la consola.
 *
 * Montos como texto: el del evento se guarda tal cual y solo se escribe con separador de miles para el aviso. Un pago en
 * dólares (Lemon Squeezy, RF-44 · respuesta P0) queda en `USD` sin neto ni IVA y el aviso lo muestra «US$ 49.00».
 */
import type { Avisos } from "../avisos/avisos";
import { avisarConversion } from "../embudo/conversion";
import { enlaceApp } from "../plataforma/acciones";
import { planPorId, todosLosPlanes } from "../plataforma/planes";
import type { Suscripciones } from "../plataforma/suscripciones";
import type { Store } from "../store/store";
import type { Cobro, Org } from "../types";
import { formatMonthLong, formatNumber } from "../util/chile";
import { newId, nowIso } from "../util/misc";
import { netoEIva, precioConIva } from "./iva";
import { cobraEnUsd } from "./lemonsqueezy";
import { MOTIVO_DEVUELTO, moraPorRechazo } from "./morosidad";
import { idEnProveedor, type EventoCobro } from "./proveedor";

/**
 * Un registro de `eventos_cobro`: qué evento llegó, de qué proveedor y de qué empresa (sin montos ni datos de personas).
 * `terminado` (#91): `false` mientras sus efectos no terminan; un registro guardado sin el campo cuenta como terminado
 */
interface RegistroEventoCobro {
  id: string;
  proveedor: string;
  tipo: EventoCobro["tipo"];
  orgId: string;
  recibido: string;
  terminado?: boolean;
}

export interface DepsAplicar {
  store: Store;
  suscripciones: Pick<Suscripciones, "pagoConfirmado" | "entrarEnMora" | "canceladaEnProveedor">;
  avisos: Pick<Avisos, "emitir">;
}

export class AplicadorCobro {
  constructor(private o: DepsAplicar) {}

  /** La colección de plataforma `eventos_cobro`: solo se abre aquí */
  private get eventos() {
    return this.o.store.collection<RegistroEventoCobro>("eventos_cobro");
  }

  /**
   * Aplica cada evento una sola vez, en orden; devuelve cuántos eran nuevos. Un evento registrado cuyos efectos no
   * terminaron (`terminado: false`, #91) se vuelve a aplicar al llegar otra vez y cuenta como nuevo: el cobro se busca por
   * su `idExterno`, el período sale del instante `recibido` del registro y los avisos tienen las mismas claves, así nada se
   * duplica. Si un efecto falla, ese registro queda sin terminar, los demás eventos del lote se aplican igual (uno que
   * falla siempre no frena a los que vienen después) y al final `aplicar` rechaza con el primer error
   */
  async aplicar(proveedorId: string, eventos: EventoCobro[]): Promise<number> {
    let nuevos = 0;
    let fallo: { error: unknown } | null = null;
    for (const ev of eventos) {
      const id = `${proveedorId}:${ev.idExterno ?? newId("cancelada_")}`;
      const reg = await this.registrar({ id, proveedor: proveedorId, tipo: ev.tipo, orgId: ev.orgId, recibido: nowIso(), terminado: false });
      if (!reg) continue;
      nuevos += 1;
      try {
        await this.efectos(proveedorId, id, ev, new Date(reg.recibido));
        await this.eventos.update(id, (r) => void (r.terminado = true));
      } catch (e) {
        // el registro queda con `terminado: false` y se reaplica cuando el evento llegue otra vez (#91)
        fallo ??= { error: e };
      }
    }
    if (fallo) throw fallo.error;
    return nuevos;
  }

  /** Los efectos de un evento registrado, según su tipo y si la empresa existe */
  private async efectos(proveedorId: string, id: string, ev: EventoCobro, ahora: Date): Promise<void> {
    const org = await this.o.store.collection<Org>("orgs").get(ev.orgId);
    if (!org) {
      // una empresa que no existe: el evento queda registrado y, si era un pago, se avisa a los operadores (#91)
      if (ev.tipo === "pago_confirmado") await this.pagoSinEmpresa(id, ev);
    } else if (ev.tipo === "pago_confirmado") await this.confirmado(proveedorId, id, org, ev, ahora);
    else if (ev.tipo === "pago_rechazado") await this.rechazado(proveedorId, id, org, ev, ahora);
    else if (ev.tipo === "suscripcion_cancelada" && ev.suscripcionExterna) await this.o.suscripciones.canceladaEnProveedor(org.id, ev.suscripcionExterna);
  }

  /**
   * Un pago de una empresa que no existe (#91 · S6): `operador_pago_sin_plan` a los operadores, con la empresa vacía
   * (`______`, ADR-010), el monto y la consola; la clave es el registro del evento. Un correo caído no hace fallar la
   * aplicación
   */
  private async pagoSinEmpresa(registro: string, ev: Extract<EventoCobro, { tipo: "pago_confirmado" }>): Promise<void> {
    try {
      await this.o.avisos.emitir("operador_pago_sin_plan", { orgId: ev.orgId, periodo: registro, monto: montoAviso(ev.monto, ev.moneda), enlace: enlaceApp("/plataforma") });
    } catch (e) {
      console.error(`[capabase] no se pudo avisar a los operadores el pago de una empresa que no existe: ${(e as Error)?.message ?? e}`);
    }
  }

  /**
   * Un rechazo o una devolución (#63 RF-23): entra en mora salvo que sea anterior a un pago ya cobrado o de otra
   * suscripción que la pagada (#91). La devolución deja primero en `devuelto` el cobro devuelto (sea o no de la pagada:
   * el dinero volvió igual), entra con su motivo fijo y, solo si dejó la cuenta en mora, avisa a los operadores
   * (`operador_pago_devuelto`, un aviso por evento); un correo caído no hace fallar la aplicación
   */
  private async rechazado(proveedorId: string, registro: string, org: Org, ev: Extract<EventoCobro, { tipo: "pago_rechazado" }>, ahora: Date): Promise<void> {
    if (ev.devuelto) await this.marcarDevuelto(org, ev.idExterno);
    const enMora = await moraPorRechazo(this.o, org, ev.devuelto ? MOTIVO_DEVUELTO : ev.motivo, ahora, ev.fecha, ev.suscripcionExterna);
    if (!enMora || !ev.devuelto) return;
    // texto canónico en la moneda de la pasarela (CLP con miles; USD «US$ 49.00», RF-44); sin importe, `______` (ADR-010)
    const importe = ev.monto;
    const conMiles = importe ? montoAviso(importe, cobraEnUsd(proveedorId) ? "USD" : "CLP") : undefined;
    try {
      await this.o.avisos.emitir("operador_pago_devuelto", { orgId: org.id, periodo: registro, empresa: org.name, monto: conMiles, enlace: enlaceApp("/plataforma") });
    } catch (e) {
      console.error(`[capabase] no se pudo avisar a los operadores el pago devuelto de ${org.id}: ${(e as Error)?.message ?? e}`);
    }
  }

  /**
   * La devolución de un pago (#91 · S4): el cobro de la empresa cuyo `idExterno` es el del evento sin `:devuelto` queda
   * `devuelto`; sin ese cobro, nada
   */
  private async marcarDevuelto(org: Org, idExterno: string): Promise<void> {
    const cobros = this.o.store.paraEmpresa(org.id).collection<Cobro>("cobros");
    const cobro = await cobros.findOne({ idExterno: idExterno.replace(/:devuelto$/, "") });
    if (cobro && cobro.estado !== "devuelto") await cobros.update(cobro.id, (c) => void (c.estado = "devuelto"));
  }

  /**
   * El registro que hay que aplicar: el nuevo o uno guardado con `terminado: false` (#91). `null` si el evento ya estaba
   * registrado y terminado (o guardado antes, sin el campo), también si otra llamada igual lo registró al mismo tiempo
   */
  private async registrar(reg: RegistroEventoCobro): Promise<RegistroEventoCobro | null> {
    const col = this.eventos;
    const ya = await col.get(reg.id);
    if (ya) return ya.terminado === false ? ya : null;
    try {
      await col.insert(reg);
      return reg;
    } catch (e) {
      if (/Duplicado/.test(String((e as Error)?.message))) return null;
      throw e;
    }
  }

  private async confirmado(proveedorId: string, registro: string, org: Org, ev: Extract<EventoCobro, { tipo: "pago_confirmado" }>, ahora: Date): Promise<void> {
    const cobros = this.o.store.paraEmpresa(org.id).collection<Cobro>("cobros");
    const enUsd = ev.moneda === "USD";
    // el cobro ya existe si lo registró el operador (su id es el `idExterno` del pago manual) o si un intento anterior de
    // este evento lo creó antes de cortarse (#91: se busca por su `idExterno`)
    if (!(await cobros.get(ev.idExterno)) && !(await cobros.findOne({ idExterno: ev.idExterno }))) {
      // CLP: neto e IVA desglosados del total pagado con la tasa vigente (RF-57 · respuesta P1); USD (Lemon Squeezy): el
      // monto que informa la pasarela, sin desglose de IVA chileno (RF-44 · respuesta P0)
      const moneda = enUsd ? { moneda: "USD" as const } : { ...netoEIva(ev.monto), moneda: "CLP" as const };
      await cobros.insert({ id: newId("cob_"), orgId: org.id, monto: ev.monto, ...moneda, estado: "pagado", proveedor: proveedorId, fecha: ev.fecha, periodo: ev.periodo, idExterno: ev.idExterno });
    }
    const importe = montoAviso(ev.monto, ev.moneda);
    let pagado: Parameters<DepsAplicar["suscripciones"]["pagoConfirmado"]>[3];
    if (ev.suscripcionExterna) {
      // el total con IVA vigente de cada plan: una renovación pasa al plan próximo solo si se cobró ese total (RF-24 · RF-57);
      // con una pasarela que informa la variante pagada (Lemon Squeezy), si se pagó la variante de ese plan (RF-44)
      const planes = await todosLosPlanes(this.o.store);
      const precios = new Map(planes.map((p) => [p.id, precioConIva(p.precioMensual).precioTotal]));
      const variantes = new Map(planes.map((p) => [p.id, idEnProveedor(p, proveedorId)]));
      pagado = {
        suscripcionExterna: ev.suscripcionExterna,
        monto: ev.monto,
        precioDe: (id) => precios.get(id),
        ...(ev.intento ? { intento: ev.intento } : {}),
        ...(ev.variante ? { variante: ev.variante, varianteDe: (id: string) => variantes.get(id) || undefined } : {}),
      };
    }
    const { sus, salioDe, calzo } = await this.o.suscripciones.pagoConfirmado(org.id, proveedorId, ahora, pagado);
    if (!calzo) {
      // ni renovación ni intento (#63 RF-18 · P1–P2): el cobro queda registrado, la cuenta no cambia y se avisa a los
      // operadores, un aviso por pago; un correo caído no hace fallar la aplicación
      try {
        await this.o.avisos.emitir("operador_pago_sin_plan", { orgId: org.id, periodo: registro, empresa: org.name, monto: importe, enlace: enlaceApp("/plataforma") });
      } catch (e) {
        console.error(`[capabase] no se pudo avisar a los operadores el pago sin plan de ${org.id}: ${(e as Error)?.message ?? e}`);
      }
      return;
    }
    // el primer pago que calza de una empresa que llegó desde el embudo (issue #82 · P4): sin esperarlo y nunca lanza; la
    // marca de la empresa deja una sola vez el aviso
    void avisarConversion(this.o.store, org.id, "plan_contratado", sus.planId);
    const plan = await planPorId(this.o.store, sus.planId);
    await this.o.avisos.emitir("pago_recibido", {
      orgId: org.id,
      periodo: ev.periodo,
      periodoTexto: formatMonthLong(ev.periodo),
      monto: importe,
      plan: plan?.nombre,
      empresa: org.name,
    });
    // el período de la clave es el registro del evento: cada reactivación por un pago distinto avisa una vez
    if (salioDe === "impago" || salioDe === "cancelacion") await this.o.avisos.emitir("cuenta_reactivada", { orgId: org.id, periodo: registro, empresa: org.name });
  }
}

/**
 * El monto de un pago para un aviso, desde su texto canónico: CLP con separador de miles («49000» → «$49.000»); USD con
 * el prefijo de la respuesta RF-44 · P3 y punto y dos decimales («49.00» → «US$ 49.00»), sin pasar por número
 */
function montoAviso(canonico: string, moneda: "CLP" | "USD"): string {
  if (moneda !== "USD") return `$${formatNumber(canonico)}`;
  const [entero = "", dec = ""] = canonico.trim().split(".");
  return `US$ ${entero || "0"}.${dec.padEnd(2, "0")}`;
}
