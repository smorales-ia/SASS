/**
 * Tarea 93 · nicho jurídico (C17–C21): la escritura declara las personas que no pueden faltar en la matriz. Pack real,
 * `MemoryStore`, carpeta temporal y `LocalGateway` (sin IA ni red); muestras ficticias de `muestras/` y datos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "@capabase/core/server";
import type { Job, Session } from "@capabase/core";
import { pack } from "../lib/pack";

const RAIZ = path.join(__dirname, "..");
const MUESTRAS = path.join(RAIZ, "muestras", "Operación de ejemplo");
const WORD = path.join(RAIZ, "plantillas", "escritura-compraventa-mutuo.docx");

const TEXTOS = {
  "fiador.nombre": "La operación tiene fiador, pero la matriz no lo incluye. Sube una matriz con su cláusula o quita al fiador.",
  "comprador2.nombre": "La operación tiene segundo comprador, pero la matriz no lo incluye. Sube una matriz con su cláusula o quita al segundo comprador.",
  "mandatario.nombre": "La operación tiene mandatario, pero la matriz no lo incluye. Sube una matriz con su cláusula o quita al mandatario.",
};

/** La revisión de muestra de `flujo-escritura.test.ts` */
const REVISION = {
  "comprador.profesion": { value: "empleada" },
  "comprador.nacionalidad": { value: "chilena" },
  "comprador.genero": { value: "Femenino" },
  "comprador.tipoCedula": { value: "Nacional" },
  "resolucion.fecha": { value: "27-06-2025" },
  "resolucion.region": { value: "O'Higgins" },
  "resolucion.numero": { value: "3155" },
  "inmueble.unidad": { value: "Lote número 55" },
  "credito.primerVencimiento": { value: "día diez del mes subsiguiente a la fecha de esta escritura" },
};

const FIADOR = {
  "fiador.tiene": { value: "true" },
  "fiador.nombre": { value: "Luis Ejemplo" },
  "fiador.rut": { value: "11.111.111-1" },
  "fiador.tipoCedula": { value: "Nacional" },
  "fiador.genero": { value: "Masculino" },
  "fiador.nacionalidad": { value: "chilena" },
  "fiador.estadoCivil": { value: "Soltero(a)" },
  "fiador.domicilio": { value: "Calle Inventada 123, Rancagua" },
};

const carpetas: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true, maxRetries: 3 });
});

async function docx(texto: string): Promise<Buffer> {
  return Buffer.from(await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun(texto)] })] }] })));
}

async function mundo() {
  for (const k of ["info", "warn"] as const) vi.spyOn(console, k).mockImplementation(() => undefined);
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-personas-"));
  carpetas.push(tmp);
  const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x", demo: false });
  await app.whenReady();
  const { session } = await app.register({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "clave-segura" });
  const [mutuaria] = await app.listCatalog(session, "mutuarias");
  const [proyecto] = await app.listCatalog(session, "proyectos");
  const matriz = async (word: Buffer) => {
    const { id } = await app.uploadMatrix(session, "escritura", word, { mutuarias: mutuaria!.id });
    await app.setMatrixStatus(session, "escritura", id, "vigente");
  };
  return { app, session, mutuaria: mutuaria!, proyecto: proyecto!, matriz };
}
type Mundo = Awaited<ReturnType<typeof mundo>>;

async function esperar(app: Capabase, s: Session, id: string, estados: string[]) {
  for (let i = 0; i < 400; i++) {
    const j = await app.getJob(s, id);
    if (estados.includes(j.status)) return j;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`el trabajo no llegó a ${estados.join(" o ")}`);
}

/** Una escritura con las muestras, leída, con la revisión de muestra más `cambios` y todo confirmado */
async function revisada(m: Mundo, cambios: Record<string, { value: string }>) {
  const { id } = await m.app.createJob(m.session, { templateId: "escritura", name: "Camila Rojas Muñoz", selections: { mutuarias: m.mutuaria.id, proyectos: m.proyecto.id } });
  const nombres = (await fs.readdir(MUESTRAS)).filter((f) => !f.startsWith("Borrador") && !f.startsWith("Inscripciones"));
  expect(nombres).toHaveLength(4);
  await m.app.addFiles(m.session, id, await Promise.all(nombres.map(async (name) => ({ name, data: await fs.readFile(path.join(MUESTRAS, name)) }))));
  await m.app.process(m.session, id);
  const leida = await esperar(m.app, m.session, id, ["pendiente_revision", "error_extraccion"]);
  expect(leida.status, leida.error).toBe("pendiente_revision");
  let j = await m.app.reviewFields(m.session, id, { ...REVISION, ...cambios });
  const pend = Object.entries(j.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
  if (pend.length) j = await m.app.reviewFields(m.session, id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
  return j;
}

async function generada(m: Mundo, id: string) {
  await m.app.approve(m.session, id);
  const j = await esperar(m.app, m.session, id, ["generada", "error_generacion"]);
  expect(j.status, j.error).toBe("generada");
  const md = (await m.app.renderOutput(m.session, id, j.outputs[0]!.id, "md")).data as string;
  return { job: j, md };
}

const mensajes = (j: Job) => j.issues.map((i) => i.message);

/** Aviso de esa persona (y de ninguna otra), aprobar rechazado y sin salida */
async function rechazada(m: Mundo, job: Job, campo: keyof typeof TEXTOS) {
  expect(job.issues).toContainEqual(expect.objectContaining({ level: "error", field: campo, message: TEXTOS[campo] }));
  for (const [otro, texto] of Object.entries(TEXTOS)) if (otro !== campo) expect(mensajes(job), otro).not.toContain(texto);
  await expect(m.app.approve(m.session, job.id)).rejects.toMatchObject({ status: 409, code: "revision_incompleta", message: expect.stringContaining(TEXTOS[campo]) });
  const despues = await m.app.getJob(m.session, job.id);
  expect(despues.status).toBe("pendiente_revision");
  expect(despues.outputs).toEqual([]);
}

describe("personas en la matriz · nicho jurídico", { timeout: 120_000 }, () => {
  it("C17 · la escritura declara las personas que no pueden faltar", () => {
    const de = (t: unknown) => (t as { requiredPeople?: Array<{ field: string; message: string }> }).requiredPeople;
    const escritura = pack.templates.find((t) => t.id === "escritura")!;
    expect(de(escritura)).toEqual(Object.entries(TEXTOS).map(([field, message]) => ({ field, message })));
    for (const campo of Object.keys(TEXTOS)) expect(escritura.fields, campo).toContain(campo);
    for (const t of pack.templates.filter((x) => x.id !== "escritura")) expect(de(t), t.id).toBeUndefined();
  });

  it("C18 · fiador sin su etiqueta: aviso y sin documento", async () => {
    const m = await mundo();
    await m.matriz(await docx("{comprador.nombre} {comprador2.nombre} {mandatario.nombre}"));
    await rechazada(m, await revisada(m, FIADOR), "fiador.nombre");
  });

  it("C19 · segundo comprador y mandatario se comportan igual", async () => {
    const a = await mundo();
    await a.matriz(await docx("{comprador.nombre} {fiador.nombre} {mandatario.nombre}"));
    await rechazada(a, await revisada(a, { ...FIADOR, "comprador2.tiene": { value: "true" }, "comprador2.nombre": { value: "Pedro Ejemplo" } }), "comprador2.nombre");

    const b = await mundo();
    await b.matriz(await docx("{comprador.nombre} {fiador.nombre} {comprador2.nombre}"));
    await rechazada(b, await revisada(b, { ...FIADOR, "mandatario.nombre": { value: "Marta Ejemplo" } }), "mandatario.nombre");
  });

  it("C20 · con la etiqueta o sin la persona se genera como hoy", async () => {
    const m = await mundo();
    await m.matriz(await fs.readFile(WORD));
    const job = await revisada(m, FIADOR);
    for (const texto of Object.values(TEXTOS)) expect(mensajes(job)).not.toContain(texto);
    const { md } = await generada(m, job.id);
    expect(md).toContain("FIANZA Y CODEUDA SOLIDARIA");
    expect(md).toContain("Luis Ejemplo");
  });

  it("C21 · los antecedentes largos salen completos", async () => {
    const m = await mundo();
    const marca = "FIN DE ANTECEDENTES DE PRUEBA";
    const antecedentes = "a".repeat(12000 - marca.length) + marca;
    await m.app.updateCatalogItem(m.session, "proyectos", m.proyecto.id, { antecedentes });
    await m.matriz(await fs.readFile(WORD));
    const job = await revisada(m, {});
    const { md } = await generada(m, job.id);
    expect(md).toContain(antecedentes);
  });
});
