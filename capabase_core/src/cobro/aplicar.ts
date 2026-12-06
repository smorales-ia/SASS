/**
 * Punto único que aplica los eventos de pago (Spec RF-18 · RN-05 · respuestas RF-18 · P1–P3, RF-20 · P1, RF-23 · P3,
 * INT-1 · P3). Lo llaman la notificación del proveedor (`POST cobro/:proveedor/notificacion`), el pago manual de la
 * consola (`POST plataforma/orgs/:id/payments`) y, después, la sincronización; ningún otro lugar cambia una cuenta por un
 * pago. Es el único que abre la colección de plataforma `eventos_cobro`.
 *
 * Cada evento se registra primero en `eventos_cobro` con id `<proveedor>:<id externo>`: si ese id ya existe (también con
 * dos llamadas a la vez: en los stores de archivo y Postgres el segundo `insert` choca con «Duplicado»), el evento no se
 * vuelve a aplicar. Como el registro va
 * antes de los efectos, si un efecto falla después el evento queda marcado y no se reaplica solo: lo recupera el operador
 * o la sincronización con el proveedor.
 *
 * - `pago_confirmado`: un cobro `pagado` en la empresa (salvo que ya exista el cobro con ese id, el que registró el
 *   operador), período nuevo, proveedor, plan próximo y estado (`plataforma/suscripciones.ts`), aviso `pago_recibido` y,
 *   si la cuenta salió de una suspensión por impago o cancelación, `cuenta_reactivada`.
 * - `pago_rechazado`: la cuenta queda `pago_pendiente` y avisa `pago_fallido`; una cuenta suspendida no cambia ni avisa.
 * - `suscripcion_cancelada`: por ahora solo queda registrado.
 *
 * Montos como texto: el del evento se guarda tal cual y solo se escribe con separador de miles para el aviso.
 */
import type { Avisos } from "../avisos/avisos";
import { PANTALLA_PLAN, enlaceApp } from "../plataforma/acciones";
import { planPorId } from "../plataforma/planes";
import type { Suscripciones } from "../plataforma/suscripciones";
import type { Store } from "../store/store";
import type { Cobro, Org } from "../types";
import { formatMonthLong, formatNumber } from "../util/chile";
import { newId, nowIso } from "../util/misc";
import type { EventoCobro } from "./proveedor";

/** Un registro de `eventos_cobro`: qué evento llegó, de qué proveedor y de qué empresa (sin montos ni datos de personas) */
interface RegistroEventoCobro {
  id: string;
  proveedor: string;
  tipo: EventoCobro["tipo"];
  orgId: string;
  recibido: string;
}

export interface DepsAplicar {
  store: Store;
  suscripciones: Pick<Suscripciones, "pagoConfirmado" | "pagoRechazado">;
  avisos: Pick<Avisos, "emitir">;
}

export class AplicadorCobro {
  constructor(private o: DepsAplicar) {}

  /** Aplica cada evento una sola vez, en orden */
  async aplicar(proveedorId: string, eventos: EventoCobro[]): Promise<void> {
    for (const ev of eventos) {
      const id = `${proveedorId}:${ev.idExterno ?? newId("cancelada_")}`;
      if (!(await this.registrar({ id, proveedor: proveedorId, tipo: ev.tipo, orgId: ev.orgId, recibido: nowIso() }))) continue;
      const org = await this.o.store.collection<Org>("orgs").get(ev.orgId);
      if (!org) continue; // una empresa que ya no existe: el evento queda registrado y nada más
      if (ev.tipo === "pago_confirmado") await this.confirmado(proveedorId, id, org, ev);
      else if (ev.tipo === "pago_rechazado") await this.rechazado(id, org, ev);
    }
  }

  /** `false` si el evento ya estaba registrado (también si otra llamada igual lo registró al mismo tiempo) */
  private async registrar(reg: RegistroEventoCobro): Promise<boolean> {
    const col = this.o.store.collection<RegistroEventoCobro>("eventos_cobro");
    if (await col.get(reg.id)) return false;
    try {
      await col.insert(reg);
      return true;
    } catch (e) {
      if (/Duplicado/.test(String((e as Error)?.message))) return false;
      throw e;
    }
  }

  private async confirmado(proveedorId: string, registro: string, org: Org, ev: Extract<EventoCobro, { tipo: "pago_confirmado" }>): Promise<void> {
    const cobros = this.o.store.paraEmpresa(org.id).collection<Cobro>("cobros");
    if (!(await cobros.get(ev.idExterno))) {
      await cobros.insert({ id: newId("cob_"), orgId: org.id, monto: ev.monto, moneda: "CLP", estado: "pagado", proveedor: proveedorId, fecha: ev.fecha, periodo: ev.periodo, idExterno: ev.idExterno });
    }
    const { sus, salioDe } = await this.o.suscripciones.pagoConfirmado(org.id, proveedorId, new Date());
    const plan = await planPorId(this.o.store, sus.planId);
    const importe = ev.monto; // texto canónico: `formatNumber` solo le pone el separador de miles («49000» → «49.000»)
    const conMiles = formatNumber(importe);
    await this.o.avisos.emitir("pago_recibido", {
      orgId: org.id,
      periodo: ev.periodo,
      periodoTexto: formatMonthLong(ev.periodo),
      monto: `$${conMiles}`,
      plan: plan?.nombre,
      empresa: org.name,
    });
    // el período de la clave es el registro del evento: cada reactivación por un pago distinto avisa una vez
    if (salioDe === "impago" || salioDe === "cancelacion") await this.o.avisos.emitir("cuenta_reactivada", { orgId: org.id, periodo: registro, empresa: org.name });
  }

  private async rechazado(registro: string, org: Org, ev: Extract<EventoCobro, { tipo: "pago_rechazado" }>): Promise<void> {
    const sus = await this.o.suscripciones.pagoRechazado(org.id);
    if (!sus) return; // suspendida: no cambia ni avisa
    const plan = await planPorId(this.o.store, sus.planProximo ?? sus.planId);
    await this.o.avisos.emitir("pago_fallido", { orgId: org.id, periodo: registro, plan: plan?.nombre, empresa: org.name, motivo: ev.motivo, enlace: enlaceApp(PANTALLA_PLAN) });
  }
}
