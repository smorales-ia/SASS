/**
 * RF-47 · límite por dirección IP: ingresos fallidos, cuentas nuevas y pedidos de enlace de recuperación (C1 a C13 y
 * C16). C14 y C15 se miden con comandos (ver 02-pruebas.md). Sin red. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, PostgresStore, createHandlers, type Store } from "../src/server";
import { Intentos } from "../src/auth/intentos";
import type { Pack } from "../src/types";

const T0 = new Date("2026-12-01T12:00:00.000Z").getTime();
const MIN = 60_000;
const IP = "203.0.113.7";
const OTRA_IP = "198.51.100.9";
const M = "Demasiados intentos. Espera unos minutos y vuelve a intentar.";
const ENLACE = "Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva.";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Demo", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

async function nuevoApp(store: Store): Promise<Capabase> {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "intentos-ip-"));
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s", demo: false });
  await app.whenReady();
  return app;
}

/** La cuenta de Ana se crea con `app.register` directo: no pasa por la API y no cuenta para el límite */
async function conAna(store: Store = new MemoryStore()): Promise<Capabase> {
  const app = await nuevoApp(store);
  await app.register({ orgName: "Empresa Prueba", name: "Ana", email: "ana@example.com", password: "secreta123" });
  return app;
}

async function mundo() {
  const store = new MemoryStore();
  const app = await conAna(store);
  return { store, app, ...acciones(app) };
}

function acciones(app: Capabase) {
  const h = createHandlers(app);
  const enviar = (ruta: string, body: unknown, ip: string) =>
    h.POST(
      new Request(`http://localhost/api/${ruta}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-real-ip": ip },
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({ path: ruta.split("/") }) },
    );
  return {
    entrar: (email: string, password: string, ip: string) => enviar("auth/login", { email, password, aceptaTerminos: true }, ip),
    alta: (email: string, ip: string) =>
      enviar("auth/register", { orgName: "Empresa Prueba", name: "Persona Prueba", email, password: "secreta123", aceptaTerminos: true }, ip),
    pedir: (email: string, ip: string) => enviar("auth/forgot", { email }, ip),
  };
}

type Mundo = Awaited<ReturnType<typeof mundo>>;

/** Fallos de ingreso desde una IP, cada uno con un correo distinto y sin cuenta: todos 401 */
async function fallar(m: Pick<Mundo, "entrar">, veces: number, prefijo = "nadie", ip = IP) {
  for (let i = 0; i < veces; i++) expect((await m.entrar(`${prefijo}${i}@example.com`, "mala", ip)).status, `fallo ${i + 1}`).toBe(401);
}

async function esBloqueo(res: Response) {
  expect(res.status).toBe(429);
  expect((await res.json()).error).toBe(M);
  expect(res.headers.get("set-cookie")).toBeNull();
}

const usuarios = async (store: MemoryStore) => (await store.collection<any>("users").find()).map((u) => u.email as string);

const enlacesDe = async (store: MemoryStore, email: string) =>
  (await store.collection<any>("tokens").find()).filter((t) => t.tipo === "recuperacion" && t.email === email);

describe("RF-47 · límite por dirección IP", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(T0);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("C1 · 30 fallos con correos distintos bloquean la IP", async () => {
    const m = await mundo();
    await fallar(m, 15);
    vi.setSystemTime(T0 + 10 * MIN);
    await fallar(m, 15, "otro");
    await esBloqueo(await m.entrar("ana@example.com", "secreta123", IP));
  });

  it("C2 · otra IP sigue entrando", async () => {
    const m = await mundo();
    await fallar(m, 30);
    await esBloqueo(await m.entrar("ana@example.com", "secreta123", IP));
    const res = await m.entrar("ana@example.com", "secreta123", OTRA_IP);
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toBeTruthy();
    expect((await res.json()).user.email).toBe("ana@example.com");
  });

  it("C3 · 29 fallos no bloquean", async () => {
    const m = await mundo();
    await fallar(m, 29);
    vi.setSystemTime(T0 + 10 * MIN);
    expect((await m.entrar("ana@example.com", "secreta123", IP)).status).toBe(200);
    // el fallo 30 sí bloquea (el ingreso exitoso no reinició el conteo)
    await fallar(m, 1, "treinta");
    await esBloqueo(await m.entrar("ana@example.com", "secreta123", IP));
  });

  it("C4 · el bloqueo por IP dura 15 minutos", async () => {
    const m = await mundo();
    await fallar(m, 29);
    vi.setSystemTime(T0 + 10 * MIN);
    await fallar(m, 1, "treinta");
    vi.setSystemTime(T0 + 24 * MIN);
    await esBloqueo(await m.entrar("ana@example.com", "secreta123", IP));
    vi.setSystemTime(T0 + 25 * MIN + 1000);
    expect((await m.entrar("ana@example.com", "secreta123", IP)).status).toBe(200);
  });

  it("C5 · solo cuentan los fallos de la ventana", async () => {
    const m = await mundo();
    await fallar(m, 29);
    vi.setSystemTime(T0 + 15 * MIN + 1000);
    await fallar(m, 1, "nueva");
    expect((await m.entrar("ana@example.com", "secreta123", IP)).status).toBe(200);
    // en la ventana nueva el límite sigue valiendo: con 29 fallos más son 30
    await fallar(m, 29, "mas");
    await esBloqueo(await m.entrar("ana@example.com", "secreta123", IP));
  });

  it("C6 · entrar bien no borra el conteo por IP", async () => {
    const m = await mundo();
    await fallar(m, 20);
    expect((await m.entrar("ana@example.com", "secreta123", IP)).status).toBe(200);
    await fallar(m, 10, "otro");
    await esBloqueo(await m.entrar("ana@example.com", "secreta123", IP));
  });

  it("C7 · crear cuenta admite 5 por hora por IP", async () => {
    const m = await mundo();
    for (let i = 1; i <= 3; i++) expect((await m.alta(`nuevo${i}@example.com`, IP)).status).toBe(201);
    vi.setSystemTime(T0 + 5 * MIN);
    for (let i = 0; i < 2; i++) expect((await m.alta("ana@example.com", IP)).status).toBe(409);
    vi.setSystemTime(T0 + 30 * MIN);
    await esBloqueo(await m.alta("nuevo6@example.com", IP));
    expect(await usuarios(m.store)).not.toContain("nuevo6@example.com");
    expect((await m.alta("nuevo6@example.com", OTRA_IP)).status).toBe(201);
    expect(await usuarios(m.store)).toContain("nuevo6@example.com");
  });

  it("C8 · la hora de crear cuenta se renueva", async () => {
    const m = await mundo();
    for (let i = 1; i <= 5; i++) expect((await m.alta(`nuevo${i}@example.com`, IP)).status).toBe(201);
    vi.setSystemTime(T0 + 30 * MIN);
    await esBloqueo(await m.alta("antes@example.com", IP));
    vi.setSystemTime(T0 + 60 * MIN + 1000);
    expect((await m.alta("despues@example.com", IP)).status).toBe(201);
  });

  it("C9 · recuperar admite 10 por hora por IP", async () => {
    const m = await mundo();
    for (let i = 0; i < 10; i++) {
      vi.setSystemTime(T0 + i * MIN);
      const res = await m.pedir("nadie@example.com", IP);
      expect(res.status).toBe(200);
      expect((await res.json()).mensaje).toBe(ENLACE);
    }
    await esBloqueo(await m.pedir("ana@example.com", IP));
    expect(await enlacesDe(m.store, "ana@example.com")).toHaveLength(0);
    expect((await m.pedir("ana@example.com", OTRA_IP)).status).toBe(200);
    expect(await enlacesDe(m.store, "ana@example.com")).toHaveLength(1);
  });

  it("C10 · la hora de recuperar se renueva", async () => {
    const m = await mundo();
    for (let i = 0; i < 10; i++) expect((await m.pedir("nadie@example.com", IP)).status).toBe(200);
    vi.setSystemTime(T0 + 30 * MIN);
    await esBloqueo(await m.pedir("nadie@example.com", IP));
    vi.setSystemTime(T0 + 60 * MIN + 1000);
    const res = await m.pedir("nadie@example.com", IP);
    expect(res.status).toBe(200);
    expect((await res.json()).mensaje).toBe(ENLACE);
  });

  it("C11 · intentos guarda la IP solo como huella", async () => {
    const m = await mundo();
    expect((await m.entrar("ana@example.com", "mala", IP)).status).toBe(401);
    expect((await m.entrar("beto@example.com", "mala", IP)).status).toBe(401);
    expect((await m.entrar("ana@example.com", "mala", IP)).status).toBe(401);
    expect((await m.alta("ana@example.com", IP)).status).toBe(409);
    expect((await m.alta("beto@example.com", IP)).status).toBe(201);
    await m.pedir("ana@example.com", IP);
    await m.pedir("beto@example.com", IP);
    const regs = await m.store.collection<any>("intentos").find();
    // además de los dos registros de RF-05 (correo + IP) están los conteos por IP sola
    expect(regs.length).toBeGreaterThan(2);
    for (const r of regs) expect(r.id).toMatch(/^[0-9a-f]{64}$/);
    const texto = JSON.stringify(regs);
    expect(texto).not.toContain(IP);
    expect(texto).not.toContain("ana@example.com");
    expect(texto).not.toContain("beto@example.com");
  });

  it("C12 · la limpieza respeta la hora de crear cuenta", async () => {
    const m = await mundo();
    for (let i = 1; i <= 4; i++) expect((await m.alta(`nuevo${i}@example.com`, IP)).status).toBe(201);
    await new Intentos(m.store).borrarViejos(new Date(T0 + 20 * MIN));
    vi.setSystemTime(T0 + 21 * MIN);
    expect((await m.alta("nuevo5@example.com", IP)).status).toBe(201);
    await esBloqueo(await m.alta("nuevo6@example.com", IP));
  });

  it("C16 · crear cuenta comparte un solo cupo por IP", async () => {
    const m = await mundo();
    for (let i = 1; i <= 3; i++) {
      vi.setSystemTime(T0 + i * MIN);
      expect((await m.alta(`nuevo${i}@example.com`, IP)).status).toBe(201);
    }
    const intentos = new Intentos(m.store);
    await intentos.pedidoPorIp("crear-cuenta", IP);
    await intentos.pedidoPorIp("crear-cuenta", IP);
    vi.setSystemTime(T0 + 10 * MIN);
    await esBloqueo(await m.alta("nuevo6@example.com", IP));
    await expect(intentos.pedidoPorIp("crear-cuenta", IP)).rejects.toMatchObject({ status: 429, message: M });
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

    it("C13 · el conteo por IP se comparte entre servidores", async () => {
      const A = acciones(await conAna(new PostgresStore(db)));
      const B = acciones(await nuevoApp(new PostgresStore(db)));
      await fallar(A, 15, "a");
      await fallar(B, 15, "b");
      await esBloqueo(await A.entrar("ana@example.com", "secreta123", IP));
      await esBloqueo(await B.entrar("ana@example.com", "secreta123", IP));
    }, 60_000);
  });
});
