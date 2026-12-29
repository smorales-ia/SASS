/**
 * Tarea 65 · RF-64 · validaciones cruzadas en el núcleo (C1 a C12, C14 y C21 a C25). Datos inventados (RN-12); base
 * MemoryStore, archivos en una carpeta temporal, `LocalGateway` (sin IA) y `fetch` simulado: nunca red ni base real.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import * as servidor from "../src/server";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "../src/server";
import { api } from "../src/client";
import { hashPassword } from "../src/auth/auth";
import type { FieldDef, FieldValue, Issue, Job, Pack, Session, StoredFile } from "../src/types";

// ───────────── lo que RF-64 agrega (forma fijada por la spec) ─────────────
interface Config {
  fields: Array<{ key: string; documentTypes: string[] }>;
  identityField?: string;
  people?: Array<{ identityField: string; fields: Record<string, string> }>;
}
interface Cruce {
  field: string;
  values: Array<{ value: string; fileId: string; fileName: string; quote: string }>;
  chosen?: { value: string | null; by: string; at: string };
}
type Archivo = StoredFile & { identityValue?: string; identityConfirmed?: { reason: string; by: string; at: string } };
type Aviso = Issue & { fileId?: string };
type Trabajo = Job & { crossChecks?: Cruce[] };
interface Doc {
  fileId: string;
  name: string;
  documentType: string;
  text: string;
}
type CrossCheckFn = (config: Config, fields: FieldDef[], docs: Doc[], values: Record<string, FieldValue>) => { checks: Cruce[]; identities: Record<string, string> };
type ConfirmarFn = (s: Session, id: string, fileId: string, reason: string) => Promise<unknown>;

function crossCheck(config: Config, fields: FieldDef[], docs: Doc[], values: Record<string, FieldValue>) {
  const fn = (servidor as unknown as { crossCheck?: CrossCheckFn }).crossCheck;
  expect(typeof fn, "crossCheck exportado por src/server.ts").toBe("function");
  return fn!(config, fields, docs, values);
}

function confirmar(app: Capabase, ...args: Parameters<ConfirmarFn>) {
  const fn = (app as unknown as { confirmFileIdentity?: ConfirmarFn }).confirmFileIdentity;
  expect(typeof fn, "app.confirmFileIdentity").toBe("function");
  return fn!.apply(app, args);
}

// ───────────── pack de prueba de la spec ─────────────
const ESTADOS = ["Soltero(a)", "Casado(a)"];
const conSegundo = { key: "cliente2.tiene", equals: "true" };

const campos: FieldDef[] = [
  { key: "cliente.nombre", label: "Nombre", type: "text", aliases: ["Nombre"] },
  { key: "cliente.rut", label: "RUT", type: "rut", aliases: ["RUT"] },
  { key: "fiador.rut", label: "RUT fiador", type: "rut", aliases: ["RUT fiador"] },
  { key: "precio", label: "Precio", type: "money", unit: "UF", decimals: 2, aliases: ["Precio"] },
  { key: "tasa", label: "Tasa", type: "percent", aliases: ["Tasa"] },
  { key: "estadoCivil", label: "Estado civil", type: "enum", options: ESTADOS, aliases: ["Estado civil"] },
  { key: "cliente2.tiene", label: "¿Hay segundo cliente?", type: "boolean", defaultValue: "false" },
  { key: "cliente2.nombre", label: "Nombre del segundo cliente", type: "text", showIf: conSegundo },
  { key: "cliente2.rut", label: "RUT del segundo cliente", type: "rut", showIf: conSegundo },
  { key: "cliente2.estadoCivil", label: "Estado civil del segundo cliente", type: "enum", options: ESTADOS, showIf: conSegundo },
];

const DOS = ["orden", "resumen"];
const config: Config = {
  fields: [
    { key: "cliente.nombre", documentTypes: DOS },
    { key: "cliente.rut", documentTypes: DOS },
    { key: "precio", documentTypes: DOS },
    { key: "tasa", documentTypes: DOS },
    { key: "estadoCivil", documentTypes: ["orden", "certificado"] },
  ],
  identityField: "cliente.rut",
  people: [{ identityField: "cliente2.rut", fields: { "cliente.rut": "cliente2.rut", "cliente.nombre": "cliente2.nombre", estadoCivil: "cliente2.estadoCivil" } }],
};

let tplPath = "";

const pack: Pack & { crossCheck?: Config } = {
  id: "cruces",
  name: "Pack de cruces",
  branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  documentTypes: ["orden", "resumen", "certificado", "otro"].map((id) => ({ id, name: id, keywords: [id] })),
  fields: campos,
  crossCheck: config,
  templates: [
    {
      id: "escritura",
      name: "Escritura de prueba",
      description: "Plantilla fija",
      category: "Escrituras",
      mode: "fixed",
      review: "required",
      fields: campos.map((f) => f.key),
      get docxPath() {
        return tplPath;
      },
      fileName: () => "Escritura de prueba",
    },
  ],
};

// ───────────── documentos inventados ─────────────
type Fuente = [nombre: string, lineas: string[]];

const ORDEN_PRECIO: Fuente = ["orden.txt", ["Precio: 2.400,00 UF"]];
const RESUMEN_PRECIO: Fuente = ["resumen.txt", ["Precio: 2.450,00 UF"]];
const C4_DOCS: Fuente[] = [ORDEN_PRECIO, RESUMEN_PRECIO];
const C6_DOCS: Fuente[] = [
  ["orden.txt", ["RUT: 12.345.678-5", "Estado civil: Soltero(a)"]],
  ["certificado.txt", ["RUT: 11.111.111-1", "Estado civil: Casado(a)"]],
];
const C21_DOCS: Fuente[] = [
  ["orden.txt", ["RUT: 12.345.678-5", "Estado civil: Soltero(a)"]],
  ["certificado-a.txt", ["RUT: 33.333.333-3", "Estado civil: Casado(a)"]],
  ["certificado-b.txt", ["RUT: 33.333.333-3", "Estado civil: Soltero(a)"]],
];

/** Los documentos como los recibe `crossCheck`: id `fil_<nombre sin extensión>` y el tipo según el nombre */
const fuentes = (docs: Fuente[]): Doc[] =>
  docs.map(([name, lineas]) => ({ fileId: `fil_${name.replace(".txt", "")}`, name, documentType: name.replace(/(-[ab])?\.txt$/, ""), text: lineas.join("\n") }));

// ───────────── mundo ─────────────
const carpetas: string[] = [];
afterEach(async () => {
  vi.unstubAllGlobals();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

/** Empresa de prueba con la editora `ana@example.com` y un lector */
async function mundo(delPack: Pack = pack) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "cruces-"));
  carpetas.push(tmp);
  tplPath = path.join(tmp, "plantilla.docx");
  const correo = { proveedor: "consola" as const, enviar: async () => undefined };
  const store = new MemoryStore();
  const app = new Capabase({ pack: delPack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "s", correo });
  await app.whenReady();
  await app.register({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "secreta123" });
  const [admin] = await store.collection<any>("users").find({ email: "admin@prueba.test" });
  const oid = admin.orgId as string;
  await store.collection<any>("users").update(admin.id, (u) => {
    u.correoVerificado = true;
  });
  for (const [email, rol] of [["ana@example.com", "editor"], ["lector@prueba.test", "lector"]] as const) {
    await store.collection<any>("users").insert({ id: `usr_${rol}`, orgId: oid, email, name: `Persona ${rol}`, role: rol, correoVerificado: true, passwordHash: await hashPassword("secreta456"), createdAt: new Date().toISOString() } as never);
  }
  const { session: editor } = await app.login("ana@example.com", "secreta456");
  const { session: lector } = await app.login("lector@prueba.test", "secreta456");
  const jobs = store.paraEmpresa(oid).collection<any>("jobs");
  return { app, store, editor, lector, jobs };
}

type Mundo = Awaited<ReturnType<typeof mundo>>;

const leer = async (m: Mundo, id: string) => (await m.app.getJob(m.editor, id)) as Trabajo;
const avisos = (j: Job, code: string) => (j.issues as Aviso[]).filter((i) => i.code === code);
const cruce = (j: Trabajo, field: string) => j.crossChecks?.find((c) => c.field === field);
const archivo = (j: Job, nombre: string) => j.files.find((f) => f.name === nombre) as Archivo;

async function procesar(m: Mundo, id: string) {
  await m.app.process(m.editor, id);
  const t0 = Date.now();
  for (;;) {
    const j = await leer(m, id);
    if (j.status === "pendiente_revision") return j;
    if (j.status === "error_extraccion" || Date.now() - t0 > 20_000) throw new Error(`no llegó a revisión (estado ${j.status}, error ${j.error})`);
    await new Promise((r) => setTimeout(r, 25));
  }
}

async function operacion(m: Mundo, docs: Fuente[]) {
  const job = await m.app.createJob(m.editor, { templateId: "escritura", name: "Operación de prueba" });
  await m.app.addFiles(
    m.editor,
    job.id,
    docs.map(([name, lineas]) => ({ name, data: Buffer.from(lineas.join("\n")) })),
  );
  return procesar(m, job.id);
}

const ISO = expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);

const MENSAJE_C4 = "Precio: los documentos no coinciden (2.400,00 UF en orden.txt; 2.450,00 UF en resumen.txt). Elige el valor que corresponde.";
const MENSAJE_C6 = "certificado.txt parece ser de otra persona (RUT 11.111.111-1). Quítalo de los insumos o confirma que corresponde y escribe el motivo.";

describe("RF-64 · cruce puro", () => {
  it("C1 · dos documentos con distinto precio dan una diferencia", () => {
    const { checks } = crossCheck(config, campos, fuentes(C4_DOCS), {});
    expect(checks).toEqual([
      {
        field: "precio",
        values: [
          { value: "2400", fileId: "fil_orden", fileName: "orden.txt", quote: "Precio: 2.400,00 UF" },
          { value: "2450", fileId: "fil_resumen", fileName: "resumen.txt", quote: "Precio: 2.450,00 UF" },
        ],
      },
    ]);
  });

  it("C2 · el mismo valor escrito distinto no es diferencia", () => {
    const { checks } = crossCheck(
      config,
      campos,
      fuentes([
        ["orden.txt", ["Precio: 2.400 UF", "Nombre: MARÍA PÉREZ SOTO", "RUT: 12.345.678-5", "Tasa: 4,5%"]],
        ["resumen.txt", ["Precio: 2.400,00 UF", "Nombre: María  Pérez Soto", "RUT: 12345678-5", "Tasa: 4,50%"]],
      ]),
      {},
    );
    expect(checks).toEqual([]);
  });

  it("C3 · documentos fuera de la declaración o sin el dato no se comparan", () => {
    const { checks } = crossCheck(config, campos, fuentes([ORDEN_PRECIO, ["otro.txt", ["Precio: 9.999,00 UF"]], ["resumen.txt", ["Texto inventado"]]]), {});
    expect(checks).toEqual([]);
  });

  const VALORES_DOS = { "cliente.rut": "12.345.678-5", "cliente2.tiene": "true", "cliente2.rut": "33.333.333-3" };

  it("C21 · los documentos del segundo cliente cruzan sus propios datos", () => {
    const { checks, identities } = crossCheck(config, campos, fuentes(C21_DOCS), VALORES_DOS);
    expect(identities["fil_certificado-a"]).toBe("33.333.333-3");
    expect(identities["fil_certificado-b"]).toBe("33.333.333-3");
    expect(checks).toEqual([
      {
        field: "cliente2.estadoCivil",
        values: [
          expect.objectContaining({ value: "Casado(a)", fileName: "certificado-a.txt" }),
          expect.objectContaining({ value: "Soltero(a)", fileName: "certificado-b.txt" }),
        ],
      },
    ]);
  });

  it("C22 · sin segundo cliente no se cruzan sus datos", () => {
    const { checks } = crossCheck(config, campos, fuentes(C21_DOCS), { ...VALORES_DOS, "cliente2.tiene": "false" });
    expect(checks).toEqual([]);
  });

  it("C23 · con segundo cliente, un documento sin RUT no aporta datos de persona", () => {
    const docs = fuentes([
      ["orden.txt", ["Nombre: Ana Prueba Uno", "RUT: 12.345.678-5", "Precio: 2.400,00 UF"]],
      ["resumen.txt", ["Nombre: Berta Prueba Dos", "Precio: 2.450,00 UF"]],
    ]);
    const solo = crossCheck(config, campos, docs, { "cliente.rut": "12.345.678-5", "cliente2.tiene": "false" });
    expect(solo.checks.map((c) => c.field).sort()).toEqual(["cliente.nombre", "precio"]);
    const dos = crossCheck(config, campos, docs, VALORES_DOS);
    expect(dos.checks.map((c) => c.field)).toEqual(["precio"]);
  });

  it("C24 · un dato que se lee dos veces distinto en un documento no se usa", () => {
    const { checks, identities } = crossCheck(
      config,
      campos,
      fuentes([
        ["orden.txt", ["Nombre: Ana Prueba Uno", "RUT: 12.345.678-5", "Nombre: Berta Prueba Dos", "RUT: 33.333.333-3", "Precio: 2.400,00 UF"]],
        ["resumen.txt", ["RUT: 12.345.678-5", "Nombre: Berta Prueba Dos", "Precio: 2.450,00 UF"]],
      ]),
      VALORES_DOS,
    );
    expect(Object.keys(identities)).not.toContain("fil_orden");
    expect(identities.fil_resumen).toBe("12.345.678-5");
    expect(checks.map((c) => c.field)).toEqual(["precio"]);
  });
});

describe("RF-64 · en la operación", () => {
  it("C4 · tras leer, la diferencia queda guardada y bloquea aprobar", async () => {
    const m = await mundo();
    const job = await operacion(m, C4_DOCS);
    expect(job.crossChecks?.map((c) => c.field)).toEqual(["precio"]);
    expect(job.crossChecks![0]!.values.map((v) => [v.value, v.fileName])).toEqual([
      ["2400", "orden.txt"],
      ["2450", "resumen.txt"],
    ]);
    expect(job.crossChecks![0]!.chosen).toBeUndefined();
    expect(job.issues).toContainEqual({ level: "error", field: "precio", code: "cruce", message: MENSAJE_C4 });
    await expect(m.app.approve(m.editor, job.id)).rejects.toMatchObject({ status: 409, message: expect.stringContaining("Precio: los documentos no coinciden") });
  }, 30_000);

  it("C4 · los documentos que comparten un valor van juntos en el mensaje", async () => {
    const m = await mundo();
    const job = await operacion(m, [...C4_DOCS, ["orden-b.txt", ["Precio: 2.400,00 UF"]]]);
    expect(avisos(job, "cruce").map((i) => i.message)).toEqual([
      "Precio: los documentos no coinciden (2.400,00 UF en orden.txt, orden-b.txt; 2.450,00 UF en resumen.txt). Elige el valor que corresponde.",
    ]);
  }, 30_000);

  it("C5 · guardar un valor resuelve la diferencia", async () => {
    const m = await mundo();
    for (const valor of ["2450", "2400"]) {
      const job = await operacion(m, C4_DOCS);
      expect(avisos(job, "cruce"), valor).toHaveLength(1);
      await m.app.reviewFields(m.editor, job.id, { precio: { value: valor } });
      const despues = await leer(m, job.id);
      expect(despues.fields.precio!.value, valor).toBe(valor);
      if (valor === "2450") expect(despues.fields.precio!.origin).toBe("user");
      expect(cruce(despues, "precio")?.chosen, valor).toEqual({ value: valor, by: "ana@example.com", at: ISO });
      expect(avisos(despues, "cruce"), valor).toEqual([]);
    }
  }, 30_000);

  it("C6 · un insumo con otro RUT bloquea la aprobación", async () => {
    const m = await mundo();
    const job = await operacion(m, C6_DOCS);
    expect(job.fields["cliente.rut"]!.value).toBe("12.345.678-5");
    const cert = archivo(job, "certificado.txt");
    expect(cert.identityValue).toBe("11.111.111-1");
    expect(job.issues).toContainEqual({ level: "error", code: "otra-persona", fileId: cert.id, message: MENSAJE_C6 });
    expect(cruce(job, "estadoCivil")).toBeUndefined();
    await expect(m.app.approve(m.editor, job.id)).rejects.toMatchObject({ status: 409, message: expect.stringContaining("parece ser de otra persona") });
  }, 30_000);

  it("C7 · el documento de otra persona de la operación no se marca ni se compara", async () => {
    const m = await mundo();
    const job = await operacion(m, [
      ["orden.txt", ["RUT: 12.345.678-5", "Estado civil: Soltero(a)", "RUT fiador: 22.222.222-2"]],
      ["certificado.txt", ["RUT: 22.222.222-2", "Estado civil: Casado(a)"]],
    ]);
    expect(job.fields["fiador.rut"]!.value).toBe("22.222.222-2");
    expect(archivo(job, "certificado.txt").identityValue).toBe("22.222.222-2");
    expect(avisos(job, "otra-persona")).toEqual([]);
    expect(cruce(job, "estadoCivil")).toBeUndefined();
  }, 30_000);

  it("C8 · confirmar con motivo desbloquea y queda en la bitácora", async () => {
    const m = await mundo();
    const job = await operacion(m, C6_DOCS);
    const cert = archivo(job, "certificado.txt");
    expect(avisos(job, "otra-persona")).toHaveLength(1);
    await confirmar(m.app, m.editor, job.id, cert.id, "  Es de la misma persona; el RUT está mal escrito  ");
    const despues = await leer(m, job.id);
    expect(archivo(despues, "certificado.txt").identityConfirmed).toEqual({ reason: "Es de la misma persona; el RUT está mal escrito", by: "ana@example.com", at: ISO });
    expect(avisos(despues, "otra-persona")).toEqual([]);
    expect(despues.audit.at(-1)).toMatchObject({ by: "ana@example.com", action: "insumo de otra persona confirmado", detail: "certificado.txt · Es de la misma persona; el RUT está mal escrito" });

    const otra = await operacion(m, C6_DOCS);
    const largo = `${"a".repeat(500)}${"b".repeat(100)}`;
    await confirmar(m.app, m.editor, otra.id, archivo(otra, "certificado.txt").id, largo);
    expect(archivo(await leer(m, otra.id), "certificado.txt").identityConfirmed?.reason).toBe("a".repeat(500));
  }, 30_000);

  it("C9 · motivo vacío, lector y archivo inexistente no escriben nada", async () => {
    const m = await mundo();
    const job = await operacion(m, C6_DOCS);
    const cert = archivo(job, "certificado.txt");
    const antes = (await leer(m, job.id)).audit.length;
    await expect((async () => confirmar(m.app, m.editor, job.id, cert.id, "   "))()).rejects.toMatchObject({ status: 400, message: "Escribe el motivo." });
    await expect((async () => confirmar(m.app, m.lector, job.id, cert.id, "Motivo de prueba"))()).rejects.toMatchObject({ status: 403, message: "Tu rol no permite esta acción" });
    await expect((async () => confirmar(m.app, m.editor, job.id, "fil_inexistente", "Motivo de prueba"))()).rejects.toMatchObject({ status: 404, message: "El archivo no existe" });
    const despues = await leer(m, job.id);
    expect(archivo(despues, "certificado.txt").identityConfirmed).toBeUndefined();
    expect(despues.audit).toHaveLength(antes);
  }, 30_000);

  it("C10 · quitar el archivo recalcula diferencias y avisos", async () => {
    const m = await mundo();
    const job = await operacion(m, C4_DOCS);
    expect(cruce(job, "precio")).toBeDefined();
    await m.app.removeFile(m.editor, job.id, archivo(job, "resumen.txt").id);
    const sinResumen = await leer(m, job.id);
    expect(cruce(sinResumen, "precio")).toBeUndefined();
    expect(avisos(sinResumen, "cruce")).toEqual([]);

    const ajeno = await operacion(m, C6_DOCS);
    expect(avisos(ajeno, "otra-persona")).toHaveLength(1);
    await m.app.removeFile(m.editor, ajeno.id, archivo(ajeno, "certificado.txt").id);
    expect(avisos(await leer(m, ajeno.id), "otra-persona")).toEqual([]);
  }, 30_000);

  it("C11 · volver a leer conserva elecciones y confirmaciones", async () => {
    const m = await mundo();
    const job = await operacion(m, [
      ["orden.txt", ["RUT: 12.345.678-5", "Precio: 2.400,00 UF"]],
      RESUMEN_PRECIO,
      ["certificado.txt", ["RUT: 11.111.111-1"]],
    ]);
    await m.app.reviewFields(m.editor, job.id, { precio: { value: "2450" } });
    await confirmar(m.app, m.editor, job.id, archivo(job, "certificado.txt").id, "Motivo de prueba");
    const antes = await leer(m, job.id);
    expect(cruce(antes, "precio")?.chosen?.value).toBe("2450");

    const despues = await procesar(m, job.id);
    expect(cruce(despues, "precio")?.chosen).toEqual(cruce(antes, "precio")!.chosen);
    expect(archivo(despues, "certificado.txt").identityConfirmed).toEqual(archivo(antes, "certificado.txt").identityConfirmed);
    expect(avisos(despues, "cruce")).toEqual([]);
    expect(avisos(despues, "otra-persona")).toEqual([]);
  }, 30_000);

  it("C12 · sin declaración y con datos viejos nada cambia", async () => {
    const sin = await mundo({ ...pack, crossCheck: undefined } as Pack);
    const libre = await operacion(sin, C4_DOCS);
    expect(libre.crossChecks).toEqual([]);
    expect(libre.files).toHaveLength(2); // gemelo de presencia
    expect(libre.files.filter((f) => "identityValue" in f)).toEqual([]);

    const m = await mundo();
    const job = await operacion(m, C4_DOCS);
    await m.jobs.update(job.id, (x: Trabajo) => {
      delete x.crossChecks;
      x.issues = [];
      for (const f of x.files as Archivo[]) delete f.identityValue;
    });
    await m.app.reviewFields(m.editor, job.id, { "cliente.nombre": { value: "Persona Inventada" } });
    const despues = await leer(m, job.id);
    expect(despues.fields["cliente.nombre"]!.value).toBe("Persona Inventada");
    expect(avisos(despues, "cruce")).toEqual([]);
    expect(avisos(despues, "otra-persona")).toEqual([]);
  }, 30_000);

  it("C25 · al agregar el segundo cliente en la revisión se cruzan sus datos", async () => {
    const m = await mundo();
    const job = await operacion(m, C21_DOCS);
    expect(job.fields["cliente2.tiene"]!.value).toBe("false");
    expect(avisos(job, "otra-persona")).toHaveLength(2);

    await m.app.reviewFields(m.editor, job.id, { "cliente2.tiene": { value: "true" }, "cliente2.rut": { value: "33.333.333-3" } });
    const despues = await leer(m, job.id);
    expect(avisos(despues, "otra-persona")).toEqual([]);
    expect(cruce(despues, "cliente2.estadoCivil")).toBeDefined();
    expect(cruce(despues, "cliente2.estadoCivil")!.chosen).toBeUndefined();
    const mensaje = "Estado civil del segundo cliente: los documentos no coinciden (Casado(a) en certificado-a.txt; Soltero(a) en certificado-b.txt). Elige el valor que corresponde.";
    expect(despues.issues).toContainEqual({ level: "error", field: "cliente2.estadoCivil", code: "cruce", message: mensaje });
    await expect(m.app.approve(m.editor, job.id)).rejects.toMatchObject({ status: 409, message: expect.stringContaining(mensaje) });

    await m.app.reviewFields(m.editor, job.id, { "cliente2.estadoCivil": { value: "Casado(a)" } });
    const elegido = await leer(m, job.id);
    expect(cruce(elegido, "cliente2.estadoCivil")?.chosen?.value).toBe("Casado(a)");
    expect(avisos(elegido, "cruce")).toEqual([]);
  }, 30_000);
});

describe("RF-64 · SDK", () => {
  it("C14 · el SDK llama la ruta de confirmar", async () => {
    const fetchFalso = vi.fn(async (_url: string, _init?: RequestInit) => new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchFalso);
    const fn = (api as unknown as { confirmFileIdentity?: (id: string, fileId: string, reason: string) => Promise<unknown> }).confirmFileIdentity;
    expect(typeof fn, "api.confirmFileIdentity").toBe("function");
    await fn!("job_1", "fil_1", "Motivo de prueba");
    expect(fetchFalso).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFalso.mock.calls[0]!;
    expect(url).toBe("/api/jobs/job_1/files/fil_1/confirm-identity");
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe('{"reason":"Motivo de prueba"}');
  });
});
