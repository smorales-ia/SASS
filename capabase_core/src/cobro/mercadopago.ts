/**
 * Adaptador de cobro Mercado Pago (Spec RF-21 · RF-18 · RN-03 · RN-05 · respuestas RF-21 · P1–P4, INT-1 · P2).
 *
 * - Contratar crea una suscripción sin plan asociado con pago pendiente (`POST /preapproval`) y devuelve su enlace de
 *   pago y su id (el intento que anota `contratar`): ningún dato de tarjeta pasa por el sistema. Cada pago confirmado
 *   dice de qué suscripción es (`suscripcionExterna`), y `anular` cancela una suscripción que ya no sirve (RF-21, #63).
 *   Contratar y cambiar de plan piden el total con IVA del precio neto del plan (RF-57, `cobro/iva.ts`).
 * - La notificación se acepta solo con firma válida (`x-signature`, HMAC-SHA256 con `MP_WEBHOOK_SECRET`, comparada en
 *   tiempo constante y con `ts` de menos de 10 minutos) y se aplica lo que dice la consulta al proveedor, nunca el aviso.
 * - La vuelta del navegador consulta la suscripción y nunca activa sola; `sincronizar` recupera los cobros autorizados,
 *   sus rechazos y devoluciones, y la cancelación de la suscripción pagada (#63 RF-23); lee todas las páginas de sus
 *   búsquedas, hasta 50 por búsqueda (#91).
 * - Cambiar, cancelar, reanudar y cerrar la cancelación al fin del período (RF-24) hacen un solo `PUT` sobre la
 *   suscripción pagada (`Suscripcion.suscripcionExterna`); sin ella, la ubican por `external_reference` entre las que están
 *   en un estado de suscripción pagada y, si no hay ninguna, responden 409 sin tocar un intento (#63 RF-24).
 *
 * Cada llamada lleva `AbortSignal.timeout(10_000)`. Un error dice solo el status o el corte, nunca el token, el secreto ni
 * el cuerpo de la respuesta. El token y el secreto viven solo en el cierre del adaptador: el objeto no tiene propiedades
 * con ellos, así que imprimirlo o serializarlo no los muestra. Sin dependencias: `fetch` y `node:crypto`.
 *
 * Lo que la referencia de la API marca «confirmar» está en una sola tabla, `POR_CONFIRMAR_MP`; el resto del archivo lee
 * esos valores de ahí.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Org, Plan, Suscripcion } from "../types";
import { santiagoDay, santiagoMonth } from "../util/chile";
import { HttpError } from "../util/misc";
import { precioConIva } from "./iva";
import { MOTIVO_DEVUELTO } from "./morosidad";
import type { EventoCobro, NotificacionCobro, ProveedorCobro } from "./proveedor";

type Env = Record<string, string | undefined>;

/**
 * Lo que se confirma en el entorno de prueba de Mercado Pago (Spec RF-21; referencia `mercadopago-suscripciones.md`).
 * La cuota de `/authorized_payments` quedó confirmada con la prueba real en `dev` del 8-dic-2026 y la referencia de la
 * API; si el proveedor cambia algo, se cambia solo aquí.
 */
export const POR_CONFIRMAR_MP = {
  /** Campo de la respuesta de `POST /preapproval` con el enlace de pago */
  campoEnlacePago: "init_point",
  /** Cómo se registra la URL de notificación: fuera del cuerpo de `POST /preapproval` */
  registroNotificacion: "En el panel de la aplicación de Mercado Pago (Webhooks): https://<app>/api/cobro/mercadopago/notificacion con los tópicos subscription_preapproval y subscription_authorized_payment",
  /** Parámetro de la vuelta del navegador con el id de la suscripción */
  parametroVuelta: "preapproval_id",
  /** Consulta de un cobro autorizado */
  consultaCobro: "/authorized_payments/{id}",
  /** Búsqueda de los cobros autorizados de una suscripción (`{id}` = id de la suscripción) */
  busquedaCobros: "/authorized_payments/search?preapproval_id={id}",
  /**
   * Campos de la cuota (el cobro autorizado; el id es `id`). El `status` de primer nivel es el de la cuota (`scheduled`,
   * `processed`, `recycling`, `canceled`) y el resultado del pago va anidado: `payment.status` (`approved`,
   * `rejected`, `pending`…) con `payment.status_detail` (`accredited`…). El pago anidado no trae fecha: la del cobro es
   * la primera válida de `fechas` (`debit_date`, el día del débito; si no viene, `date_created`). El importe
   * (`transaction_amount`) puede venir como número o como texto («25»).
   */
  campoCobro: { estadoCuota: "status", pago: "payment", estadoPago: "status", importe: "transaction_amount", fechas: ["debit_date", "date_created"], suscripcion: "preapproval_id" },
  /** Estados del pago de la cuota (`payment.status`) */
  estadoCobro: { pagado: "approved", rechazado: "rejected", enProceso: "pending" },
  /**
   * Estados del pago de la cuota (`payment.status`) de un pago ya cobrado que se devolvió (`refunded`) o que el titular
   * desconoció (`charged_back`): por confirmar en el entorno de prueba (#63 RF-23)
   */
  estadosCobroDevuelto: ["refunded", "charged_back"],
  /**
   * Estado de la cuota mientras Mercado Pago reintenta un pago rechazado (hasta 4 veces en 10 días). Un rechazo con la
   * cuota así no produce `pago_rechazado`: se espera, para que la cuenta no entre en mora (ni la suspendan los días 3 y
   * 7) por un cobro que el reintento todavía puede aprobar. Con la cuota en cualquier otro estado (`processed`,
   * `canceled`…) el rechazo cuenta.
   */
  estadoCuotaEnReintento: "recycling",
  /** Estado de una suscripción cancelada */
  estadoSuscripcionCancelada: "cancelled",
  /**
   * Estados de una suscripción ya pagada (cobrándose o pausada al cancelar): sin el id guardado, cambiar, cancelar,
   * reanudar y cerrar la cancelación solo actúan sobre una de estas, nunca sobre un intento `pending` (#63 RF-24)
   */
  estadosSuscripcionPagada: ["authorized", "paused"],
  /**
   * `status` que se manda en `PUT /preapproval/{id}` para anular una suscripción pendiente o autorizada (RF-21, RF-24):
   * `cancelled`, con dos eles, es irreversible. Fuente: referencia oficial «Actualizar suscripción» de Mercado Pago,
   * https://www.mercadopago.cl/developers/es/reference/subscriptions/_preapproval_id/put (admite `authorized`,
   * `paused` y `cancelled`)
   */
  estadoAnulacion: "cancelled",
  /** Unidad de `ts` en `x-signature` */
  unidadTs: "segundos",
  /**
   * Paginación de las dos búsquedas de `sincronizar` (#91): la respuesta trae `paging.total` (cuántos resultados hay en
   * total) y la página siguiente se pide con `&offset=<resultados leídos>`. Por confirmar en el entorno de prueba (RF-21)
   */
  paginacion: { parametroDesde: "offset", campoPaginas: "paging", campoTotal: "total" },
} as const;

const API_URL = "https://api.mercadopago.com";
/** Tiempo máximo de una llamada: la respuesta RF-21 · P2 fija 10 s */
const TIEMPO_MAX_MS = 10_000;
/** Antigüedad máxima de `ts` en la firma */
const FIRMA_MAX_MS = 10 * 60 * 1000;
const TOPICO_COBRO = "subscription_authorized_payment";
const TOPICO_SUSCRIPCION = "subscription_preapproval";
const MS_POR_TS = POR_CONFIRMAR_MP.unidadTs === "segundos" ? 1000 : 1;
const MOTIVO_RECHAZO = "Mercado Pago rechazó el cobro";
/** Tope de páginas por búsqueda de `sincronizar` (#91 · S5, como Lemon Squeezy): alcanzado, se sigue con lo leído */
const MAX_PAGINAS = 50;
/** El 401 de una notificación sin firma válida; Lemon Squeezy usa el mismo */
export const FIRMA_INVALIDA = "La notificación no trae una firma válida";
/** El 409 de cambiar, cancelar y reanudar sin una suscripción pagada que ubicar (#63, respuesta RF-24 · P2); Flow usa el mismo */
export const SIN_SUSCRIPCION_PAGADA = "No encontramos una suscripción activa para cambiar. Vuelve a contratar un plan.";

/** Las variables que faltan para Mercado Pago (solo sus nombres): vacía si están todas */
export function faltantesMercadoPago(env: Env): string[] {
  return ["MP_ACCESS_TOKEN", "MP_WEBHOOK_SECRET", "CAPABASE_APP_URL"].filter((k) => !env[k]?.trim());
}

/** El adaptador si están `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` y `CAPABASE_APP_URL`; si falta alguna, `null` (cobro manual) */
export function mercadoPagoFromEnv(env: Env, o: { producto?: string } = {}): ProveedorCobro | null {
  if (faltantesMercadoPago(env).length) return null;
  return cobroMercadoPago({
    token: env.MP_ACCESS_TOKEN!.trim(),
    secreto: env.MP_WEBHOOK_SECRET!.trim(),
    apiUrl: (env.MP_API_URL?.trim() || API_URL).replace(/\/+$/, ""),
    appUrl: env.CAPABASE_APP_URL!.trim().replace(/\/+$/, ""),
    producto: o.producto?.trim() ?? "",
  });
}

interface ConfigMP {
  token: string;
  secreto: string;
  apiUrl: string;
  appUrl: string;
  producto: string;
}

type Registro = Record<string, unknown>;
type Cobro = Registro;

function cobroMercadoPago(c: ConfigMP): ProveedorCobro {
  /** Una llamada a la API: con su token, su tiempo máximo y un error que dice solo el status */
  const llamar = async (metodo: "GET" | "POST" | "PUT", ruta: string, cuerpo?: unknown): Promise<Registro> => {
    let res: Response;
    try {
      res = await fetch(`${c.apiUrl}${ruta}`, {
        method: metodo,
        headers: { Authorization: `Bearer ${c.token}`, "Content-Type": "application/json" },
        body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
        signal: AbortSignal.timeout(TIEMPO_MAX_MS),
      });
    } catch (e) {
      throw new Error((e as Error)?.name === "TimeoutError" ? "Mercado Pago no respondió a tiempo" : "Mercado Pago no respondió (error de red)");
    }
    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined);
      throw new Error(`Mercado Pago respondió ${res.status}`);
    }
    try {
      const j = (await res.json()) as unknown;
      return j && typeof j === "object" ? (j as Registro) : {};
    } catch {
      throw new Error(`Mercado Pago respondió ${res.status} sin un JSON válido`);
    }
  };

  /**
   * Todos los resultados de una búsqueda (#91): la primera página con la ruta tal cual y las siguientes con
   * `&offset=<leídos>`, mientras lo leído sea menos que `paging.total` y la página traiga resultados. Al llegar a
   * `MAX_PAGINAS` con resultados pendientes, una línea en el log (sin token ni cuerpo) y se sigue con lo leído
   */
  const todasLasPaginas = async (ruta: string, que: string): Promise<Registro[]> => {
    const p = POR_CONFIRMAR_MP.paginacion;
    const leidos: Registro[] = [];
    for (let pagina = 0; ; pagina += 1) {
      if (pagina === MAX_PAGINAS) {
        console.warn(`[capabase] Mercado Pago: la búsqueda de ${que} llegó al tope de ${MAX_PAGINAS} páginas; se sigue con lo leído`);
        return leidos;
      }
      const r = await llamar("GET", pagina === 0 ? ruta : `${ruta}&${p.parametroDesde}=${leidos.length}`);
      const lote = resultados(r);
      leidos.push(...lote);
      const paginas = r[p.campoPaginas];
      const total = paginas && typeof paginas === "object" ? Number(texto((paginas as Registro)[p.campoTotal])) : Number.NaN;
      if (!lote.length || !Number.isInteger(total) || leidos.length >= total) return leidos;
    }
  };

  const suscripcion = (id: string) => llamar("GET", `/preapproval/${encodeURIComponent(id)}`);
  const buscarSuscripciones = (orgId: string): Promise<Registro[]> => todasLasPaginas(`/preapproval/search?external_reference=${encodeURIComponent(orgId)}`, "suscripciones");
  const cobrosDe = (preId: string): Promise<Cobro[]> => todasLasPaginas(conId(POR_CONFIRMAR_MP.busquedaCobros, preId), "cuotas");

  /**
   * Un `PUT` con el cambio sobre la suscripción pagada (#63 RF-24): la guardada (`suscripcionExterna`), sin buscar; sin
   * ella, la primera de la búsqueda en un estado de suscripción pagada. Si no hay ninguna, 409 sin `PUT`: nunca se toca un
   * intento sin pagar
   */
  const cambiar = async (sus: Suscripcion, cambio: Registro): Promise<void> => {
    let id = sus.suscripcionExterna?.trim() ?? "";
    if (!id) {
      const pagadas: readonly unknown[] = POR_CONFIRMAR_MP.estadosSuscripcionPagada;
      id = texto((await buscarSuscripciones(sus.orgId)).find((p) => pagadas.includes(p.status) && texto(p.id))?.id);
    }
    if (!id) throw new HttpError(409, SIN_SUSCRIPCION_PAGADA);
    await llamar("PUT", `/preapproval/${encodeURIComponent(id)}`, cambio);
  };

  /**
   * Lo que confirma una cuota: el resultado sale de su pago anidado y la empresa de su suscripción, nunca de la
   * notificación. El rechazo lleva su propia clave (`<id>:rechazado`): `cobro/aplicar.ts` deduplica por id, así que
   * con la misma clave un pago aprobado después en esa cuota se descartaría como repetido. La devolución o el contracargo
   * de una cuota ya pagada (#63 RF-23) es un `pago_rechazado` con `devuelto`, su motivo fijo y su clave `<id>:devuelto`.
   * El rechazo y la devolución llevan el día del cobro si tiene una fecha válida y nunca una inventada, y la suscripción
   * de la cuota (#91).
   */
  const eventosDeCobro = async (cobro: Cobro, deSuscripcion?: { orgId: string; preId: string }): Promise<EventoCobro[]> => {
    const campo = POR_CONFIRMAR_MP.campoCobro;
    const pago = cobro[campo.pago];
    const estado = pago && typeof pago === "object" ? (pago as Registro)[campo.estadoPago] : undefined;
    const idExterno = texto(cobro.id);
    if (!idExterno) return [];
    const pagado = estado === POR_CONFIRMAR_MP.estadoCobro.pagado;
    const rechazado = estado === POR_CONFIRMAR_MP.estadoCobro.rechazado && cobro[campo.estadoCuota] !== POR_CONFIRMAR_MP.estadoCuotaEnReintento;
    const devueltos: readonly unknown[] = POR_CONFIRMAR_MP.estadosCobroDevuelto;
    const devuelto = devueltos.includes(estado);
    if (!pagado && !rechazado && !devuelto) return [];
    // la suscripción de la cuota: la que se está leyendo (`sincronizar`) o la de la cuota (notificación)
    const suscripcionExterna = deSuscripcion?.preId ?? texto(cobro[campo.suscripcion]);
    const orgId = deSuscripcion?.orgId ?? texto((await suscripcion(suscripcionExterna)).external_reference);
    if (!orgId) return [];
    const instante = campo.fechas.map((f) => new Date(texto(cobro[f]))).find((d) => !Number.isNaN(d.getTime()));
    const fecha = instante && santiagoDay(instante);
    // el rechazo y la devolución dicen de qué suscripción son, como el pago (#91): el de otra no deja en mora a la cuenta
    const deLaSuscripcion = suscripcionExterna ? { suscripcionExterna } : {};
    if (rechazado) return [{ tipo: "pago_rechazado", orgId, idExterno: `${idExterno}:rechazado`, motivo: MOTIVO_RECHAZO, ...(fecha ? { fecha } : {}), ...deLaSuscripcion }];
    if (devuelto) {
      const monto = leerMontoClp(cobro[campo.importe]);
      return [{ tipo: "pago_rechazado", orgId, idExterno: `${idExterno}:devuelto`, motivo: MOTIVO_DEVUELTO, ...(fecha ? { fecha } : {}), devuelto: true, ...(monto ? { monto } : {}), ...deLaSuscripcion }];
    }
    const periodo = instante && santiagoMonth(instante);
    if (!instante || !periodo || !fecha) throw new Error("Mercado Pago informó un cobro sin fecha válida");
    return [{ tipo: "pago_confirmado", orgId, idExterno, monto: montoClp(cobro[campo.importe]), moneda: "CLP", fecha, periodo, ...(suscripcionExterna ? { suscripcionExterna } : {}) }];
  };

  /** Lo que confirma el estado de una suscripción: solo la cancelación produce un evento, con la suscripción que se canceló */
  const eventosDeSuscripcion = (pre: Registro, orgId = texto(pre.external_reference)): EventoCobro[] => {
    const id = texto(pre.id);
    if (pre.status !== POR_CONFIRMAR_MP.estadoSuscripcionCancelada || !orgId) return [];
    return [{ tipo: "suscripcion_cancelada", orgId, idExterno: `${id}:cancelada`, ...(id ? { suscripcionExterna: id } : {}) }];
  };

  /** Rechaza con 401 lo que no trae una firma válida; no consulta nada */
  const exigirFirma = (n: NotificacionCobro): string => {
    const dataId = n.query?.["data.id"]?.trim();
    const firma = n.cabeceras?.["x-signature"];
    const requestId = n.cabeceras?.["x-request-id"];
    if (!dataId || !firma || !requestId) throw new HttpError(401, FIRMA_INVALIDA);
    const partes: Record<string, string> = {};
    for (const parte of firma.split(",")) {
      const [k, ...v] = parte.split("=");
      if (k && v.length) partes[k.trim()] = v.join("=").trim();
    }
    const ts = partes.ts;
    const recibida = Buffer.from(partes.v1 ?? "", "utf8");
    if (!ts || !/^[0-9]+$/.test(ts) || !recibida.length) throw new HttpError(401, FIRMA_INVALIDA);
    if (Math.abs(Date.now() - Number(ts) * MS_POR_TS) >= FIRMA_MAX_MS) throw new HttpError(401, FIRMA_INVALIDA);
    const firmado = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`;
    const esperada = Buffer.from(createHmac("sha256", c.secreto).update(firmado).digest("hex"), "utf8");
    if (recibida.length !== esperada.length || !timingSafeEqual(recibida, esperada)) throw new HttpError(401, FIRMA_INVALIDA);
    return dataId;
  };

  return {
    id: "mercadopago",

    async iniciar(org: Org, plan: Plan) {
      const correo = org.perfilFacturacion?.correoFacturacion?.trim();
      // `contratar` ya exige el perfil completo (RF-19) antes de llegar aquí
      if (!correo) throw new Error("La empresa no tiene correo de facturación");
      const r = await llamar("POST", "/preapproval", {
        reason: c.producto ? `${c.producto} · plan ${plan.nombre}` : `Plan ${plan.nombre}`,
        external_reference: org.id,
        payer_email: correo,
        auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: totalJson(plan.precioMensual), currency_id: "CLP" },
        back_url: `${c.appUrl}/api/cobro/mercadopago/vuelta`,
        status: "pending",
      });
      const url = r[POR_CONFIRMAR_MP.campoEnlacePago];
      if (typeof url !== "string" || !url.startsWith("https://")) throw new Error("Mercado Pago no devolvió el enlace de pago");
      // el id de la suscripción creada: `contratar` lo anota como intento (RF-21)
      const idExterno = texto(r.id);
      if (!idExterno) throw new Error("Mercado Pago no devolvió el id de la suscripción");
      return { tipo: "redirigir", url, idExterno };
    },

    // al volver a contratar (RF-21): una suscripción ya cancelada no recibe otro `PUT`
    async anular(id) {
      const pre = await suscripcion(id);
      if (pre.status === POR_CONFIRMAR_MP.estadoSuscripcionCancelada) return;
      await llamar("PUT", `/preapproval/${encodeURIComponent(id)}`, { status: POR_CONFIRMAR_MP.estadoAnulacion });
    },

    cambiarPlan: (sus, plan) => cambiar(sus, { auto_recurring: { transaction_amount: totalJson(plan.precioMensual), currency_id: "CLP" } }),
    cancelar: (sus) => cambiar(sus, { status: "paused" }),
    reanudar: (sus) => cambiar(sus, { status: "authorized" }),
    // al fin del período de una cancelación (tarea `cobros`, RF-24): no se deshace en Mercado Pago
    cerrarCancelacion: (sus) => cambiar(sus, { status: POR_CONFIRMAR_MP.estadoAnulacion }),

    async procesarNotificacion(n) {
      const dataId = exigirFirma(n);
      const topico = n.query?.type ?? n.query?.topic ?? "";
      if (topico === TOPICO_COBRO) return eventosDeCobro(await llamar("GET", conId(POR_CONFIRMAR_MP.consultaCobro, dataId)));
      if (topico === TOPICO_SUSCRIPCION) return eventosDeSuscripcion(await suscripcion(dataId));
      return [];
    },

    async procesarVuelta(query) {
      const id = query?.[POR_CONFIRMAR_MP.parametroVuelta]?.trim();
      if (!id) return [];
      // la vuelta nunca activa sola: de la suscripción solo sale una cancelación; el pago lo confirma la notificación
      return eventosDeSuscripcion(await suscripcion(id));
    },

    async sincronizar(sus) {
      const eventos: EventoCobro[] = [];
      const pagada = sus.suscripcionExterna?.trim();
      for (const pre of await buscarSuscripciones(sus.orgId)) {
        const preId = texto(pre.id);
        if (!preId) continue;
        const orgId = texto(pre.external_reference) || sus.orgId;
        for (const cobro of await cobrosDe(preId)) eventos.push(...(await eventosDeCobro(cobro, { orgId, preId })));
        // la cancelación de la suscripción pagada, con la misma clave que su notificación (#63 RF-23); nunca la de otra
        if (pagada && preId === pagada) eventos.push(...eventosDeSuscripcion(pre, orgId));
      }
      return eventos;
    },
  };
}

// ───────────────────────── ayudantes ─────────────────────────

const texto = (v: unknown): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const resultados = (r: Registro): Registro[] => (Array.isArray(r.results) ? r.results.filter((x): x is Registro => !!x && typeof x === "object") : []);
const conId = (ruta: string, id: string) => ruta.replace("{id}", encodeURIComponent(id));

/**
 * El precio canónico como número JSON, que es lo que pide la API (conversión de formato, no aritmética: RN-05 sigue
 * para sumas y comparaciones). Un precio que no es un número canónico no se envía.
 */
function montoJson(canonico: string): number {
  if (!/^[0-9]+(\.[0-9]+)?$/.test(canonico ?? "")) throw new Error("El plan no tiene un precio válido para Mercado Pago");
  return Number(canonico);
}

/**
 * Lo que se pide a Mercado Pago por un plan: el total con IVA de su precio neto (RF-57, `cobro/iva.ts`), como número JSON.
 * Un precio vacío o que no es un entero canónico no se envía.
 */
function totalJson(precioNeto: string): number {
  return montoJson(precioConIva(precioNeto).precioTotal);
}

/** El importe que informa Mercado Pago como CLP en texto canónico sin decimales («29900», «29900.0» → «29900»); si no se lee, vacío */
export function leerMontoClp(v: unknown): string {
  return /^0*([1-9][0-9]*)(\.0+)?$/.exec(texto(v).trim())?.[1] ?? "";
}

/** Como `leerMontoClp`, pero un importe que no se puede leer rechaza (el de un pago confirmado no se inventa) */
function montoClp(v: unknown): string {
  const m = leerMontoClp(v);
  if (!m) throw new Error("Mercado Pago informó un importe que no se puede leer");
  return m;
}

