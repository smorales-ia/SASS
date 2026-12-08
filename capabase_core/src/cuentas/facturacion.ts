/**
 * Datos de facturación de la empresa (Spec RF-19 · respuestas RF-19 · P1–P5): razón social, RUT, giro, dirección, comuna
 * y correo de facturación. Viven en el registro de `orgs` (campo `perfilFacturacion`, el que lee la consola) y solo el
 * admin los lee y guarda, por `GET/PUT account/billing-profile` (el rol lo comprueba el motor). Guardar acepta campos
 * vacíos; contratar un plan exige los seis (`exigirPerfilCompleto`). Ninguna sesión los entrega (`sinPerfil`).
 */
import type { Store } from "../store/store";
import type { Org, PerfilFacturacion } from "../types";
import { formatRut, isValidRut } from "../util/chile";
import { HttpError } from "../util/misc";

const CAMPOS = ["razonSocial", "rut", "giro", "direccion", "comuna", "correoFacturacion"] as const;
/** La misma expresión de correo del resto del núcleo */
const CORREO_VALIDO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const orgs = (store: Store) => store.collection<Org>("orgs");

/** Los seis campos de un perfil guardado (o de ninguno), cada uno texto; lo que falta sale `""` */
function seisCampos(p: Partial<PerfilFacturacion> | undefined): PerfilFacturacion {
  const out = {} as PerfilFacturacion;
  for (const k of CAMPOS) {
    const v: unknown = p?.[k];
    out[k] = typeof v === "string" ? v : "";
  }
  return out;
}

/** `GET account/billing-profile`: el perfil de la empresa, leído del registro de `orgs` */
export async function leerPerfil(store: Store, orgId: string): Promise<PerfilFacturacion> {
  return seisCampos((await orgs(store).get(orgId))?.perfilFacturacion);
}

/**
 * `PUT account/billing-profile`: guarda los seis campos sin espacios a los lados (otra clave se ignora; uno ausente o que
 * no es texto queda `""`). Un RUT no vacío debe ser válido y se guarda con puntos y guion; un correo no vacío debe ser un
 * correo. Si algo no pasa, 400 sin escribir nada.
 */
export async function guardarPerfil(store: Store, orgId: string, input: unknown): Promise<PerfilFacturacion> {
  const b = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const perfil = {} as PerfilFacturacion;
  for (const k of CAMPOS) perfil[k] = typeof b[k] === "string" ? (b[k] as string).trim() : "";
  if (perfil.rut) {
    if (!isValidRut(perfil.rut)) throw new HttpError(400, "Revisa el RUT: no parece válido");
    perfil.rut = formatRut(perfil.rut);
  }
  if (perfil.correoFacturacion && !CORREO_VALIDO.test(perfil.correoFacturacion)) throw new HttpError(400, "Revisa el correo de facturación: no parece válido");
  await orgs(store).update(orgId, (o) => void (o.perfilFacturacion = perfil));
  return { ...perfil };
}

/** Contratar (RF-20) con un perfil al que le falta algún campo: 400. Se lee del registro de `orgs`, nunca de la sesión */
export async function exigirPerfilCompleto(store: Store, orgId: string): Promise<void> {
  const perfil = await leerPerfil(store, orgId);
  if (CAMPOS.some((k) => !perfil[k].trim())) throw new HttpError(400, "Completa los datos de facturación de tu empresa");
}

/** La empresa tal como va en una sesión o una respuesta: sin su perfil de facturación (respuesta RF-19 · P3) */
export function sinPerfil(org: Org): Org {
  const { perfilFacturacion: _p, ...resto } = org;
  return resto;
}
