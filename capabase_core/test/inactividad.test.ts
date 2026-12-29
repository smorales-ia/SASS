/**
 * RF-52 · cierre de sesión por inactividad en el núcleo (C1 a C9 y C19). Reloj simulado, sin red. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import type { Pack } from "../src/types";

const T = new Date("2026-12-01T12:00:00.000Z").getTime();
const MIN = 60_000;
const DIA = 86_400_000;
const INACTIVA = { error: "Tu sesión se cerró por inactividad.", code: "sesion_inactiva" };
const TERMINO = { error: "Tu sesión terminó. Vuelve a entrar." };

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Demo", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

const COOKIE = sessionCookieName(pack.id);
type Metodo = "GET" | "POST" | "PATCH";

/** Empresa nueva con su admin; se parte sin sesiones para que cada caso cuente las suyas. Se arma a la hora T */
async function armar() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "inactividad-"));
  const store = new MemoryStore();
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s", demo: false });
  await app.whenReady();
  const h = createHandlers(app);

  const llamar = (metodo: Metodo, ruta: string, cookie?: string, body?: unknown) =>
    h[metodo](
      new Request(`http://localhost/api/${ruta}`, {
        method: metodo,
        headers: { ...(cookie ? { cookie } : {}), ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      }),
      { params: Promise.resolve({ path: ruta.split("/") }) },
    );

  const reg = await llamar("POST", "auth/register", undefined, {
    orgName: "Empresa Prueba",
    name: "Admin Prueba",
    email: "admin@prueba.test",
    password: "secreta123",
    aceptaTerminos: true,
  });
  expect(reg.status).toBe(201);
  const sesiones = () => store.collection<any>("sesiones");
  for (const s of await sesiones().find()) await sesiones().remove(s.id);
  const admin = (await store.collection<any>("users").find()).find((u) => u.email === "admin@prueba.test");

  async function entrar(email = "admin@prueba.test") {
    const res = await llamar("POST", "auth/login", undefined, { email, password: "secreta123", aceptaTerminos: true });
    expect(res.status).toBe(200);
    const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0];
    expect(cookie.startsWith(`${COOKIE}=`)).toBe(true);
    const token = decodeURIComponent(cookie.slice(COOKIE.length + 1));
    const sid = JSON.parse(Buffer.from(token.split(".")[0], "base64url").toString("utf8")).sid as string;
    return { cookie, sid };
  }

  const me = (e: { cookie: string }) => llamar("GET", "auth/me", e.cookie);
  const plazoGuardado = async (e: { cookie: string }) => (await (await llamar("GET", "settings", e.cookie)).json()).settings.inactividadMinutos;
  const cambios = async (e: { cookie: string }) =>
    ((await (await llamar("GET", "audit", e.cookie)).json()).items as Array<{ action: string; detail?: string }>).filter((x) => x.action === "ajustes cambiados");

  /** Deja el plazo de la empresa en `minutos` y devuelve el mundo sin sesiones */
  async function conPlazo(minutos: number) {
    const a = await entrar();
    const res = await llamar("PATCH", "settings", a.cookie, { inactividadMinutos: minutos });
    expect(res.status).toBe(200);
    for (const s of await sesiones().find()) await sesiones().remove(s.id);
  }

  async function sinClave() {
    await store.collection<any>("orgs").update(admin.orgId, (o) => void delete o.settings.inactividadMinutos);
  }

  async function sembrarEditor() {
    await store.collection<any>("users").insert({
      id: "usr_editor_prueba",
      orgId: admin.orgId,
      email: "editor@prueba.test",
      name: "Editor Prueba",
      role: "editor",
      passwordHash: await hashPassword("secreta123"),
      createdAt: new Date().toISOString(),
    });
  }

  return { store, llamar, entrar, me, plazoGuardado, cambios, conPlazo, sinClave, sembrarEditor, sesiones };
}

async function esInactiva(res: Response) {
  expect(res.status).toBe(401);
  expect(await res.json()).toEqual(INACTIVA);
}

async function esTerminada(res: Response) {
  expect(res.status).toBe(401);
  expect(await res.json()).toEqual(TERMINO);
}

describe("RF-52 · cierre por inactividad", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(T);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("C1 · ocho horas por omisión", async () => {
    const m = await armar();
    const a = await m.entrar();
    const res = await m.llamar("GET", "settings", a.cookie);
    expect(res.status).toBe(200);
    expect((await res.json()).settings.inactividadMinutos).toBe(480);
  });

  it("C2 · el admin elige el plazo", async () => {
    const m = await armar();
    const a = await m.entrar();
    for (const [i, v] of [30, 60, 0].entries()) {
      const res = await m.llamar("PATCH", "settings", a.cookie, { inactividadMinutos: v });
      expect(res.status).toBe(200);
      expect((await res.json()).settings.inactividadMinutos).toBe(v);
      expect(await m.plazoGuardado(a)).toBe(v);
      expect(await m.cambios(a)).toHaveLength(i + 1);
    }
    const detalles = (await m.cambios(a)).map((e) => e.detail ?? "");
    expect(detalles.some((d) => d.includes("cierre por inactividad: 480 → 30")), detalles.join(" | ")).toBe(true);
  });

  it("C3 · plazo no válido", async () => {
    const m = await armar();
    const a = await m.entrar();
    for (const v of [45, "30", -1]) {
      const res = await m.llamar("PATCH", "settings", a.cookie, { inactividadMinutos: v });
      expect(res.status, JSON.stringify(v)).toBe(400);
      expect((await res.json()).error).toBe("Plazo de inactividad no válido");
      expect(await m.plazoGuardado(a)).toBe(480);
      expect(await m.cambios(a)).toHaveLength(0);
    }
    expect((await m.llamar("PATCH", "settings", a.cookie, { inactividadMinutos: 30 })).status).toBe(200);
    expect(await m.cambios(a)).toHaveLength(1);
  });

  it("C4 · solo el admin cambia el plazo", async () => {
    const m = await armar();
    await m.sembrarEditor();
    const editor = await m.entrar("editor@prueba.test");
    const res = await m.llamar("PATCH", "settings", editor.cookie, { inactividadMinutos: 30 });
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe("Tu rol no permite esta acción");
    expect(await m.plazoGuardado(editor)).toBe(480);
  });

  it("C5 · cierre según el plazo de la empresa", async () => {
    const casos: Array<{ nombre: string; plazo: number; preparar: (m: Awaited<ReturnType<typeof armar>>) => Promise<void> }> = [
      { nombre: "30", plazo: 30, preparar: (m) => m.conPlazo(30) },
      { nombre: "60", plazo: 60, preparar: (m) => m.conPlazo(60) },
      { nombre: "480", plazo: 480, preparar: (m) => m.conPlazo(480) },
      { nombre: "sin la clave", plazo: 480, preparar: (m) => m.sinClave() },
    ];
    for (const c of casos) {
      vi.setSystemTime(T);
      const m = await armar();
      await c.preparar(m);
      const antes = await m.entrar();
      const despues = await m.entrar();
      vi.setSystemTime(T + (c.plazo + 4) * MIN);
      expect((await m.me(antes)).status, `${c.nombre} · antes del plazo`).toBe(200);
      vi.setSystemTime(T + (c.plazo + 6) * MIN);
      const res = await m.me(despues);
      expect(res.status, `${c.nombre} · pasado el plazo`).toBe(401);
      expect(await res.json()).toEqual(INACTIVA);
    }
  });

  it("C6 · nunca", async () => {
    const m = await armar();
    await m.conPlazo(0);
    const a = await m.entrar();
    vi.setSystemTime(T + 13 * DIA);
    expect((await m.me(a)).status).toBe(200);
    vi.setSystemTime(T + 15 * DIA);
    await esTerminada(await m.me(a));

    // gemelo: con un plazo, la misma espera sí cierra por inactividad
    vi.setSystemTime(T);
    const n = await armar();
    await n.conPlazo(30);
    const b = await n.entrar();
    vi.setSystemTime(T + 13 * DIA);
    await esInactiva(await n.me(b));
  });

  it("C7 · el plazo se cuenta desde el último uso", async () => {
    const m = await armar();
    await m.conPlazo(30);
    const a = await m.entrar();
    vi.setSystemTime(T + 20 * MIN);
    expect((await m.me(a)).status).toBe(200);
    vi.setSystemTime(T + 50 * MIN);
    expect((await m.me(a)).status).toBe(200);
    vi.setSystemTime(T + 86 * MIN);
    await esInactiva(await m.me(a));
  });

  it("C8 · un cierre por inactividad no se revierte", async () => {
    const m = await armar();
    await m.conPlazo(30);
    const a = await m.entrar();
    vi.setSystemTime(T + 36 * MIN);
    await esInactiva(await m.me(a));
    const b = await m.entrar();
    expect((await m.llamar("PATCH", "settings", b.cookie, { inactividadMinutos: 0 })).status).toBe(200);
    await esInactiva(await m.me(a));
    const registro = await m.sesiones().get(a.sid);
    expect(registro).toBeTruthy();
    expect(registro!.revocada).toBeTruthy();
    const lista = (await (await m.llamar("GET", "auth/sessions", b.cookie)).json()) as Array<{ id: string }>;
    expect(lista.map((s) => s.id)).toEqual([b.sid]);
  });

  it("C9 · la lista no muestra sesiones inactivas", async () => {
    const m = await armar();
    await m.conPlazo(30);
    const a = await m.entrar();
    await m.entrar();
    vi.setSystemTime(T + 20 * MIN);
    expect((await m.me(a)).status).toBe(200);
    vi.setSystemTime(T + 40 * MIN);
    const res = await m.llamar("GET", "auth/sessions", a.cookie);
    expect(res.status).toBe(200);
    const lista = (await res.json()) as Array<{ id: string; actual: boolean }>;
    expect(lista.map((s) => ({ id: s.id, actual: s.actual }))).toEqual([{ id: a.sid, actual: true }]);
  });

  it("C19 · otro cierre conserva el 401 genérico", async () => {
    const m = await armar();
    await m.conPlazo(30);
    const a = await m.entrar();
    const b = await m.entrar();
    vi.setSystemTime(T + 10 * MIN);
    expect((await m.llamar("POST", "auth/sessions/close-others", a.cookie)).status).toBe(200);
    vi.setSystemTime(T + 11 * MIN);
    await esTerminada(await m.me(b));
    const sinUso = await m.entrar();
    vi.setSystemTime(T + 12 * MIN);
    expect((await m.llamar("POST", "auth/logout", a.cookie)).status).toBe(200);
    vi.setSystemTime(T + 50 * MIN);
    await esTerminada(await m.me(b));
    await esTerminada(await m.me(a));
    // gemelo: la que solo estuvo sin uso sí se informa como cierre por inactividad
    await esInactiva(await m.me(sinUso));
  });
});
