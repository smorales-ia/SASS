/**
 * Adaptador de correo (Spec RF-26 · RN-09). Se elige por variables, como el almacenamiento: `CORREO_PROVEEDOR`
 * `consola` (por omisión: no envía y deja una línea en el log), `brevo` (`BREVO_API_KEY`, `CORREO_REMITENTE`) o
 * `webhook` (`CORREO_WEBHOOK_URL`, `CORREO_WEBHOOK_SECRETO`). Un proveedor sin sus variables, o uno desconocido, cae en
 * `consola` sin impedir el arranque. Sin dependencias: `fetch` y `node:crypto`.
 *
 * También arma el HTML mínimo de todo correo (`htmlCorreo`) y es el único lugar de los textos de sus botones
 * (`botonCorreo`, respuestas INT-1 · P6 y RF-26 · P1).
 */
import { createHmac } from "node:crypto";

export type ProveedorCorreo = "consola" | "brevo" | "webhook";

export interface MensajeCorreo {
  para: string;
  asunto: string;
  texto: string;
  html: string;
  /** Copia (#66 RF-70) */
  cc?: string;
  /** A dónde va la respuesta de quien lo recibe (#66 RF-70) */
  responderA?: string;
  /** Nombre visible del remitente; la dirección sigue siendo la configurada (#66 RF-70) */
  nombreRemitente?: string;
  /** Cabeceras extra, p. ej. `In-Reply-To` y `References` para seguir una cadena (#66 RF-70) */
  cabeceras?: Record<string, string>;
  /** Archivos adjuntos (#67 RF-81): su nombre y sus bytes. La consola nunca imprime su contenido */
  adjuntos?: AdjuntoCorreo[];
}

/** Un archivo adjunto de un correo (#67 RF-81) */
export interface AdjuntoCorreo {
  nombre: string;
  contenido: Buffer;
}

/** Los adjuntos en base64 con las claves de cada proveedor; `undefined` sin adjuntos (el cuerpo sale igual que antes) */
function adjuntosEn<K extends string, C extends string>(m: MensajeCorreo, claveNombre: K, claveContenido: C): Array<Record<K | C, string>> | undefined {
  if (!m.adjuntos?.length) return undefined;
  return m.adjuntos.map((a) => ({ [claveNombre]: a.nombre, [claveContenido]: Buffer.from(a.contenido).toString("base64") }) as Record<K | C, string>);
}

/** Los campos opcionales que vienen en el mensaje, sin claves vacías: un mensaje sin ellos sale igual que antes */
function extras(m: MensajeCorreo): Pick<MensajeCorreo, "cc" | "responderA" | "nombreRemitente" | "cabeceras"> {
  return {
    ...(m.cc ? { cc: m.cc } : {}),
    ...(m.responderA ? { responderA: m.responderA } : {}),
    ...(m.nombreRemitente ? { nombreRemitente: m.nombreRemitente } : {}),
    ...(m.cabeceras && Object.keys(m.cabeceras).length ? { cabeceras: m.cabeceras } : {}),
  };
}

export interface Correo {
  /** Cuál quedó elegido (RF-14 lo lee para decidir si devuelve el enlace) */
  readonly proveedor: ProveedorCorreo;
  /** Se cumple si el envío salió; rechaza con un `Error` (con el status, sin la clave ni el destinatario) si no */
  enviar(m: MensajeCorreo): Promise<void>;
}

type Env = Record<string, string | undefined>;

const BREVO_URL = "https://api.brevo.com/v3/smtp/email";
/** Tiempo máximo de un envío: un proveedor que no responde no deja esperando a quien emite */
const TIEMPO_MAX_MS = 15_000;

export function correoFromEnv(env: Env = process.env): Correo {
  const proveedor = env.CORREO_PROVEEDOR?.trim().toLowerCase();
  if (proveedor === "brevo") {
    const clave = env.BREVO_API_KEY?.trim();
    const remitente = env.CORREO_REMITENTE?.trim();
    if (clave && remitente) return correoBrevo(clave, remitente);
  } else if (proveedor === "webhook") {
    const url = env.CORREO_WEBHOOK_URL?.trim();
    const secreto = env.CORREO_WEBHOOK_SECRETO?.trim();
    if (url && secreto) return correoWebhook(url, secreto);
  }
  return correoConsola();
}

// La clave y el secreto viven solo en el cierre de `enviar`: el adaptador no tiene propiedades con ellos, así que
// imprimirlo o serializarlo no los muestra.

function correoConsola(): Correo {
  return {
    proveedor: "consola",
    enviar: async (m) => {
      console.info(`[capabase] correo sin proveedor (consola), no se envía: «${m.asunto}» para ${enmascarar(m.para)}`);
    },
  };
}

function correoBrevo(clave: string, remitente: string): Correo {
  return {
    proveedor: "brevo",
    enviar: async (m) => {
      const x = extras(m);
      const attachment = adjuntosEn(m, "name", "content");
      const cuerpo = JSON.stringify({
        sender: x.nombreRemitente ? { email: remitente, name: x.nombreRemitente } : { email: remitente },
        to: [{ email: m.para }],
        ...(x.cc ? { cc: [{ email: x.cc }] } : {}),
        ...(x.responderA ? { replyTo: { email: x.responderA } } : {}),
        ...(x.cabeceras ? { headers: x.cabeceras } : {}),
        subject: m.asunto,
        textContent: m.texto,
        htmlContent: m.html,
        ...(attachment ? { attachment } : {}),
      });
      await enviarPost("Brevo", BREVO_URL, { "api-key": clave, "content-type": "application/json", accept: "application/json" }, cuerpo);
    },
  };
}

function correoWebhook(url: string, secreto: string): Correo {
  return {
    proveedor: "webhook",
    enviar: async (m) => {
      const adjuntos = adjuntosEn(m, "nombre", "contenido");
      const cuerpo = JSON.stringify({ para: m.para, asunto: m.asunto, texto: m.texto, html: m.html, ...extras(m), ...(adjuntos ? { adjuntos } : {}) });
      const firma = createHmac("sha256", secreto).update(cuerpo).digest("hex");
      await enviarPost("El webhook de correo", url, { "content-type": "application/json", "X-Capabase-Firma": firma }, cuerpo);
    },
  };
}

/** `POST` con tiempo máximo; un error dice quién y su status, nunca la clave, el destinatario ni el cuerpo de la respuesta */
async function enviarPost(quien: string, url: string, headers: Record<string, string>, cuerpo: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers, body: cuerpo, signal: AbortSignal.timeout(TIEMPO_MAX_MS) });
  } catch (e) {
    throw new Error((e as Error)?.name === "TimeoutError" ? `${quien} no respondió a tiempo` : `${quien} no respondió (error de red)`);
  }
  await res.body?.cancel().catch(() => undefined);
  if (!res.ok) throw new Error(`${quien} respondió ${res.status}`);
}

/** «pe***@dominio»: la línea del log no lleva la dirección completa */
function enmascarar(correo: string): string {
  const [local, dominio] = String(correo ?? "").split("@");
  if (!local || !dominio) return "***";
  return `${local.slice(0, Math.min(2, local.length - 1))}***@${dominio}`;
}

// ───────────────────────── HTML mínimo y botón ─────────────────────────

export interface BotonCorreo {
  texto: string;
  enlace: string;
}

/** Texto del botón por evento; todo otro evento con enlace lleva «Abrir <producto>» (respuesta INT-1 · P6) */
const TEXTO_BOTON: Record<string, string> = {
  verificar_correo: "Confirmar mi correo",
  recuperar_contrasena: "Crear contraseña nueva",
  invitacion: "Aceptar invitación",
  alta_operador: "Crear mi acceso",
};

/** El botón del correo de un evento; `undefined` si no hay enlace (sin enlace, sin botón) */
export function botonCorreo(evento: string, enlace: string | undefined, producto: string): BotonCorreo | undefined {
  if (!enlace) return undefined;
  const texto = Object.hasOwn(TEXTO_BOTON, evento) ? TEXTO_BOTON[evento] : `Abrir ${producto}`;
  return { texto, enlace };
}

const escapar = (t: string) => String(t ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/**
 * HTML mínimo de un correo (RF-26): el nombre del producto, el asunto como título, un `<p>` por línea no vacía del
 * cuerpo y, si hay `boton`, un solo enlace. Sin imágenes, hojas de estilo externas ni seguimiento; todo texto recibido
 * se escapa. Un enlace que no es `http(s)` no se vuelve botón.
 */
export function htmlCorreo(asunto: string, cuerpo: string, boton?: BotonCorreo, producto?: string): string {
  const parrafos = String(cuerpo ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => `<p>${escapar(l)}</p>`);
  const conBoton = boton && /^https?:\/\//i.test(boton.enlace);
  return [
    "<!doctype html>",
    '<html lang="es">',
    `<head><meta charset="utf-8"><title>${escapar(asunto)}</title></head>`,
    '<body style="margin:0;padding:24px;background:#f5f5f4;font-family:Arial,Helvetica,sans-serif;color:#1c1917;line-height:1.5">',
    '<div style="max-width:560px;margin:0 auto;background:#ffffff;padding:24px;border-radius:8px">',
    ...(producto ? [`<div style="font-size:14px;color:#57534e">${escapar(producto)}</div>`] : []),
    `<h1 style="font-size:20px;margin:8px 0 16px">${escapar(asunto)}</h1>`,
    ...parrafos,
    ...(conBoton
      ? [`<p><a href="${escapar(boton.enlace)}" style="display:inline-block;padding:12px 20px;background:#1c1917;color:#ffffff;text-decoration:none;border-radius:6px">${escapar(boton.texto)}</a></p>`]
      : []),
    "</div>",
    "</body>",
    "</html>",
  ].join("\n");
}
