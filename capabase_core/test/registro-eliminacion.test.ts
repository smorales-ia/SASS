/**
 * Tarea 66 · bloque 6 · RF-75 · registro de acceso, eliminación y retención en el núcleo (C1 a C14 y C25). Pack de prueba
 * sin términos de rubro, `MemoryStore`, `LocalStorage` temporal y `LocalGateway` (sin IA ni red). Datos inventados (RN-12).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";

const INICIO = "2027-03-01T09:00:00.000Z";
const NOMBRE = "Cliente Prueba 11.111.111-1";
const TEXTO = "Informe inventado de prueba.\nSe acordó revisar los contratos vigentes y el presupuesto anual.";
const VISTO = "documento visto";
const DESCARGADO = "documento descargado";
const ROL = { error: "Tu rol no permite esta acción" };
const EDITORA = "editora@prueba.test";

const packPrueba = (extra: Record<string, unknown> = { anonymizeKeeps: ["categorias"] }): Pack =>
  ({
    id: "registro",
    name: "Pack de registro",
    branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
    documentTypes: [],
    fields: [],
    catalogs: ["categorias", "clientes"].map((id) => ({ id, name: id, singular: id, titleField: "nombre", fields: [{ key: "nombre", label: "Nombre", type: "text", required: true }] })),
    templates: [
      {
        id: "resumen",
        name: "Resumen",
        description: "Resumen de prueba",
        category: "Resúmenes",
        mode: "dynamic",
        review: "optional",
        sections: ["Contexto"],
        deliveryPath: (_d: unknown, ctx: { job: { name: string } }) => `Entregas/${ctx.job.name}`,
      },
    ],
    stages: [{ id: "uno", label: "Uno", next: "dos" }, { id: "dos", label: "Dos" }],
    reports: { groupBy: "categorias", path: "/reportes", columns: [{ header: "Nombre", value: (j: { name: string }) => j.name }] },
    ...extra,
  }) as unknown as Pack;

type Handlers = ReturnType<typeof createHandlers>;
type Ent = { id: string } & Record<string, any>;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const [p] = ruta.split("?");
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: p.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

const dirs: string[] = [];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(INICIO));
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

const reloj = (hora: string) => vi.setSystemTime(new Date(`2027-03-01T${hora}.000Z`));
/** Más de 10 minutos: dos vistas del mismo documento no se agrupan */
const pasar = () => vi.setSystemTime(Date.now() + 11 * 60_000);

async function armar(pack: Pack = packPrueba()) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "registro-"));
  dirs.push(dir);
  const store = new MemoryStore();
  const storage = new LocalStorage(path.join(dir, "f"));
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  const motor = async (p: Pack) => {
    const app = new Capabase({ pack: p, dataDir: dir, store, storage, gateway: new LocalGateway(), secret: "s", correo, demo: false });
    await app.whenReady();
    return app;
  };
  const app = await motor(pack);
  const h = createHandlers(app);

  const registrar = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: "Admin Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    return { oid: j.org.id as string, cookie: cookieDe(res) };
  };
  const admin = await registrar("Empresa Prueba", "admin@prueba.test");
  const otra = await registrar("Otra Empresa", "otra@prueba.test");
  const oid = admin.oid;

  const alta = async (id: string, email: string, role: string) => {
    await store.collection<Ent>("users").insert({ id, orgId: oid, email, name: "Persona Prueba", role, correoVerificado: true, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString() });
    const res = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta123" } });
    expect(res.status).toBe(200);
    return { cookie: cookieDe(res) };
  };
  const editora = await alta("usr_editora", EDITORA, "editor");
  const lector = await alta("usr_lector", "lector@prueba.test", "lector");
  const { session: sEditora } = await app.login(EDITORA, "secreta123");

  const jobs = store.paraEmpresa(oid).collection<Ent>("jobs");
  const leer = async (id: string) => (await jobs.get(id)) as Ent;
  /** Operación procesada, con su insumo de texto y su salida entregada */
  const operacion = async (name: string, archivos: Array<[string, string]> = [["acta.txt", TEXTO]]) => {
    const creada = await app.createJob(sEditora, { templateId: "resumen", name });
    await app.addFiles(sEditora, creada.id, archivos.map(([n, t]) => ({ name: n, data: Buffer.from(t) })));
    await app.process(sEditora, creada.id);
    for (let i = 0; i < 300; i++) {
      const j = await app.getJob(sEditora, creada.id);
      if (j.status === "generada") return (await leer(creada.id)) as Ent;
      if (j.status.startsWith("error")) throw new Error(`no se generó: ${j.error}`);
      await new Promise((r) => setTimeout(r, 30));
    }
    throw new Error("timeout al procesar");
  };

  const col = (nombre: string) => store.paraEmpresa(oid).collection<Ent>(nombre);
  const bitacora = () => col("org_audit").find();
  const accesos = async () => (await bitacora()).filter((e) => e.action === VISTO || e.action === DESCARGADO).sort((a, b) => a.at.localeCompare(b.at));
  /** Las líneas que `fn` suma a la bitácora de la empresa */
  const suma = async (fn: () => Promise<unknown>) => {
    const antes = new Set((await bitacora()).map((e) => e.id));
    await fn();
    return (await bitacora()).filter((e) => !antes.has(e.id)).sort((a, b) => a.at.localeCompare(b.at));
  };
  const ver = async (ruta: string, cookie = editora.cookie, estado = 200) => {
    const res = await llamar(h, "GET", ruta, { cookie });
    expect(res.status, `${ruta}: ${res.status}`).toBe(estado);
    await res.arrayBuffer();
    return res;
  };
  const existe = (rel: string) => storage.exists(rel);
  const carpeta = (rel: string) => `orgs/${oid}/carpeta/${rel}`;

  /** Los correos, enlaces y líneas de acceso de C8: de la operación `a`, de la `b` y sin operación */
  const sembrarAsociados = async (a: string, b: string) => {
    const adjunto = `orgs/${oid}/correos/cin_a/adjunto.txt`;
    await storage.put(adjunto, Buffer.from("Adjunto inventado"));
    const at = new Date().toISOString();
    await col("correos_entrada").insert({ id: "cin_a", orgId: oid, jobId: a, attachmentPath: adjunto, attachmentName: "adjunto.txt", createdAt: at });
    await col("correos_entrada").insert({ id: "cin_b", orgId: oid, jobId: b, createdAt: at });
    await col("correos_entrada").insert({ id: "cin_libre", orgId: oid, status: "por_asociar", createdAt: at });
    await col("enlaces_seguimiento").insert({ id: "enl_a", orgId: oid, jobId: a });
    await col("enlaces_seguimiento").insert({ id: "enl_b", orgId: oid, jobId: b });
    await col("org_audit").insert({ id: "aud_a", orgId: oid, at, by: EDITORA, action: VISTO, detail: "acta.txt", jobId: a, docId: "fil_x" });
    await col("org_audit").insert({ id: "aud_b", orgId: oid, at, by: EDITORA, action: VISTO, detail: "acta.txt", jobId: b, docId: "fil_y" });
    await col("org_audit").insert({ id: "aud_login", orgId: oid, at, by: EDITORA, action: "inicio de sesión" });
    return { adjunto };
  };
  const idsDe = async (nombre: string) => (await col(nombre).find()).map((x) => x.id).sort();

  const ajustes = async (patch: Record<string, unknown>) => {
    await store.collection<Ent>("orgs").update(oid, (o) => void Object.assign(o.settings, patch));
  };

  return { app, h, store, storage, motor, oid, admin, otra, editora, lector, sEditora, jobs, leer, operacion, col, bitacora, accesos, suma, ver, existe, carpeta, sembrarAsociados, idsDe, ajustes };
}

describe("RF-75 · registro de acceso", () => {
  it("C1 · ver y descargar un insumo queda en la bitácora", async () => {
    const m = await armar();
    const job = await m.operacion(NOMBRE);
    const acta = job.files[0].id as string;
    const linea = { by: EDITORA, detail: "acta.txt", jobId: job.id, docId: acta };
    const base = `jobs/${job.id}/files/${acta}`;

    pasar();
    const nuevas = await m.suma(async () => {
      await m.ver(base);
      await m.ver(`${base}?download=1`);
    });
    expect(nuevas).toHaveLength(2);
    expect(nuevas.map((e) => e.action).sort()).toEqual([DESCARGADO, VISTO]);
    for (const e of nuevas) expect(e).toMatchObject(linea);

    pasar();
    const texto = await m.suma(() => m.ver(`${base}/text`));
    expect(texto).toHaveLength(1);
    expect(texto[0]).toMatchObject({ ...linea, action: VISTO });

    pasar();
    const delLector = await m.suma(() => m.ver(base, m.lector.cookie));
    expect(delLector).toHaveLength(1);
    expect(delLector[0]).toMatchObject({ ...linea, by: "lector@prueba.test", action: VISTO });

    const despues = await m.leer(job.id);
    expect(despues.updatedAt).toBe(job.updatedAt);
    expect(despues.audit).toEqual(job.audit);
  });

  it("C2 · ver y descargar una salida queda en la bitácora", async () => {
    const m = await armar();
    const job = await m.operacion(NOMBRE);
    const sal = job.outputs[0];
    const base = `jobs/${job.id}/outputs/${sal.id}`;
    const casos: Array<[string, string, string, string]> = [
      ["format=blocks", m.editora.cookie, VISTO, `${sal.name}.json`],
      ["format=docx", m.editora.cookie, DESCARGADO, `${sal.name}.docx`],
      ["format=pdf", m.lector.cookie, VISTO, `${sal.name}.pdf`],
      ["format=pdf&download=1", m.lector.cookie, DESCARGADO, `${sal.name}.pdf`],
    ];
    for (const [query, cookie, action, detail] of casos) {
      pasar();
      const nuevas = await m.suma(() => m.ver(`${base}?${query}`, cookie));
      expect(nuevas, query).toHaveLength(1);
      expect(nuevas[0], query).toMatchObject({ action, detail, jobId: job.id, docId: sal.id });
    }
  });

  it("C3 · un documento que no existe o ajeno no deja registro", async () => {
    const m = await armar();
    const job = await m.operacion(NOMBRE);
    const acta = job.files[0].id as string;
    // gemelo de presencia: lo que sí existe deja su línea
    expect(await m.suma(() => m.ver(`jobs/${job.id}/files/${acta}`))).toHaveLength(1);

    const totales = async () => [(await m.bitacora()).length, (await m.store.paraEmpresa(m.otra.oid).collection<Ent>("org_audit").find()).length];
    const antes = await totales();
    const file = await llamar(m.h, "GET", `jobs/${job.id}/files/fil_inventado`, { cookie: m.editora.cookie });
    expect(file.status).toBe(404);
    expect(await file.json()).toEqual({ error: "El archivo no existe" });
    const out = await llamar(m.h, "GET", `jobs/${job.id}/outputs/out_inventada`, { cookie: m.editora.cookie });
    expect(out.status).toBe(404);
    expect(await out.json()).toEqual({ error: "El documento generado no existe" });
    await m.ver(`jobs/${job.id}/files/${acta}`, m.otra.cookie, 404);
    expect(await totales()).toEqual(antes);
  });

  it("C4 · filtro de texto y operación en la bitácora", async () => {
    const m = await armar();
    const job = await m.operacion(NOMBRE);
    const acta = job.files[0].id as string;
    pasar();
    await m.ver(`jobs/${job.id}/files/${acta}`);
    await m.ver(`jobs/${job.id}/files/${acta}?download=1`);
    await m.ver(`jobs/${job.id}/files/${acta}?download=1`, m.lector.cookie);
    await m.ver(`jobs/${job.id}/outputs/${job.outputs[0].id}?format=docx`);
    const renombrada = `${NOMBRE} renombrada`;
    await m.jobs.update(job.id, (j) => void (j.name = renombrada));

    const auditoria = async (query: string) => {
      const res = await llamar(m.h, "GET", `audit?limit=500&${query}`, { cookie: m.admin.cookie });
      expect(res.status).toBe(200);
      return (await res.json()).items as Ent[];
    };
    const bajadas = await auditoria("q=DESCARGADO");
    expect(bajadas).toHaveLength(3);
    for (const e of bajadas) expect(e).toMatchObject({ action: DESCARGADO, source: "organizacion", jobId: job.id, jobName: renombrada });

    const texto = (e: Ent) => [e.by, e.action, e.detail ?? "", e.jobName ?? ""].join(" | ").toLowerCase();
    const todas = await auditoria("");
    for (const [query, buscado] of [
      ["q=editora%40prueba", "editora@prueba"],
      ["q=acta", "acta"],
      ["q=Cliente%20Prueba", "cliente prueba"],
    ]) {
      const items = await auditoria(query);
      expect(items.length, query).toBeGreaterThan(0);
      expect(items.length, query).toBeLessThan(todas.length);
      expect(items.length, query).toBe(todas.filter((e) => texto(e).includes(buscado)).length);
      for (const e of items) expect(texto(e), query).toContain(buscado);
    }
    expect(await auditoria("q=DESCARGADO&from=2027-03-01&to=2027-03-01")).toHaveLength(3);
    expect(await auditoria("q=DESCARGADO&from=2027-03-02")).toEqual([]);

    const editora = await llamar(m.h, "GET", "audit?q=acta", { cookie: m.editora.cookie });
    expect(editora.status).toBe(403);
    expect(await editora.json()).toEqual(ROL);
  });

  it("C5 · cada exportación a Excel deja una línea", async () => {
    const m = await armar();
    for (const name of [NOMBRE, "Operación Alfa Uno", "Operación Alfa Dos"]) await m.app.createJob(m.sEditora, { templateId: "resumen", name });
    const nuevas = await m.suma(async () => {
      await m.ver("jobs/export?q=Alfa");
      pasar();
      await m.ver("jobs/export?q=Alfa%20Dos");
    });
    expect(nuevas.map((e) => [e.by, e.action, e.detail])).toEqual([
      [EDITORA, "lista exportada", "2 filas"],
      [EDITORA, "lista exportada", "1 fila"],
    ]);
    for (const e of nuevas) expect(e.jobId).toBeUndefined();
  });

  it("C25 · las vistas repetidas en 10 minutos dejan una línea", async () => {
    const m = await armar();
    const job = await m.operacion(NOMBRE);
    const acta = job.files[0].id as string;
    const sal = job.outputs[0];
    const base = `jobs/${job.id}/files/${acta}`;

    reloj("10:00:00");
    await m.ver(base);
    reloj("10:01:00");
    await m.ver(`${base}?download=1`);
    reloj("10:02:00");
    await m.ver(`${base}?download=1`);
    reloj("10:05:00");
    await m.ver(base, m.lector.cookie);
    await m.ver(`jobs/${job.id}/outputs/${sal.id}?format=blocks`);
    reloj("10:09:59");
    await m.ver(`${base}/text`);
    reloj("10:10:00");
    await m.ver(base);
    reloj("10:15:00");
    await m.ver(base);

    const lineas = await m.accesos();
    const de = (by: string, action: string, docId: string) => lineas.filter((e) => e.by === by && e.action === action && e.docId === docId).map((e) => e.at.slice(11, 19));
    expect(de(EDITORA, VISTO, acta)).toEqual(["10:00:00", "10:10:00"]);
    expect(de(EDITORA, DESCARGADO, acta)).toEqual(["10:01:00", "10:02:00"]);
    expect(de("lector@prueba.test", VISTO, acta)).toEqual(["10:05:00"]);
    expect(de(EDITORA, VISTO, sal.id)).toEqual(["10:05:00"]);

    const exportaciones = await m.suma(async () => {
      await m.ver("org/export", m.admin.cookie);
      await m.ver("org/export", m.admin.cookie);
    });
    expect(exportaciones.map((e) => e.action)).toEqual(["datos exportados", "datos exportados"]);
  });
});

describe("RF-75 · eliminación", () => {
  it("C6 · borrar una operación borra lo que la app dejó en su carpeta", async () => {
    const m = await armar();
    const a = await m.operacion(NOMBRE);
    const b = await m.operacion("Operación Beta", [["beta.txt", TEXTO]]);
    expect(a.files[0].folderCopy).toBe(`Entregas/${NOMBRE}/acta.txt`);
    const salida = m.carpeta(a.outputs[0].deliveredTo);
    const copia = m.carpeta(`Entregas/${NOMBRE}/acta.txt`);
    const deB = [m.carpeta(b.outputs[0].deliveredTo), m.carpeta("Entregas/Operación Beta/beta.txt"), `orgs/${m.oid}/trabajos/${b.id}`];
    for (const rel of [salida, copia, `orgs/${m.oid}/trabajos/${a.id}`, ...deB]) expect(await m.existe(rel), rel).toBe(true);

    expect((await llamar(m.h, "DELETE", `jobs/${a.id}`, { cookie: m.editora.cookie })).status).toBe(200);
    for (const rel of [salida, copia, `orgs/${m.oid}/trabajos/${a.id}`, m.carpeta(`Entregas/${NOMBRE}`)]) expect(await m.existe(rel), rel).toBe(false);
    for (const rel of deB) expect(await m.existe(rel), rel).toBe(true);
  });

  it("C7 · lo antiguo solo se borra si es la copia exacta", async () => {
    const m = await armar();
    const a = await m.operacion(NOMBRE, [["acta.txt", TEXTO], ["otro.txt", "Otro texto inventado de prueba."]]);
    await m.jobs.update(a.id, (j) => {
      for (const f of j.files) delete f.folderCopy;
    });
    const acta = m.carpeta(`Entregas/${NOMBRE}/acta.txt`);
    const otro = m.carpeta(`Entregas/${NOMBRE}/otro.txt`);
    await m.storage.put(otro, Buffer.from("Contenido distinto, escrito por la persona."));
    expect(await m.existe(acta)).toBe(true);

    expect((await llamar(m.h, "DELETE", `jobs/${a.id}`, { cookie: m.editora.cookie })).status).toBe(200);
    expect(await m.existe(acta)).toBe(false);
    expect(await m.existe(otro)).toBe(true);
    expect(await m.existe(m.carpeta(`Entregas/${NOMBRE}`))).toBe(true);
  });

  it("C8 · correos, enlaces y accesos de la operación se borran con ella", async () => {
    const m = await armar();
    const a = await m.operacion(NOMBRE);
    const b = await m.operacion("Operación Beta");
    const { adjunto } = await m.sembrarAsociados(a.id, b.id);

    expect((await llamar(m.h, "DELETE", `jobs/${a.id}`, { cookie: m.editora.cookie })).status).toBe(200);
    expect(await m.idsDe("correos_entrada")).toEqual(["cin_b", "cin_libre"]);
    expect(await m.existe(adjunto)).toBe(false);
    expect(await m.idsDe("enlaces_seguimiento")).toEqual(["enl_b"]);
    const lineas = await m.idsDe("org_audit");
    expect(lineas).not.toContain("aud_a");
    expect(lineas).toContain("aud_b");
    expect(lineas).toContain("aud_login");
  });

  it("C9 · la limpieza conoce los correos y los enlaces de la operación", async () => {
    const MODULO: string = "../src/engine/retencion";
    const mod = (await import(/* @vite-ignore */ MODULO)) as { COLECCIONES_DE_TRABAJO: unknown; VENTANA_VISTA_MS: number };
    expect(mod.COLECCIONES_DE_TRABAJO).toEqual([
      { coleccion: "correos_entrada", rutas: ["attachmentPath"] },
      { coleccion: "enlaces_seguimiento", rutas: [] },
    ]);
    expect(mod.VENTANA_VISTA_MS).toBe(600_000);
  });

  it("C10 · sin permiso no se borra nada", async () => {
    const m = await armar();
    const a = await m.operacion(NOMBRE);
    const b = await m.operacion("Operación Beta");
    const { adjunto } = await m.sembrarAsociados(a.id, b.id);
    const intactos = async () => {
      for (const rel of [adjunto, m.carpeta(a.outputs[0].deliveredTo), m.carpeta(`Entregas/${NOMBRE}/acta.txt`), `orgs/${m.oid}/trabajos/${a.id}`]) expect(await m.existe(rel), rel).toBe(true);
      expect(await m.idsDe("correos_entrada")).toEqual(["cin_a", "cin_b", "cin_libre"]);
      expect(await m.idsDe("enlaces_seguimiento")).toEqual(["enl_a", "enl_b"]);
      expect(await m.idsDe("org_audit")).toContain("aud_a");
      expect(await m.leer(a.id)).toBeTruthy();
    };
    const borrar = (cookie: string) => llamar(m.h, "DELETE", `jobs/${a.id}`, { cookie });

    const lector = await borrar(m.lector.cookie);
    expect(lector.status).toBe(403);
    expect(await lector.json()).toEqual(ROL);
    expect((await borrar(m.otra.cookie)).status).toBe(404);
    const subs = m.col("suscripciones");
    const [sub] = await subs.find();
    await subs.update(sub.id, (s) => {
      s.estado = "suspendida";
      s.suspendidaPor = "operador";
    });
    const suspendida = await borrar(m.editora.cookie);
    expect(suspendida.status).toBe(402);
    expect((await suspendida.json()).code).toBe("cuenta_suspendida");
    await intactos();
  });
});

describe("RF-75 · retención", () => {
  it("C11 · ajustes de retención", async () => {
    const m = await armar();
    const patch = (body: unknown, cookie = m.admin.cookie) => llamar(m.h, "PATCH", "settings", { cookie, body });
    const settings = async () => (await m.store.collection<Ent>("orgs").get(m.oid))!.settings;
    expect((await settings()).retentionMode).toBeUndefined();

    const nuevas = await m.suma(async () => expect((await patch({ retentionMode: "anonimizar", retentionDays: 730 })).status).toBe(200));
    expect(await settings()).toMatchObject({ retentionMode: "anonimizar", retentionDays: 730 });
    expect(nuevas).toHaveLength(1);
    expect(nuevas[0].action).toBe("ajustes cambiados");
    expect(nuevas[0].detail).toContain("al vencer la retención: — → anonimizar");
    expect(nuevas[0].detail).toContain("días de retención: 90 → 730");

    const antes = await settings();
    for (const body of [{ retentionMode: "otro" }, { retentionDays: -1 }, { retentionDays: 2.5 }, { retentionDays: 3651 }, { retentionDays: "30" }]) {
      const res = await patch(body);
      expect(res.status, JSON.stringify(body)).toBe(400);
      expect(await res.json()).toEqual({ error: "Retención no válida" });
      expect(await settings()).toEqual(antes);
    }
    expect((await patch({ retentionDays: 30 }, m.editora.cookie)).status).toBe(403);
    expect(await settings()).toEqual(antes);
  });

  it("C12 · plazo por omisión del pack sin migrar lo existente", async () => {
    const con = await armar(packPrueba({ defaultRetentionDays: 730 }));
    const nueva = (await con.store.collection<Ent>("orgs").get(con.oid))!.settings;
    expect(nueva.retentionDays).toBe(730);
    expect(nueva.retentionMode).toBeUndefined();

    const sin = await armar();
    expect((await sin.store.collection<Ent>("orgs").get(sin.oid))!.settings.retentionDays).toBe(90);
    const otroMotor = await sin.motor(packPrueba({ defaultRetentionDays: 730 }));
    await otroMotor.purgeExpired();
    expect((await sin.store.collection<Ent>("orgs").get(sin.oid))!.settings.retentionDays).toBe(90);
  });

  const haceDias = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

  it("C13 · la purga borra con la misma limpieza", async () => {
    const m = await armar();
    const a = await m.operacion(NOMBRE);
    const b = await m.operacion("Operación Beta");
    const c = await m.operacion("Operación Gama");
    const { adjunto } = await m.sembrarAsociados(a.id, b.id);
    const salida = m.carpeta(a.outputs[0].deliveredTo);
    await m.jobs.update(a.id, (j) => void (j.updatedAt = haceDias(31)));
    await m.jobs.update(b.id, (j) => void (j.updatedAt = haceDias(29)));
    await m.jobs.update(c.id, (j) => {
      j.updatedAt = haceDias(31);
      j.status = "extrayendo";
    });

    await m.ajustes({ retentionDays: 0 });
    await m.app.purgeExpired();
    expect((await m.jobs.find()).map((j) => j.id).sort()).toEqual([a.id, b.id, c.id].sort());

    await m.ajustes({ retentionDays: 30 });
    const [antesB, antesC] = [await m.leer(b.id), await m.leer(c.id)];
    await m.app.purgeExpired();
    expect((await m.jobs.find()).map((j) => j.id).sort()).toEqual([b.id, c.id].sort());
    expect([await m.leer(b.id), await m.leer(c.id)]).toEqual([antesB, antesC]);
    for (const rel of [adjunto, salida, m.carpeta(`Entregas/${NOMBRE}`), `orgs/${m.oid}/trabajos/${a.id}`]) expect(await m.existe(rel), rel).toBe(false);
    expect(await m.idsDe("correos_entrada")).toEqual(["cin_b", "cin_libre"]);
    expect(await m.idsDe("enlaces_seguimiento")).toEqual(["enl_b"]);
    expect(await m.idsDe("org_audit")).not.toContain("aud_a");
  });

  it("C14 · anonimizar conserva solo fechas, mantenedores y etapas", async () => {
    const m = await armar();
    const a = await m.operacion(NOMBRE);
    const b = await m.operacion("Operación Beta");
    const { adjunto } = await m.sembrarAsociados(a.id, b.id);
    const salida = m.carpeta(a.outputs[0].deliveredTo);
    const historia = [
      { stage: "uno", at: haceDias(40), by: EDITORA },
      { stage: "dos", at: haceDias(35), by: "sistema" },
    ];
    await m.jobs.update(a.id, (j) => {
      j.updatedAt = haceDias(31);
      j.stage = "dos";
      j.stageHistory = historia;
      j.assignee = "usr_editora";
      j.selections = { categorias: "cat_categoria", clientes: "cat_cliente" };
      j.selectionSnapshots = { categorias: { nombre: "Categoría Prueba" }, clientes: { nombre: "Cliente Prueba" } };
    });
    await m.ajustes({ retentionDays: 30, retentionMode: "anonimizar" });
    const antes = await m.leer(a.id);
    await m.app.purgeExpired();

    const x = await m.leer(a.id);
    expect(x).toBeTruthy();
    const base = ["id", "orgId", "createdBy", "name", "templateId", "status", "params", "selections", "selectionSnapshots", "files", "fields", "issues", "outputs", "comparisons", "steps", "progress", "audit", "createdAt", "updatedAt", "archivedAt", "anonymizedAt"];
    const opcionales = ["startedAt", "finishedAt", "stage", "stageHistory"].filter((k) => antes[k] !== undefined);
    expect(Object.keys(x).filter((k) => x[k] !== undefined).sort()).toEqual([...base, ...opcionales].sort());
    for (const k of ["id", "orgId", "templateId", "status", "progress", "createdAt", "updatedAt", "startedAt", "finishedAt", "stage"]) expect(x[k], k).toEqual(antes[k]);
    expect(x.stageHistory).toEqual(historia.map((e) => ({ ...e, by: "" })));
    expect(x.name).toBe(String(a.id).slice(-8).toUpperCase());
    expect(x.selections).toEqual({ categorias: "cat_categoria" });
    expect(x.selectionSnapshots).toEqual({ categorias: { nombre: "Categoría Prueba" } });
    for (const k of ["files", "issues", "outputs", "comparisons", "steps", "audit"]) expect(x[k], k).toEqual([]);
    expect(x.fields).toEqual({});
    expect(x.params).toEqual({});
    expect(x.createdBy).toBe("");
    expect(Number.isNaN(Date.parse(x.anonymizedAt))).toBe(false);
    expect(Number.isNaN(Date.parse(x.archivedAt))).toBe(false);
    for (const dato of ["Cliente Prueba", "11.111.111-1", "acta.txt", EDITORA]) expect(JSON.stringify(x), dato).not.toContain(dato);

    for (const rel of [adjunto, salida, m.carpeta(`Entregas/${NOMBRE}`), `orgs/${m.oid}/trabajos/${a.id}`]) expect(await m.existe(rel), rel).toBe(false);
    expect(await m.idsDe("correos_entrada")).toEqual(["cin_b", "cin_libre"]);
    expect(await m.idsDe("enlaces_seguimiento")).toEqual(["enl_b"]);
    expect(await m.idsDe("org_audit")).not.toContain("aud_a");

    await m.app.purgeExpired();
    expect(await m.leer(a.id)).toEqual(x);
    const lista = await llamar(m.h, "GET", "jobs?archived=1", { cookie: m.admin.cookie });
    expect(((await lista.json()).items as Ent[]).map((j) => j.id)).toContain(a.id);
    expect((await llamar(m.h, "GET", `jobs/${a.id}`, { cookie: m.admin.cookie })).status).toBe(200);
  });
});
