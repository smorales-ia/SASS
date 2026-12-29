/**
 * Adaptador de cobro Lemon Squeezy (Spec RF-44 · RF-18 · RF-23 · RF-24 · RN-03 · respuestas RF-44 · P0–P3), para empresas
 * de fuera de Chile que pagan en dólares. Queda apagado hasta que el responsable ponga sus variables
 * (`lemonSqueezyFromEnv`). Declara `moneda: "USD"`: sus cobros quedan en USD sin neto ni IVA, un plan sin variante se
 * cobra a mano y el perfil de facturación pide país y nombre legal.
 *
 * - Contratar (`iniciar`) crea un checkout alojado con la tienda y la variante del plan (`plan.idsProveedor.lemonsqueezy`),
 *   sin monto: el precio lo tiene la variante. La suscripción nace al pagar, así que `idExterno` es un id propio que va en
 *   `checkout_data.custom.intento`; la notificación del pago lo devuelve y con él (y la variante pagada) calza el primer
 *   pago (`plataforma/suscripciones.ts`).
 * - La notificación se acepta solo con `X-Signature` válida (HMAC-SHA256 hexadecimal del cuerpo crudo con
 *   `LEMONSQUEEZY_WEBHOOK_SECRET`, comparada en tiempo constante). Después se consulta la factura o la suscripción y se
 *   aplica lo que dice la consulta, nunca el aviso.
 * - `subscription_cancelled` no se informa: es la cancelación del admin, vigente hasta el fin del período y reanudable
 *   (RF-24). Solo la expiración da `suscripcion_cancelada` (RF-23).
 * - Cambiar (sin prorrateo), cancelar y reanudar actúan sobre la suscripción pagada (`Suscripcion.suscripcionExterna`);
 *   sin ella, 409 sin peticiones.
 * - `sincronizar` recupera las facturas de la suscripción y su expiración.
 *
 * Cada llamada lleva `AbortSignal.timeout(10_000)`. Un error dice solo el status o el corte, nunca la clave ni el cuerpo
 * de la respuesta. La clave y el secreto viven solo en el cierre del adaptador: el objeto no tiene propiedades con ellos.
 * Sin dependencias: `fetch` y `node:crypto`. Los montos en centavos se pasan a texto sin punto flotante.
 *
 * Lo que se confirma con la cuenta real está en una sola tabla, `POR_CONFIRMAR_LS`; el resto del archivo lee esos valores
 * de ahí.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Org, Plan, Suscripcion } from "../types";
import { santiagoDay } from "../util/chile";
import { HttpError, newId } from "../util/misc";
import { PLAN_A_CONVENIR } from "./cambios";
import { FIRMA_INVALIDA, SIN_SUSCRIPCION_PAGADA } from "./mercadopago";
import { MOTIVO_DEVUELTO } from "./morosidad";
import { idEnProveedor, type EventoCobro, type NotificacionCobro, type ProveedorCobro } from "./proveedor";

type Env = Record<string, string | undefined>;

/**
 * Lo que se confirma con la cuenta real de Lemon Squeezy (spec de RF-44 §6; referencia `lemonsqueezy-suscripciones.md`).
 * Si Lemon Squeezy responde distinto, se cambia solo aquí.
 *
 * | Dato | Supuesto | Si no se cumple |
 * |---|---|---|
 * | `meta.custom_data` llega también en `subscription_payment_*` y `subscription_expired` | sí | el `orgId` sale de la suscripción consultada (`sincronizar` ya lo tiene) |
 * | Factura: `total` en centavos, `currency`, `status` (`paid`, `pending`, `failed`, `refunded`) | así | se cambia solo la tabla |
 * | Filtro `filter[subscription_id]` de `GET /v1/subscription-invoices` | existe | `sincronizar` pagina las facturas de la tienda |
 * | `PATCH` con `variant_id` y `disable_prorations` cobra el nuevo precio desde la próxima renovación | sí | se cambia el atributo en la tabla |
 * | `PATCH` con `cancelled: false` reanuda antes del fin del período | sí | se cambia el atributo en la tabla |
 * | Estados `cancelled` (reanudable) y `expired` (terminada) de la suscripción | así | se cambia solo la tabla |
 * | `product_options.redirect_url` del checkout | existe | sin vuelta: Lemon Squeezy muestra su propio recibo |
 *
 * Un checkout abandonado que se paga después llega con su `intento`: si sigue anotado y la variante calza, activa su plan,
 * igual que un intento anulado de Mercado Pago (RF-18). Va con la cuenta real.
 */
export const POR_CONFIRMAR_LS = {
  /** `meta.custom_data` con `org_id` e `intento` en todos los eventos de suscripción y de pago */
  datosPropios: { campo: "custom_data", empresa: "org_id", intento: "intento" },
  /** Campos de la factura (`subscription-invoices`): `total` en centavos */
  campoFactura: { suscripcion: "subscription_id", estado: "status", total: "total", moneda: "currency", fecha: "created_at" },
  /** Estados de la factura */
  estadoFactura: { pagada: "paid", pendiente: "pending", fallida: "failed", devuelta: "refunded" },
  /** Filtro de las facturas de una suscripción en `GET /v1/subscription-invoices` */
  filtroFacturas: "filter[subscription_id]",
  /** Campos de la suscripción */
  campoSuscripcion: { variante: "variant_id", estado: "status" },
  /** Estados de la suscripción: `cancelled` sigue vigente y se puede reanudar; `expired` terminó */
  estadoSuscripcion: { cancelada: "cancelled", expirada: "expired" },
  /** Atributos del `PATCH` que cambia de variante sin prorrateo (RF-24) */
  cambioDePlan: { variante: "variant_id", sinProrrateo: "disable_prorations" },
  /** Atributo del `PATCH` que deshace la cancelación */
  reanudar: { campo: "cancelled", valor: false },
  /** Opción del checkout con la URL de vuelta */
  vuelta: { opciones: "product_options", campo: "redirect_url" },
  /** Tipos JSON:API del cuerpo de la notificación */
  tipos: { factura: "subscription-invoices", suscripcion: "subscriptions" },
} as const;

const API_URL = "https://api.lemonsqueezy.com";
/** Tiempo máximo de una llamada (como Mercado Pago) */
const TIEMPO_MAX_MS = 10_000;
const JSON_API = "application/vnd.api+json";
/** Tamaño de página de las facturas y tope de páginas: una respuesta rara no deja un ciclo sin fin */
const TAMANO_PAGINA = 100;
const MAX_PAGINAS = 50;
const MOTIVO_RECHAZO = "Lemon Squeezy rechazó el cobro";
/** Largo de una firma HMAC-SHA256 en hexadecimal */
const FIRMA_HEX = /^[0-9a-f]{64}$/i;

/** El id del adaptador: el `:proveedor` de sus rutas y el `proveedor` de sus suscripciones y cobros */
const ID = "lemonsqueezy";

/**
 * Si una suscripción con ese `proveedor` paga en dólares (RF-44 · respuesta P0): la consola suma su precio aparte. Se mira
 * el dato guardado, no el proveedor elegido, para que una cuenta no cambie de moneda si se quitan las variables
 */
export function cobraEnUsd(proveedor: string | undefined): boolean {
  return proveedor === ID;
}

/** Las variables que faltan para Lemon Squeezy (solo sus nombres): vacía si están todas */
export function faltantesLemonSqueezy(env: Env): string[] {
  return ["LEMONSQUEEZY_API_KEY", "LEMONSQUEEZY_STORE_ID", "LEMONSQUEEZY_WEBHOOK_SECRET", "CAPABASE_APP_URL"].filter((k) => !env[k]?.trim());
}

/**
 * El adaptador si están `LEMONSQUEEZY_API_KEY`, `LEMONSQUEEZY_STORE_ID`, `LEMONSQUEEZY_WEBHOOK_SECRET` y
 * `CAPABASE_APP_URL`; si falta alguna, `null` (cobro manual)
 */
export function lemonSqueezyFromEnv(env: Env): ProveedorCobro | null {
  if (faltantesLemonSqueezy(env).length) return null;
  return cobroLemonSqueezy({
    clave: env.LEMONSQUEEZY_API_KEY!.trim(),
    tienda: env.LEMONSQUEEZY_STORE_ID!.trim(),
    secreto: env.LEMONSQUEEZY_WEBHOOK_SECRET!.trim(),
    appUrl: env.CAPABASE_APP_URL!.trim().replace(/\/+$/, ""),
  });
}

interface ConfigLs {
  clave: string;
  tienda: string;
  secreto: string;
  appUrl: string;
}

type Registro = Record<string, unknown>;

function cobroLemonSqueezy(c: ConfigLs): ProveedorCobro {
  /** Una llamada JSON:API; un error dice solo el status o el corte */
  const llamar = async (metodo: "GET" | "POST" | "PATCH" | "DELETE", ruta: string, cuerpo?: unknown): Promise<Registro> => {
    let res: Response;
    try {
      res = await fetch(`${API_URL}${ruta}`, {
        method: metodo,
        headers: { Authorization: `Bearer ${c.clave}`, Accept: JSON_API, ...(cuerpo !== undefined ? { "Content-Type": JSON_API } : {}) },
        ...(cuerpo !== undefined ? { body: JSON.stringify(cuerpo) } : {}),
        signal: AbortSignal.timeout(TIEMPO_MAX_MS),
      });
    } catch (e) {
      throw new Error((e as Error)?.name === "TimeoutError" ? "Lemon Squeezy no respondió a tiempo" : "Lemon Squeezy no respondió (error de red)");
    }
    if (!res.ok) {
      await res.body?.cancel().catch(() => undefined);
      throw new Error(`Lemon Squeezy respondió ${res.status}`);
    }
    let texto: string;
    try {
      texto = await res.text();
    } catch {
      throw new Error(`Lemon Squeezy respondió ${res.status} sin un cuerpo legible`);
    }
    if (!texto.trim()) return {};
    try {
      const j = JSON.parse(texto) as unknown;
      return j && typeof j === "object" ? (j as Registro) : {};
    } catch {
      throw new Error(`Lemon Squeezy respondió ${res.status} sin un JSON válido`);
    }
  };

  /** La suscripción pagada sobre la que se cambia, cancela o reanuda; sin ella, 409 sin peticiones */
  const pagada = (sus: Suscripcion): string => {
    const id = sus.suscripcionExterna?.trim() ?? "";
    if (!id) throw new HttpError(409, SIN_SUSCRIPCION_PAGADA);
    return id;
  };

  const rutaSuscripcion = (id: string) => `/v1/subscriptions/${encodeURIComponent(id)}`;
  /** Los atributos de la suscripción de Lemon Squeezy */
  const suscripcion = async (id: string): Promise<Registro> => atributos((await llamar("GET", rutaSuscripcion(id))).data);

  /**
   * Lo que confirma una factura: pagada → `pago_confirmado` en USD con la variante de su suscripción; fallida →
   * `pago_rechazado` `<id>:rechazado`; devuelta → `pago_rechazado` con `devuelto` y `<id>:devuelto`; pendiente u otra,
   * nada. El rechazo y la devolución llevan la suscripción de la factura si la trae (#91). `variante` se pide solo si
   * hace falta (una vez por llamada)
   */
  const eventosDeFactura = async (id: string, f: Registro, ctx: { orgId: string; intento?: string; variante: () => Promise<string> }): Promise<EventoCobro[]> => {
    const campo = POR_CONFIRMAR_LS.campoFactura;
    const estados = POR_CONFIRMAR_LS.estadoFactura;
    const estado = texto(f[campo.estado]);
    const suscripcionExterna = texto(f[campo.suscripcion]);
    const fecha = santiagoDay(texto(f[campo.fecha])) ?? undefined;
    // el rechazo y la devolución dicen de qué suscripción son si la factura la trae, como el pago (#91)
    const deLaSuscripcion = suscripcionExterna ? { suscripcionExterna } : {};
    if (estado === estados.fallida) return [{ tipo: "pago_rechazado", orgId: ctx.orgId, idExterno: `${id}:rechazado`, motivo: MOTIVO_RECHAZO, ...(fecha ? { fecha } : {}), ...deLaSuscripcion }];
    if (estado === estados.devuelta) {
      const monto = centavosAUsd(f[campo.total]);
      return [{ tipo: "pago_rechazado", orgId: ctx.orgId, idExterno: `${id}:devuelto`, motivo: MOTIVO_DEVUELTO, ...(fecha ? { fecha } : {}), devuelto: true, ...(monto ? { monto } : {}), ...deLaSuscripcion }];
    }
    if (estado !== estados.pagada) return [];
    if (texto(f[campo.moneda]).toUpperCase() !== "USD") throw new Error("Lemon Squeezy informó un cobro en otra moneda");
    const monto = centavosAUsd(f[campo.total]);
    if (!monto) throw new Error("Lemon Squeezy informó un importe que no se puede leer");
    if (!fecha) throw new Error("Lemon Squeezy informó un pago sin fecha válida");
    if (!suscripcionExterna) throw new Error("Lemon Squeezy informó un pago sin su suscripción");
    const variante = await ctx.variante();
    return [
      {
        tipo: "pago_confirmado",
        orgId: ctx.orgId,
        idExterno: id,
        monto,
        moneda: "USD",
        fecha,
        periodo: fecha.slice(0, 7),
        suscripcionExterna,
        ...(ctx.intento ? { intento: ctx.intento } : {}),
        ...(variante ? { variante } : {}),
      },
    ];
  };

  /** La variante de una suscripción, consultada una sola vez */
  const varianteDe = (id: string) => {
    let p: Promise<string> | undefined;
    return () => (p ??= suscripcion(id).then((a) => texto(a[POR_CONFIRMAR_LS.campoSuscripcion.variante])));
  };

  return {
    id: ID,
    moneda: "USD",

    async iniciar(org: Org, plan: Plan) {
      const variante = idEnProveedor(plan, ID);
      // `proveedorPara` ya manda a cobro manual un plan sin variante (RF-44 · respuesta P1)
      if (!variante) throw new Error("El plan no tiene variante en Lemon Squeezy");
      const intento = newId("lsi_");
      const r = await llamar("POST", "/v1/checkouts", {
        data: {
          type: "checkouts",
          attributes: {
            checkout_data: { custom: { [POR_CONFIRMAR_LS.datosPropios.empresa]: org.id, [POR_CONFIRMAR_LS.datosPropios.intento]: intento } },
            [POR_CONFIRMAR_LS.vuelta.opciones]: { [POR_CONFIRMAR_LS.vuelta.campo]: `${c.appUrl}/api/cobro/lemonsqueezy/vuelta` },
          },
          relationships: {
            store: { data: { type: "stores", id: c.tienda } },
            variant: { data: { type: "variants", id: variante } },
          },
        },
      });
      const url = texto(atributos(r.data).url);
      if (!url.startsWith("https://")) throw new Error("Lemon Squeezy no devolvió el enlace del checkout");
      return { tipo: "redirigir", url, idExterno: intento };
    },

    async cambiarPlan(sus, plan) {
      const id = pagada(sus);
      const variante = idEnProveedor(plan, ID);
      if (!/^[0-9]+$/.test(variante) || !Number.isSafeInteger(Number(variante))) throw new HttpError(409, PLAN_A_CONVENIR);
      const a = POR_CONFIRMAR_LS.cambioDePlan;
      await llamar("PATCH", rutaSuscripcion(id), { data: { type: "subscriptions", id, attributes: { [a.variante]: Number(variante), [a.sinProrrateo]: true } } });
    },

    async cancelar(sus) {
      await llamar("DELETE", rutaSuscripcion(pagada(sus)));
    },

    async reanudar(sus) {
      const id = pagada(sus);
      await llamar("PATCH", rutaSuscripcion(id), { data: { type: "subscriptions", id, attributes: { [POR_CONFIRMAR_LS.reanudar.campo]: POR_CONFIRMAR_LS.reanudar.valor } } });
    },

    async procesarNotificacion(n: NotificacionCobro) {
      const cuerpo = typeof n?.cuerpo === "string" ? n.cuerpo : "";
      const firma = (n?.cabeceras?.["x-signature"] ?? "").trim();
      if (!FIRMA_HEX.test(firma)) throw new HttpError(401, FIRMA_INVALIDA);
      const esperada = Buffer.from(createHmac("sha256", c.secreto).update(cuerpo).digest("hex"), "utf8");
      const recibida = Buffer.from(firma.toLowerCase(), "utf8");
      if (recibida.length !== esperada.length || !timingSafeEqual(recibida, esperada)) throw new HttpError(401, FIRMA_INVALIDA);

      let aviso: Registro;
      try {
        const j = JSON.parse(cuerpo) as unknown;
        aviso = j && typeof j === "object" ? (j as Registro) : {};
      } catch {
        return [];
      }
      const meta = registro(aviso.meta);
      const propios = registro(meta[POR_CONFIRMAR_LS.datosPropios.campo]);
      const orgId = texto(propios[POR_CONFIRMAR_LS.datosPropios.empresa]);
      const intento = texto(propios[POR_CONFIRMAR_LS.datosPropios.intento]);
      const data = registro(aviso.data);
      const id = texto(data.id);
      // sin la empresa en los datos propios no hay a quién aplicarlo (POR_CONFIRMAR_LS); `sincronizar` lo recupera
      if (!id || !orgId) return [];

      if (data.type === POR_CONFIRMAR_LS.tipos.factura) {
        const f = atributos((await llamar("GET", `/v1/subscription-invoices/${encodeURIComponent(id)}`)).data);
        const sub = texto(f[POR_CONFIRMAR_LS.campoFactura.suscripcion]);
        return eventosDeFactura(id, f, { orgId, ...(intento ? { intento } : {}), variante: sub ? varianteDe(sub) : async () => "" });
      }
      if (data.type === POR_CONFIRMAR_LS.tipos.suscripcion) {
        const estado = texto((await suscripcion(id))[POR_CONFIRMAR_LS.campoSuscripcion.estado]);
        // `cancelled` es la cancelación del admin, vigente y reanudable (RF-24): no se informa
        if (estado === POR_CONFIRMAR_LS.estadoSuscripcion.expirada) return [{ tipo: "suscripcion_cancelada", orgId, suscripcionExterna: id, idExterno: `${id}:expirada` }];
      }
      return [];
    },

    async sincronizar(sus) {
      const id = sus.suscripcionExterna?.trim();
      if (!id) return [];
      const sub = await suscripcion(id);
      const variante = texto(sub[POR_CONFIRMAR_LS.campoSuscripcion.variante]);
      const eventos: EventoCobro[] = [];
      for (let pagina = 1; pagina <= MAX_PAGINAS; pagina++) {
        const q = new URLSearchParams({ [POR_CONFIRMAR_LS.filtroFacturas]: id, "page[number]": String(pagina), "page[size]": String(TAMANO_PAGINA) });
        const r = await llamar("GET", `/v1/subscription-invoices?${q.toString()}`);
        for (const f of lista(r.data)) {
          const fid = texto(f.id);
          if (fid) eventos.push(...(await eventosDeFactura(fid, atributos(f), { orgId: sus.orgId, variante: async () => variante })));
        }
        const ultima = Number(texto(registro(registro(r.meta).page).lastPage));
        if (!Number.isInteger(ultima) || pagina >= ultima) break;
      }
      if (texto(sub[POR_CONFIRMAR_LS.campoSuscripcion.estado]) === POR_CONFIRMAR_LS.estadoSuscripcion.expirada) {
        eventos.push({ tipo: "suscripcion_cancelada", orgId: sus.orgId, suscripcionExterna: id, idExterno: `${id}:expirada` });
      }
      return eventos;
    },
  };
}

// ───────────────────────── ayudantes ─────────────────────────

const texto = (v: unknown): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const registro = (v: unknown): Registro => (v && typeof v === "object" && !Array.isArray(v) ? (v as Registro) : {});
const atributos = (v: unknown): Registro => registro(registro(v).attributes);
const lista = (v: unknown): Registro[] => (Array.isArray(v) ? v.filter((x): x is Registro => !!x && typeof x === "object") : []);

/**
 * Centavos enteros de Lemon Squeezy (`4900` o «4900») como USD canónico con punto y dos decimales («49.00»), sin pasar
 * por punto flotante; un importe que no es un entero de centavos no negativo da `""`
 */
export function centavosAUsd(v: unknown): string {
  const t = texto(v).trim();
  if (!/^[0-9]+$/.test(t)) return "";
  const digitos = t.replace(/^0+(?=[0-9])/, "").padStart(3, "0");
  return `${digitos.slice(0, -2)}.${digitos.slice(-2)}`;
}
