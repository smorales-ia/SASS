/**
 * Tarea 66 · bloque 1 · RF-71 · cierre dentro del mismo trabajo (C1 a C16 y C36). Pack P de la spec (sin términos de
 * rubro), `MemoryStore`, `LocalStorage` temporal y `LocalGateway` (sin IA ni red). Datos inventados (RN-12).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, UserFacingError, createHandlers, joinRel } from "../src/server";
import { api } from "../src/client";
import { hashPassword } from "../src/auth/auth";
import type { GeneratedOutput, Job, Pack, Session, StoredFile } from "../src/types";

// ───────────── forma que la spec agrega (RF-71 §3) ─────────────
type JobC = Omit<Job, "files" | "outputs"> & {
  files: Array<StoredFile & { closing?: boolean }>;
  outputs: Array<GeneratedOutput & { replacedBy?: string }>;
  closing?: { templateId: string; status: string; issues: Array<{ level: string; message: string }>; error?: string };
  stage?: string;
  stageHistory?: Array<{ stage: string; at: string; by: string }>;
};

const TEXTO_402 = "Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.";
const SIN_DOCUMENTO = "Primero aprueba los datos y genera el documento.";
const ARCHIVO_R = "Nombre: Otra Persona\nNúmero de registro: 4521";
const RUTAS_CIERRE = ["files", "process", "approve"] as const;

/** Falla inventada para C13: `null` genera normal */
let falla: Error | null = null;

const carpeta = (_d: unknown, ctx: { job: Job }) => `Clientes/${ctx.job.name}`;
const nombreDe = (d: Record<string, unknown>) => String((d.cliente as { nombre?: string } | undefined)?.nombre ?? "");
const bloques = (titulo: string) => (d: Record<string, unknown>) => [{ type: "paragraph" as const, runs: [{ text: `${titulo} ${nombreDe(d)}` }] }];

function packPrueba(conEtapas = false): Pack {
  const base = { category: "Pruebas", description: "Plantilla fija de prueba", mode: "fixed" as const, deliveryPath: carpeta };
  return {
    id: "cierre",
    name: "Pack de cierre",
    branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
    documentTypes: [],
    fields: [
      { key: "cliente.nombre", label: "Nombre del cliente", type: "text", aliases: ["Nombre"] },
      { key: "registro.numero", label: "Número de registro", type: "text", humanReview: true, aliases: ["Número de registro"] },
      { key: "registro.nota", label: "Nota del registro", type: "text" },
    ],
    catalogs: [],
    templates: [
      {
        ...base, id: "doc", name: "Documento", review: "required", fields: ["cliente.nombre"], companions: ["doc-borrador"],
        closing: { templateId: "doc-cierre", replaces: "doc-borrador", compare: "vb" },
        renderBlocks: bloques("Documento"), fileName: (d: Record<string, unknown>) => `Documento ${nombreDe(d)}`,
      },
      { ...base, id: "doc-borrador", name: "Borrador del cierre", review: "none", hidden: true, fields: ["cliente.nombre"], renderBlocks: bloques("Borrador de"), fileName: (d: Record<string, unknown>) => `Cierre (borrador) ${nombreDe(d)}` },
      {
        ...base, id: "doc-cierre", name: "Cierre", review: "required", hidden: true, fields: ["cliente.nombre", "registro.numero", "registro.nota"],
        renderBlocks: (d: Record<string, unknown>) => {
          if (falla) throw falla;
          return bloques("Cierre de")(d);
        },
        fileName: (d: Record<string, unknown>) => `Cierre ${nombreDe(d)}`,
      },
      { ...base, id: "simple", name: "Simple", review: "required", fields: ["cliente.nombre"], renderBlocks: bloques("Simple"), fileName: (d: Record<string, unknown>) => `Simple ${nombreDe(d)}` },
    ],
    validations: [
      {
        id: "registro-4",
        description: "Registro de 4 dígitos",
        templates: ["doc-cierre"],
        check: (v: Record<string, unknown>) => (/^\d{4}$/.test(String(v["registro.numero"] ?? "")) ? [] : [{ level: "error" as const, field: "registro.numero", message: "El número de registro debe tener 4 dígitos" }]),
      },
    ],
    compare: [{ id: "vb", name: "Cotejo de prueba", fields: ["cliente.nombre"], approvalText: "Conforme." }],
    ...(conEtapas
      ? {
          stages: [
            { id: "uno", label: "Uno", next: "dos" },
            { id: "dos", label: "Dos", enters: [{ on: "status:generada", templates: ["doc"] }] },
            { id: "tres", label: "Tres", enters: [{ on: "field:registro.numero" }] },
            { id: "cuatro", label: "Cuatro", enters: [{ on: "closing:generada", templates: ["doc"] }] },
          ],
        }
      : {}),
  } as unknown as Pack;
}

// ───────────── utilidades ─────────────
type Handlers = ReturnType<typeof createHandlers>;
async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; form?: FormData } = {}) {
  const [p, query] = ruta.split("?");
  const req = new Request(`http://localhost/api/${p}${query ? `?${query}` : ""}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: p.split("/") }) });
}
function formulario(nombre: string, contenido: string) {
  const f = new FormData();
  f.append("files", new File([contenido], nombre));
  return f;
}

const carpetas: string[] = [];
afterEach(async () => {
  falla = null;
  vi.unstubAllGlobals();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function esperar(app: Capabase, s: Session, id: string, listo: (j: JobC) => boolean) {
  const t0 = Date.now();
  for (;;) {
    const j = (await app.getJob(s, id)) as unknown as JobC;
    if (listo(j)) return j;
    if (Date.now() - t0 > 10_000) throw new Error(`timeout (estado ${j.status}, cierre ${j.closing?.status}, error ${j.error ?? j.closing?.error})`);
    await new Promise((r) => setTimeout(r, 30));
  }
}

/** IA inventada: guarda lo que se le pide leer y responde con `campos`; `espera` retiene la lectura del cierre */
class IaFalsa {
  readonly provider = "prueba";
  readonly configured = true;
  pedidos: string[] = [];
  espera: Promise<void> | null = null;
  constructor(private campos: Record<string, string>) {}
  async chat(mensajes: unknown): Promise<string> {
    this.pedidos.push(JSON.stringify(mensajes));
    if (this.espera) await this.espera;
    return JSON.stringify({ fields: Object.fromEntries(Object.entries(this.campos).map(([k, value]) => [k, { value, confidence: 0.3 }])) });
  }
}

/** El pack P con un campo del cierre que solo escribe la persona */
function packConManual(): Pack {
  const p = packPrueba();
  p.fields.push({ key: "registro.folio", label: "Folio a mano", type: "text", manual: true } as Pack["fields"][number]);
  (p.templates.find((x) => x.id === "doc-cierre")!.fields as string[]).push("registro.folio");
  return p;
}

async function armar(conEtapas = false, opciones: { ia?: IaFalsa; pack?: Pack } = {}) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "cierre-"));
  carpetas.push(tmp);
  const store = new MemoryStore();
  const storage = new LocalStorage(path.join(tmp, "files"));
  const app = new Capabase({ pack: opciones.pack ?? packPrueba(conEtapas), dataDir: tmp, store, storage, gateway: opciones.ia ?? new LocalGateway(), secret: "secreto-de-prueba" });
  await app.whenReady();
  const h = createHandlers(app);
  const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
  const registrar = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: "Admin Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const cuerpo = (await res.json()) as { org: { id: string } };
    return { oid: cuerpo.org.id, cookie: cookieDe(res) };
  };
  const admin = await registrar("Empresa Prueba", "admin@example.com");
  const otra = await registrar("Otra Empresa", "otra@example.com");
  const alta = async (id: string, email: string, role: string) => {
    await store.collection<{ id: string }>("users").insert({ id, orgId: admin.oid, email, name: id, role, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString() } as never);
    const res = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta123" } });
    expect(res.status).toBe(200);
    return cookieDe(res);
  };
  const editor = await alta("usr_editor", "editor@example.com", "editor");
  const lector = await alta("usr_lector", "lector@example.com", "lector");
  const { session: s } = await app.login("editor@example.com", "secreta123");

  const leer = async (id: string) => (await app.getJob(s, id)) as unknown as JobC;
  const leido = async (templateId = "doc") => {
    const j = await app.createJob(s, { templateId, name: "Ana Prueba" });
    await app.addFiles(s, j.id, [{ name: "ficha.txt", data: Buffer.from("Nombre: Ana Prueba") }]);
    await app.process(s, j.id);
    return esperar(app, s, j.id, (x) => ["pendiente_revision", "error_extraccion"].includes(x.status));
  };
  const confirmar = async (id: string) => {
    const j = await leer(id);
    const pend = Object.entries(j.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
    if (pend.length) await app.reviewFields(s, id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
  };
  const aprobar = async (id: string) => {
    await confirmar(id);
    const antes = (await leer(id)).outputs.length;
    await app.approve(s, id);
    return esperar(app, s, id, (x) => x.status === "error_generacion" || (x.status === "generada" && x.outputs.length > antes));
  };
  /** «Trabajo D» de la spec (con el pack PE, «DE») */
  const trabajoD = async (templateId = "doc") => {
    const j = await leido(templateId);
    const g = await aprobar(j.id);
    expect(g.status).toBe("generada");
    return g;
  };
  const cierre = (accion: (typeof RUTAS_CIERRE)[number], id: string, cookie = editor) =>
    llamar(h, "POST", `jobs/${id}/closing/${accion}`, { cookie, ...(accion === "files" ? { form: formulario("registro.txt", ARCHIVO_R) } : { body: {} }) });
  const campos = (id: string, changes: Record<string, { value?: string | null; confirmed?: boolean }>) => llamar(h, "PATCH", `jobs/${id}/fields`, { cookie: editor, body: { changes } });
  const leerCierre = async (id: string) => {
    expect((await cierre("files", id)).status).toBe(200);
    expect((await cierre("process", id)).status).toBe(200);
    return esperar(app, s, id, (x) => ["pendiente_revision", "error_extraccion"].includes(x.closing?.status ?? ""));
  };
  const aprobarCierre = async (id: string) => {
    await confirmar(id);
    expect((await cierre("approve", id)).status).toBe(200);
    return esperar(app, s, id, (x) => ["generada", "error_generacion"].includes(x.closing?.status ?? ""));
  };
  /** D con el cierre leído y todo confirmado */
  const listoParaCerrar = async () => {
    const d = await trabajoD();
    await leerCierre(d.id);
    await confirmar(d.id);
    return leer(d.id);
  };
  const enCarpeta = async (id: string) => (await app.folderListing(s, id)).entries.map((e) => e.name);
  const salidaMd = async (id: string, salida: string) => {
    const res = await llamar(h, "GET", `jobs/${id}/outputs/${salida}?format=md`, { cookie: editor });
    expect(res.status).toBe(200);
    return res.text();
  };
  return { app, store, storage, h, s, admin, otra, editor, lector, leer, leido, confirmar, aprobar, trabajoD, cierre, campos, leerCierre, aprobarCierre, listoParaCerrar, enCarpeta, salidaMd };
}

const de = (j: JobC, templateId: string) => j.outputs.filter((o) => o.templateId === templateId);
const deEtapa = (j: JobC) => j.audit.filter((a) => a.action === "etapa").map(({ by, action, detail }) => ({ by, action, detail }));

describe("RF-71 · cierre dentro del mismo trabajo", () => {
  it("C1 · GET pack entrega el cierre de la plantilla", async () => {
    const m = await armar();
    const pack = (await (await llamar(m.h, "GET", "pack")).json()) as { templates: Array<{ id: string; closing?: unknown }> };
    expect(pack.templates.find((t) => t.id === "doc")?.closing).toEqual({ templateId: "doc-cierre", replaces: "doc-borrador", compare: "vb" });
    expect(pack.templates.find((t) => t.id === "simple")).toBeDefined();
    expect(pack.templates.find((t) => t.id === "simple")).not.toHaveProperty("closing");
  });

  it("C2 · sin cierre declarado responde 409", async () => {
    const m = await armar();
    const j = await m.trabajoD("simple");
    for (const accion of RUTAS_CIERRE) {
      const res = await m.cierre(accion, j.id);
      expect(res.status, accion).toBe(409);
      expect(await res.json()).toMatchObject({ error: "Este trabajo no tiene cierre." });
    }
    expect(await m.leer(j.id)).toEqual(j);
  });

  it("C3 · sin documento principal generado no hay cierre", async () => {
    const m = await armar();
    const sinSalidas = await m.leido();
    const d = await m.trabajoD();
    expect((await m.campos(d.id, { "cliente.nombre": { value: "Ana Prueba Dos" } })).status).toBe(200);
    for (const id of [sinSalidas.id, d.id]) {
      const antes = await m.leer(id);
      expect(antes.status).toBe("pendiente_revision");
      for (const accion of ["files", "approve"] as const) {
        const res = await m.cierre(accion, id);
        expect(res.status, accion).toBe(409);
        expect(await res.json()).toMatchObject({ error: SIN_DOCUMENTO });
      }
      const j = await m.leer(id);
      expect(j.files).toEqual(antes.files);
      expect(j.closing).toBeUndefined();
    }
  });

  it("C4 · los archivos del cierre quedan marcados en el mismo trabajo", async () => {
    const m = await armar();
    const d = await m.trabajoD();
    const res = await m.cierre("files", d.id);
    expect(res.status).toBe(200);
    expect((await res.json()) as unknown).toMatchObject({ job: { id: d.id }, rejected: [] });
    const j = await m.leer(d.id);
    expect(j.files.filter((f) => f.closing).map((f) => f.name)).toEqual(["registro.txt"]);
    expect(j.files).toHaveLength(d.files.length + 1);
    expect(j.status).toBe("generada");
    expect(j.closing).toMatchObject({ status: "documentos_cargados", templateId: "doc-cierre" });
    expect(j.audit).toHaveLength(d.audit.length + 1);
    const malo = await llamar(m.h, "POST", `jobs/${d.id}/closing/files`, { cookie: m.editor, form: formulario("x.exe", "MZ inventado") });
    expect(malo.status).toBe(200);
    const principal = await llamar(m.h, "POST", `jobs/${d.id}/files`, { cookie: m.editor, form: formulario("x.exe", "MZ inventado") });
    const motivo = ((await principal.json()) as { rejected: Array<{ name: string; reason: string }> }).rejected;
    expect(motivo).toHaveLength(1);
    expect(((await malo.json()) as { rejected: unknown }).rejected).toEqual(motivo);
    expect((await m.leer(d.id)).files).toHaveLength(j.files.length);
  });

  it("C5 · leer el cierre sin archivos responde 400", async () => {
    const m = await armar();
    const d = await m.trabajoD();
    const res = await m.cierre("process", d.id);
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: "Agrega al menos un archivo" });
  });

  it("C6 · leer el cierre no toca los datos aprobados", async () => {
    const m = await armar();
    const d = await m.trabajoD();
    const j = await m.leerCierre(d.id);
    expect(j.closing?.status).toBe("pendiente_revision");
    expect(j.fields["registro.numero"]).toMatchObject({ value: "4521", requiresConfirmation: true });
    expect(j.fields["registro.nota"]?.value).toBeNull();
    expect(j.fields["cliente.nombre"]).toEqual(d.fields["cliente.nombre"]);
    expect(j.fields["cliente.nombre"]?.value).toBe("Ana Prueba");
    expect(j.status).toBe("generada");
    expect(j.issues).toEqual(d.issues);
    expect(de(j, "doc")).toHaveLength(1);
    expect(j.comparisons).toHaveLength(d.comparisons.length + 1);
    expect(j.comparisons.at(-1)).toMatchObject({ configId: "vb", fileName: "registro.txt" });
  });

  it("C7 · la lectura principal ignora los archivos del cierre", async () => {
    const m = await armar();
    const d = await m.trabajoD();
    expect((await m.cierre("files", d.id)).status).toBe(200);
    await m.app.process(m.s, d.id);
    const j = await esperar(m.app, m.s, d.id, (x) => ["pendiente_revision", "error_extraccion"].includes(x.status));
    expect(j.status).toBe("pendiente_revision");
    expect(j.fields["cliente.nombre"]?.value).toBe("Ana Prueba");
    expect(j.files.map((f) => f.name)).toContain("registro.txt");
  });

  it("C8 · revisar campos del cierre no cambia el documento principal", async () => {
    const m = await armar();
    const d = await m.trabajoD();
    await m.leerCierre(d.id);
    expect((await m.campos(d.id, { "registro.nota": { value: "Nota inventada" } })).status).toBe(200);
    let j = await m.leer(d.id);
    expect(j.status).toBe("generada");
    expect(j.fields["registro.nota"]).toMatchObject({ value: "Nota inventada", origin: "user" });
    expect(j.fields["registro.nota"]?.history).toHaveLength(1);
    expect((await m.campos(d.id, { "registro.numero": { value: "45" } })).status).toBe(200);
    j = await m.leer(d.id);
    const mensaje = "El número de registro debe tener 4 dígitos";
    expect(j.closing?.issues.map((i) => i.message)).toContain(mensaje);
    expect(j.issues.map((i) => i.message)).not.toContain(mensaje);
    expect((await m.campos(d.id, { "cliente.nombre": { value: "Ana Prueba Dos" } })).status).toBe(200);
    expect((await m.leer(d.id)).status).toBe("pendiente_revision");
  });

  it("C9 · el cierre no se aprueba sin revisión", async () => {
    const m = await armar();
    const d = await m.trabajoD();
    await m.leerCierre(d.id);
    const sinConfirmar = await m.cierre("approve", d.id);
    expect(sinConfirmar.status).toBe(409);
    const primero = (await sinConfirmar.json()) as { error: string; code?: string };
    expect(primero.code).toBe("revision_incompleta");
    expect(primero.error).toMatch(/^Falta confirmar: /);
    expect(primero.error).toContain("Número de registro");
    expect((await m.campos(d.id, { "registro.numero": { value: "45", confirmed: true } })).status).toBe(200);
    const conError = await m.cierre("approve", d.id);
    expect(conError.status).toBe(409);
    expect(((await conError.json()) as { error: string }).error).toContain("Corrige: El número de registro debe tener 4 dígitos");
    expect((await m.leer(d.id)).outputs).toEqual(d.outputs);
  });

  it("C10 · el cierre reemplaza al borrador en la carpeta y conserva los dos", async () => {
    const m = await armar();
    const antes = await m.listoParaCerrar();
    const borrador = de(antes, "doc-borrador")[0];
    const nombreBorrador = borrador.deliveredTo!.split("/").pop()!;
    expect(await m.enCarpeta(antes.id)).toContain(nombreBorrador);
    const md = await m.salidaMd(antes.id, borrador.id);
    const j = await m.aprobarCierre(antes.id);
    expect(j.closing?.status).toBe("generada");
    expect(j.outputs.map((o) => o.templateId)).toEqual(["doc", "doc-borrador", "doc-cierre"]);
    expect(de(j, "doc-borrador")[0].replacedBy).toBe(de(j, "doc-cierre")[0].id);
    const archivos = await m.enCarpeta(j.id);
    expect(archivos).toContain("Cierre Ana Prueba.docx");
    expect(archivos).not.toContain(nombreBorrador);
    expect(await m.salidaMd(j.id, borrador.id)).toBe(md);
    expect(j.status).toBe("generada");
    expect(j.audit.slice(antes.audit.length).some((a) => a.detail?.includes("Cierre Ana Prueba (v1)"))).toBe(true);
  });

  it("C11 · no se borra un borrador editado en la carpeta", async () => {
    const m = await armar();
    const antes = await m.listoParaCerrar();
    const borrador = de(antes, "doc-borrador")[0];
    const rel = joinRel(m.app.orgFolderRoot(antes.orgId), borrador.deliveredTo!);
    await m.storage.put(rel, Buffer.from("editado fuera de la app"));
    const j = await m.aprobarCierre(antes.id);
    expect(j.closing?.status).toBe("generada");
    expect((await m.storage.get(rel)).toString("utf8")).toBe("editado fuera de la app");
    expect(de(j, "doc-cierre")).toHaveLength(1);
    expect(de(j, "doc-borrador")[0].replacedBy).toBe(de(j, "doc-cierre")[0].id);
    expect(j.audit.slice(antes.audit.length).some((a) => a.detail?.includes("El borrador de la carpeta se modificó fuera de la app y se dejó donde estaba."))).toBe(true);
  });

  it("C12 · regenerar el documento no revive el borrador reemplazado", async () => {
    const m = await armar();
    const listo = await m.listoParaCerrar();
    const cerrado = await m.aprobarCierre(listo.id);
    expect(cerrado.closing?.status).toBe("generada");
    expect((await m.campos(cerrado.id, { "cliente.nombre": { value: "Ana Prueba Dos" } })).status).toBe(200);
    const j = await m.aprobar(cerrado.id);
    expect(j.status).toBe("generada");
    expect(j.outputs).toHaveLength(cerrado.outputs.length + 1);
    expect(j.outputs.at(-1)).toMatchObject({ templateId: "doc", version: 2 });
    expect(de(j, "doc-borrador")).toHaveLength(1);
    expect((await m.enCarpeta(j.id)).filter((n) => n.startsWith("Cierre (borrador)"))).toEqual([]);
  });

  it("C13 · una falla al generar el cierre no toca el documento", async () => {
    for (const [error, mensaje] of [
      [new UserFacingError("Falla inventada"), "Falla inventada"],
      [new Error("detalle técnico"), "No pudimos generar el documento. Tus datos y archivos están a salvo."],
    ] as const) {
      const m = await armar();
      const antes = await m.listoParaCerrar();
      falla = error;
      const j = await m.aprobarCierre(antes.id);
      expect(j.closing).toMatchObject({ status: "error_generacion", error: mensaje });
      expect(j.status).toBe("generada");
      expect(j.outputs).toEqual(antes.outputs);
      falla = null;
    }
  });

  it("C14 · roles, empresas y cuenta suspendida", async () => {
    const m = await armar();
    const d = await m.trabajoD();
    const ajena = await llamar(m.h, "POST", `jobs/${d.id}/approve`, { cookie: m.otra.cookie, body: {} });
    const esperada = { status: ajena.status, body: await ajena.json() };
    for (const accion of RUTAS_CIERRE) {
      const lector = await m.cierre(accion, d.id, m.lector);
      expect(lector.status, `lector ${accion}`).toBe(403);
      expect(await lector.json()).toMatchObject({ error: "Tu rol no permite esta acción" });
      const otra = await m.cierre(accion, d.id, m.otra.cookie);
      expect({ status: otra.status, body: await otra.json() }, `otra empresa ${accion}`).toEqual(esperada);
    }
    const subs = m.store.paraEmpresa(m.admin.oid).collection<{ id: string; estado?: string; suspendidaPor?: string }>("suscripciones");
    const [sub] = await subs.find();
    await subs.update(sub.id, (x) => {
      x.estado = "suspendida";
      x.suspendidaPor = "operador";
    });
    for (const accion of RUTAS_CIERRE) {
      const res = await m.cierre(accion, d.id);
      expect(res.status, `suspendida ${accion}`).toBe(402);
      expect(await res.json()).toEqual({ error: TEXTO_402, code: "cuenta_suspendida" });
    }
    expect(await m.leer(d.id)).toEqual(d);
  });

  it("C15 · el cierre no cuenta como otra operación", async () => {
    const m = await armar();
    const d = await m.trabajoD();
    const uso = (await m.app.account(m.s)).uso.trabajosMes;
    const ids = (await m.app.listJobs(m.s)).items.map((x) => x.id);
    await m.leerCierre(d.id);
    expect((await m.aprobarCierre(d.id)).closing?.status).toBe("generada");
    expect((await m.app.account(m.s)).uso.trabajosMes).toBe(uso);
    expect((await m.app.listJobs(m.s)).items.map((x) => x.id)).toEqual(ids);
  });

  it("C16 · el SDK llama las rutas del cierre", async () => {
    const sdk = api as unknown as {
      uploadClosingFile(id: string, file: File): Promise<unknown>;
      processClosing(id: string): Promise<unknown>;
      approveClosing(id: string): Promise<unknown>;
    };
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    const archivo = new File([ARCHIVO_R], "registro.txt");
    await sdk.uploadClosingFile("j1", archivo);
    await sdk.processClosing("j1");
    await sdk.approveClosing("j1");
    expect(fetchMock.mock.calls.map(([url, init]) => `${init?.method} ${url}`)).toEqual(["POST /api/jobs/j1/closing/files", "POST /api/jobs/j1/closing/process", "POST /api/jobs/j1/closing/approve"]);
    const fd = fetchMock.mock.calls[0][1]?.body as FormData;
    expect((fd.get("files") as File).name).toBe("registro.txt");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    for (const llamada of [() => sdk.uploadClosingFile("j1", archivo), () => sdk.processClosing("j1"), () => sdk.approveClosing("j1")]) {
      await expect(llamada()).rejects.toThrow("No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.");
    }
  });

  it("C36 · guardar un campo del cierre y generar el cierre son hechos que avanzan la etapa", async () => {
    const m = await armar(true);
    const d = await m.trabajoD();
    expect(d.stage).toBe("dos");
    // (1) lo que llena la lectura no es un hecho
    let j = await m.leerCierre(d.id);
    expect(j.fields["registro.numero"]?.value).toBe("4521");
    expect(j.stage).toBe("dos");
    expect(j.stageHistory).toEqual(d.stageHistory);
    expect(deEtapa(j)).toEqual(deEtapa(d));
    // (2) una persona guarda el campo
    expect((await m.campos(d.id, { "registro.numero": { value: "4522", confirmed: true } })).status).toBe(200);
    j = await m.leer(d.id);
    expect(j.stage).toBe("tres");
    expect(j.stageHistory?.at(-1)).toMatchObject({ stage: "tres", by: "sistema" });
    expect(deEtapa(j).at(-1)).toEqual({ by: "sistema", action: "etapa", detail: "Dos → Tres" });
    expect(j.status).toBe("generada");
    // (3) el cierre generado
    j = await m.aprobarCierre(d.id);
    expect(j.closing?.status).toBe("generada");
    expect(j.stage).toBe("cuatro");
    expect(deEtapa(j).at(-1)).toEqual({ by: "sistema", action: "etapa", detail: "Tres → Cuatro" });
    // (4) un hecho nunca retrocede
    const cerrado = j;
    expect((await m.campos(d.id, { "registro.numero": { value: "4523" } })).status).toBe(200);
    j = await m.leer(d.id);
    expect(j.closing?.status).toBe("pendiente_revision");
    expect(j.stage).toBe("cuatro");
    expect(j.stageHistory).toEqual(cerrado.stageHistory);
    expect(deEtapa(j)).toEqual(deEtapa(cerrado));
    // (5) la persona corrige la etapa
    const res = await llamar(m.h, "PATCH", `jobs/${d.id}`, { cookie: m.editor, body: { stage: "dos" } });
    expect(res.status).toBe(200);
    expect(((await res.json()) as JobC).stage).toBe("dos");
    j = await m.leer(d.id);
    expect(j.stage).toBe("dos");
    expect(deEtapa(j).at(-1)).toEqual({ by: "editor@example.com", action: "etapa", detail: "Cuatro → Dos" });

    // sin etapas en el pack, (1) a (3) no dejan rastro de etapa
    const sin = await armar();
    const p = await sin.trabajoD();
    await sin.leerCierre(p.id);
    expect((await sin.campos(p.id, { "registro.numero": { value: "4522", confirmed: true } })).status).toBe(200);
    const fin = await sin.aprobarCierre(p.id);
    expect(fin.closing?.status).toBe("generada");
    expect(fin.stage).toBeUndefined();
    expect(fin.stageHistory).toBeUndefined();
    expect(deEtapa(fin)).toEqual([]);
  });

  it("un campo manual no se pide a la lectura ni queda pendiente", async () => {
    const ia = new IaFalsa({ "cliente.nombre": "Ana Prueba", "registro.numero": "4521", "registro.folio": "inventado" });
    const m = await armar(false, { ia, pack: packConManual() });
    const d = await m.trabajoD();
    ia.pedidos = [];
    const j = await m.leerCierre(d.id);
    expect(j.closing?.status).toBe("pendiente_revision");
    expect(ia.pedidos.some((p) => p.includes("registro.numero"))).toBe(true);
    expect(ia.pedidos.join("\n")).not.toContain("registro.folio");
    expect(j.fields["registro.numero"]?.value).toBe("4521");
    expect(j.fields["registro.folio"]).toBeUndefined();
    // lo que la persona escribió sigue igual después de otra lectura
    expect((await m.campos(d.id, { "registro.folio": { value: "F-9" } })).status).toBe(200);
    expect((await m.leerCierre(d.id)).fields["registro.folio"]).toMatchObject({ value: "F-9", origin: "user" });
  });

  it("lo que una persona guarda mientras se lee el cierre se conserva", async () => {
    const ia = new IaFalsa({ "cliente.nombre": "Ana Prueba", "registro.numero": "4521" });
    const m = await armar(false, { ia });
    const d = await m.trabajoD();
    let soltar = () => {};
    ia.espera = new Promise<void>((r) => (soltar = r));
    ia.pedidos = [];
    expect((await m.cierre("files", d.id)).status).toBe(200);
    expect((await m.cierre("process", d.id)).status).toBe(200);
    await vi.waitFor(() => expect(ia.pedidos.length).toBeGreaterThan(0));
    expect((await m.leer(d.id)).closing?.status).toBe("extrayendo");
    expect((await m.campos(d.id, { "registro.numero": { value: "7777", confirmed: true } })).status).toBe(200);
    soltar();
    const j = await esperar(m.app, m.s, d.id, (x) => x.closing?.status === "pendiente_revision");
    expect(j.fields["registro.numero"]).toMatchObject({ value: "7777", origin: "user" });
  });

  it("la bitácora de un cierre que falla no trae el error crudo ni códigos internos", async () => {
    const consola = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const m = await armar();
      const listo = await m.listoParaCerrar();
      falla = new Error("detalle técnico /ruta/interna");
      const j = await m.aprobarCierre(listo.id);
      expect(j.closing?.status).toBe("error_generacion");
      expect(j.audit.at(-1)).toMatchObject({ action: "cierre no generado", detail: "No pudimos generar el documento. Tus datos y archivos están a salvo." });
      expect(JSON.stringify(j.audit)).not.toMatch(/detalle técnico|error_/);

      const vacio = await m.trabajoD();
      expect((await m.cierre("files", vacio.id)).status).toBe(200);
      vi.spyOn(m.storage, "get").mockRejectedValue(new Error("detalle técnico del disco"));
      expect((await m.cierre("process", vacio.id)).status).toBe(200);
      const k = await esperar(m.app, m.s, vacio.id, (x) => ["pendiente_revision", "error_extraccion"].includes(x.closing?.status ?? ""));
      expect(k.closing?.status).toBe("error_extraccion");
      expect(k.audit.at(-1)?.action).toBe("cierre no leído");
      expect(JSON.stringify(k.audit)).not.toMatch(/detalle técnico|error_/);
    } finally {
      consola.mockRestore();
    }
  });
});
