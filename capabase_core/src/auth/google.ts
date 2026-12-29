/**
 * Ingreso con Google (Spec RF-50): OpenID Connect con código, `state`, `nonce` y PKCE (S256), sin dependencias.
 *
 * - Activo solo con `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` (`ingresoGoogleActivo` de `index.ts`); se leen en cada
 *   petición. La URI de vuelta es `CAPABASE_APP_URL` + `/api/auth/google/vuelta` (S2).
 * - Lo necesario para la vuelta (`state`, `nonce`, verificador PKCE, `volver`, invitación y el token `l` del embudo) va en
 *   una cookie firmada de 10 minutos; el alta pendiente de un correo sin cuenta (con el mismo `l`), en otra igual. Ninguna
 *   lleva un token de Google.
 * - El código se cambia por el token del ID directo con el servidor de Google, por TLS: así lo admite OpenID Connect como
 *   validación del emisor (Core §3.1.3.7, punto 6). Del token del ID se validan emisor, audiencia, vencimiento y `nonce`, y
 *   se exige `email_verified`. Ningún token de Google se guarda ni se escribe en el log.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { ingresoGoogleActivo } from "../index";
import { tokenEmbudo } from "../embudo/conversion";
import { type TokenPayload, signToken, verifyToken } from "./auth";

/** Lo que se confirma con la cuenta real de Google Cloud (S3 · `06-plan-cierre-tandas.md` §5 B y C.3) */
export const POR_CONFIRMAR_GOOGLE = {
  autorizacion: "https://accounts.google.com/o/oauth2/v2/auth",
  canje: "https://oauth2.googleapis.com/token",
  emisores: ["https://accounts.google.com", "accounts.google.com"],
  alcance: "openid email profile",
  /** La URI de vuelta que se registra en Google Cloud, después de `CAPABASE_APP_URL` */
  vuelta: "/api/auth/google/vuelta",
} as const;

/** Tiempo máximo del canje del código */
const CANJE_MS = 10_000;
/** Vigencia de la cookie del inicio y de la del alta pendiente (10 minutos) */
export const GOOGLE_COOKIE_S = 600;

/** Lo que el ingreso con Google necesita del despliegue */
export interface ConfigGoogle {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

/** La configuración de las variables (leídas al llamar), o `null` si el ingreso con Google está apagado */
export function configGoogle(env: Record<string, string | undefined> = process.env): ConfigGoogle | null {
  if (!ingresoGoogleActivo(env)) return null;
  const app = (env.CAPABASE_APP_URL ?? "").trim().replace(/\/+$/, "");
  return { clientId: env.GOOGLE_CLIENT_ID!.trim(), clientSecret: env.GOOGLE_CLIENT_SECRET!.trim(), redirectUri: `${app}${POR_CONFIRMAR_GOOGLE.vuelta}` };
}

/** Lo que se guarda del inicio para la vuelta */
export interface InicioGoogle {
  state: string;
  nonce: string;
  /** Verificador PKCE (43 caracteres base64url) */
  verificador: string;
  volver: string;
  invitacion?: string;
  /** La persona aceptó los términos y la privacidad antes de ir a Google (`terminos=1` del inicio, RF-55) */
  terminos?: true;
  /** El token del embudo de venta (`l` del inicio, issue #82), tal cual; pasa al alta pendiente */
  l?: string;
}

/** Lo que el núcleo usa de la persona de Google */
export interface DatosGoogle {
  sub: string;
  email: string;
  nombre?: string;
}

/** El alta pendiente de un correo sin cuenta: la persona de Google y, si el inicio lo trajo, el token del embudo (issue #82) */
export type AltaGoogle = DatosGoogle & { l?: string };

/** Por qué no se pudo entrar: `correo` = Google no verificó el correo; `google` = cualquier otra causa */
export class ErrorGoogle extends Error {
  constructor(
    public motivo: "google" | "correo",
    mensaje: string,
  ) {
    super(mensaje);
  }
}

const azar = () => randomBytes(32).toString("base64url");

/**
 * `volver` solo si es una ruta relativa del sitio (S7, la regla de `capa_estructura_sass/src/comun/volver.ts`): lo que
 * empieza con `//`, trae `\` o caracteres de control se reemplaza por `/`
 */
export function volverSeguro(volver: unknown): string {
  if (typeof volver !== "string" || !volver.startsWith("/") || volver.startsWith("//")) return "/";
  if (volver.includes("\\") || /[\u0000-\u001f\u007f]/.test(volver)) return "/";
  return volver;
}

/**
 * Un inicio nuevo: `state`, `nonce` y verificador PKCE distintos en cada llamada. `terminos`: la persona aceptó los
 * términos antes de ir a Google (RF-55); viaja en la cookie firmada, nunca en la vuelta. `l`: el token del embudo (issue
 * #82), solo si es válido (`tokenEmbudo`); también viaja solo en la cookie
 */
export function nuevoInicio(volver: unknown, invitacion?: unknown, terminos = false, l?: unknown): InicioGoogle {
  const inv = typeof invitacion === "string" && invitacion ? invitacion.slice(0, 200) : undefined;
  const token = tokenEmbudo(l);
  return {
    state: azar(),
    nonce: azar(),
    verificador: azar(),
    volver: volverSeguro(volver),
    ...(inv ? { invitacion: inv } : {}),
    ...(terminos ? { terminos: true as const } : {}),
    ...(token ? { l: token } : {}),
  };
}

/** La URL de autorización de Google con el desafío PKCE (S256) del inicio */
export function urlAutorizacion(cfg: ConfigGoogle, ini: InicioGoogle): string {
  const q = new URLSearchParams({
    response_type: "code",
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    scope: POR_CONFIRMAR_GOOGLE.alcance,
    state: ini.state,
    nonce: ini.nonce,
    code_challenge: createHash("sha256").update(ini.verificador).digest("base64url"),
    code_challenge_method: "S256",
  });
  return `${POR_CONFIRMAR_GOOGLE.autorizacion}?${q}`;
}

/** Compara dos textos sin filtrar por el tiempo en qué carácter difieren */
export function mismoTexto(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Cambia el código por el token del ID (`POST` con cuerpo de formulario, el verificador PKCE y un tiempo máximo).
 * Cualquier falla es un `ErrorGoogle` con un motivo sin el código, el secreto ni la respuesta de Google.
 */
export async function canjearCodigo(cfg: ConfigGoogle, code: string, verificador: string): Promise<string> {
  const cuerpo = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    client_id: cfg.clientId,
    client_secret: cfg.clientSecret,
    redirect_uri: cfg.redirectUri,
    code_verifier: verificador,
  });
  let res: Response;
  try {
    res = await fetch(POR_CONFIRMAR_GOOGLE.canje, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: cuerpo.toString(),
      signal: AbortSignal.timeout(CANJE_MS),
    });
  } catch {
    throw new ErrorGoogle("google", "Google no respondió");
  }
  if (!res.ok) throw new ErrorGoogle("google", `Google respondió ${res.status}`);
  const datos = (await res.json().catch(() => null)) as { id_token?: unknown } | null;
  if (typeof datos?.id_token !== "string" || !datos.id_token) throw new ErrorGoogle("google", "Google no entregó el token del ID");
  return datos.id_token;
}

/**
 * Los datos del token del ID: emisor de Google, audiencia del cliente, vigente y con el `nonce` del inicio; y, al final,
 * el correo verificado por Google (si no, motivo `correo`). Solo se leen los datos: la firma no se valida porque el
 * token llegó directo de Google por TLS (spec §3 NO)
 */
export function leerTokenId(idToken: string, cfg: ConfigGoogle, nonce: string, ahoraMs = Date.now()): DatosGoogle {
  let c: Record<string, unknown>;
  try {
    c = JSON.parse(Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8")) as Record<string, unknown>;
  } catch {
    throw new ErrorGoogle("google", "El token del ID no se puede leer");
  }
  if (!c || typeof c !== "object") throw new ErrorGoogle("google", "El token del ID no se puede leer");
  const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
  const valido =
    (POR_CONFIRMAR_GOOGLE.emisores as readonly unknown[]).includes(c.iss) &&
    aud.includes(cfg.clientId) &&
    typeof c.exp === "number" &&
    c.exp * 1000 > ahoraMs &&
    typeof c.nonce === "string" &&
    mismoTexto(c.nonce, nonce) &&
    typeof c.sub === "string" &&
    c.sub !== "" &&
    typeof c.email === "string" &&
    c.email.includes("@");
  if (!valido) throw new ErrorGoogle("google", "El token del ID no vale");
  if (c.email_verified !== true && c.email_verified !== "true") throw new ErrorGoogle("correo", "Google no verificó el correo");
  const nombre = typeof c.name === "string" ? c.name.trim().slice(0, 120) : "";
  return { sub: c.sub as string, email: (c.email as string).trim().toLowerCase(), ...(nombre ? { nombre } : {}) };
}

/**
 * Las cookies firmadas del ingreso con Google: la del inicio y la del alta pendiente, cada una con su llave derivada del
 * secreto del motor y vencida a los 10 minutos
 */
export class CookiesGoogle {
  constructor(private secreto: () => string) {}

  private llave(uso: "inicio" | "alta"): string {
    return createHmac("sha256", this.secreto()).update(`capabase:google:${uso}`).digest("base64url");
  }

  private firmar(uso: "inicio" | "alta", datos: object): string {
    return signToken({ uid: "", oid: "", ...datos, exp: Date.now() + GOOGLE_COOKIE_S * 1000 } as TokenPayload, this.llave(uso));
  }

  firmarInicio(ini: InicioGoogle): string {
    return this.firmar("inicio", { g: ini });
  }

  /** El inicio de una cookie firmada y vigente, o `null` */
  leerInicio(valor: string | null): InicioGoogle | null {
    const p = verifyToken(valor, this.llave("inicio")) as (TokenPayload & { g?: InicioGoogle }) | null;
    const g = p?.g;
    if (!g || typeof g.state !== "string" || typeof g.nonce !== "string" || typeof g.verificador !== "string") return null;
    const { terminos, l, ...resto } = g;
    const token = tokenEmbudo(l);
    return { ...resto, volver: volverSeguro(g.volver), ...(terminos === true ? { terminos: true as const } : {}), ...(token ? { l: token } : {}) };
  }

  firmarAlta(d: AltaGoogle): string {
    return this.firmar("alta", { g: d });
  }

  /** El alta pendiente de una cookie firmada y vigente, o `null` */
  leerAlta(valor: string | null): AltaGoogle | null {
    const p = verifyToken(valor, this.llave("alta")) as (TokenPayload & { g?: AltaGoogle }) | null;
    const g = p?.g;
    return g && typeof g.sub === "string" && g.sub && typeof g.email === "string" && g.email ? g : null;
  }
}
