/**
 * #63 RF-18 (y RF-21 · C15) · tope del cuerpo de `POST cobro/:proveedor/notificacion`: 413 con o sin `content-length`,
 * sin leerlo entero y antes de validar la firma. Datos inventados (RO-86); proveedor de cobro y `fetch` son dobles.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";
import type { EventoCobro, NotificacionCobro, ProveedorCobro } from "../src/cobro/proveedor";

const TOPE = 65_536;
const DEMASIADO = '{"error":"La notificación es demasiado grande"}';
type Ent = { id: string } & Record<string, any>;
type Handlers = Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>;

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

const dirs: string[] = [];
async function mundo(o: { cobro?: ProveedorCobro } = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-tope-"));
  dirs.push(dir);
  const store = new MemoryStore();
  const correo = { proveedor: "brevo", enviar: async () => undefined } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, ...(o.cobro ? { cobro: o.cobro } : {}) } as never);
  await app.whenReady();
  return { app, store, h: createHandlers(app) as unknown as Handlers };
}

async function conSimulado() {
  const procesar = vi.fn(async (_n: NotificacionCobro): Promise<EventoCobro[]> => []);
  const cobro = { id: "ensayo", procesarNotificacion: procesar, iniciar: vi.fn(), cambiarPlan: vi.fn(), cancelar: vi.fn(), reanudar: vi.fn(), sincronizar: vi.fn() } as unknown as ProveedorCobro;
  const w = await mundo({ cobro });
  const res = await w.h.POST(
    new Request("http://localhost/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orgName: "Empresa Prueba", name: "Ana Prueba", email: "admin@prueba.test", password: "secreta123" }) }),
    { params: Promise.resolve({ path: ["auth", "register"] }) },
  );
  expect(res.status).toBe(201);
  return { ...w, procesar };
}

function notificar(h: Handlers, proveedor: string, body: string | ReadableStream, cabeceras: Record<string, string> = {}, query = "") {
  const req = new Request(`http://localhost/api/cobro/${proveedor}/notificacion${query}`, { method: "POST", headers: cabeceras, body, duplex: "half" } as RequestInit);
  return h.POST(req, { params: Promise.resolve({ path: ["cobro", proveedor, "notificacion"] }) });
}

/** Un cuerpo por trozos sin `content-length`; `pulls.n` cuenta cuántos se pidieron */
function porTrozos(cuantos: number, largo = 16_384) {
  const pulls = { n: 0 };
  const flujo = new ReadableStream<Uint8Array>(
    {
      pull(c) {
        if (pulls.n >= cuantos) return c.close();
        pulls.n += 1;
        c.enqueue(new Uint8Array(largo).fill(97));
      },
    },
    { highWaterMark: 0 },
  );
  return { flujo, pulls };
}

afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("#63 RF-18 · tope de la notificación de cobro", () => {
  it("C14 · un cuerpo mayor al tope responde 413", async () => {
    const w = await conSimulado();
    const res = await notificar(w.h, "ensayo", "a".repeat(TOPE + 1), { "content-length": String(TOPE + 1) });
    expect(res.status).toBe(413);
    expect(await res.text()).toBe(DEMASIADO);
    expect(w.procesar).not.toHaveBeenCalled();
    expect(await w.store.collection<Ent>("eventos_cobro").find()).toEqual([]);
  });

  it("C15 · sin content-length corta sin leer todo", async () => {
    const w = await conSimulado();
    const { flujo, pulls } = porTrozos(13);
    const res = await notificar(w.h, "ensayo", flujo);
    expect(res.status).toBe(413);
    expect(await res.text()).toBe(DEMASIADO);
    expect(w.procesar).not.toHaveBeenCalled();
    expect(pulls.n).toBeLessThanOrEqual(8);
  });

  it("C16 · hasta el tope el cuerpo llega entero", async () => {
    const w = await conSimulado();
    const justo = "a".repeat(TOPE);
    expect((await notificar(w.h, "ensayo", justo, { "content-length": String(TOPE) })).status).toBe(200);
    expect((await notificar(w.h, "ensayo", porTrozos(3).flujo)).status).toBe(200);
    expect(w.procesar).toHaveBeenCalledTimes(2);
    const [primero, segundo] = w.procesar.mock.calls.map((c) => c[0].cuerpo);
    expect(primero.length).toBe(TOPE);
    expect(primero === justo).toBe(true);
    expect(segundo.length).toBe(3 * 16_384);
    expect(segundo === "a".repeat(3 * 16_384)).toBe(true);
  });

  it("C17 · el tope va antes de la firma", async () => {
    vi.stubEnv("CAPABASE_COBRO", "mercadopago");
    vi.stubEnv("MP_ACCESS_TOKEN", "token-falso-de-prueba");
    vi.stubEnv("MP_WEBHOOK_SECRET", "secreto-falso-de-prueba");
    vi.stubEnv("MP_API_URL", "https://mp.ejemplo.test");
    vi.stubEnv("CAPABASE_APP_URL", "https://app.ejemplo.test");
    const espia = vi.fn(async () => new Response("{}", { status: 404 }));
    vi.stubGlobal("fetch", espia);
    const w = await mundo();
    const firma = { "x-signature": "ts=1,v1=00", "x-request-id": "req-1" };
    const query = "?data.id=PAGO-1&type=subscription_authorized_payment";
    const casos: Array<[string, () => Promise<Response>]> = [
      ["con content-length", () => notificar(w.h, "mercadopago", "a".repeat(70_000), { ...firma, "content-length": "70000" }, query)],
      ["sin content-length", () => notificar(w.h, "mercadopago", porTrozos(7, 10_000).flujo, firma, query)],
    ];
    for (const [nombre, f] of casos) {
      const res = await f();
      expect(res.status, nombre).toBe(413);
      expect(await res.text(), nombre).toBe(DEMASIADO);
    }
    expect(espia).not.toHaveBeenCalled();
  });
});
