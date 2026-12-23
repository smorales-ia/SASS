/**
 * RF-50 · ingreso con Google en el núcleo (C1 a C18 y C25). Google se simula reemplazando `fetch`: nunca una llamada
 * real. `FileStore` temporal y doble de correo. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, FileStore, LocalGateway, LocalStorage, createHandlers, sessionCookieName } from "../src/server";
import * as nucleo from "../src/index";
import { api } from "../src/client";
import { base32Decode, totp } from "../src/plataforma/totp";
import type { Pack } from "../src/types";

const APP = "https://app.prueba.cl";
const REDIRECT = `${APP}/api/auth/google/vuelta`;
const URL_AUTORIZAR = "https://accounts.google.com/o/oauth2/v2/auth";
const URL_CANJE = "https://oauth2.googleapis.com/token";
const CORREO = "persona@prueba.cl";
const CLAVE = "clave-prueba-1";
const GENERICO = { error: "Algo no salió bien. Inténtalo de nuevo." };
const NO_COINCIDE = "El correo o la contraseña no coinciden";
const ENLACE_VENCIDO = "Este enlace venció o ya se usó. Pide un enlace nuevo.";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};
const COOKIE = sessionCookieName(pack.id);

type Metodo = "GET" | "POST" | "DELETE";
type Fila = Record<string, any>;

interface CookieLeida {
  nombre: string;
  valor: string;
  cruda: string;
  par: string;
}
const cookiesDe = (res: Response): CookieLeida[] =>
  res.headers.getSetCookie().map((cruda) => {
    const par = cruda.split(";")[0];
    const i = par.indexOf("=");
    return { nombre: par.slice(0, i), valor: par.slice(i + 1), cruda, par };
  });
const cookieSesion = (res: Response) => cookiesDe(res).find((c) => c.nombre === COOKIE && c.valor !== "");
/** `Location` sin el origen de la app, sea la ruta relativa o la absoluta */
const destino = (res: Response) => (res.headers.get("location") ?? "").replace(APP, "");

const directorios: string[] = [];

async function armar() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "google-"));
  directorios.push(dir);
  const store = new FileStore(dir);
  const correos: Array<{ para: string; asunto: string; texto: string }> = [];
  const correo = { proveedor: "consola" as const, enviar: async (m: { para: string; asunto: string; texto: string; html: string }) => void correos.push(m) };
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "files")), gateway: new LocalGateway(), secret: "secreto-de-prueba", demo: false, correo: correo as never });
  await app.whenReady();
  const h = createHandlers(app);
  /** Todas las cabeceras `Set-Cookie` que devolvió la API en este mundo */
  const devueltas: string[] = [];

  async function llamar(metodo: Metodo, ruta: string, init: { cookie?: string; body?: unknown } = {}): Promise<Response> {
    const res = await h[metodo](
      new Request(`http://localhost/api/${ruta}`, {
        method: metodo,
        headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      }),
      { params: Promise.resolve({ path: ruta.split("?")[0].split("/") }) },
    );
    devueltas.push(...res.headers.getSetCookie());
    return res;
  }

  const usuarios = () => store.collection<any>("users").find() as Promise<Fila[]>;
  const usuario = async (email = CORREO) => (await usuarios()).find((u) => u.email === email);
  const empresas = () => store.collection<any>("orgs").find() as Promise<Fila[]>;
  const foto = async () => JSON.stringify({ users: await usuarios(), orgs: await empresas() });

  /** El token del último enlace de esa pantalla enviado por correo */
  async function enlace(pantalla: "verificar" | "restablecer" | "invitacion"): Promise<string> {
    const re = new RegExp(`/acceso/${pantalla}\\?t=([A-Za-z0-9_-]+)`);
    return vi.waitFor(() => {
      const m = [...correos].reverse().map((c) => re.exec(c.texto)).find(Boolean);
      if (!m) throw new Error(`no salió el enlace de ${pantalla}`);
      return m[1];
    });
  }

  async function registrar(email = CORREO, orgName = "Empresa Prueba", confirmar = false) {
    const res = await llamar("POST", "auth/register", { body: { orgName, name: "Persona Registrada", email, password: CLAVE } });
    expect(res.status).toBe(201);
    const cookie = cookieSesion(res)!.par;
    if (confirmar) expect((await llamar("POST", "auth/verify", { body: { token: await enlace("verificar") } })).status).toBe(200);
    return cookie;
  }

  async function iniciar(consulta = "") {
    const res = await llamar("GET", `auth/google${consulta}`);
    expect([302, 303], "el inicio redirige a Google").toContain(res.status);
    const url = new URL(res.headers.get("location") ?? "");
    const cookie = cookiesDe(res).find((c) => c.valor !== "")!;
    return { res, url, cookie: cookie.par, nombreCookie: cookie.nombre, state: url.searchParams.get("state")!, nonce: url.searchParams.get("nonce")!, challenge: url.searchParams.get("code_challenge")! };
  }
  type Inicio = Awaited<ReturnType<typeof iniciar>>;

  /** `fetch` simulado del canje: el token del ID lleva `datos` sobre los valores válidos */
  function google(ini: Inicio, datos: Fila = {}) {
    const b64 = (x: unknown) => Buffer.from(JSON.stringify(x)).toString("base64url");
    const claims = {
      iss: "https://accounts.google.com",
      aud: "cliente-prueba",
      exp: Math.floor(Date.now() / 1000) + 3600,
      nonce: ini.nonce,
      email: CORREO,
      email_verified: true,
      sub: "sub-1",
      name: "Persona Prueba",
      ...datos,
    };
    const fn = vi.fn(async (_url: unknown, _init?: RequestInit) =>
      new Response(JSON.stringify({ id_token: `${b64({ alg: "RS256" })}.${b64(claims)}.firma-prueba`, access_token: "acceso-prueba-123", refresh_token: "refresco-prueba-456", token_type: "Bearer" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fn);
    return fn;
  }

  const volverDeGoogle = (ini: Inicio, state = ini.state, cookie: string | undefined = ini.cookie) =>
    llamar("GET", `auth/google/vuelta?code=codigo-prueba&state=${encodeURIComponent(state)}`, { cookie });

  /** Inicio + vuelta válida */
  async function entrarConGoogle(consulta = "", datos: Fila = {}) {
    const ini = await iniciar(consulta);
    const fn = google(ini, datos);
    const res = await volverDeGoogle(ini);
    return { ini, fn, res };
  }

  /** Alta pendiente: la cookie que deja la vuelta de un correo sin cuenta */
  async function altaPendiente() {
    const { res } = await entrarConGoogle("?volver=%2Finicio");
    expect(destino(res)).toBe("/acceso/google?volver=%2Finicio");
    const alta = cookiesDe(res).find((c) => c.valor !== "" && /Max-Age=600\b/.test(c.cruda))!;
    expect(alta, "cookie de alta pendiente").toBeTruthy();
    return alta;
  }

  const crearConGoogle = (cookie?: string) => llamar("POST", "auth/google/cuenta", { cookie, body: { orgName: "Empresa Prueba" } });
  const entrar = (password: string, email = CORREO) => llamar("POST", "auth/login", { body: { email, password } });
  const me = (cookie: string) => llamar("GET", "auth/me", { cookie });

  /** Un admin confirmado invita a `persona@prueba.cl` como editor */
  async function invitar() {
    const admin = await registrar("admin@prueba.cl", "Empresa Prueba", true);
    const res = await llamar("POST", "team", { cookie: admin, body: { email: CORREO, role: "editor" } });
    expect(res.status).toBe(201);
    const id = ((await res.json()) as Fila).id as string;
    return { admin, id, token: await enlace("invitacion") };
  }

  return { dir, store, correos, devueltas, llamar, usuarios, usuario, empresas, foto, enlace, registrar, iniciar, google, volverDeGoogle, entrarConGoogle, altaPendiente, crearConGoogle, entrar, me, invitar };
}
type Mundo = Awaited<ReturnType<typeof armar>>;

async function sinEfectos(m: Mundo, res: Response, a: string, antes: string) {
  expect(res.status).toBe(303);
  expect(destino(res)).toBe(a);
  expect(cookieSesion(res)).toBeUndefined();
  expect(await m.foto()).toBe(antes);
}

// ───────────── recorridos que C18 vuelve a usar ─────────────
async function recorridoConfirmado() {
  const m = await armar();
  const sesionA = await m.registrar(CORREO, "Empresa Prueba", true);
  expect((await m.usuario())!.googleSub).toBeUndefined();
  const { res } = await m.entrarConGoogle("?volver=%2Foperaciones%2Fabc");
  return { m, sesionA, res };
}

async function recorridoSinConfirmar(factor: "activo" | "pendiente") {
  const m = await armar();
  const sesionA = await m.registrar();
  const v = await m.enlace("verificar");
  expect((await m.llamar("POST", "auth/forgot", { body: { email: CORREO } })).status).toBe(200);
  const r = await m.enlace("restablecer");
  const setup = await m.llamar("POST", "auth/totp/setup", { cookie: sesionA });
  expect(setup.status, "setup del segundo factor").toBe(200);
  const secreto = ((await setup.json()) as Fila).secret as string;
  const codigo = () => totp(base32Decode(secreto), Math.floor(Date.now() / 1000));
  if (factor === "activo") expect((await m.llamar("POST", "auth/totp/enable", { cookie: sesionA, body: { code: codigo() } })).status).toBe(200);
  const { res } = await m.entrarConGoogle("?volver=%2Finicio");
  return { m, sesionA, v, r, codigo, res };
}

async function recorridoAlta() {
  const m = await armar();
  const alta = await m.altaPendiente();
  const res = await m.crearConGoogle(alta.par);
  return { m, res };
}

async function recorridoInvitacion() {
  const m = await armar();
  const inv = await m.invitar();
  const { res } = await m.entrarConGoogle(`?invitacion=${inv.token}&volver=%2Finicio`);
  return { m, inv, res };
}

beforeEach(() => {
  vi.stubEnv("GOOGLE_CLIENT_ID", "cliente-prueba");
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "secreto-prueba");
  vi.stubEnv("CAPABASE_APP_URL", APP);
  vi.stubEnv("CAPABASE_ALLOW_SIGNUP", "");
  vi.stubEnv("CORREO_PROVEEDOR", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  for (const d of directorios.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-50 · ingreso con Google", () => {
  it("C1 · apagado sin las dos variables", async () => {
    const activo = (nucleo as unknown as { ingresoGoogleActivo: (env: Record<string, string>) => boolean }).ingresoGoogleActivo;
    for (const vacia of ["GOOGLE_CLIENT_SECRET", "GOOGLE_CLIENT_ID"]) {
      vi.stubEnv("GOOGLE_CLIENT_ID", "cliente-prueba");
      vi.stubEnv("GOOGLE_CLIENT_SECRET", "secreto-prueba");
      vi.stubEnv(vacia, "");
      const m = await armar();
      const fn = vi.fn();
      vi.stubGlobal("fetch", fn);
      const respuestas = [
        await m.llamar("GET", "auth/google"),
        await m.llamar("GET", "auth/google/vuelta?code=c&state=s"),
        await m.llamar("POST", "auth/google/cuenta", { body: { orgName: "Empresa Prueba" } }),
      ];
      for (const res of respuestas) {
        expect(res.status, vacia).toBe(404);
        expect(await res.json(), vacia).toEqual({ error: "Ruta no encontrada" });
      }
      expect(fn).not.toHaveBeenCalled();
    }
    expect(activo({ GOOGLE_CLIENT_ID: "cliente-prueba", GOOGLE_CLIENT_SECRET: "" })).toBe(false);
    expect(activo({ GOOGLE_CLIENT_SECRET: "secreto-prueba" })).toBe(false);
    expect(activo({ GOOGLE_CLIENT_ID: "cliente-prueba", GOOGLE_CLIENT_SECRET: "secreto-prueba" })).toBe(true);
  });

  it("C2 · inicio con state, nonce y PKCE", async () => {
    const m = await armar();
    const a = await m.iniciar("?volver=%2Foperaciones%2Fabc");
    const location = a.res.headers.get("location")!;
    expect(location.startsWith(URL_AUTORIZAR)).toBe(true);
    const q = a.url.searchParams;
    expect(q.get("response_type")).toBe("code");
    expect(q.get("client_id")).toBe("cliente-prueba");
    expect(q.get("redirect_uri")).toBe(REDIRECT);
    expect(q.get("scope")!.split(" ")).toEqual(expect.arrayContaining(["openid", "email"]));
    expect(q.get("code_challenge_method")).toBe("S256");
    for (const k of ["state", "nonce", "code_challenge"]) expect(q.get(k), k).toBeTruthy();
    const cruda = a.res.headers.getSetCookie().join("\n");
    expect(cruda).toContain("HttpOnly");
    expect(cruda).toContain("SameSite=Lax");
    expect(cruda).toMatch(/Max-Age=600\b/);
    expect(location).not.toContain("secreto-prueba");
    expect(cruda).not.toContain("secreto-prueba");
    const b = await m.iniciar("?volver=%2Foperaciones%2Fabc");
    expect(b.state).not.toBe(a.state);
    expect(b.nonce).not.toBe(a.nonce);
    expect(b.challenge).not.toBe(a.challenge);
  });

  it("C3 · state que no calza", async () => {
    const m = await armar();
    const ini = await m.iniciar();
    const fn = m.google(ini);
    const antes = await m.foto();
    await sinEfectos(m, await m.volverDeGoogle(ini, `${ini.state}x`), "/entrar?error=google", antes);
    await sinEfectos(m, await m.llamar("GET", `auth/google/vuelta?code=codigo-prueba&state=${encodeURIComponent(ini.state)}`), "/entrar?error=google", antes);
    expect(fn).not.toHaveBeenCalled();
  });

  it("C4 · canje del código con PKCE", async () => {
    const m = await armar();
    const { ini, fn } = await m.entrarConGoogle();
    expect(fn).toHaveBeenCalledTimes(1);
    const [url, init] = fn.mock.calls[0];
    expect(String(url)).toBe(URL_CANJE);
    expect(init!.method).toBe("POST");
    const cuerpo = new URLSearchParams(String(init!.body));
    expect(cuerpo.get("grant_type")).toBe("authorization_code");
    expect(cuerpo.get("code")).toBe("codigo-prueba");
    expect(cuerpo.get("client_id")).toBe("cliente-prueba");
    expect(cuerpo.get("client_secret")).toBe("secreto-prueba");
    expect(cuerpo.get("redirect_uri")).toBe(REDIRECT);
    expect(createHash("sha256").update(cuerpo.get("code_verifier") ?? "").digest("base64url")).toBe(ini.challenge);
    expect(init!.signal).toBeTruthy();
  });

  it("C5 · correo con cuenta confirmada: enlaza y entra", async () => {
    const { m, sesionA, res } = await recorridoConfirmado();
    expect(res.status).toBe(303);
    expect(destino(res)).toBe("/operaciones/abc");
    const sesion = cookieSesion(res)!;
    expect(sesion.cruda).toMatch(/Max-Age=1209600\b/);
    expect(cookiesDe(res).some((c) => c.nombre !== COOKIE && /Max-Age=0\b/.test(c.cruda))).toBe(true);
    expect((await m.usuario())!.googleSub).toBe("sub-1");
    const yo = await m.me(sesion.par);
    expect(yo.status).toBe(200);
    const cuerpo = (await yo.json()) as Fila;
    expect(cuerpo.user.email).toBe(CORREO);
    expect(JSON.stringify(cuerpo)).not.toContain("googleSub");
    const bitacora = (await m.store.collection<any>("org_audit").find()) as Fila[];
    expect(bitacora.filter((e) => e.action === "inicio de sesión" && e.by === CORREO)).toHaveLength(1);
    expect((await m.me(sesionA)).status).toBe(200);
    const login = await m.entrar(CLAVE);
    expect(login.status).toBe(200);
    expect(cookieSesion(login)).toBeTruthy();
  });

  it("C6 · correo sin confirmar: cierra lo anterior antes de enlazar", async () => {
    for (const factor of ["activo", "pendiente"] as const) {
      const { m, sesionA, v, r, codigo, res } = await recorridoSinConfirmar(factor);
      expect(res.status, factor).toBe(303);
      expect(destino(res), factor).toBe("/inicio");
      const nueva = cookieSesion(res)!;
      expect(nueva, factor).toBeTruthy();
      expect((await m.usuario())!.googleSub, factor).toBe("sub-1");
      expect((await m.me(sesionA)).status, factor).toBe(401);
      const vieja = await m.entrar(CLAVE);
      expect(vieja.status, factor).toBe(401);
      expect(((await vieja.json()) as Fila).error).toBe(NO_COINCIDE);
      for (const [ruta, body] of [
        ["auth/verify", { token: v }],
        ["auth/reset", { token: r, password: "clave-nueva-1" }],
      ] as const) {
        const gastado = await m.llamar("POST", ruta, { body });
        expect(gastado.status, `${factor} ${ruta}`).toBe(410);
        expect(((await gastado.json()) as Fila).error).toBe(ENLACE_VENCIDO);
      }
      const yo = await m.me(nueva.par);
      expect(yo.status, factor).toBe(200);
      const user = ((await yo.json()) as Fila).user;
      expect(user.correoVerificado, factor).toBe(true);
      expect(user.segundoFactor, factor).toBe(false);
      if (factor === "pendiente") {
        const enable = await m.llamar("POST", "auth/totp/enable", { cookie: nueva.par, body: { code: codigo() } });
        expect(enable.status).toBe(400);
        expect(((await enable.json()) as Fila).error).toBe("El código no es válido. Revisa tu app de autenticación y vuelve a intentar.");
      }
      m.correos.length = 0;
      expect((await m.llamar("POST", "auth/forgot", { body: { email: CORREO } })).status).toBe(200);
      const r2 = await m.enlace("restablecer");
      expect((await m.llamar("POST", "auth/reset", { body: { token: r2, password: "clave-nueva-1" } })).status).toBe(200);
      const login = await m.entrar("clave-nueva-1");
      expect(login.status, factor).toBe(200);
      expect(cookieSesion(login), factor).toBeTruthy();
    }
  });

  it("C7 · token del ID que no vale", async () => {
    const m = await armar();
    await m.registrar(CORREO, "Empresa Prueba", true);
    const casos: Array<[string, Fila]> = [
      ["aud", { aud: "otro-cliente" }],
      ["iss", { iss: "https://otro.prueba.cl" }],
      ["exp", { exp: Math.floor(Date.now() / 1000) - 3600 }],
      ["nonce", { nonce: "nonce-distinto" }],
    ];
    for (const [nombre, datos] of casos) {
      const antes = await m.foto();
      const { res } = await m.entrarConGoogle("", datos);
      expect(destino(res), nombre).toBe("/entrar?error=google");
      await sinEfectos(m, res, "/entrar?error=google", antes);
    }
    await m.store.collection<any>("users").update((await m.usuario())!.id, (u) => void (u.googleSub = "sub-1"));
    const antes = await m.foto();
    const { res } = await m.entrarConGoogle("", { sub: "sub-2" });
    await sinEfectos(m, res, "/entrar?error=google", antes);
  });

  it("C8 · correo no verificado por Google", async () => {
    const m = await armar();
    await m.registrar();
    const antes = await m.foto();
    const { res } = await m.entrarConGoogle("", { email_verified: false });
    await sinEfectos(m, res, "/entrar?error=google_correo", antes);
    const u = (await m.usuario())!;
    expect(u.googleSub).toBeUndefined();
    expect(u.correoVerificado).toBe(false);
    expect((await m.entrar(CLAVE)).status).toBe(200);
  });

  it("C9 · Google falla", async () => {
    for (const falla of [async () => new Response("error", { status: 500 }), async () => Promise.reject(new TypeError("fetch failed"))]) {
      const m = await armar();
      const ini = await m.iniciar();
      const fn = vi.fn(falla);
      vi.stubGlobal("fetch", fn);
      const registro = vi.spyOn(console, "error").mockImplementation(() => undefined);
      const antes = await m.foto();
      await sinEfectos(m, await m.volverDeGoogle(ini), "/entrar?error=google", antes);
      expect(fn).toHaveBeenCalledTimes(1);
      const escrito = registro.mock.calls.map((c) => c.map((x) => (x instanceof Error ? `${x.message} ${x.stack}` : JSON.stringify(x))).join(" ")).join("\n");
      expect(escrito).not.toContain("secreto-prueba");
      expect(escrito).not.toContain("codigo-prueba");
      registro.mockRestore();
    }
  });

  it("C10 · correo sin cuenta pide la empresa", async () => {
    const m = await armar();
    const { res } = await m.entrarConGoogle("?volver=%2Finicio");
    expect(res.status).toBe(303);
    expect(destino(res)).toBe("/acceso/google?volver=%2Finicio");
    const alta = cookiesDe(res).find((c) => c.valor !== "" && /Max-Age=600\b/.test(c.cruda));
    expect(alta, "cookie de alta pendiente").toBeTruthy();
    expect(alta!.cruda).toContain("HttpOnly");
    expect(cookieSesion(res)).toBeUndefined();
    expect(await m.usuarios()).toHaveLength(0);
    expect(await m.empresas()).toHaveLength(0);
  });

  it("C11 · crea la cuenta con el correo confirmado", async () => {
    const { m, res } = await recorridoAlta();
    expect(res.status).toBe(201);
    const sesion = cookieSesion(res)!;
    expect(sesion).toBeTruthy();
    expect((await m.empresas()).map((o) => o.name)).toEqual(["Empresa Prueba"]);
    const cuenta = await m.llamar("GET", "account", { cookie: sesion.par });
    expect(((await cuenta.json()) as Fila).estado).toBe("prueba");
    const u = (await m.usuario())!;
    expect(u).toMatchObject({ role: "admin", correoVerificado: true, googleSub: "sub-1", name: "Persona Prueba" });
    const tokens = (await m.store.collection<any>("tokens").find()) as Fila[];
    expect(tokens.filter((t) => t.tipo === "verificacion" && t.email === CORREO)).toHaveLength(0);
    const bitacora = (await m.store.collection<any>("org_audit").find()) as Fila[];
    expect(bitacora.filter((e) => e.action === "organización creada")).toHaveLength(1);
    const login = await m.entrar("cualquiera123");
    expect(login.status).toBe(401);
    expect(((await login.json()) as Fila).error).toBe(NO_COINCIDE);
  });

  it("C12 · alta sin cookie vigente", async () => {
    for (const caso of ["sin cookie", "vencida", "alterada"] as const) {
      const m = await armar();
      const alta = await m.altaPendiente();
      let cookie: string | undefined = alta.par;
      if (caso === "sin cookie") cookie = undefined;
      if (caso === "alterada") {
        const i = alta.valor.length - 6;
        cookie = `${alta.nombre}=${alta.valor.slice(0, i)}${alta.valor[i] === "A" ? "B" : "A"}${alta.valor.slice(i + 1)}`;
      }
      if (caso === "vencida") {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(Date.now() + 11 * 60_000);
      }
      const res = await m.crearConGoogle(cookie);
      expect(res.status, caso).toBe(400);
      expect(await res.json(), caso).toEqual(GENERICO);
      expect(await m.usuarios(), caso).toHaveLength(0);
      expect(await m.empresas(), caso).toHaveLength(0);
      vi.useRealTimers();
    }
  });

  it("C13 · registro cerrado", async () => {
    const m = await armar();
    const alta = await m.altaPendiente();
    vi.stubEnv("CAPABASE_ALLOW_SIGNUP", "false");
    const res = await m.crearConGoogle(alta.par);
    expect(res.status).toBe(403);
    expect(((await res.json()) as Fila).error).toBe("El registro está cerrado. Pide una invitación a tu administrador.");
    expect(await m.usuarios()).toHaveLength(0);
    expect(await m.empresas()).toHaveLength(0);
  });

  it("C14 · RN-08 en el alta", async () => {
    const m = await armar();
    const alta = await m.altaPendiente();
    await m.registrar(CORREO, "Otra Prueba");
    const res = await m.crearConGoogle(alta.par);
    expect(res.status).toBe(409);
    expect(((await res.json()) as Fila).error).toBe("Ya existe una cuenta con ese correo");
    expect((await m.usuarios()).filter((u) => u.email === CORREO)).toHaveLength(1);
    expect(await m.empresas()).toHaveLength(1);
  });

  it("C15 · acepta la invitación con el mismo correo", async () => {
    const { m, inv, res } = await recorridoInvitacion();
    expect(res.status).toBe(303);
    expect(destino(res)).toBe("/inicio");
    expect(cookieSesion(res)).toBeTruthy();
    const admin = (await m.usuario("admin@prueba.cl"))!;
    expect(await m.usuario()).toMatchObject({ orgId: admin.orgId, role: "editor", correoVerificado: true, googleSub: "sub-1" });
    expect(await m.empresas()).toHaveLength(1);
    expect((await m.llamar("GET", `auth/invitation/${inv.token}`)).status).toBe(410);
  });

  it("C16 · invitación con otro correo", async () => {
    const m = await armar();
    const inv = await m.invitar();
    const antes = await m.foto();
    const { res } = await m.entrarConGoogle(`?invitacion=${inv.token}&volver=%2Finicio`, { email: "otra@prueba.cl" });
    await sinEfectos(m, res, `/acceso/invitacion?t=${inv.token}&error=google_otro_correo`, antes);
    expect((await m.llamar("GET", `auth/invitation/${inv.token}`)).status).toBe(200);
  });

  it("C17 · invitación vencida o anulada", async () => {
    const m = await armar();
    const inv = await m.invitar();
    const ini = await m.iniciar(`?invitacion=${inv.token}&volver=%2Finicio`);
    expect((await m.llamar("DELETE", `team/invitations/${inv.id}`, { cookie: inv.admin })).status).toBe(200);
    m.google(ini);
    const antes = await m.foto();
    await sinEfectos(m, await m.volverDeGoogle(ini), `/acceso/invitacion?t=${inv.token}`, antes);
  });

  it("C18 · no guarda tokens de Google", async () => {
    const escrito: string[] = [];
    for (const metodo of ["log", "error"] as const) vi.spyOn(console, metodo).mockImplementation((...a: unknown[]) => void escrito.push(a.map(String).join(" ")));
    const mundos: Mundo[] = [];
    for (const recorrido of [recorridoConfirmado, () => recorridoSinConfirmar("activo"), recorridoAlta, recorridoInvitacion]) {
      const { m, res } = await recorrido();
      expect(cookieSesion(res), "el recorrido abre sesión").toBeTruthy();
      mundos.push(m);
    }
    const textos = [...escrito];
    for (const m of mundos) {
      for (const rel of await fs.readdir(m.dir, { recursive: true })) {
        const ruta = path.join(m.dir, rel);
        if ((await fs.stat(ruta)).isFile()) textos.push(await fs.readFile(ruta, "utf8"));
      }
      for (const cruda of m.devueltas) {
        textos.push(cruda);
        for (const parte of cruda.split(";")[0].split("=").slice(1).join("=").split(".")) textos.push(Buffer.from(parte, "base64url").toString("utf8"));
      }
    }
    const todo = textos.join("\n");
    expect(todo).toContain(CORREO); // la lectura no está vacía
    for (const prohibido of ["acceso-prueba-123", "refresco-prueba-456", "firma-prueba", "secreto-prueba"]) expect(todo.includes(prohibido), prohibido).toBe(false);
  });

  it("C25 · SDK y README", async () => {
    const fn = vi.fn(async () => new Response(JSON.stringify({ user: {}, org: {} }), { status: 201, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fn);
    await (api as unknown as { googleSignup: (n: string) => Promise<unknown> }).googleSignup("Empresa Prueba");
    expect(fn).toHaveBeenCalledTimes(1);
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/auth/google/cuenta");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ orgName: "Empresa Prueba" });
    const readme = await fs.readFile(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "README.md"), "utf8");
    expect(readme).toContain("GOOGLE_CLIENT_ID");
    expect(readme).toContain("GOOGLE_CLIENT_SECRET");
  });
});
