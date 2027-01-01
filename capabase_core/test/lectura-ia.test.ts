/**
 * Tarea 108 · lectura con IA: respuestas cortadas, documentos largos y ajustes del gateway (C1, C3 a C16; C2 y C17 se
 * verifican con grep). Datos inventados (RO-86); base MemoryStore, archivos en una carpeta temporal, `fetch` o gateway
 * simulados: nunca red ni base real.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { inspect } from "node:util";
import { Capabase, LocalStorage, MemoryStore } from "../src/server";
import { gatewayFromEnv, OpenAICompatibleGateway, TruncatedResponseError, type ChatMessage, type ChatOptions, type LlmGateway } from "../src/ai/gateway";
import { draftMessages, extractionMessages } from "../src/ai/prompts";
import type { SourceDoc } from "../src/ai/heuristic";
import type { FieldDef, Job, OutputTemplate, Pack, Session } from "../src/types";

const NOTA_LOCAL = "La lectura con IA falló; se usó el lector local. Revisa con más cuidado.";
const MAX_PARTE = 60_000;
const PRECIO_ESCRITO = "Precio: 2.400,00 UF";
const MENSAJES: ChatMessage[] = [{ role: "user", content: "hola" }];

const carpetas: string[] = [];
afterEach(async () => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

// ───────────── fetch simulado ─────────────

const respuesta = (status: number, cuerpo: unknown) => new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });
const ok = (content: string | null, finish = "stop") => () => respuesta(200, { choices: [{ message: { content }, finish_reason: finish }] });
const falla = (status: number, message: string) => () => respuesta(status, { error: { message } });
const SIN_TEMPERATURE = "Unsupported parameter: 'temperature' is not supported with this model.";

/** Cada llamada consume la siguiente respuesta (la última se repite) y guarda el cuerpo enviado */
function fetchSimulado(...respuestas: Array<() => Response>) {
  const cuerpos: Array<Record<string, unknown>> = [];
  const fn = vi.fn(async (_url: string, init: { body: string }) => {
    cuerpos.push(JSON.parse(init.body));
    return respuestas[Math.min(cuerpos.length, respuestas.length) - 1]();
  });
  vi.stubGlobal("fetch", fn);
  return { fn, cuerpos };
}

const entorno = (extra: Record<string, string> = {}) => ({ LLM_API_KEY: "clave-de-prueba", LLM_MODEL: "modelo-prueba", ...extra }) as unknown as NodeJS.ProcessEnv;
const gateway = (baseUrl = "https://openrouter.ai/api/v1") => new OpenAICompatibleGateway({ baseUrl, apiKey: "clave-de-prueba", model: "modelo-prueba" });

async function capturar(p: Promise<unknown>): Promise<Error> {
  try {
    await p;
  } catch (e) {
    return e as Error;
  }
  throw new Error("se esperaba un rechazo y la llamada resolvió");
}

// ───────────── motor ─────────────

const texto = (key: string, label: string): FieldDef => ({ key, label, type: "text", aliases: [label] });
const ABC = [texto("a", "Dato A"), texto("b", "Dato B"), texto("c", "Dato C")];
const ORDEN = "Dato A: uno.\nDato B: dos.\nDato C: tres.";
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
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "lectura-ia-"));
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
  for (let i = 0; i < 400; i++) {
    const j = await app.getJob(s, creado.id);
    if (j.status === "pendiente_revision") return j;
    if (j.status === "error_extraccion") throw new Error(`lectura fallida: ${j.error}`);
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("la lectura no llegó a pendiente_revision");
}

const contenidoDe = (m: ChatMessage[]) => {
  const c = m[m.length - 1].content;
  return typeof c === "string" ? c : c.map((p) => (p.type === "text" ? p.text : "")).join("\n");
};

/** Las claves de la lista que trae el mensaje tras `titulo` («Datos a encontrar» o «Datos a buscar») */
function claves(mensaje: string, titulo: string): string[] {
  const m = new RegExp(`${titulo}:\\n(\\[.*\\])`).exec(mensaje);
  if (!m) throw new Error(`el mensaje no trae «${titulo}»`);
  return (JSON.parse(m[1]) as Array<{ key: string }>).map((x) => x.key);
}

type Responder = (pedidas: string[], mensaje: string, numero: number) => string;

/** Gateway doble de lectura: anota las claves pedidas en cada llamada */
function gatewayDoble(responder: Responder) {
  const pedidos: string[][] = [];
  const chat = vi.fn(async (messages: ChatMessage[], _opts?: ChatOptions) => {
    const mensaje = contenidoDe(messages);
    const pedidas = claves(mensaje, "Datos a encontrar");
    pedidos.push(pedidas);
    return responder(pedidas, mensaje, pedidos.length);
  });
  return { gw: { provider: "prueba", configured: true, chat } as LlmGateway, pedidos };
}

const dato = (value: string | null, quote: string | null = null, source = "orden.txt") => ({ value, source, quote, confidence: 0.9, note: null });
const completo = (valores: Record<string, string>) => JSON.stringify({ fields: Object.fromEntries(Object.entries(valores).map(([k, v]) => [k, dato(v)])) });

/** Respuesta cortada: `a` completo y `b` a la mitad */
const PARCIAL_A = `{"fields": {"a": ${JSON.stringify(dato("uno", "Dato A: uno"))}, "b": {"value": "do`;

function cortada(partial: string): never {
  expect(TruncatedResponseError, "gateway.ts exporta TruncatedResponseError").toBeTypeOf("function");
  throw new TruncatedResponseError(partial);
}

/** La clase se comprueba fuera del doble: dentro, el motor atraparía la aserción */
const exigeClase = () => expect(TruncatedResponseError, "gateway.ts exporta TruncatedResponseError").toBeTypeOf("function");

const resumen = (job: Job, keys: string[]) => Object.fromEntries(keys.map((k) => [k, { value: job.fields[k]?.value, origin: job.fields[k]?.origin }]));
const ai = (value: string | null) => ({ value, origin: "ai" });
const conNotaLocal = (job: Job, keys: string[]) => keys.filter((k) => job.fields[k]?.note?.includes(NOTA_LOCAL));

// ───────────── documentos largos ─────────────

/** `n` líneas de 100 caracteres (99 y el salto) */
const relleno = (n: number) => `${"x".repeat(99)}\n`.repeat(n);
/** 120.000 caracteres en líneas de 100; el precio va al final */
const LARGO = relleno(1199) + "y".repeat(100 - PRECIO_ESCRITO.length) + PRECIO_ESCRITO;

const bloques = (mensaje: string) => [...mensaje.matchAll(/<documento ([^>]*)>\n([\s\S]*?)\n<\/documento>/g)].map((m) => ({ atributos: m[1], contenido: m[2] }));

describe("tarea 108 · gateway", () => {
  it("C1 · LLM_MAX_TOKENS fija el tope de salida", async () => {
    const casos: Array<[string | undefined, number]> = [["20000", 20000], [undefined, 32000], ["abc", 32000], ["0", 32000], ["-5", 32000]];
    const enviados: Array<[string | undefined, unknown]> = [];
    for (const [v] of casos) {
      const { cuerpos } = fetchSimulado(ok("{}"));
      await gatewayFromEnv(entorno(v === undefined ? {} : { LLM_MAX_TOKENS: v })).chat(MENSAJES, { json: true });
      enviados.push([v, cuerpos[0].max_tokens]);
    }
    expect(enviados).toEqual(casos);

    const { cuerpos } = fetchSimulado(ok("{}"));
    await gatewayFromEnv(entorno({ LLM_MAX_TOKENS: "20000" })).chat(MENSAJES, { json: true, maxTokens: 500 });
    expect(cuerpos[0].max_tokens).toBe(500);
  });

  it("C3 · respuesta cortada en modo JSON", async () => {
    exigeClase();
    const parcial = '{"fields": {"a": ';
    for (const [content, esperado] of [[parcial, parcial], [null, ""]] as const) {
      const { fn } = fetchSimulado(ok(content, "length"));
      const e = await capturar(gateway().chat(MENSAJES, { json: true }));
      expect(e).toBeInstanceOf(TruncatedResponseError);
      expect((e as TruncatedResponseError).partial).toBe(esperado);
      expect(fn).toHaveBeenCalledTimes(1);
    }
    fetchSimulado(ok(parcial, "length"));
    await expect(gateway().chat(MENSAJES)).resolves.toBe(parcial);
  });

  it("C11 · reintento sin temperature", async () => {
    const uno = fetchSimulado(falla(400, SIN_TEMPERATURE), ok("{}"));
    await expect(gateway().chat(MENSAJES, { json: true })).resolves.toBe("{}");
    expect(uno.fn).toHaveBeenCalledTimes(2);
    expect(uno.cuerpos[0].temperature).toBe(0);
    expect(uno.cuerpos[1]).not.toHaveProperty("temperature");
    expect(uno.cuerpos[1]).toHaveProperty("response_format");

    const otro = fetchSimulado(falla(400, "Solicitud inválida"));
    await capturar(gateway().chat(MENSAJES, { json: true }));
    expect(otro.fn).toHaveBeenCalledTimes(1);
  });

  it("C12 · OpenRouter exige cero retención y no entrenar", async () => {
    const exigencia = { data_collection: "deny", zdr: true };
    for (const gw of [gateway(), gatewayFromEnv(entorno())]) {
      const { cuerpos } = fetchSimulado(falla(400, SIN_TEMPERATURE), ok("{}"));
      await gw.chat(MENSAJES, { json: true });
      expect(cuerpos.map((c) => c.provider)).toEqual([exigencia, exigencia]);
    }
    const { cuerpos } = fetchSimulado(falla(400, SIN_TEMPERATURE), ok("{}"));
    await gateway("https://api.openai.com/v1").chat(MENSAJES, { json: true });
    expect(cuerpos).toHaveLength(2);
    for (const c of cuerpos) expect(c).not.toHaveProperty("provider");
  });

  it("C13 · sin proveedor que cumpla, falla y no se envía a otro", async () => {
    const { fn } = fetchSimulado(falla(404, "No endpoints found matching your data policy"), ok("{}"));
    const e = await capturar(gateway().chat(MENSAJES, { json: true }));
    expect(e.message).toBe("El servicio de IA respondió 404");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("C14 · el error no trae el texto del documento ni la clave", async () => {
    fetchSimulado(falla(400, "Comprador Ana Prueba, RUT 11.111.111-1, clave-de-prueba"));
    const e = await capturar(gateway().chat(MENSAJES, { json: true }));
    expect(e.message).toBe("El servicio de IA respondió 400");
    const visto = inspect(e);
    for (const secreto of ["Ana Prueba", "11.111.111-1", "clave-de-prueba"]) expect(visto).not.toContain(secreto);
  });
});

describe("tarea 108 · lectura por grupos", () => {
  it("C4 · se pide solo lo que falta y todo queda leído con IA", async () => {
    exigeClase();
    const { gw, pedidos } = gatewayDoble((_p, _m, n) => (n === 1 ? cortada(PARCIAL_A) : completo({ b: "dos", c: "tres" })));
    const { app, session } = await mundo(ABC, gw);
    const job = await procesar(app, session, "orden.txt", ORDEN);
    expect(pedidos).toEqual([["a", "b", "c"], ["b", "c"]]);
    expect(resumen(job, ["a", "b", "c"])).toEqual({ a: ai("uno"), b: ai("dos"), c: ai("tres") });
    expect(conNotaLocal(job, ["a", "b", "c"])).toEqual([]);
  });

  it("C4 · un dato ausente en una respuesta completa queda nulo con origen ai y no se vuelve a pedir", async () => {
    exigeClase();
    const { gw, pedidos } = gatewayDoble((_p, _m, n) => (n === 1 ? cortada(PARCIAL_A) : completo({ b: "dos" })));
    const { app, session } = await mundo(ABC, gw);
    const job = await procesar(app, session, "orden.txt", ORDEN);
    expect(pedidos).toHaveLength(2);
    expect(resumen(job, ["a", "b", "c"])).toEqual({ a: ai("uno"), b: ai("dos"), c: ai(null) });
  });

  it("C5 · un grupo fallido pasa solo sus datos al lector local", async () => {
    exigeClase();
    const nn = Array.from({ length: 25 }, (_, i) => String(i + 1).padStart(2, "0"));
    const keys = nn.map((n) => `d${n}`);
    const { gw, pedidos } = gatewayDoble((pedidas, _m, n) => {
      if (n === 1) return cortada("");
      if (pedidas.includes("d21")) throw new Error("El servicio de IA respondió 400");
      return completo(Object.fromEntries(pedidas.map((k) => [k, `ia-${k}`])));
    });
    const { app, session } = await mundo(nn.map((n) => texto(`d${n}`, `Dato ${n}`)), gw);
    const job = await procesar(app, session, "orden.txt", nn.map((n) => `Dato ${n}: local${n}`).join("\n"));
    const buenos = keys.slice(0, 20);
    const fallidos = keys.slice(20);
    expect(pedidos).toEqual([keys, buenos, fallidos, fallidos]);
    expect(resumen(job, buenos)).toEqual(Object.fromEntries(buenos.map((k) => [k, ai(`ia-${k}`)])));
    expect(conNotaLocal(job, buenos)).toEqual([]);
    expect(fallidos.map((k) => job.fields[k]?.origin)).toEqual(fallidos.map(() => "heuristic"));
    expect(fallidos.map((k) => job.fields[k]?.note)).toEqual(fallidos.map(() => NOTA_LOCAL));
  });

  it("C5 · un intento cortado conserva lo completo y el siguiente pide solo lo pendiente", async () => {
    exigeClase();
    const parcialB = `{"fields": {"b": ${JSON.stringify(dato("dos", "Dato B: dos"))}, "c": {"value": "tr`;
    const { gw, pedidos } = gatewayDoble((_p, _m, n) => {
      if (n === 1) return cortada(PARCIAL_A);
      if (n === 2) return cortada(parcialB);
      throw new Error("El servicio de IA respondió 400");
    });
    const { app, session } = await mundo(ABC, gw);
    const job = await procesar(app, session, "orden.txt", ORDEN);
    expect(pedidos).toEqual([["a", "b", "c"], ["b", "c"], ["c"]]);
    expect(resumen(job, ["a", "b"])).toEqual({ a: ai("uno"), b: ai("dos") });
    expect(conNotaLocal(job, ["a", "b"])).toEqual([]);
    expect(job.fields.c).toMatchObject({ origin: "heuristic", note: NOTA_LOCAL });
  });

  it("C6 · otra falla de la primera llamada no pide grupos", async () => {
    const { gw, pedidos } = gatewayDoble(() => {
      throw new Error("El servicio de IA respondió 404");
    });
    const { app, session } = await mundo(ABC, gw);
    const job = await procesar(app, session, "orden.txt", ORDEN);
    expect(pedidos).toHaveLength(1);
    for (const k of ["a", "b", "c"]) expect(job.fields[k], k).toMatchObject({ origin: "heuristic", note: NOTA_LOCAL });
  });

  it("C15 · la respuesta cortada no llega al registro", async () => {
    exigeClase();
    const registro = [vi.spyOn(console, "error").mockImplementation(() => undefined), vi.spyOn(console, "warn").mockImplementation(() => undefined)];
    const { gw, pedidos } = gatewayDoble((_p, _m, n) => (n === 1 ? cortada(PARCIAL_A) : completo({ b: "dos", c: "tres" })));
    const { app, session } = await mundo(ABC, gw);
    const job = await procesar(app, session, "orden.txt", ORDEN);
    // presencia: el camino cortado sí se recorrió
    expect(pedidos).toHaveLength(2);
    expect(job.fields.a?.value).toBe("uno");
    const visto = registro.flatMap((s) => s.mock.calls.flat()).map((x) => inspect(x, { depth: 6, breakLength: Infinity })).join("\n");
    for (const trozo of ["Dato A: uno", '"value":"uno"', PARCIAL_A]) expect(visto).not.toContain(trozo);
    expect(new TruncatedResponseError(PARCIAL_A).message).not.toContain(PARCIAL_A);
    expect(new TruncatedResponseError(PARCIAL_A).message).not.toContain("Dato A");
  });

  it("C16 · sin clave, el lector local como hoy", async () => {
    const fn = vi.fn();
    vi.stubGlobal("fetch", fn);
    const gw = gatewayFromEnv({ LLM_MODEL: "modelo-prueba" } as unknown as NodeJS.ProcessEnv);
    expect(gw.configured).toBe(false);
    const { app, session } = await mundo([{ ...PRECIO, aliases: ["Precio"] }], gw);
    const job = await procesar(app, session, "orden.txt", PRECIO_ESCRITO);
    expect(fn).not.toHaveBeenCalled();
    expect(job.fields.precio?.origin).toBe("heuristic");
    expect(job.fields.precio?.note).not.toBe(NOTA_LOCAL);
  });
});

describe("tarea 108 · documentos largos", () => {
  it("C7 · un documento largo va entero por partes", () => {
    const corto = "z".repeat(59_000);
    const docs: SourceDoc[] = [
      { fileId: "f1", name: "largo.txt", text: LARGO },
      { fileId: "f2", name: "corto.txt", text: corto },
    ];
    expect(LARGO).toHaveLength(120_000);
    const plantilla: OutputTemplate = { id: "doc", name: "Documento", description: "Prueba", category: "Pruebas", mode: "dynamic", review: "required" };
    const armados = {
      lectura: extractionMessages({ fields: [PRECIO], docs, vision: [], documentTypes: [] }),
      borrador: draftMessages({ template: plantilla, docs, vision: [], params: {}, extracted: {} }),
    };
    for (const [nombre, mensajes] of Object.entries(armados)) {
      const mensaje = contenidoDe(mensajes);
      expect(mensaje, nombre).not.toContain("texto truncado");
      const todos = bloques(mensaje);
      const largos = todos.filter((b) => b.atributos.includes('nombre="largo.txt"'));
      expect(largos.length, nombre).toBeGreaterThanOrEqual(2);
      expect(largos.map((b) => /parte="([^"]*)"/.exec(b.atributos)?.[1]), nombre).toEqual(largos.map((_, i) => `${i + 1} de ${largos.length}`));
      expect(Math.max(...largos.map((b) => b.contenido.length)), nombre).toBeLessThanOrEqual(MAX_PARTE);
      expect(largos.map((b) => b.contenido).join("") === LARGO, `${nombre}: las partes reconstruyen el texto`).toBe(true);
      // S5: con saltos de línea disponibles, ninguna parte corta una línea
      for (let i = 0; i + 1 < largos.length; i++) expect(largos[i].contenido.endsWith("\n") || largos[i + 1].contenido.startsWith("\n"), nombre).toBe(true);
      const cortos = todos.filter((b) => b.atributos.includes('nombre="corto.txt"'));
      expect(cortos, nombre).toHaveLength(1);
      expect(cortos[0].atributos).not.toContain("parte=");
      expect(cortos[0].contenido === corto, nombre).toBe(true);
    }
  });

  it("C8 · la lectura encuentra el dato al final de un documento largo", async () => {
    const { gw } = gatewayDoble((_p, mensaje) =>
      JSON.stringify({ fields: { precio: mensaje.includes(PRECIO_ESCRITO) ? dato("2.400,00", PRECIO_ESCRITO, "largo.txt") : dato(null, null, "largo.txt") } }),
    );
    const { app, session } = await mundo([PRECIO], gw);
    const job = await procesar(app, session, "largo.txt", LARGO);
    expect(job.fields.precio?.origin).toBe("ai");
    expect(job.fields.precio?.value).not.toBeNull();
  });
});

/** Gateway doble de cotejo: «ve» solo lo que trae su mensaje. La lectura inicial va sin datos */
function gatewayCotejo(fallaEn?: number) {
  const llamadas: Array<{ pedidas: string[]; mensaje: string }> = [];
  const VISTOS: Record<string, [string, string]> = { precio: [PRECIO_ESCRITO, "2.400,00 UF"], "cliente.rut": ["RUT 11.111.111-1", "11.111.111-1"] };
  const chat = vi.fn(async (messages: ChatMessage[], opts?: ChatOptions) => {
    const mensaje = contenidoDe(messages);
    if (mensaje.includes("Datos a encontrar:")) return '{"fields": {}}';
    if (!opts?.json) return "Correo de prueba.";
    const pedidas = claves(mensaje, "Datos a buscar");
    llamadas.push({ pedidas, mensaje });
    if (llamadas.length === fallaEn) throw new Error("El servicio de IA respondió 400");
    return JSON.stringify({ items: Object.fromEntries(pedidas.map((k) => [k, { found: mensaje.includes(VISTOS[k][0]) ? VISTOS[k][1] : null, quote: null }])) });
  });
  return { gw: { provider: "prueba", configured: true, chat } as LlmGateway, llamadas };
}

async function cotejar(fields: FieldDef[], aprobados: Record<string, string>, documento: string, gw: LlmGateway) {
  const { app, session } = await mundo(fields, gw);
  const leido = await procesar(app, session, "orden.txt", "Ficha inventada.");
  const job = await app.reviewFields(session, leido.id, Object.fromEntries(Object.entries(aprobados).map(([k, value]) => [k, { value }])));
  for (const [k, v] of Object.entries(aprobados)) expect(job.fields[k]?.value).toBe(v);
  const r = await app.compare(session, job.id, "vb", { name: "borrador.txt", data: Buffer.from(documento) });
  return Object.fromEntries(r.items.map((i) => [i.key, i.status]));
}

const largosDe = (mensaje: string) => bloques(mensaje).map((b) => b.contenido.length);

describe("tarea 108 · cotejo por partes", () => {
  it("C9 · el cotejo mira todas las partes", async () => {
    const { gw, llamadas } = gatewayCotejo();
    const estados = await cotejar([PRECIO], { precio: "2400" }, LARGO, gw);
    expect(llamadas.length).toBeGreaterThanOrEqual(2);
    for (const l of llamadas) expect(largosDe(l.mensaje).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(MAX_PARTE);
    expect(estados).toEqual({ precio: "match" });
  });

  it("C9 · si la llamada de una parte falla, coteja el lector local sobre el texto completo", async () => {
    const { gw, llamadas } = gatewayCotejo(2);
    const estados = await cotejar([PRECIO], { precio: "2400" }, LARGO, gw);
    expect(llamadas.length).toBe(2);
    expect(estados).toEqual({ precio: "match" });
  });

  it("C10 · lo no encontrado en ninguna parte queda para revisar", async () => {
    const { gw, llamadas } = gatewayCotejo();
    const documento = "RUT 11.111.111-1\n" + relleno(1199) + "y".repeat(120_000 - 17 - 119_900);
    expect(documento).toHaveLength(120_000);
    const estados = await cotejar([RUT, PRECIO], { "cliente.rut": "11.111.111-1", precio: "2400" }, documento, gw);
    expect(llamadas.length).toBeGreaterThanOrEqual(2);
    expect(llamadas[0].pedidas).toEqual(["cliente.rut", "precio"]);
    for (const l of llamadas.slice(1)) expect(l.pedidas).toEqual(["precio"]);
    expect(estados).toEqual({ "cliente.rut": "match", precio: "unreadable" });
  });
});
