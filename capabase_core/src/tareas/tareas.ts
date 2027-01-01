/**
 * Tareas programadas (Spec RF-28 · respuestas RF-28 · P1–P4): el trabajo periódico de todo SaaS. Al arrancar el
 * servidor corren las diarias pendientes y después el propio proceso las revisa cada hora (el temporizador vive en
 * `engine/capabase.ts`, tarea 63): no depende de un reinicio ni de un servicio externo. `POST plataforma/tareas` se
 * conserva, con el mismo candado: su única llave es el Bearer de `CAPABASE_CRON_SECRET` (lo puede llamar n8n o un cron,
 * desde cualquier IP: es la única ruta `plataforma/…` fuera de `CAPABASE_OPERADOR_IPS`).
 *
 * - La lista de RF-28: `purga`, `cobros`, `prueba`, `morosidad`, `cuota`, `bienvenida` (diarias), `avisos` (horaria) y
 *   `limpieza` (diaria); `cobros` va antes que `prueba` (#91): quien paga el último día de prueba queda activo sin pasar
 *   por suspendida. Después, `respaldo` (diaria, RF-49), `vencimientos` (diaria, #66 RF-72) y
 *   `resumen_mensual` (diaria, #66 RF-74: solo avisa el día 1) y `noche` (horaria, #67 RF-80). Los cuerpos los conecta el
 *   motor (`engine/capabase.ts`).
 * - Candado en la colección global `tareas_corridas`: id `<tarea>:<AAAA-MM-DD>` (diaria) o `<tarea>:<AAAA-MM-DD>T<HH>`
 *   (horaria), con el día y la hora de America/Santiago de `ahora`. Tomarlo es insertar ese id: si ya existe (terminado
 *   o en curso aquí o en otro servidor, con o sin `fin`), la tarea se salta hasta el período siguiente.
 * - Una tarea que falla queda `error` en el resumen, su candado se borra (la llamada siguiente la reintenta) y el error
 *   va a `console.error` con su nombre; las demás corren igual. El resumen nunca trae el mensaje del error. Después del
 *   log, el error se avisa con `reportarError` (RF-48, `{ origen: "tarea", ruta: "tarea <nombre>" }`): un aviso que
 *   falla no cambia el resumen.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import type { Collection, Store } from "../store/store";
import { santiagoDateTime } from "../util/chile";
import { HttpError } from "../util/misc";
import { type ReportarError, avisarError } from "../util/errores";

export type Frecuencia = "diaria" | "horaria";
export type NombreTarea = "purga" | "prueba" | "cobros" | "morosidad" | "cuota" | "bienvenida" | "avisos" | "limpieza" | "respaldo" | "vencimientos" | "resumen_mensual" | "noche";

/**
 * Las 8 tareas de RF-28 (con `cobros` antes que `prueba`, #91) y su frecuencia, el respaldo diario de RF-49, los vencimientos de #66 RF-72, el
 * resumen mensual de #66 RF-74 y el trabajo nocturno de #67 RF-80 (horaria: de noche procesa la lista «Para la noche»; de
 * día pasa lo pendiente a la cola de día y avisa el resultado)
 */
export const TAREAS: ReadonlyArray<{ nombre: NombreTarea; frecuencia: Frecuencia }> = [
  { nombre: "purga", frecuencia: "diaria" },
  { nombre: "cobros", frecuencia: "diaria" },
  { nombre: "prueba", frecuencia: "diaria" },
  { nombre: "morosidad", frecuencia: "diaria" },
  { nombre: "cuota", frecuencia: "diaria" },
  { nombre: "bienvenida", frecuencia: "diaria" },
  { nombre: "avisos", frecuencia: "horaria" },
  { nombre: "limpieza", frecuencia: "diaria" },
  { nombre: "respaldo", frecuencia: "diaria" },
  { nombre: "vencimientos", frecuencia: "diaria" },
  { nombre: "resumen_mensual", frecuencia: "diaria" },
  { nombre: "noche", frecuencia: "horaria" },
];

/** El 401 de `POST plataforma/tareas` sin el Bearer del secreto (respuesta RF-28 · P2): el único lugar de este texto */
export const NO_AUTORIZADO = "No autorizado";

export type EstadoTarea = "corrida" | "saltada" | "error";

/** Una entrada del resumen; `detalle` es lo que devolvió el cuerpo (si devolvió algo) */
export interface ResumenTarea {
  tarea: NombreTarea;
  frecuencia: Frecuencia;
  estado: EstadoTarea;
  detalle?: unknown;
}

/** El cuerpo de una tarea: recibe `ahora` y lo que devuelve va como `detalle` */
export type CuerpoTarea = (ahora: Date) => Promise<unknown>;

/** Un registro de `tareas_corridas` (diseño §3). Fechas ISO 8601 en UTC */
interface RegistroCorrida {
  id: string;
  tarea: string;
  inicio: string;
  fin?: string;
  resultado?: "ok";
}

/** Clave del candado: `<tarea>:<AAAA-MM-DD>` o `<tarea>:<AAAA-MM-DD>T<HH>` con el día y la hora (00 a 23) de Santiago */
export function claveCandado(tarea: string, frecuencia: Frecuencia, ahora: Date): string {
  const t = santiagoDateTime(ahora);
  if (!t) throw new RangeError("Invalid time value");
  return frecuencia === "horaria" ? `${tarea}:${t.dia}T${t.hora}` : `${tarea}:${t.dia}`;
}

/**
 * Clave del candado de una ronda de 15 minutos (#67 RF-78, carpeta vigilada): `<tarea>:<AAAA-MM-DD>T<HH>:<MM>` con el
 * cuarto de hora de Santiago (MM = 00, 15, 30 o 45)
 */
export function claveCuartoDeHora(tarea: string, ahora: Date): string {
  const t = santiagoDateTime(ahora);
  if (!t) throw new RangeError("Invalid time value");
  return `${tarea}:${t.dia}T${t.hora}:${String(Math.floor(Number(t.minuto) / 15) * 15).padStart(2, "0")}`;
}

/**
 * El candado de `tareas_corridas`: lo usan las tareas de la lista y la ronda propia de la carpeta vigilada (#67 RF-78 ·
 * S3), que no entra a la lista. Tomarlo es insertar el id; si ya existe (aquí o en otro servidor), no se toma
 */
export class CandadoTareas {
  constructor(private store: Store) {}

  private get col(): Collection<RegistroCorrida> {
    return this.store.collection<RegistroCorrida>("tareas_corridas");
  }

  /** Inserta el candado; `false` si ya existe (aquí o en otro servidor: el `insert` choca con «Duplicado») */
  async tomar(id: string, tarea: string): Promise<boolean> {
    if (await this.col.get(id)) return false;
    try {
      await this.col.insert({ id, tarea, inicio: new Date().toISOString() });
      return true;
    } catch (e) {
      if (esDuplicado(e)) return false;
      throw e;
    }
  }

  /** Marca el período como terminado; una falla queda en el log */
  async cerrar(id: string, tarea: string): Promise<void> {
    await this.col
      .update(id, (r) => {
        r.fin = new Date().toISOString();
        r.resultado = "ok";
      })
      .catch((e: unknown) => console.error(`[capabase] tarea ${tarea}: no se pudo cerrar su candado: ${mensaje(e)}`));
  }

  /** Borra el candado para que la llamada siguiente reintente; una falla queda en el log */
  async soltar(id: string, tarea: string): Promise<void> {
    await this.col.remove(id).catch((err: unknown) => console.error(`[capabase] tarea ${tarea}: no se pudo soltar su candado: ${mensaje(err)}`));
  }
}

const huella = (texto: string) => createHash("sha256").update(texto, "utf8").digest();

/**
 * La llave de `POST plataforma/tareas`, leída en cada petición: sin `CAPABASE_CRON_SECRET` (o vacía) la ruta no existe
 * (404); sin el Bearer de ese secreto, 401 «No autorizado». La comparación es en tiempo constante sobre las huellas
 * SHA-256 (mismo largo siempre): un Bearer de otro largo no cambia el tiempo ni da 500.
 */
export function exigirSecretoCron(authorization: string | null, env: Record<string, string | undefined> = process.env): void {
  const secreto = (env.CAPABASE_CRON_SECRET ?? "").trim();
  if (!secreto) throw new HttpError(404, "Ruta no encontrada");
  const bearer = /^Bearer\s+(.+)$/i.exec((authorization ?? "").trim())?.[1]?.trim() ?? "";
  if (!timingSafeEqual(huella(bearer), huella(secreto))) throw new HttpError(401, NO_AUTORIZADO);
}

const mensaje = (e: unknown) => (e instanceof Error ? e.message : String(e));
const esDuplicado = (e: unknown) => /Duplicado/.test(mensaje(e));

export interface DepsTareas {
  store: Store;
  cuerpos: Record<NombreTarea, CuerpoTarea>;
  /** Aviso de una tarea en `error` (RF-48); sin él, solo el log */
  reportarError?: ReportarError;
}

export class Tareas {
  /** Candados que este proceso está tomando: dos llamadas a la vez no corren la misma tarea */
  private enCurso = new Set<string>();
  private candado: CandadoTareas;

  constructor(private deps: DepsTareas) {
    this.candado = new CandadoTareas(deps.store);
  }

  /** Corre lo pendiente de la lista (con `solo: "diarias"`, sin `avisos`) y devuelve una entrada por tarea, en orden */
  async correr(ahora: Date = new Date(), opciones: { solo?: "diarias" } = {}): Promise<{ tareas: ResumenTarea[] }> {
    const lista = opciones.solo === "diarias" ? TAREAS.filter((t) => t.frecuencia === "diaria") : TAREAS;
    const tareas: ResumenTarea[] = [];
    for (const t of lista) tareas.push(await this.una(t.nombre, t.frecuencia, ahora));
    return { tareas };
  }

  private async una(tarea: NombreTarea, frecuencia: Frecuencia, ahora: Date): Promise<ResumenTarea> {
    const id = claveCandado(tarea, frecuencia, ahora);
    const base = { tarea, frecuencia };
    if (this.enCurso.has(id)) return { ...base, estado: "saltada" };
    this.enCurso.add(id);
    try {
      let tomado: boolean;
      try {
        tomado = await this.candado.tomar(id, tarea);
      } catch (e) {
        console.error(`[capabase] tarea ${tarea}: no se pudo tomar su candado: ${mensaje(e)}`);
        avisarError(this.deps.reportarError, e, { origen: "tarea", ruta: `tarea ${tarea}` });
        return { ...base, estado: "error" };
      }
      if (!tomado) return { ...base, estado: "saltada" };
      let detalle: unknown;
      try {
        detalle = await this.deps.cuerpos[tarea](ahora);
      } catch (e) {
        console.error(`[capabase] tarea ${tarea} falló: ${mensaje(e)}`);
        avisarError(this.deps.reportarError, e, { origen: "tarea", ruta: `tarea ${tarea}` });
        // sin candado, la llamada siguiente la reintenta (los cuerpos son idempotentes)
        await this.candado.soltar(id, tarea);
        return { ...base, estado: "error" };
      }
      await this.candado.cerrar(id, tarea);
      return detalle === undefined ? { ...base, estado: "corrida" } : { ...base, estado: "corrida", detalle };
    } finally {
      this.enCurso.delete(id);
    }
  }
}
