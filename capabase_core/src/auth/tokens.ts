/**
 * Tokens de un solo uso (Spec RF-09): los de los enlaces de verificación de correo, recuperación de contraseña,
 * invitación y alta de operador. Es el único módulo que abre la colección global `tokens`: verificar (RF-06),
 * recuperar (RF-07), invitar (RF-08), el alta de operador (RF-14), la baja de la empresa y la tarea `limpieza` (RF-28) usan estas funciones.
 *
 * - Un token son 32 bytes aleatorios en base64url (43 caracteres). Solo se guarda su SHA-256 en hexadecimal: el token
 *   en claro sale únicamente en el valor que devuelve `createToken` y en el enlace del correo.
 * - Un solo token vigente por tipo y correo (la invitación, además, por empresa): crear uno anula los anteriores
 *   (respuestas RF-09 · P5 y RF-08 · P1). Un anulado queda guardado con `anulado` y responde como uno usado.
 * - Consumir es atómico: la comprobación y la marca `usado` van dentro del `mutate` de un solo `update`.
 * - Vencido, usado, anulado, de otro tipo o inexistente: 410 con un mensaje que ofrece pedir otro, sin efectos.
 * - Las búsquedas van con el filtro de igualdad del store (RF-02 S5); el correo llega ya normalizado de quien llama.
 */
import { randomBytes } from "node:crypto";
import type { Collection, Filtro, Store } from "../store/store";
import type { Role } from "../types";
import { HttpError, newId, sha256 } from "../util/misc";

export type TipoToken = "verificacion" | "recuperacion" | "invitacion" | "alta_operador";

/** Un registro de la colección `tokens` (diseño §3). Fechas ISO 8601 en UTC */
export interface RegistroToken {
  id: string;
  tipo: TipoToken;
  /** SHA-256 hexadecimal del token; el token en claro no se guarda */
  hash: string;
  email: string;
  /** Empresa: la de la invitación, o la de la persona */
  oid?: string;
  /** Persona dueña del token (verificación y recuperación) */
  uid?: string;
  /** Rol de la invitación */
  rol?: Role;
  /** Quién invitó */
  invitadoPor?: string;
  /** Nombre que el admin escribió al invitar (opcional) */
  nombre?: string;
  expira: string;
  creado: string;
  usado?: boolean;
  anulado?: boolean;
}

/** Un registro sin su `hash`: lo que sale de este módulo al leer, listar o consumir */
export type TokenGuardado = Omit<RegistroToken, "hash">;

export type DatosToken = Pick<RegistroToken, "tipo" | "email" | "uid" | "oid" | "rol" | "invitadoPor" | "nombre">;

const HORA_MS = 3_600_000;
const DIA_MS = 24 * HORA_MS;

/** Vigencia de cada tipo desde que se crea */
const DURACION_MS: Record<TipoToken, number> = {
  verificacion: DIA_MS,
  recuperacion: HORA_MS,
  invitacion: 7 * DIA_MS,
  alta_operador: DIA_MS,
};

/** Ruta de la pantalla que abre cada enlace (diseño §6) */
const RUTA_ENLACE: Record<TipoToken, string> = {
  verificacion: "/acceso/verificar",
  recuperacion: "/acceso/restablecer",
  invitacion: "/acceso/invitacion",
  alta_operador: "/plataforma/alta",
};

/** M1: el 410 de verificación, recuperación y alta de operador */
export const ENLACE_VENCIDO = "Este enlace venció o ya se usó. Pide un enlace nuevo.";
/** M2: el 410 de la invitación */
export const INVITACION_VENCIDA = "Esta invitación venció o fue anulada. Pide a quien te invitó que la envíe de nuevo.";

const col = (store: Store): Collection<RegistroToken> => store.collection<RegistroToken>("tokens");

const vigente = (r: RegistroToken, ahora: number) => !r.usado && !r.anulado && Date.parse(r.expira) > ahora;

const sinHash = ({ hash: _h, ...resto }: RegistroToken): TokenGuardado => resto;

/** El 410 de un enlace que ya no sirve, con el mensaje del tipo pedido */
export function enlaceVencido(tipo: TipoToken): HttpError {
  return new HttpError(410, tipo === "invitacion" ? INVITACION_VENCIDA : ENLACE_VENCIDO);
}

/** Anula un registro si sigue vigente; `true` si lo anuló. Uno borrado en paralelo ya no vale: no es error */
async function anular(c: Collection<RegistroToken>, id: string, ahora: number): Promise<boolean> {
  let anulado = false;
  await c
    .update(id, (x) => {
      if (!vigente(x, ahora)) return;
      x.anulado = true;
      anulado = true;
    })
    .catch((e: unknown) => {
      if (!(e instanceof HttpError && e.status === 404)) throw e;
    });
  return anulado;
}

/**
 * Crea un token y su registro, y anula los vigentes del mismo tipo y correo (si es `invitacion`, solo los de la misma
 * empresa). Devuelve el token en claro, que no queda guardado en ningún campo.
 */
export async function createToken(store: Store, datos: DatosToken): Promise<{ token: string; record: RegistroToken }> {
  const c = col(store);
  const ahora = Date.now();
  const porEmpresa = datos.tipo === "invitacion";
  const filtro: Filtro = { tipo: datos.tipo, email: datos.email };
  if (porEmpresa && datos.oid) filtro.oid = datos.oid;
  const previos = await c.find(filtro, (t) => vigente(t, ahora) && (!porEmpresa || t.oid === datos.oid));
  for (const p of previos) await anular(c, p.id, ahora);

  const token = randomBytes(32).toString("base64url");
  const record: RegistroToken = {
    id: newId("tok_"),
    tipo: datos.tipo,
    hash: sha256(token),
    email: datos.email,
    ...(datos.oid ? { oid: datos.oid } : {}),
    ...(datos.uid ? { uid: datos.uid } : {}),
    ...(datos.rol ? { rol: datos.rol } : {}),
    ...(datos.invitadoPor ? { invitadoPor: datos.invitadoPor } : {}),
    ...(datos.nombre ? { nombre: datos.nombre } : {}),
    expira: new Date(ahora + DURACION_MS[datos.tipo]).toISOString(),
    creado: new Date(ahora).toISOString(),
  };
  await c.insert(record);
  return { token, record };
}

/** El registro vigente de un token de ese tipo; si no lo hay, el 410 del tipo */
async function buscarVigente(store: Store, tipo: TipoToken, token: unknown): Promise<RegistroToken> {
  const r = typeof token === "string" && token ? await col(store).findOne({ hash: sha256(token) }) : undefined;
  if (!r || r.tipo !== tipo || !vigente(r, Date.now())) throw enlaceVencido(tipo);
  return r;
}

/** Lee un token vigente sin gastarlo (la invitación antes de aceptarla) */
export async function readToken(store: Store, tipo: TipoToken, token: unknown): Promise<TokenGuardado> {
  return sinHash(await buscarVigente(store, tipo, token));
}

/** Gasta un token: la comprobación y la marca `usado` van en un solo `update`, así dos consumos a la vez dan uno solo */
export async function consumeToken(store: Store, tipo: TipoToken, token: unknown): Promise<TokenGuardado> {
  const r = await buscarVigente(store, tipo, token);
  const ahora = Date.now();
  try {
    const usado = await col(store).update(r.id, (x) => {
      if (x.tipo !== tipo || !vigente(x, ahora)) throw enlaceVencido(tipo);
      x.usado = true;
    });
    return sinHash(usado);
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) throw enlaceVencido(tipo);
    throw e;
  }
}

/** Los registros vigentes que cumplen un filtro de igualdad, del más antiguo al más nuevo, sin `hash` */
export async function listTokens(store: Store, filtro: Filtro): Promise<TokenGuardado[]> {
  const ahora = Date.now();
  const regs = await col(store).find(filtro, (t) => vigente(t, ahora));
  return regs.sort((a, b) => a.creado.localeCompare(b.creado)).map(sinHash);
}

/** Cuántos registros cumplen el filtro y se crearon en `desde` o después, en cualquier estado. No cambia nada */
export async function countTokens(store: Store, filtro: Filtro, desde: Date): Promise<number> {
  const limite = desde.getTime();
  return (await col(store).find(filtro, (t) => Date.parse(t.creado) >= limite)).length;
}

/** Anula los vigentes que cumplen el filtro (p. ej. `{ id }`); devuelve cuántos anuló */
export async function revokeTokens(store: Store, filtro: Filtro): Promise<number> {
  const c = col(store);
  const ahora = Date.now();
  let n = 0;
  for (const r of await c.find(filtro, (t) => vigente(t, ahora))) if (await anular(c, r.id, ahora)) n++;
  return n;
}

/** Borra los tokens de una empresa: los de su `oid` y los de sus personas (`uids`) */
export async function deleteOrgTokens(store: Store, oid: string, uids: string[]): Promise<void> {
  const c = col(store);
  const ids = new Set((await c.find({ oid })).map((r) => r.id));
  for (const uid of uids) for (const r of await c.find({ uid })) ids.add(r.id);
  for (const id of ids) await c.remove(id);
}

/** Tarea `limpieza` (RF-28): borra los tokens con `expira` ≤ `ahora`, en cualquier estado; devuelve cuántos borró */
export async function deleteExpiredTokens(store: Store, ahora: Date): Promise<number> {
  const c = col(store);
  const limite = ahora.getTime();
  let n = 0;
  for (const r of await c.find((t) => Date.parse(t.expira) <= limite)) if (await c.remove(r.id)) n++;
  return n;
}

/** El enlace de un token: `CAPABASE_APP_URL` (sin la barra final) más la ruta de su pantalla y `?t=<token>` */
export function tokenLink(tipo: TipoToken, token: string): string {
  const base = (process.env.CAPABASE_APP_URL ?? "").trim().replace(/\/+$/, "");
  return `${base}${RUTA_ENLACE[tipo]}?t=${token}`;
}
