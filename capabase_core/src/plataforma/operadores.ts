/**
 * Operadores de la plataforma (Spec RF-14): las personas del equipo que vende el SaaS, separadas de los usuarios de las
 * empresas. Es el único módulo que abre la colección global `operadores`; el motor solo llama al arranque y el handler
 * delega aquí todas las rutas `plataforma/…`.
 *
 * - Alta con un enlace de un solo uso (`alta_operador`, RF-09) y un segundo factor TOTP obligatorio (`plataforma/totp.ts`).
 *   El secreto que se muestra al inscribir se deriva del token del enlace con una llave del motor (HMAC-SHA-256): así
 *   el `GET` repetido devuelve el mismo y no queda guardado en ningún registro antes del alta; al completar el alta se
 *   guarda solo cifrado.
 * - Entrar en dos pasos: correo y contraseña dan un `challenge` firmado (5 minutos), que con un código TOTP o de respaldo
 *   da la sesión: un token firmado de 8 horas que vale mientras el operador exista, esté `activo` y no haya vuelto a darse
 *   de alta (lleva la `versionAlta` del registro). El `challenge` lleva
 *   una huella del último paso TOTP y de los códigos de respaldo: cualquier ingreso la cambia y lo deja sin uso.
 * - Límite de intentos propio: la colección `intentos` de RF-05 con claves en un espacio distinto del de los usuarios.
 * - Con `CAPABASE_OPERADOR_IPS`, desde otra IP toda ruta `plataforma/…` responde como si no existiera, salvo
 *   `POST plataforma/tareas` (RF-28 · respuesta P1): la llama una máquina desde cualquier IP y su única llave es el
 *   Bearer de `CAPABASE_CRON_SECRET` (`tareas/tareas.ts`).
 */
import { createHmac } from "node:crypto";
import type { Collection, Store } from "../store/store";
import { type Correo, botonCorreo, htmlCorreo } from "../avisos/correo";
import { TEXTO_ALTA_OPERADOR, armarTexto } from "../avisos/textos";
import { type TokenPayload, hashPassword, signToken, verifyPassword, verifyToken } from "../auth/auth";
import { Intentos } from "../auth/intentos";
import { consumeToken, createToken, listTokens, readToken, revokeTokens, tokenLink } from "../auth/tokens";
import { HttpError, newId, nowIso, sha256 } from "../util/misc";
import { CODIGO_NO_VALIDO, base32Encode, decryptSecret, encryptSecret, hashCodigoRespaldo, nuevosCodigosRespaldo, verifyTotp } from "./totp";
import type { BitacoraPlataforma } from "./bitacora";

/** Un registro de la colección `operadores` (diseño §3). Nada en claro: contraseña con hash, TOTP cifrado, códigos con hash */
export interface RegistroOperador {
  id: string;
  email: string;
  nombre: string;
  passwordHash: string;
  totpSecretoCifrado: string;
  /** Último paso TOTP aceptado: un código de ese paso o de uno anterior ya no sirve */
  totpUltimoPaso: number | null;
  /** SHA-256 de cada código de respaldo que queda sin usar */
  codigosRespaldo: string[];
  activo: boolean;
  creado: string;
  /** Sube en cada alta: la sesión lleva la del alta en que se emitió y deja de valer si el operador vuelve a darse de alta */
  versionAlta: number;
}

/** Lo que se muestra de un operador: sin contraseña, TOTP ni códigos */
export type OperadorPublico = Pick<RegistroOperador, "id" | "email" | "nombre" | "activo" | "creado">;

/** Duración de la sesión del operador, en segundos (8 horas) */
export const SESION_OPERADOR_S = 8 * 3600;
const CHALLENGE_MS = 5 * 60_000;
const CODIGOS_RESPALDO = 8;
const SECRETO_BYTES = 20;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
/** Marca de los tokens firmados de este módulo (sesión y challenge) */
const PLATAFORMA = "plataforma";

const M_CODIGO = CODIGO_NO_VALIDO;
const M_CREDENCIALES = "El correo o la contraseña no coinciden";
const M_SESION = "Tu sesión terminó. Vuelve a entrar.";
const M_ENVIO = "No pudimos enviar el correo de acceso. Vuelve a intentar en unos minutos.";

/** Nombre de la cookie del operador: `capabase_op_<pack>`, con la misma limpieza que la de sesión de usuario */
export const operadorCookieName = (packId: string) => `capabase_op_${packId.replace(/[^a-z0-9_]/gi, "_")}`;

/** `true` si la IP puede usar `plataforma/…`: sin `CAPABASE_OPERADOR_IPS` (lista separada por comas), todas */
export function ipPermitida(ip: string, env: Record<string, string | undefined> = process.env): boolean {
  const lista = (env.CAPABASE_OPERADOR_IPS ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  return lista.length === 0 || lista.includes((ip ?? "").trim());
}

const normalizar = (email: unknown) => (typeof email === "string" ? email : "").trim().toLowerCase();
/** Clave de `intentos` del operador: un espacio distinto del de los usuarios (que usan el correo tal cual) */
const claveIntentos = (email: string) => `${PLATAFORMA}:${email}`;
const ahoraS = () => Math.floor(Date.now() / 1000);
const hashCodigo = hashCodigoRespaldo;
/** Huella del estado del segundo factor: cambia con cada ingreso (último paso o códigos de respaldo) */
const huella = (o: RegistroOperador) => sha256(`${o.totpUltimoPaso ?? ""}|${o.codigosRespaldo.join(",")}`).slice(0, 16);
const publico = ({ id, email, nombre, activo, creado }: RegistroOperador): OperadorPublico => ({ id, email, nombre, activo, creado });

/** 8 códigos de respaldo de 16 caracteres base32 en grupos de 4 (80 bits cada uno), las piezas de `totp.ts` */
const nuevosCodigos = () => nuevosCodigosRespaldo(CODIGOS_RESPALDO);

/** El mensaje de un error sin el enlace ni el token (va al log) */
function motivoSinEnlace(e: unknown, enlace: string, token: string): string {
  return String((e as Error)?.message ?? e)
    .split(enlace)
    .join("[enlace]")
    .split(token)
    .join("[token]");
}

export interface OperadoresConfig {
  store: Store;
  correo: Correo;
  /** Nombre del producto (`pack.branding.productName`): va en el correo de alta y como emisor del TOTP */
  producto: string;
  /** Lee el secreto con que firma el motor (lo carga al arrancar) */
  secreto: () => string;
  /** Bitácora de plataforma (RF-16): invitar (si sale) y desactivar dejan su registro, con ids y sin el enlace */
  bitacora?: Pick<BitacoraPlataforma, "anotar">;
}

export class Operadores {
  private intentos: Intentos;

  constructor(private o: OperadoresConfig) {
    this.intentos = new Intentos(o.store);
  }

  private get col(): Collection<RegistroOperador> {
    return this.o.store.collection<RegistroOperador>("operadores");
  }

  /** Llave propia de cada uso (sesión, challenge, alta) derivada del secreto del motor: un token no sirve para otro uso */
  private llave(uso: string): string {
    return createHmac("sha256", this.o.secreto()).update(`capabase:operador:${uso}`).digest("base64url");
  }

  /** Secreto TOTP de un enlace de alta (20 bytes): el mismo para el mismo token, sin guardarlo */
  private secretoDeAlta(token: string): Buffer {
    return createHmac("sha256", this.llave("alta")).update(token).digest().subarray(0, SECRETO_BYTES);
  }

  /** 404 «Ruta no encontrada» si la IP no está en `CAPABASE_OPERADOR_IPS` */
  exigirIp(ip: string): void {
    if (!ipPermitida(ip)) throw new HttpError(404, "Ruta no encontrada");
  }

  // ───────────────────────── arranque y correo de alta ─────────────────────────

  /**
   * Sin operadores, con `CAPABASE_OPERADOR_EMAIL` y sin un enlace de alta vigente para ese correo, crea uno y lo envía.
   * El enlace nunca se escribe en el log, en ningún ambiente (RF-14: abre la consola, el secreto TOTP sale de él). Con el
   * proveedor `consola` (sin correo configurado) el log solo avisa que falta configurar el correo. Un envío fallido no
   * detiene el arranque.
   */
  async arrancar(): Promise<void> {
    const email = normalizar(process.env.CAPABASE_OPERADOR_EMAIL);
    if (!email) return;
    if (!EMAIL_RE.test(email)) {
      console.warn("[capabase] CAPABASE_OPERADOR_EMAIL no parece un correo: no se envía el enlace de alta de operador");
      return;
    }
    if ((await this.col.find()).length > 0) return;
    if ((await listTokens(this.o.store, { tipo: "alta_operador", email })).length > 0) return;
    const enviado = await this.enviarAlta(email);
    if (enviado && this.o.correo.proveedor === "consola") {
      console.warn(
        "[capabase] falta configurar el correo (CORREO_PROVEEDOR con sus variables): el enlace de alta del primer operador se creó, pero no se envió y no se escribe en el log",
      );
    }
  }

  /**
   * Crea el enlace de alta de un correo (anula el vigente) y espera el envío. Devuelve el enlace y el id del registro del
   * enlace si salió; si falló, lo anula, deja una línea en el log sin el enlace y devuelve `null`. Ni el enlace ni el
   * token quedan guardados.
   */
  private async enviarAlta(email: string): Promise<{ enlace: string; id: string } | null> {
    const { token, record } = await createToken(this.o.store, { tipo: "alta_operador", email });
    const enlace = tokenLink("alta_operador", token);
    const producto = this.o.producto;
    const { asunto, cuerpo } = armarTexto(TEXTO_ALTA_OPERADOR, { producto, enlace });
    try {
      await this.o.correo.enviar({ para: email, asunto, texto: cuerpo, html: htmlCorreo(asunto, cuerpo, botonCorreo("alta_operador", enlace, producto), producto) });
      return { enlace, id: record.id };
    } catch (e) {
      await revokeTokens(this.o.store, { id: record.id });
      console.error(`[capabase] no se pudo enviar el correo de alta de operador (${this.o.correo.proveedor}): ${motivoSinEnlace(e, enlace, token)}`);
      return null;
    }
  }

  // ───────────────────────── alta ─────────────────────────

  /** Datos para inscribir el TOTP: no gasta el enlace y repetirlo da el mismo secreto */
  async datosAlta(token: string): Promise<{ email: string; secret: string; otpauth: string }> {
    const t = await readToken(this.o.store, "alta_operador", token);
    const secret = base32Encode(this.secretoDeAlta(token));
    const emisor = encodeURIComponent(this.o.producto);
    const otpauth = `otpauth://totp/${emisor}:${encodeURIComponent(t.email)}?secret=${secret}&issuer=${emisor}&algorithm=SHA1&digits=6&period=30`;
    return { email: t.email, secret, otpauth };
  }

  /** Completa el alta: con contraseña de 8 o más y un código válido gasta el enlace, deja el operador activo y da 8 códigos */
  async completarAlta(token: string, input: { name?: unknown; password?: unknown; code?: unknown }): Promise<{ backupCodes: string[] }> {
    const t = await readToken(this.o.store, "alta_operador", token);
    const password = typeof input.password === "string" ? input.password : "";
    if (password.length < 8) throw new HttpError(400, "La contraseña debe tener al menos 8 caracteres");
    const secreto = this.secretoDeAlta(token);
    const paso = verifyTotp(secreto, String(input.code ?? ""), ahoraS());
    if (paso === null) throw new HttpError(400, M_CODIGO);
    const previo = await this.col.findOne({ email: t.email });
    if (previo?.activo) throw new HttpError(409, "Ya existe una cuenta con ese correo");
    const passwordHash = await hashPassword(password);
    await consumeToken(this.o.store, "alta_operador", token);

    const codigos = nuevosCodigos();
    const datos = {
      nombre: (typeof input.name === "string" ? input.name.trim().slice(0, 120) : "") || t.email.split("@")[0],
      passwordHash,
      totpSecretoCifrado: encryptSecret(secreto, this.o.secreto()),
      totpUltimoPaso: paso,
      codigosRespaldo: codigos.map(hashCodigo),
      activo: true,
    };
    // Un operador desactivado que vuelve a ser invitado (p. ej. tras rotar el secreto del motor) reusa su registro; su
    // versión de alta sube, así que una sesión emitida antes de desactivarlo no vuelve a valer
    if (previo) await this.col.update(previo.id, (x) => void Object.assign(x, datos, { versionAlta: (x.versionAlta ?? 0) + 1 }));
    else await this.col.insert({ id: newId("opr_"), email: t.email, creado: nowIso(), ...datos, versionAlta: 1 });
    return { backupCodes: codigos };
  }

  // ───────────────────────── entrar en dos pasos ─────────────────────────

  /** Primer paso: correo y contraseña de un operador activo → `challenge` (sin sesión todavía) */
  async primerPaso(emailIn: unknown, password: unknown, ip: string): Promise<{ challenge: string }> {
    const email = normalizar(emailIn);
    await this.intentos.comprobar(claveIntentos(email), ip);
    const op = email ? await this.col.findOne({ email }) : undefined;
    const ok = op?.activo ? await verifyPassword(typeof password === "string" ? password : "", op.passwordHash) : false;
    if (!op || !ok) {
      await this.intentos.fallo(claveIntentos(email), ip);
      throw new HttpError(401, M_CREDENCIALES);
    }
    const payload = { uid: op.id, oid: PLATAFORMA, exp: Date.now() + CHALLENGE_MS, v: huella(op) };
    return { challenge: signToken(payload as TokenPayload, this.llave("challenge")) };
  }

  /** Segundo paso: `challenge` y código TOTP o de respaldo → token de la sesión del operador (8 horas) */
  async segundoPaso(challenge: unknown, code: unknown, ip: string): Promise<string> {
    const p = verifyToken(typeof challenge === "string" ? challenge : null, this.llave("challenge")) as (TokenPayload & { v?: string }) | null;
    const op = p?.oid === PLATAFORMA ? await this.col.get(p.uid) : undefined;
    if (!p || !op?.activo) throw new HttpError(401, M_SESION);
    const clave = claveIntentos(op.email);
    await this.intentos.comprobar(clave, ip);
    if (p.v !== huella(op)) throw new HttpError(401, M_SESION);

    const codigo = String(code ?? "").trim();
    let paso: number | null = null;
    if (/^\d{6}$/.test(codigo)) {
      try {
        paso = verifyTotp(decryptSecret(op.totpSecretoCifrado, this.o.secreto()), codigo, ahoraS(), op.totpUltimoPaso);
      } catch {
        paso = null; // secreto del motor rotado: el TOTP inscrito ya no se puede leer
      }
    }
    const h = paso === null ? hashCodigo(codigo) : "";
    // La comprobación y la marca van en un solo `update`: el challenge y el código se gastan una sola vez
    let ok = false;
    await this.col
      .update(op.id, (x) => {
        if (!x.activo || huella(x) !== p.v) return;
        if (paso !== null) {
          if (x.totpUltimoPaso !== null && paso <= x.totpUltimoPaso) return;
          x.totpUltimoPaso = paso;
          ok = true;
        } else if (codigo) {
          const i = x.codigosRespaldo.indexOf(h);
          if (i < 0) return;
          x.codigosRespaldo.splice(i, 1);
          ok = true;
        }
      })
      .catch((e: unknown) => {
        if (!(e instanceof HttpError && e.status === 404)) throw e;
      });
    if (!ok) {
      await this.intentos.fallo(clave, ip);
      throw new HttpError(401, M_CODIGO);
    }
    await this.intentos.limpiar(clave, ip);
    const payload = { uid: op.id, oid: PLATAFORMA, exp: Date.now() + SESION_OPERADOR_S * 1000, alta: op.versionAlta ?? 0 };
    return signToken(payload as TokenPayload, this.llave("sesion"));
  }

  /**
   * La sesión de operador de un token: firmado, no vencido, de un operador que existe, está activo y no volvió a darse de
   * alta después de emitirla; si no, 401
   */
  async sesion(token: string | null | undefined): Promise<OperadorPublico> {
    const p = verifyToken(token, this.llave("sesion")) as (TokenPayload & { alta?: number }) | null;
    const op = p?.oid === PLATAFORMA ? await this.col.get(p.uid) : undefined;
    if (!p || !op?.activo || p.alta !== (op.versionAlta ?? 0)) throw new HttpError(401, M_SESION);
    return publico(op);
  }

  // ───────────────────────── listar, invitar y desactivar ─────────────────────────

  async listar(): Promise<OperadorPublico[]> {
    return (await this.col.find()).sort((a, b) => a.creado.localeCompare(b.creado)).map(publico);
  }

  /**
   * Invita por correo: crea el enlace de alta (anula el vigente del mismo correo) y espera el envío. Si falla, 502 y el
   * enlace queda anulado. La respuesta trae el enlace solo con el proveedor `consola` y `NODE_ENV` distinto de
   * `production` (RF-14); en producción o con otro proveedor, nunca. El enlace no se escribe en el log.
   */
  async invitar(emailIn: unknown, actor?: Pick<OperadorPublico, "id">): Promise<{ ok: true; email: string; enlace?: string }> {
    const email = normalizar(emailIn);
    if (!EMAIL_RE.test(email)) throw new HttpError(400, "Revisa el correo: no parece válido");
    if (await this.col.findOne({ email }, (x) => x.activo)) throw new HttpError(409, "Ya existe una cuenta con ese correo");
    const enviado = await this.enviarAlta(email);
    if (!enviado) throw new HttpError(502, M_ENVIO);
    if (actor) await this.o.bitacora?.anotar(actor, { accion: "invitar-operador", detalle: `invitación ${enviado.id}` });
    const devuelveEnlace = this.o.correo.proveedor === "consola" && process.env.NODE_ENV !== "production";
    return devuelveEnlace ? { ok: true, email, enlace: enviado.enlace } : { ok: true, email };
  }

  /** Desactiva a otro operador: su sesión deja de valer al tiro; el registro se conserva */
  async desactivar(actor: OperadorPublico, id: string): Promise<void> {
    if (id === actor.id) throw new HttpError(400, "No puedes quitarte a ti mismo");
    if (!(await this.col.get(id))) throw new HttpError(404, "El operador no existe");
    await this.col.update(id, (x) => void (x.activo = false));
    await this.o.bitacora?.anotar(actor, { accion: "desactivar-operador", detalle: `operador ${id}` });
  }
}
