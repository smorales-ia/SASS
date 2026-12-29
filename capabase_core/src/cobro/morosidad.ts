/**
 * Morosidad (Spec RF-23 · RF-11 · RF-13 · RF-18 · RF-30 · RN-02 · RN-09 · respuestas RF-23 · P1–P5, RF-18 · P3 y P4,
 * INT-1 · P3) y las dos tareas diarias del cobro, `cobros` y `morosidad` (funciones del núcleo con `ahora` como
 * parámetro; el endpoint, el candado y la corrida al arrancar son de RF-28).
 *
 * - Entrar en mora: la cuenta pasa a `pago_pendiente` con `morosaDesde` y `motivoMora` (un rechazo aplicado en
 *   `cobro/aplicar.ts`, desde `activa` o `prueba`; o un período manual vencido, desde `activa`) y los admins reciben
 *   `pago_fallido`, el aviso del día 0. Ya en mora, otro rechazo no cambia nada.
 * - Tarea `morosidad`: `pago_fallido` los días 3 y 7 desde `morosaDesde` (una vez cada uno: la clave del aviso lleva el
 *   día) y, al cumplirse `CAPABASE_DIAS_GRACIA` días (10 si falta o no es un entero positivo) sin pago, `suspendida
 *   (impago)` con su `cuenta_suspendida` («falta de pago»), con período `morosaDesde`: una mora nueva vuelve a avisar.
 * - Tarea `cobros`, empresa por empresa (un error en una no detiene a las demás y queda en `console.error`): primero
 *   cierra la cancelación vencida (`cobro/cambios.ts`, RF-24); después, con cobro manual (el `proveedor` de la
 *   suscripción es `manual` o falta), abre la mora de una cuenta `activa` cuyo `periodoFin` ya pasó; y, si el proveedor
 *   elegido no es `manual`, sincroniza las cuentas `activa`, `pago_pendiente`, en `prueba` con plan próximo,
 *   `suspendida (impago)` (#63) o `suspendida (fin_prueba | cancelacion)` con un intento sin pagar ni anular (#91). Corre
 *   antes que la tarea `prueba`: un pago del último día de prueba deja la cuenta activa sin pasar por suspendida. Tras
 *   sincronizar, una cuenta `activa` que cobra la pasarela elegida, sin cancelación pedida y con `periodoFin` vencido hace
 *   más de `DIAS_ESPERA_PASARELA` días entra en mora (`pago_fallido` del día 0) y avisa a los operadores
 *   (`operador_cobro_vencido`, #92); si la sincronización falla, no.
 * - Sincronizar una empresa es una sola función, la de la tarea y la de `POST plataforma/orgs/:id/sync`: lo que devuelve
 *   el `sincronizar` del proveedor elegido se aplica en el punto único (`app.cobro.aplicar`); si el proveedor falla, 502.
 *
 * Los días son períodos completos de 24 h desde `morosaDesde`; la fecha límite del aviso es el día de `morosaDesde` más
 * los días de gracia en America/Santiago («20 de diciembre de 2026»).
 */
import type { Avisos } from "../avisos/avisos";
import { PANTALLA_PLAN, enlaceApp } from "../plataforma/acciones";
import { planPorId } from "../plataforma/planes";
import { type Suscripciones, cancelacionVencida } from "../plataforma/suscripciones";
import type { Store } from "../store/store";
import type { Cobro, Org, Suscripcion } from "../types";
import { formatDateLong, santiagoDay } from "../util/chile";
import { HttpError } from "../util/misc";
import { cerrarCancelacionVencida } from "./cambios";
import type { EventoCobro, ProveedorCobro } from "./proveedor";

type Env = Record<string, string | undefined>;

const DIA_MS = 86_400_000;
const DIAS_GRACIA = 10;
/** Días de la mora con aviso `pago_fallido` (el 0 sale al entrar), del mayor al menor */
const DIAS_AVISO = [7, 3];
/** `{motivo}` del `pago_fallido` de un período manual vencido (respuesta RF-23 · P2) */
export const MOTIVO_MANUAL = "no recibimos el pago del período";
/**
 * `{motivo}` del `pago_fallido` y `motivoMora` de una devolución o un contracargo (#63, respuesta RF-23 · P2). Es el único
 * lugar del núcleo con este texto: el adaptador de Mercado Pago y `cobro/aplicar.ts` lo toman de aquí
 */
export const MOTIVO_DEVUELTO = "el pago fue devuelto o desconocido";
/**
 * Días que se espera, tras `periodoFin`, el pago de una cuenta que cobra una pasarela antes de dejarla en mora (#92 · S5):
 * la pasarela hace sus reintentos de cobro en ese plazo y un pago que llega dentro de él no abre una mora falsa
 */
export const DIAS_ESPERA_PASARELA = 12;
/** `{motivo}` del `cuenta_suspendida` por impago (respuesta RF-23 · P1) */
const MOTIVO_IMPAGO = "falta de pago";
/** El 502 de sincronizar cuando el proveedor falla: nunca lleva su mensaje */
export const PROVEEDOR_CAIDO = "No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos.";

/** Lo que las tareas usan de `app.cobro`: el proveedor elegido y el punto único que aplica los eventos */
export interface CobroTareas {
  readonly proveedor: ProveedorCobro;
  aplicar(proveedorId: string, eventos: EventoCobro[]): Promise<number>;
}

/** Lo que necesita entrar en mora (también desde `cobro/aplicar.ts`) */
export interface DepsMora {
  store: Store;
  suscripciones: Pick<Suscripciones, "entrarEnMora">;
  avisos: Pick<Avisos, "emitir">;
}

/** Lo que reciben las tareas: los del motor (`app.store`, `app.suscripciones`, `app.avisos`, `app.cobro`) */
export interface DepsMorosidad {
  store: Store;
  suscripciones: Suscripciones;
  avisos: Pick<Avisos, "emitir">;
  cobro: CobroTareas;
}

/** Días de gracia de `CAPABASE_DIAS_GRACIA`; sin valor o con uno que no es un entero positivo, 10 */
export function diasGracia(env: Env = process.env): number {
  const n = Number((env.CAPABASE_DIAS_GRACIA ?? "").trim());
  return Number.isInteger(n) && n > 0 ? n : DIAS_GRACIA;
}

const mensaje = (e: unknown) => (e instanceof Error ? e.message : String(e));
const orgs = (store: Store) => store.collection<Org>("orgs").find();

/** `pago_fallido` del día `dia` de la mora: `{plan}` = el plan próximo si lo hay (respuesta INT-1 · P3) */
async function avisarMora(deps: Pick<DepsMora, "store" | "avisos">, org: Org, sus: Suscripcion, dia: number): Promise<void> {
  const desde = sus.morosaDesde ?? "";
  const plan = await planPorId(deps.store, sus.planProximo ?? sus.planId);
  const limite = new Date(Date.parse(desde) + diasGracia() * DIA_MS);
  await deps.avisos.emitir("pago_fallido", {
    orgId: org.id,
    // la clave del aviso lleva la mora y el día: cada día avisa una vez por mora
    periodo: `${desde}:dia${dia}`,
    plan: plan?.nombre,
    empresa: org.name,
    motivo: sus.motivoMora,
    enlace: enlaceApp(PANTALLA_PLAN),
    fecha: formatDateLong(santiagoDay(limite)),
  });
}

/** Entra en mora si `puede` acepta la suscripción al escribir, y avisa el día 0. `null` si no cambió */
async function entrarEnMora(deps: DepsMora, org: Org, motivo: string, ahora: Date, puede: (x: Suscripcion) => boolean): Promise<Suscripcion | null> {
  const sus = await deps.suscripciones.entrarEnMora(org.id, motivo, ahora, puede);
  if (sus) await avisarMora(deps, org, sus, 0);
  return sus;
}

/** Un día `AAAA-MM-DD` */
const DIA = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

/** Si la empresa tiene un cobro `pagado` de un día posterior a `fecha` (por día, los 10 primeros caracteres de `Cobro.fecha`) */
async function pagoPosterior(store: Store, orgId: string, fecha: string): Promise<boolean> {
  const pagados = await store.paraEmpresa(orgId).collection<Cobro>("cobros").find((c) => c.estado === "pagado");
  return pagados.some((c) => typeof c.fecha === "string" && c.fecha.slice(0, 10) > fecha);
}

/**
 * Si un rechazo es de otra suscripción (#91): el evento informa la suya, la cuenta tiene una pagada y no son la misma.
 * Sin suscripción en el evento o en la cuenta no hay con qué comparar y rige la regla de siempre
 */
export const deOtraSuscripcion = (x: Pick<Suscripcion, "suscripcionExterna">, suscripcionExterna?: string): boolean =>
  !!suscripcionExterna && !!x.suscripcionExterna && x.suscripcionExterna !== suscripcionExterna;

/**
 * Un `pago_rechazado` (lo llama solo `cobro/aplicar.ts`): desde `activa` o `prueba` entra en mora con el motivo del
 * rechazo; ya en mora o `suspendida` (cualquier motivo), nada cambia ni se avisa (respuesta RF-18 · P3). Un rechazo con
 * `fecha` (día `AAAA-MM-DD`) anterior a un pago ya cobrado tampoco cambia nada (mora falsa, #63 RF-23): el mismo día o
 * después, sin `fecha` o sin pagos, se aplica. El rechazo de otra suscripción que la pagada (`suscripcionExterna`, #91)
 * tampoco cambia nada. `null` si no cambió
 */
export async function moraPorRechazo(deps: DepsMora, org: Org, motivo: string, ahora: Date, fecha?: string, suscripcionExterna?: string): Promise<Suscripcion | null> {
  if (fecha && DIA.test(fecha) && (await pagoPosterior(deps.store, org.id, fecha))) return null;
  return entrarEnMora(deps, org, motivo, ahora, (x) => (x.estado === "activa" || x.estado === "prueba") && !deOtraSuscripcion(x, suscripcionExterna));
}

/** Cobro manual con el período vencido: cuenta `activa`, `proveedor` `manual` o sin valor (RN-09) y `periodoFin` ≤ `ahora` */
const manualVencido = (x: Suscripcion, ahora: Date) => x.estado === "activa" && (x.proveedor ?? "manual") === "manual" && Date.parse(x.periodoFin) <= ahora.getTime();

/**
 * Cobro por la pasarela elegida con el período vencido hace más de `DIAS_ESPERA_PASARELA` días (#92 · S4–S5): cuenta
 * `activa` sin cancelación pedida, `proveedor` = `proveedorId` (no `manual`) y `periodoFin` + 12 × 24 h < `ahora` (a las
 * 12 × 24 h exactas no cambia)
 */
const pasarelaVencida = (x: Suscripcion, ahora: Date, proveedorId: string) =>
  x.estado === "activa" &&
  !x.cancelarAlFinal &&
  proveedorId !== "manual" &&
  x.proveedor === proveedorId &&
  Date.parse(x.periodoFin) + DIAS_ESPERA_PASARELA * DIA_MS < ahora.getTime();

/** Un intento de cobro que no se pagó ni se anuló (#91 · S1), sin mirar su proveedor */
const intentoPendiente = (x: Suscripcion) => (x.intentos ?? []).some((i) => !i.pagado && !i.anulado);

/**
 * Lo que la tarea `cobros` sincroniza: `activa`, `pago_pendiente`, `prueba` con plan próximo y `suspendida (impago)`, que
 * así recupera un pago que el proveedor cobró (#63 RF-23), y `suspendida (fin_prueba | cancelacion)` con un intento sin
 * pagar ni anular, que así recupera el pago que llegó tras el fin de la prueba o de la cancelación (#91); nunca la
 * `suspendida (operador)`, otra suspendida sin intento pendiente ni una `prueba` sin plan próximo
 */
const seSincroniza = (x: Suscripcion) =>
  x.estado === "activa" ||
  x.estado === "pago_pendiente" ||
  (x.estado === "prueba" && !!x.planProximo) ||
  (x.estado === "suspendida" && x.suspendidaPor === "impago") ||
  (x.estado === "suspendida" && (x.suspendidaPor === "fin_prueba" || x.suspendidaPor === "cancelacion") && intentoPendiente(x));

/**
 * Sincroniza una empresa con el proveedor elegido (tarea `cobros` y `POST plataforma/orgs/:id/sync`): aplica lo que
 * devuelve su `sincronizar` y dice cuántos eventos fueron nuevos. Con `manual`, `null` (no hay a quién consultar). Si el
 * proveedor falla, `HttpError(502)` sin cambios; su mensaje va solo al log.
 */
export async function sincronizarEmpresa(cobro: CobroTareas, sus: Suscripcion): Promise<{ proveedor: string; nuevos: number } | null> {
  const p = cobro.proveedor;
  if (p.id === "manual") return null;
  let eventos: EventoCobro[];
  try {
    eventos = await p.sincronizar(sus);
  } catch (e) {
    console.error(`[capabase] ${p.id} falló al sincronizar la empresa ${sus.orgId}: ${mensaje(e)}`);
    throw new HttpError(502, PROVEEDOR_CAIDO);
  }
  // los pagos confirmados primero (orden estable para el resto): la regla de la mora falsa ve el pago del mismo lote que
  // llega después de un rechazo o una devolución anteriores (#63 RF-23)
  const orden = [...eventos].sort((a, b) => Number(b.tipo === "pago_confirmado") - Number(a.tipo === "pago_confirmado"));
  return { proveedor: p.id, nuevos: await cobro.aplicar(p.id, orden) };
}

/** Tarea diaria `morosidad`: avisos de los días 3 y 7 y suspensión por impago al cumplirse los días de gracia */
export async function morosidad(deps: Pick<DepsMorosidad, "store" | "suscripciones" | "avisos">, ahora: Date): Promise<{ suspendidas: number; errores: number }> {
  const gracia = diasGracia();
  const r = { suspendidas: 0, errores: 0 };
  for (const org of await orgs(deps.store)) {
    try {
      const sus = await deps.suscripciones.deEmpresa(org.id);
      const desde = Date.parse(sus.morosaDesde ?? "");
      if (sus.estado !== "pago_pendiente" || Number.isNaN(desde)) continue;
      const dias = (ahora.getTime() - desde) / DIA_MS;
      if (dias >= gracia) {
        const suspendida = await deps.suscripciones.suspenderPorImpago(org.id);
        if (!suspendida) continue; // un pago llegó entre medio: gana el pago
        r.suspendidas += 1;
        await deps.avisos.emitir("cuenta_suspendida", { orgId: org.id, periodo: sus.morosaDesde, empresa: org.name, motivo: MOTIVO_IMPAGO, enlace: enlaceApp(PANTALLA_PLAN) });
        continue;
      }
      const dia = DIAS_AVISO.find((d) => dias >= d);
      if (dia !== undefined) await avisarMora(deps, org, sus, dia);
    } catch (e) {
      r.errores += 1;
      console.error(`[capabase] tarea morosidad: la empresa ${org.id} falló: ${mensaje(e)}`);
    }
  }
  return r;
}

/** Tarea diaria `cobros`: cierre de las cancelaciones vencidas, mora del período manual vencido y sincronización */
export async function cobros(deps: DepsMorosidad, ahora: Date): Promise<{ cerradas: number; enMora: number; sincronizadas: number; errores: number }> {
  const r = { cerradas: 0, enMora: 0, sincronizadas: 0, errores: 0 };
  const fallo = (paso: string, org: Org, e: unknown) => {
    r.errores += 1;
    console.error(`[capabase] tarea cobros (${paso}): la empresa ${org.id} falló: ${mensaje(e)}`);
  };
  for (const org of await orgs(deps.store)) {
    let sus: Suscripcion;
    try {
      sus = await deps.suscripciones.deEmpresa(org.id);
      // 1. la cancelación vencida se cierra antes que todo: una cuenta cancelada no entra en mora (RF-24)
      if (cancelacionVencida(sus, ahora)) {
        if (await cerrarCancelacionVencida(deps, org, sus, ahora)) r.cerradas += 1;
        continue;
      }
    } catch (e) {
      fallo("cancelación", org, e); // queda igual y sin aviso: se reintenta en la próxima corrida
      continue;
    }
    // 2. cobro manual con el período vencido: entra en mora con su motivo
    if (manualVencido(sus, ahora)) {
      try {
        const enMora = await entrarEnMora(deps, org, MOTIVO_MANUAL, ahora, (x) => manualVencido(x, ahora));
        if (enMora) {
          sus = enMora;
          r.enMora += 1;
        }
      } catch (e) {
        fallo("mora", org, e);
      }
    }
    // 3. sincronizar con el proveedor elegido
    const elegido = deps.cobro.proveedor.id;
    if (elegido === "manual" || !seSincroniza(sus)) continue;
    try {
      await sincronizarEmpresa(deps.cobro, sus);
      r.sincronizadas += 1;
    } catch (e) {
      fallo("sincronizar", org, e); // sin sincronizar no hay mora: se reintenta en la próxima corrida
      continue;
    }
    // 4. cobro por la pasarela sin pago tras la espera (#92 · S4–S5): la regla se mira otra vez al escribir, así el
    // pago que trajo la sincronización (otro `periodoFin`) gana
    if (!pasarelaVencida(sus, ahora, elegido)) continue;
    try {
      const enMora = await entrarEnMora(deps, org, MOTIVO_MANUAL, ahora, (x) => pasarelaVencida(x, ahora, elegido));
      if (enMora) {
        r.enMora += 1;
        await avisarCobroVencido(deps, org, enMora);
      }
    } catch (e) {
      fallo("mora", org, e);
    }
  }
  return r;
}

/**
 * `operador_cobro_vencido` a los operadores (#92 · S7): un aviso por entrada en mora (período = `morosaDesde`), `{fecha}`
 * = el día de `periodoFin` en America/Santiago. Un correo caído no cambia la mora ya abierta
 */
async function avisarCobroVencido(deps: Pick<DepsMora, "avisos">, org: Org, sus: Suscripcion): Promise<void> {
  try {
    await deps.avisos.emitir("operador_cobro_vencido", { orgId: org.id, periodo: sus.morosaDesde, empresa: org.name, fecha: formatDateLong(santiagoDay(sus.periodoFin)), enlace: enlaceApp("/plataforma") });
  } catch (e) {
    console.error(`[capabase] no se pudo avisar a los operadores el cobro vencido de ${org.id}: ${mensaje(e)}`);
  }
}
