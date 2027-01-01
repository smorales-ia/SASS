/**
 * Tarea 95 · decimales conservados, etiqueta corta de un monto y equivalencias fijas del pack (C8–C11). Datos
 * inventados: `MemoryStore`, carpeta temporal y `LocalGateway` (sin IA). Sin red ni base real.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "../src/server";
import { buildTemplateData } from "../src/engine/data";
import { normalizeValue } from "../src/engine/values";
import type { FieldDef, Job, Pack, RenderContext, Session, TemplateData } from "../src/types";

/** Lo que la tarea agrega a los tipos */
type Campo = FieldDef & { keepDecimals?: boolean; valueMap?: Record<string, string> };

const carpetas: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true, maxRetries: 3 });
});

const datos = (campos: Campo[], valores: Record<string, string | null>): TemplateData => {
  const job = { id: "trabajo_prueba", name: "Trabajo Prueba", fields: Object.fromEntries(Object.entries(valores).map(([k, value]) => [k, { value }])) } as unknown as Job;
  const ctx: RenderContext = { job, fields: campos, catalogs: {}, now: new Date("2026-12-29T12:00:00Z") };
  return buildTemplateData(job, campos, ctx);
};

const GENTILICIO: Campo = { key: "gentilicio", label: "Gentilicio", type: "text", aliases: ["Gentilicio"], valueMap: { chileno: "chilena" } };
const ORIGEN: Campo = { key: "origen", label: "Origen", type: "text", aliases: ["Origen"] };
const PRECIO: Campo = { key: "precio", label: "Precio", type: "money", unit: "UF", decimals: 2 };

const PACK: Pack = {
  id: "valores",
  name: "Pack de valores",
  branding: { productName: "Prueba", jobNoun: { singular: "trabajo", plural: "trabajos" } },
  documentTypes: [],
  fields: [GENTILICIO, ORIGEN, PRECIO],
  catalogs: [{ id: "emisores", name: "Emisores", singular: "Emisor", titleField: "nombre", fields: [{ key: "nombre", label: "Nombre", type: "text", required: true }] }],
  templates: [
    { id: "ficha", name: "Ficha", description: "", category: "", mode: "fixed", review: "required", fields: ["gentilicio", "origen"] },
    { id: "cobro", name: "Cobro", description: "", category: "", mode: "fixed", review: "required", matrixBy: { catalog: "emisores" }, requires: [{ catalog: "emisores", label: "Emisor" }], fields: ["precio"] },
  ],
};

async function mundo() {
  for (const k of ["info", "warn"] as const) vi.spyOn(console, k).mockImplementation(() => undefined);
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "valores-"));
  carpetas.push(tmp);
  const app = new Capabase({ pack: PACK, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "s", demo: false });
  await app.whenReady();
  const { session, token } = await app.register({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "clave-segura" });
  return { app, session, token };
}

async function esperar(app: Capabase, s: Session, id: string, estados: string[]) {
  for (let i = 0; i < 400; i++) {
    const j = await app.getJob(s, id);
    if (estados.includes(j.status)) return j;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`el trabajo no llegó a ${estados.join(" o ")}`);
}

describe("valores del pack", { timeout: 60_000 }, () => {
  it("C8 · conservar los decimales leídos", () => {
    const con: Campo = { key: "cuota", label: "Cuota", type: "money", unit: "UF", keepDecimals: true };
    const sin: Campo = { key: "cuota", label: "Cuota", type: "money", unit: "UF" };
    expect(normalizeValue(con, "10,02566400")).toBe("10.02566400");
    expect(normalizeValue(sin, "10,02566400")).toBe("10.025664");

    const guardado = datos([con], { cuota: "10.02566400" });
    expect(guardado.cuota).toBe("10,02566400");
    expect(guardado.cuota_raw).toBe("10.02566400");
    const hoy = datos([sin], { cuota: "10.025664" });
    expect(hoy.cuota).toBe("10,025664");
    expect(guardado.cuota_palabras).toEqual(expect.any(String));
    expect(guardado.cuota_palabras).toBe(hoy.cuota_palabras);
  });

  it("C9 · etiqueta corta de un monto entero", () => {
    const monto: Campo = { key: "monto", label: "Monto", type: "money", unit: "UF", decimals: 2 };
    const cantidad: Campo = { key: "cantidad", label: "Cantidad", type: "number" };
    const casos: Array<[string | null, string | null, string | null]> = [
      ["250", "250,00", "250"],
      ["250.5", "250,50", "250,50"],
      ["2400", "2.400,00", "2.400"],
      [null, null, null],
    ];
    for (const [valor, largo, corto] of casos) {
      const d = datos([monto, cantidad], { monto: valor, cantidad: "250" });
      expect([d.monto, d.monto_corto], String(valor)).toEqual([largo, corto]);
      expect(d.cantidad).toBe("250");
      expect(d).not.toHaveProperty("cantidad_corto");
    }
  });

  it("C10 · la etiqueta corta no sobra ni deja faltante", async () => {
    const { app, session, token } = await mundo();
    const emisor = (await app.createCatalogItem(session, "emisores", { nombre: "Emisor Uno" })).id;
    const word = await Packer.toBuffer(new Document({ sections: [{ children: [new Paragraph({ children: [new TextRun("{precio_corto}")] })] }] }));
    const form = new FormData();
    form.append("file", new File([new Uint8Array(word)], "matriz.docx"));
    form.append("emisores", emisor);
    const res = await createHandlers(app).POST(
      new Request("http://localhost/api/templates/cobro/matrices", { method: "POST", headers: { origin: "http://localhost", cookie: `${sessionCookieName(PACK.id)}=${encodeURIComponent(token)}` }, body: form }),
      { params: Promise.resolve({ path: ["templates", "cobro", "matrices"] }) },
    );
    expect(res.status).toBe(201);
    const matriz = (await res.json()) as { missingTags: string[]; extraTags: string[] };
    expect(matriz.extraTags).not.toContain("precio_corto");
    expect(matriz.missingTags).not.toContain("precio");
  });

  it("C11 · equivalencias fijas al guardar", async () => {
    expect(normalizeValue(GENTILICIO, " CHILENO ")).toBe("chilena");
    expect(normalizeValue(GENTILICIO, "Chilenó")).toBe("chilena");
    expect(normalizeValue(GENTILICIO, "peruano")).toBe("peruano");
    expect(normalizeValue(ORIGEN, "chileno")).toBe("chileno");

    const { app, session } = await mundo();
    const { id } = await app.createJob(session, { templateId: "ficha", name: "Trabajo Prueba" });
    await app.addFiles(session, id, [{ name: "datos.txt", data: Buffer.from("Ficha de prueba") }]);
    await app.process(session, id);
    const leido = await esperar(app, session, id, ["pendiente_revision", "error_extraccion"]);
    expect(leido.status, leido.error).toBe("pendiente_revision");
    const job = await app.reviewFields(session, id, { gentilicio: { value: "chileno" }, origen: { value: "chileno" } });
    expect(job.fields.gentilicio!.value).toBe("chilena");
    expect(job.fields.origen!.value).toBe("chileno");
  });
});
