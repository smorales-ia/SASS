/**
 * Carpeta `onedrive` (Spec RF-77): Microsoft Graph con `fetch`, sin SDK. Escribe solo bajo la carpeta elegida (su id),
 * con `conflictBehavior=fail` para no pisar nunca un archivo: un nombre ocupado prueba «(2)», «(3)»… Borra por el id que
 * guardó al crear, con `If-Match` y solo si la marca (`eTag`) sigue igual. Lista con `@odata.nextLink` y descarga desde
 * la dirección temporal sin `Authorization` (`capa_estructura_sass/referencias/onedrive.md`).
 */
import { HttpError, textoTope } from "../util/misc";
import {
  type ArchivoCarpeta,
  type CarpetaCliente,
  type ConfigConector,
  type Guardado,
  FallaProveedorCarpeta,
  MAX_NOMBRES_LIBRES,
  SUBIDA_MS,
  TokenConector,
  VUELTA_CARPETA,
  bytesDeRespuesta,
  descartar,
  jsonDeRespuesta,
  nombreNumerado,
  nombreSeguro,
  pedir,
  segmentos,
} from "./contrato";

/** Lo que se confirma con la cuenta real de Microsoft (`onedrive.md` «Por confirmar», plan §5 C.3) */
export const POR_CONFIRMAR_ONEDRIVE = {
  autorizacion: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
  canje: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
  alcance: "offline_access Files.ReadWrite",
  vuelta: VUELTA_CARPETA,
  api: "https://graph.microsoft.com/v1.0/me/drive",
  crearCarpeta: "POST /me/drive/root/children { name, folder: {}, @microsoft.graph.conflictBehavior: fail }; si ya existe, se usa",
  subida: "PUT /me/drive/items/{raíz}:/{ruta}:/content?@microsoft.graph.conflictBehavior=fail (hasta 4 MB); más grande, createUploadSession",
  borrar: "DELETE /me/drive/items/{id} con If-Match: {eTag}; 412 = cambiado",
  marca: "eTag del ítem que devolvió la subida; cambia con cualquier cambio, también al renombrar o mover",
  listar: "GET /me/drive/items/{raíz}:/{ruta}:/children, 200 por página, sigue en @odata.nextLink",
  leer: "GET /me/drive/items/{id}/content → 302 a una dirección temporal que se pide sin Authorization",
} as const;

const NOMBRE = "OneDrive";
const API = POR_CONFIRMAR_ONEDRIVE.api;
/** Hasta este tamaño la subida va en un solo `PUT`; más grande, por sesión de subida */
const SUBIDA_SIMPLE = 4 * 1024 * 1024;

interface ItemGraph {
  id?: string;
  name?: string;
  size?: number;
  eTag?: string;
  file?: unknown;
  folder?: unknown;
  "@odata.nextLink"?: string;
  value?: ItemGraph[];
  uploadUrl?: string;
}

const enc = (partes: string[]) => partes.map(encodeURIComponent).join("/");

/** La dirección de un ítem bajo la raíz por su ruta (`items/{raíz}:/a/b:`) */
const porRuta = (raiz: string, partes: string[], accion = "") => `${API}/items/${encodeURIComponent(raiz)}${partes.length ? `:/${enc(partes)}:` : ""}${accion ? `/${accion}` : ""}`;

/** Un ítem con su id y su marca, o falla */
function itemDe(datos: ItemGraph, status: number) {
  if (typeof datos.id !== "string" || !datos.id || typeof datos.eTag !== "string") throw new FallaProveedorCarpeta(status, `${NOMBRE} no devolvió el ítem creado`);
  return { id: datos.id, marca: datos.eTag };
}

/** Prepara la carpeta elegida en la raíz de la unidad: si ya existe, la usa; si no, la crea. Devuelve su id */
export async function raizOneDrive(accessToken: string, nombre: string): Promise<string> {
  const auth = { Authorization: `Bearer ${accessToken}` };
  const buscar = async () => {
    const res = await pedir(`${API}/root:/${enc([nombreSeguro(nombre)])}:`, { headers: auth }, NOMBRE);
    if (res.status === 404) return descartar(res), null;
    if (!res.ok) throw (descartar(res), new FallaProveedorCarpeta(res.status, `${NOMBRE} respondió ${res.status} al buscar la carpeta`));
    const d = await jsonDeRespuesta<ItemGraph>(res);
    return d.folder && typeof d.id === "string" ? d.id : null;
  };
  const previa = await buscar();
  if (previa) return previa;
  const res = await pedir(`${API}/root/children`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ name: nombreSeguro(nombre), folder: {}, "@microsoft.graph.conflictBehavior": "fail" }) }, NOMBRE);
  if (res.status === 409) {
    descartar(res);
    const otra = await buscar();
    if (otra) return otra;
  }
  if (!res.ok) throw (descartar(res), new FallaProveedorCarpeta(res.status, `${NOMBRE} respondió ${res.status} al crear la carpeta`));
  const d = await jsonDeRespuesta<ItemGraph>(res);
  if (typeof d.id !== "string" || !d.id) throw new FallaProveedorCarpeta(res.status, `${NOMBRE} no devolvió la carpeta creada`);
  return d.id;
}

export function carpetaOneDrive(cfg: ConfigConector): CarpetaCliente {
  const t = new TokenConector(cfg, POR_CONFIRMAR_ONEDRIVE.canje, NOMBRE, { scope: POR_CONFIRMAR_ONEDRIVE.alcance });

  /** Sube a una ruta que no existe; `null` si el nombre ya está ocupado (409) */
  async function subir(partes: string[], bytes: Uint8Array): Promise<ItemGraph | null> {
    if (bytes.byteLength <= SUBIDA_SIMPLE) {
      const res = await t.pedir(`${porRuta(cfg.raiz, partes, "content")}?@microsoft.graph.conflictBehavior=fail`, { method: "PUT", headers: { "Content-Type": "application/octet-stream" }, body: bytes as BodyInit }, SUBIDA_MS);
      if (res.status === 409) return descartar(res), null;
      if (!res.ok) throw t.falla(res, "subir el archivo");
      return jsonDeRespuesta<ItemGraph>(res);
    }
    const sesion = await t.pedir(porRuta(cfg.raiz, partes, "createUploadSession"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ item: { "@microsoft.graph.conflictBehavior": "fail" } }) });
    if (sesion.status === 409) return descartar(sesion), null;
    if (!sesion.ok) throw t.falla(sesion, "abrir la subida");
    const { uploadUrl } = await jsonDeRespuesta<ItemGraph>(sesion);
    if (typeof uploadUrl !== "string" || !uploadUrl.startsWith("https://")) throw new FallaProveedorCarpeta(sesion.status, `${NOMBRE} no entregó la dirección de subida`);
    // la dirección de la sesión ya lleva su permiso: no se le manda el token
    const res = await pedir(uploadUrl, { method: "PUT", headers: { "Content-Range": `bytes 0-${bytes.byteLength - 1}/${bytes.byteLength}` }, body: bytes as BodyInit }, NOMBRE, SUBIDA_MS);
    if (res.status === 409) return descartar(res), null;
    if (!res.ok) throw (descartar(res), new FallaProveedorCarpeta(res.status, `${NOMBRE} respondió ${res.status} al subir el archivo`));
    return jsonDeRespuesta<ItemGraph>(res);
  }

  return {
    kind: "onedrive",
    async guardar(carpeta: string, nombre: string, bytes: Uint8Array): Promise<Guardado> {
      const dir = segmentos(carpeta);
      const base = nombreSeguro(nombre);
      for (let n = 1; n <= MAX_NOMBRES_LIBRES; n++) {
        const candidato = nombreNumerado(base, n);
        const creado = await subir([...dir, candidato], bytes);
        if (!creado) continue;
        return { ruta: [...dir, candidato].join("/"), item: itemDe(creado, 201) };
      }
      throw new FallaProveedorCarpeta(409, `${NOMBRE}: no hay un nombre libre en la carpeta`);
    },
    async existe(ruta: string) {
      const partes = segmentos(ruta);
      const res = await t.pedir(porRuta(cfg.raiz, partes));
      descartar(res);
      if (res.status === 404) return false;
      if (!res.ok) throw t.falla(res, "buscar el archivo");
      return true;
    },
    async borrar(item) {
      const url = `${API}/items/${encodeURIComponent(item.id)}`;
      const actual = await t.pedir(url);
      if (actual.status === 404) return descartar(actual), "no_esta";
      if (!actual.ok) throw t.falla(actual, "consultar el archivo");
      const { eTag } = await jsonDeRespuesta<ItemGraph>(actual);
      if (eTag !== item.marca) return "cambiado";
      const res = await t.pedir(url, { method: "DELETE", headers: { "If-Match": item.marca } });
      descartar(res);
      if (res.status === 404) return "no_esta";
      if (res.status === 412) return "cambiado";
      if (!res.ok) throw t.falla(res, "borrar el archivo");
      return "borrado";
    },
    async listar(ruta: string): Promise<ArchivoCarpeta[]> {
      const partes = segmentos(ruta);
      const out: ArchivoCarpeta[] = [];
      let url: string | undefined = porRuta(cfg.raiz, partes, "children");
      for (let pagina = 0; url && pagina < 1000; pagina++) {
        const res: Response = await t.pedir(url);
        if (res.status === 404 && pagina === 0) return descartar(res), [];
        if (!res.ok) throw t.falla(res, "listar la carpeta");
        const d: ItemGraph = await jsonDeRespuesta<ItemGraph>(res);
        for (const i of d.value ?? []) if (i.file && typeof i.id === "string" && typeof i.name === "string") out.push({ nombre: i.name, id: i.id, tamano: typeof i.size === "number" ? i.size : 0 });
        const siguiente: string | undefined = d["@odata.nextLink"];
        // el token solo viaja a Graph
        url = typeof siguiente === "string" && siguiente.startsWith("https://graph.microsoft.com/") ? siguiente : undefined;
      }
      return out;
    },
    async leer(id: string, tope: number): Promise<Buffer> {
      const url = `${API}/items/${encodeURIComponent(id)}`;
      const meta = await t.pedir(url);
      if (meta.status === 404) throw (descartar(meta), new HttpError(404, "El archivo ya no está disponible"));
      if (!meta.ok) throw t.falla(meta, "consultar el archivo");
      const { size } = await jsonDeRespuesta<ItemGraph>(meta);
      // el tamaño listado ya pasa el tope: no se pide el contenido
      if (typeof size === "number" && size > tope) throw new HttpError(413, textoTope(tope));
      const res = await t.pedir(`${url}/content`, { redirect: "manual" });
      let cuerpo = res;
      if (res.status >= 300 && res.status < 400) {
        descartar(res);
        const destino = res.headers.get("location");
        if (!destino || !destino.startsWith("https://")) throw new FallaProveedorCarpeta(res.status, `${NOMBRE} no entregó la dirección de descarga`);
        // la dirección temporal se pide sin `Authorization` (`onedrive.md:19-20`)
        cuerpo = await pedir(destino, {}, NOMBRE, SUBIDA_MS);
      }
      if (!cuerpo.ok) throw (descartar(cuerpo), new FallaProveedorCarpeta(cuerpo.status, `${NOMBRE} respondió ${cuerpo.status} al descargar el archivo`));
      return bytesDeRespuesta(cuerpo, tope);
    },
  };
}
