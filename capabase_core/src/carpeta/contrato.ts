/**
 * Carpeta del cliente (Spec RF-77 · ADR-050): la carpeta de entrega separada del almacenamiento interno, detrás de una
 * sola interfaz con tres implementaciones (`interna`, `onedrive` y `google_drive`). Aquí viven el contrato, los errores
 * propios y las piezas que comparten los conectores externos (rutas seguras, cuerpos con tope y la renovación del token).
 *
 * - La app escribe solo bajo la carpeta elegida, con la ruta que pide quien llama; `..` se rechaza con 400 «Ruta no
 *   permitida» antes de llamar a nadie. Un nombre ocupado da «(2)», «(3)»…: nunca se pisa un archivo.
 * - El acceso vencido (la renovación responde `invalid_grant`, o el proveedor 401) sale como `AccesoVencidoCarpeta`;
 *   cualquier otra falla del proveedor, como `FallaProveedorCarpeta`, cuyo texto nunca llega a la pantalla (RF-76 · S3).
 * - Todo cuerpo que llega del proveedor se lee con tope (RO-110).
 */
import { type ItemCarpeta, NOMBRE_PROVEEDOR_CARPETA, type ProveedorCarpeta } from "../types";
import { HttpError, numberedName, textoTope } from "../util/misc";

export type { EstadoCarpeta, ItemCarpeta, ProveedorCarpeta } from "../types";

/** El tipo de una carpeta: la interna o uno de los proveedores externos */
export type TipoCarpeta = "interna" | ProveedorCarpeta;

/** Lo que devuelve `borrar`: borrado, el ítem cambió desde que la app lo creó (se deja) o ya no está */
export type ResultadoBorrado = "borrado" | "cambiado" | "no_esta";

/** Un archivo del primer nivel de una carpeta (`listar`); en la interna, `id` es su ruta relativa (RF-77 · S20) */
export interface ArchivoCarpeta {
  nombre: string;
  id: string;
  tamano: number;
}

/** Lo que guarda `guardar`: la ruta relativa a la raíz y, en los externos, el id y la marca de cambio del ítem creado */
export interface Guardado {
  ruta: string;
  item?: ItemCarpeta;
}

export interface CarpetaCliente {
  readonly kind: TipoCarpeta;
  /** Guarda `bytes` en `carpeta/nombre` (o en el primer nombre libre) bajo la raíz */
  guardar(carpeta: string, nombre: string, bytes: Uint8Array): Promise<Guardado>;
  existe(ruta: string): Promise<boolean>;
  /** Solo los externos: borra el ítem por su id si su marca sigue igual */
  borrar?(item: ItemCarpeta): Promise<ResultadoBorrado>;
  /** Interna y OneDrive (respuesta INT-1 · P3): los archivos del primer nivel; una carpeta que no existe da `[]` */
  listar?(ruta: string): Promise<ArchivoCarpeta[]>;
  /** Interna y OneDrive: los bytes, o 413 apenas pasan el tope */
  leer?(id: string, tope: number): Promise<Buffer>;
}

/** El acceso a la carpeta externa venció: la app avisa y guarda en la interna (RF-77 · S7) */
export class AccesoVencidoCarpeta extends Error {
  constructor() {
    super("El acceso a la carpeta venció");
    this.name = "AccesoVencidoCarpeta";
  }
}

/** Cualquier otra falla del proveedor; su texto solo va al log (nunca el cuerpo ni un token) */
export class FallaProveedorCarpeta extends Error {
  constructor(
    public status: number,
    mensaje: string,
  ) {
    super(mensaje);
    this.name = "FallaProveedorCarpeta";
  }
}

/** El nombre visible de cada proveedor (avisos, bitácora y pantalla): el de `types.ts`, que también usa el SDK */
export const NOMBRE_PROVEEDOR: Record<ProveedorCarpeta, string> = NOMBRE_PROVEEDOR_CARPETA;

export const PROVEEDORES_CARPETA: readonly ProveedorCarpeta[] = ["onedrive", "google_drive"];

/** La URI de vuelta del proveedor, después de `CAPABASE_APP_URL` (una sola para los dos, RF-77 · S2) */
export const VUELTA_CARPETA = "/api/carpeta/vuelta";

const RUTA_NO_PERMITIDA = "Ruta no permitida";

/** Los segmentos de una ruta relativa: sin vacíos ni «.»; un «..» rechaza con 400 «Ruta no permitida» */
export function segmentos(ruta: string): string[] {
  return String(ruta ?? "")
    .split(/[\\/]+/)
    .filter((p) => p && p !== ".")
    .map((p) => {
      if (p === "..") throw new HttpError(400, RUTA_NO_PERMITIDA);
      return p;
    });
}

/** Un nombre de archivo de un solo segmento (sin separadores ni «..») */
export function nombreSeguro(nombre: string): string {
  const s = segmentos(nombre);
  if (s.length !== 1) throw new HttpError(400, RUTA_NO_PERMITIDA);
  return s[0];
}

/** El nombre tal cual (n = 1) o «{base} ({n}).{ext}», la copia número `n` (`numberedName`, RF-62 · S6) */
export function nombreNumerado(nombre: string, n: number): string {
  return n <= 1 ? nombre : numberedName(nombre, n);
}

/** Tope de los nombres que se prueban antes de rendirse (nunca se pisa: pasado el tope, falla) */
export const MAX_NOMBRES_LIBRES = 200;

/** Tope de una respuesta JSON de un proveedor (RO-110) */
const TOPE_JSON = 2 * 1024 * 1024;

/** Los bytes de una respuesta, cortando apenas pasan el tope: 413 sin leer el resto (RO-110) */
export async function bytesDeRespuesta(res: Response, tope: number, error: () => Error = () => new HttpError(413, textoTope(tope))): Promise<Buffer> {
  const largo = Number(res.headers.get("content-length"));
  if (Number.isFinite(largo) && largo > tope) {
    void res.body?.cancel().catch(() => undefined);
    throw error();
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
      // no se espera la cancelación: un flujo que no termina no frena la respuesta
      void lector.cancel().catch(() => undefined);
      throw error();
    }
    trozos.push(value);
  }
  return Buffer.concat(trozos);
}

/** El JSON de una respuesta con tope; ilegible, `{}` */
export async function jsonDeRespuesta<T = Record<string, unknown>>(res: Response): Promise<T> {
  const bytes = await bytesDeRespuesta(res, TOPE_JSON, () => new FallaProveedorCarpeta(res.status, "La respuesta del proveedor es demasiado grande"));
  try {
    const v: unknown = JSON.parse(bytes.toString("utf8"));
    return (v && typeof v === "object" ? v : {}) as T;
  } catch {
    return {} as T;
  }
}

/** Descarta el cuerpo de una respuesta que no se lee */
export function descartar(res: Response): void {
  void res.body?.cancel().catch(() => undefined);
}

/** Tiempo máximo de una petición al proveedor y de una subida */
export const PETICION_MS = 30_000;
export const SUBIDA_MS = 120_000;

/** `fetch` con tiempo máximo; una falla de red es una `FallaProveedorCarpeta` sin detalles */
export async function pedir(url: string, init: RequestInit, nombre: string, ms = PETICION_MS): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(ms) });
  } catch {
    throw new FallaProveedorCarpeta(0, `${nombre} no respondió`);
  }
}

/** Lo que el conector externo necesita de la conexión de la empresa */
export interface ConfigConector {
  clientId: string;
  clientSecret: string;
  /** El token de renovación vigente (descifrado) */
  refreshToken: string;
  /** Id de la carpeta elegida en la unidad del cliente */
  raiz: string;
  /** Guarda el token de renovación nuevo cuando el proveedor lo rota (`onedrive.md:12`) */
  guardarCredencial(refreshToken: string): Promise<void>;
}

/** Respuesta del servidor de tokens (canje o renovación) */
export interface RespuestaToken {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  error?: string;
}

/**
 * `POST` al servidor de tokens con cuerpo de formulario. 400 o 401 con `invalid_grant` es acceso vencido; otra falla,
 * `FallaProveedorCarpeta` sin el cuerpo ni el secreto
 */
export async function pedirToken(url: string, form: Record<string, string>, nombre: string): Promise<RespuestaToken> {
  const res = await pedir(url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: new URLSearchParams(form).toString() }, nombre);
  const datos = await jsonDeRespuesta<RespuestaToken>(res);
  if (!res.ok) {
    if ((res.status === 400 || res.status === 401) && datos.error === "invalid_grant") throw new AccesoVencidoCarpeta();
    throw new FallaProveedorCarpeta(res.status, `${nombre} respondió ${res.status} al pedir el token`);
  }
  if (typeof datos.access_token !== "string" || !datos.access_token) throw new FallaProveedorCarpeta(res.status, `${nombre} no entregó el token`);
  return datos;
}

/**
 * El token de acceso de un conector externo: se renueva con el de renovación la primera vez y cuando vence; si el
 * proveedor rota el de renovación, se entrega a `guardarCredencial` antes de usar el de acceso (C5)
 */
export class TokenConector {
  private acceso: string | null = null;
  private vence = 0;

  constructor(
    private cfg: ConfigConector,
    private url: string,
    private nombre: string,
    private extra: Record<string, string> = {},
  ) {}

  async token(): Promise<string> {
    if (this.acceso && Date.now() < this.vence) return this.acceso;
    const r = await pedirToken(this.url, { grant_type: "refresh_token", refresh_token: this.cfg.refreshToken, client_id: this.cfg.clientId, client_secret: this.cfg.clientSecret, ...this.extra }, this.nombre);
    if (typeof r.refresh_token === "string" && r.refresh_token && r.refresh_token !== this.cfg.refreshToken) {
      await this.cfg.guardarCredencial(r.refresh_token);
      this.cfg.refreshToken = r.refresh_token;
    }
    this.acceso = r.access_token!;
    const segundos = typeof r.expires_in === "number" && r.expires_in > 0 ? r.expires_in : 3600;
    this.vence = Date.now() + Math.max(0, segundos - 60) * 1000;
    return this.acceso;
  }

  /** Una petición con `Authorization`; un 401 es acceso vencido (S7: el token se acaba de renovar) */
  async pedir(url: string, init: RequestInit = {}, ms = PETICION_MS): Promise<Response> {
    const token = await this.token();
    const res = await pedir(url, { ...init, headers: { ...(init.headers as Record<string, string> | undefined), Authorization: `Bearer ${token}` } }, this.nombre, ms);
    if (res.status === 401) {
      descartar(res);
      throw new AccesoVencidoCarpeta();
    }
    return res;
  }

  /** Una falla con el status, sin el cuerpo */
  falla(res: Response, que: string): FallaProveedorCarpeta {
    descartar(res);
    return new FallaProveedorCarpeta(res.status, `${this.nombre} respondió ${res.status} al ${que}`);
  }
}
