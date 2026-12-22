/**
 * #64 · RF-54 · contacto en el núcleo (C1 a C13). Correo simulado, almacenes temporales y PGlite; `fetch` simulado para
 * el SDK. Sin red. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { Capabase, FileStore, LocalGateway, LocalStorage, PostgresStore, createHandlers, sessionCookieName, type Store } from "../src/server";
import { RUTAS } from "../src/api/rutas";
import { api } from "../src/client";
import { entrarComoOperador } from "./ayudantes/operador";
import type { Pack } from "../src/types";

const T0 = new Date("2026-12-01T12:00:00.000Z").getTime();
const MIN = 60_000;
const IP = "203.0.113.7";
const OTRA_IP = "198.51.100.9";
const M = "Demasiados intentos. Espera unos minutos y vuelve a intentar.";
const OK = "Recibimos tu mensaje. Te respondemos por correo.";
const B = {
  nombre: "Persona Prueba",
  correo: "persona@prueba.cl",
  empresa: "Estudio Prueba",
  telefono: "+56 9 0000 0000",
  mensaje: "Quiero una demostración.",
};

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

type Fila = Record<string, any>;
const directorios: string[] = [];

async function armar(store?: Store) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "contacto-"));
  directorios.push(dir);
  const base = store ?? new FileStore(dir);
  const enviar = vi.fn(async (_m: { para: string; asunto: string; texto: string; html: string }) => undefined);
  const app = new Capabase({
    pack,
    dataDir: dir,
    store: base,
    storage: new LocalStorage(path.join(dir, "files")),
    gateway: new LocalGateway(),
    secret: "secreto-de-prueba",
    demo: false,
    correo: { proveedor: "consola", enviar } as never,
  });
  await app.whenReady();
  const h = createHandlers(app);

  async function llamar(metodo: "GET" | "POST" | "DELETE", ruta: string, init: { cookie?: string; body?: unknown; texto?: string; cabeceras?: Record<string, string> } = {}) {
    const cuerpo = init.texto ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined);
    return h[metodo](
      new Request(`http://localhost/api/${ruta}`, {
        method: metodo,
        headers: {
          ...(init.cookie ? { cookie: init.cookie } : {}),
          ...(cuerpo !== undefined ? { "Content-Type": "application/json" } : {}),
          ...init.cabeceras,
        },
        body: cuerpo,
      }),
      { params: Promise.resolve({ path: ruta.split("/") }) },
    );
  }
  const contacto = (cuerpo: unknown = B, ip = IP, cabeceras: Record<string, string> = {}) =>
    llamar("POST", "contacto", { body: cuerpo, cabeceras: { "x-real-ip": ip, ...cabeceras } });
  const contactos = () => base.collection<any>("contactos").find() as Promise<Fila[]>;

  /** Olga y Pablo activos y Pedro desactivado; después se vacía el espía del correo */
  async function operadores() {
    const olga = await entrarComoOperador(app, h, { email: "olga@prueba.test", nombre: "Olga Prueba" });
    await entrarComoOperador(app, h, { email: "pablo@prueba.test", nombre: "Pablo Prueba" });
    const pedro = await entrarComoOperador(app, h, { email: "pedro@prueba.test", nombre: "Pedro Prueba" });
    expect((await llamar("DELETE", `plataforma/operators/${pedro.id}`, { cookie: olga.cookie })).status).toBe(200);
    enviar.mockClear();
    return { olga };
  }

  return { app, store: base, enviar, llamar, contacto, contactos, operadores };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T0);
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_OPERADOR_EMAIL", "");
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.cl");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  for (const d of directorios.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-54 · contacto", () => {
  it("C1 · guarda el mensaje", async () => {
    const m = await armar();
    expect(await m.contactos()).toEqual([]);
    const res = await m.contacto();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ mensaje: OK });
    const filas = await m.contactos();
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject(B);
    expect(filas[0].id).toEqual(expect.any(String));
    expect(filas[0].creado).toBe(new Date(T0).toISOString());
    expect(filas[0].respondido).toBeUndefined();
    expect(JSON.stringify(filas[0])).not.toContain(IP);

    const { telefono: _t, ...sinTelefono } = B;
    expect((await m.contacto(sinTelefono)).status).toBe(200);
    const nuevas = (await m.contactos()).filter((f) => f.id !== filas[0].id);
    expect(nuevas).toHaveLength(1);
    expect(nuevas[0].telefono || undefined).toBeUndefined();
  });

  it("C2 · avisa a los operadores activos", async () => {
    const m = await armar();
    await m.operadores();
    expect((await m.contacto()).status).toBe(200);
    await vi.waitFor(() => expect(m.enviar).toHaveBeenCalledTimes(2));
    const correos = m.enviar.mock.calls.map((c) => c[0]);
    expect(correos.map((c) => c.para).sort()).toEqual(["olga@prueba.test", "pablo@prueba.test"]);
    for (const c of correos) {
      expect(c.asunto).toBe("Nuevo mensaje de contacto");
      expect(c.texto).toContain("Llegó un mensaje de contacto de Estudio Prueba en Producto Prueba. Revísalo en la consola:");
      expect(c.texto).toContain("/plataforma/contactos");
      for (const dato of [B.mensaje, B.correo, B.telefono]) expect(c.texto).not.toContain(dato);
    }
  });

  it("C3 · el correo que falla no cambia la respuesta", async () => {
    const m = await armar();
    await m.operadores();
    m.enviar.mockRejectedValue(new Error("falla de envío de prueba"));
    const registro = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = await m.contacto();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ mensaje: OK });
    expect(await m.contactos()).toHaveLength(1);
    await vi.waitFor(() => expect(m.enviar).toHaveBeenCalled());
    const escrito = registro.mock.calls.map((c) => c.map((x) => (x instanceof Error ? `${x.message} ${x.stack}` : JSON.stringify(x))).join(" ")).join("\n");
    expect(escrito).not.toContain(B.correo);
    expect(escrito).not.toContain(B.mensaje);
  });

  it("C4 · campos obligatorios", async () => {
    const m = await armar();
    await m.operadores();
    const casos: Array<[Record<string, string>, string]> = [
      [{ nombre: "  " }, "Escribe tu nombre."],
      [{ correo: "" }, "Escribe tu correo."],
      [{ correo: "persona@" }, "Escribe un correo válido, por ejemplo nombre@empresa.cl."],
      [{ empresa: "" }, "Escribe el nombre de tu empresa."],
      [{ mensaje: "" }, "Escribe tu mensaje."],
    ];
    for (const [i, [cambio, error]] of casos.entries()) {
      const res = await m.contacto({ ...B, ...cambio }, `198.51.100.${20 + i}`);
      expect(res.status, error).toBe(400);
      expect(((await res.json()) as Fila).error).toBe(error);
    }
    expect(await m.contactos()).toEqual([]);
    expect(m.enviar).not.toHaveBeenCalled();
  });

  it("C5 · el campo trampa descarta sin avisar", async () => {
    const m = await armar();
    await m.operadores();
    const res = await m.contacto({ ...B, sitio: "https://spam.example" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ mensaje: OK });
    expect(await m.contactos()).toEqual([]);
    expect(m.enviar).not.toHaveBeenCalled();
    expect((await m.contacto({ ...B, sitio: "" })).status).toBe(200);
    expect(await m.contactos()).toHaveLength(1);
    await vi.waitFor(() => expect(m.enviar).toHaveBeenCalledTimes(2));
  });

  it("C6 · 5 por hora por IP", async () => {
    const m = await armar();
    await m.operadores();
    for (let i = 0; i < 5; i++) {
      vi.setSystemTime(T0 + i * 7 * MIN);
      expect((await m.contacto()).status, `envío ${i + 1}`).toBe(200);
    }
    await vi.waitFor(() => expect(m.enviar).toHaveBeenCalledTimes(10));
    vi.setSystemTime(T0 + 40 * MIN);
    const sexto = await m.contacto();
    expect(sexto.status).toBe(429);
    expect(((await sexto.json()) as Fila).error).toBe(M);
    expect(await m.contactos()).toHaveLength(5);
    expect(m.enviar).toHaveBeenCalledTimes(10);
    expect((await m.contacto(B, OTRA_IP)).status).toBe(200);
    vi.setSystemTime(T0 + 60 * MIN + 1000);
    expect((await m.contacto()).status).toBe(200);
    expect(await m.contactos()).toHaveLength(7);
  });

  it("C7 · el conteo guarda la IP solo como huella", async () => {
    vi.useRealTimers();
    const comprobar = async (store?: Store) => {
      const m = await armar(store);
      for (let i = 0; i < 2; i++) expect((await m.contacto()).status).toBe(200);
      const intentos = (await m.store.collection<any>("intentos").find()) as Fila[];
      expect(intentos.length).toBeGreaterThan(0);
      for (const r of intentos) expect(r.id).toMatch(/^[0-9a-f]{64}$/);
      expect(JSON.stringify(intentos)).not.toContain(IP);
    };
    await comprobar();
    const db = await PGlite.create();
    try {
      await comprobar(new PostgresStore(db));
    } finally {
      await db.close();
    }
  }, 60_000);

  it("C8 · origen y tope del cuerpo", async () => {
    const m = await armar();
    await m.operadores();
    const ajeno = await m.contacto(B, IP, { origin: "https://otro.example" });
    expect(ajeno.status).toBe(403);
    expect(((await ajeno.json()) as Fila).error).toBe("Origen no permitido");

    const relleno = 20_000 - Buffer.byteLength(JSON.stringify({ ...B, mensaje: "" }));
    const grande = JSON.stringify({ ...B, mensaje: "a".repeat(relleno) });
    expect(Buffer.byteLength(grande)).toBe(20_000);
    const res = await m.llamar("POST", "contacto", { texto: grande, cabeceras: { "x-real-ip": IP, "content-length": "20000" } });
    expect(res.status).toBe(413);
    expect(((await res.json()) as Fila).error).toBe("El mensaje es demasiado largo. Acórtalo y vuelve a enviarlo.");
    expect(await m.contactos()).toEqual([]);
    expect(m.enviar).not.toHaveBeenCalled();
  });

  it("C9 · la consola lista los contactos", async () => {
    const m = await armar();
    const { olga } = await m.operadores();
    expect((await m.contacto({ ...B, nombre: "Primera Prueba" })).status).toBe(200);
    vi.setSystemTime(T0 + 60 * MIN);
    expect((await m.contacto({ ...B, nombre: "Segunda Prueba" })).status).toBe(200);

    const res = await m.llamar("GET", "plataforma/contacts", { cookie: olga.cookie });
    expect(res.status).toBe(200);
    const { items } = (await res.json()) as { items: Fila[] };
    expect(items).toHaveLength(2);
    expect(items.map((i) => i.nombre)).toEqual(["Segunda Prueba", "Primera Prueba"]);
    for (const i of items) for (const clave of ["id", "correo", "empresa", "telefono", "mensaje", "creado"]) expect(i[clave], clave).toBeTruthy();

    expect((await m.llamar("GET", "plataforma/contacts")).status).toBe(401);
    const { token } = await m.app.register({ orgName: "Empresa Prueba", name: "Ana Prueba", email: "ana@prueba.test", password: "clave-prueba-1" });
    expect((await m.llamar("GET", "plataforma/contacts", { cookie: `${sessionCookieName(pack.id)}=${token}` })).status).toBe(401);
  });

  it("C10 · marcar respondido", async () => {
    const m = await armar();
    const { olga } = await m.operadores();
    await m.store.collection<any>("contactos").insert({ id: "c1", ...B, creado: new Date(T0).toISOString() });
    const marcar = (id: string) => m.llamar("POST", `plataforma/contacts/${id}/answered`, { cookie: olga.cookie });
    vi.setSystemTime(T0 + 120 * MIN);
    expect((await marcar("c1")).status).toBe(200);
    vi.setSystemTime(T0 + 180 * MIN);
    expect((await marcar("c1")).status).toBe(200);
    const filas = await m.contactos();
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({ id: "c1", respondido: new Date(T0 + 120 * MIN).toISOString(), respondidoPor: olga.id });
    const res = await marcar("no-existe");
    expect(res.status).toBe(404);
    expect(((await res.json()) as Fila).error).toBe("No encontramos lo que buscas");
  });

  it("C11 · se borran a los 12 meses", async () => {
    const m = await armar();
    const col = m.store.collection<any>("contactos");
    await col.insert({ id: "A", ...B, creado: "2025-11-19T12:00:00.000Z" });
    await col.insert({ id: "B", ...B, creado: "2025-11-21T12:00:00.000Z" });
    const { tareas } = await m.app.tareas.correr(new Date("2026-11-20T15:00:00.000Z"));
    expect((await m.contactos()).map((c) => c.id)).toEqual(["B"]);
    const limpieza = tareas.find((t) => t.tarea === "limpieza") as Fila;
    expect(limpieza.estado).toBe("corrida");
    expect(Object.keys(limpieza.detalle).sort()).toEqual(["intentos", "sesiones", "tokens"]);
  });

  it("C12 · SDK", async () => {
    const respuestas: unknown[] = [{ mensaje: OK }, { items: [{ id: "c1" }] }, { ok: true }];
    const fn = vi.fn(async (_url: unknown, _init?: RequestInit) => new Response(JSON.stringify(respuestas.shift()), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fn);
    const sdk = api as unknown as {
      contact: (input: unknown) => Promise<unknown>;
      plataforma: { contacts: () => Promise<unknown>; markContactAnswered: (id: string) => Promise<unknown> };
    };
    await sdk.contact(B);
    expect(await sdk.plataforma.contacts()).toEqual([{ id: "c1" }]);
    await sdk.plataforma.markContactAnswered("a/b");
    expect(fn.mock.calls.map(([url, init]) => `${init?.method ?? "GET"} ${String(url)}`)).toEqual([
      "POST /api/contacto",
      "GET /api/plataforma/contacts",
      "POST /api/plataforma/contacts/a%2Fb/answered",
    ]);
    expect(JSON.parse(String(fn.mock.calls[0][1]?.body))).toEqual(B);
  });

  it("C13 · rutas en la tabla", () => {
    const de = (k: string) => RUTAS.find((r) => `${r.metodo} ${r.patron}` === k);
    expect(de("POST contacto")).toMatchObject({ sesion: false });
    expect(de("POST contacto")?.operador).toBeUndefined();
    for (const k of ["GET plataforma/contacts", "POST plataforma/contacts/:id/answered"]) expect(de(k), k).toMatchObject({ operador: true, sesion: true });
  });
});
