/**
 * RF-33 · secuencia de bienvenida: el aviso `bienvenida` al crear la cuenta, las tareas diarias `bienvenida` y `prueba`
 * (`bienvenida/secuencia.ts`), `avisos.emitir` a un admin con `datos.uid` y «1 día» en `armarTexto`. Datos inventados;
 * la base es un MemoryStore, el correo un doble que guarda cada envío, el reloj se fija con `vi.setSystemTime` (solo
 * `Date`) y nunca hay red. C26 (suite completa y conteo de casos quitados) se mide con comandos (ver 02-pruebas.md).
 *
 * Forma que fija esta prueba (la spec la deja a la implementación): `bienvenida/secuencia.ts` exporta
 * `tareaBienvenida(deps, ahora: Date)` y `tareaPrueba(deps, ahora: Date)`, con `deps = { store, avisos, suscripciones }`;
 * `tareaPrueba` devuelve `{ suspendidas }`. El módulo no existe aún: se importa al usarlo, así cada caso falla por su
 * propia aserción.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { Suscripciones } from "../src/plataforma/suscripciones";
import { TEXTOS_AVISOS, armarTexto } from "../src/avisos/textos";
import type { Pack } from "../src/types";
import { correoCon } from "./ayudantes/correos";

const INICIO = "2026-12-01T12:00:00.000Z";
const SECRETO = "cron-prueba-0000-0000";
const URL_APP = "https://app.prueba.test";
const BIENVENIDA = `${URL_APP}/bienvenida`;
const PLAN = `${URL_APP}/configuracion/plan`;
const ASUNTO_REC = "Tu primer documento en Producto Prueba";
const ASUNTO_BIENVENIDA = "Tu cuenta en Producto Prueba está lista";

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
interface Mensaje {
  para: string;
  asunto: string;
  texto: string;
  html: string;
}
interface Deps {
  store: MemoryStore;
  avisos: Capabase["avisos"];
  suscripciones: Suscripciones;
}
interface Secuencia {
  tareaBienvenida: (deps: Deps, ahora: Date) => Promise<unknown>;
  tareaPrueba: (deps: Deps, ahora: Date) => Promise<{ suspendidas: number }>;
}

const RUTA_SECUENCIA = fileURLToPath(new URL("../src/bienvenida/secuencia", import.meta.url));
const cargarSecuencia = async () => (await import(/* @vite-ignore */ RUTA_SECUENCIA)) as Secuencia;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; bearer?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: {
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.bearer !== undefined ? { authorization: `Bearer ${init.bearer}` } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const enT = (iso: string) => vi.setSystemTime(Date.parse(iso));
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));

const dirs: string[] = [];

async function mundo() {
  enT(INICIO);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "secuencia-"));
  dirs.push(dir);
  const enviados: Mensaje[] = [];
  const correo = {
    proveedor: "consola" as const,
    enviar: async (m: Mensaje) => {
      enviados.push(m);
    },
  };
  const store = new MemoryStore();
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, sessionDays: 400, demo: false } as never);
  await app.whenReady();
  const h = createHandlers(app);
  const deps = (): Deps => ({ store, avisos: app.avisos, suscripciones: new Suscripciones(store) });

  /** Registra con `POST auth/register` (en el reloj de ese momento) y espera a que el correo del registro termine de salir */
  const registrar = async (orgName: string, name: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name, email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await esperaReal(40);
    return { cookie: cookieDe(res), uid: j.user.id as string, oid: j.org.id as string };
  };
  const agregar = (oid: string, id: string, email: string, name: string, role: string) =>
    store.collection<Ent>("users").insert({ id, orgId: oid, email, name, role, passwordHash: "x", createdAt: INICIO } as never);
  const avisos = (oid: string) => store.paraEmpresa(oid).collection<Ent>("avisos").find();
  const deEvento = async (oid: string, evento: string) => (await avisos(oid)).filter((a) => a.evento === evento);
  const sub = (oid: string) => store.paraEmpresa(oid).collection<Ent>("suscripciones");
  const fijarSub = (oid: string, cambios: Record<string, unknown>) =>
    sub(oid).update(`sus_${oid}`, (s) => {
      for (const [k, v] of Object.entries(cambios)) {
        if (v === undefined) delete s[k];
        else s[k] = v;
      }
    });
  const leerSub = async (oid: string) => (await sub(oid).get(`sus_${oid}`))!;
  const org = (oid: string) => store.collection<Ent>("orgs").get(oid);
  const trabajo = (oid: string, id: string, status: string, outputs: unknown[]) =>
    store.paraEmpresa(oid).collection<Ent>("jobs").insert({ id, orgId: oid, createdBy: "u_x", name: "Trabajo Prueba", templateId: "t", status, outputs, files: [], createdAt: INICIO, updatedAt: INICIO } as never);
  const mails = (asunto: string) => enviados.filter((e) => e.asunto === asunto);
  const bienvenida = async (iso: string) => {
    const { tareaBienvenida } = await cargarSecuencia();
    enT(iso);
    return tareaBienvenida(deps(), new Date(iso));
  };
  const prueba = async (iso: string) => {
    const { tareaPrueba } = await cargarSecuencia();
    enT(iso);
    return tareaPrueba(deps(), new Date(iso));
  };
  return { app, h, store, enviados, registrar, agregar, avisos, deEvento, fijarSub, leerSub, sub, org, trabajo, mails, bienvenida, prueba, deps };
}
type Mundo = Awaited<ReturnType<typeof mundo>>;

/** A «Empresa Prueba» con Ana (admin) y Beto (editor) */
async function empresaA(m: Mundo) {
  const A = await m.registrar("Empresa Prueba", "Ana Prueba", "ana@prueba.test");
  await m.agregar(A.oid, "usr_beto", "beto@prueba.test", "Beto Prueba", "editor");
  return A;
}
/** Otra empresa «Otra Empresa» con su admin, creada en el reloj actual */
const empresaB = (m: Mundo) => m.registrar("Otra Empresa", "Admin Otra", "admin@otra.test");

const canales = (regs: Ent[]) => regs.map((r) => r.canal).sort();
const uids = (regs: Ent[]) => [...new Set(regs.map((r) => r.uid))];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubEnv("CAPABASE_APP_URL", URL_APP);
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
  vi.stubEnv("CAPABASE_PLAN_PRUEBA", "");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_COBRO", "");
  vi.stubEnv("CAPABASE_CRON_SECRET", "");
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-33 · al crear la cuenta", () => {
  it("C1 · crear la cuenta emite bienvenida", async () => {
    const m = await mundo();
    const A = await m.registrar("Empresa Prueba", "Ana Prueba", "ana@prueba.test");
    const regs = await m.deEvento(A.oid, "bienvenida");
    expect(regs).toHaveLength(2);
    expect(canales(regs)).toEqual(["app", "correo"]);
    for (const r of regs) {
      expect(r.uid).toBe(A.uid);
      expect(r.asunto).toBe(ASUNTO_BIENVENIDA);
      expect(r.cuerpo).toBe(`Hola Ana Prueba. Creaste la cuenta de Empresa Prueba. Tienes 14 días de prueba con todas las funciones. Te dejamos los primeros pasos en ${BIENVENIDA}.`);
    }
    expect(m.enviados.map((e) => [e.para, e.asunto])).toEqual([
      ["ana@prueba.test", "Confirma tu correo"],
      ["ana@prueba.test", ASUNTO_BIENVENIDA],
    ]);
    const bienvenida = correoCon(m.enviados, { asunto: ASUNTO_BIENVENIDA, para: "ana@prueba.test" });
    expect(bienvenida.html).toContain(`href="${BIENVENIDA}"`);
    expect(bienvenida.html).toContain("Abrir Producto Prueba");
  });

  it("C2 · los días de la bienvenida salen de CAPABASE_DIAS_PRUEBA", async () => {
    vi.stubEnv("CAPABASE_DIAS_PRUEBA", "7");
    const m = await mundo();
    const A = await m.registrar("Empresa Prueba", "Ana Prueba", "ana@prueba.test");
    const app = (await m.deEvento(A.oid, "bienvenida")).find((r) => r.canal === "app");
    expect(app, "hay un aviso bienvenida de canal app").toBeDefined();
    expect(app!.cuerpo).toContain("Tienes 7 días de prueba con todas las funciones.");
  });

  it("C3 · con un día de prueba dice 1 día", async () => {
    vi.stubEnv("CAPABASE_DIAS_PRUEBA", "1");
    const m = await mundo();
    const A = await m.registrar("Empresa Prueba", "Ana Prueba", "ana@prueba.test");
    const app = (await m.deEvento(A.oid, "bienvenida")).find((r) => r.canal === "app");
    expect(app, "hay un aviso bienvenida de canal app").toBeDefined();
    expect(app!.cuerpo).toContain("Tienes 1 día de prueba con todas las funciones.");
    expect(app!.cuerpo).not.toContain("1 días");
  });

  it("C4 · un error del aviso no impide crear la cuenta", async () => {
    const m = await mundo();
    const real = m.app.avisos.emitir.bind(m.app.avisos);
    const emitir = vi.spyOn(m.app.avisos, "emitir").mockImplementation(async (evento: string, datos: Parameters<typeof real>[1]) => {
      if (evento === "bienvenida") throw new Error("falla de prueba");
      return real(evento, datos);
    });
    const consola = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = await llamar(m.h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Ana Prueba", email: "ana@prueba.test", password: "secreta123" } });
    expect(res.status).toBe(201);
    const cookie = cookieDe(res);
    expect(cookie).not.toBe("");
    expect(emitir.mock.calls.some((c) => c[0] === "bienvenida"), "register intentó emitir bienvenida").toBe(true);
    expect((await llamar(m.h, "GET", "auth/me", { cookie })).status).toBe(200);
    expect(consola.mock.calls.length).toBeGreaterThanOrEqual(1);
    const texto = consola.mock.calls.flat().map((a) => (a instanceof Error ? `${a.message} ${a.stack ?? ""}` : String(a))).join(" ");
    expect(texto).not.toContain("ana@prueba.test");
  });
});

describe("RF-33 · tarea bienvenida", () => {
  it("C5 · recordatorio del día 3 a los admins", async () => {
    const m = await mundo();
    const A = await empresaA(m);
    await m.bienvenida("2026-12-04T11:59:59.000Z");
    expect(await m.deEvento(A.oid, "bienvenida_recordatorio")).toHaveLength(0);
    await m.bienvenida("2026-12-04T12:00:00.000Z");
    const regs = await m.deEvento(A.oid, "bienvenida_recordatorio");
    expect(regs).toHaveLength(2);
    expect(canales(regs)).toEqual(["app", "correo"]);
    expect(uids(regs)).toEqual([A.uid]);
    for (const r of regs) {
      expect(r.asunto).toBe(ASUNTO_REC);
      expect(r.cuerpo).toBe(`Hola Ana Prueba. Aún no generas tu primer documento. Puedes probar con un documento de muestra en ${BIENVENIDA}.`);
    }
  });

  it("C6 · cada admin recibe el recordatorio con su nombre", async () => {
    const m = await mundo();
    const A = await empresaA(m);
    await m.agregar(A.oid, "usr_carla", "carla@prueba.test", "Carla Prueba", "admin");
    await m.bienvenida("2026-12-04T12:00:00.000Z");
    const regs = await m.deEvento(A.oid, "bienvenida_recordatorio");
    expect(regs).toHaveLength(4);
    const deAna = regs.filter((r) => r.uid === A.uid);
    const deCarla = regs.filter((r) => r.uid === "usr_carla");
    expect(deAna).toHaveLength(2);
    expect(deCarla).toHaveLength(2);
    for (const r of deAna) expect(r.cuerpo.startsWith("Hola Ana Prueba.")).toBe(true);
    for (const r of deCarla) expect(r.cuerpo.startsWith("Hola Carla Prueba.")).toBe(true);
    const mails = m.mails(ASUNTO_REC);
    expect(mails.map((x) => x.para).sort()).toEqual(["ana@prueba.test", "carla@prueba.test"]);
    expect(mails.find((x) => x.para === "ana@prueba.test")!.texto.startsWith("Hola Ana Prueba.")).toBe(true);
    expect(mails.find((x) => x.para === "carla@prueba.test")!.texto.startsWith("Hola Carla Prueba.")).toBe(true);
  });

  it("C7 · el recordatorio sale una sola vez", async () => {
    const m = await mundo();
    const A = await empresaA(m);
    await m.bienvenida("2026-12-04T12:00:00.000Z");
    expect(await m.deEvento(A.oid, "bienvenida_recordatorio")).toHaveLength(2); // gemelo de presencia: la primera vez sale
    expect(m.mails(ASUNTO_REC)).toHaveLength(1);
    for (const t of ["2026-12-04T12:00:00.000Z", "2026-12-05T06:00:00.000Z", "2026-12-07T12:00:00.000Z"]) await m.bienvenida(t);
    expect(await m.deEvento(A.oid, "bienvenida_recordatorio")).toHaveLength(2);
    expect(m.mails(ASUNTO_REC)).toHaveLength(1);
  });

  it("C8 · si la tarea no corrió el día 3, sale en la siguiente", async () => {
    const m = await mundo();
    const A = await empresaA(m);
    await m.bienvenida("2026-12-05T12:00:00.000Z");
    const regs = await m.deEvento(A.oid, "bienvenida_recordatorio");
    expect(regs).toHaveLength(2);
    expect(uids(regs)).toEqual([A.uid]);
  });

  it("C9 · pasados 7 días no hay recordatorio", async () => {
    const m = await mundo();
    const A = await empresaA(m);
    await m.bienvenida("2026-12-08T12:00:00.000Z");
    expect(await m.deEvento(A.oid, "bienvenida_recordatorio")).toHaveLength(0);
    expect(m.mails(ASUNTO_REC)).toHaveLength(0);
  });

  it("C10 · un trabajo con documentos en cualquier estado evita el recordatorio", async () => {
    const m = await mundo();
    const A = await empresaA(m);
    const B = await empresaB(m);
    await m.trabajo(A.oid, "job_a", "pendiente_revision", [{ id: "out_1", templateId: "t" }]);
    await m.trabajo(B.oid, "job_b", "documentos_cargados", []);
    await m.bienvenida("2026-12-04T12:00:00.000Z");
    expect(await m.deEvento(A.oid, "bienvenida_recordatorio")).toHaveLength(0);
    expect(await m.deEvento(B.oid, "bienvenida_recordatorio")).toHaveLength(2);
  });

  it("C11 · la marca de primer trabajo evita el recordatorio", async () => {
    const m = await mundo();
    const A = await empresaA(m);
    const B = await empresaB(m); // sin la marca: el mismo caso sí avisa (gemelo de presencia)
    await m.store.collection<Ent>("orgs").update(A.oid, (o) => void (o.bienvenida = { primerTrabajoHecho: true }));
    await m.bienvenida("2026-12-04T12:00:00.000Z");
    expect(await m.deEvento(A.oid, "bienvenida_recordatorio")).toHaveLength(0);
    expect(await m.deEvento(B.oid, "bienvenida_recordatorio")).toHaveLength(2);
  });

  it("C12 · la tarea deja las marcas de los pasos hechos", async () => {
    const m = await mundo();
    const A = await empresaA(m);
    const B = await empresaB(m);
    await m.trabajo(A.oid, "job_a", "generada", [{ id: "out_1", templateId: "t" }]);
    await m.bienvenida("2026-12-02T12:00:00.000Z");
    const a1 = (await m.org(A.oid))!.bienvenida ?? {};
    expect(a1.equipoHecho).toBe(true);
    expect(a1.primerTrabajoHecho).toBe(true);
    const b1 = (await m.org(B.oid))!.bienvenida ?? {};
    expect(b1.equipoHecho).toBeUndefined();
    expect(b1.primerTrabajoHecho).toBeUndefined();
    await m.store.paraEmpresa(A.oid).collection<Ent>("jobs").remove("job_a");
    await m.store.collection<Ent>("users").remove("usr_beto");
    await m.bienvenida("2026-12-04T12:00:00.000Z");
    const a2 = (await m.org(A.oid))!.bienvenida ?? {};
    expect(a2.equipoHecho).toBe(true);
    expect(a2.primerTrabajoHecho).toBe(true);
    expect(await m.deEvento(A.oid, "bienvenida_recordatorio")).toHaveLength(0);
  });
});

describe("RF-33 · avisos.emitir a un admin y armarTexto", () => {
  it("C13 · un aviso a admins con uid va solo a ese admin", async () => {
    const m = await mundo();
    const A = await empresaA(m);
    await m.agregar(A.oid, "usr_carla", "carla@prueba.test", "Carla Prueba", "admin");
    const B = await empresaB(m);
    const datos = (uid: string, nombre: string) => ({ orgId: A.oid, periodo: "dia3", uid, nombre, enlace: BIENVENIDA });
    await m.app.avisos.emitir("bienvenida_recordatorio", datos("usr_carla", "Carla Prueba"));
    const regs = await m.deEvento(A.oid, "bienvenida_recordatorio");
    expect(regs).toHaveLength(2);
    expect(uids(regs)).toEqual(["usr_carla"]);
    expect(m.mails(ASUNTO_REC).map((x) => x.para)).toEqual(["carla@prueba.test"]);
    await expect(m.app.avisos.emitir("bienvenida_recordatorio", datos("usr_beto", "Beto Prueba"))).rejects.toThrow();
    await expect(m.app.avisos.emitir("bienvenida_recordatorio", datos(B.uid, "Admin Otra"))).rejects.toThrow();
    expect(await m.deEvento(A.oid, "bienvenida_recordatorio")).toHaveLength(2);
    expect(await m.deEvento(B.oid, "bienvenida_recordatorio")).toHaveLength(0);
    expect(m.mails(ASUNTO_REC)).toHaveLength(1);
  });

  it("C14 · un día en singular sin cambiar la plantilla", () => {
    const asunto = (dias: number) => armarTexto(TEXTOS_AVISOS.prueba_por_terminar, { dias, empresa: "Empresa Prueba", producto: "Producto Prueba", fecha: "15 de diciembre de 2026", enlace: PLAN }).asunto;
    expect(asunto(1)).toBe("Tu prueba termina en 1 día");
    expect(asunto(2)).toBe("Tu prueba termina en 2 días");
    expect(asunto(3)).toBe("Tu prueba termina en 3 días");
    expect(TEXTOS_AVISOS.prueba_por_terminar.asunto).toBe("Tu prueba termina en {dias} días");
  });
});

describe("RF-33 · tarea prueba", () => {
  const FIN = "2026-12-15T12:00:00.000Z";
  /** A en `prueba` con fin de prueba `FIN` (el del registro por omisión; se fija igual para no depender de él) */
  async function pruebaA(m: Mundo) {
    const A = await empresaA(m);
    await m.fijarSub(A.oid, { estado: "prueba", pruebaHasta: FIN });
    return A;
  }

  it("C15 · aviso 3 días antes del fin de la prueba", async () => {
    const m = await mundo();
    const A = await pruebaA(m);
    await m.prueba("2026-12-12T11:59:59.000Z");
    expect(await m.deEvento(A.oid, "prueba_por_terminar")).toHaveLength(0);
    const r = await m.prueba("2026-12-12T12:00:00.000Z");
    const regs = await m.deEvento(A.oid, "prueba_por_terminar");
    expect(regs).toHaveLength(2);
    expect(canales(regs)).toEqual(["app", "correo"]);
    expect(uids(regs)).toEqual([A.uid]);
    for (const x of regs) {
      expect(x.asunto).toBe("Tu prueba termina en 3 días");
      expect(x.cuerpo).toBe(`La prueba de Empresa Prueba en Producto Prueba termina el 15 de diciembre de 2026. Para seguir generando documentos, elige un plan en ${PLAN}. Tus datos se conservan.`);
    }
    expect((await m.leerSub(A.oid)).estado).toBe("prueba");
    expect(r).toEqual({ suspendidas: 0 });
  });

  it("C16 · el aviso previo sale una sola vez", async () => {
    const m = await mundo();
    const A = await pruebaA(m);
    await m.prueba("2026-12-12T12:00:00.000Z");
    expect(await m.deEvento(A.oid, "prueba_por_terminar")).toHaveLength(2); // gemelo de presencia
    for (const t of ["2026-12-12T12:00:00.000Z", "2026-12-13T12:00:00.000Z", "2026-12-15T11:59:59.000Z"]) await m.prueba(t);
    expect(await m.deEvento(A.oid, "prueba_por_terminar")).toHaveLength(2);
    expect(await m.deEvento(A.oid, "prueba_terminada")).toHaveLength(0);
    expect((await m.leerSub(A.oid)).estado).toBe("prueba");
  });

  it("C17 · a 20 horas del fin el asunto dice 1 día", async () => {
    const m = await mundo();
    const A = await pruebaA(m);
    await m.prueba("2026-12-14T16:00:00.000Z");
    const regs = await m.deEvento(A.oid, "prueba_por_terminar");
    expect(regs).toHaveLength(2);
    for (const x of regs) expect(x.asunto).toBe("Tu prueba termina en 1 día");
    const mails = m.mails("Tu prueba termina en 1 día");
    expect(mails.map((x) => x.para)).toEqual(["ana@prueba.test"]);
  });

  it("C18 · al vencer la prueba la cuenta queda en solo lectura y avisa", async () => {
    const m = await mundo();
    const A = await pruebaA(m);
    // sin cierre por inactividad (RF-52): la cookie de Ana se usa días después de registrarse
    await m.store.collection<Ent>("orgs").update(A.oid, (o) => void (o.settings = { ...o.settings, inactividadMinutos: 0 }));
    await m.trabajo(A.oid, "job_a", "borrador", []);
    await m.prueba("2026-12-12T12:00:00.000Z");
    for (const t of ["2026-12-13T12:00:00.000Z", "2026-12-15T11:59:59.000Z"]) await m.prueba(t);
    const r = await m.prueba(FIN);
    expect(r).toEqual({ suspendidas: 1 });
    const s = await m.leerSub(A.oid);
    expect(s.estado).toBe("suspendida");
    expect(s.suspendidaPor).toBe("fin_prueba");
    const regs = await m.deEvento(A.oid, "prueba_terminada");
    expect(regs).toHaveLength(2);
    expect(canales(regs)).toEqual(["app", "correo"]);
    expect(uids(regs)).toEqual([A.uid]);
    for (const x of regs) {
      expect(x.asunto).toBe("Tu prueba terminó");
      expect(x.cuerpo).toBe(`La prueba de Empresa Prueba terminó. Tu cuenta quedó en solo lectura: puedes ver y exportar tus datos. Para seguir, elige un plan en ${PLAN}.`);
    }
    expect(await m.deEvento(A.oid, "cuenta_suspendida")).toHaveLength(0);
    const cuenta = await llamar(m.h, "GET", "account", { cookie: A.cookie });
    expect(cuenta.status).toBe(200);
    const cj = await cuenta.json();
    expect(cj.estado).toBe("suspendida");
    expect(cj.motivoSuspension).toBe("fin_prueba");
    expect(await m.store.paraEmpresa(A.oid).collection<Ent>("jobs").find()).toHaveLength(1);
  });

  it("C19 · el cierre de la prueba no se repite", async () => {
    const m = await mundo();
    const A = await pruebaA(m);
    expect(await m.prueba(FIN)).toEqual({ suspendidas: 1 }); // gemelo de presencia: la primera vez cierra
    expect(await m.deEvento(A.oid, "prueba_terminada")).toHaveLength(2);
    expect(await m.prueba(FIN)).toEqual({ suspendidas: 0 });
    expect(await m.prueba("2026-12-16T12:00:00.000Z")).toEqual({ suspendidas: 0 });
    expect(await m.deEvento(A.oid, "prueba_terminada")).toHaveLength(2);
    const s = await m.leerSub(A.oid);
    expect(s.estado).toBe("suspendida");
    expect(s.suspendidaPor).toBe("fin_prueba");
  });

  it("C20 · si la prueba ya venció no se avisa que va a terminar", async () => {
    const m = await mundo();
    const A = await pruebaA(m);
    await m.prueba("2026-12-16T12:00:00.000Z");
    const s = await m.leerSub(A.oid);
    expect(s.estado).toBe("suspendida");
    expect(s.suspendidaPor).toBe("fin_prueba");
    expect(await m.deEvento(A.oid, "prueba_terminada")).toHaveLength(2);
    expect(await m.deEvento(A.oid, "prueba_por_terminar")).toHaveLength(0);
  });

  it("C21 · prueba_terminada se recupera dentro de 7 días", async () => {
    const m = await mundo();
    const A = await empresaA(m);
    const B = await empresaB(m);
    await m.fijarSub(A.oid, { estado: "suspendida", suspendidaPor: "fin_prueba", pruebaHasta: "2026-12-10T12:00:00.000Z" });
    await m.fijarSub(B.oid, { estado: "suspendida", suspendidaPor: "fin_prueba", pruebaHasta: "2026-12-08T12:00:00.000Z" });
    await m.prueba("2026-12-16T12:00:00.000Z");
    await m.prueba("2026-12-16T12:00:00.000Z");
    expect(await m.deEvento(A.oid, "prueba_terminada")).toHaveLength(2);
    expect(await m.deEvento(B.oid, "prueba_terminada")).toHaveLength(0);
  });

  it("C22 · solo las cuentas en prueba reciben la secuencia de prueba", async () => {
    const m = await mundo();
    const orgs = {
      B: await m.registrar("Empresa B", "Admin B", "b@prueba.test"),
      C: await m.registrar("Empresa C", "Admin C", "c@prueba.test"),
      D: await m.registrar("Empresa D", "Admin D", "d@prueba.test"),
      E: await m.registrar("Empresa E", "Admin E", "e@prueba.test"),
    };
    const fin = "2026-12-15T12:00:00.000Z";
    await m.fijarSub(orgs.B.oid, { estado: "activa", pruebaHasta: fin });
    await m.fijarSub(orgs.C.oid, { estado: "pago_pendiente", pruebaHasta: fin });
    await m.fijarSub(orgs.D.oid, { estado: "suspendida", suspendidaPor: "operador", pruebaHasta: fin });
    await m.fijarSub(orgs.E.oid, { estado: "prueba", pruebaHasta: "2026-12-29T12:00:00.000Z" });
    const antes = Object.fromEntries(await Promise.all(Object.entries(orgs).map(async ([k, o]) => [k, await m.leerSub(o.oid)] as const)));
    await m.prueba("2026-12-14T12:00:00.000Z");
    await m.prueba("2026-12-16T12:00:00.000Z");
    for (const [k, o] of Object.entries(orgs)) {
      const s = await m.leerSub(o.oid);
      expect(s.estado, k).toBe(antes[k].estado);
      expect(s.suspendidaPor, k).toBe(antes[k].suspendidaPor);
      for (const ev of ["prueba_por_terminar", "prueba_terminada", "cuenta_suspendida"]) expect(await m.deEvento(o.oid, ev), `${k} ${ev}`).toHaveLength(0);
    }
  });

  it("C23 · una empresa sin suscripción no se suspende", async () => {
    const m = await mundo();
    const F = "org_antigua";
    await m.store.collection<Ent>("orgs").insert({ id: F, name: "Empresa Antigua", packId: "demo", settings: {}, createdAt: "2026-01-01T12:00:00.000Z" } as never);
    await m.store.collection<Ent>("users").insert({ id: "usr_antigua", orgId: F, email: "antigua@prueba.test", name: "Admin Antigua", role: "admin", passwordHash: "x", createdAt: "2026-01-01T12:00:00.000Z" } as never);
    expect(await m.sub(F).find()).toHaveLength(0);
    await m.prueba("2026-12-10T12:00:00.000Z");
    const subs = await m.sub(F).find();
    expect(subs).toHaveLength(1);
    expect(subs[0].estado).toBe("prueba");
    expect(subs[0].pruebaHasta).toBe("2026-12-24T12:00:00.000Z");
    expect(await m.deEvento(F, "prueba_por_terminar")).toHaveLength(0);
    expect(await m.deEvento(F, "prueba_terminada")).toHaveLength(0);
  });
});

describe("RF-33 · conexión y suite", () => {
  it("C24 · POST plataforma/tareas corre prueba y bienvenida", async () => {
    vi.stubEnv("CAPABASE_CRON_SECRET", SECRETO);
    const m = await mundo();
    const A = await m.registrar("Empresa Prueba", "Ana Prueba", "ana@prueba.test");
    await m.fijarSub(A.oid, { estado: "prueba", pruebaHasta: "2026-12-15T12:00:00.000Z" });
    enT("2026-12-16T12:00:00.000Z");
    const res = await llamar(m.h, "POST", "plataforma/tareas", { bearer: SECRETO });
    expect(res.status).toBe(200);
    const { tareas } = (await res.json()) as { tareas: Array<{ tarea: string; frecuencia: string; estado: string; detalle?: unknown }> };
    expect(tareas.find((t) => t.tarea === "prueba")).toMatchObject({ tarea: "prueba", frecuencia: "diaria", estado: "corrida", detalle: { suspendidas: 1 } });
    expect(tareas.find((t) => t.tarea === "bienvenida")).toMatchObject({ estado: "corrida" });
    const s = await m.leerSub(A.oid);
    expect(s.estado).toBe("suspendida");
    expect(s.suspendidaPor).toBe("fin_prueba");
    expect(await m.deEvento(A.oid, "prueba_terminada")).toHaveLength(2);
  });

  it("C25 · la secuencia reutiliza el cierre y el cálculo", async () => {
    const texto = await fs.readFile(`${RUTA_SECUENCIA}.ts`, "utf8").catch(() => undefined);
    expect(texto, "existe bienvenida/secuencia.ts").toBeDefined();
    expect(texto!).toContain("cerrarPruebas");
    expect(texto!).toContain("tieneTrabajoGenerado");
    expect(texto!).toContain("marcarPasosHechos");
    expect(texto!).not.toContain(".update(");
  });
});
