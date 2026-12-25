/**
 * Tarea 66 · bloque 6 · RF-74 · reportes en el núcleo (C1 a C10): exportación a Excel y vista mensual. Pack de prueba sin
 * términos de rubro, `MemoryStore`, `LocalStorage` temporal y `LocalGateway` (sin IA ni red). Datos inventados (RN-12).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import ExcelJS from "exceljs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { entrarComoOperador } from "./ayudantes/operador";
import type { Correo } from "../src/avisos/correo";
import type { JobSummary, Pack } from "../src/types";

const IP = "203.0.113.10";
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const ROL = { error: "Tu rol no permite esta acción" };
const NO_RUTA = { error: "Ruta no encontrada" };
const ACCION = "lista exportada";

const columnas = [
  { header: "Código", value: (j: JobSummary) => j.code },
  { header: "Nombre", value: (j: JobSummary) => j.name },
  { header: "Grupo", value: (j: JobSummary) => j.selectionTitles.grupos ?? "" },
];

const packPrueba = (reports: unknown = { groupBy: "grupos", path: "/reportes", columns: columnas }): Pack =>
  ({
    id: "reportes",
    name: "Pack de reportes",
    branding: { productName: "Producto Prueba", jobNoun: { singular: "caso", plural: "casos" } },
    documentTypes: [],
    fields: [
      { key: "a", label: "Campo A", type: "text" },
      { key: "b", label: "Campo B", type: "text" },
    ],
    catalogs: [{ id: "grupos", name: "Grupos", singular: "Grupo", titleField: "nombre", fields: [{ key: "nombre", label: "Nombre", type: "text", required: true }] }],
    templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
    stages: [
      { id: "uno", label: "Uno", next: "dos" },
      { id: "dos", label: "Dos", next: "tres" },
      { id: "tres", label: "Tres" },
    ],
    ...(reports ? { reports } : {}),
  }) as unknown as Pack;

type Handlers = ReturnType<typeof createHandlers>;
type Ent = { id: string } & Record<string, any>;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const [p] = ruta.split("?");
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { "x-forwarded-for": IP, ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: p.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

const dirs: string[] = [];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2027-03-01T15:00:00.000Z"));
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

async function armar(pack: Pack = packPrueba()) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "reportes-"));
  dirs.push(dir);
  const store = new MemoryStore();
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, demo: false });
  await app.whenReady();
  const h = createHandlers(app);

  const registrar = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: "Admin Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    return { id: j.user.id as string, oid: j.org.id as string, cookie: cookieDe(res) };
  };
  const admin = await registrar("Empresa Prueba", "admin@example.com");
  const otra = await registrar("Otra Empresa", "otra@example.com");

  const alta = async (id: string, email: string, role: string) => {
    await store.collection<Ent>("users").insert({ id, orgId: admin.oid, email, name: "Persona Prueba", role, correoVerificado: true, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString() });
    const res = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta123" } });
    expect(res.status).toBe(200);
    return { id, email, cookie: cookieDe(res) };
  };
  const editor = await alta("usr_editor", "editor@example.com", "editor");
  const lector = await alta("usr_lector", "lector@example.com", "lector");

  const grupo = async (id: string, nombre: string, oid = admin.oid) => {
    const at = new Date().toISOString();
    await store.paraEmpresa(oid).collection<Ent>("catalog_items").insert({ id, orgId: oid, catalogId: "grupos", data: { nombre }, version: 1, createdAt: at, updatedAt: at });
    return id;
  };
  let n = 0;
  /** Un caso guardado directo en el almacén (como C10 de RF-67): nombre, fechas, etapa e historia quedan tal cual */
  const caso = async (name: string, extra: Record<string, unknown> = {}, oid = admin.oid) => {
    const id = `job_prueba${String(++n).padStart(4, "0")}`;
    const at = new Date(Date.parse("2027-02-15T12:00:00.000Z") - n * 60_000).toISOString();
    await store.paraEmpresa(oid).collection<Ent>("jobs").insert({
      id,
      orgId: oid,
      createdBy: "usr_editor",
      name,
      templateId: "t",
      status: "borrador",
      params: {},
      selections: {},
      files: [],
      fields: {},
      issues: [],
      outputs: [],
      comparisons: [],
      steps: [],
      progress: 0,
      audit: [],
      createdAt: at,
      updatedAt: at,
      ...extra,
    });
    return id;
  };

  const pedir = (ruta: string, cookie = editor.cookie) => llamar(h, "GET", ruta, { cookie });
  const libro = async (res: Response) => {
    expect(res.status, await res.clone().text().catch(() => "")).toBe(200);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load((await res.arrayBuffer()) as never);
    return wb;
  };
  /** Filas de la primera hoja como texto, con la celda vacía como "" */
  const filas = async (res: Response) => {
    const hoja = (await libro(res)).worksheets[0];
    const ancho = hoja.getRow(1).cellCount;
    return Array.from({ length: hoja.rowCount }, (_, f) => Array.from({ length: ancho }, (_, c) => String(hoja.getRow(f + 1).getCell(c + 1).value ?? "")));
  };
  const bitacora = async () => (await (await pedir("audit?limit=500", admin.cookie)).json()).items as Ent[];
  const exportadas = async () => (await bitacora()).filter((e) => e.action === ACCION);

  return { app, h, store, admin, otra, editor, lector, grupo, caso, pedir, libro, filas, bitacora, exportadas };
}

type Mundo = Awaited<ReturnType<typeof armar>>;

/** Los tres casos de C1: dos activos y uno archivado */
async function sembrarC1(m: Mundo) {
  const g = await m.grupo("cat_a", "Grupo A");
  await m.caso("Caso Uno", {
    selections: { grupos: g },
    stage: "dos",
    stageHistory: [
      { stage: "uno", at: "2027-02-01T12:00:00.000Z", by: "sistema" },
      { stage: "dos", at: "2027-02-03T12:00:00.000Z", by: "sistema" },
    ],
    createdAt: "2027-02-02T02:00:00.000Z",
    updatedAt: "2027-02-20T12:00:00.000Z",
  });
  await m.caso("Caso Dos", { createdAt: "2027-02-05T12:00:00.000Z", updatedAt: "2027-02-10T12:00:00.000Z" });
  await m.caso("Caso Archivado", { archivedAt: "2027-02-25T12:00:00.000Z" });
}

describe("RF-74 · exportación a Excel", () => {
  it("C1 · el Excel trae las columnas del pack, la etapa y sus fechas", async () => {
    const m = await armar();
    await sembrarC1(m);
    const res = await m.pedir("jobs/export");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe(XLSX);
    expect(res.headers.get("content-disposition")).toMatch(/^attachment/);
    expect(res.headers.get("content-disposition")).toContain("casos-2027-03-01.xlsx");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect((await m.libro(res.clone())).worksheets.map((s) => s.name)).toEqual(["Casos"]);

    const filas = await m.filas(res);
    expect(filas[0]).toEqual(["Código", "Nombre", "Grupo", "Etapa", "Creada", "Uno", "Dos", "Tres"]);
    const lista = (await (await m.pedir("jobs")).json()).items as Array<{ code: string; name: string }>;
    expect(filas.slice(1).map((f) => f[0])).toEqual(lista.map((j) => j.code));
    expect(filas.slice(1).map((f) => f.slice(1))).toEqual([
      ["Caso Uno", "Grupo A", "Dos", "2027-02-01", "2027-02-01", "2027-02-03", ""],
      ["Caso Dos", "", "Uno", "2027-02-05", "", "", ""],
    ]);
  });

  it("C2 · exporta lo filtrado, sin paginar", async () => {
    const m = await armar();
    const a = await m.grupo("cat_a", "Grupo A");
    const b = await m.grupo("cat_b", "Grupo B");
    for (let i = 1; i <= 25; i++) await m.caso(`Activo A ${i}`, { selections: { grupos: a }, stage: "dos" });
    for (let i = 1; i <= 3; i++) await m.caso(`Activo B ${i}`, { selections: { grupos: b }, stage: "dos" });
    for (let i = 1; i <= 2; i++) await m.caso(`Archivado A ${i}`, { selections: { grupos: a }, stage: "dos", archivedAt: "2027-02-25T12:00:00.000Z" });

    const lista: string[] = [];
    for (let page = 1; page <= 2; page++) {
      const j = await (await m.pedir(`jobs?sel.grupos=${a}&stage=dos&page=${page}`)).json();
      lista.push(...(j.items as Array<{ code: string }>).map((x) => x.code));
    }
    expect(lista).toHaveLength(25);

    const activos = await m.filas(await m.pedir(`jobs/export?sel.grupos=${a}&stage=dos`));
    expect(activos.slice(1).map((f) => f[0])).toEqual(lista);
    const archivados = await m.filas(await m.pedir(`jobs/export?sel.grupos=${a}&stage=dos&archived=1`));
    expect(archivados.slice(1).map((f) => f[1]).sort()).toEqual(["Archivado A 1", "Archivado A 2"]);
  });

  it("C3 · protegido contra fórmulas", async () => {
    const m = await armar(packPrueba({ groupBy: "grupos", path: "/reportes", columns: [...columnas, { header: "=Cabecera", value: () => "" }] }));
    const g = await m.grupo("cat_f", "=1+1");
    const nombres = ['=HYPERLINK("https://ejemplo.test","x")', "-1+2", "+12", "@SUMA(A1)", "\tTab", "\rRetorno", "Caso normal"];
    for (const [i, name] of nombres.entries()) await m.caso(name, i === 0 ? { selections: { grupos: g } } : {});

    const res = await m.pedir("jobs/export");
    const filas = await m.filas(res.clone());
    // el XML del .xlsx normaliza el retorno de carro a salto de línea al leer
    const leidos = filas.slice(1).map((f) => f[1].replace(/\n/g, "\r"));
    expect(leidos.sort()).toEqual(['\'=HYPERLINK("https://ejemplo.test","x")', "'-1+2", "'+12", "'@SUMA(A1)", "'\tTab", "'\rRetorno", "Caso normal"].sort());
    expect(filas.slice(1).map((f) => f[2]).filter(Boolean)).toEqual(["'=1+1"]);
    expect(filas[0][3]).toBe("'=Cabecera");

    let celdas = 0;
    (await m.libro(res)).worksheets[0].eachRow({ includeEmpty: true }, (fila) =>
      fila.eachCell({ includeEmpty: true }, (celda) => {
        celdas++;
        expect(celda.formula).toBeUndefined();
        expect([ExcelJS.ValueType.String, ExcelJS.ValueType.Null]).toContain(celda.type);
      }),
    );
    expect(celdas).toBeGreaterThan(nombres.length);
  });

  it("C4 · cada exportación deja una línea lista exportada", async () => {
    const m = await armar();
    await sembrarC1(m);
    const antes = (await m.bitacora()).map((e) => `${e.at}|${e.action}|${e.detail ?? ""}`);

    for (const ruta of ["jobs/export", "jobs/export", "jobs/export?q=Caso%20Dos"]) {
      vi.setSystemTime(Date.now() + 1000);
      const res = await m.pedir(ruta);
      expect(res.status).toBe(200);
      await res.arrayBuffer();
    }
    const despues = await m.bitacora();
    const nuevas = despues.filter((e) => !antes.includes(`${e.at}|${e.action}|${e.detail ?? ""}`));
    expect(nuevas).toHaveLength(3);
    for (const e of nuevas) {
      expect(e).toMatchObject({ action: ACCION, source: "organizacion", by: "editor@example.com" });
      expect(e.jobId).toBeUndefined();
    }
    expect([...nuevas].sort((a, b) => a.at.localeCompare(b.at)).map((e) => e.detail)).toEqual(["2 filas", "2 filas", "1 fila"]);
    expect(despues.map((e) => e.action)).not.toContain("reporte exportado");
    expect(despues.map((e) => e.action)).not.toContain("datos exportados");
  });

  it("C5 · rol, empresa ajena, sin sesión y cuenta suspendida", async () => {
    const m = await armar();
    await sembrarC1(m);
    await m.caso("Caso Ajeno", {}, m.otra.oid);

    const lector = await m.pedir("jobs/export", m.lector.cookie);
    expect(lector.status).toBe(403);
    expect(await lector.json()).toEqual(ROL);

    const op = await entrarComoOperador(m.app, m.h, { email: "operador@prueba.test", nombre: "Operador Prueba", ip: IP });
    const entrada = await llamar(m.h, "POST", `plataforma/orgs/${m.admin.oid}/impersonate`, { cookie: op.cookie, body: { motivo: "Revisar una operación con error" } });
    expect(entrada.status).toBe(200);
    const soporte = await m.pedir("jobs/export", cookieDe(entrada));
    expect(soporte.status).toBe(403);
    expect(await soporte.json()).toEqual(ROL);
    expect(await m.exportadas()).toEqual([]);

    const ajena = await m.filas(await m.pedir("jobs/export", m.otra.cookie));
    expect(ajena.slice(1).map((f) => f[1])).toEqual(["Caso Ajeno"]);
    expect((await m.pedir("jobs/export", "")).status).toBe(401);

    const subs = m.store.paraEmpresa(m.admin.oid).collection<Ent>("suscripciones");
    const [sub] = await subs.find();
    await subs.update(sub.id, (s) => {
      s.estado = "suspendida";
      s.suspendidaPor = "operador";
    });
    const suspendida = await m.filas(await m.pedir("jobs/export"));
    expect(suspendida).toHaveLength(3);
  });

  it("C6 · sin reports en el pack no hay reportes", async () => {
    // gemelo de presencia: con `reports` las dos rutas existen
    const con = await armar();
    expect((await con.pedir("jobs/export")).status).toBe(200);
    expect((await con.pedir("reports/monthly", con.lector.cookie)).status).toBe(200);

    const m = await armar(packPrueba(null));
    await sembrarC1(m);
    const antes = await m.bitacora();
    for (const res of [await m.pedir("jobs/export"), await m.pedir("reports/monthly", m.lector.cookie)]) {
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual(NO_RUTA);
    }
    expect(await m.bitacora()).toEqual(antes);
  });
});

describe("RF-74 · vista mensual", () => {
  const reporte = async (m: Mundo, mes: string) => {
    const res = await m.pedir(`reports/monthly?month=${mes}`, m.lector.cookie);
    expect(res.status).toBe(200);
    return res.json();
  };

  it("C7 · operaciones del mes por grupo y etapa", async () => {
    const m = await armar();
    const a = await m.grupo("cat_a", "Grupo A");
    const b = await m.grupo("cat_b", "Grupo B");
    const de = (createdAt: string, stage: string, grupo?: string, extra: Record<string, unknown> = {}) =>
      m.caso(`Caso ${createdAt}`, { createdAt, stage, selections: grupo ? { grupos: grupo } : {}, ...extra });
    await de("2027-02-03T12:00:00.000Z", "uno", a);
    await de("2027-02-10T12:00:00.000Z", "dos", a);
    await de("2027-02-20T12:00:00.000Z", "dos", a, { archivedAt: "2027-02-25T12:00:00.000Z" });
    await de("2027-03-01T02:30:00.000Z", "tres", b);
    await de("2027-02-05T12:00:00.000Z", "uno");
    await de("2027-01-31T12:00:00.000Z", "uno", a);
    await de("2027-03-01T12:00:00.000Z", "uno", a);
    await m.caso("Caso Ajeno", { createdAt: "2027-02-10T12:00:00.000Z", stage: "uno" }, m.otra.oid);

    const r = await reporte(m, "2027-02");
    expect(r.month).toBe("2027-02");
    expect(r.total).toBe(5);
    expect(r.byGroup).toEqual([
      { group: "Grupo A", total: 3, counts: { uno: 1, dos: 2, tres: 0 } },
      { group: "Grupo B", total: 1, counts: { uno: 0, dos: 0, tres: 1 } },
      { group: null, total: 1, counts: { uno: 1, dos: 0, tres: 0 } },
    ]);
  });

  it("C8 · tiempo promedio por etapa", async () => {
    vi.setSystemTime(new Date("2027-03-15T12:00:00.000Z"));
    const m = await armar();
    const historia = (uno: string, dos: string, tres: string) => [
      { stage: "uno", at: uno, by: "sistema" },
      { stage: "dos", at: dos, by: "sistema" },
      { stage: "tres", at: tres, by: "sistema" },
    ];
    await m.caso("Caso A", { createdAt: "2027-02-01T12:00:00.000Z", stage: "tres", stageHistory: historia("2027-02-01T00:00:00.000Z", "2027-02-03T12:00:00.000Z", "2027-02-04T12:00:00.000Z") });
    await m.caso("Caso B", { createdAt: "2027-02-02T12:00:00.000Z", stage: "tres", stageHistory: historia("2027-02-02T00:00:00.000Z", "2027-02-03T00:00:00.000Z", "2027-02-04T00:00:00.000Z") });
    await m.caso("Caso C", { createdAt: "2027-02-03T12:00:00.000Z" });

    expect((await reporte(m, "2027-02")).stageTimes).toEqual([
      { stage: "uno", averageDays: 1.8, jobs: 2 },
      { stage: "dos", averageDays: 1, jobs: 2 },
      { stage: "tres", averageDays: 39.3, jobs: 2 },
    ]);
    expect((await reporte(m, "2026-12")).stageTimes).toEqual(["uno", "dos", "tres"].map((stage) => ({ stage, averageDays: null, jobs: 0 })));
  });

  it("C9 · datos corregidos por campo", async () => {
    const m = await armar();
    const campo = (...cambios: Array<[string | null, string]>) => ({
      value: cambios[cambios.length - 1][1],
      history: cambios.map(([from, to]) => ({ from, to, at: "2027-02-10T12:00:00.000Z", by: "editor@example.com" })),
    });
    await m.caso("Caso X", { createdAt: "2027-02-03T12:00:00.000Z", fields: { a: campo(["1", "2"]), b: campo([null, "x"]) } });
    await m.caso("Caso Y", { createdAt: "2027-02-04T12:00:00.000Z", fields: { a: campo(["3", "4"], ["4", "5"]) } });
    await m.caso("Caso Z", { createdAt: "2027-01-10T12:00:00.000Z", fields: { b: campo(["p", "q"]) } });

    expect((await reporte(m, "2027-02")).corrections).toEqual([{ field: "a", label: "Campo A", jobs: 2 }]);
  });

  it("C10 · mes por omisión, mes no válido y acceso", async () => {
    vi.setSystemTime(new Date("2027-03-15T12:00:00.000Z"));
    const m = await armar();
    const porOmision = await m.pedir("reports/monthly", m.lector.cookie);
    expect(porOmision.status).toBe(200);
    expect((await porOmision.json()).month).toBe("2027-03");
    for (const mes of ["2027-13", "27-02", "abc"]) {
      const res = await m.pedir(`reports/monthly?month=${mes}`, m.lector.cookie);
      expect(res.status, mes).toBe(400);
      expect(await res.json(), mes).toEqual({ error: "Mes no válido" });
    }
    const op = await entrarComoOperador(m.app, m.h, { email: "operador@prueba.test", nombre: "Operador Prueba", ip: IP });
    const entrada = await llamar(m.h, "POST", `plataforma/orgs/${m.admin.oid}/impersonate`, { cookie: op.cookie, body: { motivo: "Revisar una operación con error" } });
    expect(entrada.status).toBe(200);
    expect((await m.pedir("reports/monthly", cookieDe(entrada))).status).toBe(200);
    expect((await m.pedir("reports/monthly", "")).status).toBe(401);
  });
});
