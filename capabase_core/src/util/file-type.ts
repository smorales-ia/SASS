/**
 * Tipo de un archivo servido por la API, decidido por su nombre y sus bytes (RF-45). Nunca usa el tipo que declaró
 * quien lo subió: un `.txt` declarado `text/html` no se abre como página en el origen de la app.
 */
import { mimeFromName } from "./misc";

export interface FileType {
  mime: string;
  /** Se puede mostrar en línea (solo PDF, PNG, JPG, WEBP y texto plano con su firma correcta) */
  inline: boolean;
}

/**
 * CSP de toda respuesta con un archivo (RF-45 · P1 del issue #64). Sin `sandbox` ni `default-src 'none'`, que
 * impiden ver un PDF en línea; `script-src 'none'` no deja ejecutar código. Si en un navegador real el PDF no abre,
 * se ajusta solo este valor.
 */
export const FILE_CSP = "script-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'";

/** Cabeceras comunes de una respuesta con un archivo: sin adivinar el tipo y sin ejecutar código */
export const FILE_SECURITY_HEADERS: Readonly<Record<string, string>> = Object.freeze({
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": FILE_CSP,
});

const BINARY: FileType = { mime: "application/octet-stream", inline: false };
/** Se descargan con el tipo por extensión de `mimeFromName` */
const DOWNLOAD_ONLY = new Set(["docx", "xlsx", "xls", "csv", "md", "json"]);

function ascii(data: Uint8Array, from: number, length: number): string {
  let s = "";
  for (let i = from; i < from + length && i < data.length; i++) s += String.fromCharCode(data[i]);
  return s;
}

function startsWith(data: Uint8Array, bytes: number[], at = 0): boolean {
  if (data.length < at + bytes.length) return false;
  return bytes.every((b, i) => data[at + i] === b);
}

/** Firma de cada tipo que se muestra en línea, según sus bytes */
const SIGNATURES: Record<string, { mime: string; matches: (data: Uint8Array) => boolean }> = {
  pdf: { mime: "application/pdf", matches: (d) => ascii(d, 0, 1024).includes("%PDF-") },
  png: { mime: "image/png", matches: (d) => startsWith(d, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
  jpg: { mime: "image/jpeg", matches: (d) => startsWith(d, [0xff, 0xd8, 0xff]) },
  jpeg: { mime: "image/jpeg", matches: (d) => startsWith(d, [0xff, 0xd8, 0xff]) },
  webp: { mime: "image/webp", matches: (d) => ascii(d, 0, 4) === "RIFF" && ascii(d, 8, 4) === "WEBP" },
};

function extension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot < 0 ? "" : name.slice(dot + 1).toLowerCase();
}

/** Decide el tipo de un archivo por su extensión y su contenido, y si se puede mostrar en línea (RF-45, S2) */
export function detectFileType(name: string, data: Uint8Array): FileType {
  const ext = extension(name);
  if (ext === "txt") return { mime: "text/plain; charset=utf-8", inline: true };
  const firma = SIGNATURES[ext];
  if (firma) return firma.matches(data) ? { mime: firma.mime, inline: true } : BINARY;
  if (DOWNLOAD_ONLY.has(ext)) return { mime: mimeFromName(name), inline: false };
  return BINARY;
}

/** Si una salida generada por la app se puede mostrar en línea: la misma regla de RF-45 para su tipo */
export function isInlineMime(mime: string): boolean {
  const base = mime.split(";")[0].trim().toLowerCase();
  return ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/plain"].includes(base);
}
