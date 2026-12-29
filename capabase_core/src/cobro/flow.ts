/**
 * Adaptador de cobro Flow (Spec RF-43 · RF-18 · RF-24 · RN-05 · RF-57 · respuestas RF-43 · P0, P1 y P2), para empresas
 * chilenas. Queda apagado hasta que el responsable ponga sus variables (`flowFromEnv`).
 *
 * - Contratar (`iniciar`) busca o crea el plan de Flow (`<planId>` o `<planId>_v<n>` si cambió el precio, con el total con
 *   IVA), crea el cliente, su registro de tarjeta y la suscripción, y redirige al registro. `idExterno` es el
 *   `subscriptionId`: `contratar` lo anota como intento y el pago confirmado lo une con el plan.
 * - Flow no firma sus avisos: la notificación trae solo `token`. Sin un `token` válido responde 401 sin consultar; con él,
 *   se aplica lo que dice `payment/getStatus`, nunca el aviso. La vuelta del registro consulta y nunca da eventos.
 * - Cambiar y cancelar actúan sobre la suscripción pagada (`Suscripcion.suscripcionExterna`); sin ella, 409 sin
 *   peticiones. Con Flow una cancelación no se reanuda (respuesta RF-43 · P0): el adaptador declara `sinReanudar` y su
 *   `reanudar` responde 409 sin llamar a Flow.
 * - `sincronizar` recupera los pagos y la cancelación de `subscription/get`, y los importes vencidos de
 *   `invoice/getOverDue` (paginado).
 *
 * Cada llamada lleva la firma `s` (HMAC-SHA256 con la `secretKey`) y `AbortSignal.timeout(10_000)`. Un error dice solo el
 * status o el corte, nunca las claves ni el cuerpo de la respuesta. Las claves viven solo en el cierre del adaptador: el
 * objeto no tiene propiedades con ellas. Sin dependencias: `fetch` y `node:crypto`.
 *
 * Lo que se confirma con la cuenta real está en una sola tabla, `POR_CONFIRMAR_FLOW`; el resto del archivo lee esos
 * valores de ahí.
 */
import { createHmac } from "node:crypto";
import type { Org, Plan, Suscripcion } from "../types";
import { equalDecimals, santiagoDay } from "../util/chile";
import { HttpError } from "../util/misc";
import { canceladaHasta } from "./cambios";
import { precioConIva } from "./iva";
import { SIN_SUSCRIPCION_PAGADA, leerMontoClp } from "./mercadopago";
import { MOTIVO_DEVUELTO } from "./morosidad";
import type { EventoCobro, NotificacionCobro, ProveedorCobro } from "./proveedor";

type Env = Record<string, string | undefined>;

/**
 * Lo que se confirma con la cuenta real de Flow (spec de RF-43 §6; referencia `flow-api-suscripciones.md`). Si Flow
 * responde distinto, se cambia solo aquí. Lo que pediría un cambio de spec (la primera cuota de una suscripción creada
 * antes del registro de la tarjeta, un `external_subscription_id` o un `externalId` repetidos) queda en esa spec.
 */
export const POR_CONFIRMAR_FLOW = {
  /** Estados del pago (`status` de PaymentStatus, referencia :57-60); 4 = anulada, que se toma como devolución */
  estadoPago: { pendiente: 1, pagada: 2, rechazada: 3, anulada: 4 },
  /** `status` de una suscripción cancelada en `subscription/get` */
  estadoSuscripcionCancelada: 4,
  /** Status con que `plans/get` dice que el plan no existe */
  planNoExiste: [400, 401],
  /** Campos del pago (PaymentStatus): `commerceOrder` = id del importe; la fecha del pago va en `paymentData.date` */
  campoPago: { id: "flowOrder", importe: "commerceOrder", estado: "status", monto: "amount", datos: "paymentData", fecha: "date" },
  /** Campos del importe (invoice): su suscripción, su pago y su vencimiento */
  campoImporte: { id: "id", suscripcion: "subscriptionId", pago: "payment", vencimiento: "due_date" },
  /** Campos de la suscripción: el id de la empresa (respuesta RF-43 · P1), su estado y sus importes */
  campoSuscripcion: { empresa: "external_subscription_id", estado: "status", importes: "invoices" },
  /** Parámetro de la vuelta del registro de tarjeta */
  parametroVuelta: "token",
} as const;

/** Tiempo máximo de una llamada (como Mercado Pago) */
const TIEMPO_MAX_MS = 10_000;
/** Largo máximo del `token` de una notificación (S4) */
const TOKEN_MAX = 200;
/** Tamaño de página de las listas de Flow (máximo de la API) */
const LIMITE_PAGINA = 100;
/** Tope de páginas y de versiones de un plan: una respuesta rara no deja un ciclo sin fin */
const MAX_PAGINAS = 100;
const MAX_VERSIONES = 50;
const MOTIVO_RECHAZO = "Flow rechazó el cobro";
const TOKEN_INVALIDO = "La notificación no trae un token válido";

/** Las variables que faltan para Flow (solo sus nombres): vacía si están todas */
export function faltantesFlow(env: Env): string[] {
  return ["FLOW_API_URL", "FLOW_API_KEY", "FLOW_SECRET_KEY", "CAPABASE_APP_URL"].filter((k) => !env[k]?.trim());
}

/** El adaptador si están `FLOW_API_URL`, `FLOW_API_KEY`, `FLOW_SECRET_KEY` y `CAPABASE_APP_URL`; si falta alguna, `null` (cobro manual) */
export function flowFromEnv(env: Env, o: { producto?: string } = {}): ProveedorCobro | null {
  if (faltantesFlow(env).length) return null;
  return cobroFlow({
    apiKey: env.FLOW_API_KEY!.trim(),
    secreto: env.FLOW_SECRET_KEY!.trim(),
    apiUrl: env.FLOW_API_URL!.trim().replace(/\/+$/, ""),
    appUrl: env.CAPABASE_APP_URL!.trim().replace(/\/+$/, ""),
    producto: o.producto?.trim() ?? "",
  });
}

interface ConfigFlow {
  apiKey: string;
  secreto: string;
  apiUrl: string;
  appUrl: string;
  producto: string;
}

type Registro = Record<string, unknown>;
type Params = Record<string, string>;

function cobroFlow(c: ConfigFlow): ProveedorCobro {
  /** La firma `s`: los parámetros ordenados por nombre, `nombre`+`valor` sin separadores, HMAC-SHA256 en hexadecimal */
  const firmar = (p: Params): string =>
    createHmac("sha256", c.secreto)
      .update(
        Object.keys(p)
          .sort()
          .map((k) => `${k}${p[k]}`)
          .join(""),
      )
      .digest("hex");

  /**
   * Una llamada firmada: en un GET los parámetros van en la query; en un POST, en un cuerpo
   * `application/x-www-form-urlencoded`. Un status de `ausente` devuelve `null` (p. ej. el plan no existe); otro error
   * dice solo el status
   */
  const llamar = async (metodo: "GET" | "POST", servicio: string, params: Params, ausente: readonly number[] = []): Promise<Registro | null> => {
    const todos: Params = { ...params, apiKey: c.apiKey };
    const firmados = new URLSearchParams({ ...todos, s: firmar(todos) }).toString();
    const url = `${c.apiUrl}/${servicio}`;
    let res: Response;
    try {
      res =
        metodo === "GET"
          ? await fetch(`${url}?${firmados}`, { method: "GET", signal: AbortSignal.timeout(TIEMPO_MAX_MS) })
          : await fetch(url, {
              method: "POST",
              headers: { "Content-Type": "application/x-www-form-urlencoded" },
              body: firmados,
              signal: AbortSignal.timeout(TIEMPO_MAX_MS),
            });
    } catch (e) {
      throw new Error((e as Error)?.name === "TimeoutError" ? "Flow no respondió a tiempo" : "Flow no respondió (error de red)");
    }
    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined);
      if (ausente.includes(res.status)) return null;
      throw new Error(`Flow respondió ${res.status}`);
    }
    try {
      const j = (await res.json()) as unknown;
      return j && typeof j === "object" ? (j as Registro) : {};
    } catch {
      throw new Error(`Flow respondió ${res.status} sin un JSON válido`);
    }
  };
  /** Una llamada que siempre devuelve un registro (sin status «ausente») */
  const pedir = async (metodo: "GET" | "POST", servicio: string, params: Params): Promise<Registro> => (await llamar(metodo, servicio, params)) ?? {};

  /**
   * El plan de Flow de un plan del catálogo (S3): su id si existe con el total con IVA (RF-57) o no existe (se crea);
   * si existe con otro monto, la primera versión `<planId>_v<n>` desde n = 2 con ese monto o que no exista
   */
  const planDeFlow = async (plan: Plan): Promise<string> => {
    const total = precioConIva(plan.precioMensual).precioTotal;
    if (!total) throw new Error("El plan no tiene un precio válido para Flow");
    for (let n = 1; n <= MAX_VERSIONES; n++) {
      const planId = n === 1 ? plan.id : `${plan.id}_v${n}`;
      const existente = await llamar("GET", "plans/get", { planId }, POR_CONFIRMAR_FLOW.planNoExiste);
      if (existente && equalDecimals(texto(existente.amount), total)) return planId;
      if (existente) continue;
      await pedir("POST", "plans/create", {
        planId,
        name: c.producto ? `${c.producto} · plan ${plan.nombre}` : `Plan ${plan.nombre}`,
        amount: total,
        currency: "CLP",
        interval: "3",
        urlCallback: `${c.appUrl}/api/cobro/flow/notificacion`,
      });
      return planId;
    }
    throw new Error("Flow tiene demasiadas versiones del plan");
  };

  /** La suscripción pagada sobre la que se cambia o cancela; sin ella, 409 sin peticiones (S2) */
  const pagada = (sus: Suscripcion): string => {
    const id = sus.suscripcionExterna?.trim() ?? "";
    if (!id) throw new HttpError(409, SIN_SUSCRIPCION_PAGADA);
    return id;
  };

  /**
   * Lo que confirma un pago (S5): un pagado da `pago_confirmado`; un rechazado, `pago_rechazado` con la clave
   * `<flowOrder>:rechazado`; uno anulado, `pago_rechazado` con `devuelto` y la clave `<flowOrder>:devuelto`; uno
   * pendiente, nada. Sin `de` (notificación), la empresa sale del importe y de su suscripción, nunca del aviso. Todos
   * llevan la suscripción del pago (`suscripcionExterna`; en el rechazo y la devolución, #91).
   */
  const eventosDePago = async (pago: Registro, de?: { orgId: string; suscripcionExterna: string }): Promise<EventoCobro[]> => {
    const campo = POR_CONFIRMAR_FLOW.campoPago;
    const estados = POR_CONFIRMAR_FLOW.estadoPago;
    const estado = texto(pago[campo.estado]);
    const pagado = estado === String(estados.pagada);
    const rechazado = estado === String(estados.rechazada);
    const anulado = estado === String(estados.anulada);
    if (!pagado && !rechazado && !anulado) return [];
    const idExterno = texto(pago[campo.id]);
    if (!idExterno) return [];
    let ctx = de;
    if (!ctx) {
      const invoiceId = texto(pago[campo.importe]);
      if (!invoiceId) return [];
      const subscriptionId = texto((await pedir("GET", "invoice/get", { invoiceId }))[POR_CONFIRMAR_FLOW.campoImporte.suscripcion]);
      if (!subscriptionId) return [];
      const orgId = texto((await pedir("GET", "subscription/get", { subscriptionId }))[POR_CONFIRMAR_FLOW.campoSuscripcion.empresa]);
      if (!orgId) return [];
      ctx = { orgId, suscripcionExterna: subscriptionId };
    }
    const datos = pago[campo.datos];
    const fecha = diaFlow(datos && typeof datos === "object" ? (datos as Registro)[campo.fecha] : undefined);
    // el rechazo y la devolución dicen de qué suscripción son, como el pago (#91)
    const { suscripcionExterna } = ctx;
    if (rechazado) return [{ tipo: "pago_rechazado", orgId: ctx.orgId, idExterno: `${idExterno}:rechazado`, motivo: MOTIVO_RECHAZO, ...(fecha ? { fecha } : {}), suscripcionExterna }];
    if (anulado) {
      const monto = leerMontoClp(pago[campo.monto]);
      return [{ tipo: "pago_rechazado", orgId: ctx.orgId, idExterno: `${idExterno}:devuelto`, motivo: MOTIVO_DEVUELTO, ...(fecha ? { fecha } : {}), devuelto: true, ...(monto ? { monto } : {}), suscripcionExterna }];
    }
    if (!fecha) throw new Error("Flow informó un pago sin fecha válida");
    return [{ tipo: "pago_confirmado", orgId: ctx.orgId, idExterno, monto: montoClp(pago[campo.monto]), moneda: "CLP", fecha, periodo: fecha.slice(0, 7), suscripcionExterna: ctx.suscripcionExterna }];
  };

  return {
    id: "flow",
    // con Flow una cancelación no se reanuda (respuesta RF-43 · P0)
    sinReanudar: true,

    async iniciar(org: Org, plan: Plan) {
      const correo = org.perfilFacturacion?.correoFacturacion?.trim();
      // `contratar` ya exige el perfil completo (RF-19) antes de llegar aquí
      if (!correo) throw new Error("La empresa no tiene correo de facturación");
      const planId = await planDeFlow(plan);
      const cliente = await pedir("POST", "customer/create", { name: org.perfilFacturacion?.razonSocial?.trim() || org.name, email: correo, externalId: org.id });
      const customerId = texto(cliente.customerId);
      if (!customerId) throw new Error("Flow no devolvió el id del cliente");
      const registro = await pedir("POST", "customer/register", { customerId, url_return: `${c.appUrl}/api/cobro/flow/vuelta` });
      const url = texto(registro.url);
      const token = texto(registro.token);
      if (!url.startsWith("https://") || !token) throw new Error("Flow no devolvió el enlace del registro de tarjeta");
      // la suscripción se crea al contratar (respuesta RF-43 · P2), con el id de la empresa (respuesta RF-43 · P1)
      const sus = await pedir("POST", "subscription/create", { planId, customerId, external_subscription_id: org.id, trial_period_days: "0" });
      const idExterno = texto(sus.subscriptionId);
      if (!idExterno) throw new Error("Flow no devolvió el id de la suscripción");
      return { tipo: "redirigir", url: `${url}?token=${encodeURIComponent(token)}`, idExterno };
    },

    async cambiarPlan(sus, plan) {
      const subscriptionId = pagada(sus);
      const desde = santiagoDay(sus.periodoFin);
      if (!desde) throw new Error("La suscripción no tiene un fin de período válido");
      const newPlanId = await planDeFlow(plan);
      await pedir("POST", "subscription/changePlan", { subscriptionId, newPlanId, startDateOfNewPlan: desde });
    },

    async cancelar(sus) {
      await pedir("POST", "subscription/cancel", { subscriptionId: pagada(sus), at_period_end: "1" });
    },

    // con Flow no se reanuda (respuesta RF-43 · P0): 409 sin peticiones
    async reanudar(sus) {
      throw new HttpError(409, canceladaHasta(sus.periodoFin));
    },

    // al volver a contratar (RF-21): la suscripción que ya no sirve se cancela de inmediato; si Flow lo rechaza porque ya
    // estaba cancelada, termina sin cambios (contrato de `anular`); si no, o si no se puede consultar, sube el error original
    async anular(id) {
      try {
        await pedir("POST", "subscription/cancel", { subscriptionId: id, at_period_end: "0" });
      } catch (error) {
        const sub = await pedir("GET", "subscription/get", { subscriptionId: id }).catch(() => null);
        if (sub && texto(sub[POR_CONFIRMAR_FLOW.campoSuscripcion.estado]) === String(POR_CONFIRMAR_FLOW.estadoSuscripcionCancelada)) return;
        throw error;
      }
    },

    async procesarNotificacion(n: NotificacionCobro) {
      const token = new URLSearchParams(n?.cuerpo ?? "").get("token")?.trim() ?? "";
      if (!token || token.length > TOKEN_MAX) throw new HttpError(401, TOKEN_INVALIDO);
      return eventosDePago(await pedir("GET", "payment/getStatus", { token }));
    },

    async procesarVuelta(query) {
      const token = query?.[POR_CONFIRMAR_FLOW.parametroVuelta]?.trim();
      if (!token) return [];
      // solo consulta el registro: el pago lo confirma la notificación
      await pedir("GET", "customer/getRegisterStatus", { token });
      return [];
    },

    async sincronizar(sus) {
      const id = sus.suscripcionExterna?.trim();
      if (!id) return [];
      const eventos: EventoCobro[] = [];
      const cs = POR_CONFIRMAR_FLOW.campoSuscripcion;
      const ci = POR_CONFIRMAR_FLOW.campoImporte;
      const sub = await pedir("GET", "subscription/get", { subscriptionId: id });
      const orgId = texto(sub[cs.empresa]) || sus.orgId;
      for (const importe of lista(sub[cs.importes])) {
        const pago = importe[ci.pago];
        if (!pago || typeof pago !== "object") continue;
        if (texto((pago as Registro)[POR_CONFIRMAR_FLOW.campoPago.estado]) !== String(POR_CONFIRMAR_FLOW.estadoPago.pagada)) continue;
        eventos.push(...(await eventosDePago(pago as Registro, { orgId, suscripcionExterna: id })));
      }
      if (texto(sub[cs.estado]) === String(POR_CONFIRMAR_FLOW.estadoSuscripcionCancelada))
        eventos.push({ tipo: "suscripcion_cancelada", orgId, idExterno: `${id}:cancelada`, suscripcionExterna: id });
      // los importes vencidos de esta suscripción, página a página mientras `hasMore` sea 1
      for (let pagina = 0; pagina < MAX_PAGINAS; pagina++) {
        const r = await pedir("GET", "invoice/getOverDue", { start: String(pagina * LIMITE_PAGINA), limit: String(LIMITE_PAGINA) });
        for (const importe of lista(r.data)) {
          const invoiceId = texto(importe[ci.id]);
          if (!invoiceId || texto(importe[ci.suscripcion]) !== id) continue;
          const fecha = diaFlow(importe[ci.vencimiento]);
          eventos.push({ tipo: "pago_rechazado", orgId, idExterno: `${invoiceId}:vencido`, motivo: MOTIVO_RECHAZO, ...(fecha ? { fecha } : {}), suscripcionExterna: id });
        }
        if (texto(r.hasMore) !== "1") break;
      }
      return eventos;
    },
  };
}

// ───────────────────────── ayudantes ─────────────────────────

const texto = (v: unknown): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const lista = (v: unknown): Registro[] => (Array.isArray(v) ? v.filter((x): x is Registro => !!x && typeof x === "object") : []);

/**
 * El día `AAAA-MM-DD` de una fecha de Flow. Una fecha sin zona («2027-01-10 12:00:00», «2027-01-12») es hora de Chile y
 * se toma tal cual; una con zona se lleva a America/Santiago. Sin una fecha válida, `null`
 */
function diaFlow(v: unknown): string | null {
  const t = texto(v).trim();
  const local = /^(\d{4})-(\d{2})-(\d{2})(?:[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?$/.exec(t);
  if (local) {
    const [, a, m, d] = local;
    const dia = new Date(Date.UTC(+a, +m - 1, +d));
    return dia.getUTCFullYear() === +a && dia.getUTCMonth() === +m - 1 && dia.getUTCDate() === +d ? `${a}-${m}-${d}` : null;
  }
  return t ? santiagoDay(t) : null;
}

/** Como `leerMontoClp` (el de Mercado Pago, mismo formato CLP), pero un importe que no se puede leer rechaza (el de un pago confirmado no se inventa) */
function montoClp(v: unknown): string {
  const m = leerMontoClp(v);
  if (!m) throw new Error("Flow informó un importe que no se puede leer");
  return m;
}
