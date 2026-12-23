/**
 * RF-15 · consola: resumen, lista y detalle de empresas (`GET plataforma/summary`, `plataforma/orgs`, `plataforma/orgs/:id`).
 * Datos inventados; correo y base son dobles (MemoryStore), nunca red. C16, C17, C18 y C19 se miden con comandos
 * (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { hashPassword } from "../src/auth/auth";
import { RUTAS } from "../src/api/rutas";
import type { Store } from "../src/store/store";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

const D = 86_400_000;
const T = Date.parse("2026-12-15T15:00:00.000Z");
const IP = "203.0.113.7";
const M5 = '{"error":"Tu sesión terminó. Vuelve a entrar."}';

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

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; bearer?: string; body?: unknown; ip?: string } = {}) {
  const [camino, consulta] = ruta.split("?");
  const req = new Request(`http://localhost/api/${camino}${consulta ? `?${consulta}` : ""}`, {
    method: metodo,
    headers: {
      "x-forwarded-for": init.ip ?? IP,
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.bearer ? { authorization: `Bearer ${init.bearer}` } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: camino.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const enT = (ms: number) => vi.setSystemTime(ms);
const iso = (ms: number) => new Date(ms).toISOString();

const dirs: string[] = [];
async function construir(store: Store) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "consola-"));
  dirs.push(dir);
  const correo = { proveedor: "consola" as const, enviar: vi.fn(async () => undefined) } as unknown as Correo;
  // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
  if (!(await store.collection<any>("planes").find()).length)
    for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
      await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
  const app = new Capabase({ pack, dataDir: dir, store: store as MemoryStore, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo });
  await app.whenReady();
  return { app, h: createHandlers(app) };
}

const entrarOp = (m: { app: Capabase; h: Handlers }, ip?: string) => entrarComoOperador(m.app, m.h, { email: "operador@plataforma.test", nombre: "Operador Prueba", ip: ip ?? IP });

interface Plataforma {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  ids: Record<string, string>;
  tokens: Record<string, string>;
  cookieAlfa: string;
  cookieOp: string;
  hashes: { alfa: string; beto: string };
}

async function plataforma(): Promise<Plataforma> {
  enT(T);
  const store = new MemoryStore();
  const { app, h } = await construir(store);
  const planes = store.collection<Ent>("planes");
  await planes.update("inicial", (p) => void (p.precioMensual = "19990"));
  await planes.update("profesional", (p) => void (p.precioMensual = "49990"));
  await planes.update("empresa", (p) => void (p.precioMensual = ""));

  const ids: Record<string, string> = {};
  const cookies: Record<string, string> = {};
  const registrar = async (clave: string, nombre: string, email: string, alta: number, estado: string, planId: string, suspendidaPor?: string) => {
    enT(alta);
    const res = await llamar(h, "POST", "auth/register", { body: { orgName: nombre, name: `Admin ${clave}`, email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    ids[clave] = j.org.id;
    cookies[clave] = cookieDe(res);
    const sus = store.paraEmpresa(j.org.id).collection<Ent>("suscripciones");
    const [s] = await sus.find();
    await sus.update(s.id, (x) => {
      x.estado = estado;
      x.planId = planId;
      if (suspendidaPor) x.suspendidaPor = suspendidaPor;
    });
  };
  await registrar("A", "Estudio Alfa", "admin@alfa.test", T - 40 * D, "activa", "profesional");
  await registrar("B", "Estudio Beta", "admin@beta.test", T - 10 * D, "activa", "profesional");
  await registrar("C", "Notaría Gamma", "admin@gamma.test", T - 5 * D, "activa", "inicial");
  await registrar("D", "Oficina Delta", "admin@delta.test", T - 60 * D, "activa", "empresa");
  await registrar("E", "Estudio Épsilon", "admin@epsilon.test", T - 2 * D, "prueba", "profesional");
  await registrar("F", "Corredora Zeta", "admin@zeta.test", T - 90 * D, "pago_pendiente", "inicial");
  await registrar("G", "Taller Eta", "admin@eta.test", T - 31 * D, "suspendida", "inicial", "impago");

  // A: Beto, entrada de Ana, trabajos, perfil, bitácora y avisos
  enT(T);
  const hashBeto = await hashPassword("secreta123");
  await store.collection<Ent>("users").insert({ id: "u_beto", orgId: ids.A, email: "beto@alfa.test", name: "Beto Prueba", role: "editor", passwordHash: hashBeto, createdAt: iso(T - 30 * D) });
  enT(T - D);
  const login = await llamar(h, "POST", "auth/login", { body: { email: "admin@alfa.test", password: "secreta123" } });
  expect(login.status).toBe(200);
  const tokenAlfa = decodeURIComponent(cookieDe(login).split("=").slice(1).join("="));
  enT(T);
  const jobs = store.paraEmpresa(ids.A).collection<Ent>("jobs");
  for (const [id, creado] of [["j1", "2026-12-02T12:00:00.000Z"], ["j2", "2026-12-14T12:00:00.000Z"], ["j3", "2026-12-01T02:00:00.000Z"]]) {
    await jobs.insert({ id, orgId: ids.A, createdBy: "u_beto", name: id, templateId: "t", status: "borrador", params: {}, selections: {}, files: [], fields: {}, issues: [], outputs: [], comparisons: [], steps: [], progress: 0, audit: [], createdAt: creado, updatedAt: creado });
  }
  await store.collection<Ent>("orgs").update(ids.A, (o) => {
    o.perfilFacturacion = { razonSocial: "Estudio Alfa SpA", rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: "pagos@alfa.test" };
  });
  await store.paraEmpresa(ids.A).collection<Ent>("org_audit").insert({ id: "aud_alfa", orgId: ids.A, at: iso(T - 5 * D), by: "admin@alfa.test", action: "evento de prueba alfa" });
  await store.paraEmpresa(ids.B).collection<Ent>("org_audit").insert({ id: "aud_beta", orgId: ids.B, at: iso(T - 5 * D), by: "admin@beta.test", action: "evento de prueba beta" });
  await store.paraEmpresa(ids.A).collection<Ent>("avisos").insert({ id: "av_a", orgId: ids.A, evento: "cuota_80", canal: "correo", estado: "enviado", intentos: 1, asunto: "Asunto de prueba alfa", cuerpo: "Cuerpo de prueba alfa", clave: "clave_a", creado: iso(T - 3 * D) });
  await store.paraEmpresa(ids.B).collection<Ent>("avisos").insert({ id: "av_b", orgId: ids.B, evento: "invitacion", canal: "correo", estado: "fallido", intentos: 1, error: "falla de prueba", asunto: "Asunto de prueba beta", cuerpo: "Cuerpo de prueba beta", clave: "clave_b", creado: iso(T - 4 * D) });

  const cobro = (emp: string, id: string, monto: string, estado: string, fecha: string) =>
    store.paraEmpresa(ids[emp]).collection<Ent>("cobros").insert({ id, orgId: ids[emp], monto, moneda: "CLP", estado, proveedor: "manual", fecha });
  await cobro("A", "c1", "49990", "pagado", "2026-12-03T15:00:00.000Z");
  await cobro("C", "c2", "19990", "pagado", "2026-12-01T02:00:00.000Z");
  await cobro("B", "c3", "49990", "pendiente", "2026-12-05T15:00:00.000Z");
  await cobro("C", "c4", "19990", "pagado", "2026-12-10");
  await cobro("A", "c5", "49990", "pagado", "2026-11-03T15:00:00.000Z");
  await cobro("F", "c6", "19990", "rechazado", "2026-12-04T15:00:00.000Z");

  enT(T);
  const op = await entrarOp({ app, h });
  const hashAlfa = (await store.collection<Ent>("users").findOne({ email: "admin@alfa.test" }))!.passwordHash as string;
  return { app, h, store, ids, tokens: { alfa: tokenAlfa }, cookieAlfa: cookies.A, cookieOp: op.cookie, hashes: { alfa: hashAlfa, beto: hashBeto } };
}

const getOp = async (p: Plataforma, ruta: string, init: { cookie?: string; ip?: string } = {}) => {
  const res = await llamar(p.h, "GET", ruta, { cookie: init.cookie ?? p.cookieOp, ip: init.ip });
  return { status: res.status, texto: await res.clone().text(), json: await res.json().catch(() => ({})) as Reg };
};
const nombres = (j: Reg) => (j.items as Reg[]).map((i) => i.nombre);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  enT(T);
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-15 · consola de empresas", () => {
  it("C1 · resumen de la plataforma", async () => {
    const p = await plataforma();
    const r = await getOp(p, "plataforma/summary");
    expect(r.status).toBe(200);
    // #64 RF-49: el resumen suma `respaldo`; se compara por campos (RO-99)
    expect(r.json).toMatchObject({ porEstado: { prueba: 1, activa: 4, pago_pendiente: 1, suspendida: 1 }, altas30: 3, ingresoMensual: "119970", cobrosMes: "69980" });
  });

  it("C2 · las sumas son exactas", async () => {
    enT(T);
    const store = new MemoryStore();
    const { app, h } = await construir(store);
    const planes = store.collection<Ent>("planes");
    await planes.update("profesional", (p) => void (p.precioMensual = "9007199254740993"));
    await planes.update("inicial", (p) => void (p.precioMensual = "2"));
    const ids: string[] = [];
    for (const [i, plan] of ["profesional", "inicial"].entries()) {
      const res = await llamar(h, "POST", "auth/register", { body: { orgName: `Empresa ${i}`, name: "Admin", email: `a${i}@prueba.test`, password: "secreta123" } });
      const j = await res.json();
      ids.push(j.org.id);
      const sus = store.paraEmpresa(j.org.id).collection<Ent>("suscripciones");
      const [s] = await sus.find();
      await sus.update(s.id, (x) => void Object.assign(x, { estado: "activa", planId: plan }));
    }
    await store.paraEmpresa(ids[0]).collection<Ent>("cobros").insert({ id: "k1", orgId: ids[0], monto: "9007199254740993", moneda: "CLP", estado: "pagado", proveedor: "manual", fecha: "2026-12-10" });
    await store.paraEmpresa(ids[1]).collection<Ent>("cobros").insert({ id: "k2", orgId: ids[1], monto: "2", moneda: "CLP", estado: "pagado", proveedor: "manual", fecha: "2026-12-10" });
    const op = await entrarOp({ app, h });
    const res = await llamar(h, "GET", "plataforma/summary", { cookie: op.cookie });
    expect(res.status).toBe(200);
    const j = await res.json();
    expect(j.ingresoMensual === "9007199254740995").toBe(true);
    expect(j.cobrosMes === "9007199254740995").toBe(true);
  });

  it("C3 · sin empresas", async () => {
    enT(T);
    const m = await construir(new MemoryStore());
    const op = await entrarOp(m);
    const r1 = await llamar(m.h, "GET", "plataforma/summary", { cookie: op.cookie });
    expect(r1.status).toBe(200);
    expect(await r1.json()).toMatchObject({ porEstado: { prueba: 0, activa: 0, pago_pendiente: 0, suspendida: 0 }, altas30: 0, ingresoMensual: "0", cobrosMes: "0" });
    const r2 = await llamar(m.h, "GET", "plataforma/orgs", { cookie: op.cookie });
    expect(r2.status).toBe(200);
    expect(await r2.json()).toEqual({ items: [] });
  });

  it("C4 · lista de empresas con sus columnas", async () => {
    const p = await plataforma();
    const r = await getOp(p, "plataforma/orgs");
    expect(r.status).toBe(200);
    expect(nombres(r.json)).toEqual(["Estudio Épsilon", "Notaría Gamma", "Estudio Beta", "Taller Eta", "Estudio Alfa", "Oficina Delta", "Corredora Zeta"]);
    const items = r.json.items as Reg[];
    expect(items.find((i) => i.nombre === "Estudio Alfa")).toEqual({
      id: p.ids.A,
      nombre: "Estudio Alfa",
      plan: "Profesional",
      estado: "activa",
      trabajosMes: 2,
      limiteTrabajos: 150,
      miembros: 2,
      ultimoIngreso: iso(T - D),
      alta: iso(T - 40 * D),
    });
    const d = items.find((i) => i.nombre === "Oficina Delta")!;
    expect("ultimoIngreso" in d).toBe(false);
    expect(d.plan).toBe("Empresa");
    expect(d.limiteTrabajos).toBe(1000);
  });

  it("C5 · búsqueda y filtros", async () => {
    const p = await plataforma();
    const casos: Array<[string, string[]]> = [
      ["?estado=activa", ["Notaría Gamma", "Estudio Beta", "Estudio Alfa", "Oficina Delta"]],
      ["?plan=inicial", ["Notaría Gamma", "Taller Eta", "Corredora Zeta"]],
      ["?estado=activa&plan=inicial", ["Notaría Gamma"]],
      ["?q=estudio", ["Estudio Épsilon", "Estudio Beta", "Estudio Alfa"]],
      ["?q=EPSILON", ["Estudio Épsilon"]],
      ["?q=gamma&estado=suspendida", []],
      ["?estado=otro", []],
    ];
    for (const [consulta, esperado] of casos) {
      const r = await getOp(p, `plataforma/orgs${consulta}`);
      expect(r.status, consulta).toBe(200);
      expect(nombres(r.json), consulta).toEqual(esperado);
    }
  });

  it("C6 · detalle de una empresa", async () => {
    const p = await plataforma();
    const r = await getOp(p, `plataforma/orgs/${p.ids.A}`);
    expect(r.status).toBe(200);
    const j = r.json;
    expect(j.empresa).toEqual({ id: p.ids.A, nombre: "Estudio Alfa", alta: iso(T - 40 * D) });
    expect(j.suscripcion).toMatchObject({ estado: "activa", planId: "profesional" });
    expect(j.plan.nombre).toBe("Profesional");
    expect(j.perfilFacturacion).toEqual({ razonSocial: "Estudio Alfa SpA", rut: "11.111.111-1", giro: "Servicios de prueba", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: "pagos@alfa.test" });
    expect(j.uso).toEqual({ trabajosMes: 2, miembros: 2 });
    expect(j.limites).toEqual({ trabajosMes: 150, miembros: 10 });
    expect((j.miembros as Reg[]).map((m) => m.email).sort()).toEqual(["admin@alfa.test", "beto@alfa.test"]);
    expect((j.cobros as Reg[]).map((c) => c.id)).toEqual(["c1", "c5"]);
    expect(j.cobros[0].monto === "49990").toBe(true);
    const av = (j.avisos as Reg[]).find((a) => a.id === "av_a");
    expect(av).toMatchObject({ evento: "cuota_80", canal: "correo", estado: "enviado", intentos: 1 });
    const acciones = (j.bitacora as Reg[]).map((e) => e.action);
    expect(acciones).toContain("evento de prueba alfa");
    expect(acciones).toContain("organización creada");
  });

  it("C7 · el detalle no mezcla empresas", async () => {
    const p = await plataforma();
    const a = await getOp(p, `plataforma/orgs/${p.ids.A}`);
    expect(a.status).toBe(200);
    for (const ajeno of [p.ids.B, "Estudio Beta", "admin@beta.test", '"c3"', '"av_b"', "evento de prueba beta"]) expect(a.texto).not.toContain(ajeno);
    const d = await getOp(p, `plataforma/orgs/${p.ids.D}`);
    expect(d.status).toBe(200);
    expect(d.json.perfilFacturacion).toBeNull();
    expect(d.json.cobros).toEqual([]);
    expect(d.json.miembros).toHaveLength(1);
    expect(d.json.miembros[0].email).toBe("admin@delta.test");
    expect("ultimoIngreso" in d.json.miembros[0]).toBe(false);
  });

  it("C8 · sin datos sensibles", async () => {
    const p = await plataforma();
    const r = await getOp(p, `plataforma/orgs/${p.ids.A}`);
    expect(r.status).toBe(200);
    for (const m of r.json.miembros as Reg[]) for (const k of Object.keys(m)) expect(["email", "id", "nombre", "rol", "ultimoIngreso"]).toContain(k);
    for (const a of r.json.avisos as Reg[]) for (const k of Object.keys(a)) expect(["canal", "error", "estado", "evento", "fecha", "id", "intentos"]).toContain(k);
    for (const prohibido of ["passwordHash", p.hashes.alfa, p.hashes.beto, "Asunto de prueba alfa", "Cuerpo de prueba alfa"]) expect(r.texto).not.toContain(prohibido);
  });

  it("C9 · bitácora y avisos, los 100 más recientes", async () => {
    const p = await plataforma();
    const audit = p.store.paraEmpresa(p.ids.B).collection<Ent>("org_audit");
    const avisos = p.store.paraEmpresa(p.ids.B).collection<Ent>("avisos");
    for (let k = 1; k <= 105; k++) {
      await audit.insert({ id: `aud_k${k}`, orgId: p.ids.B, at: iso(T - 1000 * k), by: "admin@beta.test", action: `evento ${k}` });
      await avisos.insert({ id: `av_k${k}`, orgId: p.ids.B, uid: "u_x", evento: "cuota_80", canal: "app", estado: "enviado", intentos: 0, asunto: "a", cuerpo: "c", clave: `clave_k${k}`, creado: iso(T - 1000 * k) });
    }
    const r = await getOp(p, `plataforma/orgs/${p.ids.B}`);
    expect(r.status).toBe(200);
    expect(r.json.bitacora).toHaveLength(100);
    expect(r.json.bitacora[0]).toMatchObject({ action: "evento 1" });
    expect(r.json.avisos).toHaveLength(100);
    expect(r.json.avisos[0].fecha).toBe(iso(T - 1000));
  });

  it("C10 · empresa inexistente responde 404", async () => {
    const p = await plataforma();
    const r = await getOp(p, "plataforma/orgs/org_no_existe");
    expect(r.status).toBe(404);
    expect(r.texto).toBe('{"error":"La organización no existe"}');
  });

  it("C11 · sin sesión de operador responde 401", async () => {
    const p = await plataforma();
    const rutas = ["plataforma/summary", "plataforma/orgs", `plataforma/orgs/${p.ids.B}`];
    for (const ruta of rutas) {
      for (const init of [{}, { cookie: p.cookieAlfa }, { bearer: p.tokens.alfa }]) {
        const res = await llamar(p.h, "GET", ruta, init);
        const texto = await res.text();
        expect(res.status, `${ruta} ${Object.keys(init)}`).toBe(401);
        expect(texto).toBe(M5);
        for (const filtrado of ["Estudio Beta", "Notaría Gamma", "porEstado"]) expect(texto).not.toContain(filtrado);
      }
    }
  });

  it("C12 · empresa sin suscripción se ve con la de RF-11", async () => {
    enT(T);
    const store = new MemoryStore();
    const m = await construir(store);
    await store.collection<Ent>("orgs").insert({
      id: "org_antigua",
      name: "Empresa Antigua",
      packId: "demo",
      settings: { language: "es", defaultFormat: "docx", defaultLevel: "estandar", notifyByEmail: true, retentionDays: 0 },
      createdAt: iso(T - 100 * D),
    });
    const op = await entrarOp(m);
    for (let i = 0; i < 2; i++) {
      const res = await llamar(m.h, "GET", "plataforma/summary", { cookie: op.cookie });
      expect(res.status).toBe(200);
      expect((await res.json()).porEstado.prueba).toBe(1);
    }
    const subs = await store.paraEmpresa("org_antigua").collection<Ent>("suscripciones").find();
    expect(subs).toHaveLength(1);
    expect(subs[0].estado).toBe("prueba");
  });

  it("C13 · la consola solo lee", async () => {
    const p = await plataforma();
    const foto = async () => {
      const f: Record<string, unknown> = { orgs: await p.store.collection("orgs").find(), users: await p.store.collection("users").find() };
      for (const id of Object.values(p.ids)) for (const c of ["jobs", "suscripciones", "cobros", "avisos", "org_audit"]) f[`${id}/${c}`] = await p.store.paraEmpresa(id).collection<Ent>(c).find();
      return structuredClone(f);
    };
    const antes = await foto();
    const rutas = ["plataforma/summary", "plataforma/orgs?q=estudio", ...Object.values(p.ids).map((id) => `plataforma/orgs/${id}`)];
    for (const ruta of rutas) expect((await getOp(p, ruta)).status, ruta).toBe(200);
    expect(await foto()).toEqual(antes);
  });

  it("C14 · un error inesperado responde el 500 genérico", async () => {
    enT(T);
    const base = new MemoryStore();
    let romper = false;
    const rompible = {
      collection(name: string) {
        const c = base.collection<Ent>(name);
        if (name !== "orgs") return c;
        return {
          get: (id: string) => c.get(id),
          find: (...a: unknown[]) => (romper ? Promise.reject(new Error("fallo de prueba")) : (c.find as (...x: unknown[]) => Promise<Reg[]>)(...a)),
          findOne: (...a: unknown[]) => (romper ? Promise.reject(new Error("fallo de prueba")) : (c.findOne as (...x: unknown[]) => Promise<Reg | undefined>)(...a)),
          insert: (i: Ent) => c.insert(i),
          update: (id: string, f: (x: Ent) => Ent | void) => c.update(id, f),
          remove: (id: string) => c.remove(id),
        };
      },
      paraEmpresa: (id: string) => base.paraEmpresa(id),
    } as unknown as Store;
    const m = await construir(rompible);
    const op = await entrarOp(m);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    romper = true;
    const res = await llamar(m.h, "GET", "plataforma/summary", { cookie: op.cookie });
    const texto = await res.text();
    expect(res.status).toBe(500);
    expect(texto).toBe('{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}');
    expect(texto).not.toContain("fallo de prueba");
  });

  it("C15 · las tres rutas están en RUTAS con la marca de operador", () => {
    for (const patron of ["plataforma/summary", "plataforma/orgs", "plataforma/orgs/:id"]) {
      const con = RUTAS.filter((r) => r.patron === patron);
      expect(con, patron).toHaveLength(1);
      expect(con[0]).toMatchObject({ metodo: "GET", operador: true, sesion: true });
    }
  });

  it("C20 · desde una IP no permitida responde 404", async () => {
    vi.stubEnv("CAPABASE_OPERADOR_IPS", IP);
    const p = await plataforma();
    const rutas = ["plataforma/summary", "plataforma/orgs", `plataforma/orgs/${p.ids.A}`];
    for (const ruta of rutas) {
      const fuera = await getOp(p, ruta, { ip: "192.0.2.1" });
      expect(fuera.status, ruta).toBe(404);
      expect(fuera.texto).toBe('{"error":"Ruta no encontrada"}');
      expect(fuera.texto).not.toContain("Estudio Alfa");
      expect(fuera.texto).not.toContain("porEstado");
    }
    for (const ruta of rutas) expect((await getOp(p, ruta, { ip: IP })).status, ruta).toBe(200);
  });

  it("C21 · los cobros de una empresa dada de baja siguen en cobros del mes", async () => {
    enT(T - 3 * D);
    const store = new MemoryStore();
    const m = await construir(store);
    const reg = async (nombre: string, email: string) => {
      const res = await llamar(m.h, "POST", "auth/register", { body: { orgName: nombre, name: "Admin", email, password: "secreta123" } });
      expect(res.status).toBe(201);
      return (await res.json()).org.id as string;
    };
    const idH = await reg("Estudio Baja", "admin@baja.test");
    const idK = await reg("Estudio Queda", "admin@queda.test");
    await store.paraEmpresa(idH).collection<Ent>("cobros").insert({ id: "c7", orgId: idH, monto: "19990", moneda: "CLP", estado: "pagado", proveedor: "manual", fecha: "2026-12-10" });
    await store.paraEmpresa(idK).collection<Ent>("cobros").insert({ id: "c8", orgId: idK, monto: "49990", moneda: "CLP", estado: "pagado", proveedor: "manual", fecha: "2026-12-11" });
    enT(T);
    const login = await llamar(m.h, "POST", "auth/login", { body: { email: "admin@baja.test", password: "secreta123" } });
    expect(login.status).toBe(200);
    const token = decodeURIComponent(cookieDe(login).split("=").slice(1).join("="));
    const baja = await llamar(m.h, "DELETE", "org", { bearer: token, body: { confirmacion: "Estudio Baja" } });
    expect(baja.status).toBe(200);
    const op = await entrarOp(m);
    const resumen = await llamar(m.h, "GET", "plataforma/summary", { cookie: op.cookie });
    expect(resumen.status).toBe(200);
    expect(await resumen.json()).toMatchObject({ porEstado: { prueba: 1, activa: 0, pago_pendiente: 0, suspendida: 0 }, altas30: 1, ingresoMensual: "0", cobrosMes: "69980" });
    const lista = await llamar(m.h, "GET", "plataforma/orgs", { cookie: op.cookie });
    expect(((await lista.json()).items as Reg[]).map((i) => i.nombre)).toEqual(["Estudio Queda"]);
    const detalle = await llamar(m.h, "GET", `plataforma/orgs/${idH}`, { cookie: op.cookie });
    expect(detalle.status).toBe(404);
    expect(await detalle.text()).toBe('{"error":"La organización no existe"}');
  });
});

describe("#64 RF-49 · el respaldo en el resumen", () => {
  it("RF-49 · C10 · el resumen trae el último respaldo", async () => {
    enT(Date.parse("2026-12-11T15:00:00.000Z"));
    const store = new MemoryStore();
    const m = await construir(store);
    // fuera lo que dejaron las diarias del arranque: el respaldo lo hace la tarea en esta prueba
    await m.app.storage.remove("respaldos");
    await store.collection("tareas_corridas").remove("respaldo:2026-12-11");
    await m.app.tareas.correr(new Date());
    const op = await entrarOp(m);
    const resumen = async () => {
      const res = await llamar(m.h, "GET", "plataforma/summary", { cookie: op.cookie });
      expect(res.status).toBe(200);
      return (await res.json()) as Reg;
    };

    const con = await resumen();
    const [archivo] = await m.app.storage.list("respaldos");
    expect(con.respaldo?.ultimo?.archivo).toBe("respaldo-2026-12-11.json.gz");
    expect(con.respaldo.ultimo.bytes).toBe(archivo!.size);
    expect(new Date(con.respaldo.ultimo.fecha).toISOString()).toBe(con.respaldo.ultimo.fecha);
    expect(con.respaldo.atrasado).toBe(false);

    await m.app.storage.remove("respaldos");
    const sin = await resumen();
    expect(sin.respaldo).toEqual({ ultimo: null, atrasado: true });
    const { respaldo: _a, ...demasCon } = con;
    const { respaldo: _b, ...demasSin } = sin;
    expect(demasSin).toEqual(demasCon);
    expect(Object.keys(demasSin).sort()).toEqual(["altas30", "cobrosMes", "ingresoMensual", "porEstado"]);
  });
});
