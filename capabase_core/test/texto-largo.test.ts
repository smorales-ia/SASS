/**
 * Tarea 93 · ningún texto se corta en silencio (C1–C9). Datos inventados: `MemoryStore`, carpeta temporal y
 * `LocalGateway` (en C7, un gateway de prueba). Sin red ni base real.
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { normalizeValue } from "../src/engine/values";
import type { LlmGateway } from "../src/ai/gateway";
import type { CatalogItem, FieldDef, Job, Pack } from "../src/types";

const ADMIN = "admin@ejemplo.cl";
const CLAVE = "secreta123";

/** n caracteres en total: «a» y al final la marca `fin` */
const TEXTO = (n: number, fin: string) => "a".repeat(n - fin.length) + fin;

const LARGO = (rotulo: string, largo: string, maximo: string) => `${rotulo}: el texto tiene ${largo} caracteres y el máximo es ${maximo}. Acórtalo y vuelve a guardar.`;
const LEIDO = (largo: string, maximo: string) => `El texto leído tiene ${largo} caracteres, más que el máximo de ${maximo}. Revísalo completo antes de confirmar.`;

const carpetas: string[] = [];
afterEach(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true, maxRetries: 3 });
});

function packPrueba(docxPath: string): Pack {
  return {
    id: "textos",
    name: "Pack de textos",
    branding: { productName: "Prueba", jobNoun: { singular: "trabajo", plural: "trabajos" } },
    documentTypes: [],
    fields: [
      { key: "nombre", label: "Nombre", type: "text", aliases: ["Nombre"] },
      { key: "notas", label: "Notas", type: "longtext" },
      { key: "detalle", label: "Detalle", type: "longtext", fromCatalog: { catalog: "lugares", field: "detalle" } },
    ],
    catalogs: [
      {
        id: "lugares",
        name: "Lugares",
        singular: "Lugar",
        titleField: "nombre",
        fields: [
          { key: "nombre", label: "Nombre", type: "text", required: true },
          { key: "detalle", label: "Detalle", type: "longtext" },
          { key: "tramos", label: "Tramos", type: "rows", columns: [{ key: "unidad", label: "Unidad", type: "text" }] },
        ],
      },
    ],
    templates: [
      {
        id: "doc",
        name: "Documento",
        description: "",
        category: "",
        mode: "fixed",
        review: "required",
        requires: [{ catalog: "lugares", label: "Lugar" }],
        fields: ["nombre", "detalle", "notas"],
        docxPath,
      },
    ],
  };
}

async function mundo(gateway: LlmGateway = new LocalGateway()) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "textos-"));
  carpetas.push(tmp);
  const modelo = path.join(tmp, "modelo.docx");
  await fs.writeFile(modelo, Buffer.from(await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun("{nombre}|{detalle}|{notas}")] })] }] }))));
  const store = new MemoryStore();
  const app = new Capabase({ pack: packPrueba(modelo), dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "files")), gateway, secret: "s" });
  await app.whenReady();
  const h = createHandlers(app) as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>;

  const llamar = async (metodo: string, ruta: string, cookie: string, body?: unknown) => {
    const req = new Request(`http://localhost/api/${ruta}`, {
      method: metodo,
      headers: { origin: "http://localhost", cookie, ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const res = await h[metodo]!(req, { params: Promise.resolve({ path: ruta.split("/") }) });
    return { status: res.status, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0]!, json: (await res.json()) as any };
  };

  const alta = await llamar("POST", "auth/register", "", { orgName: "Empresa Prueba", name: "Admin Prueba", email: ADMIN, password: CLAVE });
  expect(alta.status).toBe(201);
  const cookie = alta.cookie;
  const { session } = await app.login(ADMIN, CLAVE);
  const lugares = () => app.listCatalog(session, "lugares");
  const lugar = async (id: string) => (await lugares()).find((x) => x.id === id)!;

  const esperar = async (id: string, estados: string[]) => {
    for (let i = 0; i < 400; i++) {
      const j = await app.getJob(session, id);
      if (estados.includes(j.status)) return j;
      await new Promise((r) => setTimeout(r, 30));
    }
    throw new Error(`el trabajo no llegó a ${estados.join(" o ")}`);
  };
  /** Un trabajo de `doc` leído hasta `pendiente_revision` */
  const leido = async (lugarId: string, ficha = "Nombre: Ana") => {
    const { id } = await app.createJob(session, { templateId: "doc", selections: { lugares: lugarId } });
    await app.addFiles(session, id, [{ name: "ficha.txt", data: Buffer.from(ficha) }]);
    await app.process(session, id);
    const j = await esperar(id, ["pendiente_revision", "error_extraccion"]);
    expect(j.status, j.error).toBe("pendiente_revision");
    return j;
  };
  const guardar = (jobId: string, changes: Record<string, { value?: string; confirmed?: boolean }>) => llamar("PATCH", `jobs/${jobId}/fields`, cookie, { changes });
  const verJob = async (id: string) => (await llamar("GET", `jobs/${id}`, cookie)).json as Job;

  return { app, store, session, cookie, llamar, lugares, lugar, esperar, leido, guardar, verJob };
}

describe("texto largo y corto", { timeout: 60_000 }, () => {
  it("C1 · un longtext de 12.000 llega entero al documento", async () => {
    const m = await mundo();
    const detalle = TEXTO(12000, "FIN-DETALLE");
    const alta = await m.llamar("POST", "catalogs/lugares", m.cookie, { nombre: "Lugar Uno", detalle });
    expect(alta.status).toBe(201);
    expect((await m.lugar(alta.json.id)).data.detalle).toHaveLength(12000);

    const job = await m.leido(alta.json.id);
    expect(job.fields.detalle!.value).toHaveLength(12000);
    const pend = Object.entries(job.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
    if (pend.length) expect((await m.guardar(job.id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])))).status).toBe(200);
    await m.app.approve(m.session, job.id);
    const generado = await m.esperar(job.id, ["generada", "error_generacion"]);
    expect(generado.status, generado.error).toBe("generada");
    const md = (await m.app.renderOutput(m.session, job.id, generado.outputs[0]!.id, "md")).data as string;
    expect(md).toContain(detalle);
    expect(md).toContain("FIN-DETALLE");
  });

  it("C2 · normalizeValue no corta un longtext ni un text", () => {
    const campo = (type: FieldDef["type"], extra: Partial<FieldDef> = {}): FieldDef => ({ key: "c", label: "C", type, ...extra });
    for (const [type, n] of [["longtext", 30001], ["longtext", 50000], ["text", 301]] as const) {
      const v = normalizeValue(campo(type), TEXTO(n, "Z"))!;
      expect(v, `${type} ${n}`).toHaveLength(n);
      expect(v.endsWith("Z"), `${type} ${n}`).toBe(true);
    }
    expect(normalizeValue(campo("enum", { options: ["Uno"] }), TEXTO(81, "Z"))).toHaveLength(80);
  });

  it("C3 · el mantenedor rechaza un longtext de más de 30.000 sin guardar", async () => {
    const m = await mundo();
    const uno = (await m.llamar("POST", "catalogs/lugares", m.cookie, { nombre: "Lugar Uno", detalle: "Detalle corto" })).json as CatalogItem;
    const error = LARGO("Detalle", "30.001", "30.000");

    const alta = await m.llamar("POST", "catalogs/lugares", m.cookie, { nombre: "Lugar Dos", detalle: TEXTO(30001, "Z") });
    expect(alta.status).toBe(400);
    expect(alta.json.error).toBe(error);
    const cambio = await m.llamar("PATCH", `catalogs/lugares/${uno.id}`, m.cookie, { detalle: TEXTO(30001, "Z") });
    expect(cambio.status).toBe(400);
    expect(cambio.json.error).toBe(error);
    expect((await m.lugares()).map((x) => x.data.nombre)).toEqual(["Lugar Uno"]);
    expect(await m.lugar(uno.id)).toMatchObject({ version: uno.version, data: { detalle: "Detalle corto" } });

    const justo = TEXTO(30000, "Z");
    const altaBien = await m.llamar("POST", "catalogs/lugares", m.cookie, { nombre: "Lugar Dos", detalle: justo });
    expect(altaBien.status).toBe(201);
    const cambioBien = await m.llamar("PATCH", `catalogs/lugares/${uno.id}`, m.cookie, { detalle: justo });
    expect(cambioBien.status).toBe(200);
    expect((await m.lugar(altaBien.json.id)).data.detalle).toBe(justo);
    expect((await m.lugar(uno.id)).data.detalle).toBe(justo);
  });

  it("C4 · el mantenedor rechaza un text de más de 300 sin guardar", async () => {
    const m = await mundo();
    const uno = (await m.llamar("POST", "catalogs/lugares", m.cookie, { nombre: "Lugar Uno" })).json as CatalogItem;

    const a = await m.llamar("POST", "catalogs/lugares", m.cookie, { nombre: TEXTO(301, "Z") });
    expect(a.status).toBe(400);
    expect(a.json.error).toBe(LARGO("Nombre", "301", "300"));
    expect(await m.lugares()).toHaveLength(1);
    const b = await m.llamar("PATCH", `catalogs/lugares/${uno.id}`, m.cookie, { tramos: [{ unidad: TEXTO(301, "Z") }] });
    expect(b.status).toBe(400);
    expect(b.json.error).toBe(LARGO("Unidad", "301", "300"));
    const igual = await m.lugar(uno.id);
    expect(igual.data).toEqual(uno.data);
    expect(igual.version).toBe(uno.version);

    const justo = TEXTO(300, "Z");
    const aBien = await m.llamar("POST", "catalogs/lugares", m.cookie, { nombre: justo });
    expect(aBien.status).toBe(201);
    const bBien = await m.llamar("PATCH", `catalogs/lugares/${uno.id}`, m.cookie, { tramos: [{ unidad: justo }] });
    expect(bBien.status).toBe(200);
    expect((await m.lugar(aBien.json.id)).data.nombre).toBe(justo);
    expect(JSON.parse((await m.lugar(uno.id)).data.tramos!)).toEqual([{ unidad: justo }]);
  });

  it("C5 · la revisión rechaza un longtext de más de 30.000 sin guardar nada", async () => {
    const m = await mundo();
    const uno = (await m.llamar("POST", "catalogs/lugares", m.cookie, { nombre: "Lugar Uno" })).json as CatalogItem;
    const job = await m.leido(uno.id);
    expect((await m.guardar(job.id, { notas: { value: "Nota corta" } })).status).toBe(200);
    const antes = await m.verJob(job.id);

    const mal = await m.guardar(job.id, { nombre: { value: "Beatriz" }, notas: { value: TEXTO(30001, "Z") } });
    expect(mal.status).toBe(400);
    expect(mal.json.error).toBe(LARGO("Notas", "30.001", "30.000"));
    const despues = await m.verJob(job.id);
    expect(despues.fields.nombre).toEqual(antes.fields.nombre);
    expect(despues.fields.notas).toEqual(antes.fields.notas);
    expect(despues.audit).toHaveLength(antes.audit.length);

    const bien = await m.guardar(job.id, { notas: { value: TEXTO(30000, "Z") } });
    expect(bien.status).toBe(200);
    expect((await m.verJob(job.id)).fields.notas!.value).toHaveLength(30000);
  });

  it("C6 · la revisión rechaza un text de más de 300 sin guardar nada", async () => {
    const m = await mundo();
    const uno = (await m.llamar("POST", "catalogs/lugares", m.cookie, { nombre: "Lugar Uno" })).json as CatalogItem;
    const job = await m.leido(uno.id);
    expect((await m.guardar(job.id, { notas: { value: "Nota corta" } })).status).toBe(200);
    const antes = await m.verJob(job.id);
    expect(antes.fields.nombre!.value).toBe("Ana");

    const mal = await m.guardar(job.id, { notas: { value: "Otra nota" }, nombre: { value: TEXTO(301, "Z") } });
    expect(mal.status).toBe(400);
    expect(mal.json.error).toBe(LARGO("Nombre", "301", "300"));
    const despues = await m.verJob(job.id);
    expect(despues.fields.nombre).toEqual(antes.fields.nombre);
    expect(despues.fields.notas).toEqual(antes.fields.notas);
    expect(despues.audit).toHaveLength(antes.audit.length);

    const bien = await m.guardar(job.id, { nombre: { value: TEXTO(300, "Z") } });
    expect(bien.status).toBe(200);
    expect((await m.verJob(job.id)).fields.nombre!.value).toHaveLength(300);
  });

  const lectorIA = (notas: string): LlmGateway => ({
    provider: "prueba",
    configured: true,
    chat: async () => JSON.stringify({ fields: { notas: { value: notas, confidence: 0.95 } } }),
  });

  it("C7 · un longtext leído que se pasa queda entero y por confirmar", async () => {
    const m = await mundo(lectorIA(TEXTO(30001, "Z")));
    const uno = (await m.llamar("POST", "catalogs/lugares", m.cookie, { nombre: "Lugar Uno" })).json as CatalogItem;
    const job = await m.leido(uno.id);
    const notas = job.fields.notas!;
    expect(notas.value).toHaveLength(30001);
    expect(notas).toMatchObject({ requiresConfirmation: true, confirmed: false, note: LEIDO("30.001", "30.000") });
    expect(m.app.pendingApproval(job).unconfirmed).toContain("Notas");

    const n = await mundo(lectorIA(TEXTO(29999, "Z")));
    const dos = (await n.llamar("POST", "catalogs/lugares", n.cookie, { nombre: "Lugar Uno" })).json as CatalogItem;
    const corto = await n.leido(dos.id);
    expect(corto.fields.notas!.value).toHaveLength(29999);
    expect(corto.fields.notas!.note ?? "").not.toContain("caracteres, más que el máximo");
  });

  it("C7 · un longtext del mantenedor que se pasa queda entero y por confirmar", async () => {
    const m = await mundo();
    const orgId = m.session.org.id;
    const ahora = new Date().toISOString();
    // un ítem guardado sin pasar por las rutas (que lo rechazarían)
    await m.store.collection<CatalogItem>("catalog_items").insert({ id: "cat_largo", orgId, catalogId: "lugares", data: { nombre: "Lugar Largo", detalle: TEXTO(30001, "Z") }, version: 1, createdAt: ahora, updatedAt: ahora });
    const job = await m.leido("cat_largo");
    const detalle = job.fields.detalle!;
    expect(detalle.value).toHaveLength(30001);
    expect(detalle).toMatchObject({ origin: "catalog", requiresConfirmation: true, confirmed: false, note: LEIDO("30.001", "30.000") });
  });

  it("C8 · un text leído que se pasa queda entero y por confirmar", async () => {
    const m = await mundo();
    const uno = (await m.llamar("POST", "catalogs/lugares", m.cookie, { nombre: "Lugar Uno" })).json as CatalogItem;
    const job = await m.leido(uno.id, `Nombre: ${TEXTO(301, "Z")}`);
    const nombre = job.fields.nombre!;
    expect(nombre.value).toHaveLength(301);
    expect(nombre.value!.endsWith("Z")).toBe(true);
    expect(nombre).toMatchObject({ requiresConfirmation: true, confirmed: false, note: LEIDO("301", "300") });

    const justo = await m.leido(uno.id, `Nombre: ${TEXTO(300, "Z")}`);
    expect(justo.fields.nombre!.value).toHaveLength(300);
    expect(justo.fields.nombre!.note ?? "").not.toContain("caracteres, más que el máximo");
  });

  it("C9 · lo guardado antes abre sin migración", async () => {
    const m = await mundo();
    const orgId = m.session.org.id;
    const ahora = new Date().toISOString();
    const item: CatalogItem = { id: "cat_antes", orgId, catalogId: "lugares", data: { nombre: TEXTO(300, "Z"), detalle: TEXTO(4000, "Z") }, version: 1, createdAt: ahora, updatedAt: ahora };
    await m.store.collection<CatalogItem>("catalog_items").insert({ ...item, data: { ...item.data } });
    const estado = (value: string) => ({ value, origin: "heuristic" as const, confidence: 0.6, requiresConfirmation: true, confirmed: false, history: [] });
    const job: Job = {
      id: "job_antes",
      orgId,
      createdBy: m.session.user.id,
      name: "Trabajo de antes",
      templateId: "doc",
      status: "pendiente_revision",
      params: { level: "equilibrado", length: "estandar", language: "español" },
      selections: { lugares: item.id },
      files: [],
      fields: { nombre: estado(TEXTO(300, "Z")), notas: estado(TEXTO(4000, "Z")) },
      issues: [],
      steps: [],
      progress: 50,
      outputs: [],
      audit: [],
      createdAt: ahora,
      updatedAt: ahora,
    } as unknown as Job;
    await m.store.collection<Job>("jobs").insert(structuredClone(job));

    const ver = await m.llamar("GET", `jobs/${job.id}`, m.cookie);
    expect(ver.status).toBe(200);
    const confirmar = await m.guardar(job.id, { nombre: { confirmed: true } });
    expect(confirmar.status).toBe(200);
    const cambio = await m.llamar("PATCH", `catalogs/lugares/${item.id}`, m.cookie, { detalle: "Detalle nuevo" });
    expect(cambio.status).toBe(200);

    const despues = await m.verJob(job.id);
    expect(despues.fields.notas!.value).toHaveLength(4000);
    expect(despues.fields.nombre!.value).toHaveLength(300);
    expect(despues.fields.nombre!.confirmed).toBe(true);
    expect(Object.keys(despues).filter((k) => !(k in job))).toEqual([]);
    expect(Object.keys(despues.fields)).toEqual(Object.keys(job.fields));
    expect(despues.fields.notas).toEqual(job.fields.notas);
    const itemDespues = await m.lugar(item.id);
    expect(itemDespues.data).toEqual({ nombre: TEXTO(300, "Z"), detalle: "Detalle nuevo" });
    expect(Object.keys(itemDespues).filter((k) => !(k in item))).toEqual([]);
  });
});
