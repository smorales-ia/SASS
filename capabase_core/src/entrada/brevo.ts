/**
 * Aviso de correo de entrada del proveedor (#66 RF-69): lee el cuerpo `{ items: [...] }` que llega a
 * `POST entrada/correo/:secreto` y baja un adjunto con tope. Sin dependencias: `fetch`. Nunca lee la casilla de nadie.
 *
 * Lo que no está comprobado con la cuenta real (ruta de descarga, forma de `Recipients`, `To`, `Cc` y `Headers`) se
 * acepta en sus formas posibles: dirección como texto o `{ Address }`, `Headers` como objeto o lista `{ Name, Value }`.
 * `SpamScore` no se usa y el cuerpo del correo solo se lee para buscar el identificador del trabajo.
 */

/** Un adjunto anunciado en el aviso: se baja aparte con su `DownloadToken` */
export interface AdjuntoAviso {
  nombre: string;
  /** Tamaño declarado (`ContentLength`); sin él, `0` */
  largo: number;
  token: string;
}

/** Un correo del aviso, ya leído */
export interface CorreoAviso {
  messageId: string;
  inReplyTo?: string;
  /** `From.Address` tal como llega */
  de: string;
  nombreDe?: string;
  responderA?: string;
  /** Direcciones de `Recipients`, `To` y `Cc`, en ese orden */
  destinatarios: string[];
  asunto: string;
  /** Cuerpo en texto (`RawTextBody`); no se guarda */
  texto: string;
  adjuntos: AdjuntoAviso[];
  /** La cabecera `References` partida por espacios, si viene */
  referencias?: string[];
}

const URL_ADJUNTO = "https://api.brevo.com/v3/inbound/attachments/";
/** Tiempo máximo de una descarga: un proveedor que no responde no deja esperando el aviso */
const TIEMPO_MAX_MS = 15_000;

type Registro = Record<string, unknown>;
const esRegistro = (v: unknown): v is Registro => typeof v === "object" && v !== null && !Array.isArray(v);
const texto = (v: unknown): string => (typeof v === "string" ? v : "");

/** Una dirección como texto («a@b», «Nombre <a@b>») o `{ Address }`; vacía si no es ninguna */
function direccion(v: unknown): string {
  const crudo = esRegistro(v) ? texto(v.Address) : texto(v);
  const entre = /<([^>]+)>/.exec(crudo);
  return (entre ? entre[1] : crudo).trim();
}

const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : v === undefined || v === null ? [] : [v]);

/**
 * El nombre de un adjunto, legible (#84): el proveedor lo manda codificado como formulario (espacio → `+`, el resto →
 * `%XX` en UTF-8). Con algún espacio ya viene legible y queda igual; si no, `+` es espacio y se decodifica `%XX`; si
 * la decodificación falla, queda como llegó. Después sigue pasando por `safeFileName` antes de guardarse.
 */
function nombreAdjunto(crudo: string): string {
  if (/\s/.test(crudo)) return crudo;
  try {
    return decodeURIComponent(crudo.replace(/\+/g, " "));
  } catch {
    return crudo;
  }
}

/** El valor de una cabecera, sin distinguir mayúsculas en su nombre: de `Headers` objeto o lista `{ Name, Value }` */
function cabecera(headers: unknown, nombre: string): string | undefined {
  const buscado = nombre.toLowerCase();
  if (Array.isArray(headers)) {
    for (const h of headers) if (esRegistro(h) && texto(h.Name).toLowerCase() === buscado) return texto(h.Value) || undefined;
    return undefined;
  }
  if (esRegistro(headers)) {
    for (const [k, v] of Object.entries(headers)) if (k.toLowerCase() === buscado) return (Array.isArray(v) ? texto(v[0]) : texto(v)) || undefined;
  }
  return undefined;
}

/** Los correos del aviso; `null` si el cuerpo no es `{ items: [...] }` */
export function leerAviso(cuerpo: unknown): CorreoAviso[] | null {
  if (!esRegistro(cuerpo) || !Array.isArray(cuerpo.items)) return null;
  return cuerpo.items.filter(esRegistro).map((it) => {
    const referencias = cabecera(it.Headers, "References")?.split(/\s+/).filter(Boolean);
    const inReplyTo = texto(it.InReplyTo).trim() || undefined;
    const responderA = direccion(lista(it.ReplyTo)[0]) || undefined;
    const nombreDe = esRegistro(it.From) ? texto(it.From.Name).trim() || undefined : undefined;
    return {
      messageId: texto(it.MessageId).trim(),
      ...(inReplyTo ? { inReplyTo } : {}),
      de: direccion(it.From),
      ...(nombreDe ? { nombreDe } : {}),
      ...(responderA ? { responderA } : {}),
      destinatarios: [...lista(it.Recipients), ...lista(it.To), ...lista(it.Cc)].map(direccion).filter(Boolean),
      asunto: texto(it.Subject),
      texto: texto(it.RawTextBody),
      adjuntos: lista(it.Attachments)
        .filter(esRegistro)
        .map((a) => ({ nombre: nombreAdjunto(texto(a.Name)), largo: Number(a.ContentLength) || 0, token: texto(a.DownloadToken) }))
        .filter((a) => a.nombre && a.token),
      ...(referencias?.length ? { referencias } : {}),
    };
  });
}

/**
 * Baja un adjunto con la clave del proveedor, cortando al pasar `tope` bytes: más grande, `null` (cuenta como «sin
 * adjunto»). Una caída de red o un status que no es 2xx lanza un `Error` con el status, nunca con la clave ni el token.
 */
export async function bajarAdjunto(token: string, clave: string, tope: number): Promise<Buffer | null> {
  let res: Response;
  try {
    res = await fetch(`${URL_ADJUNTO}${encodeURIComponent(token)}`, { headers: { "api-key": clave, accept: "application/octet-stream" }, signal: AbortSignal.timeout(TIEMPO_MAX_MS) });
  } catch (e) {
    throw new Error((e as Error)?.name === "TimeoutError" ? "La descarga del adjunto no respondió a tiempo" : "La descarga del adjunto no respondió (error de red)");
  }
  if (!res.ok) {
    await res.body?.cancel().catch(() => undefined);
    throw new Error(`La descarga del adjunto respondió ${res.status}`);
  }
  if (!res.body) return Buffer.alloc(0);
  const lector = res.body.getReader();
  const trozos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.byteLength;
    if (total > tope) {
      await lector.cancel().catch(() => undefined);
      return null;
    }
    trozos.push(value);
  }
  return Buffer.concat(trozos);
}
