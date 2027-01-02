import { describe, expect, it, beforeAll, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Document, Packer, Paragraph, TextRun } from "docx";
import ExcelJS from "exceljs";
import {
  Capabase,
  LocalGateway,
  LocalStorage,
  MemoryStore,
  createHandlers,
  blocksToPdf,
  readDocument,
  formatNumber,
  isValidRut,
  numberToWords,
  parseNumber,
  sumDecimals,
  equalDecimals,
  formatRut,
  parseDate,
  formatDateWords,
  ordinal,
} from "../src/server";
import type { Pack, Session, ValidationRule } from "../src/types";
import { textoAviso } from "../src/avisos/textos";
import { correoCon } from "./ayudantes/correos";

async function waitFor(app: Capabase, s: Session, id: string, statuses: string[], ms = 15000) {
  const t0 = Date.now();
  for (;;) {
    const j = await app.getJob(s, id);
    if (statuses.includes(j.status)) return j;
    if (Date.now() - t0 > ms) throw new Error(`timeout esperando ${statuses} (estado ${j.status}, error ${j.error})`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

describe("utilidades chilenas", () => {
  it("valida y formatea RUT", () => {
    expect(isValidRut("11.111.111-1")).toBe(true);
    expect(isValidRut("12.345.678-5")).toBe(true);
    expect(isValidRut("12.345.678-9")).toBe(false);
    expect(formatRut("123456785")).toBe("12.345.678-5");
  });
  it("interpreta números chilenos sin perder decimales", () => {
    expect(parseNumber("2.400")).toBe("2400");
    expect(parseNumber("2.400,50")).toBe("2400.5");
    expect(parseNumber("10,025664")).toBe("10.025664");
    expect(parseNumber("0.063")).toBe("0.063");
    expect(parseNumber("1.849,85 UF")).toBe("1849.85");
    expect(parseNumber("821,52 UF.")).toBe("821.52");
    expect(formatNumber("2400", 2)).toBe("2.400,00");
    expect(formatNumber("10.025664", 2)).toBe("10,025664");
  });
  it("suma exacta: crédito + ahorro + subsidio = precio", () => {
    expect(sumDecimals(["1650", "100", "650"])).toBe("2400");
    expect(equalDecimals(sumDecimals(["1832", "80", "550"]), "2462")).toBe(true);
    expect(equalDecimals("821.25", "821.52")).toBe(false);
  });
  it("montos en palabras con convención notarial", () => {
    expect(numberToWords("321.37")).toBe("trescientos veintiuno coma treinta y siete");
    expect(numberToWords("91.03")).toBe("noventa y uno coma cero tres");
    expect(numberToWords("2400", { feminine: true })).toBe("dos mil cuatrocientas");
    expect(numberToWords("75712")).toBe("setenta y cinco mil setecientos doce");
    expect(numberToWords("1000000")).toBe("un millón");
    expect(numberToWords("21000")).toBe("veintiún mil");
    expect(numberToWords("201", { feminine: true })).toBe("doscientas una");
  });
  it("fechas y ordinales", () => {
    expect(parseDate("23-01-2026")).toBe("2026-01-23");
    expect(parseDate("27 de junio de 2025")).toBe("2025-06-27");
    expect(formatDateWords("2026-01-23")).toBe("veintitrés de enero de dos mil veintiséis");
    expect(ordinal(1)).toBe("PRIMERA");
    expect(ordinal(23)).toBe("VIGÉSIMA TERCERA");
    expect(ordinal(3, false)).toBe("TERCERO");
  });
});

// ───────────── pack de prueba ─────────────
let tmp: string;
let tplPath: string;

const rules: ValidationRule[] = [
  {
    id: "suma",
    description: "crédito + ahorro = precio",
    check: (v) => (v["precio"] && v["credito"] && v["ahorro"] && !equalDecimals(sumDecimals([v["credito"], v["ahorro"]]), v["precio"]) ? [{ level: "error", message: "La suma no cuadra", field: "precio" }] : []),
  },
];

function testPack(): Pack {
  return {
    id: "test",
    name: "Pack de prueba",
    branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
    documentTypes: [
      { id: "orden", name: "Orden", keywords: ["orden"] },
      { id: "anexo", name: "Anexo", keywords: ["anexo"], extract: false },
    ],
    fields: [
      { key: "cliente.nombre", label: "Nombre del cliente", type: "text", required: true, aliases: ["Nombre"] },
      { key: "cliente.rut", label: "RUT del cliente", type: "rut", required: true, aliases: ["RUT"] },
      { key: "precio", label: "Precio", type: "money", unit: "UF", decimals: 2, aliases: ["Valor de compra", "Precio"] },
      { key: "credito", label: "Crédito", type: "money", unit: "UF", decimals: 2, aliases: ["Préstamo", "Monto crédito"] },
      { key: "ahorro", label: "Ahorro", type: "money", unit: "UF", decimals: 2, aliases: ["Ahorro"] },
      { key: "tasa", label: "Tasa", type: "percent", decimals: 2, aliases: ["Tasa"] },
      { key: "tieneFiador", label: "Tiene fiador", type: "boolean", aliases: ["Fiador"], defaultValue: "false" },
      { key: "fiador.nombre", label: "Nombre del fiador", type: "text", aliases: ["Nombre fiador"], showIf: { key: "tieneFiador", equals: "true" }, required: true },
      { key: "deslindes", label: "Deslindes", type: "longtext", humanReview: true, fromCatalog: { catalog: "proyectos", field: "deslindes" } },
    ],
    catalogs: [
      {
        id: "proyectos",
        name: "Proyectos",
        singular: "Proyecto",
        titleField: "nombre",
        fields: [
          { key: "nombre", label: "Nombre", type: "text", required: true },
          { key: "deslindes", label: "Deslindes", type: "longtext" },
        ],
        seed: [{ nombre: "Proyecto Uno", deslindes: "NORTE: en 10 metros con calle." }],
      },
    ],
    templates: [
      {
        id: "escritura",
        name: "Escritura de prueba",
        description: "Plantilla fija",
        category: "Escrituras",
        mode: "fixed",
        review: "required",
        fields: ["cliente.nombre", "cliente.rut", "precio", "credito", "ahorro", "tasa", "tieneFiador", "fiador.nombre", "deslindes"],
        requires: [{ catalog: "proyectos", label: "Proyecto" }],
        get docxPath() {
          return tplPath;
        },
        fileName: (d) => `Compraventa ${(d.cliente as { nombre: string }).nombre}`,
        deliveryPath: (d, ctx) => `${ctx.catalogs.proyectos?.nombre}/Operaciones individuales/${ctx.job.name}`,
        companions: ["informe"],
      },
      {
        id: "informe",
        name: "Informe",
        description: "Acompañante",
        category: "Informes",
        mode: "fixed",
        review: "none",
        hidden: true,
        renderBlocks: (d) => [
          { type: "heading", level: 1, text: "INFORME" },
          { type: "paragraph", runs: [{ text: `Deudor: ${(d.cliente as { nombre: string }).nombre}` }] },
        ],
      },
      {
        id: "resumen",
        name: "Resumen ejecutivo",
        description: "Resumen",
        category: "Resúmenes",
        mode: "dynamic",
        review: "optional",
        sections: ["Contexto", "Resultados", "Recomendaciones"],
      },
    ],
    validations: rules,
    compare: [{ id: "vb", name: "Visto bueno", fields: ["cliente.rut", "precio", "credito"], approvalText: "Se da visto bueno." }],
  };
}

async function makeTemplate(file: string) {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({ children: [new TextRun("COMPRAVENTA {cliente.nombre} RUT {cliente.rut}")] }),
          new Paragraph({ children: [new TextRun("Precio {precio} Unidades de Fomento ({precio_palabras} Unidades de Fomento). Tasa {tasa}.")] }),
          new Paragraph({ children: [new TextRun("{#tieneFiador}Comparece como fiador {fiador.nombre}.{/tieneFiador}")] }),
          new Paragraph({ children: [new TextRun("Deslindes: {deslindes}")] }),
          new Paragraph({ children: [new TextRun("Apoderado del banco: {banco.apoderado}")] }),
        ],
      },
    ],
  });
  await fs.writeFile(file, await Packer.toBuffer(doc));
}

async function makeOde(): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("ODE");
  ws.addRow(["SOLICITUD DE ESCRITURACIÓN"]);
  ws.addRow(["Nombre", "MARÍA JOSÉ PÉREZ SOTO"]);
  ws.addRow(["RUT", "12.345.678-5"]);
  ws.addRow(["Valor de compra", 2400]);
  ws.addRow(["Préstamo", 1650]);
  ws.addRow(["Ahorro", 750]);
  ws.addRow(["Tasa", 0.063]);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

describe("motor completo (modo local, sin IA)", () => {
  let app: Capabase;
  let s: Session;

  beforeAll(async () => {
    tmp = await fs.mkdtemp(path.join(os.tmpdir(), "capabase-"));
    tplPath = path.join(tmp, "plantilla.docx");
    await makeTemplate(tplPath);
    app = new Capabase({ pack: testPack(), dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "test-secret" });
    const r = await app.register({ orgName: "Estudio Prueba", name: "Ana", email: "ana@example.com", password: "secreta123" });
    s = r.session;
  });

  it("login y sesión firmada", async () => {
    const { token } = await app.login("ana@example.com", "secreta123");
    const sess = await app.session(token);
    expect(sess?.user.email).toBe("ana@example.com");
    expect(await app.session(token + "x")).toBeNull();
    await expect(app.login("ana@example.com", "mala")).rejects.toThrow(/no coinciden/);
  });

  it("lee una planilla", async () => {
    const r = await readDocument(await makeOde(), "ODE.xlsx");
    expect(r.kind).toBe("xlsx");
    expect(r.text).toContain("Valor de compra | 2400");
  });

  it("flujo de plantilla fija: leer → revisar → aprobar → generar → entregar", async () => {
    const proyectos = await app.listCatalog(s, "proyectos");
    expect(proyectos).toHaveLength(1);
    let job = await app.createJob(s, { templateId: "escritura", name: "María Pérez", selections: { proyectos: proyectos[0].id } });
    // la carpeta de entrega se crea al crear la operación
    const listing = await app.folderListing(s, job.id);
    expect(listing.folder).toBe("Proyecto Uno/Operaciones individuales/María Pérez");

    ({ job } = await app.addFiles(s, job.id, [
      { name: "ODE orden.xlsx", data: await makeOde() },
      { name: "Anexo 1.txt", data: Buffer.from("Anexo que solo se protocoliza") },
      { name: "virus.exe", data: Buffer.from("x") },
    ]));
    expect(job.files).toHaveLength(2);

    await app.process(s, job.id);
    job = await waitFor(app, s, job.id, ["pendiente_revision", "error_extraccion"]);
    expect(job.status).toBe("pendiente_revision");
    expect(job.fields["cliente.nombre"].value).toBe("MARÍA JOSÉ PÉREZ SOTO");
    expect(job.fields["cliente.rut"].value).toBe("12.345.678-5");
    expect(job.fields["precio"].value).toBe("2400");
    expect(job.fields["tasa"].value).toBe("6.3");
    expect(job.fields["deslindes"].origin).toBe("catalog");
    expect(job.fields["deslindes"].requiresConfirmation).toBe(true); // criterio humano siempre
    expect(job.files.find((f) => f.name.startsWith("Anexo"))?.readStatus).toBe("no_se_lee");
    // ahorro 750 + 1650 = 2400 → cuadra; sin errores
    expect(job.issues.filter((i) => i.level === "error")).toHaveLength(0);

    // no se puede aprobar sin confirmar los campos de criterio humano
    await expect(app.approve(s, job.id)).rejects.toThrow(/Falta confirmar/);

    // corrección que rompe la suma → error de validación
    job = await app.reviewFields(s, job.id, { ahorro: { value: "100" } });
    expect(job.issues.some((i) => i.message.includes("no cuadra"))).toBe(true);
    expect(job.fields["ahorro"].history).toHaveLength(1);
    job = await app.reviewFields(s, job.id, { ahorro: { value: "750" } });

    // con fiador: aparece un campo obligatorio condicional
    job = await app.reviewFields(s, job.id, { tieneFiador: { value: "true" } });
    expect(job.issues.some((i) => i.field === "fiador.nombre")).toBe(true);
    job = await app.reviewFields(s, job.id, { "fiador.nombre": { value: "Pedro Rojas" } });

    const toConfirm = Object.entries(job.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
    job = await app.reviewFields(s, job.id, Object.fromEntries(toConfirm.map((k) => [k, { confirmed: true }])));
    await app.approve(s, job.id);
    job = await waitFor(app, s, job.id, ["generada", "error_generacion"]);
    expect(job.error).toBeUndefined();
    expect(job.status).toBe("generada");
    expect(job.outputs).toHaveLength(2); // escritura + informe acompañante
    const main = job.outputs[0];
    expect(main.deliveredTo).toBe("Proyecto Uno/Operaciones individuales/María Pérez/Compraventa MARÍA JOSÉ PÉREZ SOTO.docx");

    const md = (await app.renderOutput(s, job.id, main.id, "md")).data as string;
    expect(md).toContain("COMPRAVENTA MARÍA JOSÉ PÉREZ SOTO RUT 12.345.678-5");
    expect(md).toContain("Precio 2.400,00 Unidades de Fomento (dos mil cuatrocientas Unidades de Fomento)");
    expect(md).toContain("Tasa 6,30");
    expect(md).toContain("Comparece como fiador Pedro Rojas.");
    expect(md).toContain("Apoderado del banco: ______"); // dato ausente: en blanco, nunca inventado

    // plantilla fija: misma entrada → mismo texto
    await app.regenerate(s, job.id);
    job = await waitFor(app, s, job.id, ["generada", "error_generacion"]);
    const again = job.outputs.filter((o) => o.templateId === "escritura");
    expect(again).toHaveLength(2);
    expect(again[1].hash).toBe(again[0].hash);
    expect(again[1].deliveredTo).toContain("(v2)");

    // PDF y Word disponibles
    const pdf = (await app.renderOutput(s, job.id, main.id, "pdf")).data as Buffer;
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
    const docx = (await app.renderOutput(s, job.id, main.id, "docx")).data as Buffer;
    expect(docx.subarray(0, 2).toString()).toBe("PK");

    // mantenedor: cambiar el proyecto no altera la operación ya hecha
    await app.updateCatalogItem(s, "proyectos", proyectos[0].id, { deslindes: "SUR: otro deslinde" });
    const j2 = await app.getJob(s, job.id);
    expect(j2.selectionSnapshots?.proyectos.deslindes).toBe("NORTE: en 10 metros con calle.");

    // cotejo: detecta 821,52 vs 821,25 (ejemplo real del cliente)
    await app.reviewFields(s, job.id, { credito: { value: "821.25" }, ahorro: { value: "1578.75" } });
    const borrador = "BORRADOR NOTARÍA. Comprador RUT 12.345.678-5. Precio 2.400,00 UF. Monto crédito: 821,52 UF.";
    const cmp = await app.compare(s, job.id, "vb", { name: "borrador.txt", data: Buffer.from(borrador) });
    expect(cmp.items.find((i) => i.key === "cliente.rut")?.status).toBe("match");
    expect(cmp.items.find((i) => i.key === "precio")?.status).toBe("match");
    const cred = cmp.items.find((i) => i.key === "credito")!;
    expect(cred.status).toBe("mismatch");
    expect(cred.found).toBe("821,52");
    expect(cmp.allMatch).toBe(false);
    expect(cmp.reply).toContain('debe decir "821,25"');

    const ok = await app.compare(s, job.id, "vb", { name: "ok.txt", data: Buffer.from("RUT 12.345.678-5, precio 2.400,00 UF, crédito 821,25 UF") });
    expect(ok.allMatch).toBe(true);
    expect(ok.reply).toBe("Se da visto bueno.");
  });

  it("flujo dinámico: genera un borrador sin revisión obligatoria", async () => {
    let job = await app.createJob(s, { templateId: "resumen", params: { length: "breve" } });
    const text = [
      "Informe anual de gestión.",
      "Contexto: durante el periodo la organización amplió su operación a tres nuevas regiones del país con buenos resultados.",
      "Los resultados del ejercicio muestran un crecimiento de ventas del 12% respecto del año anterior y una mejora del margen.",
      "Se recomienda mantener la inversión en capacitación y revisar los costos logísticos durante el próximo semestre.",
      "Ventas totales: 1.250 millones",
    ].join("\n");
    ({ job } = await app.addFiles(s, job.id, [{ name: "informe.txt", data: Buffer.from(text) }]));
    await app.process(s, job.id);
    job = await waitFor(app, s, job.id, ["generada", "error_generacion", "error_extraccion"]);
    expect(job.status).toBe("generada");
    const md = (await app.renderOutput(s, job.id, job.outputs[0].id, "md")).data as string;
    expect(md).toContain("Este es un borrador generado automáticamente");
    expect(md).toContain("## Resultados");
    expect(md).toContain("crecimiento de ventas del 12%");
    // stats y listados
    const st = await app.stats(s);
    expect(st.generated).toBeGreaterThanOrEqual(1);
    const list = await app.listJobs(s, { search: "maria" });
    expect(list.total).toBe(1);
  });

  it("roles: un lector no puede crear trabajos", async () => {
    // el admin confirma su correo (sin eso no puede invitar), invita y la persona entra con su invitación aceptada
    await app.store.collection<{ id: string; correoVerificado?: boolean }>("users").update(s.user.id, (u) => {
      u.correoVerificado = true;
    });
    const admin = (await app.login("ana@example.com", "secreta123")).session;
    const enviar = vi.spyOn(app.correo, "enviar").mockResolvedValue(undefined);
    await app.invite(admin, { email: "lector@example.com", role: "lector" });
    for (let i = 0; i < 100 && enviar.mock.calls.length === 0; i++) await new Promise((r) => setTimeout(r, 10));
    const asunto = textoAviso("invitacion", { invitador: admin.user.name, empresa: admin.org.name }).asunto;
    const texto = correoCon(enviar.mock.calls.map((c) => c[0]), { asunto, para: "lector@example.com" }).texto;
    enviar.mockRestore();
    const token = texto.match(/\/acceso\/invitacion\?t=([A-Za-z0-9_-]{43})/)![1];
    const res = await createHandlers(app).POST(
      new Request(`http://localhost/api/auth/invitation/${token}/accept`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Lector", password: "clave-lector-1" }) }),
      { params: Promise.resolve({ path: ["auth", "invitation", token, "accept"] }) },
    );
    expect(res.status).toBe(201);
    const { session } = await app.login("lector@example.com", "clave-lector-1");
    await expect(app.createJob(session, { templateId: "resumen" })).rejects.toThrow(/rol/);
  });

  it("render PDF de bloques con tablas y caracteres especiales", async () => {
    const pdf = await blocksToPdf([
      { type: "heading", level: 1, text: "Título con ñ y tildes" },
      { type: "table", header: ["A", "B"], rows: [["1", "☐ dos"]] },
      { type: "list", items: ["uno", "dos"] },
    ]);
    expect(pdf.subarray(0, 4).toString()).toBe("%PDF");
  });
});
