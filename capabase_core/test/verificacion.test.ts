/**
 * RF-06 · verificación de correo. Datos inventados; el correo es un doble de `Correo.enviar`, nunca red.
 * C14 a C17 se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Store } from "../src/server";
import { RUTAS } from "../src/api/rutas";
import { exigirCorreoVerificado } from "../src/cuentas/verificacion";
import { HttpError } from "../src/util/misc";
import type { Pack } from "../src/types";
import { correoCon, correosCon } from "./ayudantes/correos";

const T = Date.parse("2026-12-01T12:00:00.000Z");
const MIN = 60_000;
const HORA = 3_600_000;
const SEG = 1000;
const M1 = "Este enlace venció o ya se usó. Pide un enlace nuevo.";
const LIMITE = "Demasiados intentos. Espera unos minutos y vuelve a intentar.";
const CONFIRMA = "Confirma tu correo para continuar";
const BASE = "https://app.prueba.test/acceso/verificar?t=";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

interface Mensaje {
  para: string;
  asunto: string;
  texto: string;
  html: string;
}

function crearDoble(falla = false) {
  const estado = { llamadas: [] as Mensaje[], intentos: 0, asuntos: [] as string[] };
  const correo = {
    proveedor: "consola" as const,
    enviar: async (m: Mensaje) => {
      estado.intentos++;
      estado.asuntos.push(m.asunto);
      if (falla) throw new Error("falla de prueba");
      estado.llamadas.push(m);
    },
  };
  return { correo, estado };
}

type Handlers = ReturnType<typeof createHandlers>;
async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const tokenDe = (texto: string, base = BASE) => {
  const i = texto.indexOf(base);
  expect(i, `el texto no trae ${base}`).toBeGreaterThanOrEqual(0);
  return texto.slice(i + base.length).match(/^[A-Za-z0-9_-]+/)![0];
};
const enT = (ms: number) => vi.setSystemTime(ms);

async function armar(opts: { store?: Store; falla?: boolean } = {}) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "verif-"));
  const { correo, estado } = crearDoble(opts.falla);
  const app = new Capabase({
    pack,
    dataDir: tmp,
    store: opts.store ?? new MemoryStore(),
    storage: new LocalStorage(path.join(tmp, "f")),
    gateway: new LocalGateway(),
    secret: "s",
    correo,
  });
  await app.whenReady();
  return { app, h: createHandlers(app), estado };
}

/** Espera (hasta 1 s) a que el doble tenga al menos `n` mensajes */
async function esperarMensajes(estado: { llamadas: Mensaje[] }, n: number) {
  const real = performance.now();
  while (estado.llamadas.length < n && performance.now() - real < 1000) await new Promise((r) => setTimeout(r, 10));
  expect(estado.llamadas.length).toBeGreaterThanOrEqual(n);
}

/** El correo «Confirma tu correo» de una persona (Carla por omisión): por asunto y destinatario, no por posición (RO-99) */
const confirmacionDe = (estado: { llamadas: Mensaje[] }, para = "carla@example.com") => correoCon(estado.llamadas, { asunto: "Confirma tu correo", para });

async function registrar(h: Handlers, nombre = "Carla", email = "carla@example.com", orgName = "Empresa Prueba", password = "secreta789") {
  const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: nombre, email, password } });
  return { res, cookie: cookieDe(res) };
}
const me = async (h: Handlers, cookie: string) => {
  const res = await llamar(h, "GET", "auth/me", { cookie });
  return { status: res.status, json: await res.json() };
};
const invitar = (h: Handlers, cookie: string, email: string, role = "editor") => llamar(h, "POST", "team", { cookie, body: { email, role } });

beforeEach(() => {
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("RF-06 · verificación de correo", () => {
  it("C1 · crear cuenta envía el enlace y deja entrar sin verificar", async () => {
    const { h, estado } = await armar();
    const { res, cookie } = await registrar(h);
    expect(res.status).toBe(201);
    expect(res.headers.get("set-cookie")).toBeTruthy();
    await esperarMensajes(estado, 2);
    await new Promise((r) => setTimeout(r, 50));
    expect(estado.llamadas).toHaveLength(2);
    const m = confirmacionDe(estado);
    expect(m.para).toBe("carla@example.com");
    expect(m.asunto).toBe("Confirma tu correo");
    const bienvenida = correoCon(estado.llamadas, { asunto: "Tu cuenta en Producto Prueba está lista", para: "carla@example.com" });
    expect(bienvenida.para).toBe("carla@example.com");
    expect(bienvenida.asunto).toBe("Tu cuenta en Producto Prueba está lista");
    expect(m.texto).toContain(`Hola Carla. Para confirmar tu correo en Producto Prueba, usa este enlace: ${BASE}`);
    expect(m.texto).toContain("Vence en 24 horas.");
    const info = await me(h, cookie);
    expect(info.status).toBe(200);
    expect(info.json.user.correoVerificado).toBe(false);
  });

  it("C2 · sin verificar se usa la prueba", async () => {
    const { h } = await armar();
    const { cookie } = await registrar(h);
    const res = await llamar(h, "POST", "jobs", { cookie, body: { templateId: "t", name: "Trabajo Prueba" } });
    expect(res.status).toBe(201);
  });

  it("C3 · sin verificar no se puede invitar", async () => {
    const { app, h, estado } = await armar();
    const { cookie } = await registrar(h);
    await esperarMensajes(estado, 1);
    const antes = estado.llamadas.length;
    const res = await invitar(h, cookie, "dario@example.com");
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe(CONFIRMA);
    expect((await app.store.collection<any>("users").find()).map((u) => u.email)).not.toContain("dario@example.com");
    expect((await app.store.collection<any>("tokens").find()).filter((t) => t.email === "dario@example.com")).toEqual([]);
    await new Promise((r) => setTimeout(r, 50));
    expect(estado.llamadas.slice(antes).filter((m) => m.para === "dario@example.com")).toEqual([]);
    expect(estado.llamadas.filter((m) => m.para === "dario@example.com")).toEqual([]);
  });

  it("C4 · una sola regla para lo que exige correo verificado", async () => {
    const org = { id: "org_x", name: "Empresa Prueba" };
    const base = { id: "usr_x", orgId: "org_x", email: "x@example.com", name: "X", role: "admin", createdAt: "2026-12-01T00:00:00.000Z" };
    const con = (extra: Record<string, unknown>) => ({ user: { ...base, ...extra }, org }) as never;
    const correr = async (s: never) => {
      await exigirCorreoVerificado(s);
    };
    await expect(correr(con({ correoVerificado: false }))).rejects.toBeInstanceOf(HttpError);
    await expect(correr(con({ correoVerificado: false }))).rejects.toMatchObject({ status: 403, message: CONFIRMA });
    await expect(correr(con({ correoVerificado: true }))).resolves.toBeUndefined();
    await expect(correr(con({}))).resolves.toBeUndefined();
  });

  it("C5 · el enlace confirma el correo y habilita invitar", async () => {
    const { h, estado } = await armar();
    const { cookie } = await registrar(h);
    await esperarMensajes(estado, 1);
    const token = tokenDe(confirmacionDe(estado).texto);
    enT(T + HORA);
    const res = await llamar(h, "POST", "auth/verify", { body: { token } });
    expect(res.status).toBe(200);
    expect((await me(h, cookie)).json.user.correoVerificado).toBe(true);
    const inv = await invitar(h, cookie, "dario@example.com");
    expect(inv.status).toBe(201);
  });

  it("C6 · el enlace vence a las 24 horas", async () => {
    const { app, h, estado } = await armar();
    const carla = await registrar(h);
    const beto = await registrar(h, "Beto", "beto@example.com", "Empresa Prueba B", "secreta456");
    await esperarMensajes(estado, 2);
    // sin cierre por inactividad (RF-52): las cookies del registro se usan 24 horas después
    const orgs = app.store.collection<any>("orgs");
    for (const o of await orgs.find()) await orgs.update(o.id, (x) => void (x.settings = { ...x.settings, inactividadMinutos: 0 }));
    const tokenDeQuien = (email: string) => tokenDe(estado.llamadas.find((m) => m.para === email)!.texto);
    const tc = tokenDeQuien("carla@example.com");
    const tb = tokenDeQuien("beto@example.com");
    enT(T + 24 * HORA - MIN);
    expect((await llamar(h, "POST", "auth/verify", { body: { token: tc } })).status).toBe(200);
    enT(T + 24 * HORA + MIN);
    const venc = await llamar(h, "POST", "auth/verify", { body: { token: tb } });
    expect(venc.status).toBe(410);
    expect((await venc.json()).error).toBe(M1);
    expect((await me(h, beto.cookie)).json.user.correoVerificado).toBe(false);
    expect((await me(h, carla.cookie)).json.user.correoVerificado).toBe(true);
  });

  it("C7 · token usado, inexistente o ausente no verifica", async () => {
    const { app, h, estado } = await armar();
    await registrar(h);
    await esperarMensajes(estado, 1);
    const token = tokenDe(confirmacionDe(estado).texto);
    enT(T + HORA);
    expect((await llamar(h, "POST", "auth/verify", { body: { token } })).status).toBe(200);
    const antes = await app.store.collection<any>("users").find();
    const usado = await llamar(h, "POST", "auth/verify", { body: { token } });
    expect(usado.status).toBe(410);
    expect((await usado.json()).error).toBe(M1);
    const inexistente = await llamar(h, "POST", "auth/verify", { body: { token: "no-existe" } });
    expect(inexistente.status).toBeGreaterThanOrEqual(400);
    expect(inexistente.status).toBeLessThan(500);
    const ausente = await llamar(h, "POST", "auth/verify", { body: {} });
    expect(ausente.status).toBeGreaterThanOrEqual(400);
    expect(ausente.status).toBeLessThan(500);
    expect(await app.store.collection<any>("users").find()).toEqual(antes);
  });

  it("C8 · reenviar manda un enlace nuevo que sirve", async () => {
    const { h, estado } = await armar();
    const { cookie } = await registrar(h);
    await esperarMensajes(estado, 2); // el enlace de confirmación y la bienvenida
    const primero = tokenDe(confirmacionDe(estado).texto);
    enT(T + 61 * SEG);
    const res = await llamar(h, "POST", "auth/verify/resend", { cookie });
    expect(res.status).toBe(200);
    await esperarMensajes(estado, 3);
    expect(estado.llamadas).toHaveLength(3);
    // el primer enlace y el reenviado: mismo asunto y destinatario, el segundo es el nuevo
    const reenviado = correosCon(estado.llamadas, { asunto: "Confirma tu correo", para: "carla@example.com" })[1]!;
    expect(reenviado.para).toBe("carla@example.com");
    expect(reenviado.asunto).toBe("Confirma tu correo");
    const nuevo = tokenDe(reenviado.texto);
    expect(nuevo).not.toBe(primero);
    expect((await llamar(h, "POST", "auth/verify", { body: { token: nuevo } })).status).toBe(200);
    expect((await me(h, cookie)).json.user.correoVerificado).toBe(true);
  });

  it("C9 · reenviar como mucho una vez cada 60 segundos", async () => {
    const { h, estado } = await armar();
    const { cookie } = await registrar(h);
    await esperarMensajes(estado, 2);
    const estados: number[] = [];
    let limite: any;
    for (const seg of [61, 91, 122]) {
      enT(T + seg * SEG);
      const res = await llamar(h, "POST", "auth/verify/resend", { cookie });
      estados.push(res.status);
      if (res.status === 429) limite = await res.json();
      await new Promise((r) => setTimeout(r, 30));
    }
    expect(estados).toEqual([200, 429, 200]);
    expect(limite.error).toBe(LIMITE);
    await esperarMensajes(estado, 4);
    await new Promise((r) => setTimeout(r, 50));
    expect(estado.llamadas.filter((m) => m.para === "carla@example.com")).toHaveLength(4);
    expect(estado.llamadas.filter((m) => m.asunto === "Confirma tu correo")).toHaveLength(3);
  });

  it("C10 · reenviar exige sesión", async () => {
    const { h, estado } = await armar();
    const res = await llamar(h, "POST", "auth/verify/resend");
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe("Tu sesión terminó. Vuelve a entrar.");
    await new Promise((r) => setTimeout(r, 50));
    expect(estado.llamadas).toEqual([]);
  });

  it("C11 · un correo que falla no frena el registro ni se reintenta", async () => {
    const { app, h, estado } = await armar({ falla: true });
    const { res, cookie } = await registrar(h);
    expect(res.status).toBe(201);
    expect(res.headers.get("set-cookie")).toBeTruthy();
    const info = await me(h, cookie);
    expect(info.status).toBe(200);
    expect(info.json.user.correoVerificado).toBe(false);
    const t0 = performance.now();
    while (estado.intentos < 1 && performance.now() - t0 < 1000) await new Promise((r) => setTimeout(r, 10));
    await new Promise((r) => setTimeout(r, 50));
    const regs = (await app.store.collection<any>("avisos").find()).filter((a) => a.evento === "verificar_correo");
    expect(regs).toHaveLength(1);
    expect(regs[0].canal).toBe("correo");
    expect(regs[0].estado).toBe("fallido");
    await app.avisos.reintentar(new Date(T + 2 * HORA));
    expect(estado.asuntos.filter((a) => a === "Confirma tu correo")).toEqual(["Confirma tu correo"]);
  });

  it("C12 · quien acepta una invitación queda verificado", async () => {
    const { h, estado } = await armar();
    const { cookie } = await registrar(h);
    await esperarMensajes(estado, 1);
    enT(T + MIN);
    await llamar(h, "POST", "auth/verify", { body: { token: tokenDe(confirmacionDe(estado).texto) } });
    const inv = await llamar(h, "POST", "team", { cookie, body: { email: "dario@example.com", role: "admin" } });
    expect(inv.status).toBe(201);
    await esperarMensajes(estado, 2);
    const msg = estado.llamadas.find((m) => m.para === "dario@example.com")!;
    expect(msg).toBeDefined();
    const t = tokenDe(msg.texto, "/acceso/invitacion?t=");
    const acepta = await llamar(h, "POST", `auth/invitation/${t}/accept`, { body: { name: "Dario", password: "secreta456" } });
    expect(acepta.status).toBe(201);
    const cDario = cookieDe(acepta);
    expect((await me(h, cDario)).json.user.correoVerificado).toBe(true);
    const otra = await invitar(h, cDario, "elena@example.com", "lector");
    expect(otra.status).toBe(201);
  });

  it("C13 · las rutas de verificación están en la tabla", () => {
    const verify = RUTAS.find((r) => r.metodo === "POST" && r.patron === "auth/verify");
    const resend = RUTAS.find((r) => r.metodo === "POST" && r.patron === "auth/verify/resend");
    expect(verify).toMatchObject({ metodo: "POST", patron: "auth/verify", sesion: false });
    expect(resend).toMatchObject({ metodo: "POST", patron: "auth/verify/resend", sesion: true });
    expect(verify?.operador).not.toBe(true);
    expect(resend?.operador).not.toBe(true);
  });

  it("C18 · quien ya existía al desplegar queda verificado", async () => {
    const store = new MemoryStore();
    const uno = await armar({ store });
    const { cookie } = await registrar(uno.h);
    const id = (await me(uno.h, cookie)).json.user.id as string;
    await store.collection<any>("users").update(id, (u) => {
      delete u.correoVerificado;
    });
    expect((await store.collection<any>("users").get(id))!.correoVerificado).toBeUndefined();
    const dos = await armar({ store });
    const login = await llamar(dos.h, "POST", "auth/login", { body: { email: "carla@example.com", password: "secreta789" } });
    expect(login.status).toBe(200);
    const c2 = cookieDe(login);
    expect((await me(dos.h, c2)).json.user.correoVerificado).toBe(true);
    const inv = await invitar(dos.h, c2, "dario@example.com");
    expect(inv.status).toBe(201);
  });

  it("C19 · reenviar anula el enlace anterior", async () => {
    const { h, estado } = await armar();
    const { cookie } = await registrar(h);
    await esperarMensajes(estado, 2); // el enlace de confirmación y la bienvenida
    const confirma = () => estado.llamadas.filter((m) => m.asunto === "Confirma tu correo");
    const primero = tokenDe(confirma()[0].texto);
    enT(T + 61 * SEG);
    expect((await llamar(h, "POST", "auth/verify/resend", { cookie })).status).toBe(200);
    await esperarMensajes(estado, 3);
    const nuevo = tokenDe(confirma()[1].texto);
    const viejo = await llamar(h, "POST", "auth/verify", { body: { token: primero } });
    expect(viejo.status).toBeGreaterThanOrEqual(400);
    expect(viejo.status).toBeLessThan(500);
    expect((await me(h, cookie)).json.user.correoVerificado).toBe(false);
    expect((await llamar(h, "POST", "auth/verify", { body: { token: nuevo } })).status).toBe(200);
  });

  it("C20 · el enlace con token no queda en avisos", async () => {
    const { app, h, estado } = await armar();
    await registrar(h);
    await esperarMensajes(estado, 1);
    const token = tokenDe(confirmacionDe(estado).texto);
    await new Promise((r) => setTimeout(r, 50));
    const avisos = await app.store.collection<any>("avisos").find();
    // gemelo de presencia: el aviso existe
    expect(avisos.some((a) => a.evento === "verificar_correo")).toBe(true);
    const crudo = JSON.stringify(avisos);
    expect(crudo).not.toContain(token);
    expect(crudo).not.toContain("/acceso/verificar?t=");
  });

  it("C21 · el correo trae el botón Confirmar mi correo", async () => {
    const { h, estado } = await armar();
    await registrar(h);
    await esperarMensajes(estado, 1);
    const m = confirmacionDe(estado);
    const token = tokenDe(m.texto);
    expect(m.html).toContain("Confirmar mi correo");
    expect(m.html).toContain("Producto Prueba");
    expect(m.html.split("<a ").length - 1).toBe(1);
    const href = m.html.match(/<a [^>]*href="([^"]+)"/)?.[1];
    expect(href).toBe(`${BASE}${token}`);
  });
});
