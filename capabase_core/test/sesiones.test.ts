/**
 * RF-04 · sesiones en servidor. Cada ingreso es un registro de la colección `sesiones` y el token solo vale mientras
 * ese registro exista, no esté revocado ni vencido. C18, C19, C21, C23 y C24 se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "../src/server";
import { hashPassword, signToken } from "../src/auth/auth";
import type { Pack } from "../src/types";

const T = new Date("2026-12-01T12:00:00.000Z").getTime();
const MIN = 60_000;
const DIA = 86_400_000;
const UA1 = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const UA2 = "Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0";
const TERMINO = "Tu sesión terminó. Vuelve a entrar.";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Demo", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

type Handlers = ReturnType<typeof createHandlers>;
interface Entrada {
  status: number;
  cookie: string;
  token: string;
  setCookie: string;
  json: any;
}
interface Mundo {
  app: Capabase;
  store: MemoryStore;
  h: Handlers;
  ana: { id: string; orgId: string };
}

const COOKIE = sessionCookieName(pack.id);

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; bearer?: string; body?: unknown; headers?: Record<string, string> } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: {
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.bearer ? { authorization: `Bearer ${init.bearer}` } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(init.headers ?? {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

async function entrar(h: Handlers, email: string, password: string, ua = UA1, ip = "203.0.113.7"): Promise<Entrada> {
  const res = await llamar(h, "POST", "auth/login", { body: { email, password }, headers: { "user-agent": ua, "x-forwarded-for": ip } });
  return leerEntrada(res);
}

async function leerEntrada(res: Response): Promise<Entrada> {
  const setCookie = res.headers.get("set-cookie") ?? "";
  const cookie = setCookie.split(";")[0];
  const raw = cookie.startsWith(`${COOKIE}=`) ? cookie.slice(COOKIE.length + 1) : "";
  const token = raw ? decodeURIComponent(raw) : "";
  return { status: res.status, cookie, token, setCookie, json: await res.json().catch(() => ({})) };
}

const me = (h: Handlers, e: { cookie: string }) => llamar(h, "GET", "auth/me", { cookie: e.cookie });
const sidDe = (token: string) => JSON.parse(Buffer.from(token.split(".")[0], "base64url").toString("utf8")).sid as string;
const registros = (m: Mundo) => m.store.collection<any>("sesiones").find();

async function armar(): Promise<Mundo> {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "sesiones-"));
  const store = new MemoryStore();
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s", demo: false });
  await app.whenReady();
  const h = createHandlers(app);
  const reg = await llamar(h, "POST", "auth/register", { body: { orgName: "Estudio Prueba", name: "Ana", email: "ana@example.com", password: "secreta123" } });
  expect(reg.status).toBe(201);
  const u = (await store.collection<any>("users").find()).find((x) => x.email === "ana@example.com");
  // el registro crea una sesión propia; se parte de cero para que cada caso cuente las suyas
  for (const s of await store.collection<any>("sesiones").find()) await store.collection<any>("sesiones").remove(s.id);
  return { app, store, h, ana: { id: u.id, orgId: u.orgId } };
}

async function sembrarBeto(m: Mundo) {
  const id = "usr_beto_prueba";
  await m.store.collection<any>("users").insert({ id, orgId: m.ana.orgId, email: "beto@example.com", name: "Beto", role: "editor", passwordHash: await hashPassword("secreta456"), createdAt: new Date().toISOString() });
  return id;
}

async function registrarCarla(m: Mundo, ua = UA2) {
  const res = await llamar(m.h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Carla", email: "carla@example.com", password: "secreta789" }, headers: { "user-agent": ua } });
  return { res, ...(await leerEntrada(res.clone())) };
}

/** Descubre qué campos pone `DELETE auth/sessions/:id` en un registro revocado (el nombre lo elige el constructor) */
async function parcheDeRevocacion(m: Mundo): Promise<Record<string, unknown>> {
  const a = await entrar(m.h, "ana@example.com", "secreta123");
  const b = await entrar(m.h, "ana@example.com", "secreta123");
  const idB = sidDe(b.token);
  const antes = (await m.store.collection<any>("sesiones").get(idB))!;
  const res = await llamar(m.h, "DELETE", `auth/sessions/${idB}`, { cookie: a.cookie });
  expect(res.status).toBe(200);
  const despues = (await m.store.collection<any>("sesiones").get(idB))!;
  const parche: Record<string, unknown> = {};
  for (const k of Object.keys(despues)) if (k !== "ultimoUso" && JSON.stringify(despues[k]) !== JSON.stringify(antes[k])) parche[k] = despues[k];
  expect(Object.keys(parche).length).toBeGreaterThan(0);
  return parche;
}

describe("RF-04 · sesiones en servidor", () => {
  let m: Mundo;
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(T);
    m = await armar();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("C1 · entrar crea el registro de sesión", async () => {
    // la IP del cliente sale de `x-real-ip`, que fija el borde de Railway (ver `ipCliente` en handler.ts); el primer valor
    // de `x-forwarded-for` lo puede escribir el cliente
    const e = await leerEntrada(
      await llamar(m.h, "POST", "auth/login", {
        body: { email: "ana@example.com", password: "secreta123" },
        headers: { "user-agent": UA1, "x-forwarded-for": "203.0.113.7, 10.0.0.1", "x-real-ip": "203.0.113.7" },
      }),
    );
    expect(e.status).toBe(200);
    const regs = await registros(m);
    expect(regs).toHaveLength(1);
    const r = regs[0];
    expect(r.uid).toBe(m.ana.id);
    expect(r.oid).toBe(m.ana.orgId);
    expect(r.ip).toBe("203.0.113.7");
    expect(new Date(r.expira).getTime() - new Date(r.creada).getTime()).toBe(1209600000);
    expect(new Date(r.creada).getTime()).toBe(T);
    expect(new Date(r.ultimoUso).getTime()).toBe(T);
    expect(r.agente).toContain("Chrome");
    expect(r.agente).toContain("Windows");
    expect(r.agente.length).toBeLessThan(UA1.length);
    expect(e.token.length).toBeGreaterThan(10);
    expect(JSON.stringify(r)).not.toContain(e.token);
  });

  it("C2 · el token lleva sid", async () => {
    const e = await entrar(m.h, "ana@example.com", "secreta123");
    const [r] = await registros(m);
    const payload = JSON.parse(Buffer.from(e.token.split(".")[0], "base64url").toString("utf8"));
    expect(r?.id).toBeTruthy();
    expect(payload.sid).toBe(r?.id);
    expect(payload.uid).toBe(m.ana.id);
    expect(payload.oid).toBe(m.ana.orgId);
  });

  it("C3 · registrarse crea la sesión", async () => {
    const c = await registrarCarla(m);
    expect(c.res.status).toBe(201);
    const carla = (await m.store.collection<any>("users").find()).find((x) => x.email === "carla@example.com");
    const regs = (await registros(m)).filter((r) => r.uid === carla.id);
    expect(regs).toHaveLength(1);
    expect(regs[0].agente).toContain("Firefox");
    const res = await me(m.h, c);
    expect(res.status).toBe(200);
    expect((await res.json()).user.email).toBe("carla@example.com");
  });

  it("C4 · un token sin sid no vale", async () => {
    const token = signToken({ uid: m.ana.id, oid: m.ana.orgId, exp: T + 3_600_000 }, "s");
    const a = await llamar(m.h, "GET", "auth/me", { cookie: `${COOKIE}=${encodeURIComponent(token)}` });
    const b = await llamar(m.h, "GET", "auth/me", { bearer: token });
    expect(a.status).toBe(401);
    expect(b.status).toBe(401);
    expect((await a.json()).error).toBe(TERMINO);
    expect((await b.json()).error).toBe(TERMINO);
  });

  it("C5 · sesión revocada o inexistente no vale", async () => {
    const parche = await parcheDeRevocacion(m);
    const x = await entrar(m.h, "ana@example.com", "secreta123");
    const y = await entrar(m.h, "ana@example.com", "secreta123");
    expect((await me(m.h, x)).status).toBe(200);
    await m.store.collection<any>("sesiones").update(sidDe(x.token), (r) => Object.assign(r, parche));
    await m.store.collection<any>("sesiones").remove(sidDe(y.token));
    for (const e of [x, y]) {
      const res = await me(m.h, e);
      expect(res.status).toBe(401);
      expect((await res.json()).error).toBe(TERMINO);
    }
  });

  it("C6 · la sesión vence a los 14 días", async () => {
    // sin cierre por inactividad (RF-52): el caso mide el vencimiento de 14 días con la sesión sin uso
    await m.store.collection<any>("orgs").update(m.ana.orgId, (o) => void (o.settings = { ...o.settings, inactividadMinutos: 0 }));
    const e = await entrar(m.h, "ana@example.com", "secreta123");
    expect(await registros(m)).toHaveLength(1);
    vi.setSystemTime(T + 13 * DIA);
    expect((await me(m.h, e)).status).toBe(200);
    vi.setSystemTime(T + 14 * DIA + MIN);
    const res = await me(m.h, e);
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe(TERMINO);
  });

  it("C7 · último uso cada 5 minutos como mucho", async () => {
    const e = await entrar(m.h, "ana@example.com", "secreta123");
    vi.setSystemTime(T + 4 * MIN);
    expect((await me(m.h, e)).status).toBe(200);
    expect(new Date((await registros(m))[0].ultimoUso).getTime()).toBe(T);
    vi.setSystemTime(T + 6 * MIN);
    expect((await me(m.h, e)).status).toBe(200);
    expect(new Date((await registros(m))[0].ultimoUso).getTime()).toBe(T + 6 * MIN);
  });

  it("C8 · listar mis sesiones", async () => {
    await sembrarBeto(m);
    const s1 = await entrar(m.h, "ana@example.com", "secreta123", UA1);
    const s2 = await entrar(m.h, "ana@example.com", "secreta123", UA2);
    const s3 = await entrar(m.h, "ana@example.com", "secreta123", UA2);
    await entrar(m.h, "beto@example.com", "secreta456", UA1);
    const del = await llamar(m.h, "DELETE", `auth/sessions/${sidDe(s3.token)}`, { cookie: s1.cookie });
    expect(del.status).toBe(200);
    const res = await llamar(m.h, "GET", "auth/sessions", { cookie: s1.cookie });
    expect(res.status).toBe(200);
    const lista = (await res.json()) as any[];
    expect(lista).toHaveLength(2);
    for (const it of lista) expect(Object.keys(it).sort()).toEqual(["actual", "dispositivo", "id", "ip", "ultimoUso"]);
    expect(lista.map((x) => x.id).sort()).toEqual([sidDe(s1.token), sidDe(s2.token)].sort());
    expect(lista.filter((x) => x.actual).map((x) => x.id)).toEqual([sidDe(s1.token)]);
    expect(lista.map((x) => x.id)).not.toContain(sidDe(s3.token));
  });

  it("C9 · cerrar una sesión", async () => {
    const s1 = await entrar(m.h, "ana@example.com", "secreta123", UA1);
    const s2 = await entrar(m.h, "ana@example.com", "secreta123", UA2);
    const res = await llamar(m.h, "DELETE", `auth/sessions/${sidDe(s2.token)}`, { cookie: s1.cookie });
    expect(res.status).toBe(200);
    expect((await me(m.h, s2)).status).toBe(401);
    expect((await me(m.h, s1)).status).toBe(200);
  });

  it("C10 · no se cierra una sesión ajena", async () => {
    await sembrarBeto(m);
    const s1 = await entrar(m.h, "ana@example.com", "secreta123");
    const beto = await entrar(m.h, "beto@example.com", "secreta456");
    const carla = await registrarCarla(m);
    const r1 = await llamar(m.h, "DELETE", `auth/sessions/${sidDe(beto.token)}`, { cookie: s1.cookie });
    const r2 = await llamar(m.h, "DELETE", `auth/sessions/${sidDe(carla.token)}`, { cookie: s1.cookie });
    const r3 = await llamar(m.h, "DELETE", "auth/sessions/ses_no_existe", { cookie: s1.cookie });
    expect([r1.status, r2.status, r3.status]).toEqual([404, 404, 404]);
    const c1 = await r1.json();
    expect(c1.error).toBeTruthy();
    expect(await r2.json()).toEqual(c1);
    expect(await r3.json()).toEqual(c1);
    expect((await me(m.h, beto)).status).toBe(200);
    expect((await me(m.h, carla)).status).toBe(200);
    // gemelo de presencia: una sesión propia sí se cierra
    const propia = await entrar(m.h, "ana@example.com", "secreta123", UA2);
    const ok = await llamar(m.h, "DELETE", `auth/sessions/${sidDe(propia.token)}`, { cookie: s1.cookie });
    expect(ok.status).toBe(200);
  });

  it("C11 · cerrar las demás sesiones", async () => {
    await sembrarBeto(m);
    const s1 = await entrar(m.h, "ana@example.com", "secreta123", UA1);
    const s2 = await entrar(m.h, "ana@example.com", "secreta123", UA2);
    const s3 = await entrar(m.h, "ana@example.com", "secreta123", UA2);
    const beto = await entrar(m.h, "beto@example.com", "secreta456");
    const res = await llamar(m.h, "POST", "auth/sessions/close-others", { cookie: s1.cookie, body: {} });
    expect(res.status).toBe(200);
    expect((await me(m.h, s1)).status).toBe(200);
    expect((await me(m.h, s2)).status).toBe(401);
    expect((await me(m.h, s3)).status).toBe(401);
    expect((await me(m.h, beto)).status).toBe(200);
  });

  it("C12 · cambiar la contraseña cierra las demás", async () => {
    const s1 = await entrar(m.h, "ana@example.com", "secreta123", UA1);
    const s2 = await entrar(m.h, "ana@example.com", "secreta123", UA2);
    const res = await llamar(m.h, "POST", "auth/password", { cookie: s1.cookie, body: { current: "secreta123", next: "clave-nueva-1" } });
    expect(res.status).toBe(200);
    expect((await me(m.h, s1)).status).toBe(200);
    expect((await me(m.h, s2)).status).toBe(401);
    expect((await llamar(m.h, "POST", "auth/login", { body: { email: "ana@example.com", password: "secreta123" } })).status).toBe(401);
    expect((await llamar(m.h, "POST", "auth/login", { body: { email: "ana@example.com", password: "clave-nueva-1" } })).status).toBe(200);
    const bit = await llamar(m.h, "GET", "auth/me", { cookie: s1.cookie }).then(() => llamar(m.h, "GET", "audit", { cookie: s1.cookie }));
    expect(bit.status).toBe(200);
    const items = (await bit.json()).items as Array<{ action: string }>;
    expect(items.some((x) => x.action === "contraseña cambiada")).toBe(true);
  });

  it("C13 · contraseña no cambiada no cierra nada", async () => {
    const s1 = await entrar(m.h, "ana@example.com", "secreta123", UA1);
    const s2 = await entrar(m.h, "ana@example.com", "secreta123", UA2);
    const a = await llamar(m.h, "POST", "auth/password", { cookie: s1.cookie, body: { current: "otra-clave", next: "clave-nueva-1" } });
    const b = await llamar(m.h, "POST", "auth/password", { cookie: s1.cookie, body: { current: "secreta123", next: "corta" } });
    expect(a.status).toBe(400);
    expect((await a.json()).error).toBe("La contraseña actual no coincide");
    expect(b.status).toBe(400);
    expect((await b.json()).error).toBe("La contraseña debe tener al menos 8 caracteres");
    expect((await me(m.h, s2)).status).toBe(200);
    expect((await llamar(m.h, "POST", "auth/login", { body: { email: "ana@example.com", password: "secreta123" } })).status).toBe(200);
  });

  it("C14 · el cambio de contraseña del perfil también cierra las demás", async () => {
    const s1 = await entrar(m.h, "ana@example.com", "secreta123", UA1);
    const s2 = await entrar(m.h, "ana@example.com", "secreta123", UA2);
    const res = await llamar(m.h, "PATCH", "auth/profile", { cookie: s1.cookie, body: { currentPassword: "secreta123", password: "clave-nueva-2" } });
    expect(res.status).toBe(200);
    expect((await me(m.h, s1)).status).toBe(200);
    expect((await me(m.h, s2)).status).toBe(401);
  });

  it("C15 · quitar a una persona cierra sus sesiones", async () => {
    const parche = await parcheDeRevocacion(m);
    const betoId = await sembrarBeto(m);
    const s1 = await entrar(m.h, "ana@example.com", "secreta123");
    const b1 = await entrar(m.h, "beto@example.com", "secreta456", UA1);
    const b2 = await entrar(m.h, "beto@example.com", "secreta456", UA2);
    const res = await llamar(m.h, "DELETE", `team/${betoId}`, { cookie: s1.cookie });
    expect(res.status).toBe(200);
    expect((await me(m.h, b1)).status).toBe(401);
    expect((await me(m.h, b2)).status).toBe(401);
    for (const e of [b1, b2]) {
      const r = await m.store.collection<any>("sesiones").get(sidDe(e.token));
      expect(r).toBeTruthy();
      for (const k of Object.keys(parche)) expect(r![k]).toBeTruthy();
    }
    expect((await me(m.h, s1)).status).toBe(200);
  });

  it("C16 · salir revoca la sesión", async () => {
    const s1 = await entrar(m.h, "ana@example.com", "secreta123");
    const out = await llamar(m.h, "POST", "auth/logout", { cookie: s1.cookie, body: {} });
    expect(out.status).toBe(200);
    expect(out.headers.get("set-cookie")).toContain("Max-Age=0");
    const res = await llamar(m.h, "GET", "auth/me", { bearer: s1.token });
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe(TERMINO);
  });

  it("C17 · rutas de sesiones exigen sesión", async () => {
    const rs = [
      await llamar(m.h, "GET", "auth/sessions"),
      await llamar(m.h, "DELETE", "auth/sessions/ses_x"),
      await llamar(m.h, "POST", "auth/sessions/close-others", { body: {} }),
      await llamar(m.h, "POST", "auth/password", { body: { current: "a", next: "bbbbbbbb" } }),
    ];
    for (const r of rs) {
      expect(r.status).toBe(401);
      expect((await r.json()).error).toBe(TERMINO);
    }
    // gemelo de presencia: con sesión, la lista responde
    const s1 = await entrar(m.h, "ana@example.com", "secreta123");
    expect((await llamar(m.h, "GET", "auth/sessions", { cookie: s1.cookie })).status).toBe(200);
  });

  it("C20 · las rutas de sesiones están en RUTAS y en la matriz", async () => {
    const { RUTAS } = await import("../src/api/rutas");
    const nuevas = ["GET auth/sessions", "DELETE auth/sessions/:id", "POST auth/sessions/close-others", "POST auth/password"];
    const clave = (r: { metodo: string; patron: string }) => `${r.metodo} ${r.patron}`;
    for (const k of nuevas) expect(RUTAS.find((r) => clave(r) === k)?.sesion, k).toBe(true);
    expect(RUTAS.find((r) => clave(r) === "POST auth/logout")?.sesion).toBe(false);
    const ruta = "./aislamiento/casos-sesiones";
    const mod = (await import(/* @vite-ignore */ ruta)) as { casos: Array<{ clave: string }> };
    expect(mod.casos.map((c) => c.clave).sort()).toEqual([...nuevas].sort());
  });

  it("C22 · la baja de la empresa borra sus sesiones", async () => {
    await sembrarBeto(m);
    const s1 = await entrar(m.h, "ana@example.com", "secreta123", UA1);
    await entrar(m.h, "ana@example.com", "secreta123", UA2);
    await entrar(m.h, "beto@example.com", "secreta456");
    const carla = await registrarCarla(m);
    const antesCarla = await m.store.collection<any>("sesiones").get(sidDe(carla.token));
    expect(antesCarla).toBeTruthy();
    expect((await registros(m)).filter((r) => r.oid === m.ana.orgId)).toHaveLength(3);
    const res = await llamar(m.h, "DELETE", "org", { cookie: s1.cookie, body: { confirmacion: "Estudio Prueba" } });
    expect(res.status).toBe(200);
    expect((await registros(m)).filter((r) => r.oid === m.ana.orgId)).toHaveLength(0);
    expect(await m.store.collection<any>("sesiones").get(sidDe(carla.token))).toEqual(antesCarla);
    expect((await me(m.h, carla)).status).toBe(200);
  });
});
