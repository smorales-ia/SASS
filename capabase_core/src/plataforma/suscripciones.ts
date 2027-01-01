/**
 * Suscripción de cada empresa (Spec RF-11). Es la única puerta a la colección por empresa `suscripciones`, que se abre
 * solo con `paraEmpresa` (RF-01): crear cuenta deja la empresa en `prueba` con el plan y los días de las variables
 * `CAPABASE_PLAN_PRUEBA` (`profesional`) y `CAPABASE_DIAS_PRUEBA` (14); una empresa que no tiene suscripción (anterior a
 * este cambio) recibe la suya la primera vez que se lee, contando desde ese momento; la baja de la empresa la borra.
 *
 * Una empresa tiene una sola suscripción: su id sale de la empresa, así dos lecturas a la vez (o dos servidores) que la
 * crean chocan en el mismo id y la segunda lee la que quedó. Leer no escribe el estado: lo cambian las acciones del
 * operador desde la consola (suspender, reactivar, cambiar plan, extender la prueba; RF-16), con los métodos de abajo, y
 * el cobro (pago confirmado desde `cobro/aplicar.ts`, plan pedido al contratar; RF-18, RF-20), la mora
 * (`cobro/morosidad.ts`, RF-23), cambiar, cancelar y reanudar el plan (`cobro/cambios.ts`, RF-24) y el fin de la prueba
 * (`tareas/prueba.ts`, RF-28).
 */
import type { Store } from "../store/store";
import type { IntentoCobro, MotivoSuspension, Suscripcion } from "../types";
import { equalDecimals } from "../util/chile";
import { HttpError } from "../util/misc";

const DIA_MS = 86_400_000;
const DIAS_PRUEBA = 14;
const PLAN_PRUEBA = "profesional";

/** Días de prueba de `CAPABASE_DIAS_PRUEBA`; sin valor o con uno que no es un entero positivo, 14. `GET plans` los entrega */
export function diasPrueba(): number {
  const n = Number((process.env.CAPABASE_DIAS_PRUEBA ?? "").trim());
  return Number.isInteger(n) && n > 0 ? n : DIAS_PRUEBA;
}

/** Plan de prueba de `CAPABASE_PLAN_PRUEBA`; sin valor, `profesional` */
function planPrueba(): string {
  return (process.env.CAPABASE_PLAN_PRUEBA ?? "").trim() || PLAN_PRUEBA;
}

const idDe = (orgId: string) => `sus_${orgId}`;

/** Una cancelación pedida (RF-24) cuyo período ya terminó, con la cuenta aún en curso (`activa` o `pago_pendiente`) */
export function cancelacionVencida(x: Suscripcion, ahora: Date): boolean {
  return !!x.cancelarAlFinal && (x.estado === "activa" || x.estado === "pago_pendiente") && Date.parse(x.periodoFin) <= ahora.getTime();
}

/**
 * La suscripción pagada que la pasarela ya informó cancelada (#63 RF-23 · #65 RF-23 · S2): `suscripcionExternaCancelada`
 * igual a `suscripcionExterna`. Se mira en los datos, sin llamar al proveedor; sin suscripción pagada, `false`.
 */
export function canceladaEnPasarela(x: Suscripcion): boolean {
  return !!x.suscripcionExterna && x.suscripcionExternaCancelada === x.suscripcionExterna;
}

/**
 * La cuenta tiene una suscripción viva en una pasarela (#92 · S1): guardada (`suscripcionExterna`) y que la pasarela no
 * informó cancelada. Un pago manual posterior no la suelta. Es la regla única de `cobro/cambios.ts`, `cobro/baja.ts` y
 * la consola (`cobroAutomaticoActivo`).
 */
export function suscripcionViva(x: Suscripcion): boolean {
  return !!x.suscripcionExterna && !canceladaEnPasarela(x);
}

/**
 * La pasarela de la suscripción guardada (#92 · S2): la que la cobró (`proveedorSuscripcion`, la marca que escribe
 * `pagoConfirmado`), no la del último pago. Sin la marca (suscripciones de antes): el proveedor del intento con esa
 * suscripción; si no lo hay, `proveedor` cuando no es `manual`. Sin nada de eso, o sin suscripción guardada, `undefined`
 * (desconocida): nadie la llama y la baja pide revisión.
 */
export function pasarelaDeSuscripcion(x: Suscripcion): string | undefined {
  if (!x.suscripcionExterna) return undefined;
  if (x.proveedorSuscripcion) return x.proveedorSuscripcion;
  const intento = x.intentos?.find((i) => i.suscripcionExterna === x.suscripcionExterna);
  if (intento) return intento.proveedor;
  const ultimo = x.proveedor ?? "manual";
  return ultimo !== "manual" ? ultimo : undefined;
}

/**
 * La pasarela sigue cobrando sola (#92 · S8): suscripción viva, sin cancelación pedida y la cuenta no está `suspendida
 * (cancelacion)` (al cerrar, la tarea `cobros` ya la canceló en la pasarela). Lo entrega el detalle de la consola.
 */
export function cobroAutomaticoActivo(x: Suscripcion): boolean {
  return suscripcionViva(x) && !x.cancelarAlFinal && !(x.estado === "suspendida" && x.suspendidaPor === "cancelacion");
}

/**
 * Con la pagada cancelada en la pasarela, la cuenta en curso puede volver a contratar (#65 RF-23 · respuesta P1 · S5): en
 * `pago_pendiente` de inmediato; en `activa`, desde `periodoFin` (antes, para no cobrar dos veces, se espera). La usan
 * `subscribe` (`cobro/contratar.ts`) y `GET account` (`volverAContratar`, `plataforma/cuenta.ts`).
 */
export function puedeVolverAContratar(x: Suscripcion, ahora: Date): boolean {
  if (!canceladaEnPasarela(x)) return false;
  return x.estado === "pago_pendiente" || (x.estado === "activa" && ahora.getTime() >= Date.parse(x.periodoFin));
}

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
   * `pruebaHasta`). Anota el proveedor, deja el plan que se pagó y la cuenta `activa`, salvo que la haya suspendido el
   * operador: esa suspensión manda (respuesta RF-18 · P3). Devuelve el motivo de la suspensión de la que salió.
   *
   * El plan (#63 RF-18): sin `pagado` (pago manual), `planProximo` pasa a `planId`; si la pagada es la que la pasarela
   * informó cancelada, la cuenta la suelta (sin `cancelarAlFinal`, `suscripcionExterna` ni `suscripcionExternaCancelada`,
   * #65 RF-23 · S6): el plan que se paga a mano no hereda esa cancelación. Con `pagado` (la suscripción de la
   * pasarela que se pagó y su monto):
   * - si es la suscripción ya pagada, renueva: `planProximo` pasa a `planId` solo si el monto es el precio de ese plan
   *   (`precioDe`, RF-24: el cambio rige cuando se cobra su precio); si no, el plan no cambia;
   * - si no, el intento de ese proveedor con esa suscripción y ese monto (anulado o no) deja su plan, queda `pagado` y su
   *   suscripción pasa a ser la pagada;
   * - si nada calza, la suscripción no cambia en nada y `calzo` es `false`.
   * Con una pasarela cuya suscripción nace al pagar (Lemon Squeezy, RF-44 · S3–S4), el intento se busca por el `intento`
   * que devolvió `iniciar`, solo entre los no pagados (el cobro de una suscripción vieja no calza), y, con `variante`, el intento y la renovación al plan próximo calzan por la variante del plan
   * (`varianteDe`), no por el monto (en USD incluye los impuestos del país); la pagada pasa a ser la que informa la pasarela.
   * Los montos se comparan con `equalDecimals` (RN-05). Si la suscripción cobrada es la que la pasarela informó cancelada
   * (`suscripcionExternaCancelada`), la cuenta queda además con `cancelarAlFinal` (#63 RF-23); si la que se paga es un
   * intento que reemplaza esa pagada cancelada, la cuenta queda sin `cancelarAlFinal` (#65 RF-23 · S6).
   * Un pago de la pasarela que calza anota en `proveedorSuscripcion` qué pasarela cobra la pagada (#92 · S2); se borra
   * solo cuando se suelta la pagada (el pago manual de arriba).
   */
  async pagoConfirmado(
    orgId: string,
    proveedorId: string,
    ahora: Date,
    pagado?: {
      suscripcionExterna: string;
      monto: string;
      precioDe: (planId: string) => string | undefined;
      /** El intento que devolvió `iniciar` (Lemon Squeezy, RF-44): la suscripción nace al pagar y el intento lleva un id propio */
      intento?: string;
      /** La variante pagada y la de cada plan (RF-44): con ella calzan el intento y la renovación, no con el monto */
      variante?: string;
      varianteDe?: (planId: string) => string | undefined;
    },
  ): Promise<{ sus: Suscripcion; salioDe?: MotivoSuspension; calzo: boolean }> {
    let salioDe: MotivoSuspension | undefined;
    let calzo = true;
    const sus = await this.cambiar(orgId, (x) => {
      if (pagado) {
        // con la variante pagada, el plan es el de esa variante; si no, el plan cuyo precio se cobró (RN-05)
        const calzaPlan = (planId: string, monto: string | undefined): boolean => {
          if (pagado.variante !== undefined) return pagado.varianteDe?.(planId) === pagado.variante;
          return !!monto && equalDecimals(monto, pagado.monto);
        };
        const claveIntento = pagado.intento ?? pagado.suscripcionExterna;
        // con `intento` (Lemon Squeezy) solo calza uno aún no pagado: el cobro de una suscripción vieja no vuelve a su plan
        const intento = x.intentos?.find(
          (i) => i.proveedor === proveedorId && i.suscripcionExterna === claveIntento && calzaPlan(i.planId, i.monto) && !(pagado.intento && i.pagado),
        );
        if (x.suscripcionExterna === pagado.suscripcionExterna) {
          if (x.planProximo && calzaPlan(x.planProximo, pagado.precioDe(x.planProximo))) {
            x.planId = x.planProximo;
            delete x.planProximo;
          }
          // la pasarela que la cobra queda anotada también en una suscripción de antes de la marca (#92 · S2)
          x.proveedorSuscripcion = proveedorId;
        } else if (intento) {
          // el plan nuevo no hereda la cancelación de la pagada que la pasarela canceló (#65 RF-23 · S6)
          if (canceladaEnPasarela(x)) delete x.cancelarAlFinal;
          x.planId = intento.planId;
          delete x.planProximo;
          // la suscripción pagada es la que informa la pasarela (con Lemon Squeezy, el id real y no el del intento)
          x.suscripcionExterna = pagado.suscripcionExterna;
          // su pasarela: un pago manual posterior no la cambia (#92 · S2)
          x.proveedorSuscripcion = proveedorId;
          intento.pagado = true;
        } else {
          calzo = false;
          return;
        }
      } else {
        // el plan que se paga a mano tampoco hereda la cancelación: suelta la pagada que la pasarela canceló (#65 RF-23 · S6)
        if (canceladaEnPasarela(x)) {
          delete x.cancelarAlFinal;
          delete x.suscripcionExterna;
          delete x.suscripcionExternaCancelada;
          delete x.proveedorSuscripcion;
        }
        if (x.planProximo) {
          x.planId = x.planProximo;
          delete x.planProximo;
        }
      }
      const finVigente = Date.parse(x.estado === "prueba" ? x.pruebaHasta : x.periodoFin);
      const inicio = proveedorId === "manual" && finVigente > ahora.getTime() ? new Date(finVigente) : ahora;
      x.periodoInicio = inicio.toISOString();
      x.periodoFin = unMesDespues(inicio).toISOString();
      x.proveedor = proveedorId;
      if (x.estado === "suspendida" && x.suspendidaPor === "operador") return;
      if (x.estado === "suspendida") salioDe = x.suspendidaPor;
      x.estado = "activa";
      delete x.suspendidaPor;
      // sale de la mora (RF-23)
      delete x.morosaDesde;
      delete x.motivoMora;
      // un cobro de la suscripción que la pasarela ya informó cancelada: el acceso sigue hasta el nuevo `periodoFin` y la
      // tarea `cobros` cierra la cuenta (#63 RF-23 · C13, respuesta P4); un pago de otra suscripción no la marca y uno
      // manual ya la soltó arriba (#65 RF-23 · S6)
      if (pagado && pagado.suscripcionExterna === x.suscripcionExterna && x.suscripcionExternaCancelada === x.suscripcionExterna) x.cancelarAlFinal = true;
    });
    return { sus, salioDe, calzo };
  }

  // ───────────── intentos de cobro (RF-21): los anota y los marca solo `cobro/contratar.ts` ─────────────

  /** Suma el intento de la suscripción que la pasarela acaba de crear */
  async anotarIntento(orgId: string, intento: IntentoCobro): Promise<Suscripcion> {
    return this.cambiar(orgId, (x) => void (x.intentos = [...(x.intentos ?? []), intento]));
  }

  /** Marca `anulado` el intento de ese proveedor y esa suscripción de la pasarela; el resto de la suscripción no cambia */
  async marcarAnulado(orgId: string, proveedorId: string, suscripcionExterna: string): Promise<Suscripcion> {
    return this.cambiar(orgId, (x) => {
      for (const i of x.intentos ?? []) if (i.proveedor === proveedorId && i.suscripcionExterna === suscripcionExterna) i.anulado = true;
    });
  }

  /**
   * La pasarela informó cancelada la suscripción `suscripcionExterna` (#63 RF-23; lo llama solo `cobro/aplicar.ts`). Solo si
   * es la suscripción pagada de la cuenta: queda en `suscripcionExternaCancelada`, en cualquier estado, y una cuenta
   * `activa` sin cancelación pendiente pasa a `cancelarAlFinal` con el mismo período (el acceso sigue hasta `periodoFin`,
   * RF-24). Estado, plan, período, mora y motivo no cambian. Si no es la pagada (un intento abandonado, otra suscripción) o
   * la cuenta no tiene una guardada, nada cambia. Todo en un solo `update`.
   */
  async canceladaEnProveedor(orgId: string, suscripcionExterna: string): Promise<Suscripcion> {
    return this.cambiar(orgId, (x) => {
      if (!x.suscripcionExterna || x.suscripcionExterna !== suscripcionExterna) return;
      x.suscripcionExternaCancelada = suscripcionExterna;
      if (x.estado === "activa" && !x.cancelarAlFinal) x.cancelarAlFinal = true;
    });
  }

  // ───────────── mora (RF-23): la regla va dentro del `update`, así un pago que llega entre medio gana ─────────────

  /**
   * Entra en mora: si `puede` acepta la suscripción tal como está al escribir, queda `pago_pendiente` con `morosaDesde`
   * (`ahora`) y `motivoMora`. Quien llama dice desde qué estado se entra (`cobro/morosidad.ts`). `null` si no cambió.
   */
  async entrarEnMora(orgId: string, motivo: string, ahora: Date, puede: (x: Suscripcion) => boolean): Promise<Suscripcion | null> {
    let cambio = false;
    const sus = await this.cambiar(orgId, (x) => {
      if (!puede(x)) return;
      x.estado = "pago_pendiente";
      x.morosaDesde = ahora.toISOString();
      x.motivoMora = motivo;
      cambio = true;
    });
    return cambio ? sus : null;
  }

  /** Suspende por impago solo si la cuenta sigue en `pago_pendiente`; `null` si no cambió. `morosaDesde` queda hasta el pago */
  async suspenderPorImpago(orgId: string): Promise<Suscripcion | null> {
    let cambio = false;
    const sus = await this.cambiar(orgId, (x) => {
      if (x.estado !== "pago_pendiente") return;
      x.estado = "suspendida";
      x.suspendidaPor = "impago";
      cambio = true;
    });
    return cambio ? sus : null;
  }

  // ───────────── fin de la prueba (RF-11, RF-28): lo llama solo `tareas/prueba.ts`, el único cierre de prueba ─────────────

  /**
   * Cierra la prueba vencida: solo si la cuenta sigue en `prueba` y `pruebaHasta` ≤ `ahora` al escribir, queda
   * `suspendida (fin_prueba)`. Devuelve si cambió.
   */
  async cerrarPrueba(orgId: string, ahora: Date): Promise<boolean> {
    let cambio = false;
    await this.cambiar(orgId, (x) => {
      if (x.estado !== "prueba" || !(Date.parse(x.pruebaHasta) <= ahora.getTime())) return;
      x.estado = "suspendida";
      x.suspendidaPor = "fin_prueba";
      cambio = true;
    });
    return cambio;
  }

  // ───────────── plan próximo y cancelación (RF-20, RF-24): `exigir` es la regla de quien llama, dentro del `update` ─────────────

  /** El plan pedido al contratar o al cambiar de plan; si es el plan actual, la suscripción queda sin `planProximo` */
  async fijarPlanProximo(orgId: string, planId: string, exigir?: (x: Suscripcion) => void): Promise<Suscripcion> {
    return this.cambiar(orgId, (x) => {
      exigir?.(x);
      if (planId === x.planId) delete x.planProximo;
      else x.planProximo = planId;
    });
  }

  /** Marca la cancelación al final del período; estado y período no cambian */
  async marcarCancelacion(orgId: string, exigir: (x: Suscripcion) => void): Promise<Suscripcion> {
    return this.cambiar(orgId, (x) => {
      exigir(x);
      x.cancelarAlFinal = true;
    });
  }

  /** Deshace la cancelación pedida */
  async deshacerCancelacion(orgId: string, exigir: (x: Suscripcion) => void): Promise<Suscripcion> {
    return this.cambiar(orgId, (x) => {
      exigir(x);
      delete x.cancelarAlFinal;
    });
  }

  /**
   * Cierra una cancelación vencida: solo si la cuenta sigue `activa` o `pago_pendiente`, con `cancelarAlFinal` y
   * `periodoFin` ≤ `ahora`. Queda `suspendida (cancelacion)` sin cancelación, plan próximo ni mora. Devuelve el `periodoFin`
   * cerrado, o `null` si no cambió.
   */
  async cerrarCancelacion(orgId: string, ahora: Date): Promise<{ sus: Suscripcion; periodoFin: string } | null> {
    let periodoFin = null as string | null; // lo fija el `update`
    const sus = await this.cambiar(orgId, (x) => {
      if (!cancelacionVencida(x, ahora)) return;
      periodoFin = x.periodoFin;
      x.estado = "suspendida";
      x.suspendidaPor = "cancelacion";
      delete x.cancelarAlFinal;
      delete x.planProximo;
      delete x.morosaDesde;
      delete x.motivoMora;
    });
    return periodoFin === null ? null : { sus, periodoFin };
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
