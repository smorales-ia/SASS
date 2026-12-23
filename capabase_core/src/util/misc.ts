import { randomBytes, createHash } from "node:crypto";
import { normalizeText } from "./text";

export function newId(prefix = ""): string {
  const t = Date.now().toString(36);
  const r = randomBytes(6).toString("hex");
  return `${prefix}${t}${r}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function sha256(data: string | Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

/** Convierte { "a.b": 1 } en { a: { b: 1 } } */
export function nest(flat: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(flat)) {
    const parts = k.split(".");
    let cur: Record<string, unknown> = out;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      if (typeof cur[p] !== "object" || cur[p] === null) cur[p] = {};
      cur = cur[p] as Record<string, unknown>;
    }
    cur[parts[parts.length - 1]] = v;
  }
  return out;
}

export function getPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, p) => (acc && typeof acc === "object" ? (acc as Record<string, unknown>)[p] : undefined), obj);
}

/** Nombre de archivo seguro para cualquier sistema de archivos */
export function safeFileName(name: string): string {
  return name
    .normalize("NFC")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 150) || "documento";
}

/** Segmento de ruta seguro (sin "..", sin separadores) */
export function safeSegment(seg: string): string {
  return safeFileName(seg).replace(/^\.+/, "_");
}

export { normalizeText } from "./text";

/** Identificador corto de un trabajo (RF-62): los 8 últimos caracteres del `id` en mayúsculas */
export function jobCode(id: string): string {
  return id.slice(-8).toUpperCase();
}

/**
 * Texto comparable para buscar (RF-62): sin tildes, en minúsculas y sin puntos, guiones ni espacios, así «111111111»
 * encuentra «11.111.111-1» y «123456» encuentra «123-456»
 */
export function searchKey(s: string): string {
  return normalizeText(s).replace(/[.\-\s]/g, "");
}

/** «{base} ({n}).{ext}»: el nombre de la copia número `n` de un archivo (RF-62), p. ej. «ficha (2).txt» */
export function numberedName(name: string, n: number): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? `${name.slice(0, dot)} (${n})${name.slice(dot)}` : `${name} (${n})`;
}

export function mimeFromName(name: string): string {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  return (
    {
      pdf: "application/pdf",
      docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      doc: "application/msword",
      xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      xls: "application/vnd.ms-excel",
      csv: "text/csv",
      txt: "text/plain",
      md: "text/markdown",
      json: "application/json",
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
      html: "text/html",
    } as Record<string, string>
  )[ext] ?? "application/octet-stream";
}

/** Texto del tope de tamaño de un archivo; lo usan el motor, la factura y el corte previo de la API */
export function textoTope(maxBytes: number): string {
  return `Supera el máximo de ${Math.round(maxBytes / 1024 / 1024)} MB por archivo`;
}

export class HttpError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

/** Ejecuta tareas con concurrencia limitada */
export function createLimiter(concurrency: number) {
  let active = 0;
  const queue: Array<() => void> = [];
  const next = () => {
    if (active >= concurrency) return;
    const run = queue.shift();
    if (run) {
      active++;
      run();
    }
  };
  return function limit<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      queue.push(() => {
        fn()
          .then(resolve, reject)
          .finally(() => {
            active--;
            next();
          });
      });
      next();
    });
  };
}
