/**
 * Estado de bienvenida de una empresa (Spec RF-31 · respuestas RF-31 · P1–P6 e INT-1 · P1): los pasos `empresa`,
 * `equipo`, `primer_trabajo` y `listo`, calculados de los datos o de una marca, para `GET onboarding`,
 * `POST onboarding/skip` y `POST onboarding/hide`, y para la secuencia de correos (RF-33).
 *
 * - `empresa`: el nombre, sin espacios a los lados, no está vacío ni es el nombre por omisión del registro.
 * - `equipo`: la marca `equipoHecho`, el paso omitido (`equipoOmitido`), más de una persona en la empresa o al menos una
 *   invitación creada para ella en cualquier estado (se cuentan por `auth/tokens.ts`, el único que abre esa colección).
 * - `primer_trabajo` («trabajo generado»): la marca `primerTrabajoHecho` o un trabajo de la empresa con uno o más
 *   elementos en `outputs`, en cualquier estado (`tieneTrabajoGenerado`, la única función de esta regla).
 * - `listo`: los otros tres pasos están hechos. Solo `equipo` se puede omitir.
 *
 * Todo vive en el campo `bienvenida` del registro de `orgs` de la empresa. Leer nunca escribe: las marcas las deja solo
 * `marcarPasosHechos`, que llama la tarea diaria `bienvenida` (`bienvenida/secuencia.ts`), y no se borran.
 */
import { countTokens } from "../auth/tokens";
import type { Store } from "../store/store";
import type { Job, Org, User } from "../types";
import { HttpError } from "../util/misc";

/** Nombre que el registro da a una empresa sin nombre: no cuenta como nombre definido (respuesta RF-31 · P1) */
export const NOMBRE_POR_OMISION = "Mi organización";
/** El 400 de omitir un paso que no es `equipo` (respuestas RF-31 · P5 y P6) */
export const PASO_NO_OMITIBLE = "Este paso no se puede omitir";

export type IdPaso = "empresa" | "equipo" | "primer_trabajo" | "listo";

export interface PasoBienvenida {
  id: IdPaso;
  hecho: boolean;
  omitible: boolean;
}

/** El cuerpo de `GET onboarding` (y de las dos POST) */
export interface EstadoBienvenida {
  pasos: PasoBienvenida[];
  oculta: boolean;
}

type Bienvenida = NonNullable<Org["bienvenida"]>;

const orgs = (store: Store) => store.collection<Org>("orgs");

async function orgDe(store: Store, orgId: string): Promise<Org> {
  const org = await orgs(store).get(orgId);
  if (!org) throw new HttpError(404, "La organización no existe");
  return org;
}

/** `equipo` por datos: más de una persona en la empresa o una invitación creada para ella, en cualquier estado */
async function equipoPorDatos(store: Store, orgId: string): Promise<boolean> {
  if ((await store.collection<User>("users").find({ orgId })).length > 1) return true;
  return (await countTokens(store, { tipo: "invitacion", oid: orgId }, new Date(0))) > 0;
}

/** `primer_trabajo` por datos: un trabajo de la empresa con uno o más elementos en `outputs`, en cualquier estado */
async function trabajoPorDatos(store: Store, orgId: string): Promise<boolean> {
  const conSalidas = await store.paraEmpresa(orgId).collection<Job>("jobs").findOne((j) => (j.outputs?.length ?? 0) > 0);
  return conSalidas !== undefined;
}

/** «Trabajo generado» (respuesta RF-31 · P2): la marca o el cálculo. La usan `GET onboarding` y el recordatorio del día 3 */
export async function tieneTrabajoGenerado(store: Store, orgId: string): Promise<boolean> {
  const org = await orgs(store).get(orgId);
  if (org?.bienvenida?.primerTrabajoHecho) return true;
  return trabajoPorDatos(store, orgId);
}

/** Los cuatro pasos de la empresa, en su orden, y si la lista está oculta. No escribe nada */
export async function estadoBienvenida(store: Store, orgId: string): Promise<EstadoBienvenida> {
  const org = await orgDe(store, orgId);
  const b: Bienvenida = org.bienvenida ?? {};
  const nombre = (org.name ?? "").trim();
  const empresa = nombre !== "" && nombre !== NOMBRE_POR_OMISION;
  const equipo = !!b.equipoHecho || !!b.equipoOmitido || (await equipoPorDatos(store, orgId));
  const primerTrabajo = !!b.primerTrabajoHecho || (await trabajoPorDatos(store, orgId));
  return {
    pasos: [
      { id: "empresa", hecho: empresa, omitible: false },
      { id: "equipo", hecho: equipo, omitible: true },
      { id: "primer_trabajo", hecho: primerTrabajo, omitible: false },
      { id: "listo", hecho: empresa && equipo && primerTrabajo, omitible: false },
    ],
    oculta: !!b.oculta,
  };
}

/** Suma campos a `bienvenida` conservando los demás; si ya estaban todos, no escribe */
async function anotar(store: Store, orgId: string, campos: Bienvenida): Promise<void> {
  const org = await orgDe(store, orgId);
  const actual: Bienvenida = org.bienvenida ?? {};
  if ((Object.keys(campos) as Array<keyof Bienvenida>).every((k) => actual[k] === campos[k])) return;
  await orgs(store).update(orgId, (o) => {
    o.bienvenida = { ...(o.bienvenida ?? {}), ...campos };
  });
}

/** `POST onboarding/skip { paso }` (solo admin, lo exige quien llama): solo `equipo` se omite; otro valor, 400 sin escribir */
export async function omitirPaso(store: Store, orgId: string, paso: unknown): Promise<EstadoBienvenida> {
  if (paso !== "equipo") throw new HttpError(400, PASO_NO_OMITIBLE);
  await anotar(store, orgId, { equipoOmitido: true });
  return estadoBienvenida(store, orgId);
}

/** `POST onboarding/hide` (solo admin, lo exige quien llama): oculta la lista para toda la empresa; no cambia ningún paso */
export async function ocultarLista(store: Store, orgId: string): Promise<EstadoBienvenida> {
  await anotar(store, orgId, { oculta: true });
  return estadoBienvenida(store, orgId);
}

/**
 * Deja las marcas de los pasos que el cálculo por datos da hechos (respuesta INT-1 · P1): `equipoHecho` por personas o
 * invitaciones (no por la omisión) y `primerTrabajoHecho` por trabajos con `outputs`. Solo agrega lo que falta, conserva
 * lo demás y, si no hay nada que marcar, no escribe. La llama solo la tarea diaria `bienvenida`
 */
export async function marcarPasosHechos(store: Store, orgId: string): Promise<void> {
  const org = await orgs(store).get(orgId);
  if (!org) return;
  const b: Bienvenida = org.bienvenida ?? {};
  const nuevas: Bienvenida = {};
  if (!b.equipoHecho && (await equipoPorDatos(store, orgId))) nuevas.equipoHecho = true;
  if (!b.primerTrabajoHecho && (await trabajoPorDatos(store, orgId))) nuevas.primerTrabajoHecho = true;
  if (!Object.keys(nuevas).length) return;
  await orgs(store).update(orgId, (o) => {
    o.bienvenida = { ...(o.bienvenida ?? {}), ...nuevas };
  });
}
