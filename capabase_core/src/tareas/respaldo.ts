/**
 * Respaldo diario de la base (Spec RF-49): la tarea `respaldo` de RF-28 guarda todas las colecciones con registros en
 * un solo archivo `respaldos/respaldo-<AAAA-MM-DD>.json.gz` del almacenamiento de archivos del motor (día de
 * America/Santiago; un segundo respaldo del mismo día lo reemplaza) y aplica la retención: los 14 más recientes y el
 * más reciente de cada una de las 8 semanas (lunes a domingo, por la fecha del nombre) más recientes que tienen
 * respaldo (respuesta RF-49 · P2). Otro archivo de `respaldos/` no se toca.
 *
 * - El estado (`estadoRespaldo`) se lee del listado de `respaldos/`: el último es el de fecha de nombre más reciente y
 *   su `fecha` es la de modificación del almacenamiento; `atrasado` = sin respaldo o más de 48 horas desde esa fecha.
 * - Al terminar el cuerpo (salga bien o mal), si el estado es `atrasado` se avisa a los operadores activos por correo
 *   (`operador_respaldo_atrasado`), una vez por día de Santiago (respuesta RF-49 · P3). El aviso va con una empresa
 *   fija de plataforma: no sale en «Avisos» de la consola ni lo reintenta la tarea horaria (S4).
 * - `restaurar` carga un respaldo en una base vacía; lo usa el comando `tareas/restaurar-respaldo.ts`, que corre una
 *   persona (ADR-010). Ninguna ruta entrega ni restaura un respaldo.
 */
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import type { Store } from "../store/store";
import type { FileStorage } from "../storage/storage";
import type { Avisos } from "../avisos/avisos";
import type { EstadoRespaldo } from "../types";
import { type Volcado, cargarColecciones, volcarColecciones } from "../datos/todas-las-colecciones";
import { enlaceApp } from "../plataforma/acciones";
import { formatDateLong, santiagoDay } from "../util/chile";

export const CARPETA_RESPALDOS = "respaldos";
/** Dónde guardan el motor y el comando de restauración la base de archivos dentro del directorio de datos */
export const carpetaBase = (dataDir: string) => path.join(dataDir, "db");
/** Dónde guardan el motor y el comando de restauración los archivos dentro del directorio de datos */
export const carpetaArchivos = (dataDir: string) => path.join(dataDir, "archivos");
/** Un archivo de respaldo: `respaldo-AAAA-MM-DD.json.gz` */
const PATRON = /^respaldo-(\d{4}-\d{2}-\d{2})\.json\.gz$/;
const DIARIOS = 14;
const SEMANAS = 8;
const DIA_MS = 86_400_000;
/** Pasado este plazo sin un respaldo nuevo, el estado es `atrasado` */
const ATRASO_MS = 48 * 3_600_000;
/** La «empresa» de los avisos de plataforma: no es una empresa real (S4) */
const ORG_PLATAFORMA = "plataforma";
const EVENTO_ATRASO = "operador_respaldo_atrasado";

export interface DepsRespaldo {
  store: Pick<Store, "collection" | "colecciones">;
  storage: FileStorage;
  /** Sin avisos (p. ej. en el comando), no se avisa del atraso */
  avisos?: Pick<Avisos, "emitir">;
}

/** El detalle de la tarea en el resumen de `POST plataforma/tareas` */
export interface DetalleRespaldo {
  archivo: string;
  bytes: number;
  borrados: number;
}

export const nombreRespaldo = (dia: string) => `respaldo-${dia}.json.gz`;
const rutaRespaldo = (archivo: string) => `${CARPETA_RESPALDOS}/${archivo}`;
const mensaje = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Los respaldos de `respaldos/` (solo los del patrón), del más reciente al más viejo por la fecha del nombre */
async function listar(storage: FileStorage): Promise<Array<{ nombre: string; dia: string; bytes: number; modificado?: string }>> {
  const out: Array<{ nombre: string; dia: string; bytes: number; modificado?: string }> = [];
  for (const e of await storage.list(CARPETA_RESPALDOS)) {
    const m = e.kind === "file" ? PATRON.exec(e.name) : null;
    if (m) out.push({ nombre: e.name, dia: m[1]!, bytes: e.size ?? 0, modificado: e.modifiedAt });
  }
  return out.sort((a, b) => (a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : 0));
}

/** El lunes (`AAAA-MM-DD`) de la semana de un día */
function lunesDe(dia: string): string {
  const t = Date.parse(`${dia}T00:00:00.000Z`);
  const desdeLunes = (new Date(t).getUTCDay() + 6) % 7;
  return new Date(t - desdeLunes * DIA_MS).toISOString().slice(0, 10);
}

/** Los nombres que la retención conserva: los 14 más recientes y el más reciente de cada una de las 8 semanas más recientes */
export function conservar(dias: string[]): Set<string> {
  const orden = [...new Set(dias)].sort().reverse();
  const quedan = new Set(orden.slice(0, DIARIOS));
  const semanas = new Set<string>();
  for (const d of orden) {
    const lunes = lunesDe(d);
    if (semanas.has(lunes)) continue;
    if (semanas.size >= SEMANAS) break;
    semanas.add(lunes);
    quedan.add(d);
  }
  return quedan;
}

/** Borra los respaldos que la retención no conserva; devuelve cuántos borró */
async function aplicarRetencion(storage: FileStorage): Promise<number> {
  const lista = await listar(storage);
  const quedan = conservar(lista.map((r) => r.dia));
  let borrados = 0;
  for (const r of lista) {
    if (quedan.has(r.dia)) continue;
    await storage.remove(rutaRespaldo(r.nombre));
    borrados += 1;
  }
  return borrados;
}

/** Guarda el respaldo del día de Santiago de `ahora` y aplica la retención */
export async function respaldar(deps: DepsRespaldo, ahora: Date = new Date()): Promise<DetalleRespaldo> {
  const dia = santiagoDay(ahora);
  if (!dia) throw new RangeError("Invalid time value");
  const archivo = nombreRespaldo(dia);
  const contenido = { version: 1, creado: ahora.toISOString(), colecciones: await volcarColecciones(deps.store) };
  const datos = gzipSync(Buffer.from(JSON.stringify(contenido), "utf8"));
  await deps.storage.put(rutaRespaldo(archivo), datos);
  const borrados = await aplicarRetencion(deps.storage);
  return { archivo, bytes: datos.length, borrados };
}

/** El último respaldo (o `null`) y si pasaron más de 48 horas sin uno */
export async function estadoRespaldo(storage: FileStorage, ahora: Date = new Date()): Promise<EstadoRespaldo> {
  const [ultimo] = await listar(storage);
  if (!ultimo) return { ultimo: null, atrasado: true };
  const t = ultimo.modificado ? Date.parse(ultimo.modificado) : Date.parse(`${ultimo.dia}T00:00:00.000Z`);
  return {
    ultimo: { archivo: ultimo.nombre, fecha: new Date(t).toISOString(), bytes: ultimo.bytes },
    atrasado: ahora.getTime() - t > ATRASO_MS,
  };
}

/** Si el respaldo está atrasado, avisa a los operadores (una vez por día de Santiago). Nunca lanza */
async function avisarSiAtrasado(deps: DepsRespaldo, ahora: Date): Promise<void> {
  if (!deps.avisos) return;
  try {
    const estado = await estadoRespaldo(deps.storage, ahora);
    if (!estado.atrasado) return;
    const dia = estado.ultimo ? santiagoDay(estado.ultimo.fecha) : null;
    await deps.avisos.emitir(EVENTO_ATRASO, {
      orgId: ORG_PLATAFORMA,
      periodo: santiagoDay(ahora) ?? ahora.toISOString().slice(0, 10),
      fecha: dia ? formatDateLong(dia) : undefined,
      enlace: enlaceApp("/plataforma"),
    });
  } catch (e) {
    console.error(`[capabase] tarea respaldo: no se pudo avisar del atraso: ${mensaje(e)}`);
  }
}

/** El cuerpo de la tarea `respaldo` (RF-28): respalda y, salga bien o mal, revisa el atraso de 48 horas */
export async function tareaRespaldo(deps: DepsRespaldo, ahora: Date = new Date()): Promise<DetalleRespaldo> {
  try {
    return await respaldar(deps, ahora);
  } finally {
    await avisarSiAtrasado(deps, ahora);
  }
}

/** Lee un respaldo por su nombre (`respaldo-AAAA-MM-DD.json.gz`, sin `respaldos/`) */
export async function leerRespaldo(storage: FileStorage, archivo: string): Promise<Volcado> {
  const contenido = JSON.parse(gunzipSync(await storage.get(rutaRespaldo(archivo))).toString("utf8")) as { version?: number; colecciones?: Volcado };
  if (contenido.version !== 1 || typeof contenido.colecciones !== "object" || contenido.colecciones === null) throw new Error("El archivo no es un respaldo válido");
  return contenido.colecciones;
}

/**
 * Carga un respaldo en la base. No revisa que esté vacía: eso lo hace quien la llama (el comando), antes de cambiar
 * nada. Devuelve cuántas colecciones y registros cargó.
 */
export async function restaurar(deps: Pick<DepsRespaldo, "store" | "storage">, archivo: string): Promise<{ colecciones: number; registros: number }> {
  return cargarColecciones(deps.store, await leerRespaldo(deps.storage, archivo));
}

/** `true` si el nombre es el de un respaldo (`respaldo-AAAA-MM-DD.json.gz`) */
export const esNombreRespaldo = (archivo: string) => PATRON.test(archivo);
