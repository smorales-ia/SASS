/**
 * Carpeta vigilada (Spec §1.15 · RF-78): si la empresa la activa, cada 15 minutos el propio servidor revisa la carpeta de
 * entrada, solo la lee, y con lo que se puede asociar por RUT (la propuesta de RF-66) crea o completa operaciones en
 * borrador. Nunca procesa dos veces el mismo archivo ni aprueba nada: no lee con la cola, no extrae, no genera.
 *
 * - Ronda propia (S3): no entra a la lista de RF-28. Su candado es el de las tareas (`CandadoTareas`), con id
 *   `carpeta_vigilada:<AAAA-MM-DD>T<HH>:<MM>` (MM = 00, 15, 30 o 45 de Santiago); sin empresas activas no escribe nada.
 * - Dónde se lee (S2 · respuesta INT-1 · P3): en OneDrive si la conexión está `conectada` con sus variables, si no en la
 *   interna (la carpeta efectiva de RF-77). Con Google Drive, o con OneDrive `vencida`, la empresa se salta sin llamar al
 *   proveedor. Si el acceso vence al listar o leer, se usa el paso a `vencida` y el aviso de RF-77.
 * - Mismo archivo (S7): proveedor, `id` del listado y `tamano`; la fila de `vistos_carpeta` (por empresa) lleva solo
 *   huellas SHA-256, nunca el nombre ni el RUT en claro. Un archivo se marca solo cuando quedó asociado o sin asociar: un
 *   error lo deja para la ronda siguiente.
 * - Completa solo la operación que la propia ronda creó para ese RUT, si sigue existiendo y sin procesar (S6); si no,
 *   crea una nueva, hasta 30 por empresa y ronda (S8). Lo que no se asocia queda en la bitácora con su motivo (S11).
 * - Avisa a los admins una vez por ronda (`carpeta_vigilada`, período = id del candado) si tomó al menos un archivo.
 */
import { createHash } from "node:crypto";
import type { Collection, Store } from "../store/store";
import type { Avisos } from "../avisos/avisos";
import type { ConexionesCarpeta } from "../carpeta/conexion";
import { AccesoVencidoCarpeta, type ArchivoCarpeta } from "../carpeta/contrato";
import type { CarpetaVigilada as AjusteCarpetaVigilada, IntakeProposal, IntakeUnmatched, Org, OutputTemplate, Pack, User } from "../types";
import { RUTA_CARPETA_VIGILADA } from "../types";
import { joinRel } from "../storage/storage";
import { MOTIVO_FORMATO, isSupported } from "../readers";
import { enlaceApp } from "../plataforma/acciones";
import { cleanRut } from "../util/chile";
import { type ReportarError, avisarError } from "../util/errores";
import { HttpError, nowIso, safeFileName, textoTope } from "../util/misc";
import { CandadoTareas, claveCuartoDeHora } from "./tareas";

/** Nombre de la ronda: prefijo de su candado, evento de su aviso y ruta de su error (RF-48) */
export const TAREA_CARPETA_VIGILADA = "carpeta_vigilada";
/** Cada cuánto corre la ronda dentro del proceso */
export const RONDA_CARPETA_VIGILADA_MS = 15 * 60_000;
/** Hasta cuántas operaciones crea una ronda por empresa (RF-66 · `LIMITE_LOTE`) */
export const LIMITE_CREACIONES_RONDA = 30;
/** Quién figura en la historia de la operación y en la bitácora de la empresa */
export const POR_CARPETA_VIGILADA = "carpeta vigilada";
/** La acción de la bitácora de la empresa de un archivo que no se pudo asociar */
export const ACCION_SIN_ASOCIAR = "archivo de la carpeta sin asociar";

const VISTOS = "vistos_carpeta";
const INICIO = "/inicio";
const CONTEXTO = { origen: "tarea", ruta: `tarea ${TAREA_CARPETA_VIGILADA}` } as const;

/** Un archivo leído de la carpeta de entrada */
export interface ArchivoEntrada {
  name: string;
  data: Buffer;
}

/** Una fila de `vistos_carpeta`: solo huellas, el id de la operación (si se asoció) y la fecha */
interface RegistroVisto {
  id: string;
  /** Huella del RUT del grupo, si se asoció */
  rut?: string;
  jobId?: string;
  vistoEn: string;
}

/**
 * El ajuste que guarda `PATCH settings` (S1): `activa` es un sí o un no, la ruta se recorta y es relativa a la raíz de
 * la carpeta de la empresa (sin `..`: 400 «Ruta no permitida»); vacía o ausente, `Entrada`. `activadaPor` lo pone el
 * servidor: el del cuerpo se ignora
 */
export function ajusteCarpetaVigilada(valor: unknown, uid: string): AjusteCarpetaVigilada {
  const v = valor && typeof valor === "object" && !Array.isArray(valor) ? (valor as Record<string, unknown>) : {};
  const ruta = v.ruta === undefined || v.ruta === null ? "" : v.ruta;
  if (typeof ruta !== "string") throw new HttpError(400, "Ruta no permitida");
  return { activa: v.activa === true, ruta: joinRel(ruta.trim().slice(0, 200)) || RUTA_CARPETA_VIGILADA, activadaPor: uid };
}

/** El ajuste en la bitácora de la empresa: «activa en Entrada» o «apagada en Entrada» */
export function textoCarpetaVigilada(v: unknown): string | undefined {
  if (!v || typeof v !== "object") return undefined;
  const a = v as Partial<AjusteCarpetaVigilada>;
  return `${a.activa ? "activa" : "apagada"} en ${a.ruta || RUTA_CARPETA_VIGILADA}`;
}

const huella = (...partes: string[]) => createHash("sha256").update(partes.join("|"), "utf8").digest("hex");
const mensaje = (e: unknown) => (e instanceof Error ? e.message : String(e));

export interface DepsCarpetaVigilada {
  store: Store;
  pack: Pack;
  carpetas: ConexionesCarpeta;
  avisos: Avisos;
  /** El tope de un archivo (`maxFileBytes` del motor, el mismo de `proposeFromFile`) */
  maxFileBytes: number;
  reportarError?: ReportarError;
  /** Si la cuenta de la empresa no está suspendida (RF-13) */
  cuentaActiva(orgId: string): Promise<boolean>;
  /** La propuesta de RF-66 con el lector local: no escribe nada */
  proponer(orgId: string, templateId: string, archivo: ArchivoEntrada): Promise<IntakeProposal>;
  /** Crea la operación en borrador a nombre de `autor` con sus archivos; devuelve su id */
  crear(org: Org, autor: User, datos: { templateId: string; name: string; selections: Record<string, string> }, archivos: ArchivoEntrada[]): Promise<string>;
  /** Suma los archivos a la operación si sigue existiendo y sin procesar; `false` si no */
  completar(orgId: string, jobId: string, archivos: ArchivoEntrada[]): Promise<boolean>;
  /** Una línea en la bitácora de la empresa */
  bitacora(orgId: string, by: string, action: string, detail: string): Promise<void>;
}

/** Un archivo nuevo leído, con su propuesta y el id de su fila de vistos */
interface Lectura {
  id: string;
  archivo: ArchivoEntrada;
  propuesta: IntakeProposal;
}

interface SinAsociar {
  id: string;
  nombre: string;
  motivo: string;
}

type Plantilla = OutputTemplate & { intake: NonNullable<OutputTemplate["intake"]> };

export class RondaCarpetaVigilada {
  /** Una ronda a la vez en este proceso: una lenta no se cruza con la siguiente */
  private enCurso = false;
  private candado: CandadoTareas;

  constructor(private deps: DepsCarpetaVigilada) {
    this.candado = new CandadoTareas(deps.store);
  }

  private vistos(orgId: string): Collection<RegistroVisto> {
    return this.deps.store.paraEmpresa(orgId).collection<RegistroVisto>(VISTOS);
  }

  /** Una ronda: sin plantilla con `intake` o sin empresas activas no escribe nada; cada empresa falla por separado */
  async ronda(ahora: Date = new Date()): Promise<void> {
    if (this.enCurso) return;
    const plantilla = this.deps.pack.templates.find((t) => t.intake) as Plantilla | undefined;
    if (!plantilla) return;
    this.enCurso = true;
    try {
      const activas = (await this.deps.store.collection<Org>("orgs").find()).filter((o) => o.settings?.carpetaVigilada?.activa === true);
      if (!activas.length) return;
      const id = claveCuartoDeHora(TAREA_CARPETA_VIGILADA, ahora);
      if (!(await this.candado.tomar(id, TAREA_CARPETA_VIGILADA))) return;
      for (const org of activas) {
        try {
          await this.empresa(org, plantilla, id);
        } catch (e) {
          this.falla(org.id, e);
        }
      }
      await this.candado.cerrar(id, TAREA_CARPETA_VIGILADA);
    } catch (e) {
      console.error(`[capabase] tarea ${TAREA_CARPETA_VIGILADA} falló: ${mensaje(e)}`);
      avisarError(this.deps.reportarError, e, CONTEXTO);
    } finally {
      this.enCurso = false;
    }
  }

  /** La baja de la empresa borra su registro de vistos */
  async borrarDeEmpresa(orgId: string): Promise<void> {
    const col = this.vistos(orgId);
    for (const r of await col.find()) await col.remove(r.id);
  }

  /** Un error de la ronda en una empresa: al log con el nombre de la tarea y al aviso de errores (RF-48) */
  private falla(orgId: string, e: unknown) {
    console.error(`[capabase] tarea ${TAREA_CARPETA_VIGILADA}: la empresa ${orgId} falló: ${mensaje(e)}`);
    avisarError(this.deps.reportarError, e, CONTEXTO);
  }

  private async empresa(org: Org, plantilla: Plantilla, periodo: string): Promise<void> {
    const ajuste = org.settings.carpetaVigilada!;
    if (!(await this.deps.cuentaActiva(org.id))) return;
    const autor = await this.deps.store.collection<User>("users").get(ajuste.activadaPor);
    if (!autor || autor.orgId !== org.id || autor.role === "lector") {
      console.error(`[capabase] tarea ${TAREA_CARPETA_VIGILADA}: la empresa ${org.id} no tiene quien figure como creador`);
      return;
    }
    // Google Drive no se lee en esta tanda y con OneDrive vencida no se llama al proveedor (S2)
    const registro = await this.deps.carpetas.registro(org.id);
    if (registro && (registro.proveedor === "google_drive" || registro.estado === "vencida")) return;
    const { carpeta, conexion } = await this.deps.carpetas.efectiva(org.id);
    if (carpeta.kind === "google_drive" || !carpeta.listar || !carpeta.leer) return;
    const vencer = async () => {
      if (conexion) await this.deps.carpetas.vencer(conexion);
    };

    let lista: ArchivoCarpeta[];
    try {
      lista = await carpeta.listar(ajuste.ruta);
    } catch (e) {
      if (e instanceof AccesoVencidoCarpeta) return vencer();
      throw e;
    }
    const vistos = this.vistos(org.id);
    const nuevos: Array<{ a: ArchivoCarpeta; id: string }> = [];
    for (const a of lista) {
      const id = huella(org.id, carpeta.kind, a.id, String(a.tamano));
      if (!nuevos.some((n) => n.id === id) && !(await vistos.get(id))) nuevos.push({ a, id });
    }
    if (!nuevos.length) return;

    // Lectura y propuesta; lo que no se puede leer por formato o tamaño no se descarga
    const max = this.deps.maxFileBytes;
    const presupuesto = 4 * max;
    let leidos = 0;
    const lecturas: Lectura[] = [];
    const sinAsociar: SinAsociar[] = [];
    for (const { a, id } of nuevos) {
      const nombre = safeFileName(a.nombre);
      if (!isSupported(nombre)) {
        sinAsociar.push({ id, nombre, motivo: MOTIVO_FORMATO });
        continue;
      }
      if (a.tamano > max) {
        sinAsociar.push({ id, nombre, motivo: textoTope(max) });
        continue;
      }
      // lo que no cabe en la memoria de esta ronda espera a la siguiente (sin marcar)
      if (leidos > 0 && leidos + a.tamano > presupuesto) continue;
      let data: Buffer;
      try {
        data = await carpeta.leer(a.id, max);
      } catch (e) {
        if (e instanceof AccesoVencidoCarpeta) return vencer();
        if (e instanceof HttpError && e.status === 413) sinAsociar.push({ id, nombre, motivo: textoTope(max) });
        else this.falla(org.id, e);
        continue;
      }
      leidos += data.length;
      const archivo = { name: nombre, data };
      lecturas.push({ id, archivo, propuesta: await this.deps.proponer(org.id, plantilla.id, archivo) });
    }

    // Agrupa por RUT, como el lote de RF-66: el nombre es el del primer archivo que lo trae y cada mantenedor, el que
    // proponen todos los que proponen uno
    const campo = (key: string) => this.deps.pack.fields.find((f) => f.key === key);
    const rotuloGrupo = campo(plantilla.intake.groupField)?.label ?? plantilla.intake.groupField;
    const motivos: Record<IntakeUnmatched, string> = {
      unreadable: "No pudimos leer este archivo.",
      missing: `No encontramos el ${rotuloGrupo}.`,
      ambiguous: `Trae más de un ${rotuloGrupo} y no sabemos a cuál corresponde.`,
    };
    const grupos = new Map<string, { nombre: string; propuestas: Record<string, Set<string>>; lecturas: Lectura[] }>();
    for (const l of lecturas) {
      const p = l.propuesta;
      if (!p.group) {
        sinAsociar.push({ id: l.id, nombre: l.archivo.name, motivo: motivos[p.unmatched ?? "missing"] });
        continue;
      }
      const g = grupos.get(p.group) ?? { nombre: "", propuestas: {}, lecturas: [] };
      if (!g.nombre && p.title?.trim()) g.nombre = p.title.trim();
      for (const [catalogo, itemId] of Object.entries(p.selections ?? {})) (g.propuestas[catalogo] ??= new Set()).add(itemId);
      g.lecturas.push(l);
      grupos.set(p.group, g);
    }

    let asociados = 0;
    let creadas = 0;
    let sinCupo = false;
    const marcar = async (ls: Lectura[], rut: string, jobId: string) => {
      for (const l of ls) if (!(await vistos.get(l.id))) await vistos.insert({ id: l.id, rut, jobId, vistoEn: nowIso() });
      asociados += ls.length;
    };
    for (const [rut, g] of grupos) {
      const huellaRut = huella(org.id, "rut", cleanRut(rut));
      const archivos = g.lecturas.map((l) => l.archivo);
      try {
        const previa = await this.operacionPrevia(org.id, huellaRut, archivos);
        if (previa) {
          await marcar(g.lecturas, huellaRut, previa);
          continue;
        }
      } catch (e) {
        this.falla(org.id, e);
        continue;
      }
      const selections = Object.fromEntries(Object.entries(g.propuestas).flatMap(([c, ids]) => (ids.size === 1 ? [[c, [...ids][0]]] : [])));
      const faltan = this.faltantes(plantilla, g.nombre, selections);
      if (faltan.length) {
        for (const l of g.lecturas) sinAsociar.push({ id: l.id, nombre: l.archivo.name, motivo: `Falta completar a mano: ${faltan.join(", ")}.` });
        continue;
      }
      // el tope de la ronda y el cupo agotado dejan el resto para la siguiente (sin marcar)
      if (sinCupo || creadas >= LIMITE_CREACIONES_RONDA) continue;
      try {
        const jobId = await this.deps.crear(org, autor, { templateId: plantilla.id, name: g.nombre, selections }, archivos);
        creadas++;
        await marcar(g.lecturas, huellaRut, jobId);
      } catch (e) {
        if (e instanceof HttpError && e.status === 402) {
          sinCupo = true;
          console.warn(`[capabase] tarea ${TAREA_CARPETA_VIGILADA}: la empresa ${org.id} no puede crear operaciones ahora (${e.code ?? e.status})`);
        } else this.falla(org.id, e);
      }
    }

    let marcadosSinAsociar = 0;
    for (const s of sinAsociar) {
      if (!(await vistos.get(s.id))) await vistos.insert({ id: s.id, vistoEn: nowIso() });
      await this.deps.bitacora(org.id, POR_CARPETA_VIGILADA, ACCION_SIN_ASOCIAR, `${s.nombre}: ${s.motivo}`);
      marcadosSinAsociar++;
    }

    if (asociados + marcadosSinAsociar === 0) return;
    await this.deps.avisos
      .emitir(TAREA_CARPETA_VIGILADA, { orgId: org.id, periodo, empresa: org.name, asociados: String(asociados), sinAsociar: String(marcadosSinAsociar), enlace: enlaceApp(INICIO) })
      .catch((e: unknown) => console.error(`[capabase] tarea ${TAREA_CARPETA_VIGILADA}: el aviso de ${org.id} no se emitió: ${mensaje(e)}`));
  }

  /**
   * Completa la operación que la ronda ya creó para ese RUT (S6), de la más reciente a la más antigua, si sigue
   * existiendo y sin procesar; devuelve su id o `null` si no hay ninguna que completar
   */
  private async operacionPrevia(orgId: string, huellaRut: string, archivos: ArchivoEntrada[]): Promise<string | null> {
    const filas = (await this.vistos(orgId).find({ rut: huellaRut })).filter((r) => r.jobId).sort((a, b) => b.vistoEn.localeCompare(a.vistoEn));
    for (const jobId of [...new Set(filas.map((r) => r.jobId!))]) if (await this.deps.completar(orgId, jobId, archivos)) return jobId;
    return null;
  }

  /** Lo que falta para crear (la regla del lote, `grupoListo`): un nombre de 2 o más letras y cada mantenedor obligatorio */
  private faltantes(plantilla: Plantilla, nombre: string, selections: Record<string, string>): string[] {
    const faltan: string[] = [];
    if (nombre.trim().length < 2) faltan.push(this.deps.pack.fields.find((f) => f.key === plantilla.intake.titleField)?.label ?? plantilla.intake.titleField);
    for (const r of plantilla.requires ?? []) {
      if (r.required === false || selections[r.catalog]) continue;
      faltan.push(this.deps.pack.catalogs?.find((c) => c.id === r.catalog)?.name ?? r.label);
    }
    return faltan;
  }
}
