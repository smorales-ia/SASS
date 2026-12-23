/**
 * #64 · RF-55 · términos de servicio y política de privacidad en el núcleo (C1 a C12). Google se simula reemplazando
 * `fetch`; `FileStore` temporal y doble de correo. Sin red. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, FileStore, LocalGateway, LocalStorage, createHandlers, sessionCookieName } from "../src/server";
import { api } from "../src/client";
import type { Pack } from "../src/types";

const APP = "https://app.prueba.cl";
const CORREO = "persona@prueba.cl";
const CLAVE = "clave-prueba-1";
const INVITADA = "beto@prueba.cl";
const AHORA = "2026-12-22T12:00:00.000Z";
const ACEPTAR = "Para crear la cuenta debes aceptar los términos y la política de privacidad.";
const VIGENTE = { version: "0.2", fecha: AHORA };

const legal = {
  version: "0.2",
  fecha: "2026-12-01",
  preliminar: true,
  terminos: [{ titulo: "Uso del servicio", parrafos: ["Texto de prueba de términos."] }],
  privacidad: [{ titulo: "Datos que guardamos", parrafos: ["Texto de prueba de privacidad."] }],
};
const sinTextos: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};
const conTextos = { ...sinTextos, legal } as Pack;
const COOKIE = sessionCookieName(sinTextos.id);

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

const directorios: string[] = [];

async function armar(pack: Pack = conTextos) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "terminos-"));
  directorios.push(dir);
  const store = new FileStore(dir);
  const correos: Array<{ para: string; texto: string }> = [];
  const correo = { proveedor: "consola" as const, enviar: async (m: { para: string; texto: string }) => void correos.push(m) };
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "files")), gateway: new LocalGateway(), secret: "secreto-de-prueba", demo: false, correo: correo as never });
  await app.whenReady();
  const h = createHandlers(app);

  const llamar = (metodo: "GET" | "POST", ruta: string, init: { cookie?: string; body?: unknown } = {}) =>
    h[metodo](
      new Request(`http://localhost/api/${ruta}`, {
        method: metodo,
        headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      }),
      { params: Promise.resolve({ path: ruta.split("?")[0].split("/") }) },
    );

  const usuarios = () => store.collection<any>("users").find() as Promise<Fila[]>;
  const usuario = async (email = CORREO) => (await usuarios()).find((u) => u.email === email);
  const empresas = () => store.collection<any>("orgs").find() as Promise<Fila[]>;
  const sesiones = () => store.collection<any>("sesiones").find() as Promise<Fila[]>;

  async function enlace(pantalla: "verificar" | "invitacion"): Promise<string> {
    const re = new RegExp(`/acceso/${pantalla}\\?t=([A-Za-z0-9_-]+)`);
    return vi.waitFor(() => {
      const m = [...correos].reverse().map((c) => re.exec(c.texto)).find(Boolean);
      if (!m) throw new Error(`no salió el enlace de ${pantalla}`);
      return m[1];
    });
  }

  const datosAlta = { orgName: "Empresa Prueba", name: "Persona Prueba", email: CORREO, password: CLAVE };
  const alta = (extra: Fila = { aceptaTerminos: true }) => llamar("POST", "auth/register", { body: { ...datosAlta, ...extra } });

  /** Persona (admin) creada; con `confirmar`, con el correo confirmado */
  async function registrar(confirmar = false) {
    const res = await alta();
    expect(res.status).toBe(201);
    const cookie = cookieSesion(res)!.par;
    if (confirmar) expect((await llamar("POST", "auth/verify", { body: { token: await enlace("verificar") } })).status).toBe(200);
    return cookie;
  }

  /** Persona con la versión guardada `version` (`null`: sin la clave) */
  async function conVersion(version: string | null, fecha = "2026-11-01T10:00:00.000Z", confirmar = false) {
    await registrar(confirmar);
    await store.collection<any>("users").update((await usuario())!.id, (u) => {
      if (version === null) delete u.terminos;
      else u.terminos = { version, fecha };
    });
  }

  const entrar = (extra: Fila = {}, password = CLAVE) => llamar("POST", "auth/login", { body: { email: CORREO, password, ...extra } });

  async function invitar(admin: string) {
    const res = await llamar("POST", "team", { cookie: admin, body: { email: INVITADA, role: "editor" } });
    expect(res.status).toBe(201);
    return enlace("invitacion");
  }
  const aceptar = (token: string, extra: Fila = {}) => llamar("POST", `auth/invitation/${token}/accept`, { body: { name: "Beto Prueba", password: "clave-prueba-2", ...extra } });

  async function iniciar(consulta = "") {
    const res = await llamar("GET", `auth/google${consulta}`);
    expect([302, 303], "el inicio redirige a Google").toContain(res.status);
    const url = new URL(res.headers.get("location") ?? "");
    const cookie = cookiesDe(res).find((c) => c.valor !== "")!;
    return { res, url, cookie: cookie.par, state: url.searchParams.get("state")!, nonce: url.searchParams.get("nonce")! };
  }
  type Inicio = Awaited<ReturnType<typeof iniciar>>;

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
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ id_token: `${b64({ alg: "RS256" })}.${b64(claims)}.firma-prueba` }), { status: 200, headers: { "Content-Type": "application/json" } })),
    );
  }

  async function entrarConGoogle(consulta: string, datos: Fila = {}) {
    const ini = await iniciar(consulta);
    google(ini, datos);
    return llamar("GET", `auth/google/vuelta?code=codigo-prueba&state=${encodeURIComponent(ini.state)}`, { cookie: ini.cookie });
  }

  return { store, llamar, usuarios, usuario, empresas, sesiones, enlace, alta, registrar, conVersion, entrar, invitar, aceptar, entrarConGoogle };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(AHORA));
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

async function sinAceptar(res: Response) {
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: ACEPTAR });
  expect(res.headers.getSetCookie()).toEqual([]);
}

describe("RF-55 · términos en el núcleo", () => {
  it("C1 · crear cuenta sin aceptar", async () => {
    const m = await armar();
    for (const extra of [{}, { aceptaTerminos: false }]) await sinAceptar(await m.alta(extra));
    expect(await m.usuarios()).toEqual([]);
    expect(await m.empresas()).toEqual([]);
  });

  it("C2 · crear cuenta guarda versión y fecha", async () => {
    const m = await armar();
    const res = await m.alta({ aceptaTerminos: true });
    expect(res.status).toBe(201);
    expect(cookieSesion(res)).toBeTruthy();
    expect((await m.usuario())!.terminos).toEqual(VIGENTE);
  });

  it("C3 · sin textos del pack no cambia nada", async () => {
    const m = await armar(sinTextos);
    const res = await m.alta({});
    expect(res.status).toBe(201);
    const admin = cookieSesion(res)!.par;
    expect((await m.llamar("POST", "auth/verify", { body: { token: await m.enlace("verificar") } })).status).toBe(200);
    const acepta = await m.aceptar(await m.invitar(admin));
    expect(acepta.status).toBe(201);
    expect(cookieSesion(acepta)).toBeTruthy();
    const usuarios = await m.usuarios();
    expect(usuarios).toHaveLength(2);
    for (const u of usuarios) expect("terminos" in u).toBe(false);
  });

  it("C4 · versión cambiada no abre sesión", async () => {
    for (const version of ["0.1", null]) {
      const m = await armar();
      await m.conVersion(version);
      const antes = (await m.usuario())!;
      const sesiones = (await m.sesiones()).length;
      vi.setSystemTime(new Date("2026-12-22T13:00:00.000Z"));
      const res = await m.entrar();
      expect(res.status, String(version)).toBe(200);
      expect(await res.json()).toEqual({ terminosPendientes: true });
      expect(res.headers.getSetCookie()).toEqual([]);
      expect(await m.sesiones()).toHaveLength(sesiones);
      const despues = (await m.usuario())!;
      expect(despues.lastLoginAt).toBe(antes.lastLoginAt);
      expect(despues.terminos).toEqual(antes.terminos);
      vi.setSystemTime(new Date(AHORA));
    }
  });

  it("C5 · aceptar al volver a entrar", async () => {
    const m = await armar();
    await m.conVersion("0.1");
    const res = await m.entrar({ aceptaTerminos: true });
    expect(res.status).toBe(200);
    expect(((await res.json()) as Fila).user.email).toBe(CORREO);
    expect(cookieSesion(res)!.cruda).toMatch(/Max-Age=1209600\b/);
    expect((await m.usuario())!.terminos).toEqual(VIGENTE);
    const otra = await m.entrar();
    expect(otra.status).toBe(200);
    expect(cookieSesion(otra)).toBeTruthy();
  });

  it("C6 · contraseña errada no acepta", async () => {
    const m = await armar();
    await m.conVersion("0.1");
    const res = await m.entrar({ aceptaTerminos: true }, "otra-clave-1");
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "El correo o la contraseña no coinciden" });
    expect((await m.usuario())!.terminos.version).toBe("0.1");
    // gemelo: con la contraseña correcta sí queda pendiente y no abre sesión
    expect(await (await m.entrar()).json()).toEqual({ terminosPendientes: true });
  });

  it("C7 · misma versión entra sin pedir nada", async () => {
    const m = await armar();
    await m.conVersion("0.2", "2026-12-05T10:00:00.000Z");
    const res = await m.entrar();
    expect(res.status).toBe(200);
    expect(cookieSesion(res)).toBeTruthy();
    expect((await m.usuario())!.terminos.fecha).toBe("2026-12-05T10:00:00.000Z");
  });

  it("C8 · crear cuenta con Google exige aceptar", async () => {
    const m = await armar();
    const vuelta = await m.entrarConGoogle("?volver=%2Finicio");
    expect(vuelta.status).toBe(303);
    const alta = cookiesDe(vuelta).find((c) => c.valor !== "" && /Max-Age=600\b/.test(c.cruda))!;
    expect(alta, "cookie de alta pendiente").toBeTruthy();
    const crear = (extra: Fila) => m.llamar("POST", "auth/google/cuenta", { cookie: alta.par, body: { orgName: "Empresa Prueba", ...extra } });
    const sin = await crear({});
    expect(sin.status).toBe(400);
    expect(await sin.json()).toEqual({ error: ACEPTAR });
    expect(await m.usuarios()).toEqual([]);
    expect(await m.empresas()).toEqual([]);
    const con = await crear({ aceptaTerminos: true });
    expect(con.status).toBe(201);
    expect(cookieSesion(con)).toBeTruthy();
    expect((await m.usuario())!.terminos).toEqual(VIGENTE);
  });

  it("C9 · entrar con Google con versión cambiada", async () => {
    const m = await armar();
    await m.conVersion("0.1", "2026-11-01T10:00:00.000Z", true);
    const antes = (await m.usuario())!.terminos;
    const res = await m.entrarConGoogle("?volver=%2Foperaciones%2Fabc");
    expect(res.status).toBe(303);
    const destino = new URL(res.headers.get("location") ?? "", APP);
    expect(destino.pathname).toBe("/entrar");
    expect(destino.searchParams.get("terminos")).toBe("pendiente");
    expect(destino.searchParams.get("volver")).toBe("/operaciones/abc");
    expect(cookieSesion(res)).toBeUndefined();
    expect((await m.usuario())!.terminos).toEqual(antes);

    const acepta = await m.entrarConGoogle("?terminos=1&volver=%2Foperaciones%2Fabc");
    expect(acepta.status).toBe(303);
    expect((acepta.headers.get("location") ?? "").replace(APP, "")).toBe("/operaciones/abc");
    expect(cookieSesion(acepta)).toBeTruthy();
    expect((await m.usuario())!.terminos.version).toBe("0.2");
  });

  it("C10 · aceptar una invitación exige los términos", async () => {
    const m = await armar();
    const token = await m.invitar(await m.registrar(true));
    for (const extra of [{}, { aceptaTerminos: false }]) {
      await sinAceptar(await m.aceptar(token, extra));
      expect(await m.usuario(INVITADA)).toBeUndefined();
      expect((await m.llamar("GET", `auth/invitation/${token}`)).status).toBe(200);
    }
    const res = await m.aceptar(token, { aceptaTerminos: true });
    expect(res.status).toBe(201);
    expect(cookieSesion(res)).toBeTruthy();
    expect(await m.usuario(INVITADA)).toMatchObject({ role: "editor", terminos: VIGENTE });
    expect((await m.llamar("GET", `auth/invitation/${token}`)).status).toBe(410);
  });

  it("C11 · invitación con Google exige los términos", async () => {
    const m = await armar();
    const token = await m.invitar(await m.registrar(true));
    const fn = vi.fn();
    vi.stubGlobal("fetch", fn);
    const sin = await m.llamar("GET", `auth/google?invitacion=${token}&volver=%2Finicio`);
    expect(sin.status).toBe(400);
    expect(await sin.json()).toEqual({ error: ACEPTAR });
    expect(sin.headers.get("location")).toBeNull();
    expect(sin.headers.getSetCookie()).toEqual([]);
    expect(fn).not.toHaveBeenCalled();
    expect((await m.llamar("GET", `auth/invitation/${token}`)).status).toBe(200);

    const res = await m.entrarConGoogle(`?invitacion=${token}&terminos=1&volver=%2Finicio`, { email: INVITADA, sub: "sub-b" });
    expect(res.status).toBe(303);
    expect((res.headers.get("location") ?? "").replace(APP, "")).toBe("/inicio");
    expect(cookieSesion(res)).toBeTruthy();
    expect(await m.usuario(INVITADA)).toMatchObject({ role: "editor", googleSub: "sub-b", terminos: VIGENTE });
    expect((await m.llamar("GET", `auth/invitation/${token}`)).status).toBe(410);
  });

  it("C12 · SDK con aceptaTerminos", async () => {
    let respuesta: unknown = { user: {}, org: {} };
    const fn = vi.fn(async (_url: unknown, _init?: RequestInit) => new Response(JSON.stringify(respuesta), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fn);
    const sdk = api as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>;
    await sdk.login(CORREO, CLAVE);
    await sdk.login(CORREO, CLAVE, { aceptaTerminos: true });
    await sdk.register({ orgName: "Empresa Prueba", name: "Persona Prueba", email: CORREO, password: CLAVE, aceptaTerminos: true });
    await sdk.googleSignup("Empresa Prueba", true);
    await sdk.acceptInvitation("tok-inv", { name: "Beto Prueba", password: "clave-prueba-2", aceptaTerminos: true });
    expect(fn.mock.calls.map(([, init]) => JSON.parse(String(init?.body)))).toEqual([
      { email: CORREO, password: CLAVE },
      { email: CORREO, password: CLAVE, aceptaTerminos: true },
      { orgName: "Empresa Prueba", name: "Persona Prueba", email: CORREO, password: CLAVE, aceptaTerminos: true },
      { orgName: "Empresa Prueba", aceptaTerminos: true },
      { name: "Beto Prueba", password: "clave-prueba-2", aceptaTerminos: true },
    ]);
    expect(String(fn.mock.calls[4][0])).toBe("/api/auth/invitation/tok-inv/accept");
    respuesta = { terminosPendientes: true };
    expect(await sdk.login(CORREO, CLAVE)).toEqual({ terminosPendientes: true });
  });
});
