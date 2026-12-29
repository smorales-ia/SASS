/**
 * RF-26 · adaptador de correo (consola, brevo, webhook), `htmlCorreo` y `botonCorreo`. Datos inventados, sin red:
 * `fetch` es un doble. C17 es un comando (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import { inspect } from "node:util";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "../src/server";
import { botonCorreo, correoFromEnv, htmlCorreo } from "../src/avisos/correo";
import type { Pack } from "../src/types";

const ENLACE = "https://app.ejemplo.test/verificar?token=zzfalso";
const MENSAJE = {
  para: "persona.prueba@ejemplo.test",
  asunto: "Confirma tu correo",
  texto: `Usa este enlace: ${ENLACE}`,
  html: `<p>Usa este enlace: ${ENLACE}</p>`,
};
const ENV_BREVO = { CORREO_PROVEEDOR: "brevo", BREVO_API_KEY: "clave-falsa-de-prueba", CORREO_REMITENTE: "avisos@ejemplo.test" };
const ENV_WEBHOOK = {
  CORREO_PROVEEDOR: "webhook",
  CORREO_WEBHOOK_URL: "https://webhook.ejemplo.test/correo",
  CORREO_WEBHOOK_SECRETO: "firma-falsa-de-prueba",
};

type Llamada = { url: string; init: RequestInit };
let llamadas: Llamada[] = [];

function dobleFetch(responder: () => Response | Promise<Response>) {
  llamadas = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: unknown, init: RequestInit = {}) => {
      llamadas.push({ url: String(url), init });
      return responder();
    }),
  );
}

const cabecera = (init: RequestInit, nombre: string) => new Headers(init.headers as HeadersInit).get(nombre);
const cuerpoDe = (init: RequestInit) => String(init.body);

beforeEach(() => {
  llamadas = [];
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("RF-26 · adaptador de correo", () => {
  it("C1 · sin proveedor, consola por omisión", () => {
    expect(correoFromEnv({}).proveedor).toBe("consola");
    expect(correoFromEnv({ CORREO_PROVEEDOR: "" }).proveedor).toBe("consola");
  });

  it("C2 · elige brevo o webhook por variables", () => {
    expect(correoFromEnv(ENV_BREVO).proveedor).toBe("brevo");
    expect(correoFromEnv(ENV_WEBHOOK).proveedor).toBe("webhook");
  });

  it("C3 · proveedor incompleto o desconocido cae en consola", () => {
    const { BREVO_API_KEY: _k, ...sinClave } = ENV_BREVO;
    const { CORREO_REMITENTE: _r, ...sinRemitente } = ENV_BREVO;
    const { CORREO_WEBHOOK_SECRETO: _s, ...sinSecreto } = ENV_WEBHOOK;
    for (const env of [sinClave, sinRemitente, sinSecreto, { CORREO_PROVEEDOR: "otro" }]) {
      expect(() => correoFromEnv(env)).not.toThrow();
      expect(correoFromEnv(env).proveedor).toBe("consola");
    }
  });

  it("C4 · consola no envía y deja una línea sin datos sensibles", async () => {
    dobleFetch(() => new Response("{}", { status: 200 }));
    const espias = [vi.spyOn(console, "log"), vi.spyOn(console, "info"), vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
    for (const e of espias) e.mockImplementation(() => undefined);
    const correo = correoFromEnv({});
    await expect(correo.enviar(MENSAJE)).resolves.toBeUndefined();
    expect(llamadas).toHaveLength(0);
    const todas = espias.flatMap((e) => e.mock.calls);
    expect(todas).toHaveLength(1);
    const texto = todas[0].map((a) => String(a)).join(" ");
    expect(texto).not.toContain("persona.prueba@ejemplo.test");
    expect(texto).not.toContain("zzfalso");
    expect(texto).not.toContain("https://app.ejemplo.test/verificar");
  });

  it("C5 · brevo llama a la API de Brevo con clave y remitente", async () => {
    dobleFetch(() => new Response("{}", { status: 201 }));
    const correo = correoFromEnv(ENV_BREVO);
    await correo.enviar(MENSAJE);
    expect(llamadas).toHaveLength(1);
    const { url, init } = llamadas[0];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(init.method).toBe("POST");
    expect(cabecera(init, "api-key")).toBe("clave-falsa-de-prueba");
    expect(cabecera(init, "content-type")).toMatch(/^application\/json/);
    const cuerpo = JSON.parse(cuerpoDe(init));
    expect(cuerpo.sender.email).toBe("avisos@ejemplo.test");
    expect(cuerpo.to).toHaveLength(1);
    expect(cuerpo.to[0].email).toBe("persona.prueba@ejemplo.test");
    expect(cuerpo.subject).toBe("Confirma tu correo");
    expect(cuerpo.textContent).toBe(MENSAJE.texto);
    expect(cuerpo.htmlContent).toBe(MENSAJE.html);
  });

  it("C6 · brevo con error rechaza con el status y sin datos", async () => {
    dobleFetch(() => new Response('{"message":"detalle-del-proveedor"}', { status: 400 }));
    const correo = correoFromEnv(ENV_BREVO);
    const err = await correo.enviar(MENSAJE).then(
      () => null,
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(Error);
    const msg = (err as Error).message;
    expect(msg).toContain("respondió 400");
    expect(msg).not.toContain("clave-falsa-de-prueba");
    expect(msg).not.toContain("persona.prueba@ejemplo.test");
    expect(msg).not.toContain("detalle-del-proveedor");
  });

  it("C7 · brevo sin red rechaza sin la clave", async () => {
    llamadas = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    );
    const correo = correoFromEnv(ENV_BREVO);
    const err = await correo.enviar(MENSAJE).then(
      () => null,
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(Error);
    const msg = (err as Error).message;
    expect(msg).not.toContain("clave-falsa-de-prueba");
    expect(msg).not.toContain("persona.prueba@ejemplo.test");
  });

  it("C8 · webhook envía JSON firmado con HMAC-SHA256", async () => {
    dobleFetch(() => new Response("{}", { status: 200 }));
    const correo = correoFromEnv(ENV_WEBHOOK);
    await correo.enviar(MENSAJE);
    expect(llamadas).toHaveLength(1);
    const { url, init } = llamadas[0];
    expect(url).toBe("https://webhook.ejemplo.test/correo");
    expect(init.method).toBe("POST");
    expect(cabecera(init, "content-type")).toMatch(/^application\/json/);
    const cuerpo = cuerpoDe(init);
    const dato = JSON.parse(cuerpo);
    expect({ para: dato.para, asunto: dato.asunto, texto: dato.texto, html: dato.html }).toEqual(MENSAJE);
    expect(cabecera(init, "X-Capabase-Firma")).toBe(createHmac("sha256", "firma-falsa-de-prueba").update(cuerpo).digest("hex"));
  });

  it("C9 · webhook con error rechaza con el status y sin el secreto", async () => {
    dobleFetch(() => new Response("{}", { status: 500 }));
    const correo = correoFromEnv(ENV_WEBHOOK);
    const err = await correo.enviar(MENSAJE).then(
      () => null,
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(Error);
    const msg = (err as Error).message;
    expect(msg).toContain("respondió 500");
    expect(msg).not.toContain("firma-falsa-de-prueba");
    expect(msg).not.toContain("persona.prueba@ejemplo.test");
  });

  it("C10 · imprimir el adaptador no muestra la clave ni el secreto", () => {
    for (const env of [ENV_BREVO, ENV_WEBHOOK]) {
      const correo = correoFromEnv(env);
      for (const texto of [JSON.stringify(correo), inspect(correo), inspect(correo, { depth: null })]) {
        expect(texto).not.toContain("clave-falsa-de-prueba");
        expect(texto).not.toContain("firma-falsa-de-prueba");
      }
    }
    // gemelo de presencia: sí son adaptadores reales de esos proveedores
    expect(correoFromEnv(ENV_BREVO).proveedor).toBe("brevo");
    expect(correoFromEnv(ENV_WEBHOOK).proveedor).toBe("webhook");
  });
});

describe("RF-26 · HTML mínimo y botón", () => {
  const boton = { texto: "Confirmar mi correo", enlace: "https://app.ejemplo.test/acceso/verificar?t=zzfalso&origen=correo" };
  const cuenta = (html: string, texto: string) => html.split(texto).length - 1;

  it("C11 · HTML con producto, asunto, párrafos y un botón", () => {
    const html = htmlCorreo("Confirma tu correo", "Hola Persona Prueba.\nVence en 24 horas.", boton, "Producto Prueba");
    expect(typeof html).toBe("string");
    expect(html).toContain("Producto Prueba");
    expect(html).toContain("Confirma tu correo");
    expect(html).toContain("<p>Hola Persona Prueba.</p>");
    expect(html).toContain("<p>Vence en 24 horas.</p>");
    expect(cuenta(html, "<a ")).toBe(1);
    expect(html).toContain('href="https://app.ejemplo.test/acceso/verificar?t=zzfalso&amp;origen=correo"');
    expect(html).toMatch(/<a [^>]*>\s*Confirmar mi correo\s*<\/a>/);
  });

  it("C12 · sin imágenes remotas, recursos externos ni seguimiento", () => {
    const con = htmlCorreo("Confirma tu correo", "Hola Persona Prueba.\nVence en 24 horas.", boton, "Producto Prueba");
    const sin = htmlCorreo("Tu contraseña cambió", "Sin enlace.", undefined, "Producto Prueba");
    for (const html of [con, sin]) {
      for (const prohibido of ["<img", "<script", "<link", "<iframe", "url(", "src="]) {
        expect(html.toLowerCase()).not.toContain(prohibido);
      }
    }
    const urls = (html: string) => html.match(/https?:\/\/[^\s"'<>]+/g) ?? [];
    expect(urls(con).length).toBeGreaterThan(0);
    for (const u of urls(con)) expect(u.startsWith("https://app.ejemplo.test/acceso/verificar")).toBe(true);
    expect(urls(sin)).toEqual([]);
    expect(sin).not.toContain("<a ");
  });

  it("C13 · el texto recibido y el producto se escapan", () => {
    const asunto = "Asunto <marca-a>";
    const cuerpo = 'Empresa <img src="https://x.ejemplo.test/p.png"> & Cía';
    const producto = "Producto <marca-c>";
    const con = htmlCorreo(asunto, cuerpo, { texto: "Abrir <marca-b>", enlace: "https://app.ejemplo.test/inicio" }, producto);
    const sin = htmlCorreo(asunto, cuerpo, undefined, producto);
    for (const esperado of ["Asunto &lt;marca-a&gt;", "&lt;img", "&amp; Cía", "Abrir &lt;marca-b&gt;", "Producto &lt;marca-c&gt;"]) {
      expect(con).toContain(esperado);
    }
    expect(sin).toContain("Producto &lt;marca-c&gt;");
    for (const html of [con, sin]) {
      expect(html).not.toContain("<img");
      expect(html).not.toContain("<marca-");
    }
  });

  it("C15 · texto del botón de cada evento", () => {
    const enlace = "https://app.ejemplo.test/x";
    const esperado: Record<string, string> = {
      verificar_correo: "Confirmar mi correo",
      recuperar_contrasena: "Crear contraseña nueva",
      invitacion: "Aceptar invitación",
      alta_operador: "Crear mi acceso",
      prueba_terminada: "Abrir Producto Prueba",
      pago_fallido: "Abrir Producto Prueba",
    };
    for (const [evento, texto] of Object.entries(esperado)) {
      const b = botonCorreo(evento, enlace, "Producto Prueba");
      expect(b).toEqual({ texto, enlace });
      expect(b!.texto).not.toContain("!");
      expect(b!.texto).not.toContain("¡");
    }
  });

  it("C16 · sin enlace no hay botón y sí el producto", () => {
    const producto = "Producto Prueba";
    const botones = [botonCorreo("contrasena_cambiada", undefined, producto), botonCorreo("verificar_correo", "", producto), botonCorreo("pago_recibido", undefined, producto)];
    expect(botones).toEqual([undefined, undefined, undefined]);
    for (const b of botones) {
      const html = htmlCorreo("Asunto Prueba", "Cuerpo Prueba.", b, producto);
      expect(html).not.toContain("<a ");
      expect(html).toContain("Producto Prueba");
    }
  });
});

describe("RF-26 · el motor", () => {
  const pack: Pack = {
    id: "demo",
    name: "Demo",
    branding: { productName: "Demo", jobNoun: { singular: "documento", plural: "documentos" } },
    documentTypes: [],
    fields: [],
    templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
  };

  it("C14 · el motor arranca sin proveedor de correo y acepta uno inyectado", async () => {
    vi.stubEnv("CORREO_PROVEEDOR", "");
    const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "correo-"));
    const base = { pack, dataDir, store: new MemoryStore(), storage: new LocalStorage(path.join(dataDir, "f")), gateway: new LocalGateway(), secret: "s", demo: false as const };
    const app = new Capabase(base);
    await expect(app.whenReady()).resolves.toBeUndefined();
    expect(app.correo.proveedor).toBe("consola");
    const doble = { proveedor: "consola" as const, enviar: vi.fn(async () => undefined) };
    const app2 = new Capabase({ ...base, store: new MemoryStore(), correo: doble });
    await app2.whenReady();
    expect(app2.correo).toBe(doble);
  });
});

// ───────────── #66 RF-70 · copia, respuesta, nombre del remitente y cadena ─────────────
const COMPLETO = {
  ...MENSAJE,
  para: "mesa@mutuaria.test",
  cc: "editora@prueba.test",
  responderA: "editora@prueba.test",
  nombreRemitente: "Estudio Prueba",
  cabeceras: { "In-Reply-To": "<vb-1@mutuaria.test>", References: "<vb-1@mutuaria.test>" },
};

describe("#66 RF-70 · adaptador de correo", () => {
  it("C17 · brevo con copia, respuesta, nombre y cadena", async () => {
    dobleFetch(() => new Response("{}", { status: 201 }));
    await correoFromEnv(ENV_BREVO).enviar(COMPLETO);
    expect(llamadas).toHaveLength(1);
    expect(llamadas[0].url).toBe("https://api.brevo.com/v3/smtp/email");
    const cuerpo = JSON.parse(cuerpoDe(llamadas[0].init));
    expect(cuerpo.sender).toEqual({ email: "avisos@ejemplo.test", name: "Estudio Prueba" });
    expect(cuerpo.cc).toEqual([{ email: "editora@prueba.test" }]);
    expect(cuerpo.replyTo).toEqual({ email: "editora@prueba.test" });
    expect(cuerpo.headers).toEqual(COMPLETO.cabeceras);
  });

  it("C18 · brevo sin campos nuevos envía lo de siempre", async () => {
    dobleFetch(() => new Response("{}", { status: 201 }));
    await correoFromEnv(ENV_BREVO).enviar(MENSAJE);
    expect(llamadas).toHaveLength(1);
    const cuerpo = JSON.parse(cuerpoDe(llamadas[0].init));
    for (const clave of ["cc", "replyTo", "headers"]) expect(cuerpo).not.toHaveProperty(clave);
    expect(cuerpo.sender).toStrictEqual({ email: "avisos@ejemplo.test" });
  });

  it("C19 · webhook con copia, respuesta, nombre y cadena", async () => {
    dobleFetch(() => new Response("{}", { status: 200 }));
    await correoFromEnv(ENV_WEBHOOK).enviar(COMPLETO);
    expect(llamadas).toHaveLength(1);
    const cuerpo = cuerpoDe(llamadas[0].init);
    expect(JSON.parse(cuerpo)).toMatchObject({
      para: "mesa@mutuaria.test",
      cc: "editora@prueba.test",
      responderA: "editora@prueba.test",
      nombreRemitente: "Estudio Prueba",
      cabeceras: COMPLETO.cabeceras,
    });
    expect(cabecera(llamadas[0].init, "X-Capabase-Firma")).toBe(createHmac("sha256", "firma-falsa-de-prueba").update(cuerpo).digest("hex"));
  });

  it("C20 · consola sin direcciones completas", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    await correoFromEnv({}).enviar(COMPLETO);
    expect(info).toHaveBeenCalledTimes(1);
    const linea = info.mock.calls[0].map((a) => String(a)).join(" ");
    expect(linea).not.toContain("editora@prueba.test");
    expect(linea).not.toContain("mesa@mutuaria.test");
  });
});

describe("RF-81 · adaptador de correo con adjuntos", () => {
  const CONTENIDO = "contenido de prueba";
  const EN_BASE64 = "Y29udGVuaWRvIGRlIHBydWViYQ==";
  const CON_ADJUNTO = { ...MENSAJE, adjuntos: [{ nombre: "Documento Prueba.docx", contenido: Buffer.from(CONTENIDO) }] };

  it("RF-81 · C15 · brevo con adjunto", async () => {
    dobleFetch(() => new Response("{}", { status: 201 }));
    const correo = correoFromEnv(ENV_BREVO);
    await correo.enviar(CON_ADJUNTO);
    await correo.enviar(MENSAJE);
    expect(llamadas).toHaveLength(2);
    expect(llamadas[0]!.url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(JSON.parse(cuerpoDe(llamadas[0]!.init)).attachment).toEqual([{ name: "Documento Prueba.docx", content: EN_BASE64 }]);
    expect(JSON.parse(cuerpoDe(llamadas[1]!.init))).not.toHaveProperty("attachment");
  });

  it("RF-81 · C16 · webhook con adjunto", async () => {
    dobleFetch(() => new Response("{}", { status: 200 }));
    await correoFromEnv(ENV_WEBHOOK).enviar(CON_ADJUNTO);
    expect(llamadas).toHaveLength(1);
    const { init } = llamadas[0]!;
    expect(JSON.parse(cuerpoDe(init)).adjuntos).toEqual([{ nombre: "Documento Prueba.docx", contenido: EN_BASE64 }]);
    expect(cabecera(init, "X-Capabase-Firma")).toBe(createHmac("sha256", ENV_WEBHOOK.CORREO_WEBHOOK_SECRETO).update(cuerpoDe(init)).digest("hex"));
  });

  it("RF-81 · C17 · consola sin el contenido del adjunto", async () => {
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    await correoFromEnv({}).enviar(CON_ADJUNTO);
    expect(info).toHaveBeenCalledTimes(1);
    const linea = inspect(info.mock.calls[0], { depth: 5 });
    expect(linea).toContain("Confirma tu correo");
    expect(linea).not.toContain(CONTENIDO);
    expect(linea).not.toContain(EN_BASE64);
  });
});
