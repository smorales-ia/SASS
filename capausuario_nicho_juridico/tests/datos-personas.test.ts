/**
 * RF-60 · datos de las personas en el nicho jurídico (C1–C3, C5–C8 y C10). Datos inventados y muestras ficticias,
 * `MemoryStore`, carpeta temporal y `LocalGateway` (sin IA); sin red.
 */
import { afterAll, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, buildTemplateData, createHandlers, sessionCookieName, templateFields } from "@capabase/core/server";
import type { Job, RenderContext, Session, TemplateData } from "@capabase/core";
import { REGIMENES, pack } from "../lib/pack";

const MUESTRAS = path.join(__dirname, "..", "muestras", "Operación de ejemplo");
const TIPOS = ["Nacional", "De extranjería"];
const escritura = pack.templates.find((t) => t.id === "escritura")!;
const campo = (key: string) => pack.fields.find((f) => f.key === key);
const ctx = (job: Job = {} as Job): RenderContext => ({ job, fields: [], catalogs: {}, now: new Date("2026-12-23T12:00:00Z") });
const preparar = (data: TemplateData) => escritura.prepare!(data, ctx()) as Record<string, Record<string, unknown>>;

const carpetas: string[] = [];
afterAll(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function waitFor(app: Capabase, s: Session, id: string, estados: string[]) {
  for (let i = 0; i < 400; i++) {
    const j = await app.getJob(s, id);
    if (estados.includes(j.status)) return j;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error("timeout");
}

/** Sube la plantilla de ejemplo como matriz de la mutuaria y la deja vigente (RF-58: sin matriz no se genera) */
async function subirMatriz(app: Capabase, token: string, mutuariaId: string) {
  const h = createHandlers(app);
  const headers = { origin: "http://localhost", cookie: `${sessionCookieName(pack.id)}=${encodeURIComponent(token)}` };
  const form = new FormData();
  form.append("file", new File([new Uint8Array(await fs.readFile(path.join(__dirname, "..", "plantillas", "escritura-compraventa-mutuo.docx")))], "matriz.docx"));
  form.append("mutuarias", mutuariaId);
  const alta = await h.POST(new Request("http://localhost/api/templates/escritura/matrices", { method: "POST", headers, body: form }), { params: Promise.resolve({ path: ["templates", "escritura", "matrices"] }) });
  expect(alta.status, await alta.clone().text()).toBe(201);
  const { id } = (await alta.json()) as { id: string };
  const vigente = await h.PATCH(
    new Request(`http://localhost/api/templates/escritura/matrices/${id}`, { method: "PATCH", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ status: "vigente" }) }),
    { params: Promise.resolve({ path: ["templates", "escritura", "matrices", id] }) },
  );
  expect(vigente.status).toBe(200);
}

async function confirmarPendientes(app: Capabase, s: Session, job: Job) {
  const pend = Object.entries(job.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
  return app.reviewFields(s, job.id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
}

/** La operación de C5: muestra leída, corregida como en `flujo-escritura`, con tipo de cédula, y confirmada */
async function operacion() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-personas-"));
  carpetas.push(tmp);
  const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x" });
  const { session: s, token } = await app.register({ orgName: "Estudio", name: "Abogada", email: "a@example.com", password: "clave-segura" });
  const [mutuaria] = await app.listCatalog(s, "mutuarias");
  const [proyecto] = await app.listCatalog(s, "proyectos");
  await subirMatriz(app, token, mutuaria.id);

  let job: Job = await app.createJob(s, { templateId: "escritura", name: "Camila Rojas Muñoz", selections: { mutuarias: mutuaria.id, proyectos: proyecto.id } });
  const files = (await fs.readdir(MUESTRAS)).filter((f) => !f.startsWith("Borrador") && !f.startsWith("Inscripciones"));
  ({ job } = await app.addFiles(s, job.id, await Promise.all(files.map(async (f) => ({ name: f, data: await fs.readFile(path.join(MUESTRAS, f)) })))));
  await app.process(s, job.id);
  job = await waitFor(app, s, job.id, ["pendiente_revision", "error_extraccion"]);
  expect(job.error).toBeUndefined();

  job = await app.reviewFields(s, job.id, {
    "comprador.profesion": { value: "empleada" },
    "comprador.nacionalidad": { value: "chilena" },
    "comprador.genero": { value: "Femenino" },
    "resolucion.fecha": { value: "27-06-2025" },
    "resolucion.region": { value: "O'Higgins" },
    "resolucion.numero": { value: "3155" },
    "inmueble.unidad": { value: "Lote número 55" },
    "credito.primerVencimiento": { value: "día diez del mes subsiguiente a la fecha de esta escritura" },
    "comprador.tipoCedula": { value: "De extranjería" },
    "mandatario.tipoCedula": { value: "Nacional" },
  });
  job = await confirmarPendientes(app, s, job);
  return { app, s, job };
}

async function escrituraMd(app: Capabase, s: Session, id: string) {
  await app.approve(s, id);
  const job = await waitFor(app, s, id, ["generada", "error_generacion"]);
  expect(job.error).toBeUndefined();
  return (await app.renderOutput(s, job.id, job.outputs[0].id, "md")).data as string;
}

const FIADOR = {
  "fiador.tiene": { value: "true" },
  "fiador.nombre": { value: "Fiador Prueba" },
  "fiador.rut": { value: "11.111.111-1" },
  "fiador.genero": { value: "Masculino" },
  "fiador.nacionalidad": { value: "chileno" },
  "fiador.profesion": { value: "contador" },
  "fiador.domicilio": { value: "Calle Prueba 123" },
  "fiador.tipoCedula": { value: "Nacional" },
  "fiador.estadoCivil": { value: "Casado(a)" },
};

const personas = (conTipo: boolean): TemplateData => ({
  comprador: { estadoCivil: "Casado(a)", genero: "Femenino", ...(conTipo ? { tipoCedula: "Nacional", conyugeTipoCedula: "De extranjería" } : {}) },
  fiador: { tiene: true, genero: "Masculino", ...(conTipo ? { tipoCedula: "De extranjería" } : {}) },
  mandatario: { nombre: "Mandatario Prueba", ...(conTipo ? { tipoCedula: "Nacional" } : {}) },
});

describe("RF-60 · datos de las personas", () => {
  it("C1 · tipo de cédula de las cuatro personas", () => {
    for (const k of ["comprador.tipoCedula", "comprador.conyugeTipoCedula", "fiador.tipoCedula", "mandatario.tipoCedula"]) {
      expect(campo(k), k).toMatchObject({ type: "enum" });
      expect(campo(k)!.options, k).toEqual(TIPOS);
      expect(escritura.fields, k).toContain(k);
    }
    expect(campo("comprador.tipoCedula")!.required).toBe(true);
    expect(campo("comprador.tipoCedula")!.showIf).toBeUndefined();
    expect(campo("comprador.conyugeTipoCedula")!.showIf).toEqual({ key: "comprador.estadoCivil", equals: "Casado(a)" });
    expect(campo("comprador.conyugeTipoCedula")!.required).toBeFalsy();
    expect(campo("fiador.tipoCedula")!.required).toBe(true);
    expect(campo("fiador.tipoCedula")!.showIf).toEqual({ key: "fiador.tiene", equals: "true" });
    expect(campo("mandatario.tipoCedula")!.required).toBeFalsy();
    expect(campo("mandatario.tipoCedula")!.showIf).toBeUndefined();
  });

  it("C2 · texto de cada cédula", () => {
    const d = preparar(personas(true));
    expect(d.comprador.cedulaTexto).toBe("cédula nacional de identidad");
    expect(d.comprador.conyugeCedulaTexto).toBe("cédula de identidad para extranjeros");
    expect(d.fiador.cedulaTexto).toBe("cédula de identidad para extranjeros");
    expect(d.mandatario.cedulaTexto).toBe("cédula nacional de identidad");
  });

  it("C3 · cédula sin dato queda en blanco", () => {
    const d = preparar(personas(false));
    expect(d.comprador.cedulaTexto).toBe("______");
    expect(d.comprador.conyugeCedulaTexto).toBe("______");
    expect(d.fiador.cedulaTexto).toBe("______");
    expect(d.mandatario.cedulaTexto).toBe("______");
  });

  it("C5 · la escritura de ejemplo escribe la cédula elegida", async () => {
    const { app, s, job } = await operacion();
    const md = await escrituraMd(app, s, job.id);
    expect(md).toContain("empleada, cédula de identidad para extranjeros número ");
    expect(md).toMatch(/MANDATARIO[^\n]*cédula nacional de identidad número/);
    expect(md).not.toContain("cedulaTexto");
  }, 60_000);

  it("C6 · régimen y cónyuge del fiador", () => {
    const casado = { key: "fiador.estadoCivil", equals: "Casado(a)" };
    expect(campo("fiador.regimen")).toMatchObject({ type: "enum", label: "Régimen matrimonial del fiador", required: true, humanReview: true, showIf: casado });
    expect(campo("fiador.regimen")!.options).toEqual(REGIMENES);
    expect(campo("fiador.conyuge")).toMatchObject({ type: "text", label: "Nombre del cónyuge del fiador", humanReview: true, showIf: casado });
    expect(campo("fiador.conyugeRut")).toMatchObject({ type: "rut", label: "RUT del cónyuge del fiador", humanReview: true, showIf: casado });
    for (const k of ["fiador.regimen", "fiador.conyuge", "fiador.conyugeRut"]) expect(escritura.fields, k).toContain(k);
  });

  it("C7 · fiador casado exige régimen y confirmar al cónyuge", async () => {
    const { app, s, job: base } = await operacion();
    const job = await app.reviewFields(s, base.id, FIADOR);
    const pend = app.pendingApproval(job);
    expect(pend.errors).toContain("Falta régimen matrimonial del fiador");
    expect(pend.unconfirmed).toEqual(expect.arrayContaining(["Régimen matrimonial del fiador", "Nombre del cónyuge del fiador", "RUT del cónyuge del fiador"]));
    await expect(app.approve(s, job.id)).rejects.toMatchObject({ status: 409 });
  }, 60_000);

  it("C8 · la escritura escribe el régimen del fiador", async () => {
    const { app, s, job: base } = await operacion();
    let job = await app.reviewFields(s, base.id, FIADOR);
    job = await app.reviewFields(s, job.id, {
      "fiador.regimen": { value: "Separación total de bienes" },
      "fiador.conyuge": { value: "Cónyuge Prueba" },
      "fiador.conyugeRut": { value: "22.222.222-2" },
    });
    job = await confirmarPendientes(app, s, job);
    expect(job.fields["fiador.regimen"]?.value).toBe("Separación total de bienes");
    expect(app.pendingApproval(job)).toEqual({ unconfirmed: [], errors: [] });
    const md = await escrituraMd(app, s, job.id);
    expect(md).toContain("don Fiador Prueba, de nacionalidad chilena, casado y separado totalmente de bienes, contador, cédula nacional de identidad número 11.111.111-1");
  }, 60_000);

  it("C10 · RUT en palabras disponible en la escritura", () => {
    const valores: Record<string, string> = {
      "comprador.rut": "11.111.111-1",
      "fiador.tiene": "true",
      "fiador.rut": "22.222.222-2",
      "mandatario.rut": "11.111.111-1",
    };
    const job = {
      id: "trabajo_prueba",
      name: "Operación de prueba",
      templateId: "escritura",
      fields: Object.fromEntries(Object.entries(valores).map(([k, value]) => [k, { value }])),
    } as unknown as Job;
    const data = buildTemplateData(job, templateFields(pack, escritura), ctx(job)) as Record<string, Record<string, unknown>>;
    expect(data.comprador.rut_palabras).toEqual(expect.stringMatching(/guion uno$/));
    expect(data.fiador.rut_palabras).toEqual(expect.stringMatching(/guion dos$/));
    expect(data.mandatario.rut_palabras).toEqual(expect.stringMatching(/guion uno$/));
  });
});
