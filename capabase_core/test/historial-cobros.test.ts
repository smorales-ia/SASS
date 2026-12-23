/**
 * RF-22 · historial de cobros y descarga de la factura de la empresa (`GET account/payments` y
 * `GET account/payments/:id/invoice`, solo admin) e interfaz `EmisorDte` con su emisor `manual`. Datos inventados
 * (RO-86); el correo es un doble, el almacenamiento una carpeta temporal y la base un MemoryStore: nunca red ni base real.
 * C10 (matriz de aislamiento) y el typecheck de C9 se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, emisorDteManual, type EmisorDte } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { hashPassword } from "../src/auth/auth";
import { RUTAS } from "../src/api/rutas";
import type { Cobro, Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

const T = Date.parse("2026-12-06T15:00:00.000Z");
const IP = "203.0.113.7";
const SIN_SESION = '{"error":"Tu sesión terminó. Vuelve a entrar."}';
const M403 = '{"error":"Tu rol no permite esta acción"}';
const M404 = '{"error":"El cobro no existe"}';
const M404_SIN_FACTURA = '{"error":"El cobro no tiene factura"}';
const PDF = Buffer.from("%PDF-1.4\n% factura de prueba\n");

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

type Handlers = ReturnType<typeof createHandlers>;
type Ent = { id: string } & Record<string, any>;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { "x-forwarded-for": IP, ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

const dirs: string[] = [];
interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  A: { oid: string; ana: string; beto: string; lia: string; soporte: string };
  B: { oid: string; cookie: string };
}

/** Empresa A con su admin Ana, el editor Beto, la lectora Lía y una sesión de soporte; empresa B sin cobros; `cob_a1` (con factura) y `cob_a2` en A */
async function mundo(): Promise<Mundo> {
  vi.setSystemTime(T);
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "historial-cobros-"));
  dirs.push(dir);
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  const store = new MemoryStore();
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo } as never);
  await app.whenReady();
  const h = createHandlers(app);
  const reg = async (orgName: string, name: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name, email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    return { oid: j.org.id as string, cookie: cookieDe(res) };
  };
  const a = await reg("Empresa Prueba A", "Ana Prueba", "ana@prueba.test");
  const b = await reg("Empresa Prueba B", "Berta Prueba", "berta@prueba.test");
  const miembro = async (id: string, email: string, name: string, role: string) => {
    await store.collection<Ent>("users").insert({ id, orgId: a.oid, email, name, role, passwordHash: await hashPassword("secreta123"), correoVerificado: true, createdAt: new Date(T).toISOString() });
    const res = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta123" } });
    expect(res.status).toBe(200);
    return cookieDe(res);
  };
  const beto = await miembro("u_beto", "beto@prueba.test", "Beto Prueba", "editor");
  const lia = await miembro("u_lia", "lia@prueba.test", "Lía Prueba", "lector");

  const cobros = store.paraEmpresa(a.oid).collection<Cobro>("cobros");
  await cobros.insert({ id: "cob_a1", orgId: a.oid, monto: "129000", moneda: "CLP", estado: "pagado", proveedor: "manual", fecha: "2026-10-05", periodo: "2026-10", medio: "transferencia", registradoPor: "op_x", idExterno: "ext-a1" });
  await cobros.insert({ id: "cob_a2", orgId: a.oid, monto: "129000", moneda: "CLP", estado: "pendiente", proveedor: "manual", fecha: "2026-11-05", periodo: "2026-11" });

  const op = await entrarComoOperador(app, h, { email: "operador@prueba.test", nombre: "Operador Prueba", ip: IP });
  await app.cobrosPlataforma.guardarFactura({ id: op.id }, "cob_a1", "F-1001", PDF);
  const imp = await llamar(h, "POST", `plataforma/orgs/${a.oid}/impersonate`, { cookie: op.cookie, body: { motivo: "Revisar cobros" } });
  expect(imp.status).toBe(200);
  const ana = a.cookie;
  return { app, h, store, A: { oid: a.oid, ana, beto, lia, soporte: cookieDe(imp) }, B: { oid: b.oid, cookie: b.cookie } };
}

const LISTA_C2 = {
  items: [
    { id: "cob_a2", fecha: "2026-11-05", periodo: "2026-11", monto: "129000", estado: "pendiente" },
    { id: "cob_a1", fecha: "2026-10-05", periodo: "2026-10", monto: "129000", estado: "pagado", folio: "F-1001" },
  ],
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-22 · historial de cobros y factura", () => {
  it("C1 · las dos rutas están en RUTAS con sesión de empresa", async () => {
    for (const patron of ["account/payments", "account/payments/:id/invoice"]) {
      const r = RUTAS.find((x) => x.metodo === "GET" && x.patron === patron);
      expect(r, patron).toBeDefined();
      expect(r!.sesion, patron).toBe(true);
      expect(r!.operador, patron).toBeFalsy();
    }
    const w = await mundo();
    for (const ruta of ["account/payments", "account/payments/cob_a1/invoice"]) {
      const res = await llamar(w.h, "GET", ruta);
      expect(res.status, ruta).toBe(401);
      expect(await res.text(), ruta).toBe(SIN_SESION);
    }
  });

  it("C2 · el historial trae fecha, período, monto, estado y folio", async () => {
    const w = await mundo();
    const res = await llamar(w.h, "GET", "account/payments", { cookie: w.A.ana });
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j).toEqual(LISTA_C2);
    for (const it of j.items) for (const k of ["orgId", "moneda", "proveedor", "medio", "registradoPor", "factura"]) expect(Object.keys(it)).not.toContain(k);
    expect(typeof j.items[0].monto).toBe("string");
    expect(Object.keys(j.items[0])).not.toContain("folio"); // gemelo: el cobro sin factura no trae folio
    expect(Object.keys(j.items[1])).toContain("folio");
  });

  it("C3 · una empresa sin cobros recibe la lista vacía", async () => {
    const w = await mundo();
    const res = await llamar(w.h, "GET", "account/payments", { cookie: w.B.cookie });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ items: [] });
  });

  it("C4 · descarga el PDF de la factura que subió el operador", async () => {
    const w = await mundo();
    const res = await llamar(w.h, "GET", "account/payments/cob_a1/invoice", { cookie: w.A.ana });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition") ?? "").toMatch(/^attachment;/);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    const cuerpo = Buffer.from(await res.arrayBuffer());
    expect(cuerpo.equals(PDF)).toBe(true);
  });

  it("C5 · un cobro sin factura responde 404", async () => {
    const w = await mundo();
    const res = await llamar(w.h, "GET", "account/payments/cob_a2/invoice", { cookie: w.A.ana });
    expect(res.status).toBe(404);
    expect(await res.text()).toBe(M404_SIN_FACTURA);
  });

  it("C6 · el cobro de otra empresa responde como si no existiera", async () => {
    const w = await mundo();
    const ajeno = await llamar(w.h, "GET", "account/payments/cob_a1/invoice", { cookie: w.B.cookie });
    const inexistente = await llamar(w.h, "GET", "account/payments/cob_no_existe/invoice", { cookie: w.B.cookie });
    expect(ajeno.status).toBe(404);
    expect(inexistente.status).toBe(404);
    const t1 = await ajeno.text();
    const t2 = await inexistente.text();
    expect(t1).toBe(M404);
    expect(t2).toBe(t1);
    const lista = await (await llamar(w.h, "GET", "account/payments", { cookie: w.B.cookie })).text();
    expect(lista).not.toContain("cob_a1");
    expect(lista).not.toContain("F-1001");
    // gemelo de presencia: el dueño sí lo ve
    expect(await (await llamar(w.h, "GET", "account/payments", { cookie: w.A.ana })).text()).toContain("cob_a1");
  });

  it("C7 · editor, lector y soporte reciben 403 en el historial y la factura", async () => {
    const w = await mundo();
    const sesiones: Record<string, string> = { editor: w.A.beto, lector: w.A.lia, soporte: w.A.soporte };
    for (const [quien, cookie] of Object.entries(sesiones)) {
      expect(cookie.length, quien).toBeGreaterThan(0);
      for (const ruta of ["account/payments", "account/payments/cob_a1/invoice", "account/payments/cob_no_existe/invoice"]) {
        const res = await llamar(w.h, "GET", ruta, { cookie });
        const texto = Buffer.from(await res.arrayBuffer()).toString("utf8");
        expect(res.status, `${quien} ${ruta}`).toBe(403);
        expect(texto, `${quien} ${ruta}`).toBe(M403);
        for (const marca of ["cob_a1", "F-1001", "%PDF-"]) expect(texto.includes(marca), `${quien} ${ruta} deja ver ${marca}`).toBe(false);
      }
    }
    // gemelo de presencia: el admin de la misma empresa sí lo ve
    expect((await llamar(w.h, "GET", "account/payments", { cookie: w.A.ana })).status).toBe(200);
  });

  it("C8 · con la cuenta suspendida el admin sigue viendo el historial", async () => {
    const w = await mundo();
    await w.store.paraEmpresa(w.A.oid).collection<Ent>("suscripciones").update(`sus_${w.A.oid}`, (s) => {
      s.estado = "suspendida";
      s.suspendidaPor = "impago";
    });
    const lista = await llamar(w.h, "GET", "account/payments", { cookie: w.A.ana });
    expect(lista.status).toBe(200);
    expect(await lista.json()).toEqual(LISTA_C2);
    const pdf = await llamar(w.h, "GET", "account/payments/cob_a1/invoice", { cookie: w.A.ana });
    expect(pdf.status).toBe(200);
    expect(Buffer.from(await pdf.arrayBuffer()).equals(PDF)).toBe(true);
  });

  it("C9 · el emisor manual no emite: el folio y el PDF los registra el operador", async () => {
    expect(emisorDteManual).toBeDefined();
    const w = await mundo();
    const emisor: EmisorDte = emisorDteManual;
    const cobro = (await w.store.paraEmpresa(w.A.oid).collection<Cobro>("cobros").get("cob_a2"))!;
    const perfil = { razonSocial: "Empresa Prueba A", rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: "pagos-a@prueba.test" };
    const r = await emisor.emitir(cobro, perfil as never);
    expect(r).toBeNull();
    const despues = await w.store.paraEmpresa(w.A.oid).collection<Cobro>("cobros").get("cob_a2");
    expect(despues).toBeDefined();
    expect(despues!.factura).toBeUndefined();
    expect(await w.app.storage.exists("plataforma/facturas/cob_a2.pdf")).toBe(false);
    // gemelo de presencia: la factura que sí subió el operador está en el almacenamiento
    expect(await w.app.storage.exists("plataforma/facturas/cob_a1.pdf")).toBe(true);
  });
});

describe("RF-45 · cabeceras de la factura", () => {
  it("C11 · RF-45 · la factura lleva nosniff y CSP", async () => {
    const w = await mundo();
    const res = await llamar(w.h, "GET", "account/payments/cob_a1/invoice", { cookie: w.A.ana });
    expect(res.status).toBe(200);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("content-security-policy")).toBe("script-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'");
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition") ?? "").toMatch(/^attachment;/);
  });
});
