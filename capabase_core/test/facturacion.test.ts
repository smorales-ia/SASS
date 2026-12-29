/**
 * RF-19 · datos de facturación de la empresa: `GET/PUT account/billing-profile` (solo admin), su validación, que ninguna
 * sesión los entregue y que contratar un plan se niegue con 400 mientras falte alguno (en su lugar del orden de RF-20).
 * Datos inventados; el correo es un doble, `fetch` es un espía y la base un MemoryStore, nunca red. C17 vive en
 * `capabase_core/test/aislamiento/casos-facturacion.ts` y C19 se mide con un comando (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { hashPassword } from "../src/auth/auth";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

const T = Date.parse("2026-12-21T15:00:00.000Z");
const IP = "203.0.113.7";
const SIN_ROL = '{"error":"Tu rol no permite esta acción"}';
const TERMINO = '{"error":"Tu sesión terminó. Vuelve a entrar."}';
const FALTAN = "Completa los datos de facturación de tu empresa";
const RUT_MALO = "Revisa el RUT: no parece válido";
const CORREO_MALO = "Revisa el correo de facturación: no parece válido";
const PERFIL = { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: "pagos@prueba.test" };
const VACIO = { razonSocial: "", rut: "", giro: "", direccion: "", comuna: "", correoFacturacion: "" };
const CAMPOS = Object.keys(PERFIL) as Array<keyof typeof PERFIL>;
const ENLACE = /\/acceso\/(?:invitacion|restablecer)\?t=([A-Za-z0-9_-]{43})/;

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

type Handlers = ReturnType<typeof createHandlers>;
type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; ip?: string } = {}) {
  const [camino, consulta] = ruta.split("?");
  const req = new Request(`http://localhost/api/${camino}${consulta ? `?${consulta}` : ""}`, {
    method: metodo,
    headers: {
      "x-forwarded-for": init.ip ?? IP,
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: camino.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));

const dirs: string[] = [];
interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  enviar: ReturnType<typeof vi.fn>;
  fetchEspia: ReturnType<typeof vi.fn>;
  oid: string;
  admin: { id: string; cookie: string };
  editor: { id: string; cookie: string };
  lector: { id: string; cookie: string };
  op: { id: string; cookie: string };
}

async function mundo(): Promise<Mundo> {
  vi.setSystemTime(T);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "factur-"));
  dirs.push(dir);
  const enviar = vi.fn(async (_m: unknown) => undefined);
  const correo = { proveedor: "brevo", enviar } as unknown as Correo;
  const store = new MemoryStore();
  // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
  for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo });
  await app.whenReady();
  const h = createHandlers(app);
  const res = await llamar(h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Ana Prueba", email: "admin@prueba.test", password: "secreta123" } });
  expect(res.status).toBe(201);
  const j = await res.json();
  const oid = j.org.id as string;
  await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
  const miembro = async (id: string, email: string, role: string) => {
    await store.collection<Ent>("users").insert({ id, orgId: oid, email, name: id, role, passwordHash: await hashPassword("secreta123"), createdAt: new Date(T).toISOString(), correoVerificado: true });
    const r = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta123" } });
    expect(r.status).toBe(200);
    return { id, cookie: cookieDe(r) };
  };
  const editor = await miembro("u_editor", "editor@prueba.test", "editor");
  const lector = await miembro("u_lector", "lector@prueba.test", "lector");
  const opSes = await entrarComoOperador(app, h, { email: "olga@prueba.test", nombre: "Olga Operadora", ip: IP });
  await esperaReal(60); // los correos de verificación del registro no son de esta prueba
  enviar.mockClear();
  const fetchEspia = vi.fn(async () => new Response("{}"));
  vi.stubGlobal("fetch", fetchEspia);
  return { app, h, store, enviar, fetchEspia, oid, admin: { id: j.user.id, cookie: cookieDe(res) }, editor, lector, op: { id: opSes.id, cookie: opSes.cookie } };
}

const orgReg = (w: Mundo) => w.store.collection<Ent>("orgs").get(w.oid);
const ponerPerfil = (w: Mundo, perfil: Reg) => w.store.collection<Ent>("orgs").update(w.oid, (o) => void (o.perfilFacturacion = structuredClone(perfil)));
const leer = (w: Mundo, cookie = w.admin.cookie) => llamar(w.h, "GET", "account/billing-profile", { cookie });
const guardar = (w: Mundo, body: unknown, cookie = w.admin.cookie) => llamar(w.h, "PUT", "account/billing-profile", { cookie, body });
const contratar = (w: Mundo, planId: unknown, cookie = w.admin.cookie) => llamar(w.h, "POST", "account/subscribe", { cookie, body: planId === undefined ? {} : { planId } });
const subCol = (w: Mundo) => w.store.paraEmpresa(w.oid).collection<Ent>("suscripciones");
const subDe = async (w: Mundo) => (await subCol(w).find())[0];
const fijarSub = (w: Mundo, cambios: Reg) => subCol(w).update(`sus_${w.oid}`, (s) => void Object.assign(s, cambios));
const cobrosDe = (w: Mundo) => w.store.paraEmpresa(w.oid).collection<Ent>("cobros").find();
const avisosDe = (w: Mundo) => w.store.paraEmpresa(w.oid).collection<Ent>("avisos").find();
const soporte = async (w: Mundo) => {
  const res = await llamar(w.h, "POST", `plataforma/orgs/${w.oid}/impersonate`, { cookie: w.op.cookie, body: { motivo: "Revisión de prueba" } });
  expect(res.status).toBe(200);
  return cookieDe(res);
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T);
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_COBRO", "");
  vi.stubEnv("CAPABASE_COBRO_INSTRUCCIONES", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-19 · datos de facturación", () => {
  it("C1 · sin perfil devuelve los seis campos vacíos", async () => {
    const w = await mundo();
    expect((await orgReg(w))!.perfilFacturacion).toBeUndefined();
    const res = await leer(w);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(VACIO);
  });

  it("C2 · el admin guarda y lee el perfil", async () => {
    const w = await mundo();
    const res = await guardar(w, { razonSocial: "  Empresa Prueba SpA ", rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: " pagos@prueba.test ", orgId: "org_otra", extra: "x" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(PERFIL);
    expect((await orgReg(w))!.perfilFacturacion).toEqual(PERFIL);
    expect(await w.store.collection<Ent>("orgs").get("org_otra")).toBeUndefined();
    const otra = await leer(w);
    expect(otra.status).toBe(200);
    expect(await otra.json()).toEqual(PERFIL);
  });

  it("C3 · un RUT inválido no se guarda", async () => {
    const w = await mundo();
    expect((await guardar(w, PERFIL)).status).toBe(200);
    const res = await guardar(w, { ...PERFIL, rut: "11.111.111-2" });
    expect(res.status).toBe(400);
    expect(await res.text()).toBe(`{"error":"${RUT_MALO}"}`);
    expect((await orgReg(w))!.perfilFacturacion).toEqual(PERFIL);
  });

  it("C4 · se puede guardar un perfil incompleto", async () => {
    const w = await mundo();
    const res = await guardar(w, { razonSocial: "Empresa Prueba SpA", rut: "", correoFacturacion: "", comuna: 123 });
    expect(res.status).toBe(200);
    expect((await orgReg(w))!.perfilFacturacion).toEqual({ razonSocial: "Empresa Prueba SpA", rut: "", giro: "", direccion: "", comuna: "", correoFacturacion: "" });
  });

  it("C5 · el RUT válido se guarda con formatRut", async () => {
    const w = await mundo();
    for (const [entrada, esperado] of [["111111111", "11.111.111-1"], [" 10000013-k ", "10.000.013-K"]]) {
      const res = await guardar(w, { ...PERFIL, rut: entrada });
      expect(res.status, entrada).toBe(200);
      expect((await res.json()).rut, entrada).toBe(esperado);
      expect((await orgReg(w))!.perfilFacturacion.rut, entrada).toBe(esperado);
      expect((await (await leer(w)).json()).rut, entrada).toBe(esperado);
    }
  });

  it("C6 · un correo de facturación inválido no se guarda", async () => {
    const w = await mundo();
    expect((await guardar(w, PERFIL)).status).toBe(200);
    for (const correo of ["pagos@prueba", "pagos@@prueba.test"]) {
      const res = await guardar(w, { ...PERFIL, correoFacturacion: correo });
      expect(res.status, correo).toBe(400);
      expect(await res.text(), correo).toBe(`{"error":"${CORREO_MALO}"}`);
      expect((await orgReg(w))!.perfilFacturacion, correo).toEqual(PERFIL);
    }
  });

  it("C7 · solo un admin lee y guarda el perfil", async () => {
    const w = await mundo();
    await ponerPerfil(w, PERFIL);
    const sop = await soporte(w);
    for (const [quien, cookie] of [["editor", w.editor.cookie], ["lector", w.lector.cookie], ["soporte", sop]]) {
      const g = await leer(w, cookie);
      expect(g.status, `GET ${quien}`).toBe(403);
      expect(await g.text(), `GET ${quien}`).toBe(SIN_ROL);
      const p = await guardar(w, { razonSocial: "Tomado" }, cookie);
      expect(p.status, `PUT ${quien}`).toBe(403);
      expect(await p.text(), `PUT ${quien}`).toBe(SIN_ROL);
    }
    expect((await orgReg(w))!.perfilFacturacion).toEqual(PERFIL);
    expect((await leer(w)).status).toBe(200); // gemelo de presencia: el admin sí entra
  });

  it("C8 · sin sesión responde 401", async () => {
    const w = await mundo();
    for (const res of [await llamar(w.h, "GET", "account/billing-profile"), await llamar(w.h, "PUT", "account/billing-profile", { body: PERFIL })]) {
      expect(res.status).toBe(401);
      expect(await res.text()).toBe(TERMINO);
    }
    expect((await orgReg(w))!.perfilFacturacion).toBeUndefined();
    expect((await leer(w)).status).toBe(200); // gemelo de presencia: con sesión la ruta existe
  });

  it("C9 · con la cuenta suspendida el perfil sigue disponible", async () => {
    const w = await mundo();
    await fijarSub(w, { estado: "suspendida", suspendidaPor: "impago" });
    const p = await guardar(w, PERFIL);
    expect(p.status).toBe(200);
    const g = await leer(w);
    expect(g.status).toBe(200);
    expect(await g.json()).toEqual(PERFIL);
  });

  it("C10 · la consola ve el perfil que guardó el admin", async () => {
    const w = await mundo();
    expect((await guardar(w, PERFIL)).status).toBe(200);
    const res = await llamar(w.h, "GET", `plataforma/orgs/${w.oid}`, { cookie: w.op.cookie });
    expect(res.status).toBe(200);
    expect((await res.json()).perfilFacturacion).toEqual(PERFIL);
  });

  it("C11 · sin perfil no se puede contratar", async () => {
    const w = await mundo();
    const antes = structuredClone(await subDe(w));
    const res = await contratar(w, "inicial");
    expect(res.status).toBe(400);
    expect(await res.text()).toBe(`{"error":"${FALTAN}"}`);
    expect(await cobrosDe(w)).toEqual([]);
    const sub = await subDe(w);
    expect(sub.estado).toBe(antes.estado);
    expect(sub.planId).toBe(antes.planId);
    expect(sub.planProximo).toBeUndefined();
    expect((await avisosDe(w)).filter((a) => a.evento === "operador_pago_manual")).toEqual([]);
    expect(w.enviar).not.toHaveBeenCalled();
    expect(w.fetchEspia).not.toHaveBeenCalled();
  });

  it("C12 · falta un campo y no se puede contratar", async () => {
    const w = await mundo();
    for (const campo of CAMPOS) {
      await ponerPerfil(w, { ...PERFIL, [campo]: "" });
      const res = await contratar(w, "inicial");
      expect(res.status, campo).toBe(400);
      expect(await res.text(), campo).toBe(`{"error":"${FALTAN}"}`);
      expect(await cobrosDe(w), campo).toEqual([]);
      expect((await subDe(w)).planProximo, campo).toBeUndefined();
    }
  });

  it("C13 · con el perfil completo se puede contratar", async () => {
    const w = await mundo();
    await ponerPerfil(w, PERFIL);
    const res = await contratar(w, "inicial");
    expect(res.status).toBe(200);
  });

  it("C14 · los datos de facturación van en su lugar del orden de contratar", async () => {
    const w = await mundo();
    const base = structuredClone(await subDe(w));
    const sinEfectos = async (caso: string) => {
      expect(await cobrosDe(w), caso).toEqual([]);
      const s = await subDe(w);
      expect({ estado: s.estado, planId: s.planId }, caso).toEqual({ estado: base.estado, planId: base.planId });
      expect(s.planProximo, caso).toBeUndefined();
      expect(w.fetchEspia, caso).not.toHaveBeenCalled();
    };
    const esperar = async (caso: string, res: Response, status: number, error: string) => {
      expect(res.status, caso).toBe(status);
      expect(await res.text(), caso).toBe(`{"error":"${error}"}`);
      await sinEfectos(caso);
    };
    // (a) un editor
    await esperar("a", await contratar(w, "inicial", w.editor.cookie), 403, "Tu rol no permite esta acción");
    // (b) correo sin confirmar
    await w.store.collection<Ent>("users").update(w.admin.id, (u) => void (u.correoVerificado = false));
    await esperar("b", await contratar(w, "inicial"), 403, "Confirma tu correo para continuar");
    await w.store.collection<Ent>("users").update(w.admin.id, (u) => void (u.correoVerificado = true));
    // (c) plan inexistente
    await esperar("c", await contratar(w, "no_existe"), 400, "El plan no existe");
    // (d) cuenta ya activa: el 400 llega antes que el 409
    await fijarSub(w, { estado: "activa" });
    const d = await contratar(w, "inicial");
    expect(d.status, "d").toBe(400);
    expect(await d.text(), "d").toBe(`{"error":"${FALTAN}"}`);
    expect(await cobrosDe(w), "d").toEqual([]);
    expect((await subDe(w)).planProximo, "d").toBeUndefined();
    await fijarSub(w, { estado: base.estado });
    // (e) 4 personas con un plan de 3: el 400 llega antes que el 409
    await w.store.collection<Ent>("users").insert({ id: "u_cuarto", orgId: w.oid, email: "cuarto@prueba.test", name: "Cuarto", role: "lector", passwordHash: "x", createdAt: new Date(T).toISOString() });
    await esperar("e", await contratar(w, "inicial"), 400, FALTAN);
  });

  it("C15 · ninguna sesión trae el perfil de facturación", async () => {
    const w = await mundo();
    await ponerPerfil(w, PERFIL);
    const sop = await soporte(w);
    const login = await llamar(w.h, "POST", "auth/login", { body: { email: "editor@prueba.test", password: "secreta123" } });
    const respuestas: Response[] = [
      login,
      await llamar(w.h, "GET", "auth/me", { cookie: w.editor.cookie }),
      await llamar(w.h, "GET", "settings", { cookie: w.editor.cookie }),
      await llamar(w.h, "GET", "auth/me", { cookie: w.admin.cookie }),
      await llamar(w.h, "GET", "settings", { cookie: w.admin.cookie }),
      await llamar(w.h, "PATCH", "settings", { cookie: w.admin.cookie, body: { orgName: "Empresa Prueba" } }),
      await llamar(w.h, "GET", "auth/me", { cookie: sop }),
      await llamar(w.h, "GET", "settings", { cookie: sop }),
    ];
    expect(respuestas).toHaveLength(8);
    for (const [i, res] of respuestas.entries()) {
      expect(res.status, `respuesta ${i + 1}`).toBe(200);
      const texto = await res.text();
      for (const dato of ["perfilFacturacion", "Empresa Prueba SpA", "pagos@prueba.test"]) expect(texto.includes(dato), `respuesta ${i + 1} · ${dato}`).toBe(false);
    }
    expect((await orgReg(w))!.perfilFacturacion).toEqual(PERFIL); // gemelo de presencia: el dato sigue guardado
  });

  it("C16 · aceptar una invitación no entrega el perfil", async () => {
    const w = await mundo();
    await ponerPerfil(w, PERFIL);
    const inv = await llamar(w.h, "POST", "team", { cookie: w.admin.cookie, body: { email: "invitado@prueba.test", role: "lector" } });
    expect(inv.status).toBe(201);
    let token = "";
    for (let i = 0; i < 100 && !token; i++) {
      const m = (w.enviar.mock.calls as Array<[{ para: string; texto: string }]>).map(([x]) => x).find((x) => x.para === "invitado@prueba.test");
      token = m?.texto.match(ENLACE)?.[1] ?? "";
      if (!token) await esperaReal(10);
    }
    expect(token, "el correo de la invitación").not.toBe("");
    const res = await llamar(w.h, "POST", `auth/invitation/${token}/accept`, { body: { name: "Persona Invitada", password: "secreta123" } });
    expect(res.status).toBe(201);
    const texto = await res.text();
    for (const dato of ["perfilFacturacion", "Empresa Prueba SpA", "pagos@prueba.test"]) expect(texto.includes(dato), dato).toBe(false);
  });

  it("C18 · un solo texto y las utilidades de util/chile", async () => {
    const raiz = fileURLToPath(new URL("../src", import.meta.url));
    const rel = (await fs.readdir(raiz, { recursive: true })).map((r) => String(r).split(path.sep).join("/")).filter((r) => r.endsWith(".ts"));
    const textos = new Map<string, string>();
    for (const r of rel) textos.set(r, await fs.readFile(path.join(raiz, r), "utf8"));
    const veces = (literal: string) => [...textos].flatMap(([r, t]) => t.split(literal).slice(1).map(() => r));
    expect(veces(FALTAN)).toEqual(["cuentas/facturacion.ts"]);
    expect(veces(CORREO_MALO)).toEqual(["cuentas/facturacion.ts"]);
    const f = textos.get("cuentas/facturacion.ts");
    expect(f, "cuentas/facturacion.ts existe").toBeTypeOf("string");
    expect(f).toMatch(/import\s*\{[^}]*\bisValidRut\b[^}]*\}\s*from\s*["']\.\.\/util\/chile["']/);
    expect(f).toMatch(/import\s*\{[^}]*\bformatRut\b[^}]*\}\s*from\s*["']\.\.\/util\/chile["']/);
    expect(f).not.toContain("rutCheckDigit");
    expect(f).not.toContain("% 11");
  });
});
