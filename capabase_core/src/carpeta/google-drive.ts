/**
 * Carpeta `google_drive` (Spec RF-77): API de Drive v3 con `fetch`, sin SDK. Con el permiso `drive.file` la app solo ve
 * lo que ella creó, así que trabaja dentro de la carpeta que creó al conectar (S3). Un nombre ocupado prueba «(2)»,
 * «(3)»…; nunca reemplaza un archivo. Borra por el id que guardó, solo si `version` sigue igual. No trae `listar` ni
 * `leer` (respuesta INT-1 · P3). Todos sus datos quedan por confirmar con la cuenta real.
 */
import { randomBytes } from "node:crypto";
import {
  type CarpetaCliente,
  type ConfigConector,
  type Guardado,
  FallaProveedorCarpeta,
  MAX_NOMBRES_LIBRES,
  SUBIDA_MS,
  TokenConector,
  VUELTA_CARPETA,
  descartar,
  jsonDeRespuesta,
  nombreNumerado,
  nombreSeguro,
  pedir,
  segmentos,
} from "./contrato";

/** Lo que se confirma con la cuenta real de Google Cloud (`onedrive.md:30-31`: Google no tiene referencia leída) */
export const POR_CONFIRMAR_GOOGLE_DRIVE = {
  autorizacion: "https://accounts.google.com/o/oauth2/v2/auth",
  canje: "https://oauth2.googleapis.com/token",
  alcance: "https://www.googleapis.com/auth/drive.file",
  vuelta: VUELTA_CARPETA,
  /** Para recibir el token de renovación (S4) */
  autorizacionExtra: "access_type=offline&prompt=consent",
  api: "https://www.googleapis.com/drive/v3",
  crearCarpeta: "POST /drive/v3/files { name, mimeType: application/vnd.google-apps.folder, parents }",
  subida: "POST /upload/drive/v3/files?uploadType=multipart con la metadata (name, parents) y el contenido",
  borrar: "GET /drive/v3/files/{id}?fields=id,version y, si la versión sigue igual, DELETE /drive/v3/files/{id}",
  marca: "version del archivo creado; cambia con cualquier cambio, también al renombrar o mover",
} as const;

const NOMBRE = "Google Drive";
const API = POR_CONFIRMAR_GOOGLE_DRIVE.api;
const SUBIDA = "https://www.googleapis.com/upload/drive/v3/files";
const CARPETA_MIME = "application/vnd.google-apps.folder";

interface ArchivoDrive {
  id?: string;
  name?: string;
  version?: string | number;
  files?: ArchivoDrive[];
}

/** Un texto dentro de una consulta `q` de Drive: `\` y `'` escapados */
const literal = (s: string) => `'${s.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;

const consulta = (q: string) => `${API}/files?${new URLSearchParams({ q, fields: "files(id,name,version)", spaces: "drive" })}`;

/** Crea la carpeta de la app en la raíz de la unidad (con `drive.file` solo ve lo suyo, S3). Devuelve su id */
export async function raizGoogleDrive(accessToken: string, nombre: string): Promise<string> {
  const res = await pedir(`${API}/files?fields=id`, { method: "POST", headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" }, body: JSON.stringify({ name: nombreSeguro(nombre), mimeType: CARPETA_MIME }) }, NOMBRE);
  if (!res.ok) throw (descartar(res), new FallaProveedorCarpeta(res.status, `${NOMBRE} respondió ${res.status} al crear la carpeta`));
  const d = await jsonDeRespuesta<ArchivoDrive>(res);
  if (typeof d.id !== "string" || !d.id) throw new FallaProveedorCarpeta(res.status, `${NOMBRE} no devolvió la carpeta creada`);
  return d.id;
}

export function carpetaGoogleDrive(cfg: ConfigConector): CarpetaCliente {
  const t = new TokenConector(cfg, POR_CONFIRMAR_GOOGLE_DRIVE.canje, NOMBRE);

  /** Los hijos de `padre` con ese nombre (solo carpetas con `soloCarpetas`) */
  async function hijos(padre: string, nombre: string, soloCarpetas: boolean): Promise<ArchivoDrive[]> {
    const q = [`${literal(padre)} in parents`, `name = ${literal(nombre)}`, ...(soloCarpetas ? [`mimeType = ${literal(CARPETA_MIME)}`] : []), "trashed = false"].join(" and ");
    const res = await t.pedir(consulta(q));
    if (!res.ok) throw t.falla(res, "buscar en la carpeta");
    return ((await jsonDeRespuesta<ArchivoDrive>(res)).files ?? []).filter((f) => typeof f.id === "string");
  }

  /** El id de la carpeta de esa ruta bajo la raíz; con `crear`, crea las que faltan; sin él, `null` si falta alguna */
  async function carpetaDe(partes: string[], crear: boolean): Promise<string | null> {
    let id = cfg.raiz;
    for (const p of partes) {
      const [previa] = await hijos(id, p, true);
      if (previa) {
        id = previa.id!;
        continue;
      }
      if (!crear) return null;
      const res = await t.pedir(`${API}/files?fields=id`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: p, mimeType: CARPETA_MIME, parents: [id] }) });
      if (!res.ok) throw t.falla(res, "crear la carpeta");
      const d = await jsonDeRespuesta<ArchivoDrive>(res);
      if (typeof d.id !== "string" || !d.id) throw new FallaProveedorCarpeta(res.status, `${NOMBRE} no devolvió la carpeta creada`);
      id = d.id;
    }
    return id;
  }

  return {
    kind: "google_drive",
    async guardar(carpeta: string, nombre: string, bytes: Uint8Array): Promise<Guardado> {
      const dir = segmentos(carpeta);
      const base = nombreSeguro(nombre);
      const padre = (await carpetaDe(dir, true))!;
      for (let n = 1; n <= MAX_NOMBRES_LIBRES; n++) {
        const candidato = nombreNumerado(base, n);
        if ((await hijos(padre, candidato, false)).length) continue;
        const limite = `capabase-${randomBytes(12).toString("hex")}`;
        const cuerpo = Buffer.concat([
          Buffer.from(`--${limite}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: candidato, parents: [padre] })}\r\n--${limite}\r\nContent-Type: application/octet-stream\r\n\r\n`),
          Buffer.from(bytes),
          Buffer.from(`\r\n--${limite}--`),
        ]);
        const res = await t.pedir(`${SUBIDA}?uploadType=multipart&fields=id,version`, { method: "POST", headers: { "Content-Type": `multipart/related; boundary=${limite}` }, body: cuerpo as BodyInit }, SUBIDA_MS);
        if (!res.ok) throw t.falla(res, "subir el archivo");
        const d = await jsonDeRespuesta<ArchivoDrive>(res);
        if (typeof d.id !== "string" || !d.id || d.version === undefined) throw new FallaProveedorCarpeta(res.status, `${NOMBRE} no devolvió el archivo creado`);
        return { ruta: [...dir, candidato].join("/"), item: { id: d.id, marca: String(d.version) } };
      }
      throw new FallaProveedorCarpeta(409, `${NOMBRE}: no hay un nombre libre en la carpeta`);
    },
    async existe(ruta: string) {
      const partes = segmentos(ruta);
      if (!partes.length) return true;
      const padre = await carpetaDe(partes.slice(0, -1), false);
      if (!padre) return false;
      return (await hijos(padre, partes[partes.length - 1], false)).length > 0;
    },
    async borrar(item) {
      const url = `${API}/files/${encodeURIComponent(item.id)}`;
      const actual = await t.pedir(`${url}?fields=id,version,trashed`);
      if (actual.status === 404) return descartar(actual), "no_esta";
      if (!actual.ok) throw t.falla(actual, "consultar el archivo");
      const d = await jsonDeRespuesta<ArchivoDrive & { trashed?: boolean }>(actual);
      if (d.trashed) return "no_esta";
      if (String(d.version) !== item.marca) return "cambiado";
      const res = await t.pedir(url, { method: "DELETE" });
      descartar(res);
      if (res.status === 404) return "no_esta";
      if (!res.ok) throw t.falla(res, "borrar el archivo");
      return "borrado";
    },
  };
}
