/**
 * Batería de contrato de los adaptadores de pasarela (Spec RF-18): seis casos que todo `ProveedorCobro` que no es el
 * manual debe pasar antes de enchufarse (Mercado Pago, Flow, Lemon Squeezy). Es código de pruebas: solo lo importan los
 * archivos de `capabase_core/test/`, nunca el código de producción, y vitest no lo recoge como prueba propia.
 *
 * Cada caso corre con `globalThis.fetch` cambiado por el simulador del arnés (que anota cada petición en `peticiones`,
 * vaciada antes del caso) y al terminar vuelve el `fetch` anterior. `correr()` rechaza si el adaptador no cumple. Un
 * adaptador que declara `sinReanudar` (Flow, RF-43 · P0) queda exento de la petición de reanudar, pero su `reanudar` debe
 * rechazar con status 409 sin peticiones. La moneda del arnés (`moneda`, RF-44 · respuesta P0) dice qué montos se exigen.
 * `probarContrato(titulo, arnes)` registra un `describe` con un `it` por caso.
 */
import { describe, it } from "vitest";
import type { Org, Plan, Suscripcion } from "../types";
import { equalDecimals } from "../util/chile";
import { conIva } from "./iva";
import type { EventoCobro, NotificacionCobro, ProveedorCobro } from "./proveedor";

/**
 * Una petición: método y URL (en lo esperado, `url` es una parte de la URL) y, si la petición pide un monto, ese monto en
 * texto canónico (RF-57: el arnés lo anota desde el cuerpo que manda el adaptador)
 */
export interface PeticionCobro {
  metodo: string;
  url: string;
  monto?: string;
}

/** Lo que trae quien prueba un adaptador: el adaptador armado sobre el simulador y los datos de ejemplo */
export interface ArnesContrato {
  /**
   * La moneda del adaptador (RF-44 · respuesta P0); sin ella, `CLP`. En `CLP` se exige lo de RF-57 (pedir el total con
   * IVA al contratar y al cambiar, y un pago en CLP canónico); en `USD`, un pago en USD con punto y dos decimales, sin
   * pedir el total con IVA (la pasarela cobra el precio de su propio producto)
   */
  moneda?: "CLP" | "USD";
  adaptador: ProveedorCobro;
  org: Org;
  /** Un plan con precio */
  plan: Plan;
  suscripcion: Suscripcion;
  /** El simulador del proveedor: lo que es `globalThis.fetch` durante cada caso */
  fetch: typeof fetch;
  /** Las peticiones que el simulador anota */
  peticiones: PeticionCobro[];
  /** `devolucion`: la notificación de un pago ya cobrado que se devolvió o se desconoció (#63 RF-23) */
  notificaciones: { valida: NotificacionCobro; firmaInvalida: NotificacionCobro; rechazo: NotificacionCobro; devolucion: NotificacionCobro };
  /**
   * Una parte de la URL de un intento de contratar que la empresa abandonó sin pagar (#63 RF-24): cambiar, cancelar y
   * reanudar nunca piden algo con ella
   */
  intentoAbandonado: string;
  /** El pago que el simulador informa para la notificación válida, con la suscripción de la pasarela que se pagó */
  pagoInformado: { idExterno: string; monto: string; suscripcionExterna: string };
  /** Un pago que el simulador informa a `sincronizar` sin haberlo notificado, con su suscripción */
  pagoPerdido: { idExterno: string; monto: string; suscripcionExterna: string };
  esperadas: { cambiarPlan: PeticionCobro; cancelar: PeticionCobro; reanudar: PeticionCobro };
  /** Aplica eventos con el aplicador del motor sobre un store en memoria */
  aplicar(eventos: EventoCobro[]): Promise<void>;
  /** Cuántos cobros tiene la empresa en ese store */
  contarCobros(): Promise<number>;
}

export interface CasoContrato {
  nombre: string;
  correr(): Promise<void>;
}

/** CLP en texto canónico sin decimales ni separadores (RN-05) */
const MONTO_CLP = /^[1-9][0-9]*$/;
/** USD con punto y dos decimales (RF-44 · respuesta P0) */
const MONTO_USD = /^(?:0|[1-9][0-9]*)\.[0-9]{2}$/;

function exigir(cumple: unknown, falla: string): asserts cumple {
  if (!cumple) throw new Error(`El adaptador no cumple el contrato: ${falla}`);
}

type PagoConfirmado = Extract<EventoCobro, { tipo: "pago_confirmado" }>;
const confirmados = (l: EventoCobro[]) => (Array.isArray(l) ? l : []).filter((e): e is PagoConfirmado => e?.tipo === "pago_confirmado");

/** Los seis casos, en su orden */
export function casosContrato(arnes: ArnesContrato): CasoContrato[] {
  const a = arnes.adaptador;
  const enUsd = arnes.moneda === "USD";
  const conSimulador = (fn: () => Promise<void>) => async () => {
    const anterior = globalThis.fetch;
    arnes.peticiones.length = 0;
    globalThis.fetch = arnes.fetch;
    try {
      await fn();
    } finally {
      globalThis.fetch = anterior;
    }
  };
  const caso = (nombre: string, fn: () => Promise<void>): CasoContrato => ({ nombre, correr: conSimulador(fn) });
  const hizo = (esperada: PeticionCobro) => arnes.peticiones.some((p) => p.metodo.toUpperCase() === esperada.metodo.toUpperCase() && p.url.includes(esperada.url));
  // RF-57: al contratar y al cambiar de plan se pide el total con IVA del precio neto del plan, nunca el neto
  const pidioTotal = () => {
    const total = conIva(arnes.plan.precioMensual).total;
    return arnes.peticiones.some((p) => p.monto !== undefined && equalDecimals(p.monto, total));
  };

  return [
    caso("contratar redirige", async () => {
      const r = await a.iniciar(arnes.org, arnes.plan);
      exigir(r?.tipo === "redirigir", "iniciar con un plan con precio debe redirigir a la pasarela");
      exigir(typeof r.url === "string" && r.url.startsWith("https://"), "la URL de pago debe empezar con https://");
      exigir(typeof r.idExterno === "string" && r.idExterno.trim() !== "", "iniciar debe informar el id de la suscripción creada (idExterno)");
      if (!enUsd) exigir(pidioTotal(), "iniciar debe pedir al proveedor el total con IVA del plan");
    }),
    caso("firma inválida se rechaza sin efectos", async () => {
      let error: unknown;
      let eventos: EventoCobro[] | undefined;
      try {
        eventos = await a.procesarNotificacion(arnes.notificaciones.firmaInvalida);
      } catch (e) {
        error = e;
      }
      exigir(eventos === undefined && (error as { status?: unknown })?.status === 401, "una firma inválida debe rechazarse con status 401");
      exigir(arnes.peticiones.length === 0, "una firma inválida no debe consultar al proveedor");
    }),
    caso("notificación válida se confirma consultando y se aplica una vez", async () => {
      const antes = await arnes.contarCobros();
      const primera = await a.procesarNotificacion(arnes.notificaciones.valida);
      exigir(arnes.peticiones.length > 0, "la notificación debe confirmarse consultando al proveedor");
      const pago = confirmados(primera)[0];
      exigir(pago, "la notificación válida debe devolver un pago_confirmado");
      if (enUsd) exigir(pago.moneda === "USD" && MONTO_USD.test(pago.monto), "el monto debe ser USD con punto y dos decimales");
      else exigir(pago.moneda === "CLP" && MONTO_CLP.test(pago.monto), "el monto debe ser CLP en texto canónico");
      exigir(equalDecimals(pago.monto, arnes.pagoInformado.monto), "el monto debe ser el que informó el proveedor");
      exigir(pago.suscripcionExterna === arnes.pagoInformado.suscripcionExterna, "el pago confirmado debe decir qué suscripción se pagó (suscripcionExterna)");
      const segunda = await a.procesarNotificacion(arnes.notificaciones.valida);
      await arnes.aplicar(primera);
      await arnes.aplicar(segunda);
      exigir((await arnes.contarCobros()) === antes + 1, "la misma notificación aplicada dos veces debe dejar un solo cobro");
    }),
    caso("rechazo produce pago_rechazado", async () => {
      const eventos = await a.procesarNotificacion(arnes.notificaciones.rechazo);
      exigir(Array.isArray(eventos) && eventos.some((e) => e?.tipo === "pago_rechazado"), "un pago rechazado debe devolver pago_rechazado");
      const devolucion = await a.procesarNotificacion(arnes.notificaciones.devolucion);
      exigir(
        Array.isArray(devolucion) && devolucion.some((e) => e?.tipo === "pago_rechazado" && e.devuelto === true),
        "la devolución de un pago debe devolver pago_rechazado con devuelto",
      );
    }),
    caso("cambiar, cancelar y reanudar llaman al proveedor", async () => {
      const pasos: Array<[keyof ArnesContrato["esperadas"], () => Promise<void>]> = [
        ["cambiarPlan", () => a.cambiarPlan(arnes.suscripcion, arnes.plan)],
        ["cancelar", () => a.cancelar(arnes.suscripcion)],
        ["reanudar", () => a.reanudar(arnes.suscripcion)],
      ];
      for (const [metodo, llamar] of pasos) {
        arnes.peticiones.length = 0;
        // exención (RF-43 · P0): quien declara que no puede reanudar rechaza con 409 sin pedir nada al proveedor
        if (metodo === "reanudar" && a.sinReanudar === true) {
          let error: unknown;
          let resolvio = false;
          try {
            await llamar();
            resolvio = true;
          } catch (e) {
            error = e;
          }
          exigir(!resolvio && (error as { status?: unknown })?.status === 409, "reanudar de un adaptador con sinReanudar debe rechazar con status 409");
          exigir(arnes.peticiones.length === 0, "reanudar de un adaptador con sinReanudar no debe pedir nada al proveedor");
          continue;
        }
        let error: unknown;
        let fallo = false;
        try {
          await llamar();
        } catch (e) {
          fallo = true;
          error = e;
        }
        // todas las peticiones de la acción, no solo la primera
        exigir(!arnes.peticiones.some((p) => p.url.includes(arnes.intentoAbandonado)), `${metodo} no debe actuar sobre un intento abandonado`);
        // una acción que rechaza sin pedir nada no hizo su petición: se dice eso, no el error del adaptador
        exigir(hizo(arnes.esperadas[metodo]), `${metodo} debe hacer su petición al proveedor`);
        if (fallo) throw error;
        if (metodo === "cambiarPlan" && !enUsd) exigir(pidioTotal(), "cambiarPlan debe pedir al proveedor el total con IVA del plan");
      }
    }),
    caso("sincronizar recupera un pago perdido", async () => {
      const eventos = await a.sincronizar(arnes.suscripcion);
      const perdido = arnes.pagoPerdido;
      exigir(
        confirmados(eventos).some((e) => e.idExterno === perdido.idExterno && equalDecimals(e.monto, perdido.monto) && e.suscripcionExterna === perdido.suscripcionExterna),
        "sincronizar debe devolver el pago que el proveedor informa, con la suscripción que se pagó",
      );
    }),
  ];
}

/** Registra la batería en vitest: un `describe` con el título y un `it` por caso */
export function probarContrato(titulo: string, arnes: ArnesContrato): void {
  describe(titulo, () => {
    for (const c of casosContrato(arnes)) it(c.nombre, () => c.correr());
  });
}
