/**
 * #64 · INT-1 · integración de la tanda «cierre 2» en el núcleo (C1 a C6, C8, C9, C17 a C20, C24 y C25). Un motor por
 * caso sobre MemoryStore y carpeta temporal; Google, Mercado Pago, correo y registro de errores son dobles: nunca red,
 * base ni envío real. Datos inventados (RO-86).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import PDFDocument from "pdfkit";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "../src/server";
import { RUTAS } from "../src/api/rutas";
import { base32Decode, totp } from "../src/plataforma/totp";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

const APP = "https://app.prueba.cl";
const URL_CANJE = "https://oauth2.googleapis.com/token";
const MP = "https://mp.prueba.test";
const T = Date.parse("2026-12-22T12:00:00.000Z");
const CLAVE = "clave-prueba-1";
const PERSONA = "persona@prueba.cl";
const BETO = "beto@prueba.cl";
const LIA = "lia@prueba.cl";
const OTRO = "otro@prueba.cl";
const OPERADOR = "operador@prueba.test";
const IP = "203.0.113.7";
const OTRA_IP = "198.51.100.9";
const M = "Demasiados intentos. Espera unos minutos y vuelve a intentar.";
const TERMINO = { error: "Tu sesión terminó. Vuelve a entrar." };
const EXIGE = "Tu empresa exige el segundo factor.";
const CSP_ORIGINAL = "script-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'";
const B = {
  nombre: "Persona Contacto",
  correo: "contacto@ejemplo.test",
  empresa: "Estudio Prueba",
  telefono: "+56 9 0000 0000",
  mensaje: "Quiero una demostración.",
};
const PERFIL = { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Falsa 123", comuna: "Providencia", correoFacturacion: "facturas@ejemplo.test" };

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  legal: {
    version: "0.2",
    fecha: "2026-12-01",
    preliminar: true,
    terminos: [{ titulo: "Uso del servicio", parrafos: ["Texto de prueba de términos."] }],
    privacidad: [{ titulo: "Datos que guardamos", parrafos: ["Texto de prueba de privacidad."] }],
  },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
} as Pack;
const COOKIE = sessionCookieName(pack.id);

type Metodo = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
type Fila = Record<string, any>;
type Mensaje = { para: string; asunto: string; texto: string };
interface Init {
  cookie?: string;
  body?: unknown;
  form?: FormData;
  ip?: string;
  bearer?: string;
}

/** Un PDF válido: al subir se rechaza el dañado (RF-63) */
function pdfValido(): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const trozos: Buffer[] = [];
    doc.on("data", (d: Buffer) => trozos.push(d));
    doc.on("end", () => resolve(Buffer.concat(trozos)));
    doc.on("error", reject);
    doc.text("Documento inventado");
    doc.end();
  });
}
const avanzar = (ms: number) => vi.setSystemTime(Date.now() + ms);
/** Un código TOTP en un paso de 30 s que esa persona aún no usó: la prueba avanza el reloj antes de cada uno */
const codigo = (secreto: string) => {
  avanzar(30_000);
  return totp(base32Decode(secreto), Math.floor(Date.now() / 1000));
};
const cookieSesion = (res: Response) =>
  res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .find((c) => c.startsWith(`${COOKIE}=`) && c !== `${COOKIE}=`);
const destino = (res: Response) => (res.headers.get("location") ?? "").replace(APP, "");
const lugar = (res: Response) => new URL(res.headers.get("location") ?? "", APP);
const fragmento = (res: Response) => new URLSearchParams(lugar(res).hash.slice(1));

const directorios: string[] = [];

async function armar() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "int-acceso-venta-"));
  directorios.push(dir);
  const store = new MemoryStore();
  const falla = { contactos: false, respaldos: false };
  const coleccion = store.collection.bind(store);
  store.collection = ((nombre: string) => {
    const col = coleccion(nombre);
    if (nombre !== "contactos") return col;
    return {
      ...col,
      insert: async (item: never) => {
        if (falla.contactos) throw new Error("falla de prueba");
        return col.insert(item);
      },
    };
  }) as typeof store.collection;
  class Almacen extends LocalStorage {
    override async put(rel: string, data: Uint8Array | Buffer) {
      if (falla.respaldos && rel.startsWith("respaldos/")) throw new Error("almacenamiento caído de prueba");
      await super.put(rel, data);
    }
  }
  const storage = new Almacen(path.join(dir, "files"));
  const correos: Mensaje[] = [];
  const correo = { proveedor: "consola" as const, enviar: async (m: Mensaje) => void correos.push(m) };
  const reportarError = vi.fn();
  const app = new Capabase({ pack, dataDir: dir, store, storage, gateway: new LocalGateway(), secret: "secreto-de-prueba", demo: false, correo: correo as never, reportarError });
  await app.whenReady();
  const h = createHandlers(app);

  const llamar = (metodo: Metodo, ruta: string, init: Init = {}) =>
    (h as unknown as Record<Metodo, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](
      new Request(`http://localhost/api/${ruta}`, {
        method: metodo,
        headers: {
          ...(init.cookie ? { cookie: init.cookie } : {}),
          ...(init.ip ? { "x-real-ip": init.ip } : {}),
          ...(init.bearer ? { authorization: `Bearer ${init.bearer}` } : {}),
          ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
        },
        body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
      }),
      { params: Promise.resolve({ path: ruta.split("?")[0].split("/") }) },
    );

  /** Llama, exige el estado y devuelve el cuerpo */
  async function ok(metodo: Metodo, ruta: string, init: Init = {}, status = 200): Promise<Fila> {
    const res = await llamar(metodo, ruta, init);
    const texto = await res.text();
    expect(res.status, `${metodo} ${ruta} ${texto}`).toBe(status);
    return texto ? (JSON.parse(texto) as Fila) : {};
  }

  const usuarios = () => store.collection<any>("users").find() as Promise<Fila[]>;
  const usuario = async (email: string) => (await usuarios()).find((u) => u.email === email);
  const registros = (nombre: string) => store.collection<any>(nombre).find() as Promise<Fila[]>;
  const fijarTerminos = async (email: string, version: string) =>
    store.collection<any>("users").update((await usuario(email))!.id, (u) => void (u.terminos = { ...u.terminos, version }));

  async function enlace(pantalla: "verificar" | "invitacion"): Promise<string> {
    const re = new RegExp(`/acceso/${pantalla}\\?t=([A-Za-z0-9_-]+)`);
    return vi.waitFor(() => {
      const m = [...correos].reverse().map((c) => re.exec(c.texto)).find(Boolean);
      if (!m) throw new Error(`no salió el enlace de ${pantalla}`);
      return m[1];
    });
  }

  const cuerpoRegistro = (email: string, orgName: string) => ({ orgName, name: "Persona Registrada", email, password: CLAVE, aceptaTerminos: true });

  async function registrar(email: string, orgName: string) {
    const res = await llamar("POST", "auth/register", { ip: OTRA_IP, body: cuerpoRegistro(email, orgName) });
    expect(res.status, `registro de ${email}`).toBe(201);
    const j = (await res.json()) as Fila;
    return { cookie: cookieSesion(res)!, userId: j.user.id as string, orgId: j.org.id as string };
  }

  /** «Empresa Prueba»: la crea Persona, que confirma su correo */
  async function empresa() {
    const persona = await registrar(PERSONA, "Empresa Prueba");
    await ok("POST", "auth/verify", { body: { token: await enlace("verificar") } });
    return persona;
  }

  async function invitar(admin: string, email: string, role: "editor" | "lector") {
    await ok("POST", "team", { cookie: admin, body: { email, role } }, 201);
    const token = await enlace("invitacion");
    const res = await llamar("POST", `auth/invitation/${token}/accept`, { body: { name: email.split("@")[0], password: CLAVE, aceptaTerminos: true } });
    expect(res.status, `invitación de ${email}`).toBeLessThan(300);
    return { cookie: cookieSesion(res)!, userId: (await usuario(email))!.id as string };
  }

  /** `setup` + `enable` con la sesión dada: el factor queda activo */
  async function activar(cookie: string) {
    const { secret } = await ok("POST", "auth/totp/setup", { cookie });
    const res = await ok("POST", "auth/totp/enable", { cookie, body: { code: codigo(secret) } });
    return { secreto: secret as string, respaldos: res.backupCodes as string[] };
  }

  const login = (email: string, extra: Fila = {}) => llamar("POST", "auth/login", { body: { email, password: CLAVE, ...extra } });
  const loginTotp = (challenge: string, code: string) => llamar("POST", "auth/login/totp", { body: { challenge, code } });

  /** Contraseña y código: la sesión de quien tiene el factor */
  async function entrarConCodigo(email: string, secreto: string) {
    const paso = (await (await login(email)).json()) as Fila;
    expect(paso.segundoFactor, `paso de ${email}`).toBe("codigo");
    const res = await loginTotp(paso.challenge, codigo(secreto));
    expect(res.status, `ingreso de ${email}`).toBe(200);
    return cookieSesion(res)!;
  }

  async function iniciar(consulta: string) {
    const res = await llamar("GET", `auth/google${consulta}`);
    expect([302, 303], "el inicio redirige a Google").toContain(res.status);
    const url = new URL(res.headers.get("location") ?? "");
    const cookie = res.headers.getSetCookie().map((c) => c.split(";")[0]).find((c) => !c.endsWith("="))!;
    return { cookie, state: url.searchParams.get("state")!, nonce: url.searchParams.get("nonce")! };
  }

  /** Inicio y vuelta válida, con el `fetch` de Google simulado */
  async function google(consulta: string, datos: Fila = {}) {
    const ini = await iniciar(consulta);
    const b64 = (x: unknown) => Buffer.from(JSON.stringify(x)).toString("base64url");
    const claims = {
      iss: "https://accounts.google.com",
      aud: "cliente-prueba",
      exp: Math.floor(Date.now() / 1000) + 3600,
      nonce: ini.nonce,
      email: PERSONA,
      email_verified: true,
      sub: "sub-1",
      name: "Persona Prueba",
      ...datos,
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: unknown) => {
        if (String(url) !== URL_CANJE) throw new Error("sin red en las pruebas");
        return new Response(JSON.stringify({ id_token: `${b64({ alg: "RS256" })}.${b64(claims)}.firma-prueba`, access_token: "acceso-prueba", token_type: "Bearer" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }),
    );
    return llamar("GET", `auth/google/vuelta?code=codigo-prueba&state=${encodeURIComponent(ini.state)}`, { cookie: ini.cookie });
  }

  const sesiones = async () => (await registros("sesiones")).length;
  const bitacora = async (cookie: string) => (await ok("GET", "audit?limit=500", { cookie })).items as Fila[];
  /** La bitácora leída del almacén, para no depender de una sesión */
  const eventos = async (orgId: string) => (await store.paraEmpresa(orgId).collection<any>("org_audit").find()) as Fila[];
  const veces = async (orgId: string, accion: string) => (await eventos(orgId)).filter((e) => e.action === accion).length;

  return { app, h, store, storage, falla, correos, reportarError, llamar, ok, usuario, usuarios, registros, fijarTerminos, registrar, empresa, invitar, activar, login, loginTotp, entrarConCodigo, google, sesiones, bitacora, eventos, veces, enlace };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T);
  vi.stubEnv("CAPABASE_APP_URL", APP);
  vi.stubEnv("GOOGLE_CLIENT_ID", "cliente-prueba");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "secreto-prueba");
  vi.stubEnv("CAPABASE_CRON_SECRET", "cron-prueba-0000-0000");
  for (const v of ["CAPABASE_IVA", "CAPABASE_PLAN_PRUEBA", "CAPABASE_DIAS_PRUEBA", "SENTRY_DSN", "CAPABASE_COBRO", "CAPABASE_OPERADOR_IPS", "CAPABASE_OPERADOR_EMAIL", "CAPABASE_ALLOW_SIGNUP", "CAPABASE_DIAS_GRACIA", "CORREO_PROVEEDOR"]) vi.stubEnv(v, "");
  vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("sin red en las pruebas"))));
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of directorios.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("#64 INT-1 · el ingreso: Google, términos, segundo factor e inactividad", () => {
  it("C1 · Google con el factor activo pide el código", async () => {
    const m = await armar();
    const p = await m.empresa();
    const { secreto } = await m.activar(p.cookie);
    const sesiones = await m.sesiones();
    const ingresos = await m.veces(p.orgId, "inicio de sesión");

    const res = await m.google("?volver=%2Foperaciones%2Fabc");
    expect(res.status).toBe(303);
    expect(lugar(res).pathname).toBe("/entrar");
    expect(lugar(res).searchParams.get("volver")).toBe("/operaciones/abc");
    expect(lugar(res).searchParams.has("challenge")).toBe(false);
    expect(lugar(res).searchParams.has("secret")).toBe(false);
    expect(fragmento(res).get("segundoFactor")).toBe("codigo");
    const challenge = fragmento(res).get("challenge");
    expect(challenge).toBeTruthy();
    expect(cookieSesion(res)).toBeUndefined();
    expect(await m.sesiones()).toBe(sesiones);
    expect(await m.veces(p.orgId, "inicio de sesión")).toBe(ingresos);

    const paso = await m.loginTotp(challenge!, codigo(secreto));
    expect(paso.status).toBe(200);
    expect(paso.headers.getSetCookie().find((c) => c.startsWith(`${COOKIE}=`))).toContain("Max-Age=1209600");
    const nueva = cookieSesion(paso)!;
    expect(await m.veces(p.orgId, "inicio de sesión")).toBe(ingresos + 1);
    expect((await m.ok("GET", "auth/me", { cookie: nueva })).user.email).toBe(PERSONA);
  });

  it("C2 · Google con la empresa que exige el factor lo inscribe", async () => {
    const m = await armar();
    const p = await m.empresa();
    await m.ok("PATCH", "settings", { cookie: p.cookie, body: { exigirSegundoFactor: true } });

    const res = await m.google("?volver=%2Finicio");
    expect(res.status).toBe(303);
    expect(destino(res).split("#")[0]).toBe("/entrar?volver=%2Finicio");
    expect(cookieSesion(res)).toBeUndefined();
    const f = fragmento(res);
    expect(f.get("segundoFactor")).toBe("inscribir");
    expect(f.get("challenge")).toBeTruthy();
    expect(f.get("secret")).toMatch(/^[A-Z2-7]{32}$/);
    expect(f.get("otpauth")?.startsWith("otpauth://totp/")).toBe(true);
    expect(lugar(res).search).not.toContain(f.get("secret")!);

    const paso = await m.loginTotp(f.get("challenge")!, codigo(f.get("secret")!));
    expect(paso.status).toBe(200);
    const nueva = cookieSesion(paso)!;
    expect(nueva).toBeTruthy();
    const cuerpo = (await paso.json()) as Fila;
    expect(cuerpo.backupCodes).toHaveLength(10);
    for (const c of cuerpo.backupCodes) expect(typeof c).toBe("string");
    expect((await m.ok("GET", "auth/me", { cookie: nueva })).user.segundoFactor).toBe(true);
    expect(fragmento(await m.google("?volver=%2Finicio")).get("segundoFactor")).toBe("codigo");
    const ajustes = (await m.bitacora(nueva)).filter((e) => e.action === "ajustes cambiados");
    expect(ajustes.some((e) => String(e.detail).includes("segundo factor obligatorio"))).toBe(true);
  });

  it("C3 · Google: primero términos, después el código", async () => {
    const m = await armar();
    const p = await m.empresa();
    const { secreto } = await m.activar(p.cookie);
    await m.fijarTerminos(PERSONA, "0.1");
    const sesiones = await m.sesiones();
    const ingresos = await m.veces(p.orgId, "inicio de sesión");

    const primera = await m.google("?volver=%2Foperaciones%2Fabc");
    expect(primera.status).toBe(303);
    expect(lugar(primera).pathname).toBe("/entrar");
    expect(lugar(primera).searchParams.get("terminos")).toBe("pendiente");
    expect(lugar(primera).searchParams.get("volver")).toBe("/operaciones/abc");
    expect(fragmento(primera).has("challenge")).toBe(false);
    expect(cookieSesion(primera)).toBeUndefined();
    expect((await m.usuario(PERSONA))!.terminos.version).toBe("0.1");

    const segunda = await m.google("?terminos=1&volver=%2Foperaciones%2Fabc");
    expect(segunda.status).toBe(303);
    expect(lugar(segunda).pathname).toBe("/entrar");
    expect(fragmento(segunda).get("segundoFactor")).toBe("codigo");
    expect(fragmento(segunda).get("challenge")).toBeTruthy();
    expect(cookieSesion(segunda)).toBeUndefined();
    expect((await m.usuario(PERSONA))!.terminos.version).toBe("0.2");
    expect(await m.sesiones()).toBe(sesiones);
    expect(await m.veces(p.orgId, "inicio de sesión")).toBe(ingresos);

    const paso = await m.loginTotp(fragmento(segunda).get("challenge")!, codigo(secreto));
    expect(paso.status).toBe(200);
    expect(cookieSesion(paso)).toBeTruthy();
    expect(await m.veces(p.orgId, "inicio de sesión")).toBe(ingresos + 1);
  });

  it("C4 · contraseña: primero términos, después el código", async () => {
    const m = await armar();
    const p = await m.empresa();
    const { secreto } = await m.activar(p.cookie);
    await m.fijarTerminos(PERSONA, "0.1");
    const sesiones = await m.sesiones();

    const primero = await m.login(PERSONA);
    expect(primero.status).toBe(200);
    expect(await primero.json()).toStrictEqual({ terminosPendientes: true });
    expect(primero.headers.getSetCookie()).toEqual([]);

    const segundo = await m.login(PERSONA, { aceptaTerminos: true });
    expect(segundo.status).toBe(200);
    const paso = (await segundo.json()) as Fila;
    expect(paso.segundoFactor).toBe("codigo");
    expect(paso.challenge).toBeTruthy();
    expect(segundo.headers.getSetCookie()).toEqual([]);
    expect((await m.usuario(PERSONA))!.terminos.version).toBe("0.2");
    expect(await m.sesiones()).toBe(sesiones);

    const tercero = await m.loginTotp(paso.challenge, codigo(secreto));
    expect(tercero.status).toBe(200);
    expect(cookieSesion(tercero)).toBeTruthy();
    expect(await m.sesiones()).toBe(sesiones + 1);
  });

  it("C5 · las sesiones de Google y del código se cierran por inactividad", async () => {
    const m = await armar();
    const p = await m.empresa();
    const { secreto } = await m.activar(p.cookie);
    await m.ok("PATCH", "settings", { cookie: p.cookie, body: { inactividadMinutos: 30 } });

    const vuelta = await m.google("?volver=%2Foperaciones%2Fabc");
    expect(fragmento(vuelta).get("segundoFactor"), "la vuelta de Google pide el código").toBe("codigo");
    const deGoogle = await m.loginTotp(fragmento(vuelta).get("challenge")!, codigo(secreto));
    expect(deGoogle.status).toBe(200);
    const a = cookieSesion(deGoogle)!;
    const ta = Date.now();
    const b = await m.entrarConCodigo(PERSONA, secreto);
    const tb = Date.now();

    vi.setSystemTime(ta + 34 * 60_000);
    expect((await m.llamar("GET", "auth/me", { cookie: a })).status).toBe(200);
    vi.setSystemTime(tb + 36 * 60_000);
    const vencida = await m.llamar("GET", "auth/me", { cookie: b });
    expect(vencida.status).toBe(401);
    expect(await vencida.json()).toStrictEqual({ error: "Tu sesión se cerró por inactividad.", code: "sesion_inactiva" });

    const nueva = await m.entrarConCodigo(PERSONA, secreto);
    expect((await m.llamar("GET", "auth/me", { cookie: nueva })).status).toBe(200);
    const ajustes = (await m.bitacora(nueva)).filter((e) => e.action === "ajustes cambiados");
    expect(ajustes.some((e) => String(e.detail).includes("cierre por inactividad: 480 → 30"))).toBe(true);
  });

  it("C6 · crear cuenta con Google cuenta en los 5 por hora por IP", async () => {
    const m = await armar();
    const registro = (email: string, ip: string) =>
      m.llamar("POST", "auth/register", { ip, body: { orgName: "Empresa R", name: "Persona R", email, password: CLAVE, aceptaTerminos: true } });
    const alta = async (n: number) => {
      const res = await m.google("?volver=%2Finicio", { email: `g${n}@prueba.cl`, sub: `sub-g${n}` });
      expect(destino(res)).toBe("/acceso/google?volver=%2Finicio");
      return res.headers.getSetCookie().find((c) => /Max-Age=600\b/.test(c))!.split(";")[0];
    };
    const crear = (cookie: string, n: number) => m.llamar("POST", "auth/google/cuenta", { cookie, ip: IP, body: { orgName: `Empresa G${n}`, aceptaTerminos: true } });

    for (const n of [1, 2, 3]) expect((await registro(`r${n}@prueba.cl`, IP)).status, `r${n}`).toBe(201);
    avanzar(10 * 60_000);
    for (const n of [1, 2]) expect((await crear(await alta(n), n)).status, `g${n}`).toBe(201);
    avanzar(20 * 60_000);

    const tercera = await crear(await alta(3), 3);
    expect(tercera.status).toBe(429);
    expect(((await tercera.json()) as Fila).error).toBe(M);
    expect(tercera.headers.getSetCookie()).toEqual([]);
    const cuarta = await registro("r4@prueba.cl", IP);
    expect(cuarta.status).toBe(429);
    expect(((await cuarta.json()) as Fila).error).toBe(M);
    expect(cuarta.headers.getSetCookie()).toEqual([]);
    const correos = (await m.usuarios()).map((u) => u.email);
    expect(correos).toContain("g2@prueba.cl");
    expect(correos).not.toContain("g3@prueba.cl");
    expect((await registro("r4@prueba.cl", OTRA_IP)).status).toBe(201);
    const intentos = await m.registros("intentos");
    expect(intentos.length).toBeGreaterThan(0);
    for (const i of intentos) expect(i.id).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(intentos)).not.toContain(IP);
  });

  it("C24 · Google limpia una cuenta sin confirmar y respeta la exigencia", async () => {
    const m = await armar();
    const o = await m.registrar(OTRO, "Otra Prueba");
    expect((await m.usuario(OTRO))!.correoVerificado).toBe(false);
    const { secreto } = await m.activar(o.cookie);
    await m.ok("PATCH", "settings", { cookie: o.cookie, body: { exigirSegundoFactor: true } });

    const res = await m.google("?volver=%2Finicio", { email: OTRO, sub: "sub-o" });
    expect(res.status).toBe(303);
    expect(destino(res).split("#")[0]).toBe("/entrar?volver=%2Finicio");
    expect(cookieSesion(res)).toBeUndefined();
    const f = fragmento(res);
    expect(f.get("segundoFactor")).toBe("inscribir");
    expect(f.get("challenge")).toBeTruthy();
    expect(f.get("secret")).toMatch(/^[A-Z2-7]{32}$/);
    expect(f.get("secret")).not.toBe(secreto);
    expect(f.get("otpauth")).toBeTruthy();

    const anterior = await m.llamar("GET", "auth/me", { cookie: o.cookie });
    expect(anterior.status).toBe(401);
    expect(await anterior.json()).toStrictEqual(TERMINO);
    const conClave = await m.login(OTRO);
    expect(conClave.status).toBe(401);
    expect(((await conClave.json()) as Fila).error).toBe("El correo o la contraseña no coinciden");

    const paso = await m.loginTotp(f.get("challenge")!, codigo(f.get("secret")!));
    expect(paso.status).toBe(200);
    const nueva = cookieSesion(paso)!;
    expect(nueva).toBeTruthy();
    expect(((await paso.json()) as Fila).backupCodes).toHaveLength(10);
    const yo = await m.ok("GET", "auth/me", { cookie: nueva });
    expect(yo.user).toMatchObject({ correoVerificado: true, segundoFactor: true });
  });

  it("C25 · desactivar el factor cambia lo que pide Google", async () => {
    const m = await armar();
    const p = await m.empresa();
    const { secreto } = await m.activar(p.cookie);
    await m.ok("POST", "auth/totp/disable", { cookie: p.cookie, body: { code: codigo(secreto) } });
    expect(await m.veces(p.orgId, "segundo factor desactivado")).toBe(1);

    const primera = await m.google("?volver=%2Finicio");
    expect(primera.status).toBe(303);
    expect(destino(primera)).toBe("/inicio");
    const sesion = cookieSesion(primera)!;
    expect(sesion).toBeTruthy();

    const otra = await m.activar(sesion);
    await m.ok("PATCH", "settings", { cookie: sesion, body: { exigirSegundoFactor: true } });
    const exigido = await m.ok("POST", "auth/totp/disable", { cookie: sesion, body: { code: codigo(otra.secreto) } }, 409);
    expect(exigido.error).toBe(EXIGE);
    expect((await m.ok("GET", "auth/me", { cookie: sesion })).user.segundoFactor).toBe(true);

    const segunda = await m.google("?volver=%2Finicio");
    expect(segunda.status).toBe(303);
    expect(lugar(segunda).pathname).toBe("/entrar");
    expect(fragmento(segunda).get("segundoFactor")).toBe("codigo");
    expect(cookieSesion(segunda)).toBeUndefined();
  });
});

describe("#64 INT-1 · permisos, archivos, correos, cobro y avisos", () => {
  it("C8 · rol, empresa y consola en las rutas de la tanda", async () => {
    const m = await armar();
    const p = await m.empresa();
    const beto = await m.invitar(p.cookie, BETO, "editor");
    const lia = await m.invitar(p.cookie, LIA, "lector");
    const otro = await m.registrar(OTRO, "Otra Prueba");
    const fp = await m.activar(p.cookie);
    const fb = await m.activar(beto.cookie);
    const persona = await m.entrarConCodigo(PERSONA, fp.secreto);
    const editor = await m.entrarConCodigo(BETO, fb.secreto);
    const operador = await entrarComoOperador(m.app, m.h, { email: OPERADOR, nombre: "Operador Prueba" });

    const tres: Array<[Metodo, string, Fila | undefined]> = [
      ["PATCH", "settings", { inactividadMinutos: 30 }],
      ["PATCH", "settings", { exigirSegundoFactor: true }],
      ["DELETE", `team/${p.userId}/totp`, undefined],
    ];
    for (const [metodo, ruta, body] of tres) {
      for (const cookie of [editor, lia.cookie]) expect((await m.ok(metodo, ruta, { cookie, body }, 403)).error, `${metodo} ${ruta}`).toBe("Tu rol no permite esta acción");
      expect((await m.ok(metodo, ruta, { body }, 401)).error, `${metodo} ${ruta} sin cookie`).toBe(TERMINO.error);
    }
    expect((await m.ok("DELETE", `team/${beto.userId}/totp`, { cookie: otro.cookie }, 404)).error).toBe("La persona no existe");
    expect((await m.ok("DELETE", `team/${p.userId}/totp`, { cookie: persona }, 400)).error).toBe("No puedes quitar tu propio segundo factor");
    await m.ok("GET", "plataforma/contacts", { cookie: persona }, 401);
    await m.ok("GET", "plataforma/summary", { cookie: persona }, 401);

    const ajustes = (await m.ok("GET", "settings", { cookie: persona })).settings;
    expect(ajustes.inactividadMinutos ?? 480).toBe(480);
    expect(ajustes.exigirSegundoFactor).not.toBe(true);
    const equipo = (await m.ok("GET", "team", { cookie: persona })).miembros as Fila[];
    for (const email of [PERSONA, BETO]) expect(equipo.find((x) => x.email === email)?.segundoFactor, email).toBe(true);
    await m.ok("GET", "plataforma/contacts", { cookie: operador.cookie });
    expect(await m.ok("GET", "plataforma/summary", { cookie: operador.cookie })).toHaveProperty("respaldo");
  });

  it("C9 · RUTAS final de la tanda", () => {
    const clave = (r: { metodo: string; patron: string }) => `${r.metodo} ${r.patron}`;
    const publicas = RUTAS.filter((r) => !r.sesion && !r.operador).map(clave).sort();
    expect(publicas).toEqual(
      [
        "GET health",
        "GET pack",
        "POST auth/login",
        "POST auth/register",
        "POST auth/logout",
        "POST auth/verify",
        "POST auth/forgot",
        "POST auth/reset",
        "GET auth/invitation/:token",
        "POST auth/invitation/:token/accept",
        "GET plans",
        "POST cobro/:proveedor/notificacion",
        "GET cobro/:proveedor/vuelta",
        "POST cobro/:proveedor/vuelta",
        "GET auth/google",
        "GET auth/google/vuelta",
        "POST auth/google/cuenta",
        "POST auth/login/totp",
        "POST contacto",
        "POST entrada/correo/:secreto",
        "GET seguimiento/:token",
      ].sort(),
    );
    const conSesion = RUTAS.filter((r) => r.sesion && !r.operador).map(clave);
    expect(conSesion).toEqual(expect.arrayContaining(["POST auth/totp/setup", "POST auth/totp/enable", "POST auth/totp/disable", "POST auth/totp/backup-codes", "DELETE team/:id/totp"]));
    expect(RUTAS.filter((r) => r.operador).map(clave)).toEqual(expect.arrayContaining(["GET plataforma/contacts", "POST plataforma/contacts/:id/answered"]));
  });

  it("C17 · el original del trabajo se sirve en línea con su CSP", async () => {
    const m = await armar();
    const p = await m.empresa();
    const job = await m.ok("POST", "jobs", { cookie: p.cookie, body: { templateId: "t", name: "Trabajo de prueba" } }, 201);
    const form = new FormData();
    form.append("files", new File([new Uint8Array(await pdfValido())], "informe.pdf", { type: "application/pdf" }));
    const subido = await m.ok("POST", `jobs/${job.id}/files`, { cookie: p.cookie, form });
    const archivo = subido.job.files.find((x: Fila) => x.name === "informe.pdf");
    const res = await m.llamar("GET", `jobs/${job.id}/files/${archivo.id}`, { cookie: p.cookie });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-disposition")?.startsWith("inline;")).toBe(true);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    const csp = res.headers.get("content-security-policy") ?? "";
    expect(csp).toBe(CSP_ORIGINAL);
    for (const no of ["sandbox", "object-src 'none'", "default-src 'none'"]) expect(csp).not.toContain(no);
  });

  it("C18 · los correos de la tanda van solo a quien corresponde", async () => {
    const m = await armar();
    const p = await m.empresa();
    const beto = await m.invitar(p.cookie, BETO, "editor");
    const lia = await m.invitar(p.cookie, LIA, "lector");
    for (const [i, [email, activo]] of ([["olga@prueba.test", true], ["pablo@prueba.test", true], ["pedro@prueba.test", false]] as const).entries())
      await m.store.collection<any>("operadores").insert({ id: `op_${i + 1}`, email, nombre: email.split("@")[0], passwordHash: "x", totpSecretoCifrado: "x", totpUltimoPaso: null, codigosRespaldo: [], activo, creado: "2026-12-01T00:00:00.000Z", versionAlta: 1 });
    await m.activar(beto.cookie);
    const fl = await m.activar(lia.cookie);

    await m.storage.remove("respaldos");
    await m.store.collection("tareas_corridas").remove("respaldo:2026-12-22");
    await new Promise((r) => setTimeout(r, 60)); // los correos de la preparación no son de este criterio
    m.correos.length = 0;
    m.falla.respaldos = true;

    const fetchEspia = vi.fn(async () => Promise.reject(new Error("sin red en las pruebas")));
    vi.stubGlobal("fetch", fetchEspia);

    expect((await m.llamar("POST", "contacto", { ip: IP, body: B })).status).toBeLessThan(300);
    await m.ok("DELETE", `team/${beto.userId}/totp`, { cookie: p.cookie });
    const nuevos = await m.ok("POST", "auth/totp/backup-codes", { cookie: lia.cookie, body: { code: codigo(fl.secreto) } });
    await m.ok("POST", "auth/totp/disable", { cookie: lia.cookie, body: { code: nuevos.backupCodes[0] } });
    const tareas = await m.ok("POST", "plataforma/tareas", { bearer: "cron-prueba-0000-0000" });
    await new Promise((r) => setTimeout(r, 60));

    const anotados = m.correos.map((c) => `${c.asunto} -> ${c.para}`).sort();
    expect(anotados).toEqual(
      [
        "Nuevo mensaje de contacto -> olga@prueba.test",
        "Nuevo mensaje de contacto -> pablo@prueba.test",
        "Quitaron tu segundo factor -> beto@prueba.cl",
        "Tus códigos de respaldo cambiaron -> lia@prueba.cl",
        "Tu segundo factor se desactivó -> lia@prueba.cl",
        "Sin respaldo hace más de 48 horas -> olga@prueba.test",
        "Sin respaldo hace más de 48 horas -> pablo@prueba.test",
      ].sort(),
    );
    for (const c of m.correos) {
      expect(["pedro@prueba.test", PERSONA]).not.toContain(c.para);
      for (const dato of [B.mensaje, B.telefono, B.correo]) expect(JSON.stringify(c)).not.toContain(dato);
    }
    for (const accion of ["segundo factor quitado", "códigos de respaldo nuevos", "segundo factor desactivado"]) expect(await m.veces(p.orgId, accion), accion).toBe(1);
    expect((tareas.tareas as Fila[]).find((t) => t.tarea === "respaldo")?.estado).toBe("error");
    expect(fetchEspia).not.toHaveBeenCalled();
  });

  it("C19 · contratar un plan de la semilla nueva cobra el total con IVA", async () => {
    vi.stubEnv("CAPABASE_COBRO", "mercadopago");
    vi.stubEnv("MP_API_URL", MP);
    vi.stubEnv("MP_ACCESS_TOKEN", "token-falso-de-prueba");
    vi.stubEnv("MP_WEBHOOK_SECRET", "secreto-falso-de-prueba");
    const llamadas: Array<{ metodo: string; url: string; cuerpo?: any }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (entrada: unknown, init: RequestInit = {}) => {
        const metodo = (init.method ?? "GET").toUpperCase();
        llamadas.push({ metodo, url: String(entrada), cuerpo: typeof init.body === "string" ? JSON.parse(init.body) : undefined });
        const cuerpo = metodo === "POST" ? { id: "pre-1", init_point: `${MP}/pagar/pre-1` } : { id: "pre-1", status: "authorized", results: [] };
        return new Response(JSON.stringify(cuerpo), { status: 200, headers: { "content-type": "application/json" } });
      }),
    );
    const m = await armar();
    const p = await m.empresa();
    await m.store.collection<any>("orgs").update(p.orgId, (o) => void (o.perfilFacturacion = { ...PERFIL }));
    const operador = await entrarComoOperador(m.app, m.h, { email: OPERADOR, nombre: "Operador Prueba" });

    const antes = (await m.ok("GET", "plans")).items as Fila[];
    expect(antes.map((x) => x.id).sort()).toEqual(["empresa", "estudio", "independiente", "profesional"]);
    for (const x of antes) expect(x.precioTotal, x.id).toBe("");
    expect((await m.ok("GET", "account", { cookie: p.cookie })).limites).toEqual({ trabajosMes: 100, miembros: 10 });

    await m.ok("PATCH", "plataforma/plans/estudio", { cookie: operador.cookie, body: { precioMensual: "30000" } });
    const estudio = ((await m.ok("GET", "plans", { cookie: p.cookie })).items as Fila[]).find((x) => x.id === "estudio")!;
    expect(estudio).toMatchObject({ precioIva: "5700", precioTotal: "35700" });
    await m.ok("POST", "account/subscribe", { cookie: p.cookie, body: { planId: "estudio" } });
    const altas = llamadas.filter((l) => l.metodo === "POST" && l.url === `${MP}/preapproval`);
    expect(altas).toHaveLength(1);
    expect(altas[0].cuerpo.auto_recurring.transaction_amount).toBe(35700);

    await (m.app as any).cobro.aplicar("mercadopago", [{ tipo: "pago_confirmado", orgId: p.orgId, idExterno: "pago-1", monto: "35700", moneda: "CLP", fecha: "2026-12-22", periodo: "2026-12", suscripcionExterna: "pre-1" }]);
    const cuenta = await m.ok("GET", "account", { cookie: p.cookie });
    // `GET account` entrega el plan vigente en `plan` (tipo `Cuenta`); no hay un campo `planId`
    expect(cuenta.plan.id).toBe("estudio");
    expect(cuenta.limites).toEqual({ trabajosMes: 30, miembros: 3 });
    const cobros = (await m.store.paraEmpresa(p.orgId).collection<any>("cobros").find()) as Fila[];
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ monto: "35700", neto: "30000", iva: "5700" });
    const detalle = await m.ok("GET", `plataforma/orgs/${p.orgId}`, { cookie: operador.cookie });
    expect(detalle.plan).toMatchObject({ precioMensual: "30000", precioTotal: "35700" });
    expect(llamadas.length).toBeGreaterThan(0);
    for (const l of llamadas) expect(l.url.startsWith(`${MP}/`), l.url).toBe(true);
  });

  it("C20 · una ruta y una tarea nuevas avisan a Sentry sin datos", async () => {
    const m = await armar();
    const registro = vi.spyOn(console, "error").mockImplementation(() => undefined);
    registro.mockClear();
    m.reportarError.mockClear();
    await m.store.collection("tareas_corridas").remove("respaldo:2026-12-22");
    m.falla.contactos = true;
    m.falla.respaldos = true;

    const res = await m.llamar("POST", "contacto", { ip: IP, body: B });
    expect(res.status).toBe(500);
    expect(await res.json()).toStrictEqual({ error: "Algo no salió bien. Inténtalo de nuevo en unos segundos." });
    await m.ok("POST", "plataforma/tareas", { bearer: "cron-prueba-0000-0000" });

    const avisos = m.reportarError.mock.calls.map((c, i) => ({ donde: c[1] as Fila, orden: m.reportarError.mock.invocationCallOrder[i]! }));
    const api = avisos.filter((a) => a.donde.origen === "api");
    const tarea = avisos.filter((a) => a.donde.origen === "tarea");
    expect(api.map((a) => a.donde)).toStrictEqual([{ origen: "api", metodo: "POST", ruta: "contacto" }]);
    expect(tarea.map((a) => a.donde)).toStrictEqual([{ origen: "tarea", ruta: "tarea respaldo" }]);
    const logs = registro.mock.calls.map((c, i) => ({ texto: c.map(String).join(" "), orden: registro.mock.invocationCallOrder[i]! }));
    const logTarea = logs.find((l) => l.texto.includes("tarea respaldo falló"));
    const logApi = logs.find((l) => l.texto.includes("falla de prueba"));
    expect(logApi, "console.error del 500").toBeDefined();
    expect(logTarea, "console.error de la tarea").toBeDefined();
    expect(logApi!.orden).toBeLessThan(api[0].orden);
    expect(logTarea!.orden).toBeLessThan(tarea[0].orden);
    const enviado = JSON.stringify(avisos.map((a) => a.donde));
    for (const dato of [B.correo, IP, B.empresa]) expect(enviado).not.toContain(dato);
  });
});
