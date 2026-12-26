/**
 * Tarea 67 · bloque 2 · RF-77 · batería de contrato de las tres carpetas (C1 a C6 y C27 a C29).
 *
 * Este archivo además exporta, para las otras pruebas de la carpeta del bloque, el simulador de OneDrive y Google Drive
 * (un `fetch` sin red que guarda los ítems y anota cada petición) y el mundo del motor. Sus casos solo se registran
 * cuando vitest corre este archivo (`PROPIO`), no cuando otra prueba lo importa. Datos inventados (RN-12).
 *
 * Forma de los adaptadores que fija esta prueba (la spec no dice los nombres):
 *   `carpetaInterna(storage, orgId)` de `src/carpeta/interna`
 *   `carpetaOneDrive(cfg)` de `src/carpeta/onedrive` y `carpetaGoogleDrive(cfg)` de `src/carpeta/google-drive`, con
 *     `cfg = { clientId, clientSecret, refreshToken, raiz (id de la carpeta elegida), guardarCredencial(refreshToken) }`
 *   `guardar(carpeta, nombre, bytes)` → `{ ruta, item?: { id, marca } }` · `existe(ruta)` · `borrar(item)` →
 *     `"borrado" | "cambiado" | "no_esta"` · `listar(ruta)` → `{ nombre, id, tamano }[]` · `leer(id, tope)` → bytes
 *   `AccesoVencidoCarpeta` de `src/carpeta/contrato`
 *   `POR_CONFIRMAR_ONEDRIVE` / `POR_CONFIRMAR_GOOGLE_DRIVE`: el permiso va en `alcance` (como `POR_CONFIRMAR_GOOGLE`)
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import type { Correo } from "../src/avisos/correo";
import type { GeneratedOutput, Job, Pack, Session, StoredFile } from "../src/types";

// ═════════════════════════ simulador de OneDrive y Google Drive ═════════════════════════
export interface ItemSim {
  id: string;
  nombre: string;
  padre: string | null;
  carpeta: boolean;
  bytes: Buffer;
  version: number;
  /** Tamaño que el listado anuncia, si difiere del real */
  anunciado?: number;
  /** La descarga entrega los bytes por tramos y no se cierra: quien lee tiene que cortar */
  sinFin?: boolean;
}
export interface PeticionSim {
  metodo: string;
  url: string;
  cabeceras: Record<string, string>;
  cuerpo: string;
}

const CARPETA_GOOGLE = "application/vnd.google-apps.folder";
const json = (data: unknown, status = 200, headers: Record<string, string> = {}) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", ...headers } });
const vacio = (status: number, headers: Record<string, string> = {}) => new Response(null, { status, headers });
const error = (status: number, code: string) => json({ error: { code, message: code } }, status);

export function simuladorCarpeta() {
  const items = new Map<string, ItemSim>([["root", { id: "root", nombre: "", padre: null, carpeta: true, bytes: Buffer.alloc(0), version: 1 }]]);
  const peticiones: PeticionSim[] = [];
  const sesiones = new Map<string, { padre: string; nombre: string; id?: string }>();
  const descargas = new Map<string, string>();
  let n = 0;

  const estado = {
    /** La renovación responde 400 `invalid_grant` */
    invalidGrant: false,
    /** Refresh token que entregan el canje y la renovación */
    canje: "rt-prueba-1",
    rotado: "rt-prueba-2",
    /** Status con que responde una petición al proveedor (nunca la del token) */
    falla: null as null | ((p: PeticionSim) => number | undefined),
    /** Id del próximo archivo creado */
    siguienteId: null as string | null,
    /** Elementos por página al listar en OneDrive */
    pagina: 200,
  };

  const hijos = (id: string) => [...items.values()].filter((i) => i.padre === id);
  const hijo = (id: string, nombre: string) => hijos(id).find((i) => i.nombre === nombre);
  const nuevo = (padre: string, nombre: string, carpeta: boolean, bytes: Buffer = Buffer.alloc(0)): ItemSim => {
    let id = `${carpeta ? "dir" : "od"}-${++n}`;
    if (!carpeta && estado.siguienteId) {
      id = estado.siguienteId;
      estado.siguienteId = null;
    }
    const item = { id, nombre, padre, carpeta, bytes, version: 1 };
    items.set(id, item);
    return item;
  };
  const asegurar = (desde: string, segmentos: string[]) => segmentos.reduce((id, s) => (hijo(id, s) ?? nuevo(id, s, true)).id, desde);
  const ruta = (id: string): string => {
    const i = items.get(id);
    if (!i || i.padre === null) return "";
    const antes = ruta(i.padre);
    return antes ? `${antes}/${i.nombre}` : i.nombre;
  };
  const buscar = (r: string): ItemSim | undefined => r.split("/").reduce<ItemSim | undefined>((i, s) => (i ? hijo(i.id, s) : undefined), items.get("root"));
  const quitar = (id: string) => {
    for (const h of hijos(id)) quitar(h.id);
    items.delete(id);
  };
  const libre = (padre: string, nombre: string) => {
    const punto = nombre.lastIndexOf(".");
    const [base, ext] = punto > 0 ? [nombre.slice(0, punto), nombre.slice(punto)] : [nombre, ""];
    let k = 1;
    while (hijo(padre, `${base} ${k}${ext}`)) k++;
    return `${base} ${k}${ext}`;
  };

  const graphItem = (i: ItemSim) => ({
    id: i.id,
    name: i.nombre,
    size: i.anunciado ?? i.bytes.length,
    eTag: `"{${i.id}},${i.version}"`,
    cTag: `"c:{${i.id}},${i.version}"`,
    parentReference: { id: i.padre, driveId: "drive-prueba" },
    ...(i.carpeta ? { folder: { childCount: hijos(i.id).length } } : { file: { mimeType: "application/octet-stream" } }),
  });
  const driveItem = (i: ItemSim) => ({
    id: i.id,
    name: i.nombre,
    parents: [i.padre],
    version: String(i.version),
    size: String(i.anunciado ?? i.bytes.length),
    mimeType: i.carpeta ? CARPETA_GOOGLE : "application/octet-stream",
    trashed: false,
  });

  const escribir = (padre: string, nombre: string, bytes: Buffer, conflicto: string): Response => {
    const previo = hijo(padre, nombre);
    if (previo && conflicto === "fail") return error(409, "nameAlreadyExists");
    if (previo && conflicto !== "rename") {
      previo.bytes = bytes;
      previo.version++;
      return json(graphItem(previo), 200);
    }
    return json(graphItem(nuevo(padre, previo ? libre(padre, nombre) : nombre, false, bytes)), 201);
  };

  const graph = (metodo: string, url: URL, cabeceras: Record<string, string>, cuerpo: Buffer): Response => {
    const limpia = url.pathname.replace(/^\/v1\.0/, "").replace(/^\/drives\/[^/]+/, "/me/drive");
    const m = /^\/me\/drive\/(root|items\/[^/:]+)(.*)$/.exec(limpia);
    if (!m) return error(404, "itemNotFound");
    const base = m[1] === "root" ? "root" : decodeURIComponent(m[1].slice(6));
    let resto = m[2];
    let sub: string[] = [];
    let accion = "";
    if (resto.startsWith(":/")) {
      resto = resto.slice(2);
      const corte = resto.lastIndexOf(":/");
      if (corte >= 0) [resto, accion] = [resto.slice(0, corte), resto.slice(corte + 2)];
      sub = resto.replace(/:$/, "").split("/").filter(Boolean).map(decodeURIComponent);
    } else accion = resto.replace(/^\//, "");
    if (!items.has(base)) return error(404, "itemNotFound");
    const actual = () => sub.reduce<ItemSim | undefined>((i, s) => (i ? hijo(i.id, s) : undefined), items.get(base));
    const texto = () => (cuerpo.length ? JSON.parse(cuerpo.toString("utf8")) : {});
    const conflictoUrl = url.searchParams.get("@microsoft.graph.conflictBehavior");

    if (accion === "content" && metodo === "PUT") {
      if (!sub.length) {
        const i = items.get(base)!;
        i.bytes = cuerpo;
        i.version++;
        return json(graphItem(i));
      }
      if (cabeceras["if-none-match"] === "*" && actual()) return error(412, "preconditionFailed");
      return escribir(asegurar(base, sub.slice(0, -1)), sub[sub.length - 1], cuerpo, conflictoUrl ?? "replace");
    }
    if (accion === "createUploadSession" && metodo === "POST") {
      const pedido = texto();
      const destino = sub.length ? { padre: asegurar(base, sub.slice(0, -1)), nombre: sub[sub.length - 1] } : { padre: base, nombre: pedido.item?.name as string };
      const conflicto = pedido.item?.["@microsoft.graph.conflictBehavior"] ?? conflictoUrl ?? "replace";
      if (hijo(destino.padre, destino.nombre) && conflicto === "fail") return error(409, "nameAlreadyExists");
      const uploadUrl = `https://subida.ejemplo/s-${++n}`;
      sesiones.set(uploadUrl, destino);
      return json({ uploadUrl });
    }
    const item = actual();
    if (!item) return error(404, "itemNotFound");
    if (accion === "children" && metodo === "GET") {
      const desde = Number(url.searchParams.get("$skiptoken") ?? 0);
      const todos = hijos(item.id);
      const hasta = desde + estado.pagina;
      return json({ value: todos.slice(desde, hasta).map(graphItem), ...(hasta < todos.length ? { "@odata.nextLink": `https://graph.microsoft.com/v1.0/me/drive/items/${item.id}/children?$skiptoken=${hasta}` } : {}) });
    }
    if (accion === "children" && metodo === "POST") {
      const pedido = texto();
      const previo = hijo(item.id, pedido.name);
      const conflicto = pedido["@microsoft.graph.conflictBehavior"] ?? conflictoUrl ?? "fail";
      if (previo && conflicto === "fail") return error(409, "nameAlreadyExists");
      return json(graphItem(nuevo(item.id, previo ? libre(item.id, pedido.name) : pedido.name, !!pedido.folder)), 201);
    }
    if (accion === "content" && metodo === "GET") {
      const tmp = `https://descarga.ejemplo/tmp-${descargas.size + 1}`;
      descargas.set(tmp, item.id);
      return vacio(302, { Location: tmp });
    }
    if (!accion && metodo === "GET") return json(graphItem(item));
    if (!accion && metodo === "DELETE") {
      const marca = cabeceras["if-match"];
      if (marca && marca !== graphItem(item).eTag) return error(412, "preconditionFailed");
      quitar(item.id);
      return vacio(204);
    }
    if (!accion && metodo === "PATCH") {
      item.nombre = texto().name ?? item.nombre;
      item.version++;
      return json(graphItem(item));
    }
    return error(400, "invalidRequest");
  };

  /** Las partes de un `multipart/related`: la primera es la metadata y la segunda, el contenido */
  const partes = (cuerpo: Buffer, tipo: string): Buffer[] => {
    const marca = `--${/boundary="?([^";]+)"?/i.exec(tipo)?.[1] ?? ""}`;
    const out: Buffer[] = [];
    for (let i = cuerpo.indexOf(marca); i >= 0; ) {
      const j = cuerpo.indexOf(marca, i + marca.length);
      if (j < 0) break;
      const parte = cuerpo.subarray(i + marca.length, j);
      out.push(parte.subarray(parte.indexOf("\r\n\r\n") + 4, parte.length - 2));
      i = j;
    }
    return out;
  };

  const drive = (metodo: string, url: URL, cabeceras: Record<string, string>, cuerpo: Buffer): Response => {
    const subida = url.pathname.startsWith("/upload/");
    const id = /\/drive\/v3\/files\/([^/]+)$/.exec(url.pathname)?.[1];
    const tipo = url.searchParams.get("uploadType");
    const meta = () => (cuerpo.length ? JSON.parse(cuerpo.toString("utf8")) : {});
    const crear = (m: { name?: string; parents?: string[]; mimeType?: string }, bytes: Buffer = Buffer.alloc(0)) =>
      json(driveItem(nuevo(m.parents?.[0] ?? "root", m.name ?? "sin nombre", m.mimeType === CARPETA_GOOGLE, bytes)));

    if (!id && metodo === "GET") {
      const q = url.searchParams.get("q") ?? "";
      const padre = /'([^']+)' in parents/.exec(q)?.[1];
      const nombre = /name\s*=\s*'((?:\\.|[^'\\])*)'/.exec(q)?.[1]?.replace(/\\(.)/g, "$1");
      const mime = /mimeType\s*(!?=)\s*'([^']+)'/.exec(q);
      const files = [...items.values()]
        .filter((i) => i.padre !== null && (!padre || i.padre === padre) && (nombre === undefined || i.nombre === nombre))
        .map(driveItem)
        .filter((f) => !mime || (mime[1] === "=" ? f.mimeType === mime[2] : f.mimeType !== mime[2]));
      return json({ files });
    }
    if (!id && metodo === "POST") {
      if (!subida) return crear(meta());
      if (tipo === "resumable") {
        const uploadUrl = `https://www.googleapis.com/subida/s-${++n}`;
        const m = meta();
        sesiones.set(uploadUrl, { padre: m.parents?.[0] ?? "root", nombre: m.name });
        return vacio(200, { Location: uploadUrl });
      }
      if (tipo === "media") return crear({}, cuerpo);
      const [m, bytes] = partes(cuerpo, cabeceras["content-type"] ?? "");
      return crear(JSON.parse(m.toString("utf8")), Buffer.from(bytes));
    }
    const item = id ? items.get(decodeURIComponent(id)) : undefined;
    if (!item) return error(404, "notFound");
    if (metodo === "GET") return url.searchParams.get("alt") === "media" ? new Response(new Uint8Array(item.bytes)) : json(driveItem(item));
    if (metodo === "DELETE") {
      quitar(item.id);
      return vacio(204);
    }
    if (metodo === "PATCH") {
      if (subida) item.bytes = tipo === "multipart" ? Buffer.from(partes(cuerpo, cabeceras["content-type"] ?? "")[1]) : cuerpo;
      else {
        const m = meta();
        if (m.trashed) {
          quitar(item.id);
          return json({ id: item.id, trashed: true });
        }
        item.nombre = m.name ?? item.nombre;
      }
      item.version++;
      return json(driveItem(item));
    }
    return error(400, "invalidRequest");
  };

  const responder = async (req: Request): Promise<Response> => {
    const url = new URL(req.url);
    const cabeceras = Object.fromEntries(req.headers);
    const cuerpo = req.body ? Buffer.from(await req.arrayBuffer()) : Buffer.alloc(0);
    const peticion: PeticionSim = { metodo: req.method, url: req.url, cabeceras, cuerpo: cuerpo.toString("utf8") };
    peticiones.push(peticion);
    const esToken = ["login.microsoftonline.com", "oauth2.googleapis.com"].includes(url.host) && url.pathname.endsWith("/token");
    if (esToken) {
      const grant = new URLSearchParams(cuerpo.toString("utf8")).get("grant_type");
      if (grant === "refresh_token" && estado.invalidGrant) return json({ error: "invalid_grant" }, 400);
      return json({ access_token: "at-prueba", token_type: "Bearer", expires_in: 3600, refresh_token: grant === "refresh_token" ? estado.rotado : estado.canje });
    }
    const status = estado.falla?.(peticion);
    if (status) return error(status, "serviceNotAvailable");
    const tmp = descargas.get(req.url);
    if (tmp) {
      const i = items.get(tmp)!;
      if (!i.sinFin) return new Response(new Uint8Array(i.bytes));
      let k = 0;
      return new Response(
        new ReadableStream<Uint8Array>({
          pull(c) {
            if (k >= i.bytes.length) return new Promise<void>(() => undefined);
            c.enqueue(new Uint8Array(i.bytes.subarray(k, (k += 5))));
          },
        }),
      );
    }
    const sesion = sesiones.get(req.url);
    if (sesion) return json(url.host === "subida.ejemplo" ? graphItem(nuevo(sesion.padre, sesion.nombre, false, cuerpo)) : driveItem(nuevo(sesion.padre, sesion.nombre, false, cuerpo)), 201);
    if (url.host === "graph.microsoft.com") return graph(req.method, url, cabeceras, cuerpo);
    if (url.host === "www.googleapis.com") return drive(req.method, url, cabeceras, cuerpo);
    return error(404, "desconocido");
  };

  const simFetch = async (entrada: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const req = new Request(entrada as string, init);
    const res = await responder(req);
    // como el `fetch` real: sin `redirect: "manual"` sigue el 302, y a otro origen no lleva `Authorization`
    const destino = res.headers.get("Location");
    if (res.status === 302 && destino && req.redirect === "follow") return responder(new Request(destino));
    return res;
  };

  return {
    fetch: simFetch as typeof fetch,
    peticiones,
    estado,
    item: (id: string) => items.get(id),
    buscar,
    ruta,
    quitar,
    /** Crea la carpeta (y las de en medio) y devuelve su id */
    carpeta: (r: string) => asegurar("root", r.split("/")),
    /** Un archivo que la app no creó */
    poner: (r: string, contenido: string | Buffer, extra: Partial<ItemSim> = {}) => {
      const s = r.split("/");
      const i = nuevo(asegurar("root", s.slice(0, -1)), s[s.length - 1], false, Buffer.from(contenido));
      return Object.assign(i, extra);
    },
    /** Alguien cambió el archivo fuera de la app */
    cambiar: (id: string) => {
      const i = items.get(id)!;
      i.version++;
      i.bytes = Buffer.concat([i.bytes, Buffer.from("!")]);
    },
    /** Peticiones que escriben en el proveedor (sin las del token) */
    escrituras: () => peticiones.filter((p) => p.metodo !== "GET" && !p.url.endsWith("/token")),
    borrados: () => peticiones.filter((p) => p.metodo === "DELETE"),
    archivos: () => [...items.values()].filter((i) => !i.carpeta).map((i) => ruta(i.id)).sort(),
  };
}
export type Sim = ReturnType<typeof simuladorCarpeta>;

// ═════════════════════════ mundo del motor ═════════════════════════
export type Reg = Record<string, any>;
export type Ent = { id: string } & Reg;
export type SalidaC = GeneratedOutput & { deliveredIn?: string; deliveredItem?: { id: string; marca: string }; folderError?: { reason: string; attempts: number; at: string }; replacedBy?: string };
export type ArchivoC = StoredFile & { folderCopyIn?: string; folderCopyItem?: { id: string; marca: string }; folderCopyError?: string };
export type TrabajoC = Omit<Job, "files" | "outputs"> & { files: ArchivoC[]; outputs: SalidaC[]; copiasExternasSueltas?: unknown; closing?: { status: string }; anonymizedAt?: string };

export const CLAVE_CARPETA = "clave-de-cifrado-de-prueba-0123456789abcdef";
export const APP_URL = "https://app.ejemplo.cl";
export const CARPETA = "Documentos Prueba";

export function variablesCarpeta(proveedores: Array<"onedrive" | "google_drive"> = ["onedrive"]) {
  vi.stubEnv("CAPABASE_CLAVE_CIFRADO", CLAVE_CARPETA);
  vi.stubEnv("CAPABASE_APP_URL", APP_URL);
  vi.stubEnv("CARPETA_ONEDRIVE_CLIENT_ID", proveedores.includes("onedrive") ? "cliente-od-prueba" : "");
  vi.stubEnv("CARPETA_ONEDRIVE_CLIENT_SECRET", proveedores.includes("onedrive") ? "secreto-od-inventado" : "");
  vi.stubEnv("CARPETA_GOOGLE_CLIENT_ID", proveedores.includes("google_drive") ? "cliente-gd-prueba" : "");
  vi.stubEnv("CARPETA_GOOGLE_CLIENT_SECRET", proveedores.includes("google_drive") ? "secreto-gd-inventado" : "");
}

const texto = (s: string) => () => [{ type: "paragraph" as const, runs: [{ text: s }] }];
const enCarpetaDe = (_d: unknown, ctx: { job: Job }) => `Clientes/${ctx.job.name}`;

function packCarpeta(): Pack {
  const base = { category: "Pruebas", description: "Plantilla fija de prueba", mode: "fixed" as const, review: "required" as const, fields: ["cliente.nombre"] };
  return {
    id: "carpeta",
    name: "Pack de carpeta",
    branding: { productName: "Producto Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
    documentTypes: [],
    fields: [
      { key: "cliente.nombre", label: "Nombre del cliente", type: "text", aliases: ["Nombre"] },
      { key: "registro.numero", label: "Número de registro", type: "text", humanReview: true, aliases: ["Número de registro"] },
    ],
    templates: [
      { ...base, id: "t", name: "Escritura", deliveryPath: enCarpetaDe, renderBlocks: texto("Documento de prueba"), fileName: (_d: unknown, ctx: { job: Job }) => `Escritura — ${ctx.job.name}` },
      { ...base, id: "sin", name: "Sin carpeta", renderBlocks: texto("Documento sin carpeta"), fileName: (_d: unknown, ctx: { job: Job }) => `Nota — ${ctx.job.name}` },
      { ...base, id: "doc", name: "Documento", deliveryPath: enCarpetaDe, companions: ["doc-borrador"], closing: { templateId: "doc-cierre", replaces: "doc-borrador" }, renderBlocks: texto("Documento"), fileName: () => "Documento" },
      { ...base, id: "doc-borrador", name: "Borrador del cierre", review: "none", hidden: true, deliveryPath: enCarpetaDe, renderBlocks: texto("Borrador"), fileName: () => "Cierre (borrador)" },
      { ...base, id: "doc-cierre", name: "Cierre", hidden: true, fields: ["cliente.nombre", "registro.numero"], deliveryPath: enCarpetaDe, renderBlocks: texto("Cierre"), fileName: () => "Cierre" },
    ],
  } as unknown as Pack;
}

/** El almacenamiento interno; con `caida`, la carpeta de entrega rechaza `put` */
export class AlmacenConCarpeta extends LocalStorage {
  caida: Error | null = null;
  /** Cada `put` pedido bajo `orgs/<org>/carpeta/`, también los rechazados */
  putsCarpeta: string[] = [];
  override async put(rel: string, data: Uint8Array | Buffer) {
    if (/^orgs\/[^/]+\/carpeta\//.test(rel)) {
      this.putsCarpeta.push(rel);
      if (this.caida) throw this.caida;
    }
    return super.put(rel, data);
  }
}

const temporales: string[] = [];
export async function limpiarMundos() {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
  for (const c of temporales.splice(0)) await fs.rm(c, { recursive: true, force: true });
}

interface Pedido {
  cookie?: string;
  body?: unknown;
  form?: FormData;
}

export async function mundoCarpeta() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "carpeta-"));
  temporales.push(tmp);
  const store = new MemoryStore();
  const storage = new AlmacenConCarpeta(path.join(tmp, "files"));
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  const app = new Capabase({ pack: packCarpeta(), dataDir: tmp, store, storage, gateway: new LocalGateway(), secret: "secreto-de-prueba", correo } as never);
  await app.whenReady();
  const h = createHandlers(app);

  const llamar = async (metodo: string, ruta: string, init: Pedido = {}) => {
    const [soloRuta] = ruta.split("?");
    const req = new Request(`http://localhost/api/${ruta}`, {
      method: metodo,
      headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
    });
    return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: soloRuta.split("/") }) });
  };
  const ok = async (metodo: string, ruta: string, init: Pedido = {}, status = 200): Promise<any> => {
    const res = await llamar(metodo, ruta, init);
    const cuerpo = await res.text();
    expect(res.status, `${metodo} ${ruta}: ${cuerpo}`).toBe(status);
    return JSON.parse(cuerpo);
  };
  const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

  const res = await llamar("POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@ejemplo.cl", password: "secreta123" } });
  expect(res.status).toBe(201);
  const alta = (await res.json()) as { org: { id: string }; user: { id: string } };
  const oid = alta.org.id;
  const admin = cookieDe(res);
  await store.collection<Ent>("users").update(alta.user.id, (u) => void (u.correoVerificado = true));
  const persona = async (email: string, role: "admin" | "editor" | "lector") => {
    await store.collection<Ent>("users").insert({ id: `usr_${email}`, orgId: oid, email, name: `Persona ${role}`, role, correoVerificado: true, passwordHash: await hashPassword("secreta456"), createdAt: new Date().toISOString() });
    const r = await llamar("POST", "auth/login", { body: { email, password: "secreta456" } });
    expect(r.status).toBe(200);
    return cookieDe(r);
  };
  const editor = await persona("editor@ejemplo.cl", "editor");
  const lector = await persona("lector@ejemplo.cl", "lector");
  const { session: s } = (await app.login("editor@ejemplo.cl", "secreta456")) as unknown as { session: Session };

  const jobs = store.paraEmpresa(oid).collection<Ent>("jobs");
  const conexiones = () => store.paraEmpresa(oid).collection<Ent>("conexiones_carpeta").find();
  const bitacora = () => store.paraEmpresa(oid).collection<Ent>("org_audit").find();
  const avisos = () => store.paraEmpresa(oid).collection<Ent>("avisos").find();
  const leer = async (id: string) => (await app.getJob(s, id)) as unknown as TrabajoC;
  const raiz = `orgs/${oid}/carpeta`;

  async function esperar(id: string, listo: (j: TrabajoC) => boolean) {
    const t0 = Date.now();
    for (;;) {
      const j = await leer(id);
      if (listo(j)) return j;
      if (Date.now() - t0 > 4_000) throw new Error(`timeout (estado ${j.status}, cierre ${j.closing?.status}, error ${j.error})`);
      await new Promise((r) => setTimeout(r, 20));
    }
  }
  const formulario = (nombre: string, contenido: string) => {
    const form = new FormData();
    form.append("files", new File([contenido], nombre, { type: "text/plain" }));
    return form;
  };
  const crear = async (nombre = "Cliente Prueba", templateId = "t"): Promise<TrabajoC> => ok("POST", "jobs", { cookie: editor, body: { templateId, name: nombre } }, 201);
  const subir = async (id: string, nombre: string, contenido: string): Promise<TrabajoC> => {
    const r = await ok("POST", `jobs/${id}/files`, { cookie: editor, form: formulario(nombre, contenido) });
    expect(r.rejected).toEqual([]);
    return r.job;
  };
  const confirmar = async (id: string) => {
    const j = await leer(id);
    const pend = Object.entries(j.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
    if (pend.length) await app.reviewFields(s, id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
  };
  /** Un trabajo en `pendiente_revision` sin pendientes */
  const leido = async (nombre = "Cliente Prueba", templateId = "t") => {
    const j = await crear(nombre, templateId);
    await subir(j.id, "ficha.txt", `Nombre: ${nombre}`);
    await ok("POST", `jobs/${j.id}/process`, { cookie: editor, body: {} });
    await esperar(j.id, (x) => x.status === "pendiente_revision");
    await confirmar(j.id);
    return leer(j.id);
  };
  const aprobar = async (id: string) => {
    await ok("POST", `jobs/${id}/approve`, { cookie: editor, body: {} });
    return esperar(id, (x) => x.status === "generada" || x.status === "error_generacion");
  };
  const generado = async (nombre = "Cliente Prueba", templateId = "t") => aprobar((await leido(nombre, templateId)).id);
  /** El cierre de un trabajo de la plantilla `doc`, ya generado */
  const cerrar = async (id: string) => {
    await ok("POST", `jobs/${id}/closing/files`, { cookie: editor, form: formulario("registro.txt", "Nombre: Cliente Prueba\nNúmero de registro: 4521") });
    await ok("POST", `jobs/${id}/closing/process`, { cookie: editor, body: {} });
    await esperar(id, (x) => x.closing?.status === "pendiente_revision");
    await confirmar(id);
    await ok("POST", `jobs/${id}/closing/approve`, { cookie: editor, body: {} });
    return esperar(id, (x) => ["generada", "error_generacion"].includes(x.closing?.status ?? ""));
  };
  /** Conecta la carpeta por las dos rutas, como lo hace una persona */
  const conectar = async (proveedor: "onedrive" | "google_drive" = "onedrive") => {
    const inicio = await llamar("POST", "carpeta/conectar", { cookie: admin, body: { proveedor, carpeta: CARPETA } });
    const cuerpo = await inicio.text();
    expect(inicio.status, `conectar: ${cuerpo}`).toBe(200);
    const url = new URL(JSON.parse(cuerpo).url);
    const extra = cookieDe(inicio);
    const vuelta = await llamar("GET", `carpeta/vuelta?code=cod-prueba&state=${encodeURIComponent(url.searchParams.get("state") ?? "")}`, { cookie: [admin, extra].filter(Boolean).join("; ") });
    expect(vuelta.status).toBe(303);
    expect(vuelta.headers.get("Location")).toMatch(/\/configuracion\/empresa\?carpeta=conectada$/);
    return url;
  };
  const leerArchivo = async (rel: string) => ((await storage.exists(`${raiz}/${rel}`)) ? await storage.get(`${raiz}/${rel}`) : null);

  return { app, h, store, storage, oid, raiz, admin, editor, lector, s, llamar, ok, persona, jobs, conexiones, bitacora, avisos, leer, esperar, formulario, crear, subir, confirmar, leido, aprobar, generado, cerrar, conectar, leerArchivo };
}
export type MundoCarpeta = Awaited<ReturnType<typeof mundoCarpeta>>;

/** Variables de prueba, simulador puesto como `fetch` y un mundo */
export async function mundoConSimulador(proveedores: Array<"onedrive" | "google_drive"> = ["onedrive"]) {
  variablesCarpeta(proveedores);
  const sim = simuladorCarpeta();
  vi.stubGlobal("fetch", sim.fetch);
  const m = await mundoCarpeta();
  return { m, sim };
}

// ═════════════════════════ batería de contrato ═════════════════════════
interface Carpeta {
  kind: string;
  guardar(carpeta: string, nombre: string, bytes: Buffer): Promise<{ ruta: string; item?: { id: string; marca: string } }>;
  existe(ruta: string): Promise<boolean>;
  borrar?(item: { id: string; marca: string }): Promise<"borrado" | "cambiado" | "no_esta">;
  listar?(ruta: string): Promise<Array<{ nombre: string; id: string; tamano: number }>>;
  leer?(id: string, tope: number): Promise<Buffer>;
}

const modulo = async (ruta: string) => (await import(/* @vite-ignore */ ruta)) as Reg;
const RUTA = "Mutuaria Uno/Proyecto Sur/Operación 1";
const NOMBRE = "escritura.docx";

async function externa(tipo: "onedrive" | "google_drive") {
  const sim = simuladorCarpeta();
  vi.stubGlobal("fetch", sim.fetch);
  const mod = await modulo(tipo === "onedrive" ? "../src/carpeta/onedrive" : "../src/carpeta/google-drive");
  const raiz = sim.carpeta(CARPETA);
  const guardadas: Array<{ token: string; antes: number }> = [];
  const carpeta = (tipo === "onedrive" ? mod.carpetaOneDrive : mod.carpetaGoogleDrive)({
    clientId: "cliente-prueba",
    clientSecret: "secreto-inventado",
    refreshToken: "rt-prueba-1",
    raiz,
    guardarCredencial: async (token: string) => void guardadas.push({ token, antes: sim.escrituras().length }),
  }) as Carpeta;
  return { sim, carpeta, guardadas, raiz };
}

async function interna() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "carpeta-contrato-"));
  temporales.push(tmp);
  const storage = new LocalStorage(path.join(tmp, "files"));
  const mod = await modulo("../src/carpeta/interna");
  return { storage, carpeta: mod.carpetaInterna(storage, "org_prueba") as Carpeta, raiz: "orgs/org_prueba/carpeta" };
}

const accesoVencido = async () => (await modulo("../src/carpeta/contrato")).AccesoVencidoCarpeta as new (...a: never[]) => Error;

const PROPIO = expect.getState().testPath?.endsWith("carpeta-contrato.test.ts") === true;

if (PROPIO) {
  describe("RF-77 · batería de contrato de la carpeta del cliente", () => {
    afterEach(limpiarMundos);

    it("C1 · guarda bajo la raíz con la ruta pedida", async () => {
      const i = await interna();
      const r = await i.carpeta.guardar(RUTA, NOMBRE, Buffer.from("uno"));
      expect(i.carpeta.kind).toBe("interna");
      expect(r.ruta).toBe(`${RUTA}/${NOMBRE}`);
      expect(r.item).toBeUndefined();
      expect((await i.storage.get(`${i.raiz}/${RUTA}/${NOMBRE}`)).toString("utf8")).toBe("uno");
      expect(await i.carpeta.existe(`${RUTA}/${NOMBRE}`)).toBe(true);

      for (const tipo of ["onedrive", "google_drive"] as const) {
        const e = await externa(tipo);
        const x = await e.carpeta.guardar(RUTA, NOMBRE, Buffer.from("uno"));
        expect(e.carpeta.kind, tipo).toBe(tipo);
        expect(x.ruta, tipo).toBe(`${RUTA}/${NOMBRE}`);
        const item = e.sim.buscar(`${CARPETA}/${RUTA}/${NOMBRE}`)!;
        expect(item, tipo).toBeDefined();
        expect(item.bytes.toString("utf8"), tipo).toBe("uno");
        expect(e.sim.archivos(), tipo).toEqual([`${CARPETA}/${RUTA}/${NOMBRE}`]);
        expect(x.item?.id, tipo).toBe(item.id);
        expect(x.item?.marca, tipo).toContain(tipo === "onedrive" ? `,${item.version}` : String(item.version));
        expect(await e.carpeta.existe(`${RUTA}/${NOMBRE}`), tipo).toBe(true);
      }
    });

    it("C2 · un nombre ocupado da (2) y no toca el previo", async () => {
      const i = await interna();
      await i.storage.put(`${i.raiz}/${RUTA}/${NOMBRE}`, Buffer.from("previo"));
      expect((await i.carpeta.guardar(RUTA, NOMBRE, Buffer.from("nuevo"))).ruta).toBe(`${RUTA}/escritura (2).docx`);
      expect((await i.storage.get(`${i.raiz}/${RUTA}/${NOMBRE}`)).toString("utf8")).toBe("previo");

      for (const tipo of ["onedrive", "google_drive"] as const) {
        const e = await externa(tipo);
        const previo = e.sim.poner(`${CARPETA}/${RUTA}/${NOMBRE}`, "previo");
        const x = await e.carpeta.guardar(RUTA, NOMBRE, Buffer.from("nuevo"));
        expect(x.ruta, tipo).toBe(`${RUTA}/escritura (2).docx`);
        expect(e.sim.item(previo.id)?.bytes.toString("utf8"), tipo).toBe("previo");
        expect(e.sim.buscar(`${CARPETA}/${RUTA}/escritura (2).docx`)?.bytes.toString("utf8"), tipo).toBe("nuevo");
        expect(e.sim.peticiones.filter((p) => ["PUT", "PATCH", "DELETE"].includes(p.metodo) && p.url.includes(previo.id)), tipo).toEqual([]);
        for (const p of e.sim.peticiones) expect(`${decodeURIComponent(p.url)} ${p.cuerpo}`, tipo).not.toMatch(/conflictBehavior["'=:\s]+replace/);
      }
    });

    it("C3 · rechaza una ruta que sale de la raíz", async () => {
      const i = await interna();
      await expect(i.carpeta.guardar("../otra", "x.docx", Buffer.from("x"))).rejects.toMatchObject({ status: 400, message: "Ruta no permitida" });
      expect(await i.storage.exists("orgs/org_prueba/otra/x.docx")).toBe(false);
      for (const tipo of ["onedrive", "google_drive"] as const) {
        const e = await externa(tipo);
        await expect(e.carpeta.guardar("../otra", "x.docx", Buffer.from("x")), tipo).rejects.toMatchObject({ status: 400, message: "Ruta no permitida" });
        expect(e.sim.peticiones, tipo).toEqual([]);
      }
    });

    it("C4 · el acceso vencido sale como AccesoVencidoCarpeta", async () => {
      for (const tipo of ["onedrive", "google_drive"] as const) {
        const e = await externa(tipo);
        e.sim.estado.invalidGrant = true;
        // La clase se resuelve antes de crear la promesa: si no, rechaza sin manejador mientras carga el módulo
        const Vencido = await accesoVencido();
        await expect(e.carpeta.guardar(RUTA, NOMBRE, Buffer.from("x")), tipo).rejects.toBeInstanceOf(Vencido);
        expect(e.sim.peticiones.filter((p) => p.url.endsWith("/token")).length, tipo).toBeGreaterThan(0);
        expect(e.sim.escrituras(), tipo).toEqual([]);
      }
    });

    it("C5 · el token rotado se entrega para guardarlo", async () => {
      for (const tipo of ["onedrive", "google_drive"] as const) {
        const e = await externa(tipo);
        await e.carpeta.guardar(RUTA, NOMBRE, Buffer.from("x"));
        expect(e.guardadas[0], tipo).toEqual({ token: "rt-prueba-2", antes: 0 });
        expect(e.sim.escrituras().length, tipo).toBeGreaterThan(0);
      }
    });

    it("C6 · permiso mínimo y tabla por confirmar", async () => {
      const od = (await modulo("../src/carpeta/onedrive")).POR_CONFIRMAR_ONEDRIVE as Reg;
      const gd = (await modulo("../src/carpeta/google-drive")).POR_CONFIRMAR_GOOGLE_DRIVE as Reg;
      expect(od.alcance).toBe("offline_access Files.ReadWrite");
      expect(gd.alcance).toBe("https://www.googleapis.com/auth/drive.file");
      for (const [tabla, claves] of [
        [od, ["autorizacion", "canje", "borrar", "marca", "listar", "leer"]],
        [gd, ["autorizacion", "canje", "borrar", "marca"]],
      ] as const) {
        expect(tabla.vuelta).toBe("/api/carpeta/vuelta");
        for (const k of claves) expect(tabla[k], k).toBeTruthy();
      }
    });

    it("C27 · listar y leer, con tope", async () => {
      const i = await interna();
      await i.storage.put(`${i.raiz}/Entrada/a.pdf`, Buffer.from("abc"));
      await i.storage.put(`${i.raiz}/Entrada/sub/b.pdf`, Buffer.from("b"));
      const od = await externa("onedrive");
      od.sim.poner(`${CARPETA}/Entrada/a.pdf`, "abc");
      od.sim.poner(`${CARPETA}/Entrada/sub/b.pdf`, "b");

      for (const [tipo, c] of [["interna", i.carpeta], ["onedrive", od.carpeta]] as const) {
        const lista = await c.listar!("Entrada");
        expect(lista, tipo).toEqual([{ nombre: "a.pdf", tamano: 3, id: expect.any(String) }]);
        expect((await c.leer!(lista[0].id, 10)).toString("utf8"), tipo).toBe("abc");
        od.sim.peticiones.length = 0;
        await expect(c.leer!(lista[0].id, 2), tipo).rejects.toMatchObject({ status: 413 });
        expect(od.sim.peticiones.filter((p) => /\/content|descarga\.ejemplo/.test(p.url)), tipo).toEqual([]);
        await expect(c.listar!("../x"), tipo).rejects.toMatchObject({ status: 400, message: "Ruta no permitida" });
        expect(await c.listar!("No Existe"), tipo).toEqual([]);
      }
      const gd = await externa("google_drive");
      expect(gd.carpeta.listar).toBeUndefined();
      expect(gd.carpeta.leer).toBeUndefined();
    });

    it("C28 · OneDrive pagina y descarga sin Authorization", async () => {
      const e = await externa("onedrive");
      e.sim.estado.pagina = 1;
      e.sim.poner(`${CARPETA}/Entrada/uno.pdf`, "abc");
      e.sim.poner(`${CARPETA}/Entrada/dos.pdf`, "01234567890123456789", { anunciado: 4, sinFin: true });
      const lista = await e.carpeta.listar!("Entrada");
      expect(lista.map((a) => a.nombre).sort()).toEqual(["dos.pdf", "uno.pdf"]);
      await expect(e.carpeta.leer!(lista.find((a) => a.nombre === "dos.pdf")!.id, 10)).rejects.toMatchObject({ status: 413 });
      const descargas = e.sim.peticiones.filter((p) => p.url === "https://descarga.ejemplo/tmp-1");
      expect(descargas).toHaveLength(1);
      expect(descargas[0].cabeceras).not.toHaveProperty("authorization");
    });

    it("C29 · borrar solo lo que sigue sin cambios", async () => {
      for (const tipo of ["onedrive", "google_drive"] as const) {
        const e = await externa(tipo);
        const igual = (await e.carpeta.guardar(RUTA, "igual.docx", Buffer.from("igual"))).item!;
        const cambiado = (await e.carpeta.guardar(RUTA, "cambiado.docx", Buffer.from("cambiado"))).item!;
        const ausente = (await e.carpeta.guardar(RUTA, "ausente.docx", Buffer.from("ausente"))).item!;
        e.sim.cambiar(cambiado.id);
        e.sim.quitar(ausente.id);

        expect(await e.carpeta.borrar!(igual), tipo).toBe("borrado");
        expect(e.sim.item(igual.id), tipo).toBeUndefined();
        if (tipo === "onedrive") expect(e.sim.borrados().find((p) => p.url.includes(igual.id))?.cabeceras["if-match"]).toBe(igual.marca);
        expect(await e.carpeta.borrar!(cambiado), tipo).toBe("cambiado");
        expect(e.sim.item(cambiado.id)?.bytes.toString("utf8"), tipo).toBe("cambiado!");
        expect(await e.carpeta.borrar!(ausente), tipo).toBe("no_esta");

        const otra = await externa(tipo);
        otra.sim.estado.invalidGrant = true;
        const Vencido = await accesoVencido();
        await expect(otra.carpeta.borrar!(cambiado), tipo).rejects.toBeInstanceOf(Vencido);
      }
      const i = await interna();
      expect(i.carpeta.borrar).toBeUndefined();
    });
  });
}
