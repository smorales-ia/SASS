/**
 * RF-59 · segundo comprador (C1–C13 y C15). Datos inventados y muestras ficticias, `MemoryStore`, carpeta temporal y
 * `LocalGateway` (sin IA); sin red.
 */
import { afterAll, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import PizZip from "pizzip";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "@capabase/core/server";
import type { DocBlock, Job, RenderContext, Session, TemplateData } from "@capabase/core";
import { pack } from "./pack";

const NICHO = path.join(__dirname, "..");
const MUESTRAS = path.join(NICHO, "muestras", "Operación de ejemplo");
const PLANTILLA = path.join(NICHO, "plantillas", "escritura-compraventa-mutuo.docx");
const PRIMERO = "CAMILA ANDREA ROJAS MUÑOZ";
const SEGUNDO = "PEDRO PRUEBA DOS";
const RUT_SEGUNDO = "12.345.678-5";

const plantilla = (id: string) => pack.templates.find((t) => t.id === id)!;
const campo = (key: string) => pack.fields.find((f) => f.key === key);
const ctx = (): RenderContext => ({ job: {} as Job, fields: [], catalogs: {}, now: new Date("2026-12-23T12:00:00Z") });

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
  form.append("file", new File([new Uint8Array(await fs.readFile(PLANTILLA))], "matriz.docx"));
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

/** Muestra leída, todavía sin corregir ni confirmar */
async function leida() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-segundo-"));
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
  return { app, s, job };
}

async function confirmarPendientes(app: Capabase, s: Session, job: Job) {
  const pend = Object.entries(job.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
  return app.reviewFields(s, job.id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
}

const cambios = (valores: Record<string, string>) => Object.fromEntries(Object.entries(valores).map(([k, value]) => [k, { value }]));

/** La operación M de la spec: corregida como en `flujo-escritura` y con todo lo pendiente confirmado */
async function operacionM() {
  const { app, s, job: base } = await leida();
  let job = await app.reviewFields(
    s,
    base.id,
    cambios({
      "comprador.profesion": "empleada",
      "comprador.nacionalidad": "chilena",
      "comprador.genero": "Femenino",
      "resolucion.fecha": "27-06-2025",
      "resolucion.region": "O'Higgins",
      "resolucion.numero": "3155",
      "inmueble.unidad": "Lote número 55",
      "credito.primerVencimiento": "día diez del mes subsiguiente a la fecha de esta escritura",
      "comprador.tipoCedula": "Nacional",
    }),
  );
  job = await confirmarPendientes(app, s, job);
  return { app, s, job };
}

const P: Record<string, string> = {
  "comprador2.tiene": "true",
  "comprador2.nombre": SEGUNDO,
  "comprador2.rut": RUT_SEGUNDO,
  "comprador2.genero": "Masculino",
  "comprador2.nacionalidad": "chileno",
  "comprador2.estadoCivil": "Soltero(a)",
  "comprador2.tipoCedula": "Nacional",
  "comprador2.profesion": "profesor",
  "comprador2.domicilio": "Calle Inventada 123",
  "comprador2.comuna": "Rancagua",
};

/** M con el segundo comprador P cargado en la revisión (y lo pendiente confirmado) */
async function conSegundo(extra: Record<string, string> = {}) {
  const { app, s, job: base } = await operacionM();
  let job = await app.reviewFields(s, base.id, cambios(P));
  if (Object.keys(extra).length) job = await app.reviewFields(s, job.id, cambios(extra));
  job = await confirmarPendientes(app, s, job);
  // presencia: los datos del segundo comprador quedaron guardados
  expect(job.fields["comprador2.nombre"]?.value).toBe(SEGUNDO);
  return { app, s, job };
}

async function aprobar(app: Capabase, s: Session, id: string) {
  await app.approve(s, id);
  const job = await waitFor(app, s, id, ["generada", "error_generacion"]);
  expect(job.error).toBeUndefined();
  return job;
}

const md = async (app: Capabase, s: Session, job: Job, i = 0) => (await app.renderOutput(s, job.id, job.outputs[i].id, "md")).data as string;
const parrafo = (texto: string, marca: string) => texto.split("\n").find((l) => l.includes(marca)) ?? "";
const blancos = (texto: string) => texto.split("______").length - 1;

/** D: una operación guardada antes del cambio (sin la clave `comprador2`) */
const datosD = (): TemplateData => ({
  comprador: { nombre: PRIMERO, rut: "11.111.111-1", genero: "Femenino", estadoCivil: "Soltero(a)" },
  hoy: "23 de diciembre de 2026",
});
const datosDos = (extra: Record<string, unknown> = {}): TemplateData => ({ ...datosD(), comprador2: { tiene: true, nombre: SEGUNDO, rut: RUT_SEGUNDO, ...extra } });

const bloques = (id: string, d: TemplateData): DocBlock[] => plantilla(id).renderBlocks!(d, ctx());
const nombreArchivo = (id: string, d: TemplateData) => plantilla(id).fileName!(d, ctx());
const preparar = (d: TemplateData) => plantilla("escritura").prepare!(d, ctx()) as Record<string, Record<string, unknown>>;

function tablaTras(lista: DocBlock[], titulo: string) {
  const i = lista.findIndex((b) => b.type === "heading" && b.level === 2 && b.text === titulo);
  expect(i, `título «${titulo}»`).toBeGreaterThanOrEqual(0);
  const tabla = lista[i + 1];
  expect(tabla?.type).toBe("table");
  return tabla?.type === "table" ? tabla.rows : [];
}

describe("RF-59 · segundo comprador", () => {
  it("C1 · el segundo comprador tiene los mismos datos y reglas que el primero", () => {
    const primeros = pack.fields.filter((f) => f.key.startsWith("comprador."));
    expect(primeros.length).toBeGreaterThanOrEqual(11);
    for (const f of primeros) {
      const gemeloKey = f.key.replace("comprador.", "comprador2.");
      const g = campo(gemeloKey);
      expect(g, gemeloKey).toBeDefined();
      const reglas = (x: typeof f) => ({ type: x.type, options: x.options, unit: x.unit, decimals: x.decimals, required: x.required, humanReview: x.humanReview });
      expect(reglas(g!), gemeloKey).toEqual(reglas(f));
      expect(g!.group, gemeloKey).toBe("Segundo comprador");
      expect(g!.aliases, gemeloKey).toBeUndefined();
      expect(g!.label.toLowerCase(), gemeloKey).toContain("segundo comprador");
      expect(pack.fields.filter((x) => x.label === g!.label), gemeloKey).toHaveLength(1);
      expect(g!.showIf, gemeloKey).toEqual(f.showIf ? { key: f.showIf.key.replace("comprador.", "comprador2."), equals: f.showIf.equals } : { key: "comprador2.tiene", equals: "true" });
    }
    const etiquetas: Record<string, string> = {
      nombre: "Nombre del segundo comprador",
      rut: "RUT del segundo comprador",
      genero: "Tratamiento del segundo comprador",
      nacionalidad: "Nacionalidad del segundo comprador",
      estadoCivil: "Estado civil del segundo comprador",
      regimen: "Régimen matrimonial del segundo comprador",
      conyuge: "Nombre del cónyuge del segundo comprador",
      conyugeRut: "RUT del cónyuge del segundo comprador",
      profesion: "Profesión u oficio del segundo comprador",
      domicilio: "Domicilio del segundo comprador",
      comuna: "Comuna del segundo comprador",
    };
    for (const [sufijo, label] of Object.entries(etiquetas)) expect(campo(`comprador2.${sufijo}`)?.label).toBe(label);
    expect(campo("comprador2.tipoCedula")).toBeDefined();
    expect(campo("comprador2.conyugeTipoCedula")).toBeDefined();
  });

  it("C2 · interruptor, orden y plantillas", () => {
    expect(campo("comprador2.tiene")).toMatchObject({ type: "boolean", label: "¿Hay segundo comprador?", group: "Segundo comprador", humanReview: true, defaultValue: "false" });
    expect(campo("comprador2.tiene")!.showIf).toBeUndefined();
    const claves = pack.fields.map((f) => f.key);
    const dos = claves.filter((k) => k.startsWith("comprador2."));
    const ultimoPrimero = claves.reduce((max, k, i) => (k.startsWith("comprador.") ? i : max), -1);
    for (const k of dos) {
      expect(claves.indexOf(k), k).toBeGreaterThan(ultimoPrimero);
      expect(claves.indexOf(k), k).toBeLessThan(claves.indexOf("fiador.tiene"));
      expect(plantilla("escritura").fields, k).toContain(k);
    }
    expect(plantilla("informe-final-cierre").fields).toEqual(expect.arrayContaining(["comprador2.tiene", "comprador2.nombre", "comprador2.rut"]));
  });

  it("C3 · la muestra no tiene segundo comprador y se confirma", async () => {
    const { app, job } = await leida();
    expect(job.fields["comprador2.tiene"]).toMatchObject({ value: "false", requiresConfirmation: true });
    const resto = pack.fields.map((f) => f.key).filter((k) => k.startsWith("comprador2.") && k !== "comprador2.tiene");
    expect(resto.length).toBeGreaterThanOrEqual(13);
    for (const k of resto) expect(job.fields[k], k).toMatchObject({ value: null, requiresConfirmation: false });
    const { unconfirmed } = app.pendingApproval(job);
    expect(unconfirmed).toContain("¿Hay segundo comprador?");
    expect(unconfirmed.filter((l) => l.toLowerCase().includes("segundo comprador"))).toEqual(["¿Hay segundo comprador?"]);
  }, 60_000);

  it("C4 · faltan datos del segundo comprador y no se aprueba", async () => {
    const { app, s, job: base } = await operacionM();
    let job = await app.reviewFields(s, base.id, cambios({ "comprador2.tiene": "true" }));
    expect(app.pendingApproval(job).errors).toEqual(
      expect.arrayContaining(
        ["nombre", "rut", "tratamiento", "nacionalidad", "estado civil", "profesión u oficio", "domicilio"].map((d) => `Falta ${d} del segundo comprador`),
      ),
    );
    await expect(app.approve(s, job.id)).rejects.toMatchObject({ status: 409, message: expect.stringContaining("Corrige: ") });

    job = await app.reviewFields(s, job.id, cambios({ "comprador2.rut": "12.345.678-9" }));
    expect(app.pendingApproval(job).errors).toContain("RUT del segundo comprador: el RUT 12.345.678-9 no es válido (dígito verificador)");
    job = await app.reviewFields(s, job.id, cambios({ "comprador2.estadoCivil": "Casado(a)" }));
    expect(app.pendingApproval(job).errors).toContain("Falta régimen matrimonial del segundo comprador");
  }, 60_000);

  it("C5 · la escritura de ejemplo incluye al segundo comprador", async () => {
    const sin = await operacionM();
    const textoSin = await md(sin.app, sin.s, await aprobar(sin.app, sin.s, sin.job.id));

    const { app, s, job } = await conSegundo();
    const texto = await md(app, s, await aprobar(app, s, job.id));
    const comparecencia = parrafo(texto, "ante mí");
    for (const t of [`doña ${PRIMERO}**, de nacionalidad chilena, soltera, empleada`, `don ${SEGUNDO}`, "de nacionalidad chilena, soltero, profesor",RUT_SEGUNDO, "domiciliado en Calle Inventada 123, comuna de Rancagua"]) {
      expect(comparecencia).toContain(t);
    }
    expect(texto.slice(0, texto.indexOf("ante mí"))).toContain(SEGUNDO);
    expect(parrafo(texto, ": COMPRAVENTA.")).toContain(SEGUNDO);
    expect(parrafo(texto, ": MUTUO HIPOTECARIO ENDOSABLE.")).toContain(SEGUNDO);
    const firmas = texto.slice(texto.indexOf("Doy fe.")).split("\n").map((l) => l.trim());
    expect(firmas).toContain(SEGUNDO);
    expect(blancos(texto)).toBe(blancos(textoSin));
  }, 60_000);

  it("C6 · el cónyuge del segundo comprador comparece con sociedad conyugal", async () => {
    const casado = {
      "comprador2.estadoCivil": "Casado(a)",
      "comprador2.regimen": "Sociedad conyugal",
      "comprador2.conyuge": "ANA CONYUGE PRUEBA",
      "comprador2.conyugeRut": "22.222.222-2",
    };
    const uno = await conSegundo(casado);
    const texto = await md(uno.app, uno.s, await aprobar(uno.app, uno.s, uno.job.id));
    expect(parrafo(texto, "ante mí")).toContain("casado y bajo el régimen de sociedad conyugal");
    const comparece = parrafo(texto, "Comparece además don(ña) ANA CONYUGE PRUEBA");
    expect(comparece).toContain("Comparece además don(ña) ANA CONYUGE PRUEBA");
    expect(comparece).toContain("22.222.222-2");

    const dos = await conSegundo({ ...casado, "comprador2.regimen": "Separación total de bienes" });
    const separado = await md(dos.app, dos.s, await aprobar(dos.app, dos.s, dos.job.id));
    expect(separado).toContain("casado y separado totalmente de bienes");
    expect(separado).not.toContain("ANA CONYUGE PRUEBA");
  }, 90_000);

  it("C7 · sin segundo comprador nada suyo llega al documento", async () => {
    const { app, s, job: base } = await operacionM();
    let job = await app.reviewFields(s, base.id, cambios({ "comprador2.tiene": "true", "comprador2.nombre": SEGUNDO, "comprador2.rut": RUT_SEGUNDO }));
    job = await app.reviewFields(s, job.id, cambios({ "comprador2.tiene": "false" }));
    job = await confirmarPendientes(app, s, job);
    // presencia: los datos siguen guardados con el interruptor apagado
    expect(job.fields["comprador2.nombre"]?.value).toBe(SEGUNDO);
    expect(job.fields["comprador2.tiene"]?.value).toBe("false");

    job = await aprobar(app, s, job.id);
    for (const i of [0, 1]) {
      const texto = await md(app, s, job, i);
      expect(texto).toContain(PRIMERO);
      expect(texto).not.toContain(SEGUNDO);
      expect(texto).not.toContain("segundo deudor");
    }
    expect(job.outputs[0].deliveredTo?.endsWith(`/Compraventa ${PRIMERO}.docx`), job.outputs[0].deliveredTo).toBe(true);
  }, 60_000);

  it("C8 · datos guardados sin segundo comprador salen igual", () => {
    const conResto = (): TemplateData => ({ ...datosD(), comprador2: { tiene: false, nombre: SEGUNDO } });
    const { comprador2: _d, ...preparadoD } = preparar(datosD());
    const { comprador2: _d2, ...preparadoResto } = preparar(conResto());
    expect(preparadoResto).toEqual(preparadoD);

    for (const id of ["escritura", "informe-final", "informe-final-cierre"]) expect(nombreArchivo(id, conResto()), id).toBe(nombreArchivo(id, datosD()));
    expect(nombreArchivo("escritura", datosD())).toBe(`Compraventa ${PRIMERO}`);
    expect(nombreArchivo("informe-final", datosD())).toBe(`Informe final (borrador) ${PRIMERO}`);
    expect(nombreArchivo("informe-final-cierre", datosD())).toBe(`Informe final ${PRIMERO}`);

    for (const id of ["informe-final", "informe-final-cierre"]) {
      expect(bloques(id, conResto()), id).toEqual(bloques(id, datosD()));
      expect(tablaTras(bloques(id, datosD()), "I. Deudor")).toEqual([["Nombre", PRIMERO], ["RUT", "11.111.111-1"]]);
    }
  });

  it("C9 · la plantilla no deja párrafos vacíos sin segundo comprador", async () => {
    const xml = new PizZip(await fs.readFile(PLANTILLA)).file("word/document.xml")!.asText();
    const parrafos = (xml.match(/<w:p[ >][\s\S]*?<\/w:p>/g) ?? []).map((p) => [...p.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(""));
    const etiquetas = parrafos.flatMap((texto, p) => [...texto.matchAll(/\{([^{}]*)\}/g)].map((m) => ({ p, tag: m[1].trim(), desde: m.index, hasta: m.index + m[0].length })));
    expect(etiquetas.map((e) => e.tag)).toContain("comprador2.nombre");

    const abiertas: Array<(typeof etiquetas)[number]> = [];
    const enUnParrafo = new Map<number, Array<[number, number]>>();
    for (const e of etiquetas) {
      if (e.tag === "#comprador2.tiene") abiertas.push(e);
      else if (e.tag === "/comprador2.tiene") {
        const abre = abiertas.pop();
        expect(abre, "cierre sin apertura").toBeDefined();
        if (abre!.p === e.p) enUnParrafo.set(e.p, [...(enUnParrafo.get(e.p) ?? []), [abre!.desde, e.hasta]]);
        else {
          expect(parrafos[abre!.p].trim(), "la apertura va sola en su párrafo").toBe("{#comprador2.tiene}");
          expect(parrafos[e.p].trim(), "el cierre va solo en su párrafo").toBe("{/comprador2.tiene}");
        }
      } else if (e.tag.includes("comprador2.")) expect(abiertas.length, `{${e.tag}} fuera de la condición`).toBeGreaterThan(0);
    }
    expect(abiertas).toEqual([]);
    for (const [p, tramos] of enUnParrafo) {
      let resto = parrafos[p];
      for (const [desde, hasta] of [...tramos].sort((a, b) => b[0] - a[0])) resto = resto.slice(0, desde) + resto.slice(hasta);
      expect(resto.trim(), `párrafo que queda vacío: ${parrafos[p]}`).not.toBe("");
    }
  });

  it("C10 · el nombre de los archivos incluye al segundo comprador", async () => {
    const { app, s, job: base } = await conSegundo();
    const job = await aprobar(app, s, base.id);
    expect(job.outputs[0].deliveredTo?.endsWith(`/Compraventa ${PRIMERO} y ${SEGUNDO}.docx`), job.outputs[0].deliveredTo).toBe(true);
    const { fileName } = await app.renderOutput(s, job.id, job.outputs[1].id, "md");
    expect(fileName.startsWith(`Informe final (borrador) ${PRIMERO} y ${SEGUNDO}`), fileName).toBe(true);
  }, 60_000);

  it("C11 · el informe final nombra a los dos deudores", () => {
    for (const id of ["informe-final", "informe-final-cierre"]) {
      expect(tablaTras(bloques(id, datosDos()), "I. Deudores")).toEqual([
        ["Nombre", PRIMERO],
        ["RUT", "11.111.111-1"],
        ["Nombre del segundo deudor", SEGUNDO],
        ["RUT del segundo deudor", RUT_SEGUNDO],
      ]);
    }
    expect(nombreArchivo("informe-final-cierre", datosDos())).toBe(`Informe final ${PRIMERO} y ${SEGUNDO}`);
  });

  it("C12 · el cotejo del visto bueno revisa al segundo comprador", async () => {
    const cotejar = (app: Capabase, s: Session, id: string, texto: string) => app.compare(s, id, "visto-bueno", { name: "borrador.txt", data: Buffer.from(texto) });
    const claves = ["comprador2.nombre", "comprador2.rut", "comprador2.estadoCivil"];

    const { app, s, job } = await conSegundo();
    const bien = await cotejar(app, s, job.id, `Comparece don ${SEGUNDO}, soltero, cédula número ${RUT_SEGUNDO}.`);
    expect(bien.items.map((i) => i.key)).toEqual(expect.arrayContaining(claves));
    for (const k of claves.slice(0, 2)) expect(bien.items.find((i) => i.key === k)?.status, k).toBe("match");

    const mal = await cotejar(app, s, job.id, "Borrador de escritura sin los datos esperados.");
    for (const k of claves.slice(0, 2)) {
      const item = mal.items.find((i) => i.key === k);
      expect(item, k).toBeDefined();
      expect(item!.status, k).not.toBe("match");
    }
    expect(mal.allMatch).toBe(false);

    const sin = await operacionM();
    const solo = await cotejar(sin.app, sin.s, sin.job.id, `Comparece doña ${PRIMERO}.`);
    expect(solo.items.map((i) => i.key)).toContain("comprador.nombre");
    expect(solo.items.filter((i) => i.key.startsWith("comprador2."))).toEqual([]);
  }, 90_000);

  it("C13 · los dos cotejos incluyen al segundo comprador", () => {
    const cotejos = pack.compare ?? [];
    expect(cotejos.map((c) => c.id)).toEqual(expect.arrayContaining(["visto-bueno", "inscripciones-cbr"]));
    for (const c of cotejos) {
      const primeros = c.fields.filter((k) => k.startsWith("comprador."));
      for (const k of primeros) expect(c.fields, `${c.id}: ${k}`).toContain(k.replace("comprador.", "comprador2."));
    }
    const de = (id: string) => cotejos.find((c) => c.id === id)!.fields;
    expect(de("inscripciones-cbr")).toEqual(expect.arrayContaining(["comprador2.nombre", "comprador2.rut"]));
    expect(de("visto-bueno")).toEqual(expect.arrayContaining(["comprador2.nombre", "comprador2.rut", "comprador2.estadoCivil"]));
  });

  it("C15 · la cédula del segundo comprador sigue la regla del primero", async () => {
    const d = preparar(datosDos({ tipoCedula: "De extranjería", estadoCivil: "Casado(a)", conyugeTipoCedula: "Nacional" }));
    expect(d.comprador2.cedulaTexto).toBe("cédula de identidad para extranjeros");
    expect(d.comprador2.conyugeCedulaTexto).toBe("cédula nacional de identidad");
    expect(preparar(datosDos()).comprador2.cedulaTexto).toBe("______");

    const { app, s, job } = await conSegundo();
    const comparecencia = parrafo(await md(app, s, await aprobar(app, s, job.id)), "ante mí");
    expect(comparecencia).toContain(SEGUNDO);
    const tramo = comparecencia.slice(comparecencia.indexOf(SEGUNDO), comparecencia.indexOf(RUT_SEGUNDO));
    expect(tramo).toContain("cédula nacional de identidad número ");
  }, 60_000);
});
