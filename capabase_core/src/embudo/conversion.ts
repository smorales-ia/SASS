/**
 * Aviso de conversión al embudo de venta (issue #82, respuestas P1–P6): cuando una cuenta que llegó desde el embudo (guardó
 * el token `l` del enlace de entrada) se crea, paga su primer plan o se le cierra la cancelación, el núcleo manda un
 * `POST <EMBUDO_URL>/api/conversion` firmado para que el embudo una el lead con la cuenta.
 *
 * - Activo solo con `EMBUDO_URL`, `CONVERSION_HMAC_SECRET` y `EMBUDO_SAAS` (leídas en cada aviso); sin una, no se llama.
 * - Solo para una empresa que guardó `l` (`Org.embudo`) y cuya persona admin más antigua aceptó la privacidad
 *   (`User.terminos.fecha`): sin esa fecha no se envía (un pack sin términos nunca avisa) y no se inventa una (ADR-010).
 * - Cuerpo JSON `{ saas, evento, plan?, idExterno, email, token, privacidadAceptadaEn }`; `idExterno` = id de la empresa.
 * - Firma `X-Iapro-Firma: t=<unix>,v1=<hex>` con `hex` = HMAC-SHA256 de `<t>.<cuerpo>` con el secreto.
 * - Reintenta 2 veces (a 1 s y a 2 s) ante un 5xx o un error de red (cada intento con tope de 10 s); un 4xx no se
 *   reintenta. Deja una sola línea de log al no entregarse, con el evento y el status: nunca el cuerpo, el correo, el
 *   token ni el secreto.
 * - Nunca lanza y nadie lo espera (`void`): un embudo caído no cambia el alta, el pago ni el cierre.
 */
import { createHmac } from "node:crypto";
import type { Store } from "../store/store";
import type { Org, User } from "../types";

/** Largo máximo del token `l` que se guarda (respuesta P1): uno más largo no se guarda ni se recorta */
export const TOPE_TOKEN_EMBUDO = 2048;
/** Esperas antes de cada reintento */
const ESPERAS_MS = [1_000, 2_000] as const;
/** Tope de cada intento: vencido cuenta como error de red */
const INTENTO_MS = 10_000;

export type EventoConversion = "cuenta_creada" | "plan_contratado" | "cuenta_cancelada";

/** Lo que el aviso necesita del despliegue */
export interface ConfigEmbudo {
  /** `<EMBUDO_URL>/api/conversion` */
  url: string;
  secreto: string;
  /** Nombre del SaaS en el embudo (`EMBUDO_SAAS`) */
  saas: string;
}

export interface CuerpoConversion {
  saas: string;
  evento: EventoConversion;
  plan?: string;
  idExterno: string;
  email: string;
  token: string;
  privacidadAceptadaEn: string;
}

/** La configuración de las tres variables, o `null` si falta alguna (entonces no se avisa nada, respuesta P6) */
export function configEmbudo(env: Record<string, string | undefined> = process.env): ConfigEmbudo | null {
  const base = (env.EMBUDO_URL ?? "").trim().replace(/\/+$/, "");
  const secreto = (env.CONVERSION_HMAC_SECRET ?? "").trim();
  const saas = (env.EMBUDO_SAAS ?? "").trim();
  if (!base || !secreto || !saas) return null;
  let url: URL;
  try {
    url = new URL(`${base}/api/conversion`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  return { url: url.toString(), secreto, saas };
}

/** El token `l` tal cual, sin decodificar ni recortar; vacío, que no es texto o de más de 2 048 caracteres: `undefined` */
export function tokenEmbudo(l: unknown): string | undefined {
  return typeof l === "string" && l.length > 0 && l.length <= TOPE_TOKEN_EMBUDO ? l : undefined;
}

/** `t=<unix>,v1=<hex>`: HMAC-SHA256 de `<t>.<cuerpo>` (el cuerpo tal cual se envía) */
export function firmaConversion(secreto: string, cuerpo: string, ahoraMs = Date.now()): string {
  const t = Math.floor(ahoraMs / 1000);
  return `t=${t},v1=${createHmac("sha256", secreto).update(`${t}.${cuerpo}`).digest("hex")}`;
}

/** Con el `setTimeout` global: lo simulan las pruebas */
const esperar = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * Envía el aviso: 1 intento y hasta 2 reintentos ante un 5xx o un error de red; un 4xx (u otro status que no es 2xx ni 5xx)
 * no se reintenta. `true` si el embudo respondió 2xx. Nunca lanza; al no entregarse deja una línea de log con el evento y
 * el status (o el tipo de error), sin el cuerpo
 */
export async function enviarConversion(cfg: ConfigEmbudo, cuerpo: CuerpoConversion): Promise<boolean> {
  const crudo = JSON.stringify(cuerpo);
  let falla = "";
  for (let intento = 0; intento <= ESPERAS_MS.length; intento++) {
    if (intento > 0) await esperar(ESPERAS_MS[intento - 1]);
    try {
      const res = await fetch(cfg.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Iapro-Firma": firmaConversion(cfg.secreto, crudo) },
        body: crudo,
        signal: AbortSignal.timeout(INTENTO_MS),
      });
      // la respuesta no se lee: puede traer de vuelta datos de la persona
      void res.body?.cancel().catch(() => undefined);
      if (res.ok) return true;
      falla = `respondió ${res.status}`;
      if (res.status < 500) break;
    } catch (e) {
      falla = `no respondió (${e instanceof Error ? e.name : "error"})`;
    }
  }
  console.error(`[capabase] el aviso ${cuerpo.evento} al embudo no se entregó: ${falla}`);
  return false;
}

/**
 * Avisa `evento` de la empresa al embudo, si corresponde: con las tres variables, con el token guardado y con la fecha de
 * aceptación de la persona admin más antigua (su correo va en el aviso). `plan_contratado` sale una sola vez por empresa:
 * la marca `embudo.planAvisado` se deja antes de enviar. Se llama con `void` después del cambio que lo origina; nunca lanza
 */
export async function avisarConversion(store: Store, orgId: string, evento: EventoConversion, plan?: string): Promise<void> {
  try {
    const cfg = configEmbudo();
    if (!cfg) return;
    const orgs = store.collection<Org>("orgs");
    const org = await orgs.get(orgId);
    const token = tokenEmbudo(org?.embudo?.token);
    if (!org || !token) return;
    if (evento === "plan_contratado" && org.embudo?.planAvisado) return;
    const admins = await store.collection<User>("users").find({ orgId, role: "admin" });
    const quien = admins.sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
    const fecha = quien?.terminos?.fecha;
    if (!quien || !fecha) return;
    if (evento === "plan_contratado") {
      await orgs.update(org.id, (o) => {
        if (o.embudo) o.embudo.planAvisado = true;
      });
    }
    await enviarConversion(cfg, { saas: cfg.saas, evento, ...(plan ? { plan } : {}), idExterno: org.id, email: quien.email, token, privacidadAceptadaEn: fecha });
  } catch (e) {
    console.error(`[capabase] el aviso ${evento} al embudo no se pudo preparar: ${e instanceof Error ? e.name : "error"}`);
  }
}
