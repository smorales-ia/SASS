import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { createHash, createHmac } from "node:crypto";
import type { AddressInfo } from "node:net";
import { Capabase, LocalGateway, MemoryStore, S3Storage, S3StorageError, s3StorageFromEnv, encodeS3Key } from "../src/server";
import type { Pack, Session } from "../src/types";

// ───────────────────────── servidor S3 falso ─────────────────────────
// Implementa lo mínimo de la API (PUT/GET/HEAD/DELETE de objetos y ListObjectsV2) y verifica la firma SigV4 de cada
// petición por su cuenta, a partir de los bytes que llegan: si el cliente firma mal, responde 403 SignatureDoesNotMatch.

const ACCESS = "AKIAPRUEBA123";
const SECRET = "secreto/de+prueba=NO-REAL";
const REGION = "us-east-1";
const BUCKET = "capabase-pruebas";

interface FakeObject {
  data: Buffer;
  modified: Date;
}

function rfc3986(s: string) {
  return encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}
function xmlEscape(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function sha256(data: string | Buffer) {
  return createHash("sha256").update(data).digest("hex");
}

class FakeS3 {
  objects = new Map<string, FakeObject>();
  requests: Array<{ method: string; url: string }> = [];
  pageSize = 3; // páginas chicas para forzar la paginación
  failNext = 0; // cuántas próximas peticiones responden 503
  private server!: http.Server;
  port = 0;

  async start() {
    this.server = http.createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (c: Buffer) => chunks.push(c));
      req.on("end", () => this.handle(req, Buffer.concat(chunks), res));
    });
    await new Promise<void>((r) => this.server.listen(0, "127.0.0.1", r));
    this.port = (this.server.address() as AddressInfo).port;
  }
  stop() {
    return new Promise<void>((r) => this.server.close(() => r()));
  }
  get endpoint() {
    return `http://127.0.0.1:${this.port}`;
  }

  private error(res: http.ServerResponse, status: number, code: string) {
    res.writeHead(status, { "content-type": "application/xml" });
    res.end(`<?xml version="1.0" encoding="UTF-8"?><Error><Code>${code}</Code><Message>${code}</Message></Error>`);
  }

  /** Verificación independiente de AWS Signature V4 sobre la petición tal como llegó. */
  private verify(req: http.IncomingMessage, body: Buffer): string | null {
    const auth = req.headers.authorization ?? "";
    const m = /^AWS4-HMAC-SHA256 Credential=([^/]+)\/(\d{8})\/([^/]+)\/s3\/aws4_request, SignedHeaders=([a-z0-9;-]+), Signature=([0-9a-f]{64})$/.exec(auth);
    if (!m) return "AuthorizationHeaderMalformed";
    const [, access, day, region, signed, signature] = m;
    if (access !== ACCESS) return "InvalidAccessKeyId";
    const amzDate = String(req.headers["x-amz-date"] ?? "");
    if (!amzDate.startsWith(day) || region !== REGION) return "AuthorizationHeaderMalformed";
    const t = Date.parse(amzDate.replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/, "$1-$2-$3T$4:$5:$6Z"));
    if (!Number.isFinite(t) || Math.abs(Date.now() - t) > 15 * 60_000) return "RequestTimeTooSkewed";
    const payloadHash = String(req.headers["x-amz-content-sha256"] ?? "");
    if (payloadHash !== sha256(body)) return "XAmzContentSHA256Mismatch";
    const signedNames = signed.split(";");
    if (!signedNames.includes("host") || !signedNames.includes("x-amz-date")) return "AuthorizationHeaderMalformed";
    const raw = req.url ?? "/";
    const qi = raw.indexOf("?");
    const rawPath = qi >= 0 ? raw.slice(0, qi) : raw;
    const rawQuery = qi >= 0 ? raw.slice(qi + 1) : "";
    // S3 no normaliza la ruta: se firma tal como viaja (y debe venir ya en RFC 3986)
    if (rawPath !== rawPath.split("/").map((seg) => rfc3986(decodeURIComponent(seg))).join("/")) return "InvalidURI";
    const query = rawQuery
      .split("&")
      .filter(Boolean)
      .map((p) => {
        const [k, v = ""] = p.split("=");
        return [rfc3986(decodeURIComponent(k)), rfc3986(decodeURIComponent(v))];
      })
      .sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : 1) : a[0] < b[0] ? -1 : 1))
      .map(([k, v]) => `${k}=${v}`)
      .join("&");
    const canonicalHeaders = signedNames.map((n) => `${n}:${String(req.headers[n] ?? "").trim().replace(/\s+/g, " ")}\n`).join("");
    const canonical = [req.method, rawPath, query, canonicalHeaders, signed, payloadHash].join("\n");
    const scope = `${day}/${region}/s3/aws4_request`;
    const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonical)].join("\n");
    let key: Buffer = createHmac("sha256", `AWS4${SECRET}`).update(day).digest();
    for (const part of [region, "s3", "aws4_request"]) key = createHmac("sha256", key).update(part).digest();
    const expected = createHmac("sha256", key).update(toSign).digest("hex");
    return expected === signature ? null : "SignatureDoesNotMatch";
  }

  private handle(req: http.IncomingMessage, body: Buffer, res: http.ServerResponse) {
    this.requests.push({ method: req.method ?? "", url: req.url ?? "" });
    if (this.failNext > 0) {
      this.failNext--;
      return this.error(res, 503, "SlowDown");
    }
    const bad = this.verify(req, body);
    if (bad) return this.error(res, 403, bad);
    const url = new URL(req.url ?? "/", "http://x");
    const segs = url.pathname.split("/").slice(1);
    const bucket = decodeURIComponent(segs[0] ?? "");
    if (bucket !== BUCKET) return this.error(res, 404, "NoSuchBucket");
    const key = segs.slice(1).map(decodeURIComponent).join("/");

    if (!key) {
      if (req.method !== "GET" || url.searchParams.get("list-type") !== "2") return this.error(res, 400, "InvalidRequest");
      return this.listV2(url.searchParams, res);
    }
    const obj = this.objects.get(key);
    switch (req.method) {
      case "PUT":
        this.objects.set(key, { data: body, modified: new Date() });
        res.writeHead(200, { etag: `"${createHash("md5").update(body).digest("hex")}"` });
        return res.end();
      case "GET":
        if (!obj) return this.error(res, 404, "NoSuchKey");
        res.writeHead(200, { "content-length": obj.data.length, "content-type": "application/octet-stream" });
        return res.end(obj.data);
      case "HEAD":
        res.writeHead(obj ? 200 : 404, obj ? { "content-length": obj.data.length } : {});
        return res.end();
      case "DELETE":
        this.objects.delete(key);
        res.writeHead(204);
        return res.end();
      default:
        return this.error(res, 405, "MethodNotAllowed");
    }
  }

  private listV2(q: URLSearchParams, res: http.ServerResponse) {
    const prefix = q.get("prefix") ?? "";
    const delimiter = q.get("delimiter") ?? "";
    const max = Math.min(Number(q.get("max-keys") ?? 1000), this.pageSize);
    const start = q.get("continuation-token") ? Number(Buffer.from(q.get("continuation-token")!, "base64").toString()) : 0;
    const items: Array<{ prefix: string } | { key: string; obj: FakeObject }> = [];
    const seen = new Set<string>();
    for (const key of [...this.objects.keys()].sort()) {
      if (!key.startsWith(prefix)) continue;
      const rest = key.slice(prefix.length);
      const cut = delimiter ? rest.indexOf(delimiter) : -1;
      if (cut >= 0) {
        const p = prefix + rest.slice(0, cut + delimiter.length);
        if (!seen.has(p)) {
          seen.add(p);
          items.push({ prefix: p });
        }
      } else items.push({ key, obj: this.objects.get(key)! });
    }
    const page = items.slice(start, start + max);
    const truncated = start + max < items.length;
    const parts = page.map((it) =>
      "prefix" in it
        ? `<CommonPrefixes><Prefix>${xmlEscape(it.prefix)}</Prefix></CommonPrefixes>`
        : `<Contents><Key>${xmlEscape(it.key)}</Key><LastModified>${it.obj.modified.toISOString()}</LastModified><Size>${it.obj.data.length}</Size><StorageClass>STANDARD</StorageClass></Contents>`,
    );
    const token = truncated ? `<NextContinuationToken>${Buffer.from(String(start + max)).toString("base64")}</NextContinuationToken>` : "";
    res.writeHead(200, { "content-type": "application/xml" });
    res.end(
      `<?xml version="1.0" encoding="UTF-8"?><ListBucketResult><Name>${BUCKET}</Name><Prefix>${xmlEscape(prefix)}</Prefix><KeyCount>${page.length}</KeyCount><MaxKeys>${max}</MaxKeys><IsTruncated>${truncated}</IsTruncated>${parts.join("")}${token}</ListBucketResult>`,
    );
  }
}

// ───────────────────────── pruebas ─────────────────────────

const s3 = new FakeS3();
beforeAll(() => s3.start());
afterAll(() => s3.stop());
afterEach(() => {
  s3.pageSize = 3;
  s3.failNext = 0;
});

function storage(extra: Partial<ConstructorParameters<typeof S3Storage>[0]> = {}) {
  return new S3Storage({ endpoint: s3.endpoint, region: REGION, bucket: BUCKET, accessKeyId: ACCESS, secretAccessKey: SECRET, retryDelayMs: 10, ...extra });
}

describe("S3Storage contra un S3 falso que verifica la firma", () => {
  it("put/get de binario conserva los bytes exactos", async () => {
    const st = storage({ prefix: "binario" });
    const data = Buffer.from(Array.from({ length: 2048 }, (_, i) => (i * 37) % 256));
    await st.put("a/b/datos.bin", data);
    expect(s3.objects.has("binario/a/b/datos.bin")).toBe(true);
    expect((await st.get("a/b/datos.bin")).equals(data)).toBe(true);
    await st.put("a/b/vacio.bin", new Uint8Array(0));
    expect((await st.get("a/b/vacio.bin")).length).toBe(0);
  });

  it("nombres con tildes, ñ, espacios y signos", async () => {
    const st = storage({ prefix: "nombres" });
    const rel = "Clientes/Rojas Muñoz/Resolución subsidio ejemplo - Rojas Muñoz (v2) [final] #1 +50% & ¿listo?.pdf";
    await st.put(rel, Buffer.from("pdf"));
    expect(s3.objects.has(`nombres/${rel}`)).toBe(true);
    expect((await st.get(rel)).toString()).toBe("pdf");
    expect(await st.exists(rel)).toBe(true);
    const entries = await st.list("Clientes/Rojas Muñoz");
    expect(entries.map((e) => e.name)).toEqual(["Resolución subsidio ejemplo - Rojas Muñoz (v2) [final] #1 +50% & ¿listo?.pdf"]);
    expect(entries[0].path).toBe(rel);
    expect(encodeS3Key("a b/ñ.pdf")).toBe("a%20b/%C3%B1.pdf");
  });

  it("exists distingue archivos, carpetas y lo que no existe", async () => {
    const st = storage({ prefix: "existe" });
    await st.put("carpeta/sub/archivo.txt", Buffer.from("x"));
    expect(await st.exists("carpeta/sub/archivo.txt")).toBe(true);
    expect(await st.exists("carpeta/sub")).toBe(true);
    expect(await st.exists("carpeta")).toBe(true);
    expect(await st.exists("carpeta/otro.txt")).toBe(false);
    expect(await st.exists("carpe")).toBe(false); // un prefijo parcial no es una carpeta
  });

  it("list devuelve carpetas primero, archivos con tamaño y fecha, y oculta los que empiezan con punto", async () => {
    const st = storage({ prefix: "listar" });
    await st.put("raiz/b.txt", Buffer.from("bb"));
    await st.put("raiz/a.txt", Buffer.from("a"));
    await st.put("raiz/.oculto", Buffer.from("x"));
    await st.put("raiz/Zeta/uno.txt", Buffer.from("1"));
    await st.put("raiz/Árbol/dos.txt", Buffer.from("2"));
    await st.put("raiz/.privada/tres.txt", Buffer.from("3"));
    const entries = await st.list("raiz");
    expect(entries.map((e) => `${e.kind}:${e.name}`)).toEqual(["folder:Árbol", "folder:Zeta", "file:a.txt", "file:b.txt"]);
    const b = entries.find((e) => e.name === "b.txt")!;
    expect(b).toMatchObject({ path: "raiz/b.txt", kind: "file", size: 2 });
    expect(new Date(b.modifiedAt!).getTime()).toBeGreaterThan(Date.now() - 60_000);
    expect(entries.find((e) => e.name === "Zeta")).toEqual({ name: "Zeta", path: "raiz/Zeta", kind: "folder" });
    expect(await st.list("no/existe")).toEqual([]);
    // la raíz del prefijo también se lista
    expect((await st.list("")).map((e) => e.name)).toEqual(["raiz"]);
  });

  it("list recorre todas las páginas (continuation-token)", async () => {
    const st = storage({ prefix: "paginas" });
    s3.pageSize = 2;
    for (let i = 0; i < 7; i++) await st.put(`dir/archivo-${i}.txt`, Buffer.from(String(i)));
    for (let i = 0; i < 3; i++) await st.put(`dir/sub-${i}/x.txt`, Buffer.from("x"));
    const before = s3.requests.length;
    const entries = await st.list("dir");
    expect(entries.filter((e) => e.kind === "file")).toHaveLength(7);
    expect(entries.filter((e) => e.kind === "folder").map((e) => e.name)).toEqual(["sub-0", "sub-1", "sub-2"]);
    const lists = s3.requests.slice(before).filter((r) => r.url.includes("list-type=2"));
    expect(lists.length).toBe(5); // 10 ítems en páginas de 2
    expect(lists.slice(1).every((r) => r.url.includes("continuation-token="))).toBe(true);
  });

  it("ensureDir crea un marcador .keep solo si no hay nada bajo la carpeta", async () => {
    const st = storage({ prefix: "carpetas" });
    expect(await st.ensureDir("Nueva Carpeta/Año 2026")).toBe(true);
    expect(s3.objects.has("carpetas/Nueva Carpeta/Año 2026/.keep")).toBe(true);
    expect(await st.ensureDir("Nueva Carpeta/Año 2026")).toBe(false);
    expect(await st.list("Nueva Carpeta/Año 2026")).toEqual([]); // el marcador no se ve
    expect(await st.list("Nueva Carpeta")).toEqual([{ name: "Año 2026", path: "Nueva Carpeta/Año 2026", kind: "folder" }]);
    await st.put("Con archivos/x.txt", Buffer.from("x"));
    expect(await st.ensureDir("Con archivos")).toBe(false);
    expect(s3.objects.has("carpetas/Con archivos/.keep")).toBe(false);
  });

  it("remove borra recursivo (con paginación) sin tocar carpetas vecinas de nombre parecido", async () => {
    const st = storage({ prefix: "borrar" });
    s3.pageSize = 2;
    for (let i = 0; i < 5; i++) await st.put(`trabajo/fuentes/f${i}.txt`, Buffer.from("x"));
    await st.put("trabajo/salidas/a.json", Buffer.from("{}"));
    await st.put("trabajo/.keep", new Uint8Array(0));
    await st.put("trabajo-2/queda.txt", Buffer.from("queda"));
    await st.put("trabajo.txt", Buffer.from("queda"));
    await st.remove("trabajo");
    expect([...s3.objects.keys()].filter((k) => k.startsWith("borrar/")).sort()).toEqual(["borrar/trabajo-2/queda.txt", "borrar/trabajo.txt"]);
    await st.remove("trabajo.txt"); // un archivo suelto
    expect(s3.objects.has("borrar/trabajo.txt")).toBe(false);
    await st.remove("no/existe"); // no es error
    await expect(st.remove("")).rejects.toMatchObject({ status: 400 });
  });

  it("get de un archivo que no existe responde 404 como LocalStorage", async () => {
    await expect(storage().get("no/esta.pdf")).rejects.toMatchObject({ status: 404, message: "El archivo ya no está disponible" });
  });

  it("rechaza rutas con ..", async () => {
    const st = storage();
    await expect(st.put("a/../../fuera.txt", Buffer.from("x"))).rejects.toMatchObject({ status: 400, message: "Ruta no permitida" });
    await expect(st.get("../x")).rejects.toMatchObject({ status: 400 });
  });

  it("un 5xx pasajero se reintenta una vez; dos seguidos dan un error claro sin credenciales", async () => {
    const st = storage({ prefix: "reintento" });
    s3.failNext = 1;
    await st.put("ok.txt", Buffer.from("ok"));
    expect((await st.get("ok.txt")).toString()).toBe("ok");
    s3.failNext = 2;
    const err = (await st.get("ok.txt").catch((e) => e)) as Error;
    expect(err).toBeInstanceOf(S3StorageError);
    expect(err.message).toMatch(/leer falló dos veces \(HTTP 503\)/);
    expect(err.message).not.toContain(SECRET);
    expect(err.message).not.toContain(ACCESS);
  });

  it("error de red: reintenta y luego falla con mensaje claro", async () => {
    const closed = http.createServer();
    await new Promise<void>((r) => closed.listen(0, "127.0.0.1", r));
    const port = (closed.address() as AddressInfo).port;
    await new Promise<void>((r) => closed.close(() => r()));
    const st = new S3Storage({ endpoint: `http://127.0.0.1:${port}`, bucket: BUCKET, accessKeyId: ACCESS, secretAccessKey: SECRET, retryDelayMs: 10 });
    const err = (await st.get("x.txt").catch((e) => e)) as Error;
    expect(err).toBeInstanceOf(S3StorageError);
    expect(err.message).toMatch(/leer falló dos veces \(error de red/);
    expect(err.message).not.toContain(SECRET);
  });

  it("con otra clave secreta la firma no coincide y el error trae el código de S3, no la clave", async () => {
    const st = storage({ secretAccessKey: "clave-equivocada" });
    const err = (await st.put("x.txt", Buffer.from("x")).catch((e) => e)) as S3StorageError;
    expect(err).toBeInstanceOf(S3StorageError);
    expect(err.status).toBe(403);
    expect(err.code).toBe("SignatureDoesNotMatch");
    expect(err.message).not.toContain("clave-equivocada");
    // el adaptador no muestra las credenciales al imprimirlo
    expect(JSON.stringify(st)).not.toContain("clave-equivocada");
  });

  it("bucket inexistente: error claro al listar", async () => {
    const err = (await storage({ bucket: "otro" }).list("x").catch((e) => e)) as S3StorageError;
    expect(err).toMatchObject({ status: 404, code: "NoSuchBucket" });
  });

  it("estilo de dirección: por ruta (por defecto) o por subdominio del bucket", () => {
    const porRuta = storage({ endpoint: "https://ref.storage.supabase.co/storage/v1/s3/" }) as unknown as { url(k: string): URL };
    expect(porRuta.url("a b/ñ.txt").href).toBe(`https://ref.storage.supabase.co/storage/v1/s3/${BUCKET}/a%20b/%C3%B1.txt`);
    const porHost = storage({ endpoint: "https://s3.us-east-1.amazonaws.com", forcePathStyle: false }) as unknown as { url(k: string, q?: Record<string, string>): URL };
    expect(porHost.url("x.txt").href).toBe(`https://${BUCKET}.s3.us-east-1.amazonaws.com/x.txt`);
    expect(porHost.url("", { prefix: "a b/" }).href).toBe(`https://${BUCKET}.s3.us-east-1.amazonaws.com/?prefix=a%20b%2F`);
  });
});

describe("selección de S3 por entorno", () => {
  it("sin STORAGE_S3_BUCKET no hay S3; con él, S3Storage con la configuración del entorno", () => {
    expect(s3StorageFromEnv({})).toBeUndefined();
    expect(s3StorageFromEnv({ STORAGE_S3_BUCKET: "  " })).toBeUndefined();
    const st = s3StorageFromEnv({
      STORAGE_S3_BUCKET: "archivos",
      STORAGE_S3_ENDPOINT: "https://ref.storage.supabase.co/storage/v1/s3",
      STORAGE_S3_ACCESS_KEY_ID: "id",
      STORAGE_S3_SECRET_ACCESS_KEY: "secreto",
      STORAGE_S3_PREFIX: "/produccion/",
    }) as unknown as { kind: string; region: string; prefix: string; forcePathStyle: boolean };
    expect(st).toBeInstanceOf(S3Storage);
    expect(st.kind).toBe("s3");
    expect(st.region).toBe("us-east-1");
    expect(st.prefix).toBe("produccion");
    expect(st.forcePathStyle).toBe(true);
    const virtual = s3StorageFromEnv({ STORAGE_S3_BUCKET: "b", STORAGE_S3_ACCESS_KEY_ID: "i", STORAGE_S3_SECRET_ACCESS_KEY: "s", STORAGE_S3_REGION: "auto", STORAGE_S3_FORCE_PATH_STYLE: "false" }) as unknown as { region: string; forcePathStyle: boolean };
    expect(virtual).toMatchObject({ region: "auto", forcePathStyle: false });
  });

  it("con bucket y sin credenciales falla al arrancar en vez de caer al disco", () => {
    expect(() => s3StorageFromEnv({ STORAGE_S3_BUCKET: "archivos" })).toThrow(/STORAGE_S3_ACCESS_KEY_ID/);
  });
});

// ───────────────────────── motor completo sobre S3 ─────────────────────────

async function waitFor(app: Capabase, s: Session, id: string, statuses: string[], ms = 15000) {
  const t0 = Date.now();
  for (;;) {
    const j = await app.getJob(s, id);
    if (statuses.includes(j.status)) return j;
    if (Date.now() - t0 > ms) throw new Error(`timeout esperando ${statuses} (estado ${j.status}, error ${j.error})`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

const pack: Pack = {
  id: "s3test",
  name: "Pack S3",
  branding: { productName: "Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [
    {
      id: "resumen",
      name: "Resumen ejecutivo",
      description: "Resumen",
      category: "Resúmenes",
      mode: "dynamic",
      review: "optional",
      sections: ["Contexto", "Resultados", "Recomendaciones"],
      deliveryPath: () => "Clientes/Rojas Muñoz/Año 2026",
    },
  ],
};

describe("motor completo con archivos en S3 (MemoryStore, modo local sin IA)", () => {
  let app: Capabase;
  let s: Session;
  const prefix = "motor";

  beforeAll(async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "capabase-s3-"));
    app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: storage({ prefix }), gateway: new LocalGateway(), secret: "test-secret" });
    await app.whenReady();
    s = (await app.register({ orgName: "Estudio S3", name: "Ana", email: "ana@example.com", password: "secreta123" })).session;
  });

  it("cuenta, trabajo, subir .txt, procesar, generar, descargar, tomar de la carpeta y borrar", async () => {
    expect(app.storage.kind).toBe("s3");
    let job = await app.createJob(s, { templateId: "resumen", name: "Informe anual", params: { length: "breve" } });
    // la carpeta de entrega se creó en el bucket
    const listing0 = await app.folderListing(s, job.id);
    expect(listing0.folder).toBe("Clientes/Rojas Muñoz/Año 2026");
    expect(listing0.created).toBe(false);

    const text = [
      "Informe anual de gestión.",
      "Contexto: durante el periodo la organización amplió su operación a tres nuevas regiones del país con buenos resultados.",
      "Los resultados del ejercicio muestran un crecimiento de ventas del 12% respecto del año anterior y una mejora del margen.",
      "Se recomienda mantener la inversión en capacitación y revisar los costos logísticos durante el próximo semestre.",
    ].join("\n");
    ({ job } = await app.addFiles(s, job.id, [{ name: "informe ñandú.txt", data: Buffer.from(text) }]));
    expect(job.files).toHaveLength(1);
    expect([...s3.objects.keys()].some((k) => k.startsWith(`${prefix}/orgs/`) && k.includes("/fuentes/") && k.endsWith("informe ñandú.txt"))).toBe(true);

    await app.process(s, job.id);
    job = await waitFor(app, s, job.id, ["generada", "error_generacion", "error_extraccion"]);
    expect(job.error).toBeUndefined();
    expect(job.status).toBe("generada");

    const md = (await app.renderOutput(s, job.id, job.outputs[0].id, "md")).data as string;
    expect(md).toContain("## Resultados");
    expect(md).toContain("crecimiento de ventas del 12%");
    const docx = (await app.renderOutput(s, job.id, job.outputs[0].id, "docx")).data as Buffer;
    expect(docx.subarray(0, 2).toString()).toBe("PK");

    // el Word quedó también en la carpeta de entrega, junto al insumo copiado
    const delivered = job.outputs[0].deliveredTo!;
    expect(delivered).toMatch(/^Clientes\/Rojas Muñoz\/Año 2026\/.*Informe anual\.docx$/);
    const listing = await app.folderListing(s, job.id);
    expect(listing.entries.map((e) => e.name).sort()).toEqual([delivered.split("/").pop(), "informe ñandú.txt"].sort());

    // «tomar de mi carpeta»: un archivo dejado en la carpeta entra a otro trabajo
    await app.storage.put(`${app.orgFolderRoot(s.org.id)}/Clientes/Rojas Muñoz/Año 2026/Resolución subsidio ejemplo - Rojas Muñoz.txt`, Buffer.from(text));
    const otro = await app.createJob(s, { templateId: "resumen", name: "Otro" });
    const browse = await app.browseFolder(s, "Clientes/Rojas Muñoz");
    expect(browse.entries).toEqual([{ name: "Año 2026", path: "Clientes/Rojas Muñoz/Año 2026", kind: "folder" }]);
    const imported = await app.importFromFolder(s, otro.id, ["Clientes/Rojas Muñoz/Año 2026/Resolución subsidio ejemplo - Rojas Muñoz.txt"]);
    expect(imported.files.map((f) => f.via)).toEqual(["folder"]);
    expect((await app.fileContent(s, otro.id, imported.files[0].id)).data.toString()).toBe(text);

    // borrar el trabajo borra su carpeta y lo que la app dejó en la carpeta de entrega (RF-75 · C6, S5)
    const jobPrefix = `${prefix}/orgs/${s.org.id}/trabajos/${job.id}/`;
    expect([...s3.objects.keys()].some((k) => k.startsWith(jobPrefix))).toBe(true);
    await app.deleteJob(s, job.id);
    expect([...s3.objects.keys()].some((k) => k.startsWith(jobPrefix))).toBe(false);
    const folderPrefix = `${prefix}/orgs/${s.org.id}/carpeta/`;
    expect(s3.objects.has(`${folderPrefix}${delivered}`)).toBe(false);
    expect(s3.objects.has(`${folderPrefix}Clientes/Rojas Muñoz/Año 2026/informe ñandú.txt`)).toBe(false);
    // lo que la persona dejó en la carpeta no se toca
    expect(s3.objects.has(`${folderPrefix}Clientes/Rojas Muñoz/Año 2026/Resolución subsidio ejemplo - Rojas Muñoz.txt`)).toBe(true);
  });
});
