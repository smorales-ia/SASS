/**
 * Informe final completo (V2): cierre con los papeles del Conservador de Bienes Raíces.
 * El abogado crea un trabajo nuevo para la misma operación con la ODE, la hoja resumen y el
 * certificado de inscripciones (muestras ficticias); se leen fojas, número y año de cada
 * inscripción, se revisan, se aprueban y sale el informe con plantilla fija. Modo local (sin IA).
 */
import { describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, MemoryStore, LocalStorage } from "@capabase/core/server";
import type { Job, Session } from "@capabase/core";
import { pack } from "../lib/pack";

const MUESTRAS = path.join(__dirname, "..", "muestras", "Operación de ejemplo");
const CBR = "Inscripciones CBR ejemplo - Rojas Muñoz.pdf";
const INSUMOS = ["ODE ejemplo - Rojas Muñoz.xlsx", "Hoja resumen ejemplo - Rojas Muñoz.pdf"];
// Los mismos valores ficticios que escribe scripts/generar-muestras.mjs
const ESPERADO = {
  dominio: ["4521", "3890", "2026"],
  hipoteca: ["2210", "1755", "2026"],
  prohibicionAcreedor: ["1980", "1602", "2026"],
  prohibicionServiu: ["1981", "1603", "2026"],
} as const;

async function waitFor(app: Capabase, s: Session, id: string, statuses: string[]) {
  for (let i = 0; i < 400; i++) {
    const j = await app.getJob(s, id);
    if (statuses.includes(j.status)) return j;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error("timeout");
}

async function setup() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-informe-"));
  const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x" });
  const { session: s } = await app.register({ orgName: "Estudio", name: "Abogada", email: "a@example.com", password: "clave-segura" });
  const [mutuaria] = await app.listCatalog(s, "mutuarias");
  const [proyecto] = await app.listCatalog(s, "proyectos");
  return { app, s, selections: { mutuarias: mutuaria.id, proyectos: proyecto.id } };
}

async function leer(app: Capabase, s: Session, selections: Record<string, string>, archivos: string[]): Promise<Job> {
  let job = await app.createJob(s, { templateId: "informe-final-cierre", name: "Camila Rojas Muñoz", selections });
  ({ job } = await app.addFiles(s, job.id, await Promise.all(archivos.map(async (f) => ({ name: f, data: await fs.readFile(path.join(MUESTRAS, f)) })))));
  await app.process(s, job.id);
  return waitFor(app, s, job.id, ["pendiente_revision", "error_extraccion"]);
}

describe("informe final — cierre con el Conservador", () => {
  it("lee las inscripciones, exige revisión, bloquea si falta una y genera el informe completo", async () => {
    const { app, s, selections } = await setup();
    let job = await leer(app, s, selections, [...INSUMOS, CBR]);
    expect(job.error).toBeUndefined();
    expect(job.files.find((f) => f.name === CBR)?.documentType).toBe("inscripcion-cbr");

    const v = (k: string) => job.fields[k]?.value;
    expect(v("comprador.nombre")).toBe("CAMILA ANDREA ROJAS MUÑOZ");
    expect(v("credito.monto")).toBe("1650");
    expect(v("inmueble.rol")).toBe("670-55");
    expect(v("informe.fechaOtorgamiento")).toBe("2026-11-12");
    expect(v("informe.observaciones")).toBe("La garantía se constituyó conforme a Derecho.");
    for (const [ins, [fojas, numero, anio]] of Object.entries(ESPERADO)) {
      expect(v(`cbr.${ins}.fojas`)).toBe(fojas);
      expect(v(`cbr.${ins}.numero`)).toBe(numero);
      expect(v(`cbr.${ins}.anio`)).toBe(anio);
      // las inscripciones son siempre de confirmación explícita, aunque la lectura sea segura
      expect(job.fields[`cbr.${ins}.fojas`]).toMatchObject({ requiresConfirmation: true, confirmed: false });
    }
    expect(job.issues.filter((i) => i.code?.startsWith("inscripcion"))).toHaveLength(0);

    // sin revisión no se aprueba
    await expect(app.approve(s, job.id)).rejects.toThrow(/Falta confirmar/);

    // lo que los documentos no traen lo completa el abogado
    job = await app.reviewFields(s, job.id, {
      "inmueble.unidad": { value: "Lote número 55" },
      "abogado.nombre": { value: "Abogada de Ejemplo" },
      "informe.lugar": { value: "Rancagua" },
    });
    const pend = Object.entries(job.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
    job = await app.reviewFields(s, job.id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
    expect(app.pendingApproval(job)).toEqual({ unconfirmed: [], errors: [] });

    // una inscripción incompleta bloquea la aprobación, con un mensaje claro
    job = await app.reviewFields(s, job.id, { "cbr.prohibicionServiu.numero": { value: null } });
    expect(app.pendingApproval(job).errors).toEqual(["Falta la inscripción de prohibición a favor del SERVIU del Conservador (número). Complétala desde el certificado del Conservador: no puede quedar en blanco"]);
    await expect(app.approve(s, job.id)).rejects.toThrow(/Falta la inscripción de prohibición a favor del SERVIU/);
    // un año que no tiene 4 dígitos también
    job = await app.reviewFields(s, job.id, { "cbr.prohibicionServiu.numero": { value: "1603" }, "cbr.dominio.anio": { value: "26" } });
    expect(app.pendingApproval(job).errors).toEqual(['Inscripción de dominio: el año "26" no es válido; debe ser un número de 4 dígitos']);
    await expect(app.approve(s, job.id)).rejects.toThrow(/4 dígitos/);
    job = await app.reviewFields(s, job.id, { "cbr.dominio.anio": { value: "2026" } });
    expect(app.pendingApproval(job)).toEqual({ unconfirmed: [], errors: [] });

    await app.approve(s, job.id);
    job = await waitFor(app, s, job.id, ["generada", "error_generacion"]);
    expect(job.error).toBeUndefined();
    expect(job.outputs.map((o) => o.templateId)).toEqual(["informe-final-cierre"]);
    expect(job.outputs[0].deliveredTo).toContain("Condominio Los Aromos Etapa 1/Operaciones individuales/Camila Rojas Muñoz/Informe final CAMILA ANDREA ROJAS MUÑOZ");

    const md = (await app.renderOutput(s, job.id, job.outputs[0].id, "md")).data as string;
    expect(md).toContain("INFORME FINAL DE OPERACIÓN");
    expect(md).not.toContain("Borrador");
    // I. Deudor
    expect(md).toContain("| Nombre | CAMILA ANDREA ROJAS MUÑOZ |");
    expect(md).toContain(`| RUT | ${v("comprador.rut")} |`);
    // II. Título
    expect(md).toContain("| 1.650,00 UF | 6,30% | 360 meses |");
    expect(md).toContain("Escritura otorgada en la Notaría de NOTARIO DE EJEMPLO, con fecha 12 de noviembre de 2026. Vendedora: INMOBILIARIA LOS AROMOS SPA.");
    // III. Inmueble
    expect(md).toContain("Casa ubicada en PASAJE LOS AROMOS 540, Lote número 55, comuna de RANCAGUA. Rol de avalúo 670-55.");
    // IV. Inscripciones
    expect(md).toContain("| Dominio | 4521 | 3890 | 2026 |");
    expect(md).toContain("| Hipoteca | 2210 | 1755 | 2026 |");
    expect(md).toContain("| Prohibición acreedor | 1980 | 1602 | 2026 |");
    expect(md).toContain("| Prohibición SERVIU | 1981 | 1603 | 2026 |");
    expect(md).toContain("todos del Conservador de Bienes Raíces de Rancagua");
    // V. Observaciones, lugar, fecha y firma
    expect(md).toContain("La garantía se constituyó conforme a Derecho.");
    expect(md).toMatch(/Rancagua, \d{1,2} de [a-z]+ de \d{4}\./);
    expect(md).toContain("Abogada de Ejemplo");
    // nada quedó en blanco (la línea de firma no cuenta)
    expect(md.replace(/_{10,}/g, "")).not.toContain("______");

    // plantilla fija: la misma entrada da siempre el mismo documento
    await app.regenerate(s, job.id);
    job = await waitFor(app, s, job.id, ["generada", "error_generacion"]);
    expect(job.outputs).toHaveLength(2);
    expect(job.outputs[1].hash).toBe(job.outputs[0].hash);

    // cotejo del certificado del Conservador contra los datos de la operación
    const cert = await fs.readFile(path.join(MUESTRAS, CBR));
    const ok = await app.compare(s, job.id, "inscripciones-cbr", { name: CBR, data: cert });
    expect(ok.items.map((i) => [i.key, i.status])).toEqual([
      ["comprador.nombre", "match"],
      ["comprador.rut", "match"],
      ["inmueble.rol", "match"],
      ["credito.monto", "match"],
    ]);
    expect(ok.allMatch).toBe(true);
    expect(ok.reply).toContain("coinciden con la escritura");
    // un papel con el monto distinto (el borrador de notaría de ejemplo dice 1.605,00) se detecta
    const otro = await fs.readFile(path.join(MUESTRAS, "Borrador notaría con diferencia - Rojas Muñoz.pdf"));
    const bad = await app.compare(s, job.id, "inscripciones-cbr", { name: "otro.pdf", data: otro });
    expect(bad.items.filter((i) => i.status !== "match").map((i) => i.key)).toEqual(["credito.monto"]);
  }, 60_000);

  it("sin el certificado del Conservador las inscripciones quedan en blanco, se exigen y no se aprueba", async () => {
    const { app, s, selections } = await setup();
    let job = await leer(app, s, selections, INSUMOS);
    expect(job.error).toBeUndefined();
    for (const ins of Object.keys(ESPERADO)) {
      for (const parte of ["fojas", "numero", "anio"]) {
        expect(job.fields[`cbr.${ins}.${parte}`]).toMatchObject({ value: null, requiresConfirmation: true });
      }
    }
    const faltantes = job.issues.filter((i) => i.code === "inscripcion-faltante").map((i) => i.message);
    expect(faltantes).toHaveLength(4);
    expect(faltantes[0]).toBe("Falta la inscripción de dominio del Conservador (fojas, número, año). Complétala desde el certificado del Conservador: no puede quedar en blanco");
    // aunque el abogado confirme todo, sin inscripciones no se genera el informe
    job = await app.reviewFields(s, job.id, { "abogado.nombre": { value: "Abogada de Ejemplo" }, "inmueble.unidad": { value: "Lote número 55" }, "informe.fechaOtorgamiento": { value: "12-11-2026" } });
    const pend = Object.entries(job.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
    job = await app.reviewFields(s, job.id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
    expect(app.pendingApproval(job).unconfirmed).toEqual([]);
    expect(app.pendingApproval(job).errors).toEqual(job.issues.filter((i) => i.code === "inscripcion-faltante").map((i) => i.message));
    expect(app.pendingApproval(job).errors).toHaveLength(4);
    await expect(app.approve(s, job.id)).rejects.toThrow(/Falta la inscripción de dominio/);
    expect(job.outputs).toHaveLength(0);
  }, 60_000);
});
