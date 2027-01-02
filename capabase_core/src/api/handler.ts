/**
 * API HTTP completa del núcleo, con Request/Response estándar (Next.js App
 * Router, Hono, Bun, etc.). Cada SaaS la monta con un solo archivo:
 *
 *   // app/api/[...path]/route.ts
 *   import { handlers } from "@/lib/capabase";
 *   export const { GET, POST, PATCH, PUT, DELETE } = handlers;
 */
import type { Capabase, FiltrosLista } from "../engine/capabase";
import type { OutputFormat, Role, Session } from "../types";
import { XLSX_MIME } from "../reportes/exportar";
import { HttpError, textoTope } from "../util/misc";
import { avisarError } from "../util/errores";
import { FILE_SECURITY_HEADERS, detectFileType, isInlineMime } from "../util/file-type";
import { sessionCookieName } from "../index";
import { RUTAS, type Ruta, claveRuta, resolverRuta } from "./rutas";
import { planesVisibles, todosLosPlanes } from "../plataforma/planes";
import { diasPrueba } from "../plataforma/suscripciones";
import { type OperadorPublico, SESION_OPERADOR_S, operadorCookieName } from "../plataforma/operadores";
import { type AccionEmpresa, PANTALLA_PLAN, enlaceApp } from "../plataforma/acciones";
import { SOPORTE_COOKIE_S } from "../plataforma/soporte";
import { facturaDe, historialDe } from "../cobro/historial";
import { exigirSecretoCron } from "../tareas/tareas";
import { leerAviso } from "../entrada/brevo";
import { estadoBienvenida, ocultarLista, omitirPaso } from "../bienvenida/estado";
import { crearTrabajoDeMuestra } from "../bienvenida/muestra";
import { Intentos } from "../auth/intentos";
import { MENSAJE_CONTACTO_LARGO } from "../plataforma/contactos";
import { CARPETA_COOKIE_S, PANTALLA_CARPETA } from "../carpeta/conexion";
import { ErrorGoogle, GOOGLE_COOKIE_S, type ConfigGoogle, canjearCodigo, configGoogle, leerTokenId, mismoTexto, nuevoInicio, urlAutorizacion } from "../auth/google";

/** La ruta de las tareas programadas (RF-28): sin sesión de operador y fuera de `CAPABASE_OPERADOR_IPS` */
const RUTA_TAREAS = "POST plataforma/tareas";
/** La salud del servicio: la única ruta que no espera las diarias del arranque (RF-28, tarea 63) */
const RUTA_SALUD = "GET health";

/** Firma compatible con la validación de tipos de rutas de Next.js 15 (`app/api/[...path]/route.ts`) */
type Ctx = { params: Promise<{ path: string[] }> };
type Handler = (req: Request, ctx: Ctx) => Promise<Response>;

function json(data: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
}

function readCookie(req: Request, name: string): string | null {
  const raw = req.headers.get("cookie") ?? "";
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}

/** Cookie de sesión: `Lax` la de usuario; `Strict` la del operador (RF-14) */
function sessionCookie(name: string, token: string, maxAgeSec: number, sameSite: "Lax" | "Strict" = "Lax") {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${name}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=${sameSite}; Max-Age=${maxAgeSec}${secure}`;
}

/** Ruta de las cookies del ingreso con Google (RF-50): solo viajan a `auth/google*` */
const RUTA_COOKIES_GOOGLE = "/api/auth/google";

/** Cookie del inicio o del alta pendiente con Google: firmada, `HttpOnly`, `Lax` (la vuelta llega desde Google) */
function cookieGoogle(name: string, valor: string, maxAgeSec: number) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${name}=${encodeURIComponent(valor)}; Path=${RUTA_COOKIES_GOOGLE}; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure}`;
}

/** Cookie del inicio de la conexión de la carpeta (#67 RF-77): firmada, `HttpOnly`, `Lax` (la vuelta llega del proveedor) */
function cookieCarpeta(name: string, valor: string, maxAgeSec: number) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${name}=${encodeURIComponent(valor)}; Path=/api/carpeta; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${secure}`;
}

/** Respuesta con varias cookies (`Set-Cookie` repetida): una redirección (`body` nulo) o un JSON */
function conCookies(status: number, cookies: string[], data?: unknown, location?: string) {
  const h = new Headers({ "Cache-Control": "no-store" });
  if (location) h.set("Location", location);
  if (data !== undefined) h.set("Content-Type", "application/json; charset=utf-8");
  for (const c of cookies) h.append("Set-Cookie", c);
  return new Response(data !== undefined ? JSON.stringify(data) : null, { status, headers: h });
}

/** Tope del cuerpo JSON de las rutas públicas nuevas que escriben (RO-110): un pedido de este tamaño no lo necesita */
const TOPE_JSON_PUBLICO = 16 * 1024;
/**
 * Tope del cuerpo JSON de las rutas que no exigen sesión (#158 · RO-110): entrar, crear cuenta, verificar el correo,
 * recuperar y reiniciar la clave, aceptar una invitación y las tres de la consola mandan pedidos diminutos
 */
const TOPE_JSON_SIN_SESION = 64 * 1024;
/**
 * Tope del cuerpo JSON del resto de las rutas (#158 · RO-110): holgado para una revisión que guarda varios textos
 * largos a la vez (`MAX_LONGTEXT` son 30.000 caracteres por campo), pero ninguna ruta lee sin tope
 */
const TOPE_JSON_SESION = 1024 * 1024;
const ALGO_NO_SALIO = "Algo no salió bien. Inténtalo de nuevo.";
const REGISTRO_CERRADO = "El registro está cerrado. Pide una invitación a tu administrador.";

/** Cuerpo JSON acotado (RO-110): más grande que el tope, 400 sin leer el resto; ilegible o que no es un objeto, vacío */
async function bodyAcotado<T = Record<string, unknown>>(req: Request): Promise<T> {
  const largo = Number(req.headers.get("content-length"));
  if (Number.isFinite(largo) && largo > TOPE_JSON_PUBLICO) throw new HttpError(400, ALGO_NO_SALIO);
  const bytes = await bytesConTope(req, TOPE_JSON_PUBLICO, () => new HttpError(400, ALGO_NO_SALIO));
  try {
    const b: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return (b !== null && typeof b === "object" ? b : {}) as T;
  } catch {
    return {} as T;
  }
}

/**
 * Cuerpo JSON de `POST contacto` (RF-54 · RO-110): el mismo tope de 16 KB que `bodyAcotado`, pero lo que lo pasa
 * responde 413 con un texto que le dice a la persona qué hacer. Ilegible o que no es un objeto: vacío
 */
async function cuerpoContacto(req: Request): Promise<Record<string, unknown>> {
  const largo = Number(req.headers.get("content-length"));
  if (Number.isFinite(largo) && largo > TOPE_JSON_PUBLICO) throw new HttpError(413, MENSAJE_CONTACTO_LARGO);
  const bytes = await bytesConTope(req, TOPE_JSON_PUBLICO, () => new HttpError(413, MENSAJE_CONTACTO_LARGO));
  try {
    const b: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return (b !== null && typeof b === "object" ? b : {}) as Record<string, unknown>;
  } catch {
    return {};
  }
}

/** Protección CSRF básica para cookies: una mutación con cabecera `origin` debe venir del mismo origen */
function exigirMismoOrigen(req: Request, url: URL) {
  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== (req.headers.get("x-forwarded-host") ?? url.host)) throw new HttpError(403, "Origen no permitido");
}

/**
 * IP del cliente para el límite de intentos, la lista de IP de operadores y el registro de sesión. Primero `x-real-ip`,
 * que el borde de Railway fija con la IP que abrió la conexión; si no viene, el último valor no vacío de
 * `x-forwarded-for`, el que agregó el último proxy. Lo que el cliente escribe al principio de esa cabecera no cuenta.
 */
export function ipCliente(req: Request): string {
  const real = req.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const valores = (req.headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  return valores[valores.length - 1] ?? "";
}

/** Margen para el sobre multipart: separadores, cabeceras de cada parte y campos de texto como el folio */
const MARGEN_MULTIPART = 64 * 1024;

/** Tope del cuerpo de una notificación de pasarela (ruta pública): nunca se lee en memoria más allá de él */
const TOPE_NOTIFICACION = 64 * 1024;
const NOTIFICACION_GRANDE = "La notificación es demasiado grande";

/**
 * El cuerpo leído por trozos con su tope (#63 · RO-110): sin `content-length` (o con uno falso), apenas se pasa del tope
 * se corta el flujo y se lanza `error`; nunca se lee entero en memoria.
 */
async function bytesConTope(req: Request, tope: number, error: () => HttpError): Promise<Uint8Array<ArrayBuffer>> {
  if (!req.body) return new Uint8Array(0);
  const lector = req.body.getReader();
  const trozos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.byteLength;
    if (total > tope) {
      await lector.cancel().catch(() => undefined);
      throw error();
    }
    trozos.push(value);
  }
  const bytes = new Uint8Array(total);
  let desde = 0;
  for (const t of trozos) {
    bytes.set(t, desde);
    desde += t.byteLength;
  }
  return bytes;
}

/**
 * El cuerpo de una notificación de pasarela con su tope (#63 · RO-110): con `content-length` mayor, 413 sin leer nada;
 * sin esa cabecera (o con una falsa) se lee por trozos y, apenas se pasa del tope, se corta el flujo y 413.
 */
async function textoNotificacion(req: Request, tope = TOPE_NOTIFICACION): Promise<string> {
  const largo = Number(req.headers.get("content-length"));
  if (Number.isFinite(largo) && largo > tope) throw new HttpError(413, NOTIFICACION_GRANDE);
  return new TextDecoder().decode(await bytesConTope(req, tope, () => new HttpError(413, NOTIFICACION_GRANDE))); // como `req.text()`
}

/**
 * Tope del aviso de correo de entrada (#66 RF-69 · S10): trae el cuerpo del correo (con su historial) pero no los
 * adjuntos, que se bajan aparte con su tope
 */
const TOPE_AVISO_CORREO = 1024 * 1024;

/**
 * Corte previo de una ruta de archivo: si `content-length` viene y supera el tope de un archivo más el sobre, 413 con el
 * texto del tope sin leer el cuerpo (#63 RF-22).
 */
function exigirLargo(req: Request, maxBytes: number): void {
  const largo = Number(req.headers.get("content-length"));
  if (Number.isFinite(largo) && largo > maxBytes + MARGEN_MULTIPART) throw new HttpError(413, textoTope(maxBytes));
}

/**
 * Los bytes del formulario de una ruta de archivo, acotados al tope de un archivo más el sobre multipart (#63 RF-22 ·
 * RO-110): con `content-length` mayor, 413 sin leer nada; sin él, se lee por trozos y se corta al pasar el tope. Un
 * archivo por petición: varios que juntos pasan el tope también son 413. El error del tope es siempre un `HttpError`.
 */
async function cuerpoDeArchivo(req: Request, maxBytes: number): Promise<Uint8Array<ArrayBuffer>> {
  exigirLargo(req, maxBytes);
  return bytesConTope(req, maxBytes + MARGEN_MULTIPART, () => new HttpError(413, textoTope(maxBytes)));
}

/** El `FormData` de los bytes ya acotados, con el `content-type` (y su `boundary`) de la petición */
function formularioDe(req: Request, bytes: Uint8Array<ArrayBuffer>): Promise<FormData> {
  const tipo = req.headers.get("content-type");
  return new Response(bytes, tipo ? { headers: { "content-type": tipo } } : undefined).formData();
}

/** El formulario de una ruta de archivo con su tope (`cuerpoDeArchivo`) */
async function formularioConTope(req: Request, maxBytes: number): Promise<FormData> {
  return formularioDe(req, await cuerpoDeArchivo(req, maxBytes));
}

/**
 * Cuerpo JSON de la petición con su tope (#158 · RO-110): con `content-length` mayor, 413 sin leer nada; sin él o con
 * uno falso, se corta el flujo apenas se pasa. Uno ilegible o que no es un objeto (p. ej. `null`) cuenta como vacío y
 * la ruta responde su 400. El tope de las rutas sin sesión lo pasa cada una: `TOPE_JSON_SIN_SESION`
 */
async function body<T = Record<string, unknown>>(req: Request, tope: number = TOPE_JSON_SESION): Promise<T> {
  const largo = Number(req.headers.get("content-length"));
  if (Number.isFinite(largo) && largo > tope) throw new HttpError(413, ALGO_NO_SALIO);
  const bytes = await bytesConTope(req, tope, () => new HttpError(413, ALGO_NO_SALIO));
  try {
    const b: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return (b !== null && typeof b === "object" ? b : {}) as T;
  } catch {
    return {} as T;
  }
}

/**
 * Los filtros de la lista de trabajos en la URL, los mismos en `GET jobs` y `GET jobs/export` (#66 RF-74). RF-62:
 * `sel.<catálogo>=<itemId>` filtra por el ítem elegido de cada mantenedor y `archived=1`, solo lo archivado; #66 RF-67:
 * `stage=a,b` filtra por etapa
 */
function filtrosDeLista(q: URLSearchParams): FiltrosLista {
  const selections: Record<string, string> = {};
  for (const [k, v] of q) if (k.startsWith("sel.") && k.length > 4 && v) selections[k.slice(4)] = v;
  return {
    search: q.get("q") ?? undefined,
    status: q.get("status") ?? undefined,
    templateId: q.get("template") ?? undefined,
    from: q.get("from") ?? undefined,
    to: q.get("to") ?? undefined,
    selections,
    archived: q.get("archived") === "1" || q.get("archived") === "true",
    stage: q.get("stage") ?? undefined,
  };
}

function contentDisposition(fileName: string, inline: boolean) {
  const ascii = fileName.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "'");
  return `${inline ? "inline" : "attachment"}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

/**
 * Toda respuesta con un archivo se arma aquí (RF-45): tipo, disposición, `nosniff` y la CSP que no ejecuta código.
 * Una ruta nueva que entregue un archivo pasa por esta función y no puede saltarse esas cabeceras.
 */
function conArchivo(cuerpo: Uint8Array<ArrayBuffer> | string, a: { mime: string; fileName: string; inline: boolean }, extra: Record<string, string> = {}) {
  return new Response(cuerpo, { headers: { "Content-Type": a.mime, "Content-Disposition": contentDisposition(a.fileName, a.inline), ...extra, ...FILE_SECURITY_HEADERS } });
}

/** Lo que recibe la acción de una ruta: la petición, su URL, los segmentos variables del patrón (`:id` → `p.id`) y la IP */
interface Peticion {
  req: Request;
  url: URL;
  p: Record<string, string>;
  ip: string;
}
/** Lo que recibe la acción de una ruta con sesión: además, la sesión y el id de su registro (`sid`) */
type ConSesion = Peticion & { s: Session; sid: string };
/** Lo que recibe la acción de una ruta con sesión de operador: además, el operador */
type ConOperador = Peticion & { op: OperadorPublico };
type Accion<X> = (x: X) => Response | Promise<Response>;

/** Token de la petición: `Authorization: Bearer` o la cookie de sesión */
function tokenDe(req: Request, cookie: string): string | null {
  return req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || readCookie(req, cookie);
}

export function createHandlers(app: Capabase): { GET: Handler; POST: Handler; PATCH: Handler; PUT: Handler; DELETE: Handler } {
  const COOKIE = sessionCookieName(app.pack.id);
  /** Conteos por IP de las rutas públicas (RF-47): viven en el `Store`, igual que los de RF-05 */
  const intentos = new Intentos(app.store);

  /** Las rutas `cobro/:proveedor/*` existen solo para el proveedor elegido, y nunca para `manual`: si no, 404 */
  const proveedorDeRuta = (id: string) => {
    const elegido = app.cobro.proveedor;
    if (id !== elegido.id || elegido.id === "manual") throw new HttpError(404, "Ruta no encontrada");
    return elegido;
  };
  /**
   * Vuelta del navegador desde la pasarela: si el adaptador sabe consultarla (`procesarVuelta`), aplica solo lo que sale
   * de esa consulta (nunca un pago: lo confirma la notificación) y redirige a la pantalla del plan. Una consulta fallida
   * no cambia nada ni impide la redirección: la notificación o la sincronización recuperan el pago.
   */
  const vueltaDePago = async (id: string, url: URL) => {
    const proveedor = proveedorDeRuta(id);
    if (proveedor.procesarVuelta) {
      try {
        await app.cobro.aplicar(proveedor.id, await proveedor.procesarVuelta(Object.fromEntries(url.searchParams)));
      } catch (e) {
        console.error(`[capabase] la vuelta de ${proveedor.id} no pudo consultar al proveedor: ${(e as Error)?.message ?? e}`);
      }
    }
    return new Response(null, { status: 303, headers: { Location: enlaceApp(`${PANTALLA_PLAN}?pago=confirmando`), "Cache-Control": "no-store" } });
  };

  // ── carpeta del cliente (#67 RF-77): la cookie firmada del inicio solo viaja a `carpeta/*` ──
  const COOKIE_CARPETA = `${COOKIE}_carpeta`;

  // ── ingreso con Google (RF-50) ──
  const COOKIE_GOOGLE = `${COOKIE}_google`;
  const COOKIE_GOOGLE_ALTA = `${COOKIE}_google_alta`;
  const agenteDe = (req: Request) => req.headers.get("user-agent") ?? "";
  /** La configuración de Google leída en esta petición; sin las dos variables la ruta no existe (404) */
  const exigirGoogle = (): ConfigGoogle => {
    const cfg = configGoogle(process.env);
    if (!cfg) throw new HttpError(404, "Ruta no encontrada");
    return cfg;
  };
  /** Redirección 303 a una pantalla de la app; siempre borra la cookie del inicio, que sirve una sola vez */
  const volverALaApp = (ruta: string, cookies: string[] = []) =>
    conCookies(303, [cookieGoogle(COOKIE_GOOGLE, "", 0), ...cookies], undefined, enlaceApp(ruta));
  /**
   * La vuelta: `state` igual al de la cookie, canje del código con PKCE y validación del token del ID (`auth/google.ts`);
   * después decide el motor. Un error no deja nada escrito ni el código, el secreto o la respuesta de Google en el log
   */
  const vueltaDeGoogle = async ({ req, url, ip }: Peticion) => {
    const cfg = exigirGoogle();
    const ini = app.cookiesGoogle.leerInicio(readCookie(req, COOKIE_GOOGLE));
    const state = url.searchParams.get("state") ?? "";
    const code = url.searchParams.get("code") ?? "";
    if (!ini || !state || !code || !mismoTexto(state, ini.state)) return volverALaApp("/entrar?error=google");
    let datos;
    try {
      datos = leerTokenId(await canjearCodigo(cfg, code, ini.verificador), cfg, ini.nonce);
    } catch (e) {
      if (e instanceof ErrorGoogle && e.motivo === "correo") return volverALaApp("/entrar?error=google_correo");
      console.error(`[capabase] el ingreso con Google no se completó: ${e instanceof ErrorGoogle ? e.message : "error inesperado"}`);
      return volverALaApp("/entrar?error=google");
    }
    let r;
    try {
      r = await app.entrarConGoogle(datos, ini.invitacion, { ip, agente: agenteDe(req) }, ini.terminos === true);
    } catch (e) {
      // un fallo del almacén o un 409 no deja al navegador con el JSON crudo: vuelve a Entrar con el aviso genérico
      console.error(`[capabase] el ingreso con Google no se completó: ${e instanceof HttpError ? e.status : "error inesperado"}`);
      return volverALaApp("/entrar?error=google");
    }
    const invitacion = ini.invitacion ? `/acceso/invitacion?t=${encodeURIComponent(ini.invitacion)}` : "";
    switch (r.tipo) {
      case "sesion":
        return volverALaApp(ini.volver, [sessionCookie(COOKIE, r.token, 14 * 86400)]);
      case "alta":
        // el token del embudo (issue #82) pasa del inicio al alta pendiente, solo en la cookie firmada
        return volverALaApp(`/acceso/google?volver=${encodeURIComponent(ini.volver)}`, [
          cookieGoogle(COOKIE_GOOGLE_ALTA, app.cookiesGoogle.firmarAlta({ ...datos, ...(ini.l ? { l: ini.l } : {}) }), GOOGLE_COOKIE_S),
        ]);
      case "invitacion_vencida":
        return volverALaApp(invitacion);
      case "invitacion_otro_correo":
        return volverALaApp(`${invitacion}&error=google_otro_correo`);
      // la versión de los términos cambió (RF-55): Entrar muestra el paso y repite el ingreso con `terminos=1`
      case "terminos_pendientes":
        return volverALaApp(`/entrar?terminos=pendiente&volver=${encodeURIComponent(ini.volver)}`);
      // segundo factor activo o exigido (RF-51): sin sesión; el paso va en el fragmento, que no llega al servidor ni sale
      // en `Referer`, y Entrar lo borra al leerlo. En la consulta solo va `volver`
      case "segundo_factor":
        return volverALaApp(`/entrar?volver=${encodeURIComponent(ini.volver)}#${new URLSearchParams(r.paso).toString()}`);
      default:
        return volverALaApp("/entrar?error=google");
    }
  };

  // ── públicas (las de `RUTAS` con `sesion: false`) ──
  const publicas: Record<string, Accion<Peticion>> = {
    "GET health": () => json({ ok: true, pack: app.pack.id, ai: app.gateway.provider }),
    "GET pack": () => json(app.packInfo()),
    // Límite por IP (RF-47): el bloqueo de la IP va antes que el de correo + IP (RF-05) y que la contraseña; solo un 401
    // suma a su conteo, y entrar bien no lo reinicia
    "POST auth/login": async ({ req, ip }) => {
      await intentos.comprobarIp(ip);
      const b = await body<{ email: string; password: string; aceptaTerminos?: unknown }>(req, TOPE_JSON_SIN_SESION);
      const r = await app.entrar(b.email, b.password, ip, req.headers.get("user-agent") ?? "", { aceptaTerminos: b.aceptaTerminos }).catch(async (e: unknown) => {
        if (e instanceof HttpError && e.status === 401) await intentos.falloIp(ip);
        throw e;
      });
      // con la versión de los términos cambiada (RF-55) la contraseña sola no abre sesión: se repite con `aceptaTerminos`
      if ("terminosPendientes" in r) return json({ terminosPendientes: true });
      // con el segundo factor (RF-51) la contraseña sola no abre sesión: sale el paso, sin cookie
      if ("paso" in r) return json(r.paso);
      return json(r.session, 200, { "Set-Cookie": sessionCookie(COOKIE, r.token, 14 * 86400) });
    },
    // Segundo paso (RF-51): la misma cookie de sesión de `auth/login`; al inscribir, además los códigos de respaldo
    "POST auth/login/totp": async ({ req, url, ip }) => {
      exigirMismoOrigen(req, url);
      const b = await bodyAcotado<{ challenge?: unknown; code?: unknown }>(req);
      const { token, session, backupCodes } = await app.loginTotp(b.challenge, b.code, ip, agenteDe(req));
      return json({ ...session, ...(backupCodes ? { backupCodes } : {}) }, 200, { "Set-Cookie": sessionCookie(COOKIE, token, 14 * 86400) });
    },
    // Ingreso con Google (RF-50): el inicio guarda `state`, `nonce`, el verificador PKCE, `volver` y la invitación en su
    // cookie; también `terminos=1` (RF-55), obligatorio con una invitación cuando el pack trae sus términos, y el token
    // `l` del embudo de venta (issue #82)
    "GET auth/google": async ({ url }) => {
      const cfg = exigirGoogle();
      const terminos = url.searchParams.get("terminos") === "1";
      if (url.searchParams.get("invitacion")) app.exigirTerminos(terminos);
      const ini = nuevoInicio(url.searchParams.get("volver"), url.searchParams.get("invitacion"), terminos, url.searchParams.get("l"));
      return conCookies(302, [cookieGoogle(COOKIE_GOOGLE, app.cookiesGoogle.firmarInicio(ini), GOOGLE_COOKIE_S)], undefined, urlAutorizacion(cfg, ini));
    },
    "GET auth/google/vuelta": vueltaDeGoogle,
    // Alta con Google: solo con la cookie del alta pendiente (10 minutos, firmada) y con el registro abierto
    "POST auth/google/cuenta": async ({ req, url, ip }) => {
      exigirGoogle();
      exigirMismoOrigen(req, url);
      if (process.env.CAPABASE_ALLOW_SIGNUP === "false") throw new HttpError(403, REGISTRO_CERRADO);
      // los mismos 5 por hora por IP de `auth/register` (RF-47), antes de crear nada; cuenta también el 400 y el 409
      await intentos.pedidoPorIp("crear-cuenta", ip);
      const alta = app.cookiesGoogle.leerAlta(readCookie(req, COOKIE_GOOGLE_ALTA));
      if (!alta) throw new HttpError(400, ALGO_NO_SALIO);
      const b = await bodyAcotado<{ orgName?: unknown; aceptaTerminos?: unknown }>(req);
      app.exigirTerminos(b.aceptaTerminos);
      const { token, session } = await app.crearCuentaConGoogle(alta, typeof b.orgName === "string" ? b.orgName : "", { ip, agente: agenteDe(req) }, b.aceptaTerminos, alta.l);
      return conCookies(201, [sessionCookie(COOKIE, token, 14 * 86400), cookieGoogle(COOKIE_GOOGLE_ALTA, "", 0)], session);
    },
    "POST auth/register": async ({ req, ip }) => {
      if (process.env.CAPABASE_ALLOW_SIGNUP === "false") throw new HttpError(403, REGISTRO_CERRADO);
      // 5 por hora por IP (RF-47), antes de crear nada; cuenta todo pedido, también el que termina en 400 o 409
      await intentos.pedidoPorIp("crear-cuenta", ip);
      // `l`: el token del embudo de venta (issue #82), que el motor guarda tal cual si es válido
      const b = await body<{ orgName: string; name: string; email: string; password: string; aceptaTerminos?: unknown; l?: unknown }>(req, TOPE_JSON_SIN_SESION);
      // con los términos del pack (RF-55), sin aceptarlos no se crea nada
      app.exigirTerminos(b.aceptaTerminos);
      const { token, session } = await app.register(b, { ip, agente: req.headers.get("user-agent") ?? "" });
      return json(session, 201, { "Set-Cookie": sessionCookie(COOKIE, token, 14 * 86400) });
    },
    // Salir no exige sesión: revoca la del token que trae, si vale, y borra la cookie
    "POST auth/logout": async ({ req }) => {
      await app.sesiones.revocarToken(tokenDe(req, COOKIE));
      return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(COOKIE, "", 0) });
    },
    // Enlaces de un solo uso del correo (RF-06…RF-09): sin sesión, el enlace puede abrirse en otro navegador
    "POST auth/verify": async ({ req }) => (await app.verificacion.verificar((await body<{ token?: unknown }>(req, TOPE_JSON_SIN_SESION)).token), json({ ok: true })),
    // 10 por hora por IP (RF-47): la única excepción a la respuesta siempre igual de RF-07
    "POST auth/forgot": async ({ req, ip }) => {
      await intentos.pedidoPorIp("recuperar", ip);
      return json(await app.recuperacion.pedir((await body<{ email?: unknown }>(req, TOPE_JSON_SIN_SESION)).email));
    },
    "POST auth/reset": async ({ req }) => {
      const b = await body<{ token?: unknown; password?: unknown }>(req, TOPE_JSON_SIN_SESION);
      await app.recuperacion.restablecer(b.token, b.password);
      return json({ ok: true });
    },
    "GET auth/invitation/:token": async ({ p }) => json(await app.invitation(p.token)),
    "POST auth/invitation/:token/accept": async ({ req, p, ip }) => {
      const b = await body<{ name?: unknown; password?: unknown; aceptaTerminos?: unknown }>(req, TOPE_JSON_SIN_SESION);
      // con los términos del pack (RF-55), sin aceptarlos la invitación no se gasta (respuesta RF-55 · P2)
      app.exigirTerminos(b.aceptaTerminos);
      const { token, session } = await app.acceptInvitation(p.token, b, { ip, agente: req.headers.get("user-agent") ?? "" });
      return json(session, 201, { "Set-Cookie": sessionCookie(COOKIE, token, 14 * 86400) });
    },
    // Página de contacto (RF-54): mismo origen (403) y tope de 16 KB (413); después 5 por hora por IP, que cuenta todo
    // envío que pasa esos dos (también el que termina en 400 o cae en la trampa); al final la trampa y la validación
    "POST contacto": async ({ req, url, ip }) => {
      exigirMismoOrigen(req, url);
      const b = await cuerpoContacto(req);
      await intentos.pedidoPorIp("contacto", ip);
      return json(await app.contactos.recibir(b));
    },
    // Catálogo de planes (RF-10): con o sin sesión, los visibles ordenados, y los días de prueba de crear cuenta (RF-11);
    // con una pasarela en dólares elegida (Lemon Squeezy), cada uno con su precio en dólares (RF-44 · respuesta P3)
    "GET plans": async () => json({ items: await planesVisibles(app.store, { usd: app.cobro.proveedor.moneda === "USD" }), diasPrueba: diasPrueba() }),
    // Notificación del proveedor de cobro (RF-18): la valida y consulta su adaptador; lo que confirma se aplica una vez.
    // Un error que no es `HttpError` sale 500 sin efectos, para que el proveedor reintente
    "POST cobro/:proveedor/notificacion": async ({ req, url, p }) => {
      const proveedor = proveedorDeRuta(p.proveedor);
      // el tope va antes de la firma (que valida `procesarNotificacion`)
      const cuerpo = await textoNotificacion(req);
      const cabeceras: Record<string, string> = {};
      req.headers.forEach((v, k) => void (cabeceras[k.toLowerCase()] = v));
      const eventos = await proveedor.procesarNotificacion({ cabeceras, query: Object.fromEntries(url.searchParams), cuerpo });
      await app.cobro.aplicar(proveedor.id, eventos);
      return json({ ok: true });
    },
    // Aviso de correo de entrada (#66 RF-69), en este orden y antes de escribir: secreto (404), tope de 1 MB (413) y JSON
    // con `items` (400). Lo que no pasa por correo se ignora sin escribir; una descarga fallida sale 500 para que reintente
    "POST entrada/correo/:secreto": async ({ req, p }) => {
      app.correoEntrada.exigirSecreto(p.secreto);
      const cuerpo = await textoNotificacion(req, TOPE_AVISO_CORREO);
      let datos: unknown;
      try {
        datos = JSON.parse(cuerpo);
      } catch {
        throw new HttpError(400, ALGO_NO_SALIO);
      }
      const correos = leerAviso(datos);
      if (!correos) throw new HttpError(400, ALGO_NO_SALIO);
      await app.correoEntrada.recibir(correos);
      return json({ ok: true });
    },
    "GET cobro/:proveedor/vuelta": ({ p, url }) => vueltaDePago(p.proveedor, url),
    "POST cobro/:proveedor/vuelta": ({ p, url }) => vueltaDePago(p.proveedor, url),
    // Vista de un enlace de seguimiento (#66 RF-73): sin sesión y sin escribir; que no la indexen ni la guarden.
    // Vencido, anulado, inexistente o de una operación borrada: 410 con un solo mensaje
    "GET seguimiento/:token": async ({ p }) => json(await app.trackingView(p.token), 200, { "X-Robots-Tag": "noindex, nofollow" }),
  };

  const subirPlantilla: Accion<ConSesion> = async ({ req, s, p }) => {
    const form = await formularioConTope(req, app.maxFileBytes);
    const f = form.get("file");
    if (!f || typeof f === "string") throw new HttpError(400, "Adjunta el archivo Word");
    return json(await app.setTemplateDocx(s, p.id, Buffer.from(await f.arrayBuffer())));
  };
  const editarItem: Accion<ConSesion> = async ({ req, s, p }) => json(await app.updateCatalogItem(s, p.catalogo, p.id, await body(req)));

  // ── con sesión de empresa (las de `RUTAS` con `sesion: true`) ──
  const conSesion: Record<string, Accion<ConSesion>> = {
    "GET auth/me": ({ s }) => json(s),
    "GET account": async ({ s }) => json(await app.account(s)),
    "POST account/subscribe": async ({ req, s }) => json(await app.subscribe(s, await body(req))),
    // Cambiar, cancelar y reanudar el plan (RF-24): solo un admin, sin exigir el correo confirmado (`cobro/cambios.ts`)
    "POST account/change-plan": async ({ req, s }) => (await app.changePlan(s, await body(req)), json({ ok: true })),
    "POST account/cancel": async ({ s }) => (await app.cancelPlan(s), json({ ok: true })),
    "POST account/resume": async ({ s }) => (await app.resumePlan(s), json({ ok: true })),
    // Historial de cobros y factura (RF-22): solo un admin, el rol antes de buscar el cobro; también con la cuenta suspendida
    "GET account/payments": async ({ s }) => {
      app.requireRole(s, "admin");
      return json({ items: await historialDe(app.cobrosPlataforma, s.org.id) });
    },
    "GET account/payments/:id/invoice": async ({ s, p }) => {
      app.requireRole(s, "admin");
      const f = await facturaDe(app.store, app.storage, s.org.id, p.id);
      return conArchivo(new Uint8Array(f.data), { mime: "application/pdf", fileName: f.fileName, inline: false }, { "Cache-Control": "private, no-store" });
    },
    "GET account/billing-profile": async ({ s }) => json(await app.billingProfile(s)),
    "PUT account/billing-profile": async ({ req, s }) => json(await app.saveBillingProfile(s, await body(req))),
    "POST auth/verify/resend": async ({ s }) => (await app.verificacion.reenviar(s), json({ ok: true })),
    "PATCH auth/profile": async ({ req, s, sid }) => json(await app.updateProfile(s, await body(req), sid)),
    "POST auth/password": async ({ req, s, sid }) => {
      const b = await body<{ current?: unknown; next?: unknown }>(req);
      await app.changePassword(s, { current: String(b.current ?? ""), next: String(b.next ?? "") }, sid);
      return json({ ok: true });
    },
    "GET auth/sessions": async ({ s, sid }) => json(await app.sesiones.listar(s, sid)),
    "DELETE auth/sessions/:id": async ({ s, p }) => (await app.sesiones.revocar(s, p.id), json({ ok: true })),
    "POST auth/sessions/close-others": async ({ s, sid }) => (await app.sesiones.revocarOtras(s.user.id, sid), json({ ok: true })),
    // Segundo factor propio (RF-51): cualquier rol, también con la cuenta suspendida (S5); nunca la sesión de soporte
    "POST auth/totp/setup": async ({ s }) => json(await app.totpSetup(s)),
    "POST auth/totp/enable": async ({ req, s }) => json(await app.totpEnable(s, (await body<{ code?: unknown }>(req)).code)),
    "POST auth/totp/disable": async ({ req, s, ip }) => json(await app.totpDisable(s, (await body<{ code?: unknown }>(req)).code, ip)),
    "POST auth/totp/backup-codes": async ({ req, s, ip }) => json(await app.totpBackupCodes(s, (await body<{ code?: unknown }>(req)).code, ip)),
    "GET notifications": async ({ s }) => json(await app.avisos.listar(s.org.id, s.user.id)),
    "POST notifications/:id/read": async ({ s, p }) => (await app.avisos.marcarLeido(s.org.id, s.user.id, p.id), json({ ok: true })),
    "POST notifications/read-all": async ({ s }) => (await app.avisos.marcarTodosLeidos(s.org.id, s.user.id), json({ ok: true })),
    "GET notifications/preferences": async ({ s }) => json(await app.avisos.preferencias.listar(s.user.id)),
    "PUT notifications/preferences": async ({ req, s }) => json(await app.avisos.preferencias.guardar(s.user.id, await body(req))),
    "GET stats": async ({ s }) => json(await app.stats(s)),
    // Bienvenida (RF-31): cualquier rol lee; omitir y ocultar, solo un admin. También con la cuenta suspendida (RF-13)
    "GET onboarding": async ({ s }) => json(await estadoBienvenida(app.store, s.org.id)),
    "POST onboarding/skip": async ({ req, s }) => {
      app.requireRole(s, "admin");
      return json(await omitirPaso(app.store, s.org.id, (await body<{ paso?: unknown }>(req)).paso));
    },
    "POST onboarding/hide": async ({ s }) => {
      app.requireRole(s, "admin");
      return json(await ocultarLista(app.store, s.org.id));
    },
    // Trabajo de muestra (RF-32): los roles, la cuenta activa y el cupo los exige `createJob`
    "POST onboarding/sample-job": async ({ s }) => json(await crearTrabajoDeMuestra(app, s), 201),
    "GET team":async ({ s }) => json(await app.team(s)),
    "POST team": async ({ req, s }) => json(await app.invite(s, await body(req)), 201),
    "POST team/:id/reset-link": async ({ s, p }) => json(await app.sendResetLink(s, p.id)),
    "POST team/invitations/:id/resend": async ({ s, p }) => json(await app.resendInvitation(s, p.id)),
    "DELETE team/invitations/:id": async ({ s, p }) => json(await app.cancelInvitation(s, p.id)),
    "PATCH team/:id": async ({ req, s, p }) => json(await app.setRole(s, p.id, (await body<{ role: Role }>(req)).role)),
    "DELETE team/:id": async ({ s, p }) => (await app.removeMember(s, p.id), json({ ok: true })),
    // Un admin quita el segundo factor de otra persona (RF-51): el rol antes de buscarla; lo ajeno, 404
    "DELETE team/:id/totp": async ({ s, p }) => json(await app.removeMemberTotp(s, p.id)),
    "GET org/export": async ({ s }) => {
      const ex = await app.exportOrg(s);
      return conArchivo(new Uint8Array(ex.data), { mime: "application/zip", fileName: ex.fileName, inline: false }, { "Cache-Control": "private, no-store" });
    },
    "DELETE org": async ({ req, s }) => {
      await app.deleteOrg(s, String((await body<{ confirmacion?: string }>(req)).confirmacion ?? ""));
      return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(COOKIE, "", 0) });
    },
    "GET audit": async ({ url, s }) => {
      const q = url.searchParams;
      // #66 RF-75: `q` busca en la persona, la acción, el detalle y el nombre del trabajo
      return json(await app.audit(s, { from: q.get("from") ?? undefined, to: q.get("to") ?? undefined, q: q.get("q") ?? undefined, limit: Number(q.get("limit") ?? 100), page: Number(q.get("page") ?? 1) }));
    },
    // #66 RF-74: la lista filtrada en Excel (editor o admin, también con la cuenta suspendida) y la vista mensual (todo rol)
    "GET jobs/export": async ({ url, s }) => {
      const ex = await app.exportJobs(s, filtrosDeLista(url.searchParams));
      return conArchivo(new Uint8Array(ex.data), { mime: XLSX_MIME, fileName: ex.fileName, inline: false }, { "Cache-Control": "private, no-store" });
    },
    "GET reports/monthly": async ({ url, s }) => json(await app.monthlyReport(s, url.searchParams.get("month") || undefined)),
    "GET settings": ({ s }) => json(s.org),
    "PATCH settings": async ({ req, s }) => json(await app.updateSettings(s, await body(req))),
    "GET templates": async ({ s }) => json(await app.listTemplates(s)),
    "GET templates/:id/docx": async ({ s, p }) => {
      const t = await app.templateDocx(s, p.id);
      return conArchivo(new Uint8Array(t.data), { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", fileName: t.fileName, inline: false }, { "X-Template-Custom": String(t.custom) });
    },
    "PUT templates/:id/docx": subirPlantilla,
    "POST templates/:id/docx": subirPlantilla,
    "DELETE templates/:id/docx": async ({ s, p }) => json(await app.resetTemplateDocx(s, p.id)),
    // Matrices (RF-58): la cuenta activa y el rol admin antes de leer el archivo (RO-110 · RO-118)
    "GET templates/:id/matrices": async ({ s, p }) => json(await app.listMatrices(s, p.id)),
    "POST templates/:id/matrices": async ({ req, s, p }) => {
      await app.exigirAdminDeMatrices(s);
      const form = await formularioConTope(req, app.maxFileBytes);
      const f = form.get("file");
      if (!f || typeof f === "string") throw new HttpError(400, "Adjunta el archivo Word");
      const selecciones: Record<string, string> = {};
      for (const [k, v] of form.entries()) if (k !== "file" && typeof v === "string") selecciones[k] = v;
      return json(await app.uploadMatrix(s, p.id, Buffer.from(await f.arrayBuffer()), selecciones), 201);
    },
    "PATCH templates/:id/matrices/:matriz": async ({ req, s, p }) => {
      await app.exigirAdminDeMatrices(s);
      return json(await app.setMatrixStatus(s, p.id, p.matriz, (await body<{ status?: unknown }>(req)).status));
    },
    // Proponer un trabajo desde un documento (RF-66): cuenta activa, rol editor y plantilla con `intake` antes de leer el
    // archivo (RO-110 · RO-118); un archivo por petición, sin escribir nada
    "POST templates/:id/intake": async ({ req, s, p }) => {
      await app.intakeTemplate(s, p.id);
      const form = await formularioConTope(req, app.maxFileBytes);
      const f = form.get("file");
      if (!f || typeof f === "string") throw new HttpError(400, "No llegó ningún archivo");
      return json(await app.proposeFromFile(s, p.id, { name: f.name, data: Buffer.from(await f.arrayBuffer()) }));
    },
    "GET folder": async ({ url, s }) => json(await app.browseFolder(s, url.searchParams.get("path") ?? "")),
    "GET catalogs/:catalogo": async ({ s, p }) => json(await app.listCatalog(s, p.catalogo)),
    "POST catalogs/:catalogo": async ({ req, s, p }) => json(await app.createCatalogItem(s, p.catalogo, await body(req)), 201),
    "PATCH catalogs/:catalogo/:id": editarItem,
    "PUT catalogs/:catalogo/:id": editarItem,
    "DELETE catalogs/:catalogo/:id": async ({ s, p }) => (await app.deleteCatalogItem(s, p.catalogo, p.id), json({ ok: true })),
    "GET jobs": async ({ url, s }) => {
      const q = url.searchParams;
      return json(await app.listJobs(s, { ...filtrosDeLista(q), page: Number(q.get("page") ?? 1), pageSize: Number(q.get("pageSize") ?? 20) }));
    },
    "POST jobs": async ({ req, s }) => json(await app.createJob(s, await body(req)), 201),
    // tarea #95: abrir la revisión trae lo que depende de la matriz con la vigente de este momento (sin guardar)
    "GET jobs/:id": async ({ s, p }) => json(await app.openJob(s, p.id)),
    "PATCH jobs/:id": async ({ req, s, p }) => json(await app.updateJob(s, p.id, await body(req))),
    "DELETE jobs/:id": async ({ s, p }) => (await app.deleteJob(s, p.id), json({ ok: true })),
    // #66 RF-72: plazos de un trabajo (leer, todo rol; guardar, editor con la cuenta activa antes de buscar) y próximos 14 días
    "GET jobs/:id/plazos": async ({ s, p }) => json(await app.jobPlazos(s, p.id)),
    "PUT jobs/:id/plazos": async ({ req, s, p }) => json(await app.saveJobPlazos(s, p.id, (await body<{ plazos?: unknown }>(req)).plazos)),
    "GET plazos/proximos": async ({ s }) => json(await app.proximosVencimientos(s)),
    // #66 RF-73: enlaces de seguimiento (listar, todo rol; crear y anular, editor con la cuenta activa antes de buscar)
    "GET jobs/:id/seguimiento": async ({ s, p }) => json(await app.trackingLinks(s, p.id)),
    "POST jobs/:id/seguimiento": async ({ s, p }) => json(await app.createTrackingLink(s, p.id), 201),
    "DELETE jobs/:id/seguimiento/:enlace": async ({ s, p }) => json(await app.revokeTrackingLink(s, p.id, p.enlace)),
    "POST jobs/:id/files": async ({ req, s, p }) => {
      // un archivo por petición: el tope es el de un archivo más el sobre, aunque vengan varios (#63 RF-22 · P1)
      const form = await formularioConTope(req, app.maxFileBytes);
      const files = await Promise.all(
        form
          .getAll("files")
          .filter((f): f is File => typeof f !== "string")
          .map(async (f) => ({ name: f.name, data: Buffer.from(await f.arrayBuffer()) })),
      );
      if (!files.length) throw new HttpError(400, "No llegó ningún archivo");
      return json(await app.addFiles(s, p.id, files));
    },
    // #66 RF-75: servir un insumo o una salida deja su línea de acceso (visto en línea, como texto o en bloques; descargado
    // como adjunto), después de encontrarlo: lo que no existe o es ajeno responde 404 sin registro
    "GET jobs/:id/files/:archivo/text": async ({ s, p }) => {
      const r = await app.fileText(s, p.id, p.archivo);
      await app.registrarAcceso(s, p.id, p.archivo, "visto");
      return json(r);
    },
    "GET jobs/:id/files/:archivo": async ({ url, s, p }) => {
      // el tipo se decide al servir con los bytes guardados, nunca con el registrado (vale para lo ya subido, RF-45)
      const { file, data } = await app.fileContent(s, p.id, p.archivo);
      const tipo = detectFileType(file.name, data);
      const inline = tipo.inline && url.searchParams.get("download") !== "1";
      await app.registrarAcceso(s, p.id, file.id, inline ? "visto" : "descargado", file.name);
      return conArchivo(new Uint8Array(data), { mime: tipo.mime, fileName: file.name, inline }, { "Cache-Control": "private, no-store" });
    },
    "DELETE jobs/:id/files/:archivo": async ({ s, p }) => json(await app.removeFile(s, p.id, p.archivo)),
    "PATCH jobs/:id/files/:archivo": async ({ req, s, p }) => json(await app.setFileType(s, p.id, p.archivo, (await body<{ documentType?: unknown }>(req)).documentType)),
    // RF-64: confirmar con motivo que un insumo de otra persona corresponde
    "POST jobs/:id/files/:archivo/confirm-identity": async ({ req, s, p }) => json(await app.confirmFileIdentity(s, p.id, p.archivo, (await body<{ reason?: unknown }>(req)).reason)),
    "GET jobs/:id/folder": async ({ s, p }) => json(await app.folderListing(s, p.id)),
    "POST jobs/:id/folder/import": async ({ req, s, p }) => json(await app.importFromFolder(s, p.id, (await body<{ paths: string[] }>(req)).paths ?? [])),
    "POST jobs/:id/process": async ({ s, p }) => json(await app.process(s, p.id)),
    "PATCH jobs/:id/fields": async ({ req, s, p }) => json(await app.reviewFields(s, p.id, (await body<{ changes: Record<string, { value?: string | null; confirmed?: boolean }> }>(req)).changes ?? {})),
    "POST jobs/:id/approve": async ({ s, p }) => json(await app.approve(s, p.id)),
    "POST jobs/:id/regenerate": async ({ req, s, p }) => json(await app.regenerate(s, p.id, (await body<{ params?: Record<string, string> }>(req)).params)),
    "POST jobs/:id/cancel": async ({ s, p }) => json(await app.cancel(s, p.id)),
    "POST jobs/:id/feedback": async ({ req, s, p }) => {
      const fb = await body<{ rating: "up" | "down"; comment?: string }>(req);
      return json(await app.feedback(s, p.id, fb.rating === "down" ? "down" : "up", fb.comment));
    },
    // #66 RF-71: cierre dentro del mismo trabajo (editor con la cuenta activa; un archivo por petición, como los insumos)
    "POST jobs/:id/closing/files": async ({ req, s, p }) => {
      const form = await formularioConTope(req, app.maxFileBytes);
      const files = await Promise.all(
        form
          .getAll("files")
          .filter((f): f is File => typeof f !== "string")
          .map(async (f) => ({ name: f.name, data: Buffer.from(await f.arrayBuffer()) })),
      );
      if (!files.length) throw new HttpError(400, "No llegó ningún archivo");
      return json(await app.addClosingFiles(s, p.id, files));
    },
    "POST jobs/:id/closing/process": async ({ s, p }) => json(await app.processClosing(s, p.id)),
    "POST jobs/:id/closing/approve": async ({ s, p }) => json(await app.approveClosing(s, p.id)),
    "POST jobs/:id/compare": async ({ req, s, p }) => {
      const form = await formularioConTope(req, app.maxFileBytes);
      const f = form.get("file");
      if (!f || typeof f === "string") throw new HttpError(400, "Adjunta el documento a cotejar");
      const configId = String(form.get("configId") ?? app.pack.compare?.[0]?.id ?? "");
      return json(await app.compare(s, p.id, configId, { name: f.name, data: Buffer.from(await f.arrayBuffer()) }));
    },
    // #66 RF-70: la respuesta de un cotejo; enviar exige cuenta activa y rol editor antes de buscar el trabajo
    "GET jobs/:id/compare/:cotejo/reply": async ({ s, p }) => json(await app.prepareCompareReply(s, p.id, p.cotejo)),
    "POST jobs/:id/compare/:cotejo/reply": async ({ req, s, p }) => json(await app.sendCompareReply(s, p.id, p.cotejo, await body<{ texto?: unknown; tipo?: unknown }>(req))),
    // #66 RF-69: correo de entrada «Por asociar»; asociar y descartar exigen cuenta activa y rol editor antes de buscar
    "GET inbox": async ({ s }) => json(await app.inbox(s)),
    "POST inbox/:id/associate": async ({ req, s, p }) => json(await app.associateInboxMail(s, p.id, (await body<{ jobId?: unknown }>(req)).jobId)),
    "DELETE inbox/:id": async ({ s, p }) => (await app.discardInboxMail(s, p.id), json({ ok: true })),
    // #67 RF-81: envío del documento generado; enviar exige cuenta activa y rol editor antes de buscar el trabajo
    "GET jobs/:id/send": async ({ s, p }) => json(await app.prepareSend(s, p.id)),
    "POST jobs/:id/send": async ({ req, s, p }) => json(await app.sendOutput(s, p.id, await body<{ destinoId?: unknown; texto?: unknown }>(req))),
    // #67 RF-82: correcciones que se repiten; aceptar, descartar y quitar exigen cuenta activa y rol editor antes de buscar
    "GET equivalences": async ({ s }) => json(await app.equivalenceProposals(s)),
    "POST equivalences/:id/accept": async ({ s, p }) => json(await app.acceptEquivalence(s, p.id)),
    "POST equivalences/:id/dismiss": async ({ s, p }) => json(await app.dismissEquivalence(s, p.id)),
    "GET equivalences/accepted": async ({ s }) => json(await app.savedEquivalences(s)),
    "DELETE equivalences/:id": async ({ s, p }) => (await app.removeEquivalence(s, p.id), json({ ok: true })),
    "GET jobs/:id/outputs/:salida": async ({ url, s, p }) => {
      const fmt = (url.searchParams.get("format") ?? "docx") as OutputFormat | "blocks";
      if (!["docx", "pdf", "md", "html", "blocks"].includes(fmt)) throw new HttpError(400, "Formato no soportado");
      const out = await app.renderOutput(s, p.id, p.salida, fmt);
      if (fmt === "blocks") {
        await app.registrarAcceso(s, p.id, out.outputId, "visto", out.fileName);
        return json(out.data);
      }
      // solo los tipos que RF-45 deja en línea (hoy, el PDF); md, html y docx se descargan
      const inline = isInlineMime(out.mime) && url.searchParams.get("download") !== "1";
      await app.registrarAcceso(s, p.id, out.outputId, inline ? "visto" : "descargado", out.fileName);
      const payload = typeof out.data === "string" ? out.data : new Uint8Array(out.data as Buffer);
      return conArchivo(payload, { mime: out.mime, fileName: out.fileName, inline }, { "Cache-Control": "private, no-store" });
    },
    // #67 RF-76: «Volver a guardar» una salida en la carpeta; la cuenta activa y el rol, antes de buscar (RO-118)
    "POST jobs/:id/outputs/:salida/folder": async ({ s, p }) => json(await app.saveOutputToFolder(s, p.id, p.salida)),
    // #67 RF-77: la carpeta del cliente; solo un admin, el rol antes de leer o escribir (RO-118). Sin las variables del
    // proveedor, conectar responde 404 (ADR-050)
    "GET carpeta": async ({ s }) => {
      app.requireRole(s, "admin");
      return json(await app.folderConnection(s));
    },
    "POST carpeta/conectar": async ({ req, s }) => {
      app.requireRole(s, "admin");
      const { url, cookie } = app.connectFolder(s, await bodyAcotado<{ proveedor?: unknown; carpeta?: unknown }>(req));
      return conCookies(200, [cookieCarpeta(COOKIE_CARPETA, cookie, CARPETA_COOKIE_S)], { url });
    },
    // la vuelta del proveedor: redirige siempre a Empresa con el resultado y borra la cookie del inicio, que sirve una vez
    "GET carpeta/vuelta": async ({ req, url, s }) => {
      app.requireRole(s, "admin");
      const r = await app.folderReturn(s, readCookie(req, COOKIE_CARPETA), url.searchParams);
      return conCookies(303, [cookieCarpeta(COOKIE_CARPETA, "", 0)], undefined, enlaceApp(`${PANTALLA_CARPETA}?carpeta=${r}`));
    },
    "DELETE carpeta": async ({ s }) => {
      app.requireRole(s, "admin");
      return json(await app.disconnectFolder(s));
    },
    // #67 RF-80: trabajo nocturno; las mutaciones exigen la cuenta activa y el rol antes de leer el cuerpo (RO-118), que va
    // acotado (RO-110). Apagado, todas menos `GET night` responden 404
    "GET night": async ({ s }) => json(await app.night(s)),
    "PUT night": async ({ req, s }) => {
      await app.exigirListaNoche(s);
      return json(await app.saveNight(s, (await bodyAcotado<{ jobIds?: unknown }>(req)).jobIds));
    },
    "POST night/now": async ({ s }) => json(await app.nightNow(s)),
    "GET jobs/:id/night-preview": async ({ s, p }) => json({ blocks: await app.nightPreview(s, p.id) }),
  };

  // ── del operador de la plataforma (las de `RUTAS` con `operador: true`; la lógica vive en `plataforma/operadores.ts`) ──
  const COOKIE_OP = operadorCookieName(app.pack.id);
  const operadorSinSesion: Record<string, Accion<Peticion>> = {
    "GET plataforma/auth/setup/:token": async ({ p }) => json(await app.operadores.datosAlta(p.token)),
    "POST plataforma/auth/setup/:token": async ({ req, p }) => json(await app.operadores.completarAlta(p.token, await body(req, TOPE_JSON_SIN_SESION))),
    "POST plataforma/auth/login": async ({ req, ip }) => {
      const b = await body<{ email?: unknown; password?: unknown }>(req, TOPE_JSON_SIN_SESION);
      return json(await app.operadores.primerPaso(b.email, b.password, ip));
    },
    "POST plataforma/auth/totp": async ({ req, ip }) => {
      const b = await body<{ challenge?: unknown; code?: unknown }>(req, TOPE_JSON_SIN_SESION);
      const token = await app.operadores.segundoPaso(b.challenge, b.code, ip);
      return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(COOKIE_OP, token, SESION_OPERADOR_S, "Strict") });
    },
    "POST plataforma/auth/logout": () => json({ ok: true }, 200, { "Set-Cookie": sessionCookie(COOKIE_OP, "", 0, "Strict") }),
    // tareas programadas (RF-28): sin la variable, 404; sin el Bearer del secreto, 401; con él, corre lo pendiente
    [RUTA_TAREAS]: async ({ req }) => {
      exigirSecretoCron(req.headers.get("authorization"));
      return json(await app.tareas.correr());
    },
  };
  // Acción sobre una empresa (RF-16): la lógica, el motivo y las bitácoras viven en `plataforma/acciones.ts`
  const accionEmpresa =
    (accion: AccionEmpresa, status = 200): Accion<ConOperador> =>
    async ({ req, op, p }) =>
      json(await app.accionesConsola.sobreEmpresa(op, p.id, accion, await body(req)), status);
  const conOperador: Record<string, Accion<ConOperador>> = {
    // el operador de la sesión (respuesta RF-41 · P1): solo nombre y correo, nunca su id, contraseña, TOTP ni códigos
    "GET plataforma/me": async ({ op }) => json({ nombre: op.nombre, email: op.email }),
    "GET plataforma/operators": async () => json({ items: await app.operadores.listar() }),
    "POST plataforma/operators": async ({ req, op }) => json(await app.operadores.invitar((await body<{ email?: unknown }>(req)).email, op), 201),
    "DELETE plataforma/operators/:id": async ({ op, p }) => (await app.operadores.desactivar(op, p.id), json({ ok: true })),
    // consola: empresas (RF-15, solo lectura)
    "GET plataforma/summary": async () => json(await app.consola.resumen()),
    "GET plataforma/orgs": async ({ url }) => {
      const q = url.searchParams;
      return json({ items: await app.consola.empresas({ q: q.get("q") ?? undefined, estado: q.get("estado") ?? undefined, plan: q.get("plan") ?? undefined }) });
    },
    "GET plataforma/orgs/:id": async ({ p }) => json(await app.consola.detalle(p.id)),
    // consola: acciones (RF-16)
    "POST plataforma/orgs/:id/suspend": accionEmpresa("suspend"),
    "POST plataforma/orgs/:id/reactivate": accionEmpresa("reactivate"),
    "POST plataforma/orgs/:id/change-plan": accionEmpresa("change-plan"),
    "POST plataforma/orgs/:id/extend-trial": accionEmpresa("extend-trial"),
    "POST plataforma/orgs/:id/payments": accionEmpresa("payments", 201),
    "POST plataforma/orgs/:id/sync": accionEmpresa("sync"),
    // #67 RF-80: con motivo y las dos bitácoras, como las demás acciones sobre una empresa
    "POST plataforma/orgs/:id/night-work": async ({ req, op, p }) => json(await app.accionesConsola.trabajoNocturno(op, p.id, await body(req))),
    "GET plataforma/plans": async () => json({ items: await todosLosPlanes(app.store) }),
    "POST plataforma/plans": async ({ req, op }) => json(await app.accionesConsola.crearPlan(op, await body(req)), 201),
    "PATCH plataforma/plans/:id": async ({ req, op, p }) => json(await app.accionesConsola.editarPlan(op, p.id, await body(req))),
    "GET plataforma/payments": async ({ url }) => {
      const q = url.searchParams;
      return json({ items: await app.cobrosPlataforma.listar({ estado: q.get("estado") ?? undefined, periodo: q.get("periodo") ?? undefined }) });
    },
    "PATCH plataforma/payments/:id": async ({ req, op, p }) => json(await app.cobrosPlataforma.anular(op, p.id, await body(req))),
    "PUT plataforma/payments/:id/invoice": async ({ req, op, p }) => {
      // el error del tope (413) no se traga: solo un formulario ilegible cuenta como vacío
      const bytes = await cuerpoDeArchivo(req, app.maxFileBytes);
      const form = await formularioDe(req, bytes).catch(() => null);
      const f = form?.get("file");
      // el tope se mira con el tamaño, antes de leer el archivo
      if (f && typeof f !== "string") app.cobrosPlataforma.exigirTamanoFactura(f.size);
      const data = f && typeof f !== "string" ? Buffer.from(await f.arrayBuffer()) : null;
      return json(await app.cobrosPlataforma.guardarFactura(op, p.id, form?.get("folio"), data));
    },
    "GET plataforma/notifications": async ({ url }) => json({ items: await app.avisos.deTodas({ estado: url.searchParams.get("estado") ?? undefined }) }),
    "POST plataforma/notifications/:id/retry": async ({ op, p }) => json(await app.accionesConsola.reintentarAviso(op, p.id)),
    "GET plataforma/audit": async () => json({ items: await app.bitacoraPlataforma.listar() }),
    // mensajes de la página de contacto (RF-54): del más nuevo al más viejo; marcar respondido no pide confirmación (S7)
    "GET plataforma/contacts": async () => json({ items: await app.contactos.listar() }),
    "POST plataforma/contacts/:id/answered": async ({ op, p }) => (await app.contactos.marcarRespondido(op, p.id), json({ ok: true })),
    // entrar como soporte (RF-17): la sesión llega como la cookie de usuario de la app, 30 minutos
    "POST plataforma/orgs/:id/impersonate": async ({ req, op, p, ip }) => {
      const { token } = await app.entrarComoSoporte(op, p.id, await body(req), { ip, agente: req.headers.get("user-agent") ?? "" });
      return json({ ok: true }, 200, { "Set-Cookie": sessionCookie(COOKIE, token, SOPORTE_COOKIE_S) });
    },
  };

  const accionesDe = (r: Ruta): Record<string, unknown> => (r.operador ? (r.sesion ? conOperador : operadorSinSesion) : r.sesion ? conSesion : publicas);
  // La tabla y las acciones van juntas: cada ruta de `RUTAS` tiene su acción y no hay acciones fuera de la tabla
  const descuadre = [
    ...RUTAS.filter((r) => !(claveRuta(r) in accionesDe(r))).map((r) => `sin acción: ${claveRuta(r)}`),
    ...[publicas, conSesion, operadorSinSesion, conOperador]
      .flatMap((m) => Object.keys(m))
      .filter((k) => !RUTAS.some((r) => claveRuta(r) === k))
      .map((k) => `fuera de RUTAS: ${k}`),
  ];
  if (descuadre.length) throw new Error(`[capabase] la tabla de rutas y el enrutador no calzan: ${descuadre.join(", ")}`);

  const handle: Handler = async (req, ctx) => {
    // la ruta del aviso del 500 (RF-48): el patrón de la ruta resuelta, nunca el id real
    let rutaAviso = "desconocida";
    try {
      const url = new URL(req.url);
      let segs: string[] | undefined;
      if (ctx?.params) segs = (await ctx.params).path;
      if (!segs) segs = url.pathname.replace(/^\/?api\/?/, "").split("/").filter(Boolean);
      segs = segs.map(decodeURIComponent);
      const method = req.method.toUpperCase();
      const ip = ipCliente(req);
      const ruta = resolverRuta(method, segs);
      if (ruta) rutaAviso = ruta.ruta.patron;
      // `GET health` espera solo el arranque previo a las diarias (sin base sigue en 500); las demás rutas, también las
      // diarias del arranque (respuestas RF-28 · P1 y P2 de la tarea 63)
      if (ruta && claveRuta(ruta.ruta) === RUTA_SALUD) await app.whenStarted();
      else await app.whenReady();
      const pet: Peticion = { req, url, p: ruta?.params ?? {}, ip };

      // ── del operador: fuera de las IP permitidas no existe; después, su propia sesión (nunca la de una empresa) ──
      if (segs[0] === "plataforma") {
        // la única excepción a la lista de IP (respuesta RF-28 · P1): la llama una máquina, con el Bearer del secreto
        if (ruta && claveRuta(ruta.ruta) === RUTA_TAREAS) return await operadorSinSesion[RUTA_TAREAS](pet);
        app.operadores.exigirIp(ip);
        if (ruta && !ruta.ruta.sesion) return await operadorSinSesion[claveRuta(ruta.ruta)](pet);
        const op = await app.operadores.sesion(readCookie(req, COOKIE_OP));
        if (method !== "GET") exigirMismoOrigen(req, url);
        if (!ruta) throw new HttpError(404, "Ruta no encontrada");
        return await conOperador[claveRuta(ruta.ruta)]({ ...pet, op });
      }

      // ── públicas ──
      if (ruta && !ruta.ruta.sesion) return await publicas[claveRuta(ruta.ruta)](pet);

      // ── con sesión ──
      const bearer = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
      const sesion = await app.sessionWithId(tokenDe(req, COOKIE));
      if (!sesion) throw new HttpError(401, "Tu sesión terminó. Vuelve a entrar.");
      const { session: s, sid } = sesion;

      // Sesión de soporte (RF-17): solo lectura. Única regla: toda ruta que no es GET responde 403 antes de leer el
      // cuerpo o buscar el registro, también las que un lector sí puede hacer
      if (s.soporte && method !== "GET") throw new HttpError(403, "Tu rol no permite esta acción");

      // Protección CSRF básica para cookies: las mutaciones deben venir del mismo origen
      if (method !== "GET" && !bearer) exigirMismoOrigen(req, url);

      if (!ruta) throw new HttpError(404, "Ruta no encontrada");
      return await conSesion[claveRuta(ruta.ruta)]({ ...pet, s, sid });
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, code: e.code }, e.status);
      console.error("[capabase] error inesperado:", e);
      avisarError(app.reportarError, e, { origen: "api", metodo: req.method.toUpperCase(), ruta: rutaAviso });
      return json({ error: "Algo no salió bien. Inténtalo de nuevo en unos segundos." }, 500);
    }
  };
  return { GET: handle, POST: handle, PATCH: handle, PUT: handle, DELETE: handle };
}
