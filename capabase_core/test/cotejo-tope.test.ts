/**
 * Tarea 152 · tope de llamadas del cotejo con IA en documentos muy grandes (C1 a C8; C9 se verifica con grep).
 * Datos inventados (RO-86); base MemoryStore, archivos en una carpeta temporal, `fetch` o gateway simulados: nunca red
 * ni base real. El armado es el de `lectura-ia.test.ts`, copiado.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalStorage, MemoryStore } from "../src/server";
import { gatewayFromEnv, OpenAICompatibleGateway, type ChatMessage, type ChatOptions, type LlmGateway } from "../src/ai/gateway";
import type { FieldDef, Job, Pack, Session } from "../src/types";

const VARIABLE = "LLM_COTEJO_MAX_PARTES";
const NOTA_LOCAL = "La lectura con IA falló; se usó el lector local. Revisa con más cuidado.";
const PRECIO_ESCRITO = "Precio: 2.400,00 UF";
const RUT_ESCRITO = "RUT 11.111.111-1";
const LENTO = 120_000;

const carpetas: string[] = [];
afterEach(async () => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

// ───────────── documentos ─────────────

/** `n` líneas de 100 caracteres (99 y el salto) */
const relleno = (n: number) => `${"x".repeat(99)}\n`.repeat(n);
/** Última línea, sin salto: 100 caracteres que terminan en el precio */
const FINAL_CON_PRECIO = "y".repeat(100 - PRECIO_ESCRITO.length) + PRECIO_ESCRITO;
/** 720.000 caracteres en 12 partes; el precio va solo al final */
const D12 = relleno(7199) + FINAL_CON_PRECIO;
/** Como D12, con el RUT en la primera línea, seguido de espacios: una letra pegada lo dejaría incompleto (RF-68) */
const D12_CON_RUT = `${RUT_ESCRITO.padEnd(99, " ")}\n` + relleno(7198) + FINAL_CON_PRECIO;

// ───────────── motor ─────────────

const texto = (key: string, label: string): FieldDef => ({ key, label, type: "text", aliases: [label] });
const ABC = [texto("a", "Dato A"), texto("b", "Dato B"), texto("c", "Dato C")];
const RUT: FieldDef = { key: "cliente.rut", label: "RUT del cliente", type: "rut" };
const PRECIO: FieldDef = { key: "precio", label: "Precio", type: "money", decimals: 2 };

function packCon(fields: FieldDef[]): Pack {
  const claves = fields.map((f) => f.key);
  return {
    id: "lectura",
    name: "Pack de lectura",
    branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
    documentTypes: [{ id: "ficha", name: "Ficha de prueba" }],
    fields,
    templates: [{ id: "doc", name: "Documento", description: "Prueba", category: "Pruebas", mode: "fixed", review: "required", fields: claves }],
    compare: [{ id: "vb", name: "Cotejo de prueba", fields: claves, approvalText: "Visto bueno de prueba." }],
  };
}

async function mundo(fields: FieldDef[], gw: LlmGateway) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "cotejo-tope-"));
  carpetas.push(tmp);
  const app = new Capabase({ pack: packCon(fields), dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: gw, secret: "secreto-de-prueba" });
  const { session } = await app.register({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "clave-segura" });
  return { app, session };
}

/** Procesa una operación con un archivo hasta `pendiente_revision` */
async function procesar(app: Capabase, s: Session, name: string, contenido: string): Promise<Job> {
  const creado = await app.createJob(s, { templateId: "doc", name: "Juan Prueba" });
  await app.addFiles(s, creado.id, [{ name, data: Buffer.from(contenido) }]);
  await app.process(s, creado.id);
  for (let i = 0; i < 800; i++) {
    const j = await app.getJob(s, creado.id);
    if (j.status === "pendiente_revision") return j;
    if (j.status === "error_extraccion") throw new Error(`lectura fallida: ${j.error}`);
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("la lectura no llegó a pendiente_revision");
}

const APROBADOS: Record<string, string> = { "cliente.rut": "11.111.111-1", precio: "2400" };

/** Aprueba los datos de `fields` y coteja `documento` */
async function cotejar(fields: FieldDef[], documento: string, gw: LlmGateway) {
  const { app, session } = await mundo(fields, gw);
  const leido = await procesar(app, session, "orden.txt", "Ficha inventada.");
  const job = await app.reviewFields(session, leido.id, Object.fromEntries(fields.map((f) => [f.key, { value: APROBADOS[f.key] }])));
  for (const f of fields) expect(job.fields[f.key]?.value).toBe(APROBADOS[f.key]);
  const r = await app.compare(session, job.id, "vb", { name: "borrador.txt", data: Buffer.from(documento) });
  return { r, estados: Object.fromEntries(r.items.map((i) => [i.key, i.status])) };
}

const contenidoDe = (m: ChatMessage[]) => {
  const c = m[m.length - 1].content;
  return typeof c === "string" ? c : c.map((p) => (p.type === "text" ? p.text : "")).join("\n");
};

/** Las claves de la lista «Datos a buscar» del mensaje */
function pedidasEn(mensaje: string): string[] {
  const m = /Datos a buscar:\n(\[.*\])/.exec(mensaje);
  if (!m) throw new Error("el mensaje no trae «Datos a buscar»");
  return (JSON.parse(m[1]) as Array<{ key: string }>).map((x) => x.key);
}

const partesDe = (mensaje: string) => [...mensaje.matchAll(/<documento [^>]*parte="([^"]*)"/g)].map((m) => m[1]);

/** Gateway doble de cotejo: «ve» solo lo que trae su mensaje. La lectura inicial va sin datos */
function gatewayCotejo(fallaEn?: number) {
  const llamadas: Array<{ pedidas: string[]; mensaje: string }> = [];
  const VISTOS: Record<string, [string, string]> = { precio: [PRECIO_ESCRITO, "2.400,00 UF"], "cliente.rut": [RUT_ESCRITO, "11.111.111-1"] };
  const chat = vi.fn(async (messages: ChatMessage[], opts?: ChatOptions) => {
    const mensaje = contenidoDe(messages);
    if (mensaje.includes("Datos a encontrar:")) return '{"fields": {}}';
    if (!opts?.json) return "Correo de prueba.";
    const pedidas = pedidasEn(mensaje);
    llamadas.push({ pedidas, mensaje });
    if (llamadas.length === fallaEn) throw new Error("El servicio de IA respondió 400");
    return JSON.stringify({ items: Object.fromEntries(pedidas.map((k) => [k, { found: mensaje.includes(VISTOS[k][0]) ? VISTOS[k][1] : null, quote: null }])) });
  });
  return { gw: { provider: "prueba", configured: true, chat } as LlmGateway, llamadas };
}

describe("tarea 152 · tope de partes del cotejo", () => {
  it("C1 · por omisión la IA coteja 10 partes y el lector local el resto", async () => {
    vi.stubEnv(VARIABLE, undefined);
    expect(D12).toHaveLength(720_000);
    const { gw, llamadas } = gatewayCotejo();
    const { r, estados } = await cotejar([PRECIO], D12, gw);
    expect(llamadas).toHaveLength(10);
    expect(llamadas.map((l) => partesDe(l.mensaje))).toEqual(Array.from({ length: 10 }, (_, i) => [`${i + 1} de 12`]));
    expect(llamadas.filter((l) => l.mensaje.includes(PRECIO_ESCRITO))).toHaveLength(0);
    expect(estados).toEqual({ precio: "match" });
    expect(r).toHaveProperty("localReader", "size");
  }, LENTO);

  it("C2 · LLM_COTEJO_MAX_PARTES se valida como LLM_MAX_TOKENS", async () => {
    const casos: Array<[string | undefined, number]> = [["3", 3], [" 4 ", 4], [undefined, 10], ["", 10], ["abc", 10], ["0", 10], ["-5", 10], ["2.5", 10]];
    const vistos: Array<[string | undefined, number, string | undefined, unknown]> = [];
    for (const [v] of casos) {
      vi.stubEnv(VARIABLE, v);
      const { gw, llamadas } = gatewayCotejo();
      const { r, estados } = await cotejar([PRECIO], D12, gw);
      vistos.push([v, llamadas.length, estados.precio, (r as unknown as Record<string, unknown>).localReader]);
    }
    expect(vistos).toEqual(casos.map(([v, n]) => [v, n, "match", "size"]));
  }, LENTO);

  it("C3 · lo hallado por la IA no pasa al lector local", async () => {
    vi.stubEnv(VARIABLE, undefined);
    expect(D12_CON_RUT).toHaveLength(720_000);
    const { gw, llamadas } = gatewayCotejo();
    const { r, estados } = await cotejar([RUT, PRECIO], D12_CON_RUT, gw);
    expect(llamadas).toHaveLength(10);
    expect(llamadas.map((l) => l.pedidas)).toEqual([["cliente.rut", "precio"], ...Array.from({ length: 9 }, () => ["precio"])]);
    expect(estados).toEqual({ "cliente.rut": "match", precio: "match" });
    expect(r).toHaveProperty("localReader", "size");
  }, LENTO);

  it("C4 · lo que el lector local tampoco halla queda para revisar", async () => {
    vi.stubEnv(VARIABLE, undefined);
    const { gw, llamadas } = gatewayCotejo();
    const { r, estados } = await cotejar([PRECIO], relleno(7200), gw);
    expect(llamadas).toHaveLength(10);
    expect(estados).toEqual({ precio: "unreadable" });
    expect(r).toHaveProperty("localReader", "size");
  }, LENTO);

  it("C5 · dentro del tope el cotejo queda como hoy y sin marca", async () => {
    const precioAlInicio = `${PRECIO_ESCRITO.padEnd(99, " ")}\n` + relleno(7199);
    const casos = [
      { caso: "a", variable: undefined, documento: relleno(1200), llamadas: 2, precio: "unreadable" },
      { caso: "b", variable: undefined, documento: precioAlInicio, llamadas: 1, precio: "match" },
      { caso: "c", variable: "12", documento: D12, llamadas: 12, precio: "match" },
    ];
    for (const c of casos) {
      vi.stubEnv(VARIABLE, c.variable);
      const { gw, llamadas } = gatewayCotejo();
      const { r, estados } = await cotejar([PRECIO], c.documento, gw);
      expect(llamadas.length, c.caso).toBe(c.llamadas);
      expect(estados, c.caso).toEqual({ precio: c.precio });
      expect(r, c.caso).not.toHaveProperty("localReader");
    }
  }, LENTO);

  it("C6 · una falla de la IA sigue como hoy y sin marca de tamaño", async () => {
    vi.stubEnv(VARIABLE, undefined);
    const { gw, llamadas } = gatewayCotejo(2);
    const { r, estados } = await cotejar([PRECIO], D12, gw);
    expect(llamadas).toHaveLength(2);
    expect(estados).toEqual({ precio: "match" });
    expect(r).not.toHaveProperty("localReader");
  }, LENTO);

  it("C7 · sin clave, el lector local como hoy", async () => {
    vi.stubEnv(VARIABLE, undefined);
    const fetchEspia = vi.fn();
    vi.stubGlobal("fetch", fetchEspia);
    const gw = gatewayFromEnv({ LLM_MODEL: "modelo-prueba" } as unknown as NodeJS.ProcessEnv);
    expect(gw.configured).toBe(false);
    const { r, estados } = await cotejar([PRECIO], D12, gw);
    expect(fetchEspia).not.toHaveBeenCalled();
    expect(estados).toEqual({ precio: "match" });
    expect(r).not.toHaveProperty("localReader");
  }, LENTO);
});

describe("tarea 152 · lectura de un documento que no cabe", () => {
  it("C8 · la lectura de un documento que no cabe cae al lector local con su aviso", async () => {
    const documento = "Dato A: uno.\nDato B: dos.\nDato C: tres.\n" + relleno(7200);
    expect(documento.length).toBeGreaterThanOrEqual(720_000);
    for (const status of [400, 413]) {
      const fetchSimulado = vi.fn(
        async () => new Response(JSON.stringify({ error: { message: "This model's maximum context length is 200000 tokens." } }), { status, headers: { "Content-Type": "application/json" } }),
      );
      vi.stubGlobal("fetch", fetchSimulado);
      const gw = new OpenAICompatibleGateway({ baseUrl: "https://openrouter.ai/api/v1", apiKey: "clave-de-prueba", model: "modelo-prueba" });
      const { app, session } = await mundo(ABC, gw);
      const job = await procesar(app, session, "orden.txt", documento);
      expect(job.status, `${status}`).toBe("pendiente_revision");
      expect(fetchSimulado, `${status}`).toHaveBeenCalledTimes(1);
      for (const [k, valor] of [["a", "uno"], ["b", "dos"], ["c", "tres"]]) {
        expect(job.fields[k], `${status} ${k}`).toMatchObject({ origin: "heuristic", note: NOTA_LOCAL });
        expect(job.fields[k]?.value, `${status} ${k}`).toContain(valor);
      }
    }
  }, LENTO);
});
