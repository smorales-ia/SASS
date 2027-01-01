/**
 * Prueba de punta a punta del nicho jurídico con los documentos de muestra
 * (ficticios): leer → revisar → aprobar → escritura + informe → cotejo.
 * Corre en modo local (sin IA).
 */
import { describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, MemoryStore, LocalStorage, createHandlers, sessionCookieName } from "@capabase/core/server";
import type { Job, Session } from "@capabase/core";
import { pack } from "../lib/pack";

const MUESTRAS = path.join(__dirname, "..", "muestras", "Operación de ejemplo");

async function waitFor(app: Capabase, s: Session, id: string, statuses: string[]) {
  for (let i = 0; i < 400; i++) {
    const j = await app.getJob(s, id);
    if (statuses.includes(j.status)) return j;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error("timeout");
}

describe("escritura de compraventa — flujo completo", () => {
  it("C25 · sin matriz vigente no genera y con la matriz de la mutuaria sí", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-"));
    const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x" });
    const { session: s, token } = await app.register({ orgName: "Estudio", name: "Abogada", email: "a@example.com", password: "clave-segura" });
    const [mutuaria] = await app.listCatalog(s, "mutuarias");
    const [proyecto] = await app.listCatalog(s, "proyectos");

    let job: Job = await app.createJob(s, { templateId: "escritura", name: "Camila Rojas Muñoz", selections: { mutuarias: mutuaria.id, proyectos: proyecto.id } });
    // el borrador de notaría se coteja después y las inscripciones del Conservador son del cierre (informe final)
    const files = (await fs.readdir(MUESTRAS)).filter((f) => !f.startsWith("Borrador") && !f.startsWith("Inscripciones"));
    ({ job } = await app.addFiles(s, job.id, await Promise.all(files.map(async (f) => ({ name: f, data: await fs.readFile(path.join(MUESTRAS, f)) })))));
    expect(job.files).toHaveLength(4);

    await app.process(s, job.id);
    job = await waitFor(app, s, job.id, ["pendiente_revision", "error_extraccion"]);
    expect(job.error).toBeUndefined();
    const v = (k: string) => job.fields[k]?.value;
    expect(v("comprador.nombre")).toBe("CAMILA ANDREA ROJAS MUÑOZ");
    expect(v("comprador.estadoCivil")).toBe("Soltero(a)");
    expect(v("precio")).toBe("2400");
    expect(v("credito.monto")).toBe("1650");
    expect(v("subsidio.total")).toBe("650");
    expect(v("credito.tasa")).toBe("6.3");
    expect(v("credito.dividendo")).toBe("10.025664");
    expect(v("inmueble.superficieTerreno")).toBe("113.3");
    expect(job.fields["inmueble.deslindes"].origin).toBe("catalog");
    expect(job.files.find((f) => f.name.startsWith("Anexo"))?.documentType).toBe("anexo");
    expect(job.files.find((f) => f.name.startsWith("ODE"))?.documentType).toBe("ode");
    // suma: 1650 + 100 + 650 = 2400 y desglose 250+250+150 = 650: sin errores de cuadratura
    expect(job.issues.filter((i) => i.code === "suma-precio" || i.code === "desglose")).toHaveLength(0);

    // la corrección típica del abogado y los datos que el documento no trae
    job = await app.reviewFields(s, job.id, {
      "comprador.profesion": { value: "empleada" },
      "comprador.nacionalidad": { value: "chilena" },
      "comprador.genero": { value: "Femenino" },
      // RF-60: el tipo de cédula del comprador es obligatorio (RO-99)
      "comprador.tipoCedula": { value: "Nacional" },
      "resolucion.fecha": { value: "27-06-2025" },
      "resolucion.region": { value: "O'Higgins" },
      "resolucion.numero": { value: "3155" },
      "inmueble.unidad": { value: "Lote número 55" },
      "credito.primerVencimiento": { value: "día diez del mes subsiguiente a la fecha de esta escritura" },
    });
    expect(job.fields["comprador.profesion"].history[0]).toMatchObject({ from: "CONDUCTOR", to: "empleada" });
    const pend = Object.entries(job.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
    job = await app.reviewFields(s, job.id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
    const left = app.pendingApproval(job);
    expect(left).toEqual({ unconfirmed: [], errors: [] });

    // RF-58 · sin matriz vigente no se genera nada
    await app.approve(s, job.id);
    job = await waitFor(app, s, job.id, ["generada", "error_generacion"]);
    expect(job.status).toBe("error_generacion");
    expect(job.error).toBe("No hay una matriz vigente para Administradora de Mutuos Ejemplo S.A. y Condominio Los Aromos Etapa 1. Súbela en Plantillas.");
    expect(job.outputs).toEqual([]);

    // el admin sube la matriz de la mutuaria (sin proyecto), la deja vigente y vuelve a aprobar
    const h = createHandlers(app);
    const headers = { origin: "http://localhost", cookie: `${sessionCookieName(pack.id)}=${encodeURIComponent(token)}` };
    const matriz = new FormData();
    matriz.append("file", new File([new Uint8Array(await fs.readFile(path.join(__dirname, "..", "plantillas", "escritura-compraventa-mutuo.docx")))], "matriz.docx"));
    matriz.append("mutuarias", mutuaria.id);
    const alta = await h.POST(new Request("http://localhost/api/templates/escritura/matrices", { method: "POST", headers, body: matriz }), { params: Promise.resolve({ path: ["templates", "escritura", "matrices"] }) });
    expect(alta.status, await alta.clone().text()).toBe(201);
    const { id: matrizId } = (await alta.json()) as { id: string };
    const vigente = await h.PATCH(
      new Request(`http://localhost/api/templates/escritura/matrices/${matrizId}`, { method: "PATCH", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ status: "vigente" }) }),
      { params: Promise.resolve({ path: ["templates", "escritura", "matrices", matrizId] }) },
    );
    expect(vigente.status).toBe(200);

    await app.approve(s, job.id);
    job = await waitFor(app, s, job.id, ["generada", "error_generacion"]);
    expect(job.error).toBeUndefined();
    expect(job.outputs[0].matrix?.version).toBe(1);
    expect(job.outputs.map((o) => o.templateId)).toEqual(["escritura", "informe-final"]);
    expect(job.outputs[0].deliveredTo).toBe("Administradora de Mutuos Ejemplo S.A/Condominio Los Aromos Etapa 1/Operaciones individuales/Camila Rojas Muñoz/Compraventa CAMILA ANDREA ROJAS MUÑOZ.docx".replace("S.A/", "S.A./").replace("S.A./", "S.A./"));

    const md = (await app.renderOutput(s, job.id, job.outputs[0].id, "md")).data as string;
    await fs.writeFile(path.join(tmp, "escritura.md"), md);
    expect(md).toContain("doña CAMILA ANDREA ROJAS MUÑOZ**, de nacionalidad chilena, soltera, empleada");
    expect(md).toContain("correspondiente al Lote número 55");
    expect(md).toContain("protocoliza bajo el número 21746-2025");
    expect(md).toContain("2.400,00 Unidades de Fomento (dos mil cuatrocientas Unidades de Fomento)");
    expect(md).toContain("113,30 metros cuadrados (ciento trece coma treinta metros cuadrados)");
    expect(md).toContain("10,025664 Unidades de Fomento");
    expect(md).toContain("PRIMERA: ANTECEDENTES DEL INMUEBLE");
    expect(md).toMatch(/DÉCIMA: MANDATARIO/); // sin fiador: la numeración sigue continua
    expect(md).not.toMatch(/FIANZA/);
    expect(md).toContain("ALZAMIENTO BANCO DE EJEMPLO");
    expect(md).toContain("Presente en este acto don(ña) ______"); // apoderado del banco en blanco, nunca inventado
    const informe = (await app.renderOutput(s, job.id, job.outputs[1].id, "md")).data as string;
    expect(informe).toContain("CAMILA ANDREA ROJAS MUÑOZ");
    expect(informe).toContain("| Dominio | ______ |");

    // cotejo del borrador de notaría: detecta la única diferencia
    const borrador = await fs.readFile(path.join(MUESTRAS, "Borrador notaría con diferencia - Rojas Muñoz.pdf"));
    const cmp = await app.compare(s, job.id, "visto-bueno", { name: "borrador.pdf", data: borrador });
    // RF-68: de los 16 datos de siempre solo difiere el crédito; los 9 que se suman, si no están, quedan sin comprobar
    const nuevos = ["credito.cae", "comprador.regimen", "comprador2.regimen", "fiador.nombre", "fiador.rut", "fiador.estadoCivil", "fiador.regimen", "resolucion.fecha", "resolucion.region"];
    const bad = cmp.items.filter((i) => i.status !== "match" && !nuevos.includes(i.key));
    expect(bad.map((i) => i.key)).toEqual(["credito.monto"]);
    expect(["mismatch", "unreadable"]).toContain(bad[0].status);
    expect(cmp.items.filter((i) => i.status !== "match" && nuevos.includes(i.key) && i.status !== "unreadable")).toEqual([]);
    // el borrador no trae la fecha ni la región de la resolución: se cotejan y quedan «unreadable»
    expect(cmp.items.find((i) => i.key === "resolucion.fecha")?.status).toBe("unreadable");
    expect(cmp.items.find((i) => i.key === "resolucion.region")?.status).toBe("unreadable");
    expect(cmp.reply).toContain('debe decir "1.650,00"');
  }, 60_000);
});
