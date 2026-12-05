/**
 * Sesiones de usuario en el servidor (Spec RF-04). Cada entrada (registro o ingreso) es un registro de la colección
 * `sesiones` y el token firmado lleva su id (`sid`): el token vale solo mientras ese registro exista, no esté revocado
 * ni vencido. La colección se abre solo aquí; el motor y el handler delegan en este módulo.
 */
import type { RegistroSesion, Session, SesionActiva } from "../types";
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
}

const iso = (ms: number) => new Date(ms).toISOString();
const vigente = (r: RegistroSesion, ahora: number) => !r.revocada && new Date(r.expira).getTime() > ahora;

export class Sesiones {
  /**
   * @param secreto lee el secreto del motor al usarse (el motor lo carga al arrancar)
   * @param duracionMs vigencia fija de cada sesión desde que se crea
   */
  constructor(
    private store: Store,
    private secreto: () => string,
    private duracionMs: number,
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
   * La sesión de un token, o `null` si el token no trae `sid`, su registro no existe, está revocado o vencido, o no
   * es de esa persona y empresa. Actualiza `ultimoUso` si pasaron 5 minutos o más desde el anterior.
   */
  async validar(token: string | null | undefined): Promise<SesionValida | null> {
    const p = verifyToken(token, this.secreto());
    if (!p?.sid) return null;
    const r = await this.col.get(p.sid);
    const ahora = Date.now();
    if (!r || r.uid !== p.uid || r.oid !== p.oid || !vigente(r, ahora)) return null;
    if (ahora - new Date(r.ultimoUso).getTime() >= ULTIMO_USO_MS) {
      // dato informativo: si el registro se borró o revocó en paralelo, la próxima validación lo rechaza
      await this.col.update(r.id, (x) => void (x.ultimoUso = iso(ahora))).catch(() => undefined);
    }
    return { sid: r.id, uid: r.uid, oid: r.oid };
  }

  /** Sesiones vigentes de quien consulta, la más reciente primero; `actual` marca la de `sidActual` */
  async listar(s: Session, sidActual: string): Promise<SesionActiva[]> {
    const ahora = Date.now();
    const regs = await this.col.find({ uid: s.user.id, oid: s.org.id }, (r) => vigente(r, ahora));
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

  private async marcar(id: string): Promise<void> {
    const ahora = iso(Date.now());
    await this.col
      .update(id, (x) => {
        if (!x.revocada) x.revocada = ahora;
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
