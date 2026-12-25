/**
 * Tarea 66 · RF-71 · el informe final dentro de la misma operación de la escritura (C17 a C21 y C37), con el pack real y
 * las muestras ficticias. Modo local (`LocalGateway`, sin IA ni red), `MemoryStore` y almacenamiento temporal.
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "@capabase/core/server";
import type { GeneratedOutput, Job, Session, StoredFile } from "@capabase/core";
import { pack } from "../lib/pack";

const MUESTRAS = path.join(__dirname, "..", "muestras", "Operación de ejemplo");
const CBR = "Inscripciones CBR ejemplo - Rojas Muñoz.pdf";
const ENLACE = "https://conservador.example/caratula/123456";
// Los mismos valores ficticios que escribe scripts/generar-muestras.mjs
const ESPERADO = {
  dominio: ["4521", "3890", "2026"],
  hipoteca: ["2210", "1755", "2026"],
  prohibicionAcreedor: ["1980", "1602", "2026"],
  prohibicionServiu: ["1981", "1603", "2026"],
} as const;

type JobC = Omit<Job, "files" | "outputs"> & {
  files: Array<StoredFile & { closing?: boolean }>;
  outputs: Array<GeneratedOutput & { replacedBy?: string }>;
  closing?: { status: string; issues: Array<{ message: string; code?: string }>; error?: string };
  stage?: string;
};
/** Los métodos que la spec agrega al motor */
interface Motor {
  addClosingFiles(s: Session, id: string, files: Array<{ name: string; data: Buffer }>): Promise<unknown>;
  processClosing(s: Session, id: string): Promise<unknown>;
  approveClosing(s: Session, id: string): Promise<unknown>;
  updateJob(s: Session, id: string, patch: { stage: string }): Promise<unknown>;
  listJobs(s: Session, q: { stage: string }): Promise<{ items: Array<{ id: string }> }>;
}

const carpetas: string[] = [];
afterEach(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function esperar(app: Capabase, s: Session, id: string, listo: (j: JobC) => boolean) {
  for (let i = 0; i < 400; i++) {
    const j = (await app.getJob(s, id)) as unknown as JobC;
    if (listo(j)) return j;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error("timeout");
}
const confirmarTodo = async (app: Capabase, s: Session, id: string) => {
  const j = await app.getJob(s, id);
  const pend = Object.entries(j.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
  if (pend.length) await app.reviewFields(s, id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
};

/** «Operación M» de la spec: la escritura de la muestra generada con la matriz de ejemplo vigente */
async function operacionM() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-cierre-"));
  carpetas.push(tmp);
  const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x" });
  const motor = app as unknown as Motor;
  const { session: s } = await app.register({ orgName: "Estudio", name: "Abogada", email: "a@example.com", password: "clave-segura" });
  const [mutuaria] = await app.listCatalog(s, "mutuarias");
  const [proyecto] = await app.listCatalog(s, "proyectos");
  const { id } = await app.createJob(s, { templateId: "escritura", name: "Camila Rojas Muñoz", selections: { mutuarias: mutuaria.id, proyectos: proyecto.id } });
  const files = (await fs.readdir(MUESTRAS)).filter((f) => !f.startsWith("Borrador") && !f.startsWith("Inscripciones"));
  await app.addFiles(s, id, await Promise.all(files.map(async (f) => ({ name: f, data: await fs.readFile(path.join(MUESTRAS, f)) }))));
  await app.process(s, id);
  await esperar(app, s, id, (j) => ["pendiente_revision", "error_extraccion"].includes(j.status));
  await app.reviewFields(s, id, {
    "comprador.profesion": { value: "empleada" },
    "comprador.nacionalidad": { value: "chilena" },
    "comprador.genero": { value: "Femenino" },
    "comprador.tipoCedula": { value: "Nacional" },
    "resolucion.fecha": { value: "27-06-2025" },
    "resolucion.region": { value: "O'Higgins" },
    "resolucion.numero": { value: "3155" },
    "inmueble.unidad": { value: "Lote número 55" },
    "credito.primerVencimiento": { value: "día diez del mes subsiguiente a la fecha de esta escritura" },
  });
  await confirmarTodo(app, s, id);
  const matriz = await fs.readFile(path.join(__dirname, "..", "plantillas", "escritura-compraventa-mutuo.docx"));
  const { id: matrizId } = await app.uploadMatrix(s, "escritura", matriz, { mutuarias: mutuaria.id });
  await app.setMatrixStatus(s, "escritura", matrizId, "vigente");
  await app.approve(s, id);
  const job = await esperar(app, s, id, (j) => ["generada", "error_generacion"].includes(j.status));
  expect(job.status).toBe("generada");
  expect(job.outputs.map((o) => o.templateId)).toEqual(["escritura", "informe-final"]);

  const leer = async () => (await app.getJob(s, id)) as unknown as JobC;
  const leerCierre = async () => {
    await motor.addClosingFiles(s, id, [{ name: CBR, data: await fs.readFile(path.join(MUESTRAS, CBR)) }]);
    await motor.processClosing(s, id);
    return esperar(app, s, id, (j) => ["pendiente_revision", "error_extraccion"].includes(j.closing?.status ?? ""));
  };
  const cerrar = async () => {
    await app.reviewFields(s, id, {
      "informe.fechaOtorgamiento": { value: "12-11-2026" },
      "informe.lugar": { value: "Rancagua" },
      "abogado.nombre": { value: "Abogada de Ejemplo" },
    });
    await confirmarTodo(app, s, id);
    await motor.approveClosing(s, id);
    return esperar(app, s, id, (j) => ["generada", "error_generacion"].includes(j.closing?.status ?? ""));
  };
  const markdown = async (salida: string) => (await app.renderOutput(s, id, salida, "md")).data as string;
  const enCarpeta = async () => (await app.folderListing(s, id)).entries.map((e) => e.name);
  return { app, motor, s, id, job, leer, leerCierre, cerrar, markdown, enCarpeta };
}

const deEtapa = (j: JobC) => j.audit.filter((a) => a.action === "etapa").map(({ by, action, detail }) => ({ by, action, detail }));

describe("RF-71 · informe final en la misma operación", () => {
  it("C17 · la escritura declara el informe final como su cierre", () => {
    const de = (id: string) => pack.templates.find((t) => t.id === id)!;
    const escritura = de("escritura") as unknown as { closing?: unknown; fields?: string[] };
    expect(escritura.closing).toEqual({ templateId: "informe-final-cierre", replaces: "informe-final", compare: "inscripciones-cbr" });
    const cierre = de("informe-final-cierre");
    expect(cierre.hidden).toBe(true);
    expect(cierre.description).not.toContain("ODE");
    for (const [key, label] of [
      ["conservador.caratula", "Número de carátula del Conservador"],
      ["conservador.enlaceSeguimiento", "Enlace de seguimiento de la carátula"],
    ]) {
      const campo = pack.fields.find((f) => f.key === key);
      expect(campo, key).toMatchObject({ label, type: "text" });
      expect(campo!.aliases ?? []).toEqual([]);
      expect(campo!.required ?? false).toBe(false);
      expect(campo!.humanReview ?? false).toBe(false);
      expect(cierre.fields).toContain(key);
      expect(escritura.fields).not.toContain(key);
    }
  });

  it("C18 · los papeles del Conservador se leen y cotejan en la misma operación", async () => {
    const m = await operacionM();
    const j = await m.leerCierre();
    expect(j.closing?.status).toBe("pendiente_revision");
    expect(j.files.filter((f) => f.closing).map((f) => f.name)).toEqual([CBR]);
    for (const [ins, [fojas, numero, anio]] of Object.entries(ESPERADO)) {
      for (const [parte, valor] of [["fojas", fojas], ["numero", numero], ["anio", anio]]) {
        expect(j.fields[`cbr.${ins}.${parte}`], `${ins}.${parte}`).toMatchObject({ value: valor, requiresConfirmation: true });
      }
    }
    for (const k of ["comprador.nombre", "comprador.rut", "credito.monto", "inmueble.rol"]) {
      expect(j.fields[k]?.value, k).toBeTruthy();
      expect(j.fields[k]?.value, k).toBe(m.job.fields[k]?.value);
    }
    expect(j.status).toBe("generada");
    const cotejo = j.comparisons.at(-1)!;
    expect(cotejo).toMatchObject({ configId: "inscripciones-cbr", fileName: CBR });
    expect(cotejo.items.map((i) => i.key).sort()).toEqual(["comprador.nombre", "comprador.rut", "credito.monto", "inmueble.rol"]);
  }, 60_000);

  it("C19 · el definitivo sale de los datos aprobados y reemplaza al borrador", async () => {
    const m = await operacionM();
    const BORRADOR = "Informe final (borrador) CAMILA ANDREA ROJAS MUÑOZ.docx";
    await m.leerCierre();
    expect(await m.enCarpeta()).toContain(BORRADOR);
    const j = await m.cerrar();
    expect(j.closing?.status).toBe("generada");
    expect(j.outputs.map((o) => o.templateId)).toEqual(["escritura", "informe-final", "informe-final-cierre"]);
    const [, borrador, definitivo] = j.outputs;
    const md = await m.markdown(definitivo.id);
    expect(md).toContain("INFORME FINAL DE OPERACIÓN");
    expect(md).toContain("| Nombre | CAMILA ANDREA ROJAS MUÑOZ |");
    expect(md).toContain("| 1.650,00 UF | 6,30% | 360 meses |");
    expect(md).toContain("| Dominio | 4521 | 3890 | 2026 |");
    expect(md).not.toContain("Borrador");
    expect(definitivo.deliveredTo?.endsWith("/Informe final CAMILA ANDREA ROJAS MUÑOZ.docx")).toBe(true);
    expect(await m.enCarpeta()).not.toContain(BORRADOR);
    expect(borrador.replacedBy).toBe(definitivo.id);
    expect(await m.markdown(borrador.id)).toContain("Borrador: los datos de inscripción del Conservador de Bienes Raíces están pendientes.");
  }, 60_000);

  it("C20 · la carátula y su enlace se registran en la operación", async () => {
    const m = await operacionM();
    await m.app.reviewFields(m.s, m.id, { "conservador.caratula": { value: "123456" }, "conservador.enlaceSeguimiento": { value: ENLACE } });
    let j = await m.leer();
    expect(j.status).toBe("generada");
    expect(m.app.pendingApproval(j as unknown as Job)).toEqual({ unconfirmed: [], errors: [] });
    for (const [key, value] of [["conservador.caratula", "123456"], ["conservador.enlaceSeguimiento", ENLACE]]) {
      expect(j.fields[key], key).toMatchObject({ value, origin: "user" });
      expect(j.fields[key].history).toHaveLength(1);
    }
    expect(j.closing).toMatchObject({ status: "borrador", issues: [] });
    await m.app.reviewFields(m.s, m.id, { "conservador.enlaceSeguimiento": { value: "javascript:alert(1)" } });
    j = await m.leer();
    expect(j.closing?.issues.map((i) => i.message)).toContain("El enlace de seguimiento debe empezar con https:// o http://");
  }, 60_000);

  it("C21 · una inscripción faltante bloquea solo el informe", async () => {
    const m = await operacionM();
    await m.leerCierre();
    await m.app.reviewFields(m.s, m.id, { "cbr.dominio.numero": { value: null } });
    const j = await m.leer();
    const texto = "Falta la inscripción de dominio del Conservador (número). Complétala desde el certificado del Conservador: no puede quedar en blanco";
    expect(j.closing?.issues.map((i) => i.message)).toContain(texto);
    expect(j.issues.filter((i) => i.code?.startsWith("inscripcion"))).toEqual([]);
    expect(m.app.pendingApproval(j as unknown as Job)).toEqual({ unconfirmed: [], errors: [] });
    await expect(m.motor.approveClosing(m.s, m.id)).rejects.toMatchObject({ status: 409, message: expect.stringContaining(texto) });
  }, 60_000);

  it("C37 · la carátula y el definitivo mueven la etapa de la operación", async () => {
    const m = await operacionM();
    expect((await m.leer()).stage).toBe("escritura_lista");
    await m.app.reviewFields(m.s, m.id, { "conservador.caratula": { value: "123456" } });
    let j = await m.leer();
    expect(j.stage).toBe("en_conservador");
    expect(deEtapa(j).at(-1)).toEqual({ by: "sistema", action: "etapa", detail: "Escritura lista → En el Conservador" });
    await m.leerCierre();
    expect((await m.leer()).stage).toBe("en_conservador");
    j = await m.cerrar();
    expect(j.closing?.status).toBe("generada");
    expect(j.stage).toBe("informe_final_listo");
    expect(deEtapa(j).at(-1)).toEqual({ by: "sistema", action: "etapa", detail: "En el Conservador → Informe final listo" });
    expect((await m.motor.listJobs(m.s, { stage: "informe_final_listo" })).items.map((x) => x.id)).toContain(m.id);

    const otra = await operacionM();
    await otra.motor.updateJob(otra.s, otra.id, { stage: "visto_bueno_dado" });
    expect((await otra.leer()).stage).toBe("visto_bueno_dado");
    await otra.app.reviewFields(otra.s, otra.id, { "conservador.caratula": { value: "123456" } });
    expect((await otra.leer()).stage).toBe("en_conservador");
  }, 90_000);
});
