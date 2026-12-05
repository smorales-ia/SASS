/**
 * RF-05 · límite de intentos compartido. El conteo de ingresos fallidos vive en la colección `intentos` del Store
 * (no en la memoria de un proceso). C10, C11 y C12 se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, PostgresStore, createHandlers, type Store } from "../src/server";
import type { Pack } from "../src/types";

const T0 = new Date("2026-12-01T12:00:00.000Z").getTime();
const MIN = 60_000;
const IP = "203.0.113.7";
const MENSAJE = "Demasiados intentos. Espera unos minutos y vuelve a intentar.";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Demo", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

async function nuevoApp(store: Store): Promise<Capabase> {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "intentos-"));
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s", demo: false });
  await app.whenReady();
  return app;
}

async function conAna(store: Store = new MemoryStore()): Promise<Capabase> {
  const app = await nuevoApp(store);
  await app.register({ orgName: "Estudio Prueba", name: "Ana", email: "ana@example.com", password: "secreta123" });
  return app;
}

async function fallar(app: Capabase, veces: number, email = "ana@example.com", ip = IP) {
  for (let i = 0; i < veces; i++) {
    await expect(app.login(email, "mala", ip)).rejects.toMatchObject({ status: 401 });
  }
}

const bloqueado = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ status: 429, message: MENSAJE });

describe("RF-05 · límite de intentos", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(T0);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("C1 · 8 fallos bloquean aun con la contraseña buena", async () => {
    const app = await conAna();
    await fallar(app, 8);
    await bloqueado(app.login("ana@example.com", "secreta123", IP));
  });

  it("C2 · el bloqueo dura 15 minutos desde el octavo fallo", async () => {
    const app = await conAna();
    await fallar(app, 1);
    vi.setSystemTime(T0 + 10 * MIN);
    await fallar(app, 7);
    vi.setSystemTime(T0 + 20 * MIN);
    await bloqueado(app.login("ana@example.com", "secreta123", IP));
    vi.setSystemTime(T0 + 25 * MIN + 1000);
    const r = await app.login("ana@example.com", "secreta123", IP);
    expect(r.token).toBeTruthy();
    expect(r.session.user.email).toBe("ana@example.com");
  });

  it("C3 · solo cuentan los fallos de los últimos 15 minutos", async () => {
    const app = await conAna();
    await fallar(app, 7);
    vi.setSystemTime(T0 + 15 * MIN + 1000);
    await fallar(app, 1);
    const r = await app.login("ana@example.com", "secreta123", IP);
    expect(r.session.user.email).toBe("ana@example.com");

    const app2 = await conAna();
    await fallar(app2, 7);
    vi.setSystemTime(T0 + 15 * MIN + 1000 + 14 * MIN);
    await fallar(app2, 1);
    await bloqueado(app2.login("ana@example.com", "secreta123", IP));
  });

  it("C4 · un ingreso exitoso reinicia el conteo", async () => {
    const app = await conAna();
    await fallar(app, 7);
    expect((await app.login("ana@example.com", "secreta123", IP)).token).toBeTruthy();
    await fallar(app, 7);
    expect((await app.login("ana@example.com", "secreta123", IP)).token).toBeTruthy();
  });

  it("C5 · la clave es correo normalizado más IP", async () => {
    const app = await conAna();
    await app.register({ orgName: "Otra Empresa", name: "Beto", email: "beto@example.com", password: "secreta123" });
    await fallar(app, 8);
    expect((await app.login("ana@example.com", "secreta123", "198.51.100.9")).token).toBeTruthy();
    expect((await app.login("beto@example.com", "secreta123", IP)).token).toBeTruthy();
    await bloqueado(app.login("  ANA@Example.com ", "secreta123", IP));
  });

  it("C6 · el registro guarda solo la huella de correo e IP", async () => {
    const store = new MemoryStore();
    const app = await conAna(store);
    await fallar(app, 3);
    const regs = await store.collection<any>("intentos").find();
    expect(regs).toHaveLength(1);
    expect(regs[0].id).toMatch(/^[0-9a-f]{64}$/);
    expect(regs[0].cuenta).toBe(3);
    const texto = JSON.stringify(regs[0]);
    expect(texto).not.toContain("ana@example.com");
    expect(texto).not.toContain(IP);
  });

  describe("con dos servidores sobre la misma base", () => {
    let db: PGlite;
    beforeEach(async () => {
      vi.useRealTimers();
      db = await PGlite.create();
    }, 60_000);
    afterEach(async () => {
      await db.close();
    });

    it("C7 · el conteo se comparte entre dos servidores", async () => {
      const A = await conAna(new PostgresStore(db));
      const B = await nuevoApp(new PostgresStore(db));
      for (let i = 0; i < 4; i++) {
        await fallar(A, 1);
        await fallar(B, 1);
      }
      await bloqueado(A.login("ana@example.com", "secreta123", IP));
      await bloqueado(B.login("ana@example.com", "secreta123", IP));
    }, 60_000);

    it("C8 · fallos simultáneos en dos servidores no se pierden", async () => {
      const A = await conAna(new PostgresStore(db));
      const B = await nuevoApp(new PostgresStore(db));
      const lote = [...Array(4)].flatMap(() => [A, B]).map((app) => app.login("ana@example.com", "mala", IP).then(() => "ok", (e) => e));
      const res = await Promise.all(lote);
      for (const e of res) {
        expect(e).toMatchObject({ status: 401 });
        expect(String((e as Error).message)).not.toContain("Duplicado");
      }
      await bloqueado(A.login("ana@example.com", "secreta123", IP));
    }, 60_000);
  });

  it("C9 · la API responde 429 con el mensaje actual", async () => {
    const app = await conAna();
    const h = createHandlers(app);
    const entrar = (password: string) =>
      h.POST(
        new Request("http://localhost/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-forwarded-for": IP },
          body: JSON.stringify({ email: "ana@example.com", password }),
        }),
        { params: Promise.resolve({ path: ["auth", "login"] }) },
      );
    for (let i = 0; i < 8; i++) expect((await entrar("mala")).status).toBe(401);
    const res = await entrar("secreta123");
    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe(MENSAJE);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  describe("la IP sale de x-real-ip o del último valor de x-forwarded-for", () => {
    const entrarCon = (h: ReturnType<typeof createHandlers>, password: string, cabeceras: Record<string, string>) =>
      h.POST(
        new Request("http://localhost/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...cabeceras },
          body: JSON.stringify({ email: "ana@example.com", password }),
        }),
        { params: Promise.resolve({ path: ["auth", "login"] }) },
      );

    it("cambiar x-forwarded-for en cada intento con la misma x-real-ip no salta el bloqueo", async () => {
      const app = await conAna();
      const h = createHandlers(app);
      for (let i = 0; i < 8; i++) {
        const res = await entrarCon(h, "mala", { "x-real-ip": IP, "x-forwarded-for": `198.51.100.${i + 1}` });
        expect(res.status).toBe(401);
      }
      const res = await entrarCon(h, "secreta123", { "x-real-ip": IP, "x-forwarded-for": "198.51.100.200" });
      expect(res.status).toBe(429);
      expect((await res.json()).error).toBe(MENSAJE);
    });

    it("sin x-real-ip, un valor inventado al principio de x-forwarded-for no cuenta", async () => {
      const app = await conAna();
      const h = createHandlers(app);
      for (let i = 0; i < 8; i++) {
        const res = await entrarCon(h, "mala", { "x-forwarded-for": `198.51.100.${i + 1}, ${IP}` });
        expect(res.status).toBe(401);
      }
      const res = await entrarCon(h, "secreta123", { "x-forwarded-for": `198.51.100.200, ${IP}` });
      expect(res.status).toBe(429);
      expect((await res.json()).error).toBe(MENSAJE);
      // y otra IP real (el último valor) sí entra
      expect((await entrarCon(h, "secreta123", { "x-forwarded-for": `${IP}, 198.51.100.9` })).status).toBe(200);
    });
  });
});
