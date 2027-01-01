/**
 * Tarea 67 · bloque 5 · RF-81 en el nicho jurídico (C20 y C21). Pack real y muestras ficticias; modo local
 * (`LocalGateway`, sin IA ni red), `MemoryStore`, almacenamiento temporal y un correo doble: nunca un envío real.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "@capabase/core/server";
import type { CatalogDef, Job, Session } from "@capabase/core";
import { pack } from "../lib/pack";

const MUESTRAS = path.join(__dirname, "..", "muestras", "Operación de ejemplo");
const TEXTO_FIJO = "Estimados:\n\nAdjuntamos la escritura de esta operación para su revisión.\n\nSaludos cordiales.";

type Mensaje = { para: string; texto: string; adjuntos?: Array<{ nombre: string; contenido: Buffer }> };
/** Los métodos y campos que la spec agrega al motor */
interface Motor {
  prepareSend(s: Session, id: string): Promise<{ texto: string }>;
  sendOutput(s: Session, id: string, input: { destinoId: string; texto: string }): Promise<unknown>;
}

const carpetas: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function esperar(app: Capabase, s: Session, id: string, estados: string[]) {
  for (let i = 0; i < 400; i++) {
    const j = await app.getJob(s, id);
    if (estados.includes(j.status)) return j;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`el trabajo no llegó a ${estados.join(" o ")}`);
}

describe("RF-81 · nicho jurídico", () => {
  it("C20 · mantenedor Notarías y envío de la escritura", () => {
    expect((pack.catalogs ?? []).map((c) => c.id)).toEqual(["mutuarias", "proyectos", "bancos-alzantes", "apoderados", "notarias"]);
    const notarias = (pack.catalogs ?? []).find((c) => c.id === "notarias") as CatalogDef;
    expect([notarias.name, notarias.singular, notarias.titleField, notarias.seed]).toEqual(["Notarías", "Notaría", "nombre", undefined]);
    expect(notarias.fields.map((f) => [f.key, f.label, f.type, !!f.required])).toEqual([
      ["nombre", "Notaría", "text", true],
      ["correo", "Correo de la notaría", "email", true],
    ]);
    const conEnvio = pack.templates.filter((t) => (t as unknown as { send?: unknown }).send);
    expect(conEnvio.map((t) => t.id)).toEqual(["escritura"]);
    expect((conEnvio[0] as unknown as { send: unknown }).send).toEqual({ catalog: "notarias", emailField: "correo", text: TEXTO_FIJO });
    // RO-99: las dos primeras; los mantenedores opcionales van después
    expect(conEnvio[0]!.requires?.slice(0, 2).map((r) => r.catalog)).toEqual(["mutuarias", "proyectos"]);
  });

  it("C21 · la escritura aprobada se envía a la notaría", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-envio-"));
    carpetas.push(tmp);
    const enviar = vi.fn(async (_m: unknown) => undefined);
    const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x", correo: { proveedor: "brevo", enviar } });
    const motor = app as unknown as Motor;
    const { session: s } = await app.register({ orgName: "Estudio", name: "Abogada", email: "a@example.com", password: "clave-segura" });
    const [mutuaria] = await app.listCatalog(s, "mutuarias");
    const [proyecto] = await app.listCatalog(s, "proyectos");
    const notaria = await app.createCatalogItem(s, "notarias", { nombre: "Notaría Prueba", correo: "notaria@destino.test" });

    const { id } = await app.createJob(s, { templateId: "escritura", name: "Camila Rojas Muñoz", selections: { mutuarias: mutuaria!.id, proyectos: proyecto!.id } });
    const files = (await fs.readdir(MUESTRAS)).filter((f) => !f.startsWith("Borrador") && !f.startsWith("Inscripciones"));
    await app.addFiles(s, id, await Promise.all(files.map(async (f) => ({ name: f, data: await fs.readFile(path.join(MUESTRAS, f)) }))));
    await app.process(s, id);
    await esperar(app, s, id, ["pendiente_revision", "error_extraccion"]);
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
    const revision = await app.getJob(s, id);
    const pendientes = Object.entries(revision.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
    if (pendientes.length) await app.reviewFields(s, id, Object.fromEntries(pendientes.map((k) => [k, { confirmed: true }])));
    const matriz = await fs.readFile(path.join(__dirname, "..", "plantillas", "escritura-compraventa-mutuo.docx"));
    const { id: matrizId } = await app.uploadMatrix(s, "escritura", matriz, { mutuarias: mutuaria!.id });
    await app.setMatrixStatus(s, "escritura", matrizId, "vigente");
    await app.approve(s, id);
    expect((await esperar(app, s, id, ["generada", "error_generacion"])).status).toBe("generada");
    await new Promise((r) => setTimeout(r, 100));
    enviar.mockClear();

    const { texto } = await motor.prepareSend(s, id);
    await motor.sendOutput(s, id, { destinoId: notaria.id, texto });
    expect(enviar).toHaveBeenCalledTimes(1);
    const msg = enviar.mock.calls[0]![0] as Mensaje;
    expect(msg.para).toBe("notaria@destino.test");
    expect(msg.texto).toBe(TEXTO_FIJO);
    expect(msg.adjuntos).toHaveLength(1);
    expect(msg.adjuntos![0]!.nombre.endsWith(".docx")).toBe(true);
    const job = (await app.getJob(s, id)) as Job & { envios?: Array<{ destinoNombre: string }> };
    expect(job.envios?.map((e) => e.destinoNombre)).toEqual(["Notaría Prueba"]);
  }, 60_000);
});
