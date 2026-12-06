/**
 * Secuencia de correos de bienvenida (Spec RF-33 · RF-30 · RN-02 · respuestas RF-33 · P1–P6 e INT-1 · P1):
 *
 * - `avisarBienvenida`: al crear la cuenta con `POST auth/register`, el aviso `bienvenida` a quien la crea, con los días
 *   de prueba de su suscripción recién creada (los de `CAPABASE_DIAS_PRUEBA`). No lanza: un error va al log sin el correo.
 * - `tareaBienvenida` (tarea diaria): deja las marcas de los pasos hechos (`marcarPasosHechos` de RF-31) y, entre las 72 h
 *   y los 7 días desde la creación de la empresa y sin trabajo generado (`tieneTrabajoGenerado`), manda a cada admin el
 *   `bienvenida_recordatorio` con su nombre (período «dia3»: cada admin lo recibe una vez).
 * - `tareaPrueba` (tarea diaria): avisa `prueba_por_terminar` desde 72 h antes del fin de la prueba, llama al único cierre
 *   de prueba (`cerrarPruebas` de RF-28) y emite `prueba_terminada` a toda cuenta `suspendida (fin_prueba)` cuya prueba
 *   terminó en los últimos 7 días (período = `pruebaHasta`: no se repite). Nunca `cuenta_suspendida`; nada se borra.
 *
 * Un error en una empresa no detiene a las demás y queda en `console.error`.
 */
import type { Avisos } from "../avisos/avisos";
import { PANTALLA_PLAN, enlaceApp } from "../plataforma/acciones";
import type { Suscripciones } from "../plataforma/suscripciones";
import type { Store } from "../store/store";
import { cerrarPruebas } from "../tareas/prueba";
import type { Org, Suscripcion, User } from "../types";
import { formatDateLong } from "../util/chile";
import { marcarPasosHechos, tieneTrabajoGenerado } from "./estado";

const HORA_MS = 3_600_000;
const DIA_MS = 24 * HORA_MS;
/** Pantalla de la bienvenida en la app (RF-35): el `{enlace}` de `bienvenida` y `bienvenida_recordatorio` */
const PANTALLA_BIENVENIDA = "/bienvenida";
/** Ventana del recordatorio desde la creación de la empresa (respuesta RF-33 · P5) */
const RECORDATORIO_DESDE_MS = 72 * HORA_MS;
const RECORDATORIO_HASTA_MS = 7 * DIA_MS;
/** El aviso previo sale desde 72 h antes del fin de la prueba */
const AVISO_PREVIO_MS = 72 * HORA_MS;
/** `prueba_terminada` se recupera hasta 7 días después del fin de la prueba (respuesta RF-33 · P1) */
const RECUPERA_TERMINADA_MS = 7 * DIA_MS;

export interface DepsBienvenida {
  store: Store;
  avisos: Pick<Avisos, "emitir">;
}

export interface DepsSecuenciaPrueba extends DepsBienvenida {
  suscripciones: Pick<Suscripciones, "deEmpresa" | "cerrarPrueba">;
}

const mensaje = (e: unknown) => (e instanceof Error ? e.message : String(e));
const orgs = (store: Store) => store.collection<Org>("orgs").find();
const admins = (store: Store, orgId: string) => store.collection<User>("users").find({ orgId, role: "admin" });

/** «AAAA-MM-DD» del instante en America/Santiago */
function diaEnSantiago(t: Date): string {
  const partes = new Intl.DateTimeFormat("en-US", { timeZone: "America/Santiago", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(t);
  const p = (tipo: string) => partes.find((x) => x.type === tipo)?.value ?? "";
  return `${p("year")}-${p("month")}-${p("day")}`;
}

/** El aviso `bienvenida` de una cuenta recién creada. No lanza: sin aviso la cuenta funciona igual (RN-09) */
export async function avisarBienvenida(deps: { avisos: Pick<Avisos, "emitir">; suscripciones: Pick<Suscripciones, "deEmpresa"> }, user: Pick<User, "id" | "name">, org: Pick<Org, "id" | "name">): Promise<void> {
  try {
    const sus = await deps.suscripciones.deEmpresa(org.id);
    const dias = Math.round((Date.parse(sus.pruebaHasta) - Date.parse(sus.periodoInicio)) / DIA_MS);
    await deps.avisos.emitir("bienvenida", { orgId: org.id, uid: user.id, periodo: org.id, nombre: user.name, empresa: org.name, dias, enlace: enlaceApp(PANTALLA_BIENVENIDA) });
  } catch (e) {
    console.error(`[capabase] no se pudo enviar la bienvenida (persona ${user.id}): ${mensaje(e)}`);
  }
}

/** Tarea diaria `bienvenida`: marcas de los pasos hechos y recordatorio del día 3; devuelve cuántas empresas lo recibieron */
export async function tareaBienvenida(deps: DepsBienvenida, ahora: Date): Promise<{ recordatorios: number }> {
  let recordatorios = 0;
  for (const org of await orgs(deps.store)) {
    try {
      await marcarPasosHechos(deps.store, org.id);
      const desde = ahora.getTime() - Date.parse(org.createdAt);
      if (!(desde >= RECORDATORIO_DESDE_MS && desde < RECORDATORIO_HASTA_MS)) continue;
      if (await tieneTrabajoGenerado(deps.store, org.id)) continue;
      for (const a of await admins(deps.store, org.id)) {
        await deps.avisos.emitir("bienvenida_recordatorio", { orgId: org.id, uid: a.id, periodo: "dia3", nombre: a.name, enlace: enlaceApp(PANTALLA_BIENVENIDA) });
      }
      recordatorios += 1;
    } catch (e) {
      console.error(`[capabase] tarea bienvenida: la empresa ${org.id} falló: ${mensaje(e)}`);
    }
  }
  return { recordatorios };
}

const enPrueba = (s: Suscripcion) => s.estado === "prueba";
const terminadaReciente = (s: Suscripcion, ahora: Date) => {
  const fin = Date.parse(s.pruebaHasta);
  return s.estado === "suspendida" && s.suspendidaPor === "fin_prueba" && fin <= ahora.getTime() && fin >= ahora.getTime() - RECUPERA_TERMINADA_MS;
};

/** Recorre las empresas con su suscripción; un error en una queda en el log y sigue con la siguiente */
async function porEmpresa(deps: DepsSecuenciaPrueba, fn: (org: Org, sus: Suscripcion) => Promise<void>): Promise<void> {
  for (const org of await orgs(deps.store)) {
    try {
      await fn(org, await deps.suscripciones.deEmpresa(org.id));
    } catch (e) {
      console.error(`[capabase] tarea prueba: la empresa ${org.id} falló: ${mensaje(e)}`);
    }
  }
}

/** Tarea diaria `prueba`: aviso previo, cierre de las pruebas vencidas (RF-28) y `prueba_terminada`; devuelve las cerradas */
export async function tareaPrueba(deps: DepsSecuenciaPrueba, ahora: Date): Promise<{ suspendidas: number }> {
  const t = ahora.getTime();
  // (1) aviso previo: desde 72 h antes del fin hasta antes del fin
  await porEmpresa(deps, async (org, sus) => {
    const fin = Date.parse(sus.pruebaHasta);
    if (!enPrueba(sus) || !(fin - AVISO_PREVIO_MS <= t && t < fin)) return;
    await deps.avisos.emitir("prueba_por_terminar", {
      orgId: org.id,
      periodo: sus.pruebaHasta,
      dias: Math.ceil((fin - t) / DIA_MS),
      empresa: org.name,
      fecha: formatDateLong(diaEnSantiago(new Date(fin))),
      enlace: enlaceApp(PANTALLA_PLAN),
    });
  });
  // (2) el único cierre de prueba del núcleo
  const { suspendidas } = await cerrarPruebas({ store: deps.store, suscripciones: deps.suscripciones }, ahora);
  // (3) fin de la prueba: también recupera las cerradas en los últimos 7 días (la clave lleva `pruebaHasta`)
  await porEmpresa(deps, async (org, sus) => {
    if (!terminadaReciente(sus, ahora)) return;
    await deps.avisos.emitir("prueba_terminada", { orgId: org.id, periodo: sus.pruebaHasta, empresa: org.name, enlace: enlaceApp(PANTALLA_PLAN) });
  });
  return { suspendidas };
}
