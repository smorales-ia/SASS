/**
 * Tarea 65 · INT-1 · integración de la tanda «escritura con matrices por mutuaria» en el nicho jurídico (C7 a C16 y C20),
 * con el pack real. Solo las muestras ficticias y datos inventados (RN-12); base en memoria, carpeta temporal y modo
 * local (sin IA): nunca red ni base real.
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs, existsSync, readFileSync } from "node:fs";
import ExcelJS from "exceljs";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "@capabase/core/server";
import type { IntakeProposal, Job, JobSummary, RenderContext, Session, TemplateData } from "@capabase/core";
import { pack } from "../lib/pack";
import { correoInsumosFaltantes, estadoInsumos, insumosExigidos } from "../lib/insumos";
import { filaOperacion } from "../lib/lista-operaciones";
import { agruparLote, crearLote, type LecturaLote } from "../lib/lote";
import { config, middleware } from "../middleware";

const RAIZ = path.join(__dirname, "..");
const MUESTRAS = path.join(RAIZ, "muestras", "Operación de ejemplo");
const WORD = path.join(RAIZ, "plantillas", "escritura-compraventa-mutuo.docx");
const MUTUARIA = "Administradora de Mutuos Ejemplo S.A.";
const PROYECTO = "Condominio Los Aromos Etapa 1";
const COMPRADORA = "CAMILA ANDREA ROJAS MUÑOZ";
const SEGUNDO = "PEDRO PRUEBA DOS";
const MOTIVO_CLAVE = "El archivo está protegido con contraseña. Quítale la clave y vuelve a subirlo.";
const escritura = pack.templates.find((t) => t.id === "escritura")!;

type Archivo = { name: string; data: Buffer };

const carpetas: string[] = [];
afterEach(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function muestras(): Promise<Archivo[]> {
  const nombres = (await fs.readdir(MUESTRAS)).filter((f) => !f.startsWith("Borrador") && !f.startsWith("Inscripciones"));
  return Promise.all(nombres.map(async (name) => ({ name, data: await fs.readFile(path.join(MUESTRAS, name)) })));
}

async function mundo() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-cierre3-"));
  carpetas.push(tmp);
  const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x" });
  const { session: s, token } = await app.register({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "clave-segura" });
  const h = createHandlers(app);
  const cabeceras = { origin: "http://localhost", cookie: `${sessionCookieName(pack.id)}=${encodeURIComponent(token)}` };
  const llamar = async (metodo: "GET" | "POST" | "PATCH", ruta: string, body?: FormData | object) => {
    const json = body !== undefined && !(body instanceof FormData);
    const req = new Request(`http://localhost/api/${ruta}`, {
      method: metodo,
      headers: { ...cabeceras, ...(json ? { "Content-Type": "application/json" } : {}) },
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });
    return h[metodo](req, { params: Promise.resolve({ path: ruta.split("?")[0].split("/") }) });
  };
  const [mutuaria] = await app.listCatalog(s, "mutuarias");
  const [semilla] = await app.listCatalog(s, "proyectos");
  const proyecto = await app.updateCatalogItem(s, "proyectos", semilla.id, {
    vendedor: "Inmobiliaria Prueba SpA",
    vendedorRut: "76.111.111-6",
    unidades: [{ unidad: "Lote 55", direccion: "Pasaje Prueba 123", rol: "999-55" }],
  });
  const selections = { mutuarias: mutuaria.id, proyectos: proyecto.id };

  const subirMatriz = async (data: Buffer) => {
    const form = new FormData();
    form.append("file", new File([new Uint8Array(data)], "matriz.docx"));
    form.append("mutuarias", mutuaria.id);
    return llamar("POST", "templates/escritura/matrices", form);
  };
  /** M1: la matriz del repo subida para la mutuaria, sin proyecto, y dejada vigente */
  const matrizVigente = async () => {
    const alta = await subirMatriz(await fs.readFile(WORD));
    expect(alta.status, await alta.clone().text()).toBe(201);
    const m1 = (await alta.json()) as { id: string; hash: string; version: number };
    expect((await llamar("PATCH", `templates/escritura/matrices/${m1.id}`, { status: "vigente" })).status).toBe(200);
    return m1;
  };
  const esperar = async (id: string, estados: string[]) => {
    const t0 = Date.now();
    for (;;) {
      const j = await app.getJob(s, id);
      if (estados.includes(j.status)) return j;
      if (Date.now() - t0 > 30_000) throw new Error(`timeout (estado ${j.status}, error ${j.error})`);
      await new Promise((r) => setTimeout(r, 40));
    }
  };
  const leer = async (id: string) => {
    await app.process(s, id);
    const j = await esperar(id, ["pendiente_revision", "error_extraccion"]);
    expect(j.status, j.error).toBe("pendiente_revision");
    return j;
  };
  const revisar = (id: string, valores: Record<string, string>) => app.reviewFields(s, id, Object.fromEntries(Object.entries(valores).map(([k, value]) => [k, { value }])));
  /** Las correcciones de la revisión de muestra (sin `inmueble.unidad`) y después todo lo pendiente confirmado */
  const revisionDeMuestra = async (id: string, extra: Record<string, string> = {}) => {
    let job = await revisar(id, {
      "comprador.profesion": "empleada",
      "comprador.nacionalidad": "chilena",
      "comprador.genero": "Femenino",
      "comprador.tipoCedula": "Nacional",
      "resolucion.fecha": "27-06-2025",
      "resolucion.region": "O'Higgins",
      "resolucion.numero": "3155",
      "credito.primerVencimiento": "día diez del mes subsiguiente a la fecha de esta escritura",
      ...extra,
    });
    const pend = Object.entries(job.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
    job = await app.reviewFields(s, id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
    return job;
  };
  const generar = async (id: string) => {
    await app.approve(s, id);
    const j = await esperar(id, ["generada", "error_generacion"]);
    expect(j.error).toBeUndefined();
    return j;
  };
  const resumen = async (id: string, archivadas = false) => {
    const { items } = await app.listJobs(s, { archived: archivadas, pageSize: 100 });
    const item = items.find((x) => x.id === id);
    expect(item, id).toBeDefined();
    return item as JobSummary;
  };
  return { tmp, app, s: s as Session, llamar, mutuaria, proyecto, selections, subirMatriz, matrizVigente, leer, revisar, revisionDeMuestra, generar, resumen };
}
type Mundo = Awaited<ReturnType<typeof mundo>>;

/** Ruta en disco de un documento entregado (`deliveredTo` es relativo a la carpeta de la empresa) */
async function entregado(m: Mundo, deliveredTo: string): Promise<Buffer> {
  const todos = (await fs.readdir(path.join(m.tmp, "files"), { recursive: true })) as string[];
  const rel = todos.find((x) => x.split(path.sep).join("/").endsWith(deliveredTo));
  expect(rel, deliveredTo).toBeDefined();
  return fs.readFile(path.join(m.tmp, "files", rel!));
}

/** La escritura de la primera operación, desde la ODE (C7, pasos 1 a 6) */
async function primeraEscritura(m: Mundo) {
  const m1 = await m.matrizVigente();
  const ode = (await muestras()).find((f) => f.name.startsWith("ODE"))!;
  const propuesta: IntakeProposal = await m.app.proposeFromFile(m.s, "escritura", ode);
  const creado = await m.app.createJob(m.s, { templateId: "escritura", name: propuesta.title!, selections: m.selections, selectionRows: { "proyectos.unidades": "Lote 55" } });
  const subida = await m.app.addFiles(m.s, creado.id, await muestras());
  const leido = await m.leer(creado.id);
  const revisado = await m.revisionDeMuestra(creado.id);
  const pendiente = m.app.pendingApproval(revisado);
  const generado = await m.generar(creado.id);
  return { m1, propuesta, subida, leido, pendiente, job: generado };
}

const SEGUNDO_COMPRADOR = {
  "comprador2.tiene": "true",
  "comprador2.nombre": SEGUNDO,
  "comprador2.rut": "12.345.678-5",
  "comprador2.genero": "Masculino",
  "comprador2.nacionalidad": "chileno",
  "comprador2.estadoCivil": "Soltero(a)",
  "comprador2.profesion": "profesor",
  "comprador2.domicilio": "Calle Inventada 123",
  "comprador2.comuna": "Rancagua",
  "comprador2.tipoCedula": "De extranjería",
};

/** La segunda escritura de la misma compradora, con dos compradores (C8) */
async function segundaEscritura(m: Mundo) {
  const creado = await m.app.createJob(m.s, { templateId: "escritura", name: COMPRADORA, selections: m.selections });
  await m.app.addFiles(m.s, creado.id, await muestras());
  await m.leer(creado.id);
  await m.revisionDeMuestra(creado.id, { "comprador.tipoCedula": "De extranjería", ...SEGUNDO_COMPRADOR });
  return m.generar(creado.id);
}

async function markdown(m: Mundo, job: Job, i: number) {
  return m.app.renderOutput(m.s, job.id, job.outputs[i].id, "md");
}

async function xlsx(filas: string[][]): Promise<Buffer> {
  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet("ODE");
  for (const f of filas) hoja.addRow(f);
  return Buffer.from(await libro.xlsx.writeBuffer());
}

describe("INT-1 · escritura con matrices · nicho jurídico", () => {
  it("C7 · de la ODE a la escritura archivada", async () => {
    const m = await mundo();
    const r = await primeraEscritura(m);
    expect(r.propuesta.group).toBe("15.678.234-3");
    expect(r.propuesta.title).toBe(COMPRADORA);
    expect(r.propuesta.selections).toEqual({});
    expect(r.subida.rejected).toEqual([]);
    expect(r.subida.job.files).toHaveLength(4);

    const f = r.leido.fields;
    for (const [clave, valor] of [["vendedor.nombre", "Inmobiliaria Prueba SpA"], ["inmueble.direccion", "Pasaje Prueba 123"], ["inmueble.rol", "999-55"]]) {
      expect(f[clave], clave).toMatchObject({ value: valor, origin: "catalog" });
      expect(f[clave].level, clave).toBeUndefined();
      expect(f[clave].page, clave).toBeUndefined();
    }
    const leidos = Object.entries(f).filter(([, x]) => x.origin === "heuristic" && x.value !== null);
    expect(leidos.length).toBeGreaterThan(5);
    for (const [clave, x] of leidos) expect(["alto", "medio", "bajo"], clave).toContain(x.level);
    for (const [clave, x] of Object.entries(f).filter(([, x]) => x.level === "bajo" && !x.requiresConfirmation)) {
      const def = pack.fields.find((d) => d.key === clave)!;
      expect(def.showIf, clave).toBeDefined();
      expect(f[def.showIf!.key]?.value ?? null, `${clave}: ${x.value}`).not.toBe(def.showIf!.equals);
    }
    expect(r.leido.crossChecks).toEqual([]);
    expect(r.leido.issues.filter((i) => i.code === "cruce" || i.code === "otra-persona")).toEqual([]);
    expect(r.pendiente).toEqual({ unconfirmed: [], errors: [] });

    const salida = r.job.outputs[0];
    expect(salida.matrix).toEqual({ id: r.m1.id, version: 1, hash: r.m1.hash });
    expect(salida.deliveredTo?.endsWith(`/Operaciones individuales/${COMPRADORA}/Compraventa ${COMPRADORA}.docx`), salida.deliveredTo).toBe(true);
    const md = (await markdown(m, r.job, 0)).data as string;
    for (const texto of ["Inmobiliaria Prueba SpA", "Pasaje Prueba 123", "999-55", "empleada, cédula nacional de identidad número 15.678.234-3"]) expect(md).toContain(texto);

    expect((await m.llamar("PATCH", `jobs/${r.job.id}`, { archived: true })).status).toBe(200);
    const activas = (await (await m.llamar("GET", "jobs")).json()) as { items: JobSummary[] };
    const archivadas = (await (await m.llamar("GET", "jobs?archived=1")).json()) as { items: JobSummary[] };
    expect(activas.items.map((x) => x.id)).not.toContain(r.job.id);
    expect(archivadas.items.map((x) => x.id)).toContain(r.job.id);
    const acciones = (await m.app.getJob(m.s, r.job.id)).audit.map((e) => e.action);
    let desde = 0;
    for (const a of ["creado", "archivos agregados", "proceso iniciado", "datos leídos", "revisión", "aprobado", "generado", "archivada"]) {
      const i = acciones.indexOf(a, desde);
      expect(i, `${a} en ${acciones.join(" | ")}`).toBeGreaterThanOrEqual(0);
      desde = i + 1;
    }
  }, 120_000);

  it("C8 · la segunda escritura del mismo comprador sale con los dos compradores en su carpeta", async () => {
    const m = await mundo();
    const primera = await primeraEscritura(m);
    const antes = await entregado(m, primera.job.outputs[0].deliveredTo!);
    expect((await m.llamar("PATCH", `jobs/${primera.job.id}`, { archived: true })).status).toBe(200);

    const job = await segundaEscritura(m);
    const { code } = await m.resumen(job.id);
    expect(job.folderSuffix).toBe(code);
    const destino = job.outputs[0].deliveredTo!;
    expect(destino.endsWith(`/${COMPRADORA} (${code})/Compraventa ${COMPRADORA} y ${SEGUNDO}.docx`), destino).toBe(true);
    expect((await entregado(m, primera.job.outputs[0].deliveredTo!)).equals(antes)).toBe(true);
    expect(job.outputs[0].matrix?.id).toBe(primera.m1.id);

    const md = (await markdown(m, job, 0)).data as string;
    expect(md).toContain("empleada, cédula de identidad para extranjeros número 15.678.234-3");
    const comparecencia = md.split(/\n\s*\n/).find((p) => p.includes("ante mí"));
    expect(comparecencia).toContain(SEGUNDO);
    expect(comparecencia).toContain("cédula de identidad para extranjeros número 12.345.678-5");

    const informe = await markdown(m, job, 1);
    expect(informe.data as string).toContain("I. Deudores");
    expect(informe.data as string).toContain(SEGUNDO);
    expect(informe.fileName.startsWith(`Informe final (borrador) ${COMPRADORA} y ${SEGUNDO}`), informe.fileName).toBe(true);
  }, 180_000);

  it("C9 · los certificados del segundo comprador se cruzan entre sí y no son de otra persona", async () => {
    const m = await mundo();
    const creado = await m.app.createJob(m.s, { templateId: "escritura", name: "Operación con certificados", selections: m.selections });
    const matrimonio = "Certificado de matrimonio prueba.txt";
    const nacimiento = "Certificado de nacimiento prueba.txt";
    await m.app.addFiles(m.s, creado.id, await muestras());
    await m.app.addFiles(m.s, creado.id, [
      { name: matrimonio, data: Buffer.from("Certificado de matrimonio\nRUT: 12.345.678-5\nEstado Civil: Casado(a)") },
      { name: nacimiento, data: Buffer.from("Certificado de nacimiento\nRUT: 12.345.678-5\nEstado Civil: Soltero(a)") },
    ]);
    const leido = await m.leer(creado.id);
    const certificados = [matrimonio, nacimiento].map((n) => leido.files.find((f) => f.name === n)!);
    for (const c of certificados) expect(c, c.name).toMatchObject({ documentType: "certificado", identityValue: "12.345.678-5" });
    const otraPersona = leido.issues.filter((i) => i.code === "otra-persona") as Array<{ fileId?: string }>;
    expect(otraPersona.map((i) => i.fileId).sort()).toEqual(certificados.map((c) => c.id).sort());
    const campos = (j: Job) => (j.crossChecks ?? []).map((c) => c.field);
    expect(campos(leido)).not.toContain("comprador.estadoCivil");
    expect(campos(leido)).not.toContain("comprador2.estadoCivil");

    const uno = await m.revisar(creado.id, { "comprador2.tiene": "true", "comprador2.nombre": SEGUNDO, "comprador2.rut": "12.345.678-5" });
    expect(uno.issues.filter((i) => i.code === "otra-persona")).toEqual([]);
    for (const n of [matrimonio, nacimiento]) expect(uno.files.find((f) => f.name === n)?.identityConfirmed, n).toBeUndefined();
    expect(campos(uno)).not.toContain("comprador.estadoCivil");
    const cruce = uno.crossChecks?.find((c) => c.field === "comprador2.estadoCivil");
    expect(cruce, "cruce del segundo comprador").toBeDefined();
    expect(cruce!.chosen).toBeUndefined();
    expect(cruce!.values.map((v) => v.value)).toEqual(["Casado(a)", "Soltero(a)"]);
    expect(m.app.pendingApproval(uno).errors).toContain(
      `Estado civil del segundo comprador: los documentos no coinciden (Casado(a) en ${matrimonio}; Soltero(a) en ${nacimiento}). Elige el valor que corresponde.`,
    );

    const dos = await m.revisar(creado.id, { "comprador2.estadoCivil": "Soltero(a)" });
    expect(dos.crossChecks?.find((c) => c.field === "comprador2.estadoCivil")?.chosen).toMatchObject({ value: "Soltero(a)", by: "admin@prueba.test" });
    expect(dos.issues.filter((i) => i.code === "cruce")).toEqual([]);
  }, 120_000);

  it("C10 · el segundo comprador se busca y se muestra en la lista", async () => {
    const m = await mundo();
    const primera = await primeraEscritura(m);
    expect((await m.llamar("PATCH", `jobs/${primera.job.id}`, { archived: true })).status).toBe(200);
    const job = await segundaEscritura(m);
    const { code } = await m.resumen(job.id);

    for (const q of ["123456785", "pedro prueba", code]) {
      const res = await m.llamar("GET", `jobs?q=${encodeURIComponent(q)}`);
      expect(res.status, q).toBe(200);
      const lista = (await res.json()) as { total: number; items: JobSummary[] };
      expect(lista.total, q).toBe(1);
      const item = lista.items[0];
      expect(item.id, q).toBe(job.id);
      expect(item.listValues, q).toEqual({ "comprador2.tiene": "true", "comprador2.nombre": SEGUNDO });
      expect(item.selectionTitles, q).toEqual({ mutuarias: MUTUARIA, proyectos: PROYECTO });
      expect(filaOperacion(item), q).toEqual({ identificador: item.code, comprador: `${COMPRADORA} y ${SEGUNDO}`, mutuaria: MUTUARIA, proyecto: PROYECTO, etapa: "Sin dato" });
    }
  }, 180_000);

  it("C11 · las etiquetas nuevas de la escritura no faltan ni sobran al subir una matriz", async () => {
    const m = await mundo();
    const subir = async (data: Buffer) => {
      const res = await m.subirMatriz(data);
      expect(res.status, await res.clone().text()).toBe(201);
      return (await res.json()) as { missingTags: string[]; extraTags: string[] };
    };
    const a = await subir(await fs.readFile(WORD));
    expect(a.extraTags).toEqual([]);
    for (const k of ["comprador.tipoCedula", "comprador.conyugeTipoCedula", "fiador.tipoCedula", "fiador.regimen", "mandatario.tipoCedula", "comprador2.tipoCedula", "comprador2.genero", "comprador2.estadoCivil"])
      expect(a.missingTags, k).not.toContain(k);

    const texto = "{comprador.cedulaTexto} {comprador.rut_palabras} {comprador2.nombre} {comprador2.cedulaTexto} {comprador2.rut_palabras} {fiador.regimen} {fiador.conyugeRut_palabras} {mandatario.cedulaTexto}";
    const b = await subir(await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun(texto)] })] }] })));
    expect(b.extraTags).toEqual([]);
    for (const k of ["comprador.tipoCedula", "comprador.rut", "comprador2.nombre", "comprador2.rut", "comprador2.tipoCedula", "fiador.regimen", "fiador.conyugeRut", "mandatario.tipoCedula"])
      expect(b.missingTags, k).not.toContain(k);
    expect(b.missingTags).toContain("comprador.nombre");
  }, 60_000);

  it("C12 · la propuesta reconoce el proyecto por el RUT del vendedor", async () => {
    const m = await mundo();
    const proponer = async (filas: string[][]) => m.app.proposeFromFile(m.s, "escritura", { name: "ODE prueba.xlsx", data: await xlsx(filas) });
    const comun = [["Nombre", "Persona Prueba"], ["RUT", "12.345.678-5"]];
    const a = await proponer([...comun, ["RUT Vendedor", "76.111.111-6"]]);
    const b = await proponer([...comun, ["Unidad", "Lote 55"]]);
    for (const p of [a, b]) expect(p).toMatchObject({ group: "12.345.678-5", title: "Persona Prueba" });
    expect(a.selections).toEqual({ proyectos: m.proyecto.id });
    expect(b.selections).toEqual({});
  }, 60_000);

  it("C13 · el lote crea en una carpeta propia y lo ilegible queda fuera", async () => {
    const m = await mundo();
    const previa = await m.app.createJob(m.s, { templateId: "escritura", name: "Persona Prueba Uno", selections: m.selections });
    await m.app.addFiles(m.s, previa.id, [{ name: "ficha.txt", data: Buffer.from("Ficha inventada") }]);

    const ode = await xlsx([["Nombre", "Persona Prueba Uno"], ["RUT", "11.111.111-1"], ["Mutuaria", MUTUARIA], ["Proyecto", PROYECTO]]);
    const cifrado = Buffer.concat([Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]), Buffer.alloc(100)]);
    const fuentes: Archivo[] = [{ name: "ode-a.xlsx", data: ode }, { name: "cifrado.docx", data: cifrado }];
    const lecturas: LecturaLote[] = [];
    for (const f of fuentes) lecturas.push(await m.app.proposeFromFile(m.s, "escritura", f));

    const { grupos, sinAsociar } = agruparLote(lecturas);
    expect(grupos).toHaveLength(1);
    expect(grupos[0]).toMatchObject({ rut: "11.111.111-1", nombre: "Persona Prueba Uno", selections: m.selections });
    expect(sinAsociar).toEqual([{ archivo: "cifrado.docx", motivo: "No pudimos leer este archivo." }]);

    const r = await crearLote({
      templateId: "escritura",
      grupos,
      archivos: new Map(fuentes.map((f) => [f.name, new File([new Uint8Array(f.data)], f.name)])),
      api: {
        createJob: (input) => m.app.createJob(m.s, input),
        uploadFiles: async (id, files) => m.app.addFiles(m.s, id, await Promise.all(files.map(async (f) => ({ name: f.name, data: Buffer.from(await f.arrayBuffer()) })))),
      },
    });
    expect(r).toEqual({ creadas: [{ rut: "11.111.111-1", jobId: expect.any(String), noSubidos: [] }], error: null });
    const id = r.creadas[0].jobId;
    const job = await m.app.getJob(m.s, id);
    expect(job.files.map((f) => f.name)).toEqual(["ode-a.xlsx"]);
    expect(job.folderSuffix).toBe((await m.resumen(id)).code);
    expect(job.audit.map((e) => e.action)).toEqual(["creado", "archivos agregados"]);

    const aMano = await m.app.addFiles(m.s, id, [fuentes[1]]);
    expect(aMano.rejected).toEqual([{ name: "cifrado.docx", reason: MOTIVO_CLAVE }]);
    expect(aMano.job.files).toHaveLength(1);
  }, 60_000);

  it("C14 · el correo de insumos sale de la mutuaria y del tipo corregido", async () => {
    const m = await mundo();
    const mutuaria = await m.app.updateCatalogItem(m.s, "mutuarias", m.mutuaria.id, { insumosExigidos: "ode,hoja-resumen,resolucion-subsidio" });
    expect(mutuaria.version).toBe(2);
    const creado = await m.app.createJob(m.s, { templateId: "escritura", name: "Operación de insumos", selections: m.selections });
    const ode = (await muestras()).find((f) => f.name.startsWith("ODE"))!;
    const { job } = await m.app.addFiles(m.s, creado.id, [ode, { name: "documento.txt", data: Buffer.from("Texto de prueba sin tipo") }]);
    const documento = job.files.find((f) => f.name === "documento.txt")!;
    expect((await m.llamar("PATCH", `jobs/${job.id}/files/${documento.id}`, { documentType: "hoja-resumen" })).status).toBe(200);

    const corregido = await m.app.getJob(m.s, job.id);
    const tipos = pack.documentTypes.filter((t) => escritura.documentTypes!.includes(t.id));
    const estado = estadoInsumos(corregido.files, tipos, insumosExigidos(mutuaria.data.insumosExigidos, tipos));
    expect(estado.recibidos.map((t) => t.id)).toEqual(["ode", "hoja-resumen"]);
    expect(estado.faltantes.map((t) => t.id)).toEqual(["resolucion-subsidio"]);
    expect(estado.resumen).toBe("Recibidos: 2 de 3");
    const correo = correoInsumosFaltantes(corregido.name, estado.faltantes.map((t) => t));
    expect(correo.asunto).toBe("Insumos pendientes: Operación de insumos");
    expect(correo.cuerpo).toContain("- Resolución del subsidio");
    expect(correo.cuerpo).not.toContain("Hoja resumen del crédito");
    expect(correo.mailto.startsWith("mailto:?subject=")).toBe(true);
  }, 60_000);

  it("C15 · los enlaces de la tanda llevan a pantallas que existen", () => {
    const fuente = (rel: string) => {
      expect(existsSync(path.join(RAIZ, rel)), rel).toBe(true);
      return readFileSync(path.join(RAIZ, rel), "utf8");
    };
    const contiene = (rel: string, textos: string[]) => {
      const t = fuente(rel);
      for (const x of textos) expect(t, `${rel} · ${x}`).toContain(x);
    };
    contiene("app/(app)/operaciones/nueva/page.tsx", ["/operaciones/lote", "rowChoices(", "selectionRows", "proposeFromFile(", "aplicarPropuesta("]);
    contiene("app/(app)/operaciones/lote/page.tsx", ['"/operaciones"']);
    contiene("components/review/cross-checks.tsx", ["/insumos"]);
    contiene("app/(app)/operaciones/[id]/insumos/page.tsx", ["/revision"]);
    contiene("app/(app)/operaciones/[id]/revision/page.tsx", ["CrossChecks", "ordenarPorNivel(", "page={"]);
    contiene("app/(app)/plantillas/page.tsx", ["@capabase/estructura/rutas/matrices", "{comprador.cedulaTexto}"]);
    contiene("app/(app)/mantenedores/page.tsx", ["CatalogRowsField", "tableColumns", "CAMPO_INSUMOS_EXIGIDOS"]);
  });

  it("C16 · las pantallas de la tanda piden sesión", () => {
    const url = (ruta: string) => `http://localhost${ruta}`;
    const rutas = ["/operaciones/lote", "/operaciones/nueva", "/operaciones", "/operaciones/abc/insumos", "/operaciones/abc/revision", "/mantenedores", "/plantillas", "/inicio"];
    for (const r of rutas) expect(unstable_doesMiddlewareMatch({ config, url: url(r) }), r).toBe(true);
    const res = middleware(new NextRequest(url("/operaciones/lote")));
    const destino = new URL(res.headers.get("location") ?? "");
    expect(destino.pathname).toBe("/entrar");
    expect(destino.searchParams.get("volver")).toBe("/operaciones/lote");
  });

  it("C20 · la escritura declara las etiquetas derivadas de los dos compradores, el fiador y el mandatario", () => {
    const derivadas: Record<string, string[]> = escritura.derivedTags ?? {};
    const exigidas: Array<[string, string[]]> = [
      ["comprador.cedulaTexto", ["comprador.tipoCedula"]],
      ["comprador.conyugeCedulaTexto", ["comprador.conyugeTipoCedula"]],
      ["fiador.cedulaTexto", ["fiador.tipoCedula"]],
      ["mandatario.cedulaTexto", ["mandatario.tipoCedula"]],
      ["fiador.estadoCivilTexto", ["fiador.estadoCivil", "fiador.regimen"]],
    ];
    for (const [tag, campos] of exigidas) expect(derivadas[tag], tag).toEqual(expect.arrayContaining(campos));

    const dato: TemplateData = {
      hoy: "23 de diciembre de 2026",
      comprador: { nombre: COMPRADORA, rut: "11.111.111-1", genero: "Femenino", estadoCivil: "Soltero(a)" },
      comprador2: {
        tiene: true,
        nombre: SEGUNDO,
        rut: "12.345.678-5",
        tipoCedula: "De extranjería",
        estadoCivil: "Casado(a)",
        regimen: "Sociedad conyugal",
        conyugeTipoCedula: "Nacional",
      },
    };
    const ctx = { job: { name: "Operación de prueba", fields: {}, outputs: [] }, fields: [], catalogs: {}, now: new Date("2026-12-23T12:00:00Z") } as unknown as RenderContext;
    const preparado = escritura.prepare!(dato, ctx) as Record<string, Record<string, unknown>>;
    const conGemela: string[] = [];
    for (const [tag, campos] of Object.entries(derivadas)) {
      if (!tag.startsWith("comprador.")) continue;
      const x = tag.slice("comprador.".length);
      if (preparado.comprador2[x] === undefined) continue;
      conGemela.push(x);
      expect(derivadas[`comprador2.${x}`], `comprador2.${x}`).toEqual(campos.map((c) => c.replace(/^comprador\./, "comprador2.")));
    }
    expect(conGemela).toContain("cedulaTexto");
    expect(derivadas["comprador2.cedulaTexto"]).toContain("comprador2.tipoCedula");
    const claves = new Set(escritura.fields);
    for (const [tag, campos] of Object.entries(derivadas)) for (const c of campos) expect(claves.has(c), `${tag} → ${c}`).toBe(true);
  });
});
