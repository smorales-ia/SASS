/**
 * Tarea 96 · datos que faltan de mandatario, crédito, inmueble y proyecto en la escritura (C3 a C16), con el pack real.
 * Solo las muestras ficticias y datos inventados (RN-12); base en memoria, carpeta temporal y modo local (sin IA):
 * nunca red ni base real.
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import ExcelJS from "exceljs";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "@capabase/core/server";
import { equalDecimals } from "@capabase/core";
import type { CatalogDef, FieldDef, Job, RenderContext, Session, TemplateData } from "@capabase/core";
import { pack } from "../lib/pack";

const MUESTRAS = path.join(__dirname, "..", "muestras", "Operación de ejemplo");
const escritura = pack.templates.find((t) => t.id === "escritura")!;
const HINT_COSTO = "Solo el costo total del crédito; nunca el costo total de un seguro. Si no está claro, déjalo vacío.";

type Archivo = { name: string; data: Buffer };

// ───────────── lo que pide la spec (§3) ─────────────
const ESTADOS = () => campo("comprador.estadoCivil").options;
const TRATAMIENTOS = ["Femenino", "Masculino"];

type Extra = { unit?: string; decimals?: number; options?: () => string[] | undefined };
/** [clave, rótulo, tipo, alias, grupo, extra] */
const TABLA: Array<[string, string, string, string, string, Extra?]> = [
  ["mandatario.genero", "Tratamiento del mandatario", "enum", "Tratamiento Mandatario", "Mandatario", { options: () => TRATAMIENTOS }],
  ["mandatario.nacionalidad", "Nacionalidad del mandatario", "text", "Nacionalidad Mandatario", "Mandatario"],
  ["mandatario.estadoCivil", "Estado civil del mandatario", "enum", "Estado Civil Mandatario", "Mandatario", { options: ESTADOS }],
  ["mandatario.profesion", "Profesión del mandatario", "text", "Profesión Mandatario", "Mandatario"],
  ["credito.tablaFecha", "Fecha de protocolización de la tabla de desarrollo", "date", "Fecha Protocolización Tabla", "Precio y crédito"],
  ["credito.tablaNotaria", "Notaría de protocolización de la tabla de desarrollo", "text", "Notaría Protocolización Tabla", "Precio y crédito"],
  ["credito.impuesto", "Impuesto al mutuo", "money", "Impuesto al Mutuo", "Precio y crédito", { unit: "UF", decimals: 2 }],
  ["credito.gastosOperacionales", "Gastos operacionales", "money", "Gastos Operacionales", "Precio y crédito", { unit: "UF", decimals: 2 }],
  ["seguros.desgravamenPrima", "Prima del seguro de desgravamen", "money", "Prima Desgravamen", "Precio y crédito", { unit: "UF" }],
  ["seguros.incendioPrima", "Prima del seguro de incendio", "money", "Prima Incendio", "Precio y crédito", { unit: "UF" }],
  ["seguros.cesantiaPrima", "Prima del seguro de cesantía", "money", "Prima Cesantía", "Precio y crédito", { unit: "UF" }],
  ["gracia.meses", "Meses de gracia", "number", "Meses de Gracia", "Período de gracia", { unit: "meses" }],
  ["gracia.interes", "Interés del período de gracia", "money", "Interés Período de Gracia", "Período de gracia", { unit: "UF", decimals: 2 }],
  ["gracia.montoTotal", "Monto total del mutuo", "money", "Monto Total del Mutuo", "Período de gracia", { unit: "UF", decimals: 2 }],
  ["gracia.plazoTotal", "Plazo total", "number", "Plazo Total", "Período de gracia", { unit: "meses" }],
  ["gracia.primerDividendoMes", "Mes del primer dividendo", "text", "Mes Primer Dividendo", "Período de gracia"],
  ["inmueble.precioVivienda", "Precio de la vivienda", "money", "Precio Vivienda", "Inmueble", { unit: "UF", decimals: 2 }],
  ["inmueble.precioEstacionamiento", "Precio del estacionamiento", "money", "Precio Estacionamiento", "Inmueble", { unit: "UF", decimals: 2 }],
  ["inmueble.precioBodega", "Precio de la bodega", "money", "Precio Bodega", "Inmueble", { unit: "UF", decimals: 2 }],
  ["inmueble.rolEstacionamiento", "Rol del estacionamiento", "text", "Rol del Estacionamiento", "Inmueble"],
  ["inmueble.rolBodega", "Rol de la bodega", "text", "Rol de la Bodega", "Inmueble"],
  ["inmueble.piso", "Piso", "text", "Piso", "Inmueble"],
  ["inmueble.torre", "Torre", "text", "Torre", "Inmueble"],
  ["inmueble.manzana", "Manzana", "text", "Manzana", "Inmueble"],
  ["inmueble.tipoCasa", "Tipo de casa", "text", "Tipo de Casa", "Inmueble"],
  ["inmueble.lamina", "Número de lámina", "text", "Lámina", "Inmueble"],
  ["subsidio.cantidad", "Cantidad de subsidios de la resolución", "number", "Cantidad de Subsidios", "Precio y crédito"],
];
const CLAVES_TABLA = TABLA.map(([k]) => k);

/** Las claves del proyecto que llegan a la escritura: [clave de la escritura, campo del mantenedor, tipo] */
const DEL_PROYECTO: Array<[string, string, string]> = [
  ["vendedor.domicilio", "domicilioVendedor", "text"],
  ...(
    [
      ["representanteVendedorNacionalidad", "text"],
      ["representanteVendedorEstadoCivil", "text"],
      ["representanteVendedorProfesion", "text"],
      ["representanteVendedor2", "text"],
      ["representanteVendedor2Rut", "rut"],
      ["representanteVendedor2Nacionalidad", "text"],
      ["representanteVendedor2EstadoCivil", "text"],
      ["representanteVendedor2Profesion", "text"],
      ["inscripcionesAlzan", "longtext"],
      ["prestamoEnlace", "longtext"],
      ["profesionales", "longtext"],
      ["actaVenta", "longtext"],
    ] as Array<[string, string]>
  ).map(([k, tipo]): [string, string, string] => [`proyecto.${k}`, k, tipo]),
];
const ALZANTE = ["alzante.rut", "alzante.representante", "alzante.personeria"];
const APODERADO = ["apoderado.nombre", "apoderado.rut", "apoderado.representa", "apoderado.personeria", "apoderado.vigencia"];
/** [columna de la mutuaria, rótulo en la escritura, rótulo en el mantenedor, tipo] */
const REPRESENTANTE: Array<[string, string, string, string]> = [
  ["representanteGenero", "Tratamiento del representante del acreedor", "Tratamiento del representante", "enum"],
  ["representanteNacionalidad", "Nacionalidad del representante del acreedor", "Nacionalidad del representante", "text"],
  ["representanteEstadoCivil", "Estado civil del representante del acreedor", "Estado civil del representante", "enum"],
  ["representanteProfesion", "Profesión del representante del acreedor", "Profesión del representante", "text"],
];
const DEL_REPRESENTANTE = REPRESENTANTE.map(([c]) => `mutuaria.${c}`);
const DERIVADAS = ["mandatario.don", "mandatario.elMandatario", "mandatario.estadoCivilTexto", "mutuaria.representanteDon", "mutuaria.representanteEstadoCivilTexto"];

/** Todas las claves de la matriz T */
const CLAVES_T = [...CLAVES_TABLA, ...DEL_PROYECTO.map(([k]) => k), "bancoAlzante", ...ALZANTE, ...APODERADO, "mutuaria.representante", ...DEL_REPRESENTANTE, ...DERIVADAS];
/** La muestra trae mandatario: sin su nombre en la matriz, #93 impide aprobar */
const LINEAS_T = [...CLAVES_T, "mandatario.nombre"];

const UNIDAD_COLUMNAS: Array<[string, string, string]> = [
  ["superficieTerreno", "Superficie del terreno (m²)", "number"],
  ["superficieConstruida", "Superficie construida (m²)", "number"],
  ["deslindes", "Deslindes", "longtext"],
  ["piso", "Piso", "text"],
  ["torre", "Torre", "text"],
  ["manzana", "Manzana", "text"],
  ["tipo", "Tipo de casa", "text"],
  ["rolEstacionamiento", "Rol del estacionamiento", "text"],
  ["precioEstacionamiento", "Precio del estacionamiento", "money"],
  ["rolBodega", "Rol de la bodega", "text"],
  ["precioBodega", "Precio de la bodega", "money"],
];

const BANCO = { nombre: "Banco Prueba S.A.", rut: "96.555.555-2", representante: "Representante Prueba", personeria: "Personería de prueba del banco" };
const APODERADO_DATOS = {
  nombre: "Apoderado Prueba",
  rut: "12.345.678-5",
  representa: "Administradora de Mutuos Ejemplo S.A.",
  personeria: "Personería de prueba del apoderado",
  vigencia: "31-12-2027",
};
const REPRESENTANTE_DATOS = {
  representanteGenero: "Femenino",
  representanteNacionalidad: "chilena",
  representanteEstadoCivil: "Casado(a)",
  representanteProfesion: "Profesión Prueba",
};

function campo(key: string): FieldDef {
  const f = pack.fields.find((x) => x.key === key);
  expect(f, `campo ${key}`).toBeDefined();
  return f!;
}
const mantenedor = (id: string) => (pack.catalogs ?? []).find((c) => c.id === id) as CatalogDef;

// ───────────── mundo ─────────────
const carpetas: string[] = [];
afterEach(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function muestras(): Promise<Archivo[]> {
  const nombres = (await fs.readdir(MUESTRAS)).filter((f) => !f.startsWith("Borrador") && !f.startsWith("Inscripciones"));
  expect(nombres).toHaveLength(4);
  return Promise.all(nombres.map(async (name) => ({ name, data: await fs.readFile(path.join(MUESTRAS, name)) })));
}

/** La empresa «Empresa Prueba» con la mutuaria y el proyecto de la semilla, sin cambios */
async function mundo() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-datos-"));
  carpetas.push(tmp);
  const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x" });
  const { session: s, token } = await app.register({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "clave-segura" });
  const h = createHandlers(app);
  const cabeceras = { origin: "http://localhost", cookie: `${sessionCookieName(pack.id)}=${encodeURIComponent(token)}` };
  const llamar = async (metodo: "POST" | "PATCH", ruta: string, body: FormData | object) => {
    const json = !(body instanceof FormData);
    const req = new Request(`http://localhost/api/${ruta}`, {
      method: metodo,
      headers: { ...cabeceras, ...(json ? { "Content-Type": "application/json" } : {}) },
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
    return h[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
  };
  const [mutuaria] = await app.listCatalog(s, "mutuarias");
  const [proyecto] = await app.listCatalog(s, "proyectos");
  const selections: Record<string, string> = { mutuarias: mutuaria.id, proyectos: proyecto.id };

  /** La matriz T: una línea `[clave]: {clave}` por etiqueta, subida para la mutuaria y dejada vigente */
  const matrizT = async () => {
    const children = LINEAS_T.map((k) => new Paragraph({ children: [new TextRun(`[${k}]: {${k}}`)] }));
    const data = await Packer.toBuffer(new Document({ sections: [{ children }] }));
    const form = new FormData();
    form.append("file", new File([new Uint8Array(data)], "matriz-t.docx"));
    form.append("mutuarias", mutuaria.id);
    const alta = await llamar("POST", "templates/escritura/matrices", form);
    expect(alta.status, await alta.clone().text()).toBe(201);
    const m = (await alta.json()) as { id: string; version: number };
    expect((await llamar("PATCH", `templates/escritura/matrices/${m.id}`, { status: "vigente" })).status).toBe(200);
    return m;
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
  /** Crea la operación, sube los archivos y la deja leída */
  const leer = async (archivos: Archivo[], extra: { selections?: Record<string, string>; selectionRows?: Record<string, string> } = {}) => {
    const creado = await app.createJob(s, { templateId: "escritura", name: "Operación de prueba", selections: extra.selections ?? selections, ...(extra.selectionRows ? { selectionRows: extra.selectionRows } : {}) });
    await app.addFiles(s, creado.id, archivos);
    await app.process(s, creado.id);
    const j = await esperar(creado.id, ["pendiente_revision", "error_extraccion"]);
    expect(j.status, j.error).toBe("pendiente_revision");
    return j;
  };
  const revisar = (id: string, valores: Record<string, string>) => app.reviewFields(s, id, Object.fromEntries(Object.entries(valores).map(([k, value]) => [k, { value }])));
  /** La revisión de muestra: corrige y después confirma todo lo pendiente */
  const revisionDeMuestra = async (id: string, extra: Record<string, string> = {}) => {
    const job = await revisar(id, {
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
    return app.reviewFields(s, id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
  };
  /** Aprueba, genera y devuelve el `md` de la salida */
  const generar = async (id: string) => {
    await app.approve(s, id);
    const job = await esperar(id, ["generada", "error_generacion"]);
    expect(job.error).toBeUndefined();
    const md = (await app.renderOutput(s, job.id, job.outputs[0].id, "md")).data as string;
    return { job, md };
  };
  const bancoYApoderado = async () => {
    const banco = await app.createCatalogItem(s, "bancos-alzantes", BANCO);
    const apoderado = await app.createCatalogItem(s, "apoderados", APODERADO_DATOS);
    return { ...selections, "bancos-alzantes": banco.id, apoderados: apoderado.id };
  };
  return { app, s: s as Session, mutuaria, proyecto, selections, matrizT, leer, revisar, revisionDeMuestra, generar, bancoYApoderado };
}

/** Las líneas `[clave]: valor` de la salida */
const linea = (md: string, key: string) => md.split("\n").find((l) => l.startsWith(`[${key}]:`));

function igualDecimal(job: Job, key: string, esperado: string) {
  const value = job.fields[key]?.value ?? null;
  expect(value, key).not.toBeNull();
  expect(equalDecimals(value!, esperado), `${key}: ${value} y se esperaba ${esperado}`).toBe(true);
}

async function planilla(filas: Array<[string, string | number]>): Promise<Buffer> {
  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet("ODE");
  for (const f of filas) hoja.addRow(f);
  return Buffer.from(await libro.xlsx.writeBuffer());
}

describe("Tarea 96 · datos de la escritura", () => {
  it("C3 · campos nuevos de la escritura", () => {
    for (const [key, label, type, alias, group, extra] of TABLA) {
      const f = campo(key);
      expect(f, key).toMatchObject({ label, type, group, blankOk: true });
      expect(f.aliases, key).toContain(alias);
      expect(f.required, key).toBeFalsy();
      if (extra?.unit) expect(f.unit, key).toBe(extra.unit);
      if (extra?.decimals !== undefined) expect(f.decimals, key).toBe(extra.decimals);
      if (extra?.options) expect(f.options, key).toEqual(extra.options());
      expect(escritura.fields, key).toContain(key);
    }
    for (const [key, columna, type] of DEL_PROYECTO) {
      const f = campo(key);
      expect(f, key).toMatchObject({ type, group: "Partes institucionales", blankOk: true, fromCatalog: { catalog: "proyectos", field: columna } });
      expect(escritura.fields, key).toContain(key);
    }
    for (const key of ALZANTE) {
      expect(campo(key), key).toMatchObject({ blankOk: true, fromCatalog: { catalog: "bancos-alzantes", field: key.split(".")[1] } });
      expect(escritura.fields, key).toContain(key);
    }
    for (const key of APODERADO) {
      expect(campo(key), key).toMatchObject({ group: "Apoderado", blankOk: true, fromCatalog: { catalog: "apoderados", field: key.split(".")[1] } });
      expect(escritura.fields, key).toContain(key);
    }
    expect(campo("apoderado.vigencia").type).toBe("date");

    for (const [columna, label, , type] of REPRESENTANTE) {
      const key = `mutuaria.${columna}`;
      const f = campo(key);
      expect(f, key).toMatchObject({ label, type, group: "Partes institucionales", blankOk: true });
      expect(f.fromCatalog, key).toEqual({ catalog: "mutuarias", field: columna });
      expect(f.required, key).toBeFalsy();
      expect(f.aliases ?? [], key).toEqual([]);
      expect(escritura.fields, key).toContain(key);
    }
    const claves = pack.fields.map((f) => f.key);
    expect(claves.slice(claves.indexOf("mutuaria.representanteRut") + 1).slice(0, 4)).toEqual(DEL_REPRESENTANTE);
    expect(campo("mutuaria.representanteGenero").options).toEqual(TRATAMIENTOS);
    expect(campo("mutuaria.representanteEstadoCivil").options).toEqual(ESTADOS());

    expect(campo("bancoAlzante").fromCatalog).toEqual({ catalog: "bancos-alzantes", field: "nombre", readIfMissing: true });
    expect(campo("bancoAlzante")).toMatchObject({ blankOk: true });
    expect(campo("bancoAlzante").aliases).toContain("Banco Alzante");

    for (const columna of ["superficieTerreno", "superficieConstruida", "deslindes"]) {
      const f = campo(`inmueble.${columna}`);
      expect(f, columna).toMatchObject({ required: true, humanReview: true });
      expect(f.fromCatalog?.field, columna).toEqual([`unidades.${columna}`, columna]);
    }
    for (const [key, columna] of [
      ["piso", "piso"],
      ["torre", "torre"],
      ["manzana", "manzana"],
      ["tipoCasa", "tipo"],
      ["rolEstacionamiento", "rolEstacionamiento"],
      ["precioEstacionamiento", "precioEstacionamiento"],
      ["rolBodega", "rolBodega"],
      ["precioBodega", "precioBodega"],
    ]) {
      expect(campo(`inmueble.${key}`).fromCatalog, key).toEqual({ catalog: "proyectos", field: `unidades.${columna}`, readIfMissing: true });
    }

    expect(escritura.requires?.map((r) => [r.catalog, r.required !== false])).toEqual([
      ["mutuarias", true],
      ["proyectos", true],
      ["bancos-alzantes", false],
      ["apoderados", false],
    ]);
    expect(escritura.requires?.slice(2).map((r) => r.label)).toEqual(["Banco alzante", "Apoderado"]);
    expect(pack.templates.find((t) => t.id === "informe-final-cierre")?.requires?.map((r) => r.catalog)).toEqual(["mutuarias", "proyectos"]);

    const derivadas = escritura.derivedTags ?? {};
    expect(derivadas["mandatario.don"]).toEqual(["mandatario.genero"]);
    expect(derivadas["mandatario.elMandatario"]).toEqual(["mandatario.genero"]);
    expect([...(derivadas["mandatario.estadoCivilTexto"] ?? [])].sort()).toEqual(["mandatario.estadoCivil", "mandatario.genero"]);
    expect(derivadas["mutuaria.representanteDon"]).toEqual(["mutuaria.representanteGenero"]);
    expect([...(derivadas["mutuaria.representanteEstadoCivilTexto"] ?? [])].sort()).toEqual(["mutuaria.representanteEstadoCivil", "mutuaria.representanteGenero"]);
  });

  it("C4 · proyecto y unidad completos", () => {
    const proyectos = mantenedor("proyectos");
    const anteriores = ["nombre", "comuna", "conservador", "antecedentes", "deslindes", "superficieTerreno", "superficieConstruida", "representanteVendedor", "representanteVendedorRut", "personeriaVendedor", "mutuarias", "vendedor", "vendedorRut", "unidades"];
    const nuevos = [...DEL_PROYECTO.map(([, columna]) => columna), "bancosAlzantes"];
    expect(proyectos.fields.map((f) => f.key)).toEqual([...anteriores, ...nuevos]);
    for (const [, columna, tipo] of DEL_PROYECTO) {
      const f = proyectos.fields.find((x) => x.key === columna)!;
      expect(f.type, columna).toBe(tipo);
      expect(f.required, columna).toBeFalsy();
    }
    const rotulos = Object.fromEntries(proyectos.fields.map((f) => [f.key, f.label]));
    expect(rotulos).toMatchObject({
      domicilioVendedor: "Domicilio de la vendedora",
      representanteVendedorNacionalidad: "Nacionalidad del representante del vendedor",
      representanteVendedorEstadoCivil: "Estado civil del representante del vendedor",
      representanteVendedorProfesion: "Profesión del representante del vendedor",
      representanteVendedor2: "Segundo representante del vendedor",
      representanteVendedor2Rut: "RUT del segundo representante del vendedor",
      inscripcionesAlzan: "Inscripciones que se alzan",
      prestamoEnlace: "Préstamo de enlace",
      profesionales: "Profesionales",
      actaVenta: "Acta que aprueba la venta",
      bancosAlzantes: "Bancos alzantes asociados",
    });
    expect(proyectos.fields.at(-1)).toMatchObject({ type: "refs", ref: { catalog: "bancos-alzantes" } });

    const columnas = proyectos.fields.find((f) => f.key === "unidades")!.columns!;
    expect(columnas.map((c) => c.key)).toEqual(["unidad", "direccion", "rol", ...UNIDAD_COLUMNAS.map(([k]) => k)]);
    expect(columnas.slice(3).map((c) => [c.key, c.label, c.type])).toEqual(UNIDAD_COLUMNAS);
    expect(Object.keys(proyectos.seed![0])).toEqual(anteriores.slice(0, 10));
  });

  it("C5 · representante de la mutuaria completo", async () => {
    const def = mantenedor("mutuarias");
    expect(def.fields.map((f) => f.key)).toEqual(["nombre", "rut", "domicilio", "representante", "representanteRut", ...REPRESENTANTE.map(([c]) => c), "personeria", "correoVistoBueno", "datosCotejo", "insumosExigidos"]);
    for (const [columna, , label, type] of REPRESENTANTE) {
      const f = def.fields.find((x) => x.key === columna)!;
      expect(f, columna).toMatchObject({ label, type });
      expect(f.required, columna).toBeFalsy();
    }
    expect(def.fields.find((f) => f.key === "representanteGenero")!.options).toEqual(TRATAMIENTOS);
    expect(def.fields.find((f) => f.key === "representanteEstadoCivil")!.options).toEqual(ESTADOS());
    expect(Object.keys(def.seed![0])).toEqual(["nombre", "rut", "domicilio", "representante", "representanteRut", "personeria"]);

    const m = await mundo();
    const editada = await m.app.updateCatalogItem(m.s, "mutuarias", m.mutuaria.id, { representanteGenero: "femenino", representanteEstadoCivil: "casado(a)" });
    expect(editada.data).toMatchObject({ representanteGenero: "Femenino", representanteEstadoCivil: "Casado(a)" });
    expect(editada.version).toBe(2);
  });

  it("C6 · matriz completa sin blancos", async () => {
    expect(escritura.fields).toEqual(expect.arrayContaining(CLAVES_TABLA));
    const m = await mundo();
    await m.app.updateCatalogItem(m.s, "mutuarias", m.mutuaria.id, REPRESENTANTE_DATOS);
    await m.app.updateCatalogItem(m.s, "proyectos", m.proyecto.id, {
      domicilioVendedor: "Domicilio Prueba 100",
      representanteVendedorNacionalidad: "chilena",
      representanteVendedorEstadoCivil: "soltero",
      representanteVendedorProfesion: "Profesión Prueba",
      representanteVendedor2: "Representante Dos Prueba",
      representanteVendedor2Rut: "22.222.222-2",
      representanteVendedor2Nacionalidad: "chilena",
      representanteVendedor2EstadoCivil: "casada",
      representanteVendedor2Profesion: "Profesión Prueba Dos",
      inscripcionesAlzan: "Inscripciones de prueba",
      prestamoEnlace: "Préstamo de enlace de prueba",
      profesionales: "Profesionales de prueba",
      actaVenta: "Acta de prueba",
      unidades: [
        {
          unidad: "Lote 1",
          direccion: "Pasaje Prueba 1",
          rol: "999-1",
          superficieTerreno: "110",
          superficieConstruida: "60",
          deslindes: "NORTE: diez metros de prueba",
          piso: "3",
          torre: "B",
          manzana: "C",
          tipo: "Aromo",
          rolEstacionamiento: "999-2",
          precioEstacionamiento: "80",
          rolBodega: "999-3",
          precioBodega: "20",
        },
      ],
    });
    const selections = await m.bancoYApoderado();
    await m.matrizT();
    const leido = await m.leer(await muestras(), { selections, selectionRows: { "proyectos.unidades": "Lote 1" } });
    await m.revisionDeMuestra(leido.id, {
      "mandatario.genero": "Masculino",
      "mandatario.nacionalidad": "chilena",
      "mandatario.estadoCivil": "Soltero(a)",
      "mandatario.profesion": "Profesión Prueba",
      "credito.tablaFecha": "15-01-2026",
      "credito.tablaNotaria": "Notaría Prueba",
      "credito.impuesto": "8.5",
      "credito.gastosOperacionales": "12.25",
      "seguros.desgravamenPrima": "0.1003",
      "seguros.incendioPrima": "0.25",
      "seguros.cesantiaPrima": "0.3",
      "gracia.meses": "6",
      "gracia.interes": "30.5",
      "gracia.montoTotal": "1680.5",
      "gracia.plazoTotal": "366",
      "gracia.primerDividendoMes": "julio de 2026",
      "inmueble.precioVivienda": "2300",
      "inmueble.lamina": "L-1",
      "subsidio.cantidad": "2",
    });
    const { md } = await m.generar(leido.id);
    for (const k of CLAVES_T) expect(linea(md, k), k).toBeDefined();
    expect(md).not.toContain("______");
  }, 90_000);

  it("C7 · sin los datos quedan en blanco y no estorban", async () => {
    const m = await mundo();
    await m.matrizT();
    const leido = await m.leer(await muestras());
    const enBlanco = [...CLAVES_TABLA, ...DEL_PROYECTO.map(([k]) => k), ...ALZANTE, ...APODERADO, ...DEL_REPRESENTANTE];
    const { unconfirmed } = m.app.pendingApproval(leido);
    // gemelo de presencia: la lectura sí deja cosas por confirmar
    expect(unconfirmed).toContain(campo("inmueble.superficieTerreno").label);
    for (const k of enBlanco) {
      expect(unconfirmed, k).not.toContain(campo(k).label);
      expect(leido.fields[k]?.value ?? null, k).toBeNull();
    }
    await m.revisionDeMuestra(leido.id);
    const { md } = await m.generar(leido.id);
    for (const k of [...enBlanco, ...DERIVADAS]) expect(linea(md, k), k).toBe(`[${k}]: ______`);
  }, 90_000);

  it("C8 · la frase del mandatario concuerda", () => {
    const preparar = (mandatario: Record<string, string>) =>
      (escritura.prepare!({ mandatario: { ...mandatario } } as unknown as TemplateData, {} as RenderContext) as unknown as { mandatario: Record<string, unknown> }).mandatario;
    const casos: Array<[Record<string, string>, string[]]> = [
      [{ nombre: "Pedro Ejemplo", genero: "Masculino", estadoCivil: "Casado(a)", tipoCedula: "Nacional" }, ["don", "el mandatario", "casado", "cédula nacional de identidad"]],
      [{ nombre: "Paula Ejemplo", genero: "Femenino", estadoCivil: "Casado(a)", tipoCedula: "De extranjería" }, ["doña", "la mandataria", "casada", "cédula de identidad para extranjeros"]],
      [{ nombre: "Pedro Ejemplo" }, ["______", "______", "______", "______"]],
    ];
    for (const [entrada, esperado] of casos) {
      const r = preparar(entrada);
      expect([r.don, r.elMandatario, r.estadoCivilTexto, r.cedulaTexto], JSON.stringify(entrada)).toEqual(esperado);
    }
  });

  it("C9 · la frase del representante de la mutuaria concuerda", () => {
    const preparar = (mutuaria?: Record<string, string>) =>
      (escritura.prepare!((mutuaria ? { mutuaria: { ...mutuaria } } : {}) as unknown as TemplateData, {} as RenderContext) as unknown as { mutuaria?: Record<string, unknown> }).mutuaria;
    const casos: Array<[Record<string, string> | undefined, string[]]> = [
      [{ representante: "Representante Prueba", representanteGenero: "Femenino", representanteEstadoCivil: "Soltero(a)" }, ["doña", "soltera"]],
      [{ representanteGenero: "Masculino", representanteEstadoCivil: "Viudo(a)" }, ["don", "viudo"]],
      [{ representanteEstadoCivil: "Soltero(a)" }, ["______", "______"]],
      [undefined, ["______", "______"]],
    ];
    for (const [entrada, esperado] of casos) {
      const r = preparar(entrada);
      expect([r?.representanteDon, r?.representanteEstadoCivilTexto], JSON.stringify(entrada ?? "sin mutuaria")).toEqual(esperado);
    }
  });

  it("C10 · el representante de la mutuaria llega a la matriz", async () => {
    const m = await mundo();
    await m.matrizT();
    const operacion = async () => {
      const leido = await m.leer(await muestras());
      await m.revisionDeMuestra(leido.id);
      return m.generar(leido.id);
    };
    await m.app.updateCatalogItem(m.s, "mutuarias", m.mutuaria.id, { ...REPRESENTANTE_DATOS, representanteEstadoCivil: "Soltero(a)" });
    const uno = await operacion();
    for (const [k, v] of [
      ["mutuaria.representanteNacionalidad", "chilena"],
      ["mutuaria.representanteProfesion", "Profesión Prueba"],
      ["mutuaria.representanteDon", "doña"],
      ["mutuaria.representanteEstadoCivilTexto", "soltera"],
    ]) {
      expect(linea(uno.md, k), k).toBe(`[${k}]: ${v}`);
    }

    await m.app.updateCatalogItem(m.s, "mutuarias", m.mutuaria.id, { representante: "Otro Representante Prueba", representanteGenero: "Masculino", representanteEstadoCivil: "Casado(a)" });
    const dos = await operacion();
    for (const [k, v] of [
      ["mutuaria.representante", "Otro Representante Prueba"],
      ["mutuaria.representanteDon", "don"],
      ["mutuaria.representanteEstadoCivilTexto", "casado"],
    ]) {
      expect(linea(dos.md, k), k).toBe(`[${k}]: ${v}`);
    }
    expect(uno.job.outputs[0].matrix).toBeDefined();
    expect(dos.job.outputs[0].matrix?.id).toBe(uno.job.outputs[0].matrix?.id);
    expect(dos.job.outputs[0].matrix?.version).toBe(uno.job.outputs[0].matrix?.version);
    for (const job of [uno.job, dos.job]) for (const k of DEL_REPRESENTANTE) expect(job.fields[k]?.origin, k).toBe("catalog");
  }, 120_000);

  it("C11 · cada unidad propone su superficie", async () => {
    const m = await mundo();
    await m.app.updateCatalogItem(m.s, "proyectos", m.proyecto.id, {
      unidades: [{ unidad: "Lote 1", superficieTerreno: "110" }, { unidad: "Lote 2", superficieTerreno: "114" }, { unidad: "Lote 3" }],
    });
    const archivos = await muestras();
    for (const [unidad, esperado] of [
      ["Lote 1", "110"],
      ["Lote 2", "114"],
      ["Lote 3", "113.3"],
    ]) {
      const job = await m.leer(archivos, { selectionRows: { "proyectos.unidades": unidad } });
      igualDecimal(job, "inmueble.superficieTerreno", esperado);
      expect(job.fields["inmueble.superficieTerreno"], unidad).toMatchObject({ origin: "catalog", requiresConfirmation: true, confirmed: false });
    }
  }, 120_000);

  it("C12 · banco alzante y apoderado elegidos", async () => {
    const m = await mundo();
    const selections = await m.bancoYApoderado();
    await m.matrizT();
    const leido = await m.leer(await muestras(), { selections });
    for (const k of ["bancoAlzante", ...ALZANTE, ...APODERADO]) expect(leido.fields[k]?.origin, k).toBe("catalog");
    expect(leido.fields["apoderado.vigencia"]?.value).toBe("2027-12-31");
    await m.revisionDeMuestra(leido.id);
    const { md } = await m.generar(leido.id);
    for (const texto of ["Banco Prueba S.A.", "96.555.555-2", "Representante Prueba", "Personería de prueba del banco", "Apoderado Prueba", "12.345.678-5", "Personería de prueba del apoderado"]) {
      expect(md).toContain(texto);
    }
  }, 90_000);

  it("C13 · un banco de otra empresa se rechaza", async () => {
    const m = await mundo();
    const { session: otra } = await m.app.register({ orgName: "Otra Empresa Prueba", name: "Otra Prueba", email: "otra@prueba.test", password: "clave-segura" });
    const ajeno = await m.app.createCatalogItem(otra, "bancos-alzantes", BANCO);
    const total = async () => (await m.app.listJobs(m.s, { pageSize: 100 })).items.length;
    const crear = (banco: string) => m.app.createJob(m.s, { templateId: "escritura", name: "Operación de prueba", selections: { ...m.selections, "bancos-alzantes": banco } });

    const antes = await total();
    await expect(crear(ajeno.id)).rejects.toMatchObject({ status: 400, message: "Banco alzante: la opción elegida no existe" });
    expect(await total()).toBe(antes);

    const version = (await m.app.listCatalog(m.s, "proyectos"))[0].version;
    await expect(m.app.updateCatalogItem(m.s, "proyectos", m.proyecto.id, { bancosAlzantes: [ajeno.id] })).rejects.toMatchObject({
      status: 400,
      message: "Bancos alzantes asociados: la opción elegida no existe",
    });
    expect((await m.app.listCatalog(m.s, "proyectos"))[0].version).toBe(version);

    // gemelo de presencia: el banco propio sí se elige y se asocia
    const propio = await m.app.createCatalogItem(m.s, "bancos-alzantes", BANCO);
    expect((await crear(propio.id)).selections["bancos-alzantes"]).toBe(propio.id);
    expect(await total()).toBe(antes + 1);
    const editado = await m.app.updateCatalogItem(m.s, "proyectos", m.proyecto.id, { bancosAlzantes: [propio.id] });
    expect(editado.data.bancosAlzantes).toBe(JSON.stringify([propio.id]));
  });

  it("C14 · cada dato leído llega a su campo", async () => {
    const ode = await planilla([
      ["Tratamiento Mandatario", "Femenino"],
      ["Nacionalidad Mandatario", "chilena"],
      ["Estado Civil Mandatario", "Casado(a)"],
      ["Profesión Mandatario", "abogada"],
      ["Precio Vivienda", 1900],
      ["Precio Estacionamiento", 80],
      ["Precio Bodega", 20],
      ["Rol del Estacionamiento", "100-201"],
      ["Rol de la Bodega", "100-301"],
      ["Piso", 3],
      ["Torre", "B"],
      ["Manzana", "C"],
      ["Tipo de Casa", "Aromo"],
      ["Cantidad de Subsidios", 2],
      ["Precio", 2000],
      ["Rol", "100-101"],
      ["Bodega", 7],
      ["Estacionamiento", 12],
    ]);
    const hoja = [
      "Fecha Protocolización Tabla: 15-01-2026",
      "Notaría Protocolización Tabla: Notaría Prueba",
      "Impuesto al Mutuo: 8,5",
      "Gastos Operacionales: 12,25",
      "Prima Desgravamen: 0,1003",
      "Prima Incendio: 0,25",
      "Prima Cesantía: 0,3",
      "Meses de Gracia: 6",
      "Interés Período de Gracia: 30,5",
      "Monto Total del Mutuo: 1530,5",
      "Plazo Total: 246",
      "Mes Primer Dividendo: julio de 2026",
      "Plazo: 240",
      "Monto del Crédito: 1500",
    ].join("\n");
    const m = await mundo();
    const job = await m.leer([
      { name: "ODE prueba.xlsx", data: ode },
      { name: "Hoja resumen prueba.txt", data: Buffer.from(hoja) },
    ]);

    const textos: Record<string, string> = {
      "mandatario.genero": "Femenino",
      "mandatario.nacionalidad": "chilena",
      "mandatario.estadoCivil": "Casado(a)",
      "mandatario.profesion": "abogada",
      "inmueble.rolEstacionamiento": "100-201",
      "inmueble.rolBodega": "100-301",
      "inmueble.piso": "3",
      "inmueble.torre": "B",
      "inmueble.manzana": "C",
      "inmueble.tipoCasa": "Aromo",
      "credito.tablaFecha": "2026-01-15",
      "credito.tablaNotaria": "Notaría Prueba",
      "gracia.primerDividendoMes": "julio de 2026",
      "inmueble.rol": "100-101",
      "inmueble.bodega": "7",
      "inmueble.estacionamiento": "12",
    };
    const numeros: Record<string, string> = {
      "inmueble.precioVivienda": "1900",
      "inmueble.precioEstacionamiento": "80",
      "inmueble.precioBodega": "20",
      "subsidio.cantidad": "2",
      "credito.impuesto": "8.5",
      "credito.gastosOperacionales": "12.25",
      "seguros.desgravamenPrima": "0.1003",
      "seguros.incendioPrima": "0.25",
      "seguros.cesantiaPrima": "0.3",
      "gracia.meses": "6",
      "gracia.interes": "30.5",
      "gracia.montoTotal": "1530.5",
      "gracia.plazoTotal": "246",
      "credito.plazo": "240",
      "credito.monto": "1500",
      precio: "2000",
    };
    // el barrido entero: cada campo de la tabla tiene su fila (menos la lámina, que no viene)
    expect([...Object.keys(textos), ...Object.keys(numeros)]).toEqual(expect.arrayContaining(CLAVES_TABLA.filter((k) => k !== "inmueble.lamina")));
    for (const [k, v] of Object.entries(textos)) expect(job.fields[k]?.value, k).toBe(v);
    for (const [k, v] of Object.entries(numeros)) igualDecimal(job, k, v);
    expect(job.fields["inmueble.lamina"]).toMatchObject({ value: null });
  }, 60_000);

  it("C15 · el costo de un seguro no llena el costo total del crédito", async () => {
    const m = await mundo();
    const hoja = ["Monto del Crédito: 1500", "Costo Total Seguro de Desgravamen: 12,5 UF", "Costo Total Seguro de Cesantía: 3,2 UF"].join("\n");
    const seguros = await m.leer([{ name: "Hoja resumen prueba.txt", data: Buffer.from(hoja) }]);
    expect(seguros.fields["credito.costoTotal"]).toMatchObject({ value: null });
    igualDecimal(seguros, "credito.monto", "1500");

    const muestra = await m.leer(await muestras());
    igualDecimal(muestra, "credito.costoTotal", "3726.06");
    expect(campo("credito.costoTotal").hint).toBe(HINT_COSTO);
  }, 90_000);

  it("C16 · sumas por unidad y del mutuo", () => {
    const validar = (valores: Record<string, string>) =>
      (pack.validations ?? [])
        .filter((v) => !v.templates || v.templates.includes("escritura"))
        .flatMap((v) => v.check(valores, {} as RenderContext));
    const base: Record<string, string> = {
      precio: "2000",
      "inmueble.precioVivienda": "1900",
      "inmueble.precioEstacionamiento": "80",
      "inmueble.precioBodega": "10",
      "credito.monto": "1500",
      "gracia.interes": "30.5",
      "gracia.montoTotal": "1500",
    };
    const porUnidad = { level: "warning", field: "precio", code: "precio-por-unidad", message: "La vivienda, el estacionamiento y la bodega suman 1990 UF y el precio es 2000 UF" };
    const delMutuo = { level: "warning", field: "gracia.montoTotal", code: "monto-total-mutuo", message: "El monto del mutuo y el interés del período de gracia suman 1530,5 UF y el monto total del mutuo es 1500 UF" };
    const avisos = validar(base);
    expect(avisos).toHaveLength(2);
    expect(avisos).toEqual(expect.arrayContaining([porUnidad, delMutuo]));

    expect(validar({ ...base, "inmueble.precioBodega": "20", "gracia.montoTotal": "1530.5" })).toEqual([]);

    const sin = (clave: string) => Object.fromEntries(Object.entries(base).filter(([k]) => k !== clave));
    expect(validar(sin("inmueble.precioVivienda"))).toEqual([delMutuo]);
    expect(validar(sin("gracia.interes"))).toEqual([porUnidad]);
  });
});
