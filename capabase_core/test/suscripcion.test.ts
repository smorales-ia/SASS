/**
 * RF-11 · suscripción y estados (`GET account`). Datos inventados; el correo es un doble de `Correo.enviar`, nunca red.
 * C13, C14 y C15 se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import type { Pack } from "../src/types";

const T = Date.parse("2026-12-01T12:00:00.000Z");
const D = 86_400_000;
const TERMINO = "Tu sesión terminó. Vuelve a entrar.";
const TEXTO_SUSPENDIDA = "Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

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
const enT = (ms: number) => vi.setSystemTime(ms);

interface SubT {
  id: string;
  orgId: string;
  planId: string;
  estado: string;
  pruebaHasta: string;
  periodoInicio: string;
  periodoFin: string;
  suspendidaPor?: string;
}

const carpetas: string[] = [];
async function armar() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "suscripcion-"));
  carpetas.push(tmp);
  const correo = { proveedor: "consola" as const, enviar: async () => undefined };
  const store = new MemoryStore();
  // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
  for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s", correo, sessionDays: 60 });
  await app.whenReady();
  const h = createHandlers(app);

  /** Registra una empresa y deja verificada a su admin (las cuentas nuevas nacen sin verificar) */
  const registrar = async (orgName: string, name: string, email: string, verificada = true) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name, email, password: "secreta123" } });
    const cuerpo = await res.json();
    const cookie = cookieDe(res);
    if (verificada && res.status === 201) {
      await store.collection<any>("users").update(cuerpo.user.id, (u) => {
        u.correoVerificado = true;
      });
    }
    return { res, cookie, uid: cuerpo.user?.id as string, oid: cuerpo.org?.id as string };
  };
  const subs = (oid: string) => store.paraEmpresa(oid).collection<SubT>("suscripciones");
  const unica = async (oid: string) => {
    const lista = await subs(oid).find();
    expect(lista, "la suscripción de la empresa").toHaveLength(1);
    return lista[0];
  };
  const fijar = async (oid: string, cambios: Partial<SubT>) => {
    const s = await unica(oid);
    await subs(oid).update(s.id, (x) => {
      Object.assign(x, cambios);
    });
  };
  const cuenta = async (cookie: string) => {
    const res = await llamar(h, "GET", "account", { cookie });
    return { status: res.status, cuerpo: await res.json() };
  };
  const entrar = async (email: string, password = "secreta456") => {
    const res = await llamar(h, "POST", "auth/login", { body: { email, password } });
    expect(res.status).toBe(200);
    return cookieDe(res);
  };
  const agregar = async (oid: string, id: string, email: string, role: string) => {
    await store.collection<any>("users").insert({ id, orgId: oid, email, name: email.split("@")[0], role, passwordHash: await hashPassword("secreta456"), createdAt: new Date(T).toISOString() } as never);
  };
  return { app, store, h, registrar, subs, unica, fijar, cuenta, entrar, agregar };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  enT(T);
});
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

const ms = (iso: string) => new Date(iso).getTime();

describe("RF-11 · suscripción y estados", () => {
  it("C1 · crear cuenta deja la suscripción en prueba", async () => {
    const m = await armar();
    expect(await m.app.store.collection<SubT>("suscripciones").find()).toEqual([]);
    const ana = await m.registrar("Estudio Prueba", "Ana", "ana@example.com");
    expect(ana.res.status).toBe(201);
    const todas = await m.app.store.collection<SubT>("suscripciones").find();
    expect(todas).toHaveLength(1);
    expect(todas[0].orgId).toBe(ana.oid);
    expect(todas[0].estado).toBe("prueba");
    expect(todas[0].planId).toBe("profesional");
    expect(ms(todas[0].pruebaHasta)).toBe(T + 14 * D);
    expect(ms(todas[0].periodoInicio)).toBe(T);
    expect(ms(todas[0].periodoFin)).toBe(T + 14 * D);
  });

  it("C2 · GET account de una cuenta nueva", async () => {
    const m = await armar();
    const ana = await m.registrar("Estudio Prueba", "Ana", "ana@example.com");
    const { status, cuerpo } = await m.cuenta(ana.cookie);
    expect(status).toBe(200);
    expect(cuerpo.estado).toBe("prueba");
    expect(cuerpo).not.toHaveProperty("motivoSuspension");
    expect(cuerpo.plan.id).toBe("profesional");
    expect(cuerpo.plan.nombre).toBe("Profesional");
    expect(cuerpo.limites).toEqual({ trabajosMes: 150, miembros: 10 });
    expect(cuerpo.uso).toEqual({ trabajosMes: 0, miembros: 1 });
    expect(cuerpo.pruebaDiasRestantes).toBe(14);
    expect(ms(cuerpo.periodoFin)).toBe(T + 14 * D);
    expect(cuerpo.franjas).toEqual([{ tipo: "prueba", texto: "Te quedan 14 días de prueba", accion: { etiqueta: "Elegir plan", href: "/configuracion/plan" } }]);
  });

  it("C3 · días y plan de prueba salen de las variables", async () => {
    vi.stubEnv("CAPABASE_DIAS_PRUEBA", "7");
    vi.stubEnv("CAPABASE_PLAN_PRUEBA", "inicial");
    const m = await armar();
    const ana = await m.registrar("Estudio Prueba", "Ana", "ana@example.com");
    const sub = await m.unica(ana.oid);
    expect(sub.planId).toBe("inicial");
    expect(ms(sub.pruebaHasta)).toBe(T + 7 * D);
    const { cuerpo } = await m.cuenta(ana.cookie);
    expect(cuerpo.limites).toEqual({ trabajosMes: 30, miembros: 3 });
    expect(cuerpo.pruebaDiasRestantes).toBe(7);
    expect(cuerpo.franjas.find((f: { tipo: string }) => f.tipo === "prueba").texto).toBe("Te quedan 7 días de prueba");
  });

  it("C4 · días de prueba restantes", async () => {
    const m = await armar();
    const ana = await m.registrar("Estudio Prueba", "Ana", "ana@example.com");
    // sin cierre por inactividad (RF-52): la misma cookie se usa días después
    await m.store.collection<any>("orgs").update(ana.oid, (o) => void (o.settings = { ...o.settings, inactividadMinutos: 0 }));
    enT(T + 3 * D);
    const a = await m.cuenta(ana.cookie);
    expect(a.status).toBe(200);
    expect(a.cuerpo.pruebaDiasRestantes).toBe(11);
    enT(T + 14 * D + 60_000);
    const b = await m.cuenta(ana.cookie);
    expect(b.status).toBe(200);
    expect(b.cuerpo.pruebaDiasRestantes).toBe(0);
    expect(b.cuerpo.estado).toBe("prueba");
  });

  it("C5 · cuenta activa sin franjas", async () => {
    const m = await armar();
    const ana = await m.registrar("Estudio Prueba", "Ana", "ana@example.com");
    await m.fijar(ana.oid, { estado: "activa", planId: "inicial" });
    const { status, cuerpo } = await m.cuenta(ana.cookie);
    expect(status).toBe(200);
    expect(cuerpo.estado).toBe("activa");
    expect(cuerpo.plan.id).toBe("inicial");
    expect(cuerpo.limites).toEqual({ trabajosMes: 30, miembros: 3 });
    expect(cuerpo).not.toHaveProperty("pruebaDiasRestantes");
    expect(cuerpo.franjas).toEqual([]);
  });

  it("C6 · franja de pago pendiente", async () => {
    const m = await armar();
    const ana = await m.registrar("Estudio Prueba", "Ana", "ana@example.com");
    await m.fijar(ana.oid, { estado: "pago_pendiente" });
    const { cuerpo } = await m.cuenta(ana.cookie);
    expect(cuerpo.estado).toBe("pago_pendiente");
    expect(cuerpo.franjas).toEqual([{ tipo: "pago_pendiente", texto: "No pudimos cobrar tu plan", accion: { etiqueta: "Actualizar medio de pago", href: "/configuracion/plan" } }]);
  });

  it("C7 · cuenta suspendida con su motivo", async () => {
    const m = await armar();
    const ana = await m.registrar("Estudio Prueba", "Ana", "ana@example.com");
    for (const motivo of ["fin_prueba", "impago", "operador", "cancelacion"]) {
      await m.fijar(ana.oid, { estado: "suspendida", suspendidaPor: motivo });
      const { status, cuerpo } = await m.cuenta(ana.cookie);
      expect(status, motivo).toBe(200);
      expect(cuerpo.estado, motivo).toBe("suspendida");
      expect(cuerpo.motivoSuspension, motivo).toBe(motivo);
      expect(cuerpo.franjas, motivo).toHaveLength(1);
      expect(cuerpo.franjas[0].tipo, motivo).toBe("suspendida");
      expect(cuerpo.franjas[0].texto, motivo).toBe(TEXTO_SUSPENDIDA);
    }
  });

  it("C8 · franja de correo sin verificar", async () => {
    const m = await armar();
    const ana = await m.registrar("Estudio Prueba", "Ana", "ana@example.com");
    await m.fijar(ana.oid, { estado: "activa" });
    const poner = (v: boolean | undefined) =>
      m.store.collection<any>("users").update(ana.uid, (u) => {
        if (v === undefined) delete u.correoVerificado;
        else u.correoVerificado = v;
      });

    await poner(false);
    const sin = (await m.cuenta(ana.cookie)).cuerpo;
    expect(sin.franjas).toHaveLength(1);
    expect(sin.franjas[0].tipo).toBe("correo_sin_verificar");
    expect(sin.franjas[0].texto).toBe("Confirma tu correo");

    await poner(true);
    expect((await m.cuenta(ana.cookie)).cuerpo.franjas).toEqual([]);

    await poner(undefined);
    expect((await m.cuenta(ana.cookie)).cuerpo.franjas).toEqual([]);
  });

  it("C9 · uso del mes en hora de Santiago", async () => {
    const m = await armar();
    const ana = await m.registrar("Estudio Prueba", "Ana", "ana@example.com");
    const carla = await m.registrar("Empresa Carla", "Carla", "carla@example.com");
    const job = (oid: string, id: string, createdAt: string) => m.store.paraEmpresa(oid).collection<any>("jobs").insert({ id, orgId: oid, createdAt } as never);
    await job(ana.oid, "job_a1", "2026-11-15T12:00:00.000Z");
    await job(ana.oid, "job_a2", "2026-12-01T02:00:00.000Z");
    await job(ana.oid, "job_a3", "2026-12-01T04:00:00.000Z");
    await job(ana.oid, "job_a4", "2026-12-01T11:00:00.000Z");
    await job(carla.oid, "job_c1", "2026-12-01T10:00:00.000Z");
    const { status, cuerpo } = await m.cuenta(ana.cookie);
    expect(status).toBe(200);
    expect(cuerpo.uso.trabajosMes).toBe(2);
  });

  it("C10 · miembros cuenta personas e invitaciones pendientes", async () => {
    const m = await armar();
    const ana = await m.registrar("Estudio Prueba", "Ana", "ana@example.com");
    await m.agregar(ana.oid, "usr_beto", "beto@example.com", "editor");
    // sin cierre por inactividad (RF-52): la misma cookie se usa días después
    await m.store.collection<any>("orgs").update(ana.oid, (o) => void (o.settings = { ...o.settings, inactividadMinutos: 0 }));
    const inv = await llamar(m.h, "POST", "team", { cookie: ana.cookie, body: { email: "dani@example.com", role: "lector" } });
    expect(inv.status).toBe(201);
    enT(T + D);
    const a = await m.cuenta(ana.cookie);
    expect(a.status).toBe(200);
    expect(a.cuerpo.uso.miembros).toBe(3);
    enT(T + 8 * D);
    const b = await m.cuenta(ana.cookie);
    expect(b.status).toBe(200);
    expect(b.cuerpo.uso.miembros).toBe(2);
  });

  it("C11 · cualquier rol ve su cuenta; sin sesión 401", async () => {
    const m = await armar();
    const ana = await m.registrar("Estudio Prueba", "Ana", "ana@example.com");
    await m.agregar(ana.oid, "usr_beto", "beto@example.com", "editor");
    await m.agregar(ana.oid, "usr_eva", "eva@example.com", "lector");
    const deAna = (await m.cuenta(ana.cookie)).cuerpo;
    expect(deAna.estado).toBe("prueba");
    for (const email of ["beto@example.com", "eva@example.com"]) {
      const cookie = await m.entrar(email);
      const { status, cuerpo } = await m.cuenta(cookie);
      expect(status, email).toBe(200);
      expect(cuerpo.estado, email).toBe(deAna.estado);
      expect(cuerpo.plan.id, email).toBe(deAna.plan.id);
    }
    const sin = await llamar(m.h, "GET", "account");
    expect(sin.status).toBe(401);
    expect(await sin.json()).toEqual({ error: TERMINO });
  });

  it("C12 · una empresa sin suscripción recibe una sola", async () => {
    const m = await armar();
    await m.store.collection<any>("orgs").insert({
      id: "org_antigua",
      name: "Empresa Antigua",
      packId: "demo",
      settings: { language: "es", defaultFormat: "docx", defaultLevel: "equilibrado", notifyByEmail: false, retentionDays: 90 },
      createdAt: new Date(T - 100 * D).toISOString(),
    });
    await m.agregar("org_antigua", "usr_antigua", "admin-antigua@example.com", "admin");
    expect(await m.subs("org_antigua").find()).toEqual([]);
    const cookie = await m.entrar("admin-antigua@example.com");
    const [a, b] = await Promise.all([m.cuenta(cookie), m.cuenta(cookie)]);
    for (const r of [a, b]) {
      expect(r.status).toBe(200);
      expect(r.cuerpo.estado).toBe("prueba");
      expect(r.cuerpo.plan.id).toBe("profesional");
      expect(r.cuerpo.pruebaDiasRestantes).toBe(14);
    }
    const lista = await m.subs("org_antigua").find();
    expect(lista).toHaveLength(1);
    expect(ms(lista[0].pruebaHasta)).toBe(T + 14 * D);
  });

  it("C16 · la baja de la empresa borra su suscripción", async () => {
    const m = await armar();
    const ana = await m.registrar("Estudio Prueba", "Ana", "ana@example.com");
    const carla = await m.registrar("Empresa Carla", "Carla", "carla@example.com");
    const antes = await m.app.store.collection<SubT>("suscripciones").find();
    expect(antes).toHaveLength(2);
    const deCarla = antes.find((s) => s.orgId === carla.oid)!;
    expect(deCarla).toBeDefined();
    const res = await llamar(m.h, "DELETE", "org", { cookie: ana.cookie, body: { confirmacion: "Estudio Prueba" } });
    expect(res.status).toBe(200);
    const despues = await m.app.store.collection<SubT>("suscripciones").find();
    expect(despues).toHaveLength(1);
    expect(despues[0].orgId).toBe(carla.oid);
    expect(despues[0]).toEqual(deCarla);
  });
});
