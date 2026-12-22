/**
 * Sesiones de usuario en el servidor (Spec RF-04). Cada entrada (registro o ingreso) es un registro de la colección
 * `sesiones` y el token firmado lleva su id (`sid`): el token vale solo mientras ese registro exista, no esté revocado
 * ni vencido. La colección se abre solo aquí; el motor y el handler delegan en este módulo. Una sesión de soporte
 * (RF-17) es un registro más, con la marca `soporte`, de 30 minutos y sin persona de la empresa como dueña.
 */
import type { OrgSettings, RegistroSesion, Session, SesionActiva, SoporteSesion } from "../types";
import type { Collection, Store } from "../store/store";
import { HttpError, newId } from "../util/misc";
import { signToken, verifyToken } from "./auth";

/** `ultimoUso` se escribe como mucho una vez en este intervalo */
const ULTIMO_USO_MS = 5 * 60 * 1000;
/** Largo máximo de la IP guardada (la cabecera la puede escribir el cliente) */
const IP_MAX = 64;

/** Lo que identifica a la sesión validada de un token */
export interface SesionValida {
  sid: string;
  uid: string;
  oid: string;
  /** Solo en una sesión de soporte (RF-17): no tiene una persona de `users` como dueña */
  soporte?: SoporteSesion;
}

/** Una sesión vencida se borra (tarea `limpieza`, RF-28) cuando venció hace más de este plazo */
const VENCIDA_BORRABLE_MS = 30 * 24 * 60 * 60 * 1000;

/** Duración fija de una sesión de soporte: 30 minutos que no se renuevan (RF-17) */
export const SESION_SOPORTE_MS = 30 * 60 * 1000;

/** Plazos de inactividad que una empresa puede elegir (RF-52), en minutos; `0` = nunca */
export const PLAZOS_INACTIVIDAD: readonly number[] = [30, 60, 480, 0];
/** Plazo de una empresa nueva y de una que no tiene la clave guardada (RF-52) */
export const PLAZO_INACTIVIDAD_OMISION = 480;
/** El 401 de una sesión cerrada por inactividad (RF-52): texto literal de la Spec y su código */
export const SESION_INACTIVA = "Tu sesión se cerró por inactividad.";
export const CODIGO_SESION_INACTIVA = "sesion_inactiva";

/** Minutos de inactividad que cierran una sesión según los ajustes de la empresa; sin un valor válido, 480 */
export function plazoInactividad(settings: Partial<OrgSettings> | null | undefined): number {
  const v = settings?.inactividadMinutos;
  return typeof v === "number" && PLAZOS_INACTIVIDAD.includes(v) ? v : PLAZO_INACTIVIDAD_OMISION;
}

const iso = (ms: number) => new Date(ms).toISOString();
const vigente = (r: RegistroSesion, ahora: number) => !r.revocada && new Date(r.expira).getTime() > ahora;
/**
 * La sesión lleva el plazo de su empresa sin uso (RF-52). `ultimoUso` se escribe como mucho cada 5 minutos, así que se
 * cuenta el plazo más esos 5 minutos: nunca cierra antes del plazo. Las sesiones de soporte (RF-17) no entran
 */
const sinUso = (r: RegistroSesion, ahora: number, plazoMin: number) =>
  !r.soporte && plazoMin > 0 && ahora - new Date(r.ultimoUso).getTime() >= plazoMin * 60_000 + ULTIMO_USO_MS;
const inactiva = () => new HttpError(401, SESION_INACTIVA, CODIGO_SESION_INACTIVA);

export class Sesiones {
  /**
   * @param secreto lee el secreto del motor al usarse (el motor lo carga al arrancar)
   * @param duracionMs vigencia fija de cada sesión desde que se crea
   * @param plazoDe minutos sin uso que cierran una sesión de la empresa `oid` (RF-52); `0` = nunca
   */
  constructor(
    private store: Store,
    private secreto: () => string,
    private duracionMs: number,
    private plazoDe: (oid: string) => Promise<number> = async () => 0,
  ) {}

  private get col(): Collection<RegistroSesion> {
    return this.store.collection<RegistroSesion>("sesiones");
  }

  /** Crea el registro de una sesión nueva y devuelve su token firmado `{ sid, uid, oid, exp }` */
  async crear(u: { id: string; orgId: string }, origen: { ip?: string; agente?: string } = {}): Promise<string> {
    const ahora = Date.now();
    const exp = ahora + this.duracionMs;
    const r: RegistroSesion = {
      id: newId("ses_"),
      uid: u.id,
      oid: u.orgId,
      creada: iso(ahora),
      expira: iso(exp),
      ultimoUso: iso(ahora),
      ip: (origen.ip ?? "").trim().slice(0, IP_MAX),
      agente: resumirAgente(origen.agente ?? ""),
      revocada: null,
    };
    await this.col.insert(r);
    return signToken({ sid: r.id, uid: u.id, oid: u.orgId, exp }, this.secreto());
  }

  /**
   * Crea una sesión de soporte (RF-17) en la empresa `oid` para un operador: 30 minutos fijos, sin persona de `users`
   * como dueña (su `uid` es una marca del operador) y con la marca `soporte`. Devuelve el token y el registro, que no
   * guarda el token.
   */
  async crearSoporte(
    oid: string,
    op: { id: string; nombre: string },
    motivo: string,
    origen: { ip?: string; agente?: string } = {},
  ): Promise<{ token: string; registro: RegistroSesion }> {
    const ahora = Date.now();
    const exp = ahora + SESION_SOPORTE_MS;
    const r: RegistroSesion = {
      id: newId("ses_"),
      uid: `soporte_${op.id}`,
      oid,
      creada: iso(ahora),
      expira: iso(exp),
      ultimoUso: iso(ahora),
      ip: (origen.ip ?? "").trim().slice(0, IP_MAX),
      agente: resumirAgente(origen.agente ?? ""),
      revocada: null,
      soporte: { operadorId: op.id, operador: op.nombre, motivo, hasta: iso(exp) },
    };
    await this.col.insert(r);
    return { token: signToken({ sid: r.id, uid: r.uid, oid, exp }, this.secreto()), registro: r };
  }

  /**
   * La sesión de un token, o `null` si el token no trae `sid`, su registro no existe, está revocado o vencido, o no
   * es de esa persona y empresa. Actualiza `ultimoUso` si pasaron 5 minutos o más desde el anterior.
   *
   * Si la sesión lleva el plazo de inactividad de su empresa sin uso (RF-52), la cierra y lanza 401 con el código
   * `sesion_inactiva`; también en cada petición siguiente con ese token, aunque la empresa cambie el plazo después.
   */
  async validar(token: string | null | undefined): Promise<SesionValida | null> {
    const p = verifyToken(token, this.secreto());
    if (!p?.sid) return null;
    const r = await this.col.get(p.sid);
    const ahora = Date.now();
    if (!r || r.uid !== p.uid || r.oid !== p.oid) return null;
    // un cierre por otra causa conserva el 401 genérico (null), aunque después pase el plazo
    if (r.revocada) {
      if (r.cierre === "inactividad") throw inactiva();
      return null;
    }
    if (!vigente(r, ahora)) return null;
    if (sinUso(r, ahora, await this.plazoDe(r.oid))) {
      await this.marcar(r.id, "inactividad");
      throw inactiva();
    }
    if (ahora - new Date(r.ultimoUso).getTime() >= ULTIMO_USO_MS) {
      // dato informativo: si el registro se borró o revocó en paralelo, la próxima validación lo rechaza
      await this.col.update(r.id, (x) => void (x.ultimoUso = iso(ahora))).catch(() => undefined);
    }
    return { sid: r.id, uid: r.uid, oid: r.oid, ...(r.soporte ? { soporte: r.soporte } : {}) };
  }

  /**
   * Sesiones vigentes de quien consulta, la más reciente primero; `actual` marca la de `sidActual`. No lista las que ya
   * llevan el plazo de inactividad de la empresa sin uso (RF-52)
   */
  async listar(s: Session, sidActual: string): Promise<SesionActiva[]> {
    const ahora = Date.now();
    const plazo = await this.plazoDe(s.org.id);
    const regs = await this.col.find({ uid: s.user.id, oid: s.org.id }, (r) => vigente(r, ahora) && !sinUso(r, ahora, plazo));
    return regs
      .sort((a, b) => b.ultimoUso.localeCompare(a.ultimoUso))
      .map((r) => ({ id: r.id, dispositivo: r.agente, ip: r.ip, ultimoUso: r.ultimoUso, actual: r.id === sidActual }));
  }

  /** Cierra una sesión propia y vigente. La de otra persona, de otra empresa o una que no existe: 404, sin cambios */
  async revocar(s: Session, id: string): Promise<void> {
    const r = await this.col.get(id);
    if (!r || r.uid !== s.user.id || r.oid !== s.org.id || !vigente(r, Date.now())) throw new HttpError(404, "La sesión no existe");
    await this.marcar(r.id);
  }

  /** Cierra todas las sesiones vigentes de una persona salvo `sidActual` (sin `sidActual`, todas) */
  async revocarOtras(uid: string, sidActual?: string): Promise<void> {
    const ahora = Date.now();
    for (const r of await this.col.find({ uid }, (x) => vigente(x, ahora) && x.id !== sidActual)) await this.marcar(r.id);
  }

  /** Cierra todas las sesiones vigentes de una persona (al quitarla de la empresa) */
  async revocarTodas(uid: string): Promise<void> {
    await this.revocarOtras(uid);
  }

  /** Cierra la sesión del token (salir). Un token inválido o sin `sid` no hace nada */
  async revocarToken(token: string | null | undefined): Promise<void> {
    const p = verifyToken(token, this.secreto());
    if (!p?.sid) return;
    const r = await this.col.get(p.sid);
    if (r && r.uid === p.uid && !r.revocada) await this.marcar(r.id);
  }

  /** Borra todos los registros de sesión de una empresa (baja de la empresa) */
  async borrarDeEmpresa(oid: string): Promise<void> {
    for (const r of await this.col.find({ oid })) await this.col.remove(r.id);
  }

  /**
   * Tarea `limpieza` (RF-28): borra las sesiones vencidas hace más de 30 días (`expira` < `ahora` − 30 días), revocadas
   * o no; devuelve cuántas borró
   */
  async borrarVencidas(ahora: Date): Promise<number> {
    const limite = ahora.getTime() - VENCIDA_BORRABLE_MS;
    let n = 0;
    for (const r of await this.col.find((x) => new Date(x.expira).getTime() < limite)) if (await this.col.remove(r.id)) n++;
    return n;
  }

  /** Cierra el registro `id` si sigue abierto; `cierre` marca el motivo solo en un cierre por inactividad (RF-52) */
  private async marcar(id: string, cierre?: RegistroSesion["cierre"]): Promise<void> {
    const ahora = iso(Date.now());
    await this.col
      .update(id, (x) => {
        if (x.revocada) return;
        x.revocada = ahora;
        if (cierre) x.cierre = cierre;
      })
      .catch((e: unknown) => {
        // borrado en paralelo: ya no vale, que es lo que se buscaba
        if (!(e instanceof HttpError && e.status === 404)) throw e;
      });
  }
}

const NAVEGADORES: Array<[RegExp, string]> = [
  [/\bEdg(?:e|A|iOS)?\//, "Edge"],
  [/\b(?:OPR|Opera)\//, "Opera"],
  [/\bSamsungBrowser\//, "Samsung Internet"],
  [/\b(?:Firefox|FxiOS)\//, "Firefox"],
  [/\b(?:Chrome|CriOS|Chromium)\//, "Chrome"],
  [/\bVersion\/[\d.]+.*\bSafari\//, "Safari"],
];
const SISTEMAS: Array<[RegExp, string]> = [
  [/\bWindows\b/, "Windows"],
  [/\b(?:iPhone|iPad|iPod)\b/, "iOS"],
  [/\bAndroid\b/, "Android"],
  [/\bCrOS\b/, "ChromeOS"],
  [/\bMac OS X\b|\bMacintosh\b/, "macOS"],
  [/\bLinux\b/, "Linux"],
];

/** Dispositivo resumido de un `User-Agent`: «Chrome en Windows», «Firefox en Linux»… (nunca el texto completo) */
export function resumirAgente(ua: string): string {
  const navegador = NAVEGADORES.find(([re]) => re.test(ua))?.[1];
  const sistema = SISTEMAS.find(([re]) => re.test(ua))?.[1];
  if (navegador && sistema) return `${navegador} en ${sistema}`;
  return navegador ?? sistema ?? "Dispositivo desconocido";
}
