/**
 * Entrar como soporte (Spec RF-17 · RN-04 · RN-01). Un operador, con su sesión de operador y un motivo, abre en una
 * empresa una sesión de la app de 30 minutos que no se renueva, de solo lectura (rol efectivo lector) y marcada como
 * soporte. El ingreso queda en la bitácora de plataforma y en la de la empresa (por `plataforma/bitacora.ts`) y se avisa a
 * sus admins (`soporte_ingreso`, que no se puede apagar). Un correo que falla no frena el ingreso (RN-09).
 *
 * La sesión vive en `auth/sesiones.ts` (única puerta a su colección); aquí se arma lo que ve la app de ella: la persona
 * es un lector sin datos de acceso del operador y `soporte { operador, hasta }`, y la franja de `GET account`. La regla
 * de solo lectura (toda mutación → 403) está en un solo lugar: el handler, antes de leer el cuerpo.
 */
import type { Store } from "../store/store";
import type { Avisos } from "../avisos/avisos";
import type { Sesiones, SesionValida } from "../auth/sesiones";
import type { Franja, Org, Session } from "../types";
import { formatDateLong } from "../util/chile";
import { HttpError } from "../util/misc";
import { type BitacoraPlataforma, exigirMotivo } from "./bitacora";
import type { OperadorPublico } from "./operadores";

/** Max-Age de la cookie de soporte, en segundos (30 minutos) */
export const SOPORTE_COOKIE_S = 30 * 60;

let fmtSantiago: Intl.DateTimeFormat | null = null;

/** Día `AAAA-MM-DD` y hora `HH:MM` (24 horas) de un instante en America/Santiago */
function enSantiago(instante: string | Date): { dia: string; hora: string } {
  fmtSantiago ??= new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const p = Object.fromEntries(fmtSantiago.formatToParts(new Date(instante)).map((x) => [x.type, x.value]));
  return { dia: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
}

export interface DepsSoporte {
  store: Store;
  sesiones: Pick<Sesiones, "crearSoporte">;
  bitacora: Pick<BitacoraPlataforma, "anotar" | "anotarEnEmpresa">;
  avisos: Pick<Avisos, "emitir">;
}

/**
 * `POST plataforma/orgs/:id/impersonate { motivo }`: sin motivo → 400; empresa inexistente → 404; si no, crea la
 * sesión, anota las dos bitácoras y avisa a los admins. Devuelve el token de la sesión (va en la cookie de la app).
 */
export async function entrarComoSoporte(
  deps: DepsSoporte,
  op: Pick<OperadorPublico, "id" | "nombre">,
  orgId: string,
  input: { motivo?: unknown },
  origen: { ip?: string; agente?: string } = {},
): Promise<{ token: string }> {
  const motivo = exigirMotivo(input?.motivo);
  const org = await deps.store.collection<Org>("orgs").get(orgId);
  if (!org) throw new HttpError(404, "La organización no existe");
  const { token, registro } = await deps.sesiones.crearSoporte(org.id, op, motivo, origen);
  await deps.bitacora.anotar(op, { accion: "impersonate", orgId: org.id, motivo, detalle: `sesión ${registro.id}` });
  await deps.bitacora.anotarEnEmpresa(org.id, op, "ingreso de soporte", motivo);
  try {
    // período = la sesión: cada ingreso avisa
    const dia = enSantiago(registro.creada).dia;
    await deps.avisos.emitir("soporte_ingreso", { orgId: org.id, periodo: registro.id, operador: op.nombre, empresa: org.name, fecha: formatDateLong(dia), motivo });
  } catch (e) {
    console.error(`[capabase] no se pudo avisar el ingreso de soporte en ${org.id}: ${(e as Error)?.message ?? e}`);
  }
  return { token };
}

/** La sesión que ve la app con una sesión de soporte: un lector de la empresa, sin datos de acceso, con su marca */
export function sesionDeSoporte(org: Org, v: SesionValida & { soporte: NonNullable<SesionValida["soporte"]> }): Session {
  return {
    user: {
      id: v.uid,
      orgId: org.id,
      email: "",
      name: v.soporte.operador,
      role: "lector",
      createdAt: new Date(Date.parse(v.soporte.hasta) - SOPORTE_COOKIE_S * 1000).toISOString(),
      correoVerificado: true,
    },
    org,
    soporte: { operador: v.soporte.operador, hasta: v.soporte.hasta },
  };
}

/** La franja de `GET account` en una sesión de soporte: «… termina a las HH:MM» (hora de Santiago) */
export function franjaSoporte(soporte: NonNullable<Session["soporte"]>): Franja {
  return { tipo: "soporte", texto: `Sesión de soporte de ${soporte.operador} · solo lectura · termina a las ${enSantiago(soporte.hasta).hora}` };
}
