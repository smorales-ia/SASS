/**
 * Suscripción de cada empresa (Spec RF-11). Es la única puerta a la colección por empresa `suscripciones`, que se abre
 * solo con `paraEmpresa` (RF-01): crear cuenta deja la empresa en `prueba` con el plan y los días de las variables
 * `CAPABASE_PLAN_PRUEBA` (`profesional`) y `CAPABASE_DIAS_PRUEBA` (14); una empresa que no tiene suscripción (anterior a
 * este cambio) recibe la suya la primera vez que se lee, contando desde ese momento; la baja de la empresa la borra.
 *
 * Una empresa tiene una sola suscripción: su id sale de la empresa, así dos lecturas a la vez (o dos servidores) que la
 * crean chocan en el mismo id y la segunda lee la que quedó. Leer no escribe el estado: lo cambian las acciones del
 * operador desde la consola (suspender, reactivar, cambiar plan, extender la prueba; RF-16), con los métodos de abajo, y
 * el cobro (pago confirmado o rechazado desde `cobro/aplicar.ts`, plan pedido al contratar; RF-18, RF-20).
 */
import type { Store } from "../store/store";
import type { MotivoSuspension, Suscripcion } from "../types";
import { HttpError } from "../util/misc";

const DIA_MS = 86_400_000;
const DIAS_PRUEBA = 14;
const PLAN_PRUEBA = "profesional";

/** Días de prueba de `CAPABASE_DIAS_PRUEBA`; sin valor o con uno que no es un entero positivo, 14 */
function diasPrueba(): number {
  const n = Number((process.env.CAPABASE_DIAS_PRUEBA ?? "").trim());
  return Number.isInteger(n) && n > 0 ? n : DIAS_PRUEBA;
}

/** Plan de prueba de `CAPABASE_PLAN_PRUEBA`; sin valor, `profesional` */
function planPrueba(): string {
  return (process.env.CAPABASE_PLAN_PRUEBA ?? "").trim() || PLAN_PRUEBA;
}

const idDe = (orgId: string) => `sus_${orgId}`;

/** El mismo día y hora UTC del mes siguiente; si ese día no existe, el último día de ese mes */
function unMesDespues(d: Date): Date {
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  const ultimo = new Date(Date.UTC(y, m + 2, 0)).getUTCDate();
  const r = new Date(d.getTime());
  r.setUTCFullYear(y, m + 1, Math.min(d.getUTCDate(), ultimo));
  return r;
}

export class Suscripciones {
  /** Creaciones en curso por empresa en este proceso: dos lecturas a la vez esperan la misma */
  private enCurso = new Map<string, Promise<Suscripcion>>();

  constructor(private store: Store) {}

  private col(orgId: string) {
    return this.store.paraEmpresa(orgId).collection<Suscripcion>("suscripciones");
  }

  /** Crea la suscripción de prueba de una empresa desde ahora; si ya tiene una, devuelve esa */
  async crearPrueba(orgId: string): Promise<Suscripcion> {
    const previa = await this.buscar(orgId);
    if (previa) return previa;
    const alta = Date.now();
    const hasta = new Date(alta + diasPrueba() * DIA_MS).toISOString();
    const nueva: Suscripcion = { id: idDe(orgId), orgId, planId: planPrueba(), estado: "prueba", pruebaHasta: hasta, periodoInicio: new Date(alta).toISOString(), periodoFin: hasta };
    try {
      return await this.col(orgId).insert(nueva);
    } catch (e) {
      // Otro proceso la creó primero («Duplicado» del mismo id): vale la suya
      const ya = await this.buscar(orgId);
      if (ya) return ya;
      throw e;
    }
  }

  /** La suscripción de la empresa; si no tiene, se le crea la de prueba (una sola) */
  async deEmpresa(orgId: string): Promise<Suscripcion> {
    const ya = await this.buscar(orgId);
    if (ya) return ya;
    let p = this.enCurso.get(orgId);
    if (!p) {
      p = this.crearPrueba(orgId).finally(() => this.enCurso.delete(orgId));
      this.enCurso.set(orgId, p);
    }
    return p;
  }

  // ───────────── cambios del operador desde la consola (RF-16): la regla y el cambio van en un solo `update` ─────────────

  /** Suspende la cuenta (`suspendidaPor`); ya suspendida → 409 sin cambios */
  async suspender(orgId: string, por: MotivoSuspension): Promise<Suscripcion> {
    return this.cambiar(orgId, (x) => {
      if (x.estado === "suspendida") throw new HttpError(409, "La cuenta ya está suspendida");
      x.estado = "suspendida";
      x.suspendidaPor = por;
    });
  }

  /** De suspendida a activa, con el mismo período; no suspendida → 409 sin cambios */
  async reactivar(orgId: string): Promise<Suscripcion> {
    return this.cambiar(orgId, (x) => {
      if (x.estado !== "suspendida") throw new HttpError(409, "La cuenta no está suspendida");
      x.estado = "activa";
      delete x.suspendidaPor;
    });
  }

  /** Cambia el plan desde ya (también a uno oculto); estado y fechas iguales. El plan lo comprueba quien llama */
  async cambiarPlan(orgId: string, planId: string): Promise<Suscripcion> {
    return this.cambiar(orgId, (x) => void (x.planId = planId));
  }

  /** Suma `dias` días a `pruebaHasta` y a `periodoFin`; solo con la cuenta en prueba, si no 409 sin cambios */
  async extenderPrueba(orgId: string, dias: number): Promise<Suscripcion> {
    const sumar = (fecha: string) => new Date(Date.parse(fecha) + dias * DIA_MS).toISOString();
    return this.cambiar(orgId, (x) => {
      if (x.estado !== "prueba") throw new HttpError(409, "Solo se puede extender una cuenta en prueba");
      x.pruebaHasta = sumar(x.pruebaHasta);
      x.periodoFin = sumar(x.periodoFin);
    });
  }

  // ───────────── cobro (RF-18, RF-20): también aquí la regla y el cambio van en un solo `update` ─────────────

  /**
   * Pago confirmado por `proveedorId` (lo llama solo `cobro/aplicar.ts`). Período nuevo de un mes calendario desde el
   * instante `ahora` (respuesta RF-18 · P1); con `manual`, desde el más tardío entre `ahora` y el fin vigente (en prueba,
   * `pruebaHasta`). Anota el proveedor, pasa `planProximo` a `planId` y deja la cuenta `activa`, salvo que la haya
   * suspendido el operador: esa suspensión manda (respuesta RF-18 · P3). Devuelve el motivo de la suspensión de la que salió.
   */
  async pagoConfirmado(orgId: string, proveedorId: string, ahora: Date): Promise<{ sus: Suscripcion; salioDe?: MotivoSuspension }> {
    let salioDe: MotivoSuspension | undefined;
    const sus = await this.cambiar(orgId, (x) => {
      const finVigente = Date.parse(x.estado === "prueba" ? x.pruebaHasta : x.periodoFin);
      const inicio = proveedorId === "manual" && finVigente > ahora.getTime() ? new Date(finVigente) : ahora;
      x.periodoInicio = inicio.toISOString();
      x.periodoFin = unMesDespues(inicio).toISOString();
      x.proveedor = proveedorId;
      if (x.planProximo) {
        x.planId = x.planProximo;
        delete x.planProximo;
      }
      if (x.estado === "suspendida" && x.suspendidaPor === "operador") return;
      if (x.estado === "suspendida") salioDe = x.suspendidaPor;
      x.estado = "activa";
      delete x.suspendidaPor;
    });
    return { sus, salioDe };
  }

  /** Pago rechazado: la cuenta queda `pago_pendiente`; una `suspendida` no cambia (respuesta RF-18 · P3). `null` si no cambió */
  async pagoRechazado(orgId: string): Promise<Suscripcion | null> {
    let cambio = false;
    const sus = await this.cambiar(orgId, (x) => {
      if (x.estado === "suspendida") return;
      x.estado = "pago_pendiente";
      cambio = true;
    });
    return cambio ? sus : null;
  }

  /** El plan pedido al contratar (RF-20); si es el plan actual, la suscripción queda sin `planProximo` */
  async fijarPlanProximo(orgId: string, planId: string): Promise<Suscripcion> {
    return this.cambiar(orgId, (x) => {
      if (planId === x.planId) delete x.planProximo;
      else x.planProximo = planId;
    });
  }

  private async cambiar(orgId: string, mutar: (x: Suscripcion) => void): Promise<Suscripcion> {
    const sus = await this.deEmpresa(orgId);
    return this.col(orgId).update(sus.id, (x) => void mutar(x));
  }

  /** Borra la suscripción de la empresa (baja de la empresa) */
  async borrarDeEmpresa(orgId: string): Promise<void> {
    const c = this.col(orgId);
    for (const s of await c.find()) await c.remove(s.id);
  }

  private async buscar(orgId: string): Promise<Suscripcion | undefined> {
    const c = this.col(orgId);
    return (await c.get(idDe(orgId))) ?? (await c.find())[0];
  }
}
