import { createHash, createHmac } from "node:crypto";
import { HttpError } from "../util/misc";
import { type FileStorage, type FolderEntry, joinRel } from "./storage";

/**
 * Archivos en un bucket compatible con S3 (Supabase Storage, Cloudflare R2, AWS S3, MinIO) sin dependencias:
 * `fetch` de Node y firma AWS Signature V4 propia con `node:crypto`. Ver ADR-030.
 *
 * S3 no tiene carpetas: una «carpeta» es un prefijo de clave terminado en "/". `ensureDir` deja un marcador
 * `<carpeta>/.keep` para que una carpeta vacía exista, y `list` oculta los nombres que empiezan con "." (igual que
 * `LocalStorage`).
 */
export interface S3StorageConfig {
  /** URL del servicio, p. ej. `https://<ref>.storage.supabase.co/storage/v1/s3`. Por defecto, AWS S3 de la región. */
  endpoint?: string;
  /** Región de la firma. Por defecto `us-east-1` (R2 acepta `auto`). */
  region?: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  /** Prefijo opcional dentro del bucket (p. ej. `produccion`): todas las claves cuelgan de él. */
  prefix?: string;
  /** `https://endpoint/bucket/clave` (true, por defecto: lo exigen Supabase Storage y MinIO) o `https://bucket.endpoint/clave`. */
  forcePathStyle?: boolean;
  /** Tiempo máximo por petición. Por defecto 60 s. */
  timeoutMs?: number;
  /** Espera antes del único reintento ante un error de red o 5xx. Por defecto 300 ms. */
  retryDelayMs?: number;
}

/** Error del almacenamiento S3: mensaje técnico para el log, sin credenciales ni nombres de archivo. */
export class S3StorageError extends Error {
  constructor(message: string, public status?: number, public code?: string) {
    super(message);
    this.name = "S3StorageError";
  }
}

const EMPTY_SHA256 = createHash("sha256").update("").digest("hex");
const DELETE_CONCURRENCY = 8;

/** Codificación RFC 3986 que exige SigV4: solo A-Z a-z 0-9 - _ . ~ quedan tal cual. */
export function encodeRfc3986(s: string): string {
  return encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

/** Codifica una clave S3 para la ruta de la URL: cada segmento por separado, conservando las "/". */
export function encodeS3Key(key: string): string {
  return key.split("/").map(encodeRfc3986).join("/");
}

function sha256Hex(data: string | Uint8Array): string {
  return createHash("sha256").update(data).digest("hex");
}

function hmac(key: string | Buffer, data: string): Buffer {
  return createHmac("sha256", key).update(data, "utf8").digest();
}

export interface SigV4Input {
  method: string;
  url: URL;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  payloadHash: string;
  date: Date;
  service?: string;
}

/**
 * Firma AWS Signature V4 (encabezado `Authorization`). La ruta de `url` ya debe venir codificada (`encodeS3Key`): S3 no
 * la vuelve a codificar ni la normaliza. Devuelve los encabezados a enviar (sin `host`, que `fetch` pone de `url.host`).
 */
export function signV4(input: SigV4Input): Record<string, string> {
  const service = input.service ?? "s3";
  const amzDate = input.date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); // AAAAMMDDTHHMMSSZ
  const day = amzDate.slice(0, 8);
  const query = [...input.url.searchParams.entries()]
    .map(([k, v]) => [encodeRfc3986(k), encodeRfc3986(v)] as const)
    .sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0) : a[0] < b[0] ? -1 : 1))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  const headers: Record<string, string> = { host: input.url.host, "x-amz-content-sha256": input.payloadHash, "x-amz-date": amzDate };
  const names = Object.keys(headers).sort();
  const canonicalRequest = [
    input.method,
    input.url.pathname || "/",
    query,
    names.map((n) => `${n}:${headers[n].trim()}\n`).join(""),
    names.join(";"),
    input.payloadHash,
  ].join("\n");
  const scope = `${day}/${input.region}/${service}/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256Hex(canonicalRequest)].join("\n");
  const signingKey = hmac(hmac(hmac(hmac(`AWS4${input.secretAccessKey}`, day), input.region), service), "aws4_request");
  const signature = createHmac("sha256", signingKey).update(stringToSign, "utf8").digest("hex");
  return {
    "x-amz-content-sha256": input.payloadHash,
    "x-amz-date": amzDate,
    authorization: `AWS4-HMAC-SHA256 Credential=${input.accessKeyId}/${scope}, SignedHeaders=${names.join(";")}, Signature=${signature}`,
  };
}

function xmlUnescape(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, e: string) => {
    if (e[0] === "#") return String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" } as Record<string, string>)[e];
  });
}

function xmlTag(xml: string, tag: string): string | undefined {
  const m = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(xml);
  return m ? xmlUnescape(m[1]) : undefined;
}

function xmlBlocks(xml: string, tag: string): string[] {
  return [...xml.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "g"))].map((m) => m[1]);
}

interface ListedObject {
  key: string;
  size: number;
  lastModified?: string;
}

interface ListPage {
  objects: ListedObject[];
  prefixes: string[];
  next?: string;
}

export class S3Storage implements FileStorage {
  readonly kind = "s3";
  private readonly endpoint: URL;
  private readonly basePath: string;
  private readonly region: string;
  private readonly bucket: string;
  private readonly prefix: string;
  private readonly forcePathStyle: boolean;
  private readonly timeoutMs: number;
  private readonly retryDelayMs: number;
  private readonly accessKeyId: string;
  private readonly secretAccessKey: string;

  constructor(cfg: S3StorageConfig) {
    if (!cfg.bucket?.trim()) throw new Error("S3Storage: falta el bucket");
    if (!cfg.accessKeyId?.trim() || !cfg.secretAccessKey?.trim()) throw new Error("S3Storage: faltan las credenciales de acceso");
    this.region = cfg.region?.trim() || "us-east-1";
    const ep = cfg.endpoint?.trim() || `https://s3.${this.region}.amazonaws.com`;
    try {
      this.endpoint = new URL(ep);
    } catch {
      throw new Error("S3Storage: el endpoint no es una URL válida");
    }
    this.basePath = this.endpoint.pathname.replace(/\/+$/, ""); // "" si el endpoint no tiene ruta (URL siempre da "/")
    this.bucket = cfg.bucket.trim();
    this.prefix = joinRel(cfg.prefix ?? "");
    this.forcePathStyle = cfg.forcePathStyle ?? true;
    this.timeoutMs = cfg.timeoutMs ?? 60_000;
    this.retryDelayMs = cfg.retryDelayMs ?? 300;
    // propiedades no enumerables: que un console.log del adaptador no muestre las credenciales
    this.accessKeyId = cfg.accessKeyId.trim();
    this.secretAccessKey = cfg.secretAccessKey.trim();
    Object.defineProperty(this, "accessKeyId", { enumerable: false });
    Object.defineProperty(this, "secretAccessKey", { enumerable: false });
  }

  // ───────────────────────── claves y peticiones ─────────────────────────

  /** Clave completa dentro del bucket ("" = raíz del prefijo). Rechaza ".." igual que `LocalStorage`. */
  private key(rel: string): string {
    const clean = joinRel(rel);
    return this.prefix ? (clean ? `${this.prefix}/${clean}` : this.prefix) : clean;
  }

  private dirPrefix(rel: string): string {
    const k = this.key(rel);
    return k ? `${k}/` : "";
  }

  private url(key: string, query: Record<string, string> = {}): URL {
    const base = new URL(this.endpoint.href);
    const path = key ? `/${encodeS3Key(key)}` : "";
    if (this.forcePathStyle) base.pathname = `${this.basePath}/${encodeRfc3986(this.bucket)}${path}`;
    else {
      base.hostname = `${this.bucket}.${this.endpoint.hostname}`;
      base.pathname = `${this.basePath}${path}` || "/";
    }
    // la consulta va con codificación RFC 3986 (nunca "+" por espacio) para que coincida con la canónica de la firma
    base.search = Object.entries(query)
      .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
      .join("&");
    return base;
  }

  private async request(op: string, method: string, url: URL, body?: Uint8Array): Promise<Response> {
    const payloadHash = body ? sha256Hex(body) : EMPTY_SHA256;
    let lastError = "";
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt > 0) await new Promise((r) => setTimeout(r, this.retryDelayMs));
      const headers: Record<string, string> = signV4({
        method,
        url,
        region: this.region,
        accessKeyId: this.accessKeyId,
        secretAccessKey: this.secretAccessKey,
        payloadHash,
        date: new Date(),
      });
      if (body) headers["content-type"] = "application/octet-stream";
      let res: Response;
      try {
        res = await fetch(url, { method, headers, body: body as BodyInit | undefined, signal: AbortSignal.timeout(this.timeoutMs) });
      } catch (e) {
        const err = e as Error & { cause?: { code?: string } };
        lastError = err.name === "TimeoutError" ? "sin respuesta a tiempo" : `error de red${err.cause?.code ? ` (${err.cause.code})` : ""}`;
        continue;
      }
      if (res.status >= 500) {
        lastError = `HTTP ${res.status}`;
        await res.arrayBuffer().catch(() => undefined);
        continue;
      }
      return res;
    }
    throw new S3StorageError(`Almacenamiento S3: ${op} falló dos veces (${lastError}) en ${this.endpoint.host}`);
  }

  /** Error para una respuesta 4xx inesperada: solo el código de S3 (p. ej. `SignatureDoesNotMatch`, `NoSuchBucket`). */
  private async fail(op: string, res: Response): Promise<never> {
    const text = await res.text().catch(() => "");
    const code = xmlTag(text, "Code");
    throw new S3StorageError(`Almacenamiento S3: ${op} respondió HTTP ${res.status}${code ? ` ${code}` : ""} (bucket ${this.bucket} en ${this.endpoint.host})`, res.status, code);
  }

  private async listPage(prefix: string, opts: { delimiter?: string; token?: string; maxKeys?: number }): Promise<ListPage> {
    const q: Record<string, string> = { "list-type": "2", prefix };
    if (opts.delimiter) q.delimiter = opts.delimiter;
    if (opts.token) q["continuation-token"] = opts.token;
    if (opts.maxKeys) q["max-keys"] = String(opts.maxKeys);
    const res = await this.request("listar", "GET", this.url("", q));
    if (!res.ok) return this.fail("listar", res); // 404 aquí es NoSuchBucket
    const xml = await res.text();
    const objects = xmlBlocks(xml, "Contents").map((c) => ({
      key: xmlTag(c, "Key") ?? "",
      size: Number(xmlTag(c, "Size") ?? 0),
      lastModified: xmlTag(c, "LastModified"),
    }));
    const prefixes = xmlBlocks(xml, "CommonPrefixes").map((c) => xmlTag(c, "Prefix") ?? "");
    const truncated = xmlTag(xml, "IsTruncated") === "true";
    const next = truncated ? xmlTag(xml, "NextContinuationToken") : undefined;
    if (truncated && !next) throw new S3StorageError("Almacenamiento S3: listado truncado sin NextContinuationToken");
    return { objects, prefixes, next };
  }

  /** Todas las claves bajo un prefijo, sin delimitador (recorre todas las páginas). */
  private async listAllKeys(prefix: string): Promise<string[]> {
    const keys: string[] = [];
    let token: string | undefined;
    do {
      const page = await this.listPage(prefix, { token });
      keys.push(...page.objects.map((o) => o.key));
      token = page.next;
    } while (token);
    return keys;
  }

  private async hasAnyUnder(prefix: string): Promise<boolean> {
    return (await this.listPage(prefix, { maxKeys: 1 })).objects.length > 0;
  }

  private async deleteKey(key: string): Promise<void> {
    const res = await this.request("borrar", "DELETE", this.url(key));
    if (!res.ok && res.status !== 404) return this.fail("borrar", res); // borrar lo que no existe no es error
    await res.arrayBuffer().catch(() => undefined);
  }

  // ───────────────────────── FileStorage ─────────────────────────

  async put(rel: string, data: Uint8Array | Buffer): Promise<void> {
    const key = this.key(rel);
    if (!key) throw new HttpError(400, "Ruta no permitida");
    const body = data instanceof Uint8Array ? data : new Uint8Array(data);
    const res = await this.request("guardar", "PUT", this.url(key), body);
    if (!res.ok) return this.fail("guardar", res);
    await res.arrayBuffer().catch(() => undefined);
  }

  async get(rel: string): Promise<Buffer> {
    const key = this.key(rel);
    if (!key) throw new HttpError(404, "El archivo ya no está disponible");
    const res = await this.request("leer", "GET", this.url(key));
    if (res.status === 404) {
      await res.arrayBuffer().catch(() => undefined);
      throw new HttpError(404, "El archivo ya no está disponible");
    }
    if (!res.ok) return this.fail("leer", res);
    return Buffer.from(await res.arrayBuffer());
  }

  /** Verdadero si hay un archivo con esa ruta o algo dentro de una carpeta con esa ruta (como `LocalStorage`). */
  async exists(rel: string): Promise<boolean> {
    const key = this.key(rel);
    if (!key) return true;
    const res = await this.request("consultar", "HEAD", this.url(key));
    await res.arrayBuffer().catch(() => undefined);
    if (res.ok) return true;
    if (res.status !== 404) return this.fail("consultar", res);
    return this.hasAnyUnder(`${key}/`);
  }

  async list(relDir: string): Promise<FolderEntry[]> {
    const base = joinRel(relDir);
    const prefix = this.dirPrefix(base);
    const out: FolderEntry[] = [];
    const seen = new Set<string>();
    let token: string | undefined;
    do {
      const page = await this.listPage(prefix, { delimiter: "/", token });
      for (const p of page.prefixes) {
        const name = p.slice(prefix.length).replace(/\/$/, "");
        if (!name || name.startsWith(".") || seen.has(`d:${name}`)) continue;
        seen.add(`d:${name}`);
        out.push({ name, path: joinRel(base, name), kind: "folder" });
      }
      for (const o of page.objects) {
        const name = o.key.slice(prefix.length);
        // "" es el marcador "carpeta/" que crean algunas consolas; los nombres con "." quedan ocultos
        if (!name || name.includes("/") || name.startsWith(".")) continue;
        const modified = o.lastModified ? new Date(o.lastModified) : undefined;
        out.push({
          name,
          path: joinRel(base, name),
          kind: "file",
          size: o.size,
          modifiedAt: modified && !Number.isNaN(modified.getTime()) ? modified.toISOString() : undefined,
        });
      }
      token = page.next;
    } while (token);
    return out.sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name, "es") : a.kind === "folder" ? -1 : 1));
  }

  /** Borra el archivo con esa ruta y todo lo que cuelga de ella como carpeta (recursivo, como `LocalStorage`). */
  async remove(rel: string): Promise<void> {
    if (!joinRel(rel)) throw new HttpError(400, "Ruta no permitida"); // nunca vaciar el bucket o el prefijo completo
    const key = this.key(rel);
    const keys = [key, ...(await this.listAllKeys(`${key}/`))];
    for (let i = 0; i < keys.length; i += DELETE_CONCURRENCY) {
      await Promise.all(keys.slice(i, i + DELETE_CONCURRENCY).map((k) => this.deleteKey(k)));
    }
  }

  async ensureDir(relDir: string): Promise<boolean> {
    const base = joinRel(relDir);
    if (!base) return false;
    if (await this.hasAnyUnder(this.dirPrefix(base))) return false;
    await this.put(joinRel(base, ".keep"), new Uint8Array(0));
    return true;
  }
}
