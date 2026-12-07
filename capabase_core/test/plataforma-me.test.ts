/**
 * RF-41 · C1 · `GET plataforma/me`: quién es el operador de la sesión. Datos inventados; correo y base son dobles
 * (MemoryStore), nunca red.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { RUTAS } from "../src/api/rutas";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

const T = Date.parse("2026-12-15T15:00:00.000Z");
const IP = "203.0.113.7";
const IP_AJENA = "198.51.100.9";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

type Handlers = ReturnType<typeof createHandlers>;

const dirs: string[] = [];
async function construir() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "me-"));
  dirs.push(dir);
  const correo = { proveedor: "consola" as const, enviar: vi.fn(async () => undefined) } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: dir, store: new MemoryStore(), storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo });
  await app.whenReady();
  return { app, h: createHandlers(app) };
}

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; ip?: string } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: {
      "x-forwarded-for": init.ip ?? IP,
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T);
  vi.stubEnv("CAPABASE_APP_URL", "https://app.example.com");
  vi.stubEnv("CAPABASE_OPERADOR_EMAIL", "op@example.com");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", `${IP}`);
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-41 · GET plataforma/me", () => {
  it("C1 · quién es el operador de la sesión", async () => {
    const { app, h } = await construir();
    const olga = await entrarComoOperador(app, h, { email: "olga@prueba.test", nombre: "Olga Prueba", ip: IP });

    const registro = await llamar(h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Ana Prueba", email: "ana@prueba.test", password: "secreta123" } });
    expect(registro.status).toBe(201);
    const cookieUsuario = (registro.headers.get("set-cookie") ?? "").split(";")[0];
    expect(cookieUsuario).not.toBe("");

    // con su cookie: 200 y exactamente nombre y correo
    const ok = await llamar(h, "GET", "plataforma/me", { cookie: olga.cookie });
    expect(ok.status).toBe(200);
    const cuerpo = (await ok.json()) as Record<string, unknown>;
    expect(Object.keys(cuerpo).sort()).toEqual(["email", "nombre"]);
    expect(cuerpo.email).toBe("olga@prueba.test");
    expect(cuerpo.nombre).toBe("Olga Prueba");

    // sin cookie y con la cookie de una empresa: 401 con el mensaje del núcleo
    for (const cookie of [undefined, cookieUsuario]) {
      const res = await llamar(h, "GET", "plataforma/me", { cookie });
      expect(res.status).toBe(401);
      expect(await res.text()).toBe('{"error":"Tu sesión terminó. Vuelve a entrar."}');
    }

    // fuera de las IP permitidas: 404, aun con su cookie
    const fuera = await llamar(h, "GET", "plataforma/me", { cookie: olga.cookie, ip: IP_AJENA });
    expect(fuera.status).toBe(404);

    // la tabla de rutas trae una sola entrada, de operador y con sesión
    const entradas = RUTAS.filter((r) => r.metodo === "GET" && r.patron === "plataforma/me");
    expect(entradas).toHaveLength(1);
    expect(entradas[0].operador).toBe(true);
    expect(entradas[0].sesion).toBe(true);
  });
});
