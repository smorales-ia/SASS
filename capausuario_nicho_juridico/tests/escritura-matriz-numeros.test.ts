/**
 * Tarea 95 · nicho jurídico (C12–C21): exigir solo lo que usa la matriz y respetar los números. Pack real,
 * `MemoryStore`, carpeta temporal y `LocalGateway` (sin IA ni red); muestras ficticias de `muestras/` y datos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "@capabase/core/server";
import type { Job, RenderContext, Session, TemplateData } from "@capabase/core";
import { pack } from "../lib/pack";

const RAIZ = path.join(__dirname, "..");
const MUESTRAS = path.join(RAIZ, "muestras", "Operación de ejemplo");
const WORD = path.join(RAIZ, "plantillas", "escritura-compraventa-mutuo.docx");

const escritura = pack.templates.find((t) => t.id === "escritura")!;
const campo = (key: string) => pack.fields.find((f) => f.key === key)!;
const sinUso = (j: Job) => (j as Job & { unusedFields?: string[] }).unusedFields ?? [];

type Cambios = Record<string, { value: string | null }>;

/** La revisión de muestra de `flujo-escritura.test.ts` */
const REVISION: Cambios = {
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

const FIADOR: Cambios = {
  "fiador.tiene": { value: "true" },
  "fiador.nombre": { value: "Fiador Prueba" },
  "fiador.rut": { value: "22.222.222-2" },
  "fiador.tipoCedula": { value: "Nacional" },
  "fiador.genero": { value: "Masculino" },
  "fiador.nacionalidad": { value: "chilena" },
  "fiador.estadoCivil": { value: "Soltero(a)" },
  "fiador.profesion": { value: "contador" },
  "fiador.domicilio": { value: "Calle Inventada 123, Rancagua" },
};

const SEGUNDO: Cambios = {
  "comprador2.tiene": { value: "true" },
  "comprador2.nombre": { value: "Cliente Prueba" },
  "comprador2.rut": { value: "11.111.111-1" },
  "comprador2.genero": { value: "Masculino" },
  "comprador2.nacionalidad": { value: "chilena" },
  "comprador2.estadoCivil": { value: "Soltero(a)" },
  "comprador2.tipoCedula": { value: "Nacional" },
  "comprador2.profesion": { value: "profesor" },
  "comprador2.domicilio": { value: "Calle Inventada 123" },
};

const DEPARTAMENTO: Cambios = {
  "inmueble.tipo": { value: "Departamento" },
  "inmueble.deslindes": { value: null },
  "inmueble.superficieTerreno": { value: null },
  "inmueble.superficieConstruida": { value: null },
};
const SIN_LOS_TRES = ["inmueble.deslindes", "inmueble.superficieTerreno", "inmueble.superficieConstruida"];
const AVISOS_LOS_TRES = ["Falta deslindes", "Falta superficie del terreno", "Falta superficie construida"];

/** Matriz de C12: sin etiquetas de deslindes, superficies ni ahorro */
const MATRIZ_CORTA = "{comprador.nombre} {inmueble.tipo} {precio} {mandatario.nombre}";
const SIN_FIADOR = "{comprador.nombre} {mandatario.nombre}";
const CON_FIADOR = "{comprador.nombre} {mandatario.nombre} {fiador.nombre}";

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
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-matriz-numeros-"));
  carpetas.push(tmp);
  const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x", demo: false });
  await app.whenReady();
  const { session, token } = await app.register({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "clave-segura" });
  const [mutuaria] = await app.listCatalog(session, "mutuarias");
  const [proyecto] = await app.listCatalog(session, "proyectos");
  const h = createHandlers(app);
  const headers = { origin: "http://localhost", cookie: `${sessionCookieName(pack.id)}=${encodeURIComponent(token)}` };

  /** Sube una matriz por la API y la deja vigente */
  const matriz = async (word: string | Buffer) => {
    const form = new FormData();
    form.append("file", new File([new Uint8Array(typeof word === "string" ? await docx(word) : word)], "matriz.docx"));
    form.append("mutuarias", mutuaria!.id);
    const alta = await h.POST(new Request("http://localhost/api/templates/escritura/matrices", { method: "POST", headers, body: form }), { params: Promise.resolve({ path: ["templates", "escritura", "matrices"] }) });
    expect(alta.status).toBe(201);
    const { id } = (await alta.json()) as { id: string };
    const res = await h.PATCH(
      new Request(`http://localhost/api/templates/escritura/matrices/${id}`, { method: "PATCH", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ status: "vigente" }) }),
      { params: Promise.resolve({ path: ["templates", "escritura", "matrices", id] }) },
    );
    expect(res.status).toBe(200);
  };

  /** Abrir la revisión: `GET jobs/:id` */
  const abrir = async (id: string) => {
    const res = await h.GET(new Request(`http://localhost/api/jobs/${id}`, { headers }), { params: Promise.resolve({ path: ["jobs", id] }) });
    expect(res.status).toBe(200);
    return (await res.json()) as Job;
  };

  return { app, session, mutuaria: mutuaria!, proyecto: proyecto!, matriz, abrir };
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
async function revisada(m: Mundo, cambios: Cambios = {}) {
  const { id } = await m.app.createJob(m.session, { templateId: "escritura", name: "Camila Rojas Muñoz", selections: { mutuarias: m.mutuaria.id, proyectos: m.proyecto.id } });
  const nombres = (await fs.readdir(MUESTRAS)).filter((f) => !f.startsWith("Borrador") && !f.startsWith("Inscripciones"));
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
const veces = (texto: string, parte: string) => texto.split(parte).length - 1;

const preparar = (data: TemplateData) =>
  escritura.prepare!(data, { job: {} as Job, fields: [], catalogs: {}, now: new Date("2026-12-29T12:00:00Z") } as RenderContext) as Record<string, Record<string, unknown>>;

/** El aviso de `personIssues` (#93) para el fiador */
const AVISO_FIADOR = () => {
  const p = (escritura as unknown as { requiredPeople: Array<{ field: string; message: string }> }).requiredPeople.find((x) => x.field === "fiador.nombre")!;
  return { level: "error", field: p.field, message: p.message };
};

describe("matriz y números · nicho jurídico", { timeout: 120_000 }, () => {
  it("C12 · sin deslindes ni superficies en la matriz se aprueba y genera", async () => {
    const m = await mundo();
    await m.matriz(MATRIZ_CORTA);
    const job = await revisada(m, DEPARTAMENTO);
    for (const aviso of AVISOS_LOS_TRES) expect(mensajes(job)).not.toContain(aviso);
    const { job: lista } = await generada(m, job.id);
    for (const aviso of AVISOS_LOS_TRES) expect(mensajes(lista)).not.toContain(aviso);
    expect(sinUso(lista)).toEqual(expect.arrayContaining(SIN_LOS_TRES));
    for (const k of SIN_LOS_TRES) expect(lista.fields[k]?.value ?? null, k).toBeNull();
  });

  it("C13 · la matriz que los usa los exige como hoy", async () => {
    const m = await mundo();
    await m.matriz(`${MATRIZ_CORTA} {inmueble.deslindes} {inmueble.superficieTerreno} {inmueble.superficieConstruida}`);
    const job = await revisada(m, DEPARTAMENTO);
    for (const aviso of AVISOS_LOS_TRES) {
      await expect(m.app.approve(m.session, job.id), aviso).rejects.toMatchObject({ status: 409, message: expect.stringContaining(aviso) });
    }
    for (const k of SIN_LOS_TRES) expect(sinUso(job), k).not.toContain(k);
  });

  it("C14 · los datos de las reglas siguen obligatorios", async () => {
    const campos = (id: string) => (pack.validations!.find((v) => v.id === id) as { fields?: string[] } | undefined)?.fields ?? [];
    expect(campos("suma-precio")).toEqual(expect.arrayContaining(["precio", "credito.monto", "ahorro", "subsidio.total"]));
    expect(campos("desglose-subsidio")).toContain("subsidio.total");
    expect(campos("rut-distintos")).toEqual(expect.arrayContaining(["comprador.rut", "vendedor.rut"]));
    expect(campos("rangos")).toEqual(expect.arrayContaining(["credito.tasa", "credito.plazo"]));

    const m = await mundo();
    await m.matriz(MATRIZ_CORTA);
    const job = await revisada(m, { ahorro: { value: null } });
    await expect(m.app.approve(m.session, job.id)).rejects.toMatchObject({ status: 409, message: expect.stringContaining("Falta ahorro previo") });
    expect(sinUso(job)).not.toContain("ahorro");
  });

  it("C15 · No tiene cuenta como que no hay", () => {
    const con = (x: string) => preparar({ inmueble: { bodega: x, estacionamiento: x } });
    const vacios = preparar({ inmueble: { bodega: null, estacionamiento: null } });
    const NADA = ["No", "No tiene", "NO TIENE", "Sin", "N/A", "No aplica", "No Aplicá", "-", "Ninguno", " ninguno "];
    const obtenido = NADA.map((x) => {
      const d = con(x);
      return { x, bodega: d.inmueble!.tieneBodega, estacionamiento: d.inmueble!.tieneEstacionamiento, n: d.n };
    });
    expect(obtenido).toEqual(NADA.map((x) => ({ x, bodega: false, estacionamiento: false, n: vacios.n })));
    const b12 = con("B-12");
    expect([b12.inmueble!.tieneBodega, b12.inmueble!.tieneEstacionamiento]).toEqual([true, true]);
  });

  it("C16 · sin la cláusula de bodega y con la numeración continua", async () => {
    const m = await mundo();
    await m.matriz(await fs.readFile(WORD));
    const escribir = async (valor: string | null) => {
      const job = await revisada(m, { "inmueble.bodega": { value: valor }, "inmueble.estacionamiento": { value: valor } });
      return (await generada(m, job.id)).md;
    };
    const vacios = await escribir(null);
    const noTiene = await escribir("No tiene");
    expect(noTiene).not.toContain("Se incluye la bodega");
    expect(noTiene).not.toContain("Se incluye el estacionamiento");
    expect(noTiene).toBe(vacios);
  });

  it("C17 · el dividendo conserva sus decimales", async () => {
    for (const k of ["credito.dividendo", "credito.ultimoDividendo"]) expect(campo(k), k).toMatchObject({ keepDecimals: true });
    const m = await mundo();
    await m.matriz(await fs.readFile(WORD));
    const job = await revisada(m, { "credito.dividendo": { value: "10,02566400" } });
    expect(job.fields["credito.dividendo"]!.value).toBe("10.02566400");
    const { md } = await generada(m, job.id);
    expect(md).toContain("10,02566400 Unidades de Fomento");
  });

  it("C18 · etiqueta corta del monto en UF", async () => {
    const m = await mundo();
    await m.matriz("Precio: {precio} / {precio_corto}");
    const escribir = async (precio: string, subsidio: string) => {
      const job = await revisada(m, {
        precio: { value: precio },
        "credito.monto": { value: "200" },
        ahorro: { value: "10" },
        "subsidio.total": { value: subsidio },
        "subsidio.base": { value: null },
        "subsidio.integracion": { value: null },
        "subsidio.captacion": { value: null },
        "mandatario.nombre": { value: null },
      });
      return (await generada(m, job.id)).md;
    };
    expect(await escribir("250", "40")).toMatch(/Precio: 250,00 \/ 250(?![,.]?\d)/);
    expect(await escribir("250,5", "40,5")).toMatch(/Precio: 250,50 \/ 250,50(?!\d)/);
  });

  it("C19 · la nacionalidad calza con la frase notarial", async () => {
    const m = await mundo();
    await m.matriz(await fs.readFile(WORD));
    const job = await revisada(m, {
      ...SEGUNDO,
      ...FIADOR,
      "comprador.nacionalidad": { value: "chileno" },
      "comprador2.nacionalidad": { value: "Chileno" },
      "fiador.nacionalidad": { value: "peruano" },
    });
    expect(["comprador", "comprador2", "fiador"].map((p) => job.fields[`${p}.nacionalidad`]!.value)).toEqual(["chilena", "chilena", "peruano"]);
    const { md } = await generada(m, job.id);
    expect(veces(md, "de nacionalidad chilena")).toBe(2);
    expect(veces(md, "de nacionalidad peruano")).toBe(1);
    for (const p of ["comprador", "comprador2", "fiador"]) {
      expect((campo(`${p}.nacionalidad`) as { hint?: string }).hint, p).toBe("Gentilicio en femenino y minúsculas: chilena, venezolana…");
    }
  });

  it("C20 · la matriz corregida quita el aviso del fiador al abrir", async () => {
    const m = await mundo();
    await m.matriz(SIN_FIADOR);
    const job = await revisada(m, FIADOR);
    expect(job.issues.filter((i) => i.level === "error")).toEqual([expect.objectContaining(AVISO_FIADOR())]);
    await expect(m.app.approve(m.session, job.id)).rejects.toMatchObject({ status: 409, code: "revision_incompleta" });

    await m.matriz(CON_FIADOR);
    const abierto = await m.abrir(job.id);
    expect(abierto.fields["fiador.nombre"]!.value).toBe("Fiador Prueba");
    expect(mensajes(abierto)).not.toContain(AVISO_FIADOR().message);
    const aprobado = await m.app.approve(m.session, job.id);
    expect(aprobado.status).toBe("generando");
    await esperar(m.app, m.session, job.id, ["generada", "error_generacion"]);
  });

  it("C21 · la matriz sin el fiador pone el aviso al abrir", async () => {
    const m = await mundo();
    await m.matriz(CON_FIADOR);
    const job = await revisada(m, FIADOR);
    expect(job.issues.filter((i) => i.level === "error")).toEqual([]);

    await m.matriz(SIN_FIADOR);
    const abierto = await m.abrir(job.id);
    expect(abierto.issues).toContainEqual(expect.objectContaining(AVISO_FIADOR()));
    await expect(m.app.approve(m.session, job.id)).rejects.toMatchObject({ status: 409, code: "revision_incompleta" });
  });
});
