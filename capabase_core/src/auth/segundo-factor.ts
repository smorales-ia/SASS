/**
 * Segundo factor de las personas de una empresa (Spec RF-51), con las mismas piezas que los operadores (RF-14):
 * TOTP, base32, cifrado del secreto y códigos de respaldo de `plataforma/totp.ts`.
 *
 * - Vive en el registro de la persona en `users` (RO-106, sin colección nueva): el secreto activo y el pendiente solo
 *   cifrados (AES-256-GCM con una llave propia derivada del secreto del motor), el último paso aceptado y la huella
 *   SHA-256 de cada código de respaldo. Nada de eso sale del servidor: `PublicUser.segundoFactor` es un booleano.
 * - Entrar con el factor activo, o con la empresa que lo exige, pasa por `pasoAlEntrar`, la decisión única del paso
 *   (S9): da un `challenge` firmado de 5 minutos que lleva una huella del estado del factor; cualquier ingreso la cambia
 *   y lo deja sin uso.
 * - Los códigos errados del segundo paso, de desactivar y de generar códigos suman en `intentos` con la clave correo + IP
 *   de RF-05; solo un ingreso completo limpia la clave.
 */
import { createHmac, randomBytes } from "node:crypto";
import type { Avisos } from "../avisos/avisos";
import { base32Encode, decryptSecret, encryptSecret, hashCodigoRespaldo, nuevosCodigosRespaldo, verifyTotp } from "../plataforma/totp";
import type { Collection, Store } from "../store/store";
import type { Org, PasoSegundoFactor, User } from "../types";
import { formatDateLong, santiagoDay } from "../util/chile";
import { HttpError, newId, sha256 } from "../util/misc";
import { type TokenPayload, signToken, verifyToken } from "./auth";
import { Intentos } from "./intentos";

/** El texto del código errado (el mismo de los operadores, RF-14) */
export const CODIGO_NO_VALIDO = "El código no es válido. Revisa tu app de autenticación y vuelve a intentar.";
const SESION_TERMINADA = "Tu sesión terminó. Vuelve a entrar.";
const YA_ACTIVO = "El segundo factor ya está activo.";
const EMPRESA_EXIGE = "Tu empresa exige el segundo factor.";

const CHALLENGE_MS = 5 * 60_000;
/** Códigos de respaldo de una persona (RF-51); los operadores reciben 8 */
const CODIGOS_RESPALDO = 10;
const SECRETO_BYTES = 20;

type ModoPaso = PasoSegundoFactor["segundoFactor"];
type DatosChallenge = TokenPayload & { m: ModoPaso; v: string };
/** Los avisos del segundo factor (RF-51 · respuesta P2): solo a la persona, por correo */
export type EventoSegundoFactor = "segundo_factor_quitado" | "segundo_factor_desactivado" | "codigos_respaldo_nuevos";

const ahoraS = () => Math.floor(Date.now() / 1000);
/** Huella del estado del factor: cambia con cada ingreso, inscripción o cambio de códigos */
const huella = (u: User) =>
  sha256(`${u.totpUltimoPaso ?? ""}|${(u.codigosRespaldo ?? []).join(",")}|${u.totpSecretoCifrado ?? ""}|${u.totpPendienteCifrado ?? ""}`).slice(0, 16);

/** `true` si la persona tiene el segundo factor activo */
export const tieneSegundoFactor = (u: Pick<User, "totpSecretoCifrado">) => Boolean(u.totpSecretoCifrado);

/**
 * Borra del registro el secreto activo, el pendiente, el último paso y los códigos (dentro del `mutate` de un `update`).
 * La única forma de quitar el factor: la usan quitar (admin), desactivar (la persona) y enlazar Google con un correo sin
 * confirmar (RF-50 · respuesta P6). Devuelve si el factor estaba activo.
 */
export function borrarSegundoFactor(u: User): boolean {
  const activo = tieneSegundoFactor(u);
  delete u.totpSecretoCifrado;
  delete u.totpPendienteCifrado;
  delete u.totpUltimoPaso;
  delete u.codigosRespaldo;
  return activo;
}

/**
 * Aviso del segundo factor a la persona (RF-51), con la fecha en America/Santiago y un período propio de cada vez. Un
 * error al emitir no deshace el cambio: se registra sin datos de la persona salvo su id.
 */
export async function avisarSegundoFactor(
  avisos: Pick<Avisos, "emitir">,
  evento: EventoSegundoFactor,
  persona: Pick<User, "id" | "orgId">,
  empresa: string,
  ahora: Date = new Date(),
): Promise<void> {
  try {
    await avisos.emitir(evento, { orgId: persona.orgId, uid: persona.id, empresa, fecha: formatDateLong(santiagoDay(ahora)), periodo: newId("sf_") });
  } catch (e) {
    console.error(`[capabase] no se pudo registrar el aviso ${evento} (persona ${persona.id}): ${e instanceof Error ? e.message : "error desconocido"}`);
  }
}

export interface OpcionesSegundoFactor {
  store: Store;
  /** Lee el secreto con que firma el motor (lo carga al arrancar) */
  secreto: () => string;
  /** Nombre del producto: el emisor que muestra la app de autenticación */
  producto: string;
}

export class SegundoFactor {
  private intentos: Intentos;

  constructor(private o: OpcionesSegundoFactor) {
    this.intentos = new Intentos(o.store);
  }

  private get users(): Collection<User> {
    return this.o.store.collection<User>("users");
  }

  /** Llave propia de cada uso derivada del secreto del motor: ni un `challenge` es una sesión ni la del operador sirve aquí */
  private llave(uso: "challenge" | "totp"): string {
    return createHmac("sha256", this.o.secreto()).update(`capabase:usuario:${uso}`).digest("base64url");
  }

  private descifrar(cifrado: string | undefined): Buffer | null {
    if (!cifrado) return null;
    try {
      return decryptSecret(cifrado, this.llave("totp"));
    } catch {
      return null; // secreto del motor rotado: el TOTP inscrito ya no se puede leer
    }
  }

  /** Un secreto nuevo de 20 bytes queda pendiente (solo cifrado) en el registro; reemplaza al pendiente anterior (S3) */
  private async nuevoPendiente(u: User): Promise<{ secret: string; otpauth: string; registro: User }> {
    const secreto = randomBytes(SECRETO_BYTES);
    const cifrado = encryptSecret(secreto, this.llave("totp"));
    const registro = await this.users.update(u.id, (x) => void (x.totpPendienteCifrado = cifrado));
    const secret = base32Encode(secreto);
    const emisor = encodeURIComponent(this.o.producto);
    const otpauth = `otpauth://totp/${emisor}:${encodeURIComponent(u.email)}?secret=${secret}&issuer=${emisor}&algorithm=SHA1&digits=6&period=30`;
    return { secret, otpauth, registro };
  }

  /** `POST auth/totp/setup`: con el factor ya activo, 409 */
  async inscribir(uid: string): Promise<{ secret: string; otpauth: string }> {
    const u = await this.users.get(uid);
    if (!u) throw new HttpError(401, SESION_TERMINADA);
    if (tieneSegundoFactor(u)) throw new HttpError(409, YA_ACTIVO);
    const { secret, otpauth } = await this.nuevoPendiente(u);
    return { secret, otpauth };
  }

  /**
   * Activa el pendiente si `code` es un código válido de él: la comprobación y el cambio van en un solo `update`.
   * Devuelve los 10 códigos de respaldo en claro (solo esta vez) o `null` si el código no sirve.
   */
  private async activarPendiente(u: User, code: unknown, huellaEsperada?: string): Promise<string[] | null> {
    const pendiente = this.descifrar(u.totpPendienteCifrado);
    const paso = pendiente ? verifyTotp(pendiente, String(code ?? ""), ahoraS()) : null;
    if (paso === null || tieneSegundoFactor(u)) return null;
    const codigos = nuevosCodigosRespaldo(CODIGOS_RESPALDO);
    let ok = false;
    await this.users
      .update(u.id, (x) => {
        if (tieneSegundoFactor(x) || x.totpPendienteCifrado !== u.totpPendienteCifrado) return;
        if (huellaEsperada !== undefined && huella(x) !== huellaEsperada) return;
        x.totpSecretoCifrado = x.totpPendienteCifrado;
        delete x.totpPendienteCifrado;
        x.totpUltimoPaso = paso;
        x.codigosRespaldo = codigos.map(hashCodigoRespaldo);
        ok = true;
      })
      .catch(ignorarBorrado);
    return ok ? codigos : null;
  }

  /** `POST auth/totp/enable`: un código válido del pendiente lo activa y da 10 códigos de respaldo; si no, 400 */
  async confirmar(uid: string, code: unknown): Promise<string[]> {
    const u = await this.users.get(uid);
    const codigos = u ? await this.activarPendiente(u, code) : null;
    if (!codigos) throw new HttpError(400, CODIGO_NO_VALIDO);
    return codigos;
  }

  /**
   * La decisión única del paso al entrar (S9): con el factor activo, `codigo`; sin él y con la empresa que lo exige,
   * `inscribir` (con un secreto pendiente nuevo); si no, `null` y se abre la sesión.
   */
  async pasoAlEntrar(u: User, org: Org): Promise<PasoSegundoFactor | null> {
    if (tieneSegundoFactor(u)) return { segundoFactor: "codigo", challenge: this.firmarChallenge(u, "codigo") };
    if (!org.settings?.exigirSegundoFactor) return null;
    const { secret, otpauth, registro } = await this.nuevoPendiente(u);
    return { segundoFactor: "inscribir", challenge: this.firmarChallenge(registro, "inscribir"), secret, otpauth };
  }

  private firmarChallenge(u: User, m: ModoPaso): string {
    const p: DatosChallenge = { uid: u.id, oid: u.orgId, exp: Date.now() + CHALLENGE_MS, m, v: huella(u) };
    return signToken(p, this.llave("challenge"));
  }

  /**
   * `POST auth/login/totp`: `challenge` vigente y código (TOTP o de respaldo; al inscribir, uno del secreto recibido).
   * Un `challenge` vencido, alterado o ya gastado: 401 de sesión terminada. Un código errado suma en `intentos` y da 401.
   * Devuelve la persona (quien llama abre la sesión) y, si inscribió, sus 10 códigos de respaldo.
   */
  async segundoPaso(challenge: unknown, code: unknown, ip: string): Promise<{ user: User; backupCodes?: string[] }> {
    const p = verifyToken(typeof challenge === "string" ? challenge : null, this.llave("challenge")) as DatosChallenge | null;
    const u = p ? await this.users.get(p.uid) : undefined;
    if (!p || !u || u.orgId !== p.oid) throw new HttpError(401, SESION_TERMINADA);
    await this.intentos.comprobar(u.email, ip);
    if (p.v !== huella(u)) throw new HttpError(401, SESION_TERMINADA);

    let ok = false;
    let backupCodes: string[] | undefined;
    if (p.m === "inscribir") {
      backupCodes = (await this.activarPendiente(u, code, p.v)) ?? undefined;
      ok = Boolean(backupCodes);
    } else {
      ok = await this.gastarCodigo(u, code, p.v);
    }
    if (!ok) {
      await this.intentos.fallo(u.email, ip);
      throw new HttpError(401, CODIGO_NO_VALIDO);
    }
    await this.intentos.limpiar(u.email, ip);
    return { user: (await this.users.get(u.id)) ?? u, ...(backupCodes ? { backupCodes } : {}) };
  }

  /**
   * Gasta un código del factor activo: uno TOTP de un paso posterior al último aceptado, o uno de respaldo sin usar. La
   * comprobación y la marca van en un solo `update`, así un código sirve una sola vez.
   */
  private async gastarCodigo(u: User, code: unknown, huellaEsperada?: string): Promise<boolean> {
    if (!tieneSegundoFactor(u)) return false;
    const codigo = String(code ?? "").trim();
    let paso: number | null = null;
    if (/^\d{6}$/.test(codigo)) {
      const secreto = this.descifrar(u.totpSecretoCifrado);
      paso = secreto ? verifyTotp(secreto, codigo, ahoraS(), u.totpUltimoPaso) : null;
    }
    const h = paso === null && codigo ? hashCodigoRespaldo(codigo) : "";
    let ok = false;
    await this.users
      .update(u.id, (x) => {
        if (!tieneSegundoFactor(x)) return;
        if (huellaEsperada !== undefined && huella(x) !== huellaEsperada) return;
        if (paso !== null) {
          if (x.totpUltimoPaso != null && paso <= x.totpUltimoPaso) return;
          x.totpUltimoPaso = paso;
          ok = true;
        } else if (h) {
          const i = (x.codigosRespaldo ?? []).indexOf(h);
          if (i < 0) return;
          x.codigosRespaldo = (x.codigosRespaldo ?? []).filter((_, j) => j !== i);
          ok = true;
        }
      })
      .catch(ignorarBorrado);
    return ok;
  }

  /** Un código vigente del factor activo o 400 con el texto del código errado, que suma en `intentos` */
  private async exigirCodigo(u: User, code: unknown, ip: string): Promise<void> {
    if (await this.gastarCodigo(u, code)) return;
    await this.intentos.fallo(u.email, ip);
    throw new HttpError(400, CODIGO_NO_VALIDO);
  }

  /**
   * `POST auth/totp/disable` (respuesta RF-51 · P2): con la exigencia de la empresa, 409 sin cambiar nada; si no, con un
   * código vigente borra el factor
   */
  async desactivar(uid: string, code: unknown, ip: string, exigido: boolean): Promise<User> {
    const u = await this.persona(uid);
    await this.intentos.comprobar(u.email, ip);
    if (exigido) throw new HttpError(409, EMPRESA_EXIGE);
    await this.exigirCodigo(u, code, ip);
    return this.users.update(u.id, (x) => void borrarSegundoFactor(x));
  }

  /** `POST auth/totp/backup-codes` (respuesta RF-51 · P2): con un código vigente, 10 códigos nuevos que anulan a los anteriores */
  async nuevosCodigos(uid: string, code: unknown, ip: string): Promise<{ user: User; backupCodes: string[] }> {
    const u = await this.persona(uid);
    await this.intentos.comprobar(u.email, ip);
    await this.exigirCodigo(u, code, ip);
    const backupCodes = nuevosCodigosRespaldo(CODIGOS_RESPALDO);
    const user = await this.users.update(u.id, (x) => void (x.codigosRespaldo = backupCodes.map(hashCodigoRespaldo)));
    return { user, backupCodes };
  }

  /** Quita el factor de una persona (`DELETE team/:id/totp`); devuelve si estaba activo */
  async quitar(uid: string): Promise<boolean> {
    let activo = false;
    await this.users.update(uid, (x) => void (activo = borrarSegundoFactor(x)));
    return activo;
  }

  private async persona(uid: string): Promise<User> {
    const u = await this.users.get(uid);
    if (!u) throw new HttpError(401, SESION_TERMINADA);
    return u;
  }
}

/** Un registro borrado en paralelo ya no tiene factor que gastar: no es error */
function ignorarBorrado(e: unknown): void {
  if (!(e instanceof HttpError && e.status === 404)) throw e;
}
