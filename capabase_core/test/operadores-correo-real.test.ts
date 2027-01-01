/**
 * Tarea 63 · RF-14: con un proveedor de correo real (`brevo` o `webhook`) el enlace de alta de un operador viaja solo
 * dentro del correo. El motor arma el adaptador desde las variables; `fetch` es un doble (nunca red), la base es
 * `MemoryStore` y todos los datos son inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { format } from "node:util";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { listTokens } from "../src/auth/tokens";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";
import { correoCon } from "./ayudantes/correos";

const APP_URL = "https://app.example.com";
const MARCA_ENLACE = "plataforma/alta?t=";
const URL_BREVO = "https://api.brevo.com/v3/smtp/email";
const URL_WEBHOOK = "https://webhook.ejemplo.test/correo";
const OPERADORA = "op@example.com";
const INVITADO = "otro@example.com";

const ENV_COMUN = { CAPABASE_APP_URL: APP_URL, CAPABASE_OPERADOR_EMAIL: OPERADORA, CAPABASE_OPERADOR_IPS: "" };
const ENV_BREVO = { CORREO_PROVEEDOR: "brevo", BREVO_API_KEY: "clave-falsa-de-prueba", CORREO_REMITENTE: "avisos@ejemplo.test" };
const ENV_WEBHOOK = { CORREO_PROVEEDOR: "webhook", CORREO_WEBHOOK_URL: URL_WEBHOOK, CORREO_WEBHOOK_SECRETO: "firma-falsa-de-prueba" };

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

type Envio = { url: string; cuerpo: Record<string, unknown> };
let envios: Envio[] = [];
let registro: string[] = [];
let errores: string[] = [];
let dirs: string[] = [];

function dobleFetch(responder: () => Response | Promise<Response>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: unknown, init: RequestInit = {}) => {
      envios.push({ url: String(url), cuerpo: JSON.parse(String(init.body)) as Record<string, unknown> });
      return responder();
    }),
  );
}
const responde = (status: number) => () => new Response("{}", { status, headers: { "Content-Type": "application/json" } });

function vaciar() {
  envios.length = 0;
  registro.length = 0;
  errores.length = 0;
}

async function motor(variables: Record<string, string>): Promise<Capabase> {
  for (const [nombre, valor] of Object.entries({ ...ENV_COMUN, ...variables })) vi.stubEnv(nombre, valor);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "oper-real-"));
  dirs.push(dir);
  return new Capabase({ pack, dataDir: dir, store: new MemoryStore(), storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s" });
}

/** El texto plano del correo enviado: `textContent` en Brevo, `texto` en el webhook */
const textoDe = (e: Envio) => String(e.cuerpo.textContent ?? e.cuerpo.texto ?? "");
const paraDe = (e: Envio) => (e.cuerpo.to as Array<{ email: string }> | undefined)?.[0]?.email ?? e.cuerpo.para;

/** El asunto del correo enviado: `subject` en Brevo, `asunto` en el webhook */
const asuntoDe = (e: Envio) => String(e.cuerpo.subject ?? e.cuerpo.asunto ?? "");
const ASUNTO_ALTA = "Tu acceso a la consola de Producto Prueba";
/** La petición del correo de alta a `para`, buscada por asunto y destinatario del cuerpo, no por posición (RO-99) */
const altaA = (para: string) => correoCon(envios.map((e) => ({ para: String(paraDe(e)), asunto: asuntoDe(e), envio: e })), { asunto: ASUNTO_ALTA, para }).envio;

/** El token del enlace que viaja en el correo; falla si el enlace no está */
function tokenDe(e: Envio): string {
  const token = /https:\/\/app\.example\.com\/plataforma\/alta\?t=([A-Za-z0-9_-]+)/.exec(textoDe(e))?.[1];
  expect(token, "el correo lleva el enlace de alta").toBeTruthy();
  return token!;
}

function sinEnlace(textos: string[], token: string) {
  expect(textos.filter((l) => l.includes(MARCA_ENLACE) || l.includes(token))).toEqual([]);
}

/** El registro de la consola sí se está midiendo (gemelo de presencia de las aserciones de ausencia) */
function controlDelRegistro() {
  console.warn("control de la prueba");
  expect(registro).toContain("control de la prueba");
}

const coleccion = (app: Capabase, nombre: string) => app.store.collection(nombre).find();
const guardado = async (app: Capabase, nombres: string[]) => JSON.stringify(await Promise.all(nombres.map((n) => coleccion(app, n))));

/** El motor con Brevo, la operadora con sesión y los registros vaciados */
async function mundoConSesion() {
  dobleFetch(responde(201));
  const app = await motor(ENV_BREVO);
  const h = createHandlers(app);
  const { cookie } = await entrarComoOperador(app, h, { email: OPERADORA, nombre: "Olga Prueba" });
  vaciar();
  const invitar = (email: string) =>
    h.POST(
      new Request("http://localhost/api/plataforma/operators", {
        method: "POST",
        headers: { cookie, "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      }),
      { params: Promise.resolve({ path: ["plataforma", "operators"] }) },
    );
  return { app, invitar };
}

beforeEach(() => {
  vaciar();
  for (const nivel of ["log", "info", "warn", "error", "debug"] as const) {
    vi.spyOn(console, nivel).mockImplementation((...args: unknown[]) => {
      const linea = format(...args);
      registro.push(linea);
      if (nivel === "error") errores.push(linea);
    });
  }
});
afterEach(async () => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await Promise.all(dirs.map((d) => fs.rm(d, { recursive: true, force: true })));
  dirs = [];
});

describe("RF-14 · el enlace de alta con un proveedor de correo real", () => {
  it("C1 · con Brevo el enlace del arranque va en el correo y no en el log", async () => {
    dobleFetch(responde(201));
    const app = await motor(ENV_BREVO);
    await app.whenReady();

    expect(app.correo.proveedor).toBe("brevo");
    expect(envios).toHaveLength(1);
    const envio = altaA(OPERADORA);
    expect(envio.url).toBe(URL_BREVO);
    expect(paraDe(envio)).toBe(OPERADORA);
    const token = tokenDe(envio);
    expect(String(envio.cuerpo.textContent)).toContain(`${APP_URL}/${MARCA_ENLACE}${token}`);
    sinEnlace(registro, token);
    expect(await coleccion(app, "tokens")).toEqual([
      expect.objectContaining({ tipo: "alta_operador", email: OPERADORA, hash: createHash("sha256").update(token).digest("hex") }),
    ]);
    expect(await guardado(app, ["tokens", "avisos"])).not.toContain(token);
    controlDelRegistro();
  });

  it("C2 · con webhook el enlace del arranque va en el correo y no en el log", async () => {
    dobleFetch(responde(200));
    const app = await motor(ENV_WEBHOOK);
    await app.whenReady();

    expect(app.correo.proveedor).toBe("webhook");
    expect(envios).toHaveLength(1);
    const envio = altaA(OPERADORA);
    expect(envio.url).toBe(URL_WEBHOOK);
    expect(envio.cuerpo.para).toBe(OPERADORA);
    const token = tokenDe(envio);
    expect(String(envio.cuerpo.texto)).toContain(`${APP_URL}/${MARCA_ENLACE}${token}`);
    sinEnlace(registro, token);
    controlDelRegistro();
  });

  it("C3 · con Brevo la invitación no devuelve ni registra el enlace", async () => {
    const { app, invitar } = await mundoConSesion();
    const res = await invitar(INVITADO);

    expect(res.status).toBe(201);
    expect(await res.json()).toStrictEqual({ ok: true, email: INVITADO });
    expect(envios).toHaveLength(1);
    const envio = altaA(INVITADO);
    expect(envio.url).toBe(URL_BREVO);
    expect(paraDe(envio)).toBe(INVITADO);
    const token = tokenDe(envio);
    sinEnlace(registro, token);
    expect(await coleccion(app, "bitacora_plataforma")).toEqual([expect.objectContaining({ accion: "invitar-operador" })]);
    const datos = await guardado(app, ["tokens", "avisos", "bitacora_plataforma"]);
    expect(datos).toContain(INVITADO);
    expect(datos).not.toContain(token);
    expect(datos).not.toContain(MARCA_ENLACE);
    controlDelRegistro();
  });

  it("C4 · con Brevo caído la invitación responde 502 sin el enlace en el log", async () => {
    const { app, invitar } = await mundoConSesion();
    expect((await invitar(INVITADO)).status).toBe(201);
    dobleFetch(responde(500));
    vaciar();

    const res = await invitar(INVITADO);
    expect(res.status).toBe(502);
    const cuerpo = await res.text();
    expect(JSON.parse(cuerpo)).toStrictEqual({ error: "No pudimos enviar el correo de acceso. Vuelve a intentar en unos minutos." });
    expect(envios).toHaveLength(1);
    const token = tokenDe(altaA(INVITADO));
    expect(errores).toHaveLength(1);
    expect(errores[0]).toContain("no se pudo enviar el correo de alta de operador (brevo): Brevo respondió 500");
    sinEnlace([...registro, cuerpo], token);
    expect(await listTokens(app.store, { tipo: "alta_operador", email: INVITADO })).toEqual([]);
    expect(await coleccion(app, "bitacora_plataforma")).toEqual([expect.objectContaining({ accion: "invitar-operador" })]);
  });

  it("C5 · con Brevo sin red el arranque sigue y el log no trae el enlace", async () => {
    dobleFetch(() => Promise.reject(new TypeError("fetch failed")));
    const app = await motor(ENV_BREVO);

    await expect(app.whenReady()).resolves.toBeUndefined();
    expect(envios).toHaveLength(1);
    const token = tokenDe(altaA(OPERADORA));
    expect(errores.filter((l) => l.includes("no se pudo enviar el correo de alta de operador (brevo): Brevo no respondió (error de red)"))).toHaveLength(1);
    sinEnlace(registro, token);
    expect(await listTokens(app.store, { tipo: "alta_operador", email: OPERADORA })).toEqual([]);
  });
});
