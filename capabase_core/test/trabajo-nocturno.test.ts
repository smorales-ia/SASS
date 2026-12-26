/**
 * Tarea 67 · bloque 4 · RF-80 · trabajo nocturno (C1 a C17 y C27). `MemoryStore`, `LocalStorage` temporal,
 * `LocalGateway` (sin IA ni red) y correo doble. Datos inventados (RN-12). El reloj simulado es solo `Date`; las esperas
 * usan `node:timers/promises`. Las horas son de America/Santiago (marzo de 2027 = UTC−3).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { setTimeout as esperaReal } from "node:timers/promises";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { catalogoAvisos } from "../src/avisos/catalogo";
import type { Correo } from "../src/avisos/correo";
import { blocksToText } from "../src/render/blocks";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

const DIA = "2027-03-10T15:00:00.000Z"; // 10-mar 12:00
const A_LAS_2130 = "2027-03-11T00:30:00.000Z";
const A_LAS_2205 = "2027-03-11T01:05:00.000Z";
const A_LAS_0530 = "2027-03-11T08:30:00.000Z"; // 11-mar
const A_LAS_0605 = "2027-03-11T09:05:00.000Z";
const A_LAS_0705 = "2027-03-11T10:05:00.000Z";
const A_LAS_0800 = "2027-03-11T11:00:00.000Z";
const A_LAS_0900 = "2027-03-11T12:00:00.000Z";
const A_LAS_1005 = "2027-03-11T13:05:00.000Z";
const NOCHE = "2027-03-10";
const APP_URL = "https://app.prueba.test";
const EVENTO = "resumen_noche";
const BORRADOR = { type: "notice", text: "Borrador sin revisar" };
const NO_EXISTE = { error: "Ruta no encontrada" };
const SIN_DOCUMENTO = { error: "El documento generado no existe" };
const NINGUNO_LEIDO = "No pudimos leer ninguno de los archivos. Revisa que no estén dañados o protegidos.";
const PASO_A_DIA = "No alcanzó a procesarse en la noche y pasó a la cola de día.";
const IP = "203.0.113.7";
/** Una imagen: sin lectura con IA no se puede leer */
const FOTO = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");

const renderBlocks = (d: Record<string, unknown>) => [
  { type: "paragraph" as const, runs: [{ text: `Primera hoja de ${String((d.cliente as { nombre?: string } | undefined)?.nombre ?? "")}` }] },
  { type: "pagebreak" as const },
  { type: "paragraph" as const, runs: [{ text: "Segunda hoja" }] },
];
const plantilla = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  name: `Plantilla ${id}`,
  description: "Plantilla fija de prueba",
  category: "Pruebas",
  mode: "fixed",
  review: "required",
  fields: ["cliente.nombre"],
  renderBlocks,
  deliveryPath: () => "Entregas",
  fileName: () => "Documento",
  ...extra,
});

const pack = {
  id: "noche",
  name: "Pack de prueba",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  documentTypes: [],
  fields: [{ key: "cliente.nombre", label: "Nombre del cliente", type: "text", aliases: ["Nombre"] }],
  catalogs: [{ id: "emisores", name: "Emisores", singular: "Emisor", titleField: "nombre", fields: [{ key: "nombre", label: "Nombre", type: "text" }] }],
  templates: [plantilla("doc"), plantilla("matriz", { matrixBy: { catalog: "emisores" } })],
  validations: [
    {
      id: "alerta",
      description: "Aviso de prueba",
      check: (v: Record<string, unknown>) => (v["cliente.nombre"] === "Cliente Alerta" ? [{ level: "warning", code: "alerta", message: "Aviso de prueba" }] : []),
    },
  ],
  missingInputs: (job: { name: string }) => (job.name === "Operación C" ? ["Hoja resumen"] : []),
} as unknown as Pack;

type Reg = Record<string, any>;
type Ent = { id: string } & Reg;

const dirs: string[] = [];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(DIA));
  vi.stubEnv("CAPABASE_APP_URL", APP_URL);
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_OPERADOR_EMAIL", "");
  vi.stubEnv("CAPABASE_COBRO", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "info").mockImplementation(() => undefined);
});
afterEach(async () => {
  await esperaReal(100);
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true, maxRetries: 3 });
});

/** Reintenta hasta que `listo` o ~4 s reales; devuelve lo último leído (la aserción la hace quien llama) */
async function hasta<T>(leer: () => Promise<T>, listo: (x: T) => boolean): Promise<T> {
  let x = await leer();
  for (let i = 0; i < 200 && !listo(x); i++) {
    await esperaReal(20);
    x = await leer();
  }
  return x;
}

async function mundo() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "noche-"));
  dirs.push(dir);
  const store = new MemoryStore();
  const storage = new LocalStorage(path.join(dir, "files"));
  const enviar = vi.fn(async (_m: { para: string; asunto: string }) => undefined);
  const correo = { proveedor: "consola", enviar } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: dir, store, storage, gateway: new LocalGateway(), secret: "secreto-de-prueba", correo, demo: false });
  await app.whenReady();
  const h = createHandlers(app);

  const llamar = async (metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) => {
    const [camino, consulta] = ruta.split("?");
    const req = new Request(`http://localhost/api/${camino}${consulta ? `?${consulta}` : ""}`, {
      method: metodo,
      headers: { "x-forwarded-for": IP, ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: camino.split("/") }) });
  };
  const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

  const registrar = async (orgName: string, email: string) => {
    const res = await llamar("POST", "auth/register", { body: { orgName, name: "Admin Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const alta = (await res.json()) as { org: { id: string }; user: { id: string } };
    await store.collection<Ent>("users").update(alta.user.id, (u) => void (u.correoVerificado = true));
    return { oid: alta.org.id, adminId: alta.user.id, email };
  };
  const persona = async (oid: string, id: string, email: string, role: "editor" | "lector") => {
    await store.collection<Ent>("users").insert({ id, orgId: oid, email, name: `Persona ${role}`, role, correoVerificado: true, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString() });
    return { id, email };
  };

  const E = await registrar("Empresa Prueba", "admin@prueba.test");
  const U = await persona(E.oid, "usr_u", "editora@prueba.test", "editor");
  const V = await persona(E.oid, "usr_v", "editor@prueba.test", "editor");
  const L = await persona(E.oid, "usr_l", "lector@prueba.test", "lector");

  /** Cookie de una sesión nueva: se pide después de mover el reloj */
  const entrar = async (email: string) => {
    const res = await llamar("POST", "auth/login", { body: { email, password: "secreta123" } });
    expect(res.status, `login ${email}`).toBe(200);
    return cookieDe(res);
  };
  const habilitar = (oid = E.oid) => store.collection<Ent>("orgs").update(oid, (o) => void (o.trabajoNocturno = { habilitado: true, cambiadoEn: new Date().toISOString() }));

  /** Una operación con un archivo, creada por `email` */
  const operacion = async (nombre: string, opciones: { contenido?: Buffer | string; archivo?: string; templateId?: string; email?: string } = {}) => {
    const { session } = await app.login(opciones.email ?? U.email, "secreta123");
    const j = await app.createJob(session, { templateId: opciones.templateId ?? "doc", name: nombre });
    const data = Buffer.from(opciones.contenido ?? "Nombre: Cliente Prueba");
    const { job } = await app.addFiles(session, j.id, [{ name: opciones.archivo ?? "ficha.txt", data }]);
    expect(job.files).toHaveLength(1);
    return job.id;
  };
  const registro = async (id: string, oid = E.oid) => (await store.paraEmpresa(oid).collection<Ent>("jobs").get(id))!;
  const esperar = (id: string, listo: (j: Ent) => boolean, oid = E.oid) => hasta(() => registro(id, oid), listo);

  const marcar = async (jobIds: string[], email = U.email) => {
    const res = await llamar("PUT", "night", { cookie: await entrar(email), body: { jobIds } });
    expect(res.status, "PUT night").toBe(200);
    return (await res.json()) as Reg;
  };
  const noche = async (email = U.email) => {
    const res = await llamar("GET", "night", { cookie: await entrar(email) });
    expect(res.status, "GET night").toBe(200);
    return (await res.json()) as Reg;
  };
  /** Corre las tareas en `cuando` y exige que `noche` haya corrido */
  const correr = async (cuando: string) => {
    vi.setSystemTime(new Date(cuando));
    const r = (await app.tareas.correr(new Date())) as { tareas: Array<{ tarea: string; estado: string }> };
    expect(r.tareas.find((t) => t.tarea === "noche")?.estado, `tarea noche en ${cuando}`).toBe("corrida");
  };
  const operador = () => entrarComoOperador(app, h, { email: "olga@prueba.test", nombre: "Olga Operadora", ip: IP });
  const avisos = async () => (await store.paraEmpresa(E.oid).collection<Ent>("avisos").find()).filter((a) => a.evento === EVENTO);

  return { app, h, store, storage, enviar, llamar, registrar, persona, entrar, habilitar, operacion, registro, esperar, marcar, noche, correr, operador, avisos, E, U, V, L };
}
type Mundo = Awaited<ReturnType<typeof mundo>>;

const procesado = (j: Ent) => (j.audit as Reg[]).some((e) => e.action === "proceso iniciado");

/** C8: A en la lista y la corrida de las 22:05 terminada */
async function corridaConA(m: Mundo) {
  await m.habilitar();
  const a = await m.operacion("Operación A");
  await m.marcar([a]);
  await m.correr(A_LAS_2205);
  const A = await m.esperar(a, (j) => !!j.nocheResultado);
  expect(A.vistaPrevia, "A tiene vista previa").toBeDefined();
  return { a, A };
}

/** C16: A lista y J sin leer (marcadas por U) y G con alertas (marcada por V), con la corrida de las 22:05 terminada */
async function nocheCompleta(m: Mundo) {
  await m.habilitar();
  const a = await m.operacion("Operación A");
  const j = await m.operacion("Operación J", { archivo: "foto.png", contenido: FOTO });
  const g = await m.operacion("Operación G", { contenido: "Nombre: Cliente Alerta" });
  await m.marcar([a, j], m.U.email);
  await m.marcar([a, j, g], m.V.email);
  // reenviar la lista no cambia quién marcó lo que ya estaba
  expect((await m.registro(a)).noche.marcadaPor).toBe(m.U.id);
  expect((await m.registro(g)).noche.marcadaPor).toBe(m.V.id);
  await m.correr(A_LAS_2205);
  for (const id of [a, j, g]) expect((await m.esperar(id, (x) => !!x.nocheResultado)).nocheResultado, id).toBeDefined();
  return { a, j, g };
}

describe("RF-80 · trabajo nocturno", { timeout: 60_000 }, () => {
  it("C1 · apagado por omisión", async () => {
    const m = await mundo();
    const a = await m.operacion("Operación A");
    const cookie = await m.entrar(m.U.email);

    const antes = await m.llamar("GET", "night", { cookie });
    expect(antes.status).toBe(200);
    expect(await antes.json()).toEqual({ habilitado: false, cola: [], ultimaNoche: null });

    for (const [metodo, ruta, body] of [
      ["PUT", "night", { jobIds: [a] }],
      ["POST", "night/now", undefined],
      ["GET", `jobs/${a}/night-preview`, undefined],
    ] as const) {
      const res = await m.llamar(metodo, ruta, { cookie, body });
      expect(res.status, `${metodo} ${ruta}`).toBe(404);
      expect(await res.json(), `${metodo} ${ruta}`).toEqual(NO_EXISTE);
    }
    expect((await m.registro(a)).noche).toBeUndefined();
  });

  it("C2 · el operador lo habilita con motivo", async () => {
    const m = await mundo();
    const op = await m.operador();
    const ruta = `plataforma/orgs/${m.E.oid}/night-work`;
    const bitPlataforma = async () => (await m.store.collection<Ent>("bitacora_plataforma").find()).filter((f) => f.accion === "night-work");
    const bitEmpresa = () => m.store.paraEmpresa(m.E.oid).collection<Ent>("org_audit").find();
    const previas = (await bitEmpresa()).length;

    const sinMotivo = await m.llamar("POST", ruta, { cookie: op.cookie, body: { habilitado: true } });
    const patron = await m.llamar("POST", `plataforma/orgs/${m.E.oid}/suspend`, { cookie: op.cookie, body: {} });
    expect(patron.status).toBe(400);
    expect(sinMotivo.status).toBe(400);
    expect(await sinMotivo.json()).toEqual(await patron.json());
    expect((await m.store.collection<Ent>("orgs").get(m.E.oid))!.trabajoNocturno).toBeUndefined();
    expect(await bitPlataforma()).toHaveLength(0);
    expect(await bitEmpresa()).toHaveLength(previas);

    const res = await m.llamar("POST", ruta, { cookie: op.cookie, body: { habilitado: true, motivo: "Prueba de habilitación" } });
    expect(res.status).toBe(200);
    expect((await m.store.collection<Ent>("orgs").get(m.E.oid))!.trabajoNocturno.habilitado).toBe(true);
    const plat = await bitPlataforma();
    expect(plat).toHaveLength(1);
    expect(plat[0]).toMatchObject({ accion: "night-work", orgId: m.E.oid, motivo: "Prueba de habilitación" });
    const empresa = await bitEmpresa();
    expect(empresa).toHaveLength(previas + 1);
    expect(empresa.filter((f) => JSON.stringify(f).includes("Prueba de habilitación"))).toHaveLength(1);
    const detalle = await m.llamar("GET", `plataforma/orgs/${m.E.oid}`, { cookie: op.cookie });
    expect(detalle.status).toBe(200);
    expect(((await detalle.json()) as Reg).trabajoNocturno).toBe(true);
  });

  it("C3 · un admin no lo habilita", async () => {
    const m = await mundo();
    const admin = await m.entrar(m.E.email);

    await m.llamar("PATCH", "settings", { cookie: admin, body: { trabajoNocturno: { habilitado: true } } });
    const propia = await m.llamar("POST", `plataforma/orgs/${m.E.oid}/night-work`, { cookie: admin, body: { habilitado: true, motivo: "Prueba" } });
    const patron = await m.llamar("POST", `plataforma/orgs/${m.E.oid}/suspend`, { cookie: admin, body: { motivo: "Prueba" } });
    expect(propia.status).toBe(patron.status);

    expect((await m.noche(m.E.email)).habilitado).toBe(false);
    expect((await m.store.collection<Ent>("orgs").get(m.E.oid))!.trabajoNocturno).toBeUndefined();
  });

  it("C4 · marcar, ordenar y quitar", async () => {
    const m = await mundo();
    await m.habilitar();
    const a = await m.operacion("Operación A");
    const b = await m.operacion("Operación B");

    const uno = await m.marcar([b, a]);
    expect(uno).toEqual({ cola: [{ jobId: b, nombre: "Operación B", orden: 1 }, { jobId: a, nombre: "Operación A", orden: 2 }], rechazadas: [] });
    expect((await m.registro(b)).noche.marcadaPor).toBe(m.U.id);

    await m.marcar([a]);
    expect((await m.noche()).cola).toEqual([{ jobId: a, nombre: "Operación A", orden: 1 }]);
    expect((await m.registro(b)).noche).toBeUndefined();
  });

  it("C5 · con insumos faltantes no entra y dice cuáles", async () => {
    const m = await mundo();
    await m.habilitar();
    const a = await m.operacion("Operación A");
    const c = await m.operacion("Operación C");

    const r = await m.marcar([a, c]);

    expect(r.cola).toEqual([{ jobId: a, nombre: "Operación A", orden: 1 }]);
    expect(r.rechazadas).toEqual([{ jobId: c, nombre: "Operación C", faltan: ["Hoja resumen"] }]);
    expect((await m.registro(c)).noche).toBeUndefined();
    expect((await m.registro(a)).noche.orden).toBe(1);
  });

  it("C6 · rol, cuenta suspendida y aislamiento", async () => {
    const m = await mundo();
    await m.habilitar();
    const a = await m.operacion("Operación A");
    const B = await m.registrar("Otra Empresa", "otra@prueba.test");
    const ajena = await (async () => {
      const { session } = await m.app.login(B.email, "secreta123");
      return (await m.app.createJob(session, { templateId: "doc", name: "Ajena" })).id;
    })();
    const antes = [await m.registro(a), await m.registro(ajena, B.oid)];
    const igualQue = async (res: Response, patron: Response, status: number, que: string) => {
      expect(patron.status, que).toBe(status);
      expect(res.status, que).toBe(status);
      expect(await res.json(), que).toEqual(await patron.json());
    };

    const lector = await m.entrar(m.L.email);
    for (const [metodo, ruta, body] of [["PUT", "night", { jobIds: [a] }], ["POST", "night/now", undefined]] as const) {
      await igualQue(await m.llamar(metodo, ruta, { cookie: lector, body }), await m.llamar("POST", `jobs/${a}/process`, { cookie: lector }), 403, `lector ${metodo} ${ruta}`);
    }
    const editor = await m.entrar(m.U.email);
    await igualQue(await m.llamar("PUT", "night", { cookie: editor, body: { jobIds: [ajena] } }), await m.llamar("GET", `jobs/${ajena}`, { cookie: editor }), 404, "id de otra empresa");

    const op = await m.operador();
    expect((await m.llamar("POST", `plataforma/orgs/${m.E.oid}/suspend`, { cookie: op.cookie, body: { motivo: "Prueba" } })).status).toBe(200);
    await igualQue(await m.llamar("PUT", "night", { cookie: editor, body: { jobIds: [a] } }), await m.llamar("POST", `jobs/${a}/process`, { cookie: editor }), 402, "cuenta suspendida");

    expect([await m.registro(a), await m.registro(ajena, B.oid)]).toEqual(antes);
  });

  it("C7 · Ahora procesa la lista en su orden", async () => {
    const m = await mundo();
    await m.habilitar();
    const a = await m.operacion("Operación A");
    const b = await m.operacion("Operación B");
    await m.marcar([b, a]);
    const encolar = vi.spyOn(m.app.cola, "encolar");

    const res = await m.llamar("POST", "night/now", { cookie: await m.entrar(m.U.email) });
    expect(res.status).toBe(200);

    for (const id of [a, b]) {
      const j = await m.esperar(id, (x) => x.status === "pendiente_revision");
      expect(procesado(j), id).toBe(true);
      expect(j.status, id).toBe("pendiente_revision");
      expect(j.noche, id).toBeUndefined();
    }
    expect(encolar.mock.calls.map((c) => (c[0] as Reg).jobId)).toEqual([b, a]);
    expect((await m.noche()).cola).toEqual([]);
  });

  it("C8 · la noche lee, valida y deja la vista previa", async () => {
    const m = await mundo();
    const { a, A } = await corridaConA(m);

    expect(A.status).toBe("pendiente_revision");
    expect(A.fields["cliente.nombre"].value).toBe("Cliente Prueba");
    expect(A.vistaPrevia).toEqual({ id: expect.any(String), path: expect.any(String), createdAt: expect.any(String), hash: expect.any(String) });
    expect(await m.storage.exists(A.vistaPrevia.path)).toBe(true);
    expect(A.outputs).toHaveLength(0);
    expect((await m.registro(a)).noche).toBeUndefined();
    expect(A.nocheResultado).toEqual({ noche: NOCHE, estado: "lista" });
  });

  it("C9 · Borrador sin revisar en cada página", async () => {
    const m = await mundo();
    const { a } = await corridaConA(m);
    const b = await m.operacion("Operación B");
    const lector = await m.entrar(m.L.email);

    const res = await m.llamar("GET", `jobs/${a}/night-preview`, { cookie: lector });
    expect(res.status).toBe(200);
    const cuerpo = (await res.json()) as Reg;
    const bloques = (Array.isArray(cuerpo) ? cuerpo : cuerpo.blocks) as Reg[];
    expect(bloques[0]).toEqual(BORRADOR);
    const saltos = bloques.flatMap((x, i) => (x.type === "pagebreak" ? [i] : []));
    expect(saltos.length, "la vista previa conserva el salto de página de la plantilla").toBeGreaterThanOrEqual(1);
    for (const i of saltos) expect(bloques[i + 1], `bloque tras el salto ${i}`).toEqual(BORRADOR);
    expect(bloques.filter((x) => x.type === "notice")).toHaveLength(saltos.length + 1);
    expect(blocksToText(bloques as never)).toContain("Segunda hoja");

    expect((await m.llamar("GET", `jobs/${b}/night-preview`, { cookie: lector })).status).toBe(404);
  });

  it("C10 · la vista previa no se descarga ni llega a la carpeta", async () => {
    const m = await mundo();
    await m.habilitar();
    const a = await m.operacion("Operación A");
    await m.marcar([a]);
    const put = vi.spyOn(m.storage, "put");
    const carpeta = vi.spyOn(m.app.carpetas, "efectiva");

    await m.correr(A_LAS_2205);
    const A = await m.esperar(a, (j) => !!j.nocheResultado);
    expect(A.vistaPrevia, "A tiene vista previa").toBeDefined();
    await esperaReal(100);

    const raiz = m.app.orgFolderRoot(m.E.oid);
    expect(put.mock.calls.some((c) => c[0] === A.vistaPrevia.path), "la vista previa se escribió").toBe(true);
    expect(put.mock.calls.filter((c) => String(c[0]).startsWith(raiz))).toEqual([]);
    expect(carpeta).not.toHaveBeenCalled();

    const cookie = await m.entrar(m.U.email);
    for (const ruta of [`${A.vistaPrevia.id}?format=pdf`, `${A.vistaPrevia.id}?format=docx`, "latest?format=docx"]) {
      const res = await m.llamar("GET", `jobs/${a}/outputs/${ruta}`, { cookie });
      expect(res.status, ruta).toBe(404);
      expect(await res.json(), ruta).toEqual(SIN_DOCUMENTO);
    }
  });

  it("C11 · fuera de la ventana o sin habilitar no procesa", async () => {
    const m = await mundo();
    await m.habilitar();
    const a = await m.operacion("Operación A");
    await m.marcar([a]);
    const F = await m.registrar("Empresa sin noche", "f@prueba.test");
    const f = await (async () => {
      const { session } = await m.app.login(F.email, "secreta123");
      const j = await m.app.createJob(session, { templateId: "doc", name: "Operación F" });
      await m.app.addFiles(session, j.id, [{ name: "ficha.txt", data: Buffer.from("Nombre: Cliente Prueba") }]);
      return j.id;
    })();
    await m.store.paraEmpresa(F.oid).collection<Ent>("jobs").update(f, (j) => void (j.noche = { orden: 1, marcadaPor: F.adminId, marcadaEn: new Date().toISOString() }));
    const antes = await m.registro(a);
    const antesF = await m.registro(f, F.oid);

    await m.correr(A_LAS_2130);
    await esperaReal(200);
    const despues = await m.registro(a);
    expect(despues.status).toBe(antes.status);
    expect(despues.noche).toEqual(antes.noche);
    expect(despues.vistaPrevia).toBeUndefined();

    await m.correr(A_LAS_2205);
    expect((await m.esperar(a, (j) => !!j.vistaPrevia)).vistaPrevia, "gemelo: la habilitada sí se procesa").toBeDefined();
    await esperaReal(200);
    expect(await m.registro(f, F.oid)).toEqual(antesF);
  });

  it("C12 · deshabilitar quita las marcas", async () => {
    const m = await mundo();
    await m.habilitar();
    const a = await m.operacion("Operación A");
    const b = await m.operacion("Operación B");
    await m.marcar([a, b]);
    const op = await m.operador();

    const res = await m.llamar("POST", `plataforma/orgs/${m.E.oid}/night-work`, { cookie: op.cookie, body: { habilitado: false, motivo: "Prueba" } });
    expect(res.status).toBe(200);

    for (const id of [a, b]) expect((await m.registro(id)).noche, id).toBeUndefined();
    expect(await m.noche()).toMatchObject({ habilitado: false, cola: [] });
  });

  it("C13 · con alertas y su motivo", async () => {
    const m = await mundo();
    await m.habilitar();
    const g = await m.operacion("Operación G", { contenido: "Nombre: Cliente Alerta" });
    const h = await m.operacion("Operación H", { templateId: "matriz" });
    await m.marcar([g, h]);
    await m.correr(A_LAS_2205);

    const G = await m.esperar(g, (j) => !!j.nocheResultado);
    expect(G.nocheResultado).toMatchObject({ noche: NOCHE, estado: "con_alertas" });
    expect(G.vistaPrevia).toBeDefined();
    const H = await m.esperar(h, (j) => !!j.nocheResultado);
    expect(H.nocheResultado).toMatchObject({ noche: NOCHE, estado: "con_alertas" });
    expect(H.nocheResultado.motivo).toMatch(/^No hay una matriz vigente para/);
    expect(H.vistaPrevia).toBeUndefined();
  });

  it("C14 · no procesada con su motivo", async () => {
    const m = await mundo();
    await m.habilitar();
    const j = await m.operacion("Operación J", { archivo: "foto.png", contenido: FOTO });
    await m.marcar([j]);
    await m.correr(A_LAS_2205);

    const J = await m.esperar(j, (x) => !!x.nocheResultado);
    expect(J.nocheResultado).toEqual({ noche: NOCHE, estado: "no_procesada", motivo: NINGUNO_LEIDO });
    expect(J.vistaPrevia).toBeUndefined();
  });

  it("C15 · a las 06:00 lo pendiente pasa a la cola de día", async () => {
    const m = await mundo();
    await m.habilitar();
    const k = await m.operacion("Operación K");
    const l = await m.operacion("Operación L");
    vi.setSystemTime(new Date(A_LAS_0530));
    await m.marcar([k]);

    await m.correr(A_LAS_0605);
    const K = await m.esperar(k, (j) => !!j.nocheResultado && j.status === "pendiente_revision");
    expect(procesado(K)).toBe(true);
    expect(K.noche).toBeUndefined();
    expect(K.nocheResultado).toEqual({ noche: NOCHE, estado: "no_procesada", motivo: PASO_A_DIA });

    vi.setSystemTime(new Date(A_LAS_0900));
    await m.marcar([l]);
    const antes = await m.registro(l);
    await m.correr(A_LAS_1005);
    await esperaReal(200);
    expect(antes.noche).toBeDefined();
    expect(await m.registro(l)).toEqual(antes);
  });

  it("C16 · correo resumen de la mañana", async () => {
    const m = await mundo();
    await nocheCompleta(m);
    const emitir = vi.spyOn(m.app.avisos, "emitir");

    await m.correr(A_LAS_0605);
    await hasta(m.avisos, (l) => l.length >= 2);
    const emitidos = () => emitir.mock.calls.filter((c) => c[0] === EVENTO).map((c) => c[1] as Reg);
    expect(emitidos().map((d) => d.uid).sort()).toEqual([m.U.id, m.V.id].sort());
    const deU = emitidos().find((d) => d.uid === m.U.id)!;
    const deV = emitidos().find((d) => d.uid === m.V.id)!;
    expect([deU.listas, deU.alertas, deU.noProcesadas].map(String)).toEqual(["1", "0", "1"]);
    expect([deV.listas, deV.alertas, deV.noProcesadas].map(String)).toEqual(["0", "1", "0"]);
    for (const d of [deU, deV]) {
      expect(d).toMatchObject({ orgId: m.E.oid, periodo: NOCHE });
      expect(String(d.enlace).endsWith("/inicio"), String(d.enlace)).toBe(true);
    }

    const filas = await m.avisos();
    expect(filas.map((f) => [f.uid, f.canal]).sort()).toEqual([[m.U.id, "correo"], [m.V.id, "correo"]].sort());
    const correoDeU = filas.find((f) => f.uid === m.U.id)!;
    expect(correoDeU.asunto).toBe("Resultado de la noche");
    expect(correoDeU.cuerpo).toContain("Esto dejó la noche del ");
    expect(correoDeU.cuerpo).toContain(`en Empresa Prueba: 1 listas, 0 con alertas y 1 no procesadas. Revisa el detalle en ${APP_URL}/inicio.`);
    const enviados = () => m.enviar.mock.calls.map((c) => c[0]).filter((c) => c.asunto === "Resultado de la noche");
    expect(enviados().map((c) => c.para).sort()).toEqual([m.U.email, m.V.email].sort());

    await m.correr(A_LAS_0705);
    await esperaReal(200);
    expect(await m.avisos()).toHaveLength(2);
    expect(enviados()).toHaveLength(2);

    expect((catalogoAvisos as Reg)[EVENTO]).toMatchObject({ destinatarios: "usuario", canales: ["correo"], apagable: true, asunto: "Resultado de la noche" });
  });

  it("C17 · resultado de la noche y al aprobar se genera de nuevo", async () => {
    const m = await mundo();
    const { a, j, g } = await nocheCompleta(m);
    await m.correr(A_LAS_0605);
    vi.setSystemTime(new Date(A_LAS_0800));

    const { ultimaNoche } = await m.noche(m.U.email);
    expect(ultimaNoche.noche).toBe(NOCHE);
    expect(ultimaNoche.listas).toEqual([{ jobId: a, nombre: "Operación A" }]);
    expect(ultimaNoche.conAlertas).toHaveLength(1);
    expect(ultimaNoche.conAlertas[0]).toMatchObject({ jobId: g, nombre: "Operación G" });
    expect(ultimaNoche.noProcesadas).toEqual([{ jobId: j, nombre: "Operación J", motivo: NINGUNO_LEIDO }]);

    const previa = (await m.registro(a)).vistaPrevia;
    expect(await m.storage.exists(previa.path)).toBe(true);
    const cookie = await m.entrar(m.U.email);
    const campos = Object.entries((await m.registro(a)).fields as Reg).filter(([k, f]) => k !== "cliente.nombre" && (f as Reg).requiresConfirmation);
    const changes = { "cliente.nombre": { value: "Valor Corregido", confirmed: true }, ...Object.fromEntries(campos.map(([k]) => [k, { confirmed: true }])) };
    expect((await m.llamar("PATCH", `jobs/${a}/fields`, { cookie, body: { changes } })).status).toBe(200);
    expect((await m.llamar("POST", `jobs/${a}/approve`, { cookie })).status).toBe(200);

    const A = await m.esperar(a, (x) => ["generada", "error_generacion"].includes(x.status));
    expect(A.status).toBe("generada");
    expect(A.outputs).toHaveLength(1);
    expect(blocksToText(await m.app.outputBlocks(A as never, A.outputs[0]))).toContain("Valor Corregido");
    expect(A.vistaPrevia).toBeUndefined();
    expect(await m.storage.exists(previa.path)).toBe(false);
  });

  it("C27 · la baja borra la vista previa", async () => {
    const m = await mundo();
    const { a, A } = await corridaConA(m);
    expect(A.vistaPrevia.path.startsWith(m.app.orgFolderRoot(m.E.oid))).toBe(false);
    expect(await m.storage.exists(A.vistaPrevia.path)).toBe(true);

    const res = await m.llamar("DELETE", `jobs/${a}`, { cookie: await m.entrar(m.U.email) });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(await m.storage.exists(A.vistaPrevia.path)).toBe(false);
  });
});
