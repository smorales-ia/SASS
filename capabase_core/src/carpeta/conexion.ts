/**
 * Conexión de la carpeta por empresa (Spec RF-77): el admin conecta su OneDrive o su Google Drive con OAuth (`state`,
 * PKCE S256 y la carpeta elegida), puede desconectarla y la app elige la carpeta efectiva de cada empresa.
 *
 * - Interruptor (ADR-050 · S1): un proveedor existe solo si `CAPABASE_CLAVE_CIFRADO` y sus dos variables
 *   (`CARPETA_ONEDRIVE_*` o `CARPETA_GOOGLE_*`) tienen texto; se leen en cada llamada. Sin ellas, conectar da 404 y la
 *   empresa usa la interna (también un registro ya conectado, S12).
 * - La colección por empresa `conexiones_carpeta` (abierta con `paraEmpresa`) guarda un registro por empresa. La
 *   credencial (el token de renovación) va cifrada con la llave de `CAPABASE_CLAVE_CIFRADO` y nunca sale en `estado`, en
 *   un log ni en la exportación (C12).
 * - Lo necesario para la vuelta (`state`, verificador PKCE, proveedor, carpeta, empresa y persona) va en una cookie
 *   firmada de 10 minutos (S13), como el ingreso con Google: no hay ruta pública nueva (S2).
 * - Acceso vencido: la conexión pasa a `vencida`, cada admin recibe una vez `carpeta_vencida` (período = `conectadaEn`,
 *   S8) y, mientras siga así, no se llama al proveedor.
 */
import { createHash, createHmac, randomBytes } from "node:crypto";
import type { Store } from "../store/store";
import type { FileStorage } from "../storage/storage";
import type { Avisos } from "../avisos/avisos";
import type { EstadoCarpeta, Org, ProveedorCarpeta } from "../types";
import { type TokenPayload, signToken, verifyToken } from "../auth/auth";
import { mismoTexto } from "../auth/google";
import { decryptSecret, encryptSecret } from "../plataforma/totp";
import { enlaceApp } from "../plataforma/acciones";
import { HttpError, nowIso, safeSegment } from "../util/misc";
import { type CarpetaCliente, type ConfigConector, NOMBRE_PROVEEDOR, PROVEEDORES_CARPETA, VUELTA_CARPETA, pedirToken } from "./contrato";
import { carpetaInterna } from "./interna";
import { POR_CONFIRMAR_ONEDRIVE, carpetaOneDrive, raizOneDrive } from "./onedrive";
import { POR_CONFIRMAR_GOOGLE_DRIVE, carpetaGoogleDrive, raizGoogleDrive } from "./google-drive";

/** Vigencia del `state` y de su cookie (S13): 10 minutos */
export const CARPETA_COOKIE_S = 600;
/** La pantalla a la que vuelve el admin y donde se reconecta (aviso `carpeta_vencida`) */
export const PANTALLA_CARPETA = "/configuracion/empresa";
const ESCRIBE_CARPETA = "Escribe el nombre de la carpeta.";
const NO_ENCONTRADA = "Ruta no encontrada";

/** Un registro de `conexiones_carpeta` (uno por empresa) */
export interface ConexionCarpeta {
  id: string;
  orgId: string;
  proveedor: ProveedorCarpeta;
  estado: "conectada" | "vencida";
  /** El nombre de la carpeta elegida, en la raíz de la unidad */
  carpeta: string;
  /** El id de esa carpeta en el proveedor */
  raiz: string;
  /** El token de renovación cifrado (`encryptSecret` con la llave de `CAPABASE_CLAVE_CIFRADO`) */
  credencial: string;
  conectadaPor: string;
  conectadaEn: string;
  vencidaEn?: string;
}

interface DefProveedor {
  autorizacion: string;
  canje: string;
  alcance: string;
  variables: [string, string];
  /** Parámetros propios de la autorización (Google: `access_type=offline` y `prompt=consent`, S4) */
  extra: Record<string, string>;
  /** Parámetros propios del canje y la renovación */
  extraToken: Record<string, string>;
  crear(cfg: ConfigConector): CarpetaCliente;
  raiz(accessToken: string, nombre: string): Promise<string>;
}

const PROVEEDORES: Record<ProveedorCarpeta, DefProveedor> = {
  onedrive: {
    ...POR_CONFIRMAR_ONEDRIVE,
    variables: ["CARPETA_ONEDRIVE_CLIENT_ID", "CARPETA_ONEDRIVE_CLIENT_SECRET"],
    extra: {},
    extraToken: { scope: POR_CONFIRMAR_ONEDRIVE.alcance },
    crear: carpetaOneDrive,
    raiz: raizOneDrive,
  },
  google_drive: {
    ...POR_CONFIRMAR_GOOGLE_DRIVE,
    variables: ["CARPETA_GOOGLE_CLIENT_ID", "CARPETA_GOOGLE_CLIENT_SECRET"],
    extra: { access_type: "offline", prompt: "consent" },
    extraToken: {},
    crear: carpetaGoogleDrive,
    raiz: raizGoogleDrive,
  },
};

/** Lo que un proveedor necesita del despliegue, leído al llamar; `null` si está apagado */
export interface ConfigProveedor {
  clientId: string;
  clientSecret: string;
  /** El texto de `CAPABASE_CLAVE_CIFRADO` (llave de la credencial) */
  clave: string;
  redirectUri: string;
}

export function configProveedor(proveedor: unknown, env: Record<string, string | undefined> = process.env): ConfigProveedor | null {
  if (typeof proveedor !== "string" || !Object.hasOwn(PROVEEDORES, proveedor)) return null;
  const def = PROVEEDORES[proveedor as ProveedorCarpeta];
  const clave = (env.CAPABASE_CLAVE_CIFRADO ?? "").trim();
  const clientId = (env[def.variables[0]] ?? "").trim();
  const clientSecret = (env[def.variables[1]] ?? "").trim();
  if (!clave || !clientId || !clientSecret) return null;
  const app = (env.CAPABASE_APP_URL ?? "").trim().replace(/\/+$/, "");
  return { clientId, clientSecret, clave, redirectUri: `${app}${VUELTA_CARPETA}` };
}

/** Los proveedores encendidos, en orden fijo */
export function proveedoresDisponibles(env: Record<string, string | undefined> = process.env): ProveedorCarpeta[] {
  return PROVEEDORES_CARPETA.filter((p) => configProveedor(p, env));
}

/** Lo que se guarda del inicio para la vuelta (en la cookie firmada) */
interface InicioCarpeta {
  state: string;
  verificador: string;
  proveedor: ProveedorCarpeta;
  carpeta: string;
  oid: string;
  uid: string;
}

const azar = () => randomBytes(32).toString("base64url");

/** Motivo de lo que se deja en la carpeta externa (bitácora de la empresa, RF-77 · S14) */
export type MotivoDejado = "cambios hechos fuera de la app" | "carpeta desconectada" | "acceso a la carpeta vencido" | "el proveedor no respondió";

export interface DepsConexiones {
  store: Store;
  storage: FileStorage;
  avisos: Avisos;
  /** El secreto con que firma el motor (la cookie de la vuelta) */
  secreto: () => string;
}

export class ConexionesCarpeta {
  constructor(private deps: DepsConexiones) {}

  private col(orgId: string) {
    return this.deps.store.paraEmpresa(orgId).collection<ConexionCarpeta>("conexiones_carpeta");
  }

  /** El registro de la empresa, si tiene */
  async registro(orgId: string): Promise<ConexionCarpeta | undefined> {
    return (await this.col(orgId).find())[0];
  }

  /** `GET carpeta`: el estado público, sin la credencial ni el id de la raíz */
  async estado(orgId: string): Promise<EstadoCarpeta> {
    const disponibles = proveedoresDisponibles();
    const c = await this.registro(orgId);
    if (!c) return { proveedor: "interna", estado: null, disponibles };
    return { proveedor: c.proveedor, estado: c.estado, carpeta: c.carpeta, conectadaPor: c.conectadaPor, conectadaEn: c.conectadaEn, disponibles };
  }

  /**
   * `POST carpeta/conectar`: con el proveedor encendido (si no, 404) y el nombre de la carpeta (si no, 400), la URL de
   * autorización con PKCE S256 y la cookie firmada para la vuelta. No guarda nada todavía
   */
  iniciar(orgId: string, uid: string, cuerpo: { proveedor?: unknown; carpeta?: unknown }): { url: string; cookie: string } {
    const cfg = configProveedor(cuerpo.proveedor);
    if (!cfg) throw new HttpError(404, NO_ENCONTRADA);
    const nombre = typeof cuerpo.carpeta === "string" ? cuerpo.carpeta.trim().slice(0, 120) : "";
    if (!nombre) throw new HttpError(400, ESCRIBE_CARPETA);
    const proveedor = cuerpo.proveedor as ProveedorCarpeta;
    const def = PROVEEDORES[proveedor];
    const ini: InicioCarpeta = { state: azar(), verificador: azar(), proveedor, carpeta: safeSegment(nombre), oid: orgId, uid };
    const q = new URLSearchParams({
      client_id: cfg.clientId,
      response_type: "code",
      redirect_uri: cfg.redirectUri,
      scope: def.alcance,
      state: ini.state,
      code_challenge: createHash("sha256").update(ini.verificador).digest("base64url"),
      code_challenge_method: "S256",
      ...def.extra,
    });
    return { url: `${def.autorizacion}?${q}`, cookie: this.firmar(ini) };
  }

  /**
   * `GET carpeta/vuelta`: con la cookie vigente de la misma empresa y persona y el mismo `state`, canjea el código, crea
   * (o usa) la carpeta elegida y guarda la conexión con la credencial cifrada. Cualquier falla devuelve `"error"` sin
   * escribir nada ni dejar en el log el código, el token o la respuesta del proveedor
   */
  async vuelta(orgId: string, uid: string, email: string, cookie: string | null, q: URLSearchParams): Promise<"conectada" | "error"> {
    const ini = this.leer(cookie);
    const state = q.get("state") ?? "";
    const code = q.get("code") ?? "";
    if (!ini || ini.oid !== orgId || ini.uid !== uid || !state || !code || !mismoTexto(state, ini.state)) return "error";
    const cfg = configProveedor(ini.proveedor);
    if (!cfg) return "error";
    const def = PROVEEDORES[ini.proveedor];
    const nombre = NOMBRE_PROVEEDOR[ini.proveedor];
    try {
      const token = await pedirToken(def.canje, { grant_type: "authorization_code", code, redirect_uri: cfg.redirectUri, client_id: cfg.clientId, client_secret: cfg.clientSecret, code_verifier: ini.verificador, ...def.extraToken }, nombre);
      if (typeof token.refresh_token !== "string" || !token.refresh_token) throw new Error(`${nombre} no entregó el token de renovación`);
      const raiz = await def.raiz(token.access_token!, ini.carpeta);
      const registro: ConexionCarpeta = {
        id: `cnx_${orgId}`,
        orgId,
        proveedor: ini.proveedor,
        estado: "conectada",
        carpeta: ini.carpeta,
        raiz,
        credencial: cifrar(token.refresh_token, cfg.clave),
        conectadaPor: email,
        conectadaEn: nowIso(),
      };
      await this.borrarDeEmpresa(orgId);
      await this.col(orgId).insert(registro);
      return "conectada";
    } catch (e) {
      console.error(`[capabase] la carpeta de ${nombre} no se conectó: ${e instanceof Error ? e.name : "error inesperado"}`);
      return "error";
    }
  }

  /** `DELETE carpeta` y la baja de la empresa: borra el registro y la credencial, sin llamar al proveedor (S9 · S18) */
  async borrarDeEmpresa(orgId: string): Promise<void> {
    for (const c of await this.col(orgId).find()) await this.col(orgId).remove(c.id);
  }

  /** La carpeta interna de la empresa */
  interna(orgId: string): CarpetaCliente {
    return carpetaInterna(this.deps.storage, orgId);
  }

  /** El conector de un registro con su proveedor encendido; `null` si está apagado o la credencial no se puede leer */
  private conector(c: ConexionCarpeta): CarpetaCliente | null {
    const cfg = configProveedor(c.proveedor);
    if (!cfg) return null;
    let refreshToken: string;
    try {
      refreshToken = descifrar(c.credencial, cfg.clave);
    } catch {
      console.error(`[capabase] la credencial de la carpeta de ${c.orgId} no se pudo leer`);
      return null;
    }
    return PROVEEDORES[c.proveedor].crear({
      clientId: cfg.clientId,
      clientSecret: cfg.clientSecret,
      refreshToken,
      raiz: c.raiz,
      // el proveedor rotó el token de renovación: se guarda cifrado en el mismo registro (`onedrive.md:12`)
      // (el token rotado de una conexión anterior no pisa la credencial de una reconexión, igual que `vencer`)
      guardarCredencial: async (nuevo) => {
        await this.col(c.orgId)
          .update(c.id, (x) => {
            if (x.conectadaEn !== c.conectadaEn) return;
            x.credencial = cifrar(nuevo, cfg.clave);
          })
          .catch((e: unknown) => console.error(`[capabase] la credencial renovada de la carpeta de ${c.orgId} no se guardó: ${e instanceof Error ? e.name : "Error"}`));
      },
    });
  }

  /**
   * La carpeta efectiva de la empresa (RF-77): la conectada con su proveedor encendido o, si no hay, si está vencida o si
   * su proveedor está apagado (S12), la interna. La usan la entrega y RF-78
   */
  async efectiva(orgId: string): Promise<{ carpeta: CarpetaCliente; conexion?: ConexionCarpeta }> {
    const c = await this.registro(orgId);
    const externa = c && c.estado === "conectada" ? this.conector(c) : null;
    return externa && c ? { carpeta: externa, conexion: c } : { carpeta: this.interna(orgId) };
  }

  /**
   * El conector para borrar fuera lo que la app creó con ese proveedor (S16): con otra conexión, sin conexión o con el
   * proveedor apagado, «carpeta desconectada»; con la conexión vencida, «acceso a la carpeta vencido». En los dos casos
   * no se llama al proveedor
   */
  async paraBorrar(orgId: string, proveedor: ProveedorCarpeta): Promise<{ carpeta: CarpetaCliente; conexion: ConexionCarpeta } | { motivo: MotivoDejado }> {
    const c = await this.registro(orgId);
    if (!c || c.proveedor !== proveedor) return { motivo: "carpeta desconectada" };
    if (c.estado === "vencida") return { motivo: "acceso a la carpeta vencido" };
    const carpeta = this.conector(c);
    return carpeta ? { carpeta, conexion: c } : { motivo: "carpeta desconectada" };
  }

  /**
   * El acceso venció (S7): la conexión pasa a `vencida` con `vencidaEn` y cada admin recibe `carpeta_vencida` por la app
   * y por correo, una vez por conexión (clave con período = `conectadaEn`, S8). Un aviso que falla no frena la entrega
   */
  async vencer(c: ConexionCarpeta): Promise<void> {
    let paso = false;
    await this.col(c.orgId)
      .update(c.id, (x) => {
        if (x.estado !== "conectada" || x.conectadaEn !== c.conectadaEn) return;
        x.estado = "vencida";
        x.vencidaEn = nowIso();
        paso = true;
      })
      .catch(() => undefined);
    if (!paso) return;
    const org = await this.deps.store.collection<Org>("orgs").get(c.orgId);
    await this.deps.avisos
      .emitir("carpeta_vencida", { orgId: c.orgId, periodo: c.conectadaEn, empresa: org?.name, proveedor: NOMBRE_PROVEEDOR[c.proveedor], enlace: enlaceApp(PANTALLA_CARPETA) })
      .catch((e: unknown) => console.error(`[capabase] el aviso de carpeta vencida de ${c.orgId} no se emitió: ${e instanceof Error ? e.message : e}`));
  }

  // ── cookie firmada de la vuelta (S13) ──
  private llave(): string {
    return createHmac("sha256", this.deps.secreto()).update("capabase:carpeta:inicio").digest("base64url");
  }

  private firmar(ini: InicioCarpeta): string {
    return signToken({ uid: ini.uid, oid: ini.oid, c: ini, exp: Date.now() + CARPETA_COOKIE_S * 1000 } as TokenPayload, this.llave());
  }

  private leer(valor: string | null): InicioCarpeta | null {
    const p = verifyToken(valor, this.llave()) as (TokenPayload & { c?: InicioCarpeta }) | null;
    const c = p?.c;
    if (!c || typeof c.state !== "string" || typeof c.verificador !== "string" || typeof c.carpeta !== "string" || !Object.hasOwn(PROVEEDORES, c.proveedor)) return null;
    return c;
  }
}

function cifrar(refreshToken: string, clave: string): string {
  return encryptSecret(Buffer.from(JSON.stringify({ refreshToken }), "utf8"), clave);
}

function descifrar(credencial: string, clave: string): string {
  const v = JSON.parse(decryptSecret(credencial, clave).toString("utf8")) as { refreshToken?: unknown };
  if (typeof v.refreshToken !== "string" || !v.refreshToken) throw new Error("Credencial sin token");
  return v.refreshToken;
}
