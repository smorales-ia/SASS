/**
 * Suscripción de cada empresa (Spec RF-11). Es la única puerta a la colección por empresa `suscripciones`, que se abre
 * solo con `paraEmpresa` (RF-01): crear cuenta deja la empresa en `prueba` con el plan y los días de las variables
 * `CAPABASE_PLAN_PRUEBA` (`profesional`) y `CAPABASE_DIAS_PRUEBA` (14); una empresa que no tiene suscripción (anterior a
 * este cambio) recibe la suya la primera vez que se lee, contando desde ese momento; la baja de la empresa la borra.
 *
 * Una empresa tiene una sola suscripción: su id sale de la empresa, así dos lecturas a la vez (o dos servidores) que la
 * crean chocan en el mismo id y la segunda lee la que quedó. Leer no escribe el estado: lo cambian las acciones del
 * operador desde la consola (suspender, reactivar, cambiar plan, extender la prueba; RF-16), con los métodos de abajo, y
 * el cobro (otra tarea).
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
