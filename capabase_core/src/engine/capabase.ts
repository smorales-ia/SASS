/**
 * Motor del núcleo. Una instancia por SaaS (por proceso).
 * Orquesta: organizaciones y usuarios · trabajos · lectura · extracción ·
 * validación · revisión humana · generación · entrega · cotejo · mantenedores.
 */
import path from "node:path";
import { promises as fs } from "node:fs";
import { randomBytes } from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import type {
  AuditEntry,
  AuditEvent,
  AuditPage,
  AuditQuery,
  CatalogItem,
  ClosingDef,
  Cuenta,
  CompareItem,
  CompareResult,
  DatosInvitacion,
  DocBlock,
  Equipo,
  EstadoNoche,
  EstadoTrabajoNocturno,
  EquivalenceProposal,
  FieldDef,
  FieldEquivalence,
  FieldState,
  FieldValue,
  GeneratedOutput,
  IntakeProposal,
  Invitacion,
  Issue,
  ItemNoche,
  Job,
  JobParams,
  JobStatus,
  Matrix,
  JobStep,
  JobSummary,
  ListaNocheGuardada,
  MonthlyReport,
  NewTrackingLink,
  Org,
  OrgAuditEvent,
  OrgSettings,
  OutputFormat,
  OutputTemplate,
  Pack,
  PackInfo,
  JobSend,
  PreparedSend,
  SavedEquivalence,
  PasoSegundoFactor,
  PerfilFacturacion,
  RespuestaPerfilFacturacion,
  Plan,
  PlazoOperacion,
  PublicUser,
  RenderContext,
  Role,
  Session,
  StageDef,
  Stats,
  StoredFile,
  TrackingLink,
  TrackingView,
  User,
  VencimientoProximo,
} from "../types";
import { ACEPTAR_TERMINOS, CARPETA_VIGILADA_SIN_GOOGLE, DOCUMENTO_SIN_GENERAR, MAX_REINTENTOS_CARPETA, diasAvisoVencimiento, normalizarDiasAviso } from "../types";
import type { EstadoCarpeta, ItemCarpeta, ProveedorCarpeta } from "../types";
import type { Store } from "../store/store";
import { FileStore } from "../store/file-store";
import { type FileStorage, LocalStorage, joinRel } from "../storage/storage";
import { type LlmGateway, gatewayFromEnv, parseJsonLoose, TruncatedResponseError } from "../ai/gateway";
import { compareMaxPartsFromEnv, readInGroups, splitText, type AiValue } from "../ai/lectura";
import { type SourceDoc, findField, localDraft } from "../ai/heuristic";
import { compareMessages, draftMessages, extractionMessages, observationsMessages, type VisionDoc } from "../ai/prompts";
import { MOTIVO_FORMATO, isSupported, readDocument, revisarApertura } from "../readers";
import { blocksToDocx, docxToBlocks, fillDocxTemplate } from "../render/docx";
import { blocksToPdf } from "../render/pdf";
import { blocksToHtml, blocksToMarkdown, blocksToText, markdownToBlocks } from "../render/blocks";
import { hashPassword, verifyPassword } from "../auth/auth";
import { CODIGO_SESION_INACTIVA, PLAZOS_INACTIVIDAD, PLAZO_INACTIVIDAD_OMISION, Sesiones, plazoInactividad } from "../auth/sesiones";
import { Intentos } from "../auth/intentos";
import { deleteOrgTokens, revokeTokens } from "../auth/tokens";
import { SegundoFactor, avisarSegundoFactor, borrarSegundoFactor, tieneSegundoFactor } from "../auth/segundo-factor";
import { CookiesGoogle, type DatosGoogle } from "../auth/google";
import { Verificacion, conCorreoVerificado, exigirCorreoVerificado } from "../cuentas/verificacion";
import { Recuperacion } from "../cuentas/recuperacion";
import { Invitaciones } from "../cuentas/invitaciones";
import { type Correo, correoFromEnv } from "../avisos/correo";
import { Avisos } from "../avisos/avisos";
import { catalogoAvisos } from "../avisos/catalogo";
import { avisarContrasenaCambiada } from "../avisos/contrasena";
import { sembrarPlanes } from "../plataforma/planes";
import { Suscripciones } from "../plataforma/suscripciones";
import { cuentaDe } from "../plataforma/cuenta";
import { borrarMarcasDe, exigirCupoMiembros, exigirCupoTrabajos, marcarSiProcesada, unidadCupo } from "../plataforma/limites";
import { exigirCuentaActiva } from "../plataforma/solo-lectura";
import { type OperadorPublico, Operadores } from "../plataforma/operadores";
import { BitacoraPlataforma } from "../plataforma/bitacora";
import { CobrosPlataforma } from "../plataforma/cobros";
import { AccionesConsola } from "../plataforma/acciones";
import { Consola } from "../plataforma/consola";
import { Contactos } from "../plataforma/contactos";
import { entrarComoSoporte, sesionDeSoporte } from "../plataforma/soporte";
import { guardarPerfil, leerPerfil, sinPerfil } from "../cuentas/facturacion";
import { type EventoCobro, type InicioCobro, type ProveedorCobro, cobroFromEnv, proveedorPara } from "../cobro/proveedor";
import { cobroManual } from "../cobro/manual";
import { cancelarCobroEnBaja } from "../cobro/baja";
import { AplicadorCobro } from "../cobro/aplicar";
import { avisarConversion, tokenEmbudo } from "../embudo/conversion";
import { contratar } from "../cobro/contratar";
import { type DepsCambios, cambiarPlan, cancelarPlan, reanudarPlan } from "../cobro/cambios";
import { cobros, morosidad, sincronizarEmpresa } from "../cobro/morosidad";
import { Tareas } from "../tareas/tareas";
import { avisarCuota } from "../tareas/cuota";
import { NOMBRE_POR_OMISION } from "../bienvenida/estado";
import { avisarBienvenida, tareaBienvenida, tareaPrueba } from "../bienvenida/secuencia";
import { limpiar } from "../tareas/limpieza";
import { carpetaArchivos, carpetaBase, estadoRespaldo, tareaRespaldo } from "../tareas/respaldo";
import { tareaVencimientos } from "../tareas/vencimientos";
import { tareaResumenMensual } from "../tareas/resumen-mensual";
import { libroExcel } from "../reportes/exportar";
import { mesValido, reporteMensual } from "../reportes/mensual";
import { PLAZOS_NO_VALIDOS, aplicarPlazos, cambiosPlazos, proximosPlazos, vistaPlazos } from "../plazos/plazos";
import { santiagoDay, santiagoMonth } from "../util/chile";
import { type ReportarError, avisarError } from "../util/errores";
import { CAPACIDAD_POR_SERVIDOR, Cola, type TipoTrabajo, type TrabajoCola } from "../cola/cola";
import { HttpError, jobCode, mimeFromName, newId, normalizeText, nowIso, numberedName, safeFileName, searchKey, sha256, textoTope } from "../util/misc";
import { detectFileType } from "../util/file-type";
import { buildTemplateData, currentValues, isRequiredFor, requiredIssues, templateFields, unusedFieldsOf, validate } from "./data";
import { STAGE_BY_SYSTEM, applyStageFacts, currentStage, jobStageFacts, responsibleUserId } from "./stages";
import { CONFIANZA_MINIMA_DE_LECTURA, crossCheck, sameReadings } from "./cross-check";
import { compareFieldList, compareFieldsFor, compareItem } from "./cotejo";
import { pageOf, quoteInText, readingLevel, sameValue as sameReadValue, validFormat } from "./provenance";
import { displayValue, isFieldActive, isImageName, listFrom, normalizeValue, overLength, refsFrom, rowsFrom, tooLongMessage, tooLongReadNote } from "./values";
import { etiquetasDeWord, Matrices, sinMatriz } from "../plantillas/matrices";
import { buildIntakeProposal } from "../ingreso/propuesta";
import { CorreoEntrada } from "../entrada/correo-entrada";
import { ACCION_ENLACE_ANULADO, ACCION_ENLACE_CREADO, EnlacesSeguimiento, enlaceSeguimientoVencido, vistaSeguimiento } from "../seguimiento/enlaces";
import { REPLY_KINDS, prepareReply, replyAuditDetail, replyFact, replyMessage } from "./respuesta";
import {
  ACCION_DOCUMENTO_ENVIADO,
  ENVIO_FALLIDO,
  ENVIO_NO_DECLARADO,
  ENVIO_SIN_APROBAR,
  ENVIO_SIN_CORREO,
  ENVIO_SIN_DESTINO,
  ENVIO_SIN_TEXTO,
  approvedOutput,
  prepareSend as prepararEnvio,
  recipientOf,
  sendAuditDetail,
  sendMessage,
  sendRecipients,
} from "./envio";
import {
  ACCION_EQUIVALENCIA_DESCARTADA,
  ACCION_EQUIVALENCIA_GUARDADA,
  ACCION_EQUIVALENCIA_QUITADA,
  COLECCION_EQUIVALENCIAS,
  NO_ENCONTRADO,
  PROPUESTA_YA_RESPONDIDA,
  addJob,
  applyEquivalence,
  countedChange,
  eligibleField,
  equivalenceId,
  expiredRecord,
  newRecord,
  publicEquivalence,
  sameEquivalence,
} from "./equivalencias";
import {
  ACCION_DOCUMENTO_DESCARGADO,
  ACCION_DOCUMENTO_VISTO,
  COLECCIONES_DE_TRABAJO,
  VENTANA_VISTA_MS,
  anonimizarTrabajo,
  copiasRegistradas,
  insumosSinCopiaRegistrada,
  itemsExternos,
  modoRetencionValido,
  plazoRetencionValido,
} from "./retencion";
import { enlaceApp } from "../plataforma/acciones";
import { AccesoVencidoCarpeta, type CarpetaCliente, type Guardado, NOMBRE_PROVEEDOR } from "../carpeta/contrato";
import { ConexionesCarpeta, type MotivoDejado } from "../carpeta/conexion";
import { type ArchivoEntrada, POR_CARPETA_VIGILADA, RONDA_CARPETA_VIGILADA_MS, RondaCarpetaVigilada, ajusteCarpetaVigilada, textoCarpetaVigilada } from "../tareas/carpeta-vigilada";
import { POR_LA_NOCHE, TrabajoNocturno, conMarca, quitarMarcasDeNoche } from "../noche/noche";

export interface CapabaseConfig {
  pack: Pack;
  /** Carpeta de datos (base de datos JSON y archivos). Por defecto ./.data */
  dataDir?: string;
  gateway?: LlmGateway;
  store?: Store;
  storage?: FileStorage;
  /** Secreto para firmar sesiones; si falta se genera y guarda en dataDir */
  secret?: string;
  /** Crea una organización y un usuario de demostración al primer arranque */
  demo?: { email: string; password: string; orgName: string; name: string } | false;
  maxFileBytes?: number;
  sessionDays?: number;
  /** Adaptador de correo; si falta, el de las variables `CORREO_*` (`consola` sin ellas) */
  correo?: Correo;
  /** Proveedor de cobro; si viene, manda sobre `CAPABASE_COBRO` (sin ninguno de los dos, `manual`) */
  cobro?: ProveedorCobro;
  /** Aviso de errores (RF-48): los 500 de la API y las tareas en `error`; lo pone el nicho (Sentry). Sin él, solo el log */
  reportarError?: ReportarError;
}

/** `app.cobro` (RF-18): el proveedor elegido, el de cada plan y el punto único que aplica los eventos de pago */
export interface CobroMotor {
  readonly proveedor: ProveedorCobro;
  proveedorPara(plan: Plan): ProveedorCobro;
  /** Devuelve cuántos eventos eran nuevos */
  aplicar(proveedorId: string, eventos: EventoCobro[]): Promise<number>;
}

/** Filtros de `GET jobs` (RF-62, #66 RF-67) y de `GET jobs/export` (#66 RF-74) */
export interface FiltrosLista {
  search?: string;
  status?: string;
  templateId?: string;
  from?: string;
  to?: string;
  selections?: Record<string, string>;
  archived?: boolean;
  stage?: string;
}

const DEFAULT_SETTINGS: OrgSettings = {
  language: "es",
  defaultFormat: "docx",
  defaultLevel: "equilibrado",
  notifyByEmail: false,
  retentionDays: 90,
  inactividadMinutos: PLAZO_INACTIVIDAD_OMISION,
};
const BORRADOR_NOTICE = "Este es un borrador generado automáticamente. Revísalo antes de usarlo o compartirlo.";
const STEPS: Array<Pick<JobStep, "id" | "label">> = [
  { id: "leer", label: "Leyendo tus archivos" },
  { id: "analizar", label: "Analizando el contenido" },
  { id: "redactar", label: "Redactando el documento" },
  { id: "formato", label: "Dando formato final" },
];
const ROLE_RANK: Record<Role, number> = { lector: 0, editor: 1, admin: 2 };
/** Días que se conserva la bitácora de la organización (los eventos de un trabajo viven y mueren con él) */
export const ORG_AUDIT_RETENTION_DAYS = 365;
/** Tiempo máximo que la baja espera a que terminen los procesos en curso antes de borrar los archivos */
const DELETE_WAIT_MS = 20_000;
/** Cada cuánto el proceso revisa las tareas programadas (RF-28, tarea 63): una hora */
const TASK_REVIEW_MS = 3_600_000;
/** Cada cuánto el proceso revisa la cola de leer y generar, además de al encolar y al terminar un trabajo (RF-79 · S5) */
const COLA_REVISION_MS = 60_000;
/** Un proceso que un reinicio cortó (documento principal o cierre) */
const PROCESO_INTERRUMPIDO = "El proceso se interrumpió. Tus archivos están a salvo; puedes reintentar.";
/** El documento principal queda en error reintentable con `PROCESO_INTERRUMPIDO` (reinicio o trabajo agotado) */
function interrumpir(x: Job) {
  x.status = x.status === "extrayendo" ? "error_extraccion" : "error_generacion";
  x.error = PROCESO_INTERRUMPIDO;
  x.steps = x.steps.map((s) => (s.status === "en_curso" ? { ...s, status: "error" } : s));
}
/** Lo mismo para el cierre (#66 RF-71), sin tocar el estado del documento principal */
function interrumpirCierre(x: Job) {
  if (!x.closing) return;
  x.closing.status = x.closing.status === "extrayendo" ? "error_extraccion" : "error_generacion";
  x.closing.error = PROCESO_INTERRUMPIDO;
}
/** Una plantilla que admite crear desde un documento (RF-66) */
type IntakeTemplate = OutputTemplate & { intake: NonNullable<OutputTemplate["intake"]> };
const esCierre = (tipo: TipoTrabajo) => tipo === "leer_cierre" || tipo === "generar_cierre";
const corriendo = (status: JobStatus | undefined) => status === "extrayendo" || status === "generando";
/** ¿El documento sigue en el estado con que se encoló su trabajo? Si no, el trabajo se quita sin correr */
function sigueEncolado(t: TrabajoCola, job: Job): boolean {
  switch (t.tipo) {
    // una lectura que falló durante la generación que la sigue se reintenta entera (RF-79 · S6)
    case "leer":
      return corriendo(job.status);
    case "generar":
      return job.status === "generando";
    case "leer_cierre":
      return job.closing?.status === "extrayendo";
    case "generar_cierre":
      return job.closing?.status === "generando";
  }
}
/** Ningún archivo se pudo leer (lectura principal o del cierre) */
const NINGUN_ARCHIVO_LEIDO = "No pudimos leer ninguno de los archivos. Revisa que no estén dañados o protegidos.";
/** Mensaje de una falla para la pantalla: el de un `UserFacingError` o uno fijo; nunca el error crudo */
function mensajeDeFalla(status: JobStatus, e: unknown): string {
  if (e instanceof UserFacingError) return e.message;
  return status === "error_extraccion" ? "No pudimos leer los datos de tus archivos. Tus archivos están a salvo." : "No pudimos generar el documento. Tus datos y archivos están a salvo.";
}
/** El error sin detalle de la pantalla (el canónico de `client.ts`) */
const ALGO_NO_SALIO = "Algo no salió bien. Inténtalo de nuevo.";
/** Líneas de la bitácora de una entrega a la carpeta (#67 RF-76 · S5) */
const NO_SE_PUDO_CARPETA = "no se pudo guardar en la carpeta";
const GUARDADO_EN_CARPETA = "guardado en la carpeta";
/** Línea de la bitácora de la empresa con lo que se dejó en la carpeta externa (#67 RF-77 · S14) */
const DEJADOS_EN_CARPETA = "archivos dejados en la carpeta";
/**
 * El motivo de una falla de la carpeta para la pantalla (#67 RF-76 · S3): el mensaje de un `UserFacingError` o un
 * `HttpError`; cualquier otro error (red, proveedor), el canónico. Nunca el error crudo
 */
function motivoCarpeta(e: unknown): string {
  return (e instanceof UserFacingError || e instanceof HttpError) && e.message ? e.message : ALGO_NO_SALIO;
}
/** «Se dejó 1 archivo en {proveedor}. Motivo: {motivo}.» o «Se dejaron {n} archivos…» (#67 RF-77 · S14) */
function textoDejados(n: number, proveedor: ProveedorCarpeta, motivo: MotivoDejado): string {
  return n === 1 ? `Se dejó 1 archivo en ${NOMBRE_PROVEEDOR[proveedor]}. Motivo: ${motivo}.` : `Se dejaron ${n} archivos en ${NOMBRE_PROVEEDOR[proveedor]}. Motivo: ${motivo}.`;
}
/** Lo que queda en la salida o el insumo después de entregar a la carpeta efectiva */
interface Entrega {
  ruta: string;
  proveedor?: ProveedorCarpeta;
  item?: ItemCarpeta;
}
/** El 409 `revision_incompleta` de aprobar (documento principal o cierre) */
function revisionIncompleta(pend: { unconfirmed: string[]; errors: string[] }): HttpError {
  return new HttpError(409, [pend.unconfirmed.length ? `Falta confirmar: ${pend.unconfirmed.join(", ")}` : "", pend.errors.length ? `Corrige: ${pend.errors.join(" · ")}` : ""].filter(Boolean).join(". "), "revision_incompleta");
}
/** `blankOk`: un vacío opcional no pide confirmación; con valor, se confirma como cualquier otro (al leer y al revisar) */
const vacioOpcional = (f: FieldDef, value: string | null | undefined) => !!f.blankOk && !value;
/** Estados en que la revisión se puede editar (los que acepta `reviewFields`); en ellos abrir la revisión mira la matriz (#95) */
const EN_REVISION: JobStatus[] = ["pendiente_revision", "generada", "error_generacion", "aprobada"];
/** Lo que la matriz vigente de este momento decide de un trabajo (tarea #95) */
interface VistaMatriz {
  /** Las claves que no usa y ninguna regla necesita (`Job.unusedFields`); sin matriz que corresponda, `null` */
  unused: string[] | null;
  /** Sus etiquetas, para el aviso de persona que falta (#93); sin matriz o sin personas declaradas, `null` */
  etiquetas: string[] | null;
}
/**
 * Tarea #95: ajusta `requiresConfirmation` de los campos activos y vacíos a la matriz vigente. Uno que la matriz no usa
 * (`ahora`) solo la pide si es de criterio profesional (ADR-010); uno que la matriz usa la pide si es obligatorio o de
 * criterio profesional y, si vuelve a la matriz (`antes`) sin que una persona lo haya vaciado, como al leerlo. Un vacío
 * opcional (`blankOk`, tarea #96) no la pide nunca
 */
function confirmacionesPorMatriz(x: Job, fields: FieldDef[], antes: readonly string[], ahora: readonly string[]): void {
  const values = currentValues(x);
  for (const f of fields) {
    const st = x.fields[f.key];
    if (!st || !isFieldActive(f, values) || (st.value !== null && st.value !== "")) continue;
    if (vacioOpcional(f, st.value)) {
      st.requiresConfirmation = false;
      continue;
    }
    if (ahora.includes(f.key)) st.requiresConfirmation = !!f.humanReview;
    else if (f.humanReview || f.required || (antes.includes(f.key) && st.origin !== "user")) st.requiresConfirmation = true;
  }
}
/**
 * Tarea #95: ajusta las confirmaciones a la matriz y escribe `unusedFields`. Sin matriz que corresponda (`null`) el campo
 * no queda en el trabajo: la regla es la de hoy y un registro de antes no gana claves
 */
function aplicarSinUso(x: Job, fields: FieldDef[], unused: string[] | null, antes: readonly string[] = x.unusedFields ?? []): void {
  confirmacionesPorMatriz(x, fields, antes, unused ?? []);
  if (unused) x.unusedFields = unused;
  else delete x.unusedFields;
}
/** ¿Dos listas de avisos traen los mismos, sin mirar el orden? */
function mismosAvisos(a: Issue[], b: Issue[]): boolean {
  const clave = (l: Issue[]) => l.map((i) => JSON.stringify([i.level, i.field ?? "", i.code ?? "", i.message])).sort().join("\n");
  return a.length === b.length && clave(a) === clave(b);
}
const SETTING_LABELS: Record<string, string> = {
  language: "idioma",
  defaultFormat: "formato por defecto",
  defaultLevel: "nivel por defecto",
  notifyByEmail: "avisos por correo",
  retentionDays: "días de retención",
  retentionMode: "al vencer la retención",
  inactividadMinutos: "cierre por inactividad",
  exigirSegundoFactor: "segundo factor obligatorio",
  diasAvisoVencimiento: "días de aviso de vencimientos",
  carpetaVigilada: "carpeta vigilada",
};

/** Resultado de la vuelta de Google en el motor (RF-50): a dónde lleva la pantalla y, si entró, el token de su sesión */
export type ResultadoGoogle =
  | { tipo: "sesion"; token: string }
  | { tipo: "alta" }
  /** La persona tiene cuenta y le falta aceptar la versión vigente de los términos (RF-55): no se abrió la sesión */
  | { tipo: "terminos_pendientes" }
  /** Con el segundo factor activo o exigido por la empresa (RF-51): el mismo paso de `entrar`, sin abrir la sesión */
  | { tipo: "segundo_factor"; paso: PasoSegundoFactor }
  | { tipo: "rechazado" }
  | { tipo: "invitacion_vencida" }
  | { tipo: "invitacion_otro_correo" };

export class Capabase {
  readonly pack: Pack;
  readonly gateway: LlmGateway;
  readonly store: Store;
  readonly storage: FileStorage;
  readonly dataDir: string;
  private secret = "";
  /** El arranque previo a las diarias (secreto, planes, operadores, trabajos interrumpidos, cuenta demo) */
  private started: Promise<void>;
  /** `started` y además las diarias pendientes del arranque (RF-28 · P4) */
  private ready: Promise<void>;
  /** Cola persistente de leer y generar (`cola/cola.ts`, RF-79): la usa solo el motor; ninguna ruta la expone */
  readonly cola: Cola;
  /** Corridas de la cola en marcha en este motor (a lo más `CAPACIDAD_POR_SERVIDOR`) */
  private enMarcha = 0;
  /** La revisión de la cola en curso y si alguien pidió otra mientras tanto */
  private bombeo: Promise<void> | null = null;
  private otraVez = false;
  /** El trabajo de la cola de la corrida en curso: `step` renueva su toma */
  private trabajoEnCurso = new AsyncLocalStorage<TrabajoCola>();
  private cancelled = new Set<string>();
  /** Sesiones de usuario en el servidor (`auth/sesiones.ts`) */
  readonly sesiones: Sesiones;
  /** Límite de intentos de ingreso (`auth/intentos.ts`) */
  private intentos: Intentos;
  /** Segundo factor de las personas (`auth/segundo-factor.ts`, RF-51) */
  private segundoFactor: SegundoFactor;
  /** Cookies firmadas del ingreso con Google (`auth/google.ts`, RF-50) */
  readonly cookiesGoogle: CookiesGoogle;
  /** Correo saliente (`avisos/correo.ts`) */
  readonly correo: Correo;
  /** Avisos de la app y por correo (`avisos/avisos.ts`) */
  readonly avisos: Avisos;
  /** Verificación de correo (`cuentas/verificacion.ts`) */
  readonly verificacion: Verificacion;
  /** Recuperar la contraseña (`cuentas/recuperacion.ts`) */
  readonly recuperacion: Recuperacion;
  /** Invitaciones por enlace y restablecer el acceso de un miembro (`cuentas/invitaciones.ts`) */
  private invitaciones: Invitaciones;
  /** Suscripción de cada empresa (`plataforma/suscripciones.ts`) */
  private suscripciones: Suscripciones;
  /** Operadores de la plataforma (`plataforma/operadores.ts`) */
  readonly operadores: Operadores;
  /** Bitácora de las acciones de los operadores (`plataforma/bitacora.ts`) */
  readonly bitacoraPlataforma: BitacoraPlataforma;
  /** Cobros desde la consola (`plataforma/cobros.ts`) */
  readonly cobrosPlataforma: CobrosPlataforma;
  /** Lecturas de la consola: resumen, empresas y detalle (`plataforma/consola.ts`) */
  readonly consola: Consola;
  /** Acciones de la consola (`plataforma/acciones.ts`) */
  readonly accionesConsola: AccionesConsola;
  /** Mensajes de la página de contacto (`plataforma/contactos.ts`, RF-54) */
  readonly contactos: Contactos;
  /** Cobro (`cobro/`): proveedor elegido, el de cada plan y el punto único de los eventos de pago */
  readonly cobro: CobroMotor;
  /** Tareas programadas (`tareas/tareas.ts`, RF-28): las de la lista (con `respaldo`, RF-49) con su candado; las revisa el propio proceso cada hora y también `POST plataforma/tareas` */
  readonly tareas: Tareas;
  /** Aviso de errores del nicho (RF-48): lo usan la API (500) y `Tareas` */
  readonly reportarError?: ReportarError;
  /** Matrices Word por ítem de mantenedor de las plantillas con `matrixBy` (`plantillas/matrices.ts`, RF-58) */
  private matrices: Matrices;
  /** Correo de entrada por empresa (`entrada/correo-entrada.ts`, #66 RF-69) */
  readonly correoEntrada: CorreoEntrada;
  /** Enlaces de seguimiento de los trabajos (`seguimiento/enlaces.ts`, #66 RF-73) */
  private enlacesSeguimiento: EnlacesSeguimiento;
  /** Carpeta del cliente por empresa: interna, OneDrive o Google Drive (`carpeta/conexion.ts`, #67 RF-77) */
  readonly carpetas: ConexionesCarpeta;
  /** La carpeta vigilada (`tareas/carpeta-vigilada.ts`, #67 RF-78): su ronda cada 15 minutos dentro del proceso */
  private carpetaVigilada: RondaCarpetaVigilada;
  /** Trabajo nocturno de cada empresa: la lista «Para la noche», su tarea y el resumen (`noche/noche.ts`, #67 RF-80) */
  private noche: TrabajoNocturno;
  /** Procesos en segundo plano por trabajo (para esperar su término al dar de baja una organización) */
  private running = new Map<string, Promise<unknown>>();
  readonly maxFileBytes: number;
  private sessionMs: number;

  constructor(private cfg: CapabaseConfig) {
    this.pack = cfg.pack;
    this.dataDir = path.resolve(cfg.dataDir ?? path.join(process.cwd(), ".data"));
    this.store = cfg.store ?? new FileStore(carpetaBase(this.dataDir));
    this.storage = cfg.storage ?? new LocalStorage(carpetaArchivos(this.dataDir));
    this.gateway = cfg.gateway ?? gatewayFromEnv();
    this.cola = new Cola({ store: this.store, servidor: newId("srv_") });
    this.maxFileBytes = cfg.maxFileBytes ?? 25 * 1024 * 1024;
    this.sessionMs = (cfg.sessionDays ?? 14) * 86_400_000;
    // el plazo de inactividad (RF-52) se lee de la empresa en cada validación: un cambio vale desde la petición siguiente
    this.sesiones = new Sesiones(this.store, () => this.secret, this.sessionMs, async (oid) => plazoInactividad((await this.orgs.get(oid))?.settings));
    this.intentos = new Intentos(this.store);
    this.segundoFactor = new SegundoFactor({ store: this.store, secreto: () => this.secret, producto: this.pack.branding.productName });
    this.cookiesGoogle = new CookiesGoogle(() => this.secret);
    this.correo = cfg.correo ?? correoFromEnv(process.env);
    this.avisos = new Avisos({ store: this.store, correo: this.correo, catalogo: catalogoAvisos, producto: this.pack.branding.productName, operadores: () => this.operadores.listar() });
    this.verificacion = new Verificacion(this.store, this.avisos);
    this.recuperacion = new Recuperacion({ store: this.store, avisos: this.avisos, sesiones: this.sesiones });
    this.invitaciones = new Invitaciones({ store: this.store, avisos: this.avisos, sesiones: this.sesiones, bitacora: (...a) => this.logOrg(...a), publico: (u) => this.publicUser(u) });
    this.suscripciones = new Suscripciones(this.store);
    this.bitacoraPlataforma = new BitacoraPlataforma({ store: this.store, operadores: () => this.operadores.listar() });
    this.operadores = new Operadores({ store: this.store, correo: this.correo, producto: this.pack.branding.productName, secreto: () => this.secret, bitacora: this.bitacoraPlataforma });
    this.contactos = new Contactos({ store: this.store, correo: this.correo, producto: this.pack.branding.productName, operadores: () => this.operadores.listar() });
    this.cobrosPlataforma = new CobrosPlataforma({ store: this.store, storage: this.storage, bitacora: this.bitacoraPlataforma, maxFileBytes: this.maxFileBytes });
    this.reportarError = cfg.reportarError;
    this.matrices = new Matrices({ store: this.store, storage: this.storage, pack: this.pack });
    this.correoEntrada = new CorreoEntrada({
      store: this.store,
      storage: this.storage,
      pack: this.pack,
      maxFileBytes: this.maxFileBytes,
      cuentaActiva: async (orgId) => !!(await this.orgs.get(orgId)) && (await this.suscripciones.deEmpresa(orgId)).estado !== "suspendida",
      cotejar: (job, archivo, origen, por) => this.compareInbound(job, archivo, origen, por),
    });
    this.enlacesSeguimiento = new EnlacesSeguimiento(this.store);
    this.carpetas = new ConexionesCarpeta({ store: this.store, storage: this.storage, avisos: this.avisos, secreto: () => this.secret });
    this.carpetaVigilada = new RondaCarpetaVigilada({
      store: this.store,
      pack: this.pack,
      carpetas: this.carpetas,
      avisos: this.avisos,
      maxFileBytes: this.maxFileBytes,
      reportarError: cfg.reportarError,
      cuentaActiva: async (orgId) => (await this.suscripciones.deEmpresa(orgId)).estado !== "suspendida",
      proponer: (orgId, templateId, archivo) => this.proponer(orgId, this.template(templateId) as IntakeTemplate, archivo),
      crear: (org, autor, datos, archivos) => this.crearDesdeCarpeta(org, autor, datos, archivos),
      completar: (orgId, jobId, archivos) => this.completarDesdeCarpeta(orgId, jobId, archivos),
      bitacora: (orgId, by, action, detail) => this.logOrg(orgId, by, action, detail),
    });
    this.consola = new Consola({
      store: this.store,
      suscripciones: this.suscripciones,
      avisos: this.avisos,
      cobros: this.cobrosPlataforma,
      bitacora: this.bitacoraPlataforma,
      respaldo: (ahora) => estadoRespaldo(this.storage, ahora),
    });
    const proveedor = cfg.cobro ?? cobroFromEnv(process.env, { producto: this.pack.branding.productName });
    const manual = proveedor.id === "manual" ? proveedor : cobroManual();
    const aplicador = new AplicadorCobro({ store: this.store, suscripciones: this.suscripciones, avisos: this.avisos });
    this.cobro = { proveedor, proveedorPara: (plan) => proveedorPara(proveedor, manual, plan), aplicar: (id, eventos) => aplicador.aplicar(id, eventos) };
    this.accionesConsola = new AccionesConsola({
      store: this.store,
      suscripciones: this.suscripciones,
      bitacora: this.bitacoraPlataforma,
      avisos: this.avisos,
      cobros: this.cobrosPlataforma,
      aplicarCobro: this.cobro.aplicar,
      sincronizarCobro: (sus) => sincronizarEmpresa(this.cobro, sus),
      quitarMarcasNoche: (orgId) => quitarMarcasDeNoche(this.store, orgId),
    });
    this.noche = new TrabajoNocturno({
      store: this.store,
      pack: this.pack,
      avisos: this.avisos,
      cuentaActiva: async (orgId) => (await this.suscripciones.deEmpresa(orgId)).estado !== "suspendida",
      catalogos: (job) => this.catalogSnapshots(job),
      // la lectura de la noche queda registrada por documento, como `lanzar`: la baja de la empresa la espera y, si la
      // empresa ya no existe al terminar, se borra lo que alcanzó a escribir
      procesarDeNoche: async (job, noche, por) => {
        const p = this.procesarDeNoche(job, noche, por).finally(async () => {
          if (!(await this.orgs.get(job.orgId))) await this.storage.remove(joinRel("orgs", job.orgId)).catch(() => undefined);
        });
        this.running.set(job.id, p);
        try {
          await p;
        } finally {
          if (this.running.get(job.id) === p) this.running.delete(job.id);
        }
      },
      procesarDeDia: async (job, por) => void (await this.iniciarLectura(job, por, POR_LA_NOCHE)),
    });
    // Los cuerpos no esperan `whenReady()`: las diarias corren dentro de `init()`
    const deps = { store: this.store, suscripciones: this.suscripciones, avisos: this.avisos };
    this.tareas = new Tareas({
      store: this.store,
      cuerpos: {
        purga: () => this.purgeExpired(),
        prueba: (ahora) => tareaPrueba(deps, ahora),
        cobros: (ahora) => cobros({ ...deps, cobro: this.cobro }, ahora),
        morosidad: (ahora) => morosidad(deps, ahora),
        cuota: (ahora) => avisarCuota({ ...deps, unidad: unidadCupo(this.pack) }, ahora),
        bienvenida: (ahora) => tareaBienvenida(deps, ahora),
        // #67 RF-76 · S2: también reintenta una vez cada salida que no llegó a la carpeta, sin sumar una tarea ni hacer
        // fallar esta (su candado horario evita que dos servidores reintenten lo mismo en la misma hora)
        avisos: async (ahora) => {
          const detalle = await this.avisos.reintentar(ahora);
          await this.reintentarCarpeta().catch((e: unknown) => {
            console.error(`[capabase] el reintento de la carpeta falló: ${e instanceof Error ? e.message : e}`);
            avisarError(this.reportarError, e, { origen: "tarea", ruta: "tarea avisos" });
          });
          return detalle;
        },
        // los contactos de más de 12 meses (RF-54) también se borran aquí, sin sumar una clave al detalle (S8)
        limpieza: async (ahora) => {
          const detalle = await limpiar({ store: this.store, sesiones: this.sesiones, intentos: this.intentos }, ahora);
          await this.contactos.borrarViejos(ahora);
          // los correos de entrada sin asociar de más de 30 días (#66 RF-69), con su adjunto
          await this.correoEntrada.borrarViejos(ahora);
          return detalle;
        },
        // todas las colecciones a `respaldos/` del almacenamiento y el aviso de 48 horas a los operadores (RF-49)
        respaldo: (ahora) => tareaRespaldo({ store: this.store, storage: this.storage, avisos: this.avisos }, ahora),
        // el aviso de cada fecha con vencimiento a su responsable (#66 RF-72); sin `pack.plazos` no hace nada
        vencimientos: (ahora) => tareaVencimientos({ store: this.store, avisos: this.avisos, plazos: this.pack.plazos }, ahora),
        // el día 1, el resumen del mes anterior a los admins (#66 RF-74); sin `pack.reports` no hace nada
        resumen_mensual: (ahora) => tareaResumenMensual({ store: this.store, avisos: this.avisos, reports: this.pack.reports, unidad: unidadCupo(this.pack) }, ahora),
        // #67 RF-80: de 22:00 a 05:59 procesa la lista «Para la noche»; de día pasa lo pendiente a la cola y avisa el resultado
        noche: (ahora) => this.noche.correr(ahora),
      },
      reportarError: cfg.reportarError,
    });
    // El arranque en dos partes: `GET health` espera solo `started` (sin base sigue en 500); las demás rutas esperan
    // `ready`, con las diarias. Las dos quedan manejadas aunque nadie las pida aún; quien las espera recibe igual su error.
    this.started = this.init();
    this.ready = this.started.then(() => this.runDailyOnStart());
    void this.started.catch((e: unknown) => console.error("[capabase] el arranque falló:", e instanceof Error ? e.message : e));
    void this.ready.catch(() => undefined);
    // Revisión cada hora dentro del proceso (RF-28, tarea 63): las tareas de la lista con su candado (las diarias se saltan hasta
    // que cambie el día de Santiago). La primera llega a la hora de crear el motor; no mantiene vivo el proceso.
    setInterval(() => void this.reviewTasks(), TASK_REVIEW_MS).unref();
    // La cola de leer y generar (RF-79 · S5): al quedar listo el arranque, al encolar, al terminar un trabajo y cada minuto
    void this.started.then(() => this.bombear(), () => undefined);
    setInterval(() => void this.bombear(), COLA_REVISION_MS).unref();
    // La carpeta vigilada (#67 RF-78 · S3): su propia ronda cada 15 minutos, con su candado; la primera llega a los 15
    // minutos de crear el motor y no mantiene vivo el proceso
    setInterval(() => void this.rondaCarpetaVigilada(), RONDA_CARPETA_VIGILADA_MS).unref();
  }

  // ───────────── colecciones (las de una empresa, solo por `paraEmpresa`: lo ajeno es inexistente) ─────────────
  private get orgs() {
    return this.store.collection<Org>("orgs");
  }
  private get users() {
    return this.store.collection<User>("users");
  }
  private jobs(orgId: string) {
    return this.store.paraEmpresa(orgId).collection<Job>("jobs");
  }
  private catalogItems(orgId: string) {
    return this.store.paraEmpresa(orgId).collection<CatalogItem>("catalog_items");
  }
  private orgAudit(orgId: string) {
    return this.store.paraEmpresa(orgId).collection<OrgAuditEvent>("org_audit");
  }
  /** #67 RF-82: los registros de correcciones que se repiten de la empresa */
  private equivalencias(orgId: string) {
    return this.store.paraEmpresa(orgId).collection<FieldEquivalence>(COLECCION_EQUIVALENCIAS);
  }

  /**
   * Registra un evento en la bitácora de la organización. Nunca recibe contraseñas ni tokens. `doc`: el trabajo y el
   * documento de una línea de acceso (#66 RF-75)
   */
  private async logOrg(orgId: string, by: string, action: string, detail?: string, doc?: { jobId: string; docId: string }) {
    const ev: OrgAuditEvent = { id: newId("aud_"), orgId, at: nowIso(), by, action };
    if (detail) ev.detail = detail.slice(0, 500);
    if (doc) Object.assign(ev, { jobId: doc.jobId, docId: doc.docId });
    await this.orgAudit(orgId).insert(ev);
  }

  // ───────────── cola de leer y generar (RF-79) ─────────────
  /** Deja el trabajo en la cola persistente y la revisa sin esperar: quien llama responde enseguida */
  private async encolar(tipo: TipoTrabajo, job: JobRef, por: string) {
    await this.cola.encolar({ tipo, orgId: job.orgId, jobId: job.id, por });
    void this.bombear();
  }

  /**
   * Toma de la cola mientras este motor tenga lugar (`CAPACIDAD_POR_SERVIDOR`). Una sola revisión a la vez: si alguien
   * pide otra mientras corre, se repite al terminar. Un error queda en el log y la revisión siguiente llega igual
   */
  private bombear(): Promise<void> {
    if (this.bombeo) {
      this.otraVez = true;
      return this.bombeo;
    }
    this.bombeo = (async () => {
      try {
        await this.started.catch(() => undefined);
        do {
          this.otraVez = false;
          while (this.enMarcha < CAPACIDAD_POR_SERVIDOR) {
            const t = await this.cola.tomar(new Date());
            if (!t) break;
            this.lanzar(t);
          }
        } while (this.otraVez);
      } catch (e) {
        console.error("[capabase] cola de trabajos:", e instanceof Error ? e.message : e);
      } finally {
        this.bombeo = null;
      }
    })();
    return this.bombeo;
  }

  /**
   * Corre un trabajo tomado en segundo plano y lo deja registrado por documento (la baja de la empresa espera su
   * término). Si al terminar la organización ya fue dada de baja, borra lo que alcanzó a escribir (sin archivos huérfanos)
   */
  private lanzar(t: TrabajoCola) {
    this.enMarcha++;
    const p = this.correrTrabajo(t)
      .catch((e: unknown) => console.error(`[capabase] cola: el trabajo ${t.id} no se pudo cerrar:`, e instanceof Error ? e.message : e))
      .then(async () => {
        if (!(await this.orgs.get(t.orgId))) await this.storage.remove(joinRel("orgs", t.orgId)).catch(() => undefined);
      })
      .catch(() => undefined)
      .finally(() => {
        this.enMarcha--;
        void this.bombear();
      });
    this.running.set(t.jobId, p);
    void p.finally(() => {
      if (this.running.get(t.jobId) === p) this.running.delete(t.jobId);
    });
  }

  /**
   * Una corrida: el documento se lee de nuevo con su empresa (no se confía en lo guardado en la cola). Sin documento o en
   * otro estado, el trabajo se quita sin correr; agotado, el documento queda interrumpido. Bien, cancelado o con un error
   * para la persona, el trabajo se quita; con una falla inesperada se reintenta y, sin reintentos, queda el error de hoy
   */
  private async correrTrabajo(t: TrabajoCola) {
    const ref: JobRef = { id: t.jobId, orgId: t.orgId };
    const job = await this.jobs(t.orgId).get(t.jobId);
    if (!job || !sigueEncolado(t, job)) {
      await this.cola.terminar(t.id, t);
      return;
    }
    if (t.agotado) {
      await this.jobs(t.orgId).update(t.jobId, (x) => (esCierre(t.tipo) ? interrumpirCierre(x) : interrumpir(x)));
      await this.cola.terminar(t.id, t);
      return;
    }
    try {
      await this.trabajoEnCurso.run(t, () => {
        switch (t.tipo) {
          case "leer":
            return this.runExtraction(ref, t.por);
          case "generar":
            return this.runGeneration(ref, t.por, true);
          case "leer_cierre":
            return this.runClosingExtraction(ref);
          case "generar_cierre":
            return this.runClosingGeneration(ref, t.por);
        }
      });
    } catch (e) {
      // cancelar y borrar marcan el documento (el cierre no se cancela: borrado, su trabajo ya no es de nadie y `soltar` no hace nada)
      if (e instanceof CancelError || (!esCierre(t.tipo) && this.cancelled.has(t.jobId))) {
        // cancelado o borrado: nada que marcar
      } else if (e instanceof UserFacingError) {
        await this.fallarTrabajo(t, e);
      } else {
        console.error(`[capabase] cola: falló el trabajo ${t.id} (corrida ${t.intentos}):`, e);
        if ((await this.cola.soltar(t.id, new Date(), t)) === "agotado") await this.fallarTrabajo(t, e);
        return;
      }
    }
    await this.cola.terminar(t.id, t);
  }

  /** El error de hoy de una corrida, según dónde quedó: lectura o generación, del documento principal o del cierre */
  private async fallarTrabajo(t: TrabajoCola, e: unknown) {
    const ref: JobRef = { id: t.jobId, orgId: t.orgId };
    const job = await this.jobs(t.orgId).get(t.jobId);
    if (!job) return;
    if (esCierre(t.tipo)) {
      if (corriendo(job.closing?.status)) await this.failClosing(ref, job.closing!.status === "extrayendo" ? "error_extraccion" : "error_generacion", e);
    } else if (corriendo(job.status)) await this.failJob(ref, job.status === "extrayendo" ? "error_extraccion" : "error_generacion", e);
  }

  async whenReady() {
    await this.ready;
  }

  /** Espera solo el arranque previo a las diarias: lo usa `GET health`, que no espera las tareas del arranque */
  async whenStarted() {
    await this.started;
  }

  private async init() {
    this.secret = this.cfg.secret ?? process.env.SESSION_SECRET ?? (await this.loadOrCreateSecret());
    await sembrarPlanes(this.store);
    await this.operadores.arrancar();
    // Trabajos interrumpidos por un reinicio: los que siguen en la cola (RF-79) se retoman desde ella; los que no (de antes
    // de la cola) quedan en error reintentable
    const enCola = new Set((await this.cola.todos()).map((t) => `${esCierre(t.tipo) ? "cierre" : "documento"}:${t.jobId}`));
    for (const o of await this.orgs.find()) for (const j of await this.jobs(o.id).find((j) => corriendo(j.status) && !enCola.has(`documento:${j.id}`))) {
      await this.jobs(o.id).update(j.id, interrumpir);
    }
    // Cierres interrumpidos (#66 RF-71): igual, sin tocar el estado del documento principal
    for (const o of await this.orgs.find()) for (const j of await this.jobs(o.id).find((j) => corriendo(j.closing?.status) && !enCola.has(`cierre:${j.id}`))) {
      await this.jobs(o.id).update(j.id, interrumpirCierre);
    }
    const demo = this.cfg.demo;
    if (demo && !(await this.users.findOne({ email: demo.email.toLowerCase() }))) {
      await this.createAccount({ orgName: demo.orgName, name: demo.name, email: demo.email, password: demo.password });
    }
  }

  /** Las diarias pendientes (RF-28 · P4), con el mismo candado: una que falla queda en el log y el motor queda listo */
  private async runDailyOnStart() {
    await this.tareas.correr(new Date(), { solo: "diarias" }).catch((e: unknown) => console.error("[capabase] tareas del arranque:", e instanceof Error ? e.message : e));
  }

  /** Una revisión de la hora: espera el arranque y corre las tareas de la lista; si falla, queda en el log y la siguiente llega igual */
  private async reviewTasks() {
    try {
      await this.ready;
      await this.tareas.correr(new Date());
    } catch (e) {
      console.error("[capabase] revisión de tareas:", e instanceof Error ? e.message : e);
    }
  }

  /** Una ronda de la carpeta vigilada: espera el arranque; sus errores ya quedan en el log y en el aviso de errores */
  private async rondaCarpetaVigilada() {
    try {
      await this.ready;
      await this.carpetaVigilada.ronda(new Date());
    } catch (e) {
      console.error("[capabase] ronda de la carpeta vigilada:", e instanceof Error ? e.message : e);
    }
  }

  private async loadOrCreateSecret(): Promise<string> {
    const file = path.join(this.dataDir, "secret.key");
    try {
      return (await fs.readFile(file, "utf8")).trim();
    } catch {
      const s = randomBytes(32).toString("base64url");
      await fs.mkdir(this.dataDir, { recursive: true });
      await fs.writeFile(file, s, { mode: 0o600 });
      return s;
    }
  }

  // ───────────────────────── pack ─────────────────────────
  packInfo(): PackInfo {
    const p = this.pack;
    return {
      id: p.id,
      name: p.name,
      branding: p.branding,
      documentTypes: p.documentTypes,
      fields: p.fields.map(({ aliases: _a, hint: _h, ...f }) => f),
      catalogs: (p.catalogs ?? []).map(({ seed: _s, ...c }) => c),
      templates: p.templates.map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description,
        category: t.category,
        icon: t.icon,
        inputHint: t.inputHint,
        outputHint: t.outputHint,
        mode: t.mode,
        review: t.review,
        documentTypes: t.documentTypes,
        fields: t.fields,
        requires: t.requires,
        sections: t.sections,
        companions: t.companions,
        hidden: t.hidden,
        ...(t.matrixBy ? { matrixBy: t.matrixBy } : {}),
        ...(t.intake ? { intake: t.intake } : {}),
        ...(t.closing ? { closing: t.closing } : {}),
        ...(t.send ? { send: t.send } : {}),
      })),
      compare: p.compare ?? [],
      stages: p.stages ?? [],
      ...(p.plazos ? { plazos: p.plazos } : {}),
      ai: { provider: this.gateway.provider, configured: this.gateway.configured },
    };
  }

  template(id: string): OutputTemplate {
    const t = this.pack.templates.find((x) => x.id === id);
    if (!t) throw new HttpError(404, "La plantilla no existe");
    return t;
  }

  // ───────────────────────── auth ─────────────────────────
  /** Sin contraseña, preferencias, enlace con Google ni datos del segundo factor: de él sale solo si está activo (RF-51) */
  private publicUser(u: User): PublicUser {
    const {
      passwordHash: _p,
      preferenciasAvisos: _a,
      googleSub: _g,
      totpSecretoCifrado: _s,
      totpPendienteCifrado: _q,
      totpUltimoPaso: _u,
      codigosRespaldo: _c,
      ...rest
    } = u;
    return conCorreoVerificado({ ...rest, segundoFactor: tieneSegundoFactor(u) });
  }

  // ───────────────────────── términos y privacidad (RF-55) ─────────────────────────
  /**
   * Con `pack.legal`, crear cuenta (también con Google) y aceptar una invitación exigen `aceptaTerminos: true`: si no,
   * 400. Lo llaman las rutas antes de crear o gastar nada; sin `pack.legal` no exige nada
   */
  exigirTerminos(acepta: unknown): void {
    if (this.pack.legal && acepta !== true) throw new HttpError(400, ACEPTAR_TERMINOS);
  }

  /**
   * Lo que se guarda en la persona al aceptar la versión vigente: la versión y el momento, al segundo (ISO 8601, UTC);
   * sin `pack.legal` o sin aceptar, `undefined`
   */
  private terminosAceptados(acepta: unknown): User["terminos"] {
    const version = this.pack.legal?.version;
    if (!version || acepta !== true) return undefined;
    const ahora = new Date();
    ahora.setUTCMilliseconds(0);
    return { version, fecha: ahora.toISOString() };
  }

  /** Con `pack.legal`, si la persona no aceptó su versión vigente (o ninguna): debe aceptarla al entrar */
  private terminosPendientes(u: User): boolean {
    const version = this.pack.legal?.version;
    return Boolean(version) && u.terminos?.version !== version;
  }

  /**
   * Crea la cuenta y su primera sesión, y envía el enlace para confirmar el correo (RF-06). `origen`: IP y `User-Agent`
   * de quien se registra (registro de sesión). Con `aceptaTerminos: true` y `pack.legal`, guarda la versión aceptada
   * (RF-55); la exigencia la pone la ruta (`exigirTerminos`). `l`: el token del embudo de venta (issue #82, `createAccount`)
   */
  async register(input: { orgName: string; name: string; email: string; password: string; aceptaTerminos?: unknown; l?: unknown }, origen: { ip?: string; agente?: string } = {}): Promise<{ token: string; session: Session }> {
    await this.ready;
    const { user, org } = await this.createAccount(input, undefined, this.terminosAceptados(input.aceptaTerminos), input.l);
    await this.verificacion.enviar(user);
    // el aviso `bienvenida` (RF-33), después del enlace de verificación; no lanza
    await avisarBienvenida({ avisos: this.avisos, suscripciones: this.suscripciones }, user, org);
    return { token: await this.sesiones.crear(user, origen), session: { user: this.publicUser(user), org: sinPerfil(org) } };
  }

  /**
   * Crea la empresa, su prueba y su persona admin. Con `googleSub` (RF-50) la persona queda sin contraseña (la huella
   * vacía no coincide con ninguna, S4), con el correo ya confirmado y enlazada a su cuenta de Google. `l` (issue #82): el
   * token del embudo de venta; con `pack.legal` y un token válido (`tokenEmbudo`) la empresa lo guarda tal cual y, ya
   * creada, avisa `cuenta_creada` al embudo sin esperarlo (`embudo/conversion.ts`, nunca lanza)
   */
  private async createAccount(input: { orgName: string; name: string; email: string; password: string }, google?: { sub: string }, terminos?: User["terminos"], l?: unknown): Promise<{ user: User; org: Org }> {
    const email = input.email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, "Revisa el correo: no parece válido");
    if (!google && (input.password ?? "").length < 8) throw new HttpError(400, "La contraseña debe tener al menos 8 caracteres");
    if (await this.users.findOne({ email })) throw new HttpError(409, "Ya existe una cuenta con ese correo");
    // el plazo de retención de una empresa nueva es el del pack (#66 RF-75); las existentes conservan el suyo
    const retentionDays = plazoRetencionValido(this.pack.defaultRetentionDays) ? this.pack.defaultRetentionDays : DEFAULT_SETTINGS.retentionDays;
    // sin términos en el pack (nicho genérico) el token no se guarda: esa empresa nunca avisa al embudo (respuesta P3)
    const token = this.pack.legal ? tokenEmbudo(l) : undefined;
    const org: Org = {
      id: newId("org_"),
      name: input.orgName.trim() || NOMBRE_POR_OMISION,
      packId: this.pack.id,
      settings: { ...DEFAULT_SETTINGS, retentionDays },
      createdAt: nowIso(),
      ...(token ? { embudo: { token } } : {}),
    };
    await this.orgs.insert(org);
    await this.suscripciones.crearPrueba(org.id);
    const user: User = {
      id: newId("usr_"),
      orgId: org.id,
      email,
      name: input.name.trim() || email.split("@")[0],
      role: "admin",
      passwordHash: google ? "" : await hashPassword(input.password),
      createdAt: nowIso(),
      correoVerificado: Boolean(google),
      ...(google ? { googleSub: google.sub } : {}),
      ...(terminos ? { terminos } : {}),
    };
    await this.users.insert(user);
    await this.seedCatalogs(org.id);
    await this.logOrg(org.id, email, "organización creada", org.name);
    if (token) void avisarConversion(this.store, org.id, "cuenta_creada");
    return { user, org };
  }

  /**
   * `agente`: el `User-Agent` de quien entra (el registro de sesión guarda solo su resumen). Con el segundo factor activo,
   * o exigido por la empresa, la contraseña correcta no abre la sesión: devuelve el paso (RF-51) y la clave de intentos
   * sigue con sus fallos hasta el ingreso completo. Con `pack.legal` y la versión aceptada distinta de la vigente (o sin
   * ninguna), tampoco: sin `aceptaTerminos: true` devuelve `{ terminosPendientes: true }` sin escribir nada; con él, guarda
   * la versión y sigue. Orden: credenciales → términos → segundo factor → sesión (RF-55 · S4)
   */
  async entrar(
    emailIn: string,
    password: string,
    ip = "",
    agente = "",
    opciones: { aceptaTerminos?: unknown } = {},
  ): Promise<{ token: string; session: Session } | { paso: PasoSegundoFactor } | { terminosPendientes: true }> {
    await this.ready;
    const email = (emailIn ?? "").trim().toLowerCase();
    await this.intentos.comprobar(email, ip);
    const user = await this.users.findOne({ email });
    const ok = user ? await verifyPassword(password ?? "", user.passwordHash) : false;
    if (!user || !ok) {
      await this.intentos.fallo(email, ip);
      if (user) await this.logOrg(user.orgId, email, "inicio de sesión fallido").catch(() => undefined);
      throw new HttpError(401, "El correo o la contraseña no coinciden");
    }
    const org = (await this.orgs.get(user.orgId))!;
    let actual = user;
    if (this.terminosPendientes(user)) {
      const terminos = this.terminosAceptados(opciones.aceptaTerminos);
      if (!terminos) return { terminosPendientes: true };
      actual = await this.users.update(user.id, (u) => void (u.terminos = terminos));
    }
    const paso = await this.segundoFactor.pasoAlEntrar(actual, org);
    if (paso) return { paso };
    await this.intentos.limpiar(email, ip);
    return this.abrirSesion(actual, org, { ip, agente });
  }

  /**
   * `entrar` para quien necesita la sesión de una vez (pruebas y usos del motor sin pantalla): si falta el segundo
   * factor o los términos pendientes (RF-55), 401 sin abrir nada. `POST auth/login` usa `entrar`, que devuelve el paso
   */
  async login(emailIn: string, password: string, ip = "", agente = ""): Promise<{ token: string; session: Session }> {
    const r = await this.entrar(emailIn, password, ip, agente);
    if ("paso" in r || "terminosPendientes" in r) throw new HttpError(401, "Tu sesión terminó. Vuelve a entrar.");
    return r;
  }

  /** Ingreso completo: último ingreso, «inicio de sesión» en la bitácora de la empresa y la sesión nueva */
  private async abrirSesion(user: User, org: Org, origen: { ip?: string; agente?: string }): Promise<{ token: string; session: Session }> {
    const actual = await this.users.update(user.id, (u) => {
      u.lastLoginAt = nowIso();
    });
    await this.logOrg(org.id, actual.email, "inicio de sesión");
    return { token: await this.sesiones.crear(actual, origen), session: { user: this.publicUser(actual), org: sinPerfil(org) } };
  }

  /**
   * `POST auth/login/totp` (RF-51): el `challenge` de `login` y un código abren la sesión; si la persona inscribió el
   * factor al entrar, la respuesta trae además sus 10 códigos de respaldo
   */
  async loginTotp(challenge: unknown, code: unknown, ip = "", agente = ""): Promise<{ token: string; session: Session; backupCodes?: string[] }> {
    await this.ready;
    const { user, backupCodes } = await this.segundoFactor.segundoPaso(challenge, code, ip);
    const org = await this.orgs.get(user.orgId);
    if (!org) throw new HttpError(401, "Tu sesión terminó. Vuelve a entrar.");
    return { ...(await this.abrirSesion(user, org, { ip, agente })), ...(backupCodes ? { backupCodes } : {}) };
  }

  // ───────────────────────── segundo factor propio (RF-51) ─────────────────────────
  /** `POST auth/totp/setup`: un secreto nuevo pendiente; con el factor activo, 409 */
  async totpSetup(s: Session): Promise<{ secret: string; otpauth: string }> {
    return this.segundoFactor.inscribir(s.user.id);
  }

  /** `POST auth/totp/enable`: el primer código activa el factor y da los 10 códigos de respaldo */
  async totpEnable(s: Session, code: unknown): Promise<{ backupCodes: string[] }> {
    return { backupCodes: await this.segundoFactor.confirmar(s.user.id, code) };
  }

  /** `POST auth/totp/disable` (respuesta RF-51 · P2): con un código vigente y sin la exigencia de la empresa */
  async totpDisable(s: Session, code: unknown, ip = ""): Promise<{ ok: true }> {
    const org = await this.orgs.get(s.org.id);
    const u = await this.segundoFactor.desactivar(s.user.id, code, ip, Boolean(org?.settings?.exigirSegundoFactor));
    await this.logOrg(s.org.id, u.email, "segundo factor desactivado", u.email);
    await avisarSegundoFactor(this.avisos, "segundo_factor_desactivado", u, s.org.name);
    return { ok: true };
  }

  /** `POST auth/totp/backup-codes` (respuesta RF-51 · P2): 10 códigos nuevos que anulan a los anteriores */
  async totpBackupCodes(s: Session, code: unknown, ip = ""): Promise<{ backupCodes: string[] }> {
    const { user, backupCodes } = await this.segundoFactor.nuevosCodigos(s.user.id, code, ip);
    await this.logOrg(s.org.id, user.email, "códigos de respaldo nuevos", user.email);
    await avisarSegundoFactor(this.avisos, "codigos_respaldo_nuevos", user, s.org.name);
    return { backupCodes };
  }

  // ───────────────────────── ingreso con Google (RF-50) ─────────────────────────
  /**
   * Vuelta de Google con el token del ID ya validado (`auth/google.ts`). Un correo con cuenta entra a ella (la invitación,
   * si la hay, queda pendiente, S6); si su correo no estaba confirmado, antes de abrir la sesión nueva cierra todas las
   * anteriores, anula la contraseña, los enlaces vigentes de verificación y de recuperación y el segundo factor (respuesta
   * RF-50 · P6). Un correo sin cuenta acepta la invitación del mismo correo o pide el alta. Otra cuenta de Google con el
   * correo de una persona ya enlazada no entra (S5). `aceptaTerminos`: el inicio llevó `terminos=1` (RF-55); a quien le
   * falta aceptar la versión vigente, sin él no entra ni cambia nada (`terminos_pendientes`) y con él la guarda. Después
   * de la limpieza y de los términos decide el paso del segundo factor igual que `entrar` (`pasoAlEntrar`): con el factor
   * activo o exigido por la empresa no abre la sesión y devuelve el paso. Orden: términos → segundo factor → sesión (RF-55 · S4)
   */
  async entrarConGoogle(g: DatosGoogle, invitacion: string | undefined, origen: { ip?: string; agente?: string } = {}, aceptaTerminos = false): Promise<ResultadoGoogle> {
    await this.ready;
    const email = g.email.trim().toLowerCase();
    const user = await this.users.findOne({ email });
    if (user) {
      if (user.googleSub && user.googleSub !== g.sub) return { tipo: "rechazado" };
      const org = await this.orgs.get(user.orgId);
      if (!org) return { tipo: "rechazado" };
      const pendientes = this.terminosPendientes(user);
      const terminos = pendientes ? this.terminosAceptados(aceptaTerminos) : undefined;
      if (pendientes && !terminos) return { tipo: "terminos_pendientes" };
      const limpiar = user.correoVerificado === false;
      if (limpiar) {
        await this.sesiones.revocarTodas(user.id);
        await revokeTokens(this.store, { tipo: "verificacion", email });
        await revokeTokens(this.store, { tipo: "recuperacion", email });
      }
      const enlazado = await this.users.update(user.id, (x) => {
        if (limpiar) {
          x.passwordHash = "";
          borrarSegundoFactor(x);
          x.correoVerificado = true;
        }
        x.googleSub = g.sub;
        if (terminos) x.terminos = terminos;
      });
      const paso = await this.segundoFactor.pasoAlEntrar(enlazado, org);
      if (paso) return { tipo: "segundo_factor", paso };
      return { tipo: "sesion", token: (await this.abrirSesion(enlazado, org, origen)).token };
    }
    if (invitacion) {
      const r = await this.invitaciones.aceptarConGoogle(invitacion, { ...g, email }, origen, this.terminosAceptados(aceptaTerminos));
      if (r.tipo === "sesion") return { tipo: "sesion", token: r.token };
      return { tipo: r.tipo === "vencida" ? "invitacion_vencida" : "invitacion_otro_correo" };
    }
    return { tipo: "alta" };
  }

  /**
   * `POST auth/google/cuenta`: crea la cuenta del alta pendiente (empresa, prueba y persona admin con el correo confirmado
   * y sin contraseña) y abre la sesión; no envía enlace de verificación. Con `aceptaTerminos: true`, guarda la versión
   * aceptada (RF-55). `l`: el token del embudo que viajó en las cookies del inicio y del alta pendiente (issue #82)
   */
  async crearCuentaConGoogle(g: DatosGoogle, orgName: string, origen: { ip?: string; agente?: string } = {}, aceptaTerminos?: unknown, l?: unknown): Promise<{ token: string; session: Session }> {
    await this.ready;
    const { user, org } = await this.createAccount({ orgName, name: g.nombre ?? "", email: g.email, password: "" }, { sub: g.sub }, this.terminosAceptados(aceptaTerminos), l);
    await avisarBienvenida({ avisos: this.avisos, suscripciones: this.suscripciones }, user, org);
    return { token: await this.sesiones.crear(user, origen), session: { user: this.publicUser(user), org: sinPerfil(org) } };
  }

  /** La sesión de un token, o `null` si no vale (también si se cerró por inactividad) */
  async session(token: string | null | undefined): Promise<Session | null> {
    try {
      return (await this.sessionWithId(token))?.session ?? null;
    } catch (e) {
      if (e instanceof HttpError && e.code === CODIGO_SESION_INACTIVA) return null;
      throw e;
    }
  }

  /**
   * La sesión de un token y el id de su registro (`sid`); la validación del token vive en `auth/sesiones.ts`. Una sesión
   * cerrada por inactividad (RF-52) lanza 401 con el código `sesion_inactiva`, que la API responde tal cual
   */
  async sessionWithId(token: string | null | undefined): Promise<{ session: Session; sid: string } | null> {
    await this.ready;
    const p = await this.sesiones.validar(token);
    if (!p) return null;
    if (p.soporte) {
      // sesión de soporte (`plataforma/soporte.ts`): sin persona de la empresa; vale mientras la empresa exista
      const org = await this.orgs.get(p.oid);
      return org ? { session: sesionDeSoporte(sinPerfil(org), { ...p, soporte: p.soporte }), sid: p.sid } : null;
    }
    const user = await this.users.get(p.uid);
    if (!user || user.orgId !== p.oid) return null;
    const org = await this.orgs.get(user.orgId);
    if (!org) return null;
    // ninguna sesión trae el perfil de facturación: el admin lo lee por `GET account/billing-profile`
    return { session: { user: this.publicUser(user), org: sinPerfil(org) }, sid: p.sid };
  }

  /** `POST plataforma/orgs/:id/impersonate` (`plataforma/soporte.ts`): la sesión de soporte de un operador en una empresa */
  async entrarComoSoporte(op: OperadorPublico, orgId: string, input: { motivo?: unknown }, origen: { ip?: string; agente?: string } = {}): Promise<{ token: string }> {
    return entrarComoSoporte({ store: this.store, sesiones: this.sesiones, bitacora: this.bitacoraPlataforma, avisos: this.avisos }, op, orgId, input, origen);
  }

  requireRole(s: Session, role: Role) {
    if (ROLE_RANK[s.user.role] < ROLE_RANK[role]) throw new HttpError(403, "Tu rol no permite esta acción");
  }

  /** `sid`: la sesión desde la que se cambia la contraseña (sigue abierta; las demás se cierran) */
  async updateProfile(s: Session, input: { name?: string; password?: string; currentPassword?: string }, sid?: string) {
    const u = await this.users.update(s.user.id, (x) => {
      if (input.name !== undefined) x.name = input.name.trim() || x.name;
    });
    if (!input.password) return this.publicUser(u);
    return this.changePassword(s, { current: input.currentPassword ?? "", next: input.password }, sid);
  }

  /** Cambia la contraseña de quien tiene la sesión y cierra sus demás sesiones (`POST auth/password` y el perfil) */
  async changePassword(s: Session, input: { current: string; next: string }, sid?: string): Promise<PublicUser> {
    if ((input.next ?? "").length < 8) throw new HttpError(400, "La contraseña debe tener al menos 8 caracteres");
    const u = await this.users.get(s.user.id);
    if (!u || !(await verifyPassword(input.current ?? "", u.passwordHash))) throw new HttpError(400, "La contraseña actual no coincide");
    const hash = await hashPassword(input.next);
    const updated = await this.users.update(u.id, (x) => {
      x.passwordHash = hash;
    });
    await this.logOrg(u.orgId, u.email, "contraseña cambiada");
    await this.sesiones.revocarOtras(u.id, sid);
    await avisarContrasenaCambiada(this.avisos, u);
    return this.publicUser(updated);
  }

  // ───────────────────────── cuenta y plan ─────────────────────────
  /** `GET account` (`plataforma/cuenta.ts`): estado, plan, uso, límites y franjas de la cuenta de la empresa */
  async account(s: Session): Promise<Cuenta> {
    return cuentaDe({ store: this.store, suscripciones: this.suscripciones, unidad: unidadCupo(this.pack), cobro: this.cobro }, s);
  }

  /** `POST account/subscribe` (`cobro/contratar.ts`): solo un admin contrata */
  async subscribe(s: Session, input: { planId?: unknown }): Promise<InicioCobro> {
    this.requireRole(s, "admin");
    return contratar({ store: this.store, suscripciones: this.suscripciones, avisos: this.avisos, proveedorPara: (plan) => this.cobro.proveedorPara(plan), proveedorElegido: this.cobro.proveedor }, s, input);
  }

  /** Lo que usan cambiar, cancelar y reanudar el plan (`cobro/cambios.ts`) */
  private get cambios(): DepsCambios {
    return { store: this.store, suscripciones: this.suscripciones, cobro: this.cobro };
  }

  /** `POST account/change-plan` (`cobro/cambios.ts`): solo un admin; rige desde el próximo período */
  async changePlan(s: Session, input: { planId?: unknown }): Promise<void> {
    this.requireRole(s, "admin");
    await cambiarPlan(this.cambios, s, input);
  }

  /** `POST account/cancel` (`cobro/cambios.ts`): solo un admin; el acceso sigue hasta el fin del período */
  async cancelPlan(s: Session): Promise<void> {
    this.requireRole(s, "admin");
    await cancelarPlan(this.cambios, s);
  }

  /** `POST account/resume` (`cobro/cambios.ts`): solo un admin, antes de que venza el período */
  async resumePlan(s: Session): Promise<void> {
    this.requireRole(s, "admin");
    await reanudarPlan(this.cambios, s);
  }

  /**
   * `GET account/billing-profile` (`cuentas/facturacion.ts`): solo un admin, también con la cuenta suspendida. Con una
   * pasarela en dólares elegida (Lemon Squeezy), el perfil internacional (RF-44 · respuesta P2)
   */
  async billingProfile(s: Session): Promise<RespuestaPerfilFacturacion> {
    this.requireRole(s, "admin");
    return leerPerfil(this.store, s.org.id, { internacional: this.cobro.proveedor.moneda === "USD" });
  }

  /** `PUT account/billing-profile` (`cuentas/facturacion.ts`): solo un admin, también con la cuenta suspendida */
  async saveBillingProfile(s: Session, input: unknown): Promise<PerfilFacturacion> {
    this.requireRole(s, "admin");
    return guardarPerfil(this.store, s.org.id, input);
  }

  // ───────────────────────── equipo y ajustes ─────────────────────────
  /** Las personas de la empresa y sus invitaciones pendientes */
  async team(s: Session): Promise<Equipo> {
    const miembros = (await this.users.find({ orgId: s.org.id })).map((u) => this.publicUser(u)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return { miembros, invitaciones: await this.invitaciones.pendientes(s.org.id) };
  }

  /** Invita por enlace (`cuentas/invitaciones.ts`): solo un admin con el correo confirmado */
  async invite(s: Session, input: { email: string; name?: string; role: Role }): Promise<Invitacion> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "admin");
    exigirCorreoVerificado(s);
    await exigirCupoMiembros({ store: this.store, suscripciones: this.suscripciones }, s.org.id);
    return this.invitaciones.invitar(s, input);
  }

  async resendInvitation(s: Session, id: string): Promise<{ ok: true }> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "admin");
    return this.invitaciones.reenviar(s, id);
  }

  async cancelInvitation(s: Session, id: string): Promise<{ ok: true }> {
    this.requireRole(s, "admin");
    return this.invitaciones.anular(s, id);
  }

  /** `GET auth/invitation/:token` (sin sesión) */
  async invitation(token: string): Promise<DatosInvitacion> {
    await this.ready;
    return this.invitaciones.datos(token);
  }

  /**
   * `POST auth/invitation/:token/accept` (sin sesión): crea a la persona y abre su sesión. Con `aceptaTerminos: true`,
   * guarda la versión aceptada (RF-55); la exigencia la pone la ruta, antes de gastar el enlace
   */
  async acceptInvitation(token: string, input: { name?: unknown; password?: unknown; aceptaTerminos?: unknown }, origen: { ip?: string; agente?: string } = {}): Promise<{ token: string; session: Session }> {
    await this.ready;
    return this.invitaciones.aceptar(token, input, origen, this.terminosAceptados(input?.aceptaTerminos));
  }

  async setRole(s: Session, userId: string, role: Role) {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "admin");
    if (userId === s.user.id) throw new HttpError(400, "No puedes cambiar tu propio rol");
    if (!["admin", "editor", "lector"].includes(role)) throw new HttpError(400, "Rol no válido");
    const u = await this.users.get(userId);
    if (!u || u.orgId !== s.org.id) throw new HttpError(404, "La persona no existe");
    const updated = await this.users.update(userId, (x) => void (x.role = role));
    await this.logOrg(s.org.id, s.user.email, "rol cambiado", `${u.email}: ${u.role} → ${role}`);
    return this.publicUser(updated);
  }

  /** Un admin restablece el acceso de una persona de su organización: le envía un enlace para crear una contraseña nueva */
  async sendResetLink(s: Session, userId: string): Promise<{ ok: true }> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "admin");
    return this.invitaciones.enlaceRestablecer(s, userId);
  }

  async removeMember(s: Session, userId: string) {
    this.requireRole(s, "admin");
    if (userId === s.user.id) throw new HttpError(400, "No puedes quitarte a ti mismo");
    const u = await this.users.get(userId);
    if (!u || u.orgId !== s.org.id) throw new HttpError(404, "La persona no existe");
    await this.users.remove(userId);
    await this.sesiones.revocarTodas(userId);
    await this.logOrg(s.org.id, s.user.email, "persona quitada", u.email);
  }

  /**
   * `DELETE team/:id/totp` (RF-51): un admin quita el segundo factor de otra persona de su empresa, nunca el propio (para
   * eso está desactivar). Solo si estaba activo queda en la bitácora y se avisa por correo a la persona
   */
  async removeMemberTotp(s: Session, userId: string): Promise<{ ok: true }> {
    this.requireRole(s, "admin");
    if (userId === s.user.id) throw new HttpError(400, "No puedes quitar tu propio segundo factor");
    const u = await this.users.get(userId);
    if (!u || u.orgId !== s.org.id) throw new HttpError(404, "La persona no existe");
    if (await this.segundoFactor.quitar(u.id)) {
      await this.logOrg(s.org.id, s.user.email, "segundo factor quitado", u.email);
      await avisarSegundoFactor(this.avisos, "segundo_factor_quitado", u, s.org.name);
    }
    return { ok: true };
  }

  async updateSettings(s: Session, patch: Partial<OrgSettings> & { orgName?: string }) {
    this.requireRole(s, "admin");
    // RF-52: solo los plazos de la lista; otro valor no cambia nada
    if (patch && Object.prototype.hasOwnProperty.call(patch, "inactividadMinutos")) {
      const v = patch.inactividadMinutos;
      if (typeof v !== "number" || !PLAZOS_INACTIVIDAD.includes(v)) throw new HttpError(400, "Plazo de inactividad no válido");
    }
    // RF-51: la exigencia del segundo factor es un sí o un no
    if (patch && Object.prototype.hasOwnProperty.call(patch, "exigirSegundoFactor")) patch.exigirSegundoFactor = patch.exigirSegundoFactor === true;
    // #66 RF-75: el plazo es un entero de 0 (indefinida) a 3650 días y el modo, borrar o anonimizar; otro valor no cambia nada
    const tiene = (k: string) => !!patch && Object.prototype.hasOwnProperty.call(patch, k);
    if ((tiene("retentionDays") && !plazoRetencionValido(patch.retentionDays)) || (tiene("retentionMode") && !modoRetencionValido(patch.retentionMode))) {
      throw new HttpError(400, "Retención no válida");
    }
    // #66 RF-72: de 1 a 4 días distintos entre 1 y 90, guardados de mayor a menor; otro valor no cambia nada
    if (patch && Object.prototype.hasOwnProperty.call(patch, "diasAvisoVencimiento")) {
      const dias = normalizarDiasAviso(patch.diasAvisoVencimiento);
      if (!dias) throw new HttpError(400, "Días de aviso no válidos");
      patch.diasAvisoVencimiento = dias;
    }
    // #67 RF-78 (S1 · S2): la ruta sin `..` (vacía, «Entrada») y quien la activa lo pone el servidor; con Google Drive
    // conectado no se activa (respuesta INT-1 · P3), pero sí se apaga
    if (tiene("carpetaVigilada")) {
      const ajuste = ajusteCarpetaVigilada(patch.carpetaVigilada, s.user.id);
      if (ajuste.activa && (await this.carpetas.registro(s.org.id))?.proveedor === "google_drive") throw new HttpError(400, CARPETA_VIGILADA_SIN_GOOGLE);
      patch.carpetaVigilada = ajuste;
    }
    // #67 RF-80: el trabajo nocturno lo cambia solo el operador; aquí se ignora
    if (tiene("trabajoNocturno")) delete (patch as Record<string, unknown>).trabajoNocturno;
    const before = await this.orgs.get(s.org.id);
    const org = await this.orgs.update(s.org.id, (o) => {
      if (patch.orgName) o.name = patch.orgName.trim();
      const { orgName: _n, ...rest } = patch;
      o.settings = { ...o.settings, ...rest };
    });
    const changes: string[] = [];
    if (before && before.name !== org.name) changes.push(`nombre: ${before.name} → ${org.name}`);
    for (const k of Object.keys(org.settings) as Array<keyof OrgSettings>) {
      // una empresa sin el plazo guardado vale 480 (RF-52); sin los días de aviso, 7 y 1 (#66 RF-72)
      const a = k === "inactividadMinutos" ? plazoInactividad(before?.settings) : k === "diasAvisoVencimiento" ? diasAvisoVencimiento(before?.settings) : before?.settings[k];
      const b = org.settings[k];
      const texto = (v: unknown) => (k === "carpetaVigilada" ? textoCarpetaVigilada(v) : Array.isArray(v) ? v.join(", ") : v);
      if (texto(a) !== texto(b)) changes.push(`${SETTING_LABELS[k] ?? k}: ${texto(a) ?? "—"} → ${texto(b)}`);
    }
    if (changes.length) await this.logOrg(s.org.id, s.user.email, "ajustes cambiados", changes.join("; "));
    return sinPerfil(org);
  }

  // ───────────────────────── mantenedores ─────────────────────────
  private catalogDef(id: string) {
    const c = this.pack.catalogs?.find((x) => x.id === id);
    if (!c) throw new HttpError(404, "El mantenedor no existe");
    return c;
  }

  private async seedCatalogs(orgId: string) {
    for (const c of this.pack.catalogs ?? []) {
      for (const data of c.seed ?? []) {
        await this.catalogItems(orgId).insert({ id: newId("cat_"), orgId, catalogId: c.id, data: { ...data }, version: 1, createdAt: nowIso(), updatedAt: nowIso() });
      }
    }
  }

  async listCatalog(s: Session, catalogId: string): Promise<CatalogItem[]> {
    const def = this.catalogDef(catalogId);
    const items = await this.catalogItems(s.org.id).find({ catalogId });
    return items.sort((a, b) => (a.data[def.titleField] ?? "").localeCompare(b.data[def.titleField] ?? "", "es"));
  }

  /**
   * Los datos de un ítem, limpios. `refs` y `rows` (RF-61) llegan como lista o como su texto JSON y se guardan como texto
   * JSON completo: los ids de `refs` deben ser ítems del mantenedor referido en la misma empresa; las filas de `rows`
   * conservan solo sus columnas y una con datos exige sus columnas obligatorias. Un id que el ítem ya tenía guardado en
   * ese campo (`stored`) se conserva sin validarlo otra vez, aunque su ítem se haya borrado: editar el ítem no falla por
   * eso y la pantalla no lo muestra (RF-61 · S4); un id nuevo sí se valida.
   */
  private async cleanCatalogData(orgId: string, catalogId: string, data: Record<string, unknown>, stored: Record<string, string> = {}) {
    const def = this.catalogDef(catalogId);
    const out: Record<string, string> = {};
    for (const f of def.fields) {
      const v = data[f.key];
      if (v === undefined || v === null || v === "") continue;
      if (f.type === "refs") {
        const ids = refsFrom(v);
        const yaGuardados = new Set(refsFrom(stored[f.key]));
        for (const id of ids) {
          if (yaGuardados.has(id)) continue;
          const ref = await this.catalogItems(orgId).get(id);
          if (!ref || ref.catalogId !== f.ref?.catalog) throw new HttpError(400, `${f.label}: la opción elegida no existe`);
        }
        if (ids.length) out[f.key] = JSON.stringify(ids);
        continue;
      }
      // #93: lo que el ítem ya tenía guardado en ese campo no se vuelve a medir (abre sin migración); lo nuevo, sí
      const nuevo = stored[f.key] !== v;
      if (f.type === "rows") {
        const { rows, missing, tooLong } = rowsFrom(f.columns ?? [], v);
        if (tooLong && nuevo) throw new HttpError(400, tooLongMessage(tooLong.column.label, tooLong));
        if (missing) throw new HttpError(400, `Falta completar: ${missing.label}`);
        if (rows.length) out[f.key] = JSON.stringify(rows);
        continue;
      }
      // RF-68: la elección de datos de un cotejo guarda solo claves de su lista, en su orden y enteras (sin el corte de texto)
      const cotejo = this.pack.compare?.find((c) => c.fieldsBy?.catalog === catalogId && c.fieldsBy.field === f.key);
      if (cotejo) {
        const elegidas = new Set(compareFieldList(String(v)));
        const claves = cotejo.fields.filter((k) => elegidas.has(k));
        if (claves.length) out[f.key] = claves.join(",");
        continue;
      }
      const campo = f as FieldDef;
      const limpio = normalizeValue(campo, v);
      const largo = nuevo ? overLength(campo, limpio) : null;
      if (largo) throw new HttpError(400, tooLongMessage(f.label, largo));
      out[f.key] = String(limpio ?? String(v));
    }
    const missing = def.fields.filter((f) => f.required && !out[f.key]);
    if (missing.length) throw new HttpError(400, `Falta completar: ${missing.map((m) => m.label).join(", ")}`);
    return out;
  }

  async createCatalogItem(s: Session, catalogId: string, data: Record<string, unknown>) {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const item: CatalogItem = { id: newId("cat_"), orgId: s.org.id, catalogId, data: await this.cleanCatalogData(s.org.id, catalogId, data), version: 1, createdAt: nowIso(), updatedAt: nowIso() };
    const saved = await this.catalogItems(s.org.id).insert(item);
    await this.logOrg(s.org.id, s.user.email, "mantenedor: alta", this.catalogLabel(catalogId, saved));
    return saved;
  }

  async updateCatalogItem(s: Session, catalogId: string, itemId: string, data: Record<string, unknown>) {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const cur = await this.catalogItems(s.org.id).get(itemId);
    if (!cur || cur.orgId !== s.org.id || cur.catalogId !== catalogId) throw new HttpError(404, "El ítem no existe");
    const clean = await this.cleanCatalogData(s.org.id, catalogId, { ...cur.data, ...data }, cur.data);
    const saved = await this.catalogItems(s.org.id).update(itemId, (i) => {
      i.data = clean;
      i.version += 1;
      i.updatedAt = nowIso();
    });
    const def = this.catalogDef(catalogId);
    const changed = def.fields.filter((f) => (cur.data[f.key] ?? "") !== (clean[f.key] ?? "")).map((f) => f.label);
    await this.logOrg(s.org.id, s.user.email, "mantenedor: edición", `${this.catalogLabel(catalogId, saved)} (v${saved.version}${changed.length ? `; campos: ${changed.join(", ")}` : ""})`);
    return saved;
  }

  async deleteCatalogItem(s: Session, catalogId: string, itemId: string) {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const cur = await this.catalogItems(s.org.id).get(itemId);
    if (!cur || cur.orgId !== s.org.id || cur.catalogId !== catalogId) throw new HttpError(404, "El ítem no existe");
    await this.catalogItems(s.org.id).remove(itemId);
    await this.logOrg(s.org.id, s.user.email, "mantenedor: baja", this.catalogLabel(catalogId, cur));
  }

  private catalogLabel(catalogId: string, item: CatalogItem) {
    const def = this.catalogDef(catalogId);
    return `${def.singular}: ${item.data[def.titleField] ?? item.id}`;
  }

  // ───────────────────────── trabajos: consulta ─────────────────────────
  private summary(j: Job, selectionTitles: Record<string, string>): JobSummary {
    const t = this.pack.templates.find((x) => x.id === j.templateId);
    const listValues: Record<string, string> = {};
    for (const k of this.pack.listFields ?? []) {
      const v = j.fields[k]?.value;
      if (v !== null && v !== undefined && v !== "") listValues[k] = String(v);
    }
    return {
      id: j.id,
      name: j.name,
      templateId: j.templateId,
      templateName: t?.name ?? j.templateId,
      status: j.status,
      progress: j.progress,
      filesCount: j.files.length,
      outputsCount: j.outputs.length,
      pendingConfirmations: Object.values(j.fields).filter((f) => f.requiresConfirmation && !f.confirmed).length,
      createdAt: j.createdAt,
      updatedAt: j.updatedAt,
      // solo si ya se procesó: el diálogo de borrar avisa que no devuelve el cupo (RF-56)
      ...(j.startedAt ? { startedAt: j.startedAt } : {}),
      code: jobCode(j.id),
      selectionTitles,
      listValues,
      ...(j.archivedAt ? { archivedAt: j.archivedAt } : {}),
      ...stageOf(j, this.pack.stages ?? []),
      ...(j.assignee ? { assignee: j.assignee } : {}),
    };
  }

  /**
   * Título de cada ítem de mantenedor elegido (RF-62 · S2): el de la versión que usó la operación o, si no hay, el del ítem
   * actual; si el ítem ya no existe, la clave falta. `items` = los ítems de la empresa por id
   */
  private selectionTitles(j: Job, items: Map<string, CatalogItem>): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [cat, itemId] of Object.entries(j.selections ?? {})) {
      const titleField = this.pack.catalogs?.find((c) => c.id === cat)?.titleField ?? "nombre";
      const title = j.selectionSnapshots?.[cat]?.[titleField] ?? items.get(itemId)?.data[titleField];
      if (title) out[cat] = title;
    }
    return out;
  }

  /**
   * `GET jobs` (RF-62): `selections` filtra por el ítem elegido de cada mantenedor (se combinan con «y»); `archived`
   * muestra solo lo archivado y, sin él, lo archivado queda fuera. `search` busca en el nombre, el identificador, el `id`,
   * los títulos de los mantenedores elegidos y los campos de `pack.searchFields`, sin distinguir mayúsculas, tildes,
   * puntos, guiones ni espacios
   */
  async listJobs(s: Session, q: FiltrosLista & { page?: number; pageSize?: number } = {}) {
    const { list, titles } = await this.filteredJobs(s, q);
    const pageSize = Math.min(100, Math.max(1, q.pageSize ?? 20));
    const page = Math.max(1, q.page ?? 1);
    return { items: list.slice((page - 1) * pageSize, page * pageSize).map((j) => this.summary(j, titles.get(j.id) ?? {})), total: list.length, page, pageSize };
  }

  /** Los trabajos de la empresa que pasan los filtros de `GET jobs`, en su orden, con los títulos de sus mantenedores */
  private async filteredJobs(s: Session, q: FiltrosLista): Promise<{ list: Job[]; titles: Map<string, Record<string, string>> }> {
    const search = q.search ? searchKey(q.search) : "";
    const statuses = q.status ? q.status.split(",") : null;
    // #66 RF-67: `stage=a,b` filtra por la etapa guardada o la calculada
    const stageIds = q.stage ? q.stage.split(",") : null;
    const packStages = this.pack.stages ?? [];
    const selections = Object.entries(q.selections ?? {});
    const items = new Map((await this.catalogItems(s.org.id).find()).map((i) => [i.id, i]));
    const titles = new Map<string, Record<string, string>>();
    let list = await this.jobs(s.org.id).find();
    list = list.filter((j) => {
      if (!!q.archived !== !!j.archivedAt) return false;
      if (statuses && !statuses.includes(j.status)) return false;
      if (stageIds && !stageIds.includes(currentStage(j, packStages) ?? "")) return false;
      if (q.templateId && j.templateId !== q.templateId) return false;
      if (q.from && j.createdAt < q.from) return false;
      if (q.to && j.createdAt.slice(0, 10) > q.to) return false;
      if (selections.some(([cat, itemId]) => j.selections?.[cat] !== itemId)) return false;
      const own = this.selectionTitles(j, items);
      titles.set(j.id, own);
      if (search) {
        const values = (this.pack.searchFields ?? []).map((k) => j.fields[k]?.value ?? "");
        const haystack = [j.name, jobCode(j.id), j.id, ...Object.values(own), ...values];
        if (!haystack.some((v) => v && searchKey(String(v)).includes(search))) return false;
      }
      return true;
    });
    list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return { list, titles };
  }

  /** Los reportes del pack (#66 RF-74); sin ellos sus rutas no existen */
  private reportes(): NonNullable<Pack["reports"]> {
    if (!this.pack.reports) throw new HttpError(404, "Ruta no encontrada");
    return this.pack.reports;
  }

  /**
   * `GET jobs/export` (#66 RF-74): rol editor antes de leer (RO-118; el lector y la sesión de soporte, 403), también con la
   * cuenta suspendida. Lo filtrado como en `GET jobs`, sin paginar y en el mismo orden: las columnas del pack, «Etapa»,
   * «Creada» y una por etapa del pack con el día en que el trabajo entró por primera vez a ella (días de Santiago). Cada
   * exportación deja una línea «lista exportada» en la bitácora de la empresa
   */
  async exportJobs(s: Session, q: FiltrosLista = {}): Promise<{ data: Buffer; fileName: string }> {
    const reports = this.reportes();
    this.requireRole(s, "editor");
    const { list, titles } = await this.filteredJobs(s, q);
    const stages = this.pack.stages ?? [];
    const dia = (at: string | undefined) => (at ? (santiagoDay(at) ?? "") : "");
    const encabezados = [...reports.columns.map((c) => c.header), "Etapa", "Creada", ...stages.map((st) => st.label)];
    const filas = list.map((j) => {
      const resumen = this.summary(j, titles.get(j.id) ?? {});
      const etapa = stages.find((st) => st.id === resumen.stage)?.label ?? "";
      const entradas = stages.map((st) => dia((j.stageHistory ?? []).find((h) => h.stage === st.id)?.at));
      return [...reports.columns.map((c) => String(c.value(resumen) ?? "")), etapa, dia(j.createdAt), ...entradas];
    });
    const plural = this.pack.branding.jobNoun?.plural?.trim() || "trabajos";
    const data = await libroExcel(plural.charAt(0).toUpperCase() + plural.slice(1), encabezados, filas);
    await this.logOrg(s.org.id, s.user.email, "lista exportada", filas.length === 1 ? "1 fila" : `${filas.length} filas`);
    return { data, fileName: `${safeFileName(plural.toLowerCase())}-${santiagoDay(new Date())}.xlsx` };
  }

  /**
   * `GET reports/monthly` (#66 RF-74): todo rol, también la sesión de soporte. Sin `month`, el mes actual de Santiago; un
   * mes que no es «AAAA-MM», 400 «Mes no válido»
   */
  async monthlyReport(s: Session, month?: string): Promise<MonthlyReport> {
    const reports = this.reportes();
    const mes = month ?? santiagoMonth(new Date()) ?? "";
    if (!mesValido(mes)) throw new HttpError(400, "Mes no válido");
    const items = new Map((await this.catalogItems(s.org.id).find()).map((i) => [i.id, i]));
    return reporteMensual({
      jobs: await this.jobs(s.org.id).find(),
      month: mes,
      stages: this.pack.stages ?? [],
      fields: this.pack.fields,
      grupoDe: (j) => this.selectionTitles(j, items)[reports.groupBy] ?? null,
      ahora: new Date(),
    });
  }

  async stats(s: Session): Promise<Stats> {
    // lo archivado no entra al resumen (RF-62); el cupo del mes se cuenta aparte y no cambia
    const list = (await this.jobs(s.org.id).find()).filter((j) => !j.archivedAt);
    const month = new Date().toISOString().slice(0, 7);
    const stats: Stats = {
      total: list.length,
      generated: list.filter((j) => j.status === "generada").length,
      inProgress: list.filter((j) => j.status === "extrayendo" || j.status === "generando").length,
      pendingReview: list.filter((j) => j.status === "pendiente_revision").length,
      thisMonth: list.filter((j) => j.status === "generada" && (j.finishedAt ?? j.updatedAt).startsWith(month)).length,
      errors: list.filter((j) => j.status.startsWith("error")).length,
    };
    // conteo por etapa (#66 RF-67), solo con un pack con etapas: cada una con su número, también las vacías
    const stages = this.pack.stages ?? [];
    if (stages.length) {
      const byStage: Record<string, number> = Object.fromEntries(stages.map((st) => [st.id, 0]));
      for (const j of list) {
        const st = currentStage(j, stages);
        if (st && st in byStage) byStage[st]++;
      }
      stats.byStage = byStage;
    }
    return stats;
  }

  async getJob(s: Session, id: string): Promise<Job> {
    const j = await this.jobs(s.org.id).get(id);
    if (!j || j.orgId !== s.org.id) throw new HttpError(404, "No encontramos este documento");
    return j;
  }

  /**
   * Todo cambio guardado de un trabajo por una ruta o al terminar un proceso. Con un pack con etapas (#66 RF-67), en el mismo
   * `update` detecta los hechos comparando antes y después (`jobStageFacts`), suma los `facts` explícitos que le pasa quien
   * los registra y avanza la etapa con su regla (`applyStageFacts`, firmado `"sistema"`)
   */
  private async patchJob(ref: JobRef, mutate: (j: Job) => void, audit?: Omit<AuditEvent, "at">, facts: string[] = []) {
    const stages = this.pack.stages ?? [];
    return this.jobs(ref.orgId).update(ref.id, (j) => {
      const before = stages.length ? stageSnapshot(j) : null;
      mutate(j);
      if (audit) j.audit.push({ at: nowIso(), ...audit });
      if (before) applyStageFacts(j, stages, [...jobStageFacts(before, j), ...facts], STAGE_BY_SYSTEM, nowIso());
      j.updatedAt = nowIso();
    });
  }

  // ───────────────────────── trabajos: proponer desde un documento (RF-66) ─────────────────────────
  /**
   * Cuenta activa, rol editor y plantilla que admite crear desde un documento (`intake`), antes de leer el archivo
   * (RO-110 · RO-118). Devuelve la plantilla
   */
  async intakeTemplate(s: Session, templateId: string): Promise<IntakeTemplate> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const t = this.template(templateId);
    if (!t.intake) throw new HttpError(400, "Esta plantilla no admite crear desde un documento.");
    return t as IntakeTemplate;
  }

  /**
   * `POST templates/:id/intake`: propone el nombre, el grupo (RUT) y los ítems de los mantenedores de un trabajo nuevo
   * desde un documento. Lee solo con el lector local, nunca con la IA aunque esté configurada (Respuesta RF-66 · P1), y
   * no escribe nada: ni base, ni almacenamiento, ni bitácora. Solo usa los ítems de la empresa de la sesión
   */
  async proposeFromFile(s: Session, templateId: string, file: { name: string; data: Buffer }): Promise<IntakeProposal> {
    const t = await this.intakeTemplate(s, templateId);
    const fileName = safeFileName(file.name);
    if (!isSupported(fileName)) throw new HttpError(400, MOTIVO_FORMATO);
    if (file.data.length > this.maxFileBytes) throw new HttpError(413, textoTope(this.maxFileBytes));
    return this.proponer(s.org.id, t, { name: fileName, data: file.data });
  }

  /**
   * La propuesta de RF-66 de un archivo ya admitido (formato y tope), con los ítems de esa empresa: solo el lector local y
   * sin escribir nada. La usan `proposeFromFile` y la carpeta vigilada (#67 RF-78 · S4)
   */
  private async proponer(orgId: string, t: IntakeTemplate, file: { name: string; data: Buffer }): Promise<IntakeProposal> {
    const fileName = safeFileName(file.name);
    const r = await readDocument(file.data, fileName);
    const fieldDef = (key: string) => this.pack.fields.find((f) => f.key === key);
    // los demás campos RUT de la plantilla: sus rótulos («RUT <otro rol>») no son el del grupo
    const otherRutFields = templateFields(this.pack, t).filter((f) => f.type === "rut" && f.key !== t.intake.groupField);
    const catalogs = [];
    for (const req of t.requires ?? []) {
      const def = this.pack.catalogs?.find((c) => c.id === req.catalog);
      if (def) catalogs.push({ def, items: await this.catalogItems(orgId).find({ catalogId: def.id }) });
    }
    return buildIntakeProposal({
      fileName,
      read: { text: r.text, tables: r.tables, error: r.error },
      titleField: fieldDef(t.intake.titleField),
      groupField: fieldDef(t.intake.groupField),
      otherRutFields,
      catalogs,
    });
  }

  // ───────────────────────── trabajos: creación y archivos ─────────────────────────
  /**
   * Crea un trabajo. `opciones.sample` lo marca como trabajo de muestra (RF-32): solo lo pasa `bienvenida/muestra.ts`,
   * nunca la petición (la ruta pasa solo el cuerpo), así RN-10 no se salta desde afuera.
   */
  async createJob(
    s: Session,
    input: { templateId: string; name?: string; selections?: Record<string, string>; selectionRows?: Record<string, string>; params?: JobParams },
    opciones: { sample?: boolean } = {},
  ): Promise<Job> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    await exigirCupoTrabajos({ store: this.store, suscripciones: this.suscripciones, unidad: unidadCupo(this.pack) }, s.org.id);
    const t = this.template(input.templateId);
    const selections: Record<string, string> = {};
    for (const req of t.requires ?? []) {
      const itemId = input.selections?.[req.catalog];
      if (!itemId) {
        if (req.required !== false) throw new HttpError(400, `Elige ${req.label.toLowerCase()}`);
        continue;
      }
      const item = await this.catalogItems(s.org.id).get(itemId);
      if (!item || item.orgId !== s.org.id || item.catalogId !== req.catalog) throw new HttpError(400, `${req.label}: la opción elegida no existe`);
      selections[req.catalog] = itemId;
    }
    const selectionRows = await this.selectionRows(s.org.id, selections, input.selectionRows);
    const now = nowIso();
    // #66 RF-67: nace en la primera etapa (si el pack las tiene) y con quien lo creó de responsable
    const firstStage = this.pack.stages?.[0]?.id;
    const job: Job = {
      id: newId("job_"),
      orgId: s.org.id,
      createdBy: s.user.id,
      assignee: s.user.id,
      ...(firstStage ? { stage: firstStage, stageHistory: [{ stage: firstStage, at: now, by: s.user.email }] } : {}),
      name: (input.name ?? "").trim() || `${t.name} — ${new Date().toLocaleDateString("es-CL")}`,
      templateId: t.id,
      status: "borrador",
      params: { level: s.org.settings.defaultLevel, length: "estandar", language: "español", ...(input.params ?? {}) },
      selections,
      ...(Object.keys(selectionRows).length ? { selectionRows } : {}),
      ...(opciones.sample ? { sample: true as const } : {}),
      files: [],
      fields: {},
      issues: [],
      outputs: [],
      comparisons: [],
      steps: STEPS.map((x) => ({ ...x, status: "pendiente" })),
      progress: 0,
      audit: [{ at: now, by: s.user.email, action: "creado", detail: t.name }],
      createdAt: now,
      updatedAt: now,
    };
    // Si la carpeta de entrega ya existe (otra operación del mismo comprador y proyecto, viva o borrada), esta usa la
    // suya con su identificador (RF-62 · S5)
    if (await this.deliveryFolderTaken(job)) job.folderSuffix = jobCode(job.id);
    await this.jobs(s.org.id).insert(job);
    // Carpeta de entrega: se crea desde ya con la estructura del nicho (nunca se duplica). La de un sufijo es única por su
    // identificador: se crea al primer uso (al abrirla, al copiar un insumo o al entregar)
    const folder = job.folderSuffix ? null : await this.deliveryFolder(job);
    if (folder) await this.storage.ensureDir(folder);
    return job;
  }

  /** Verdadero si la carpeta de entrega que tendría el trabajo sin sufijo ya existe en el almacenamiento (RF-62 · S5) */
  private async deliveryFolderTaken(job: Job): Promise<boolean> {
    const folder = await this.deliveryFolder({ ...job, folderSuffix: undefined });
    return !!folder && folder !== this.orgFolderRoot(job.orgId) && (await this.storage.exists(folder));
  }

  /**
   * La fila elegida de cada campo `rows` (RF-61): `{ "<catálogo>.<campo rows>": "<valor de la primera columna>" }`. Se
   * descarta una clave cuyo catálogo no está elegido o cuyo campo no es `rows`; un valor que el ítem no tiene es 400.
   */
  private async selectionRows(orgId: string, selections: Record<string, string>, pedido: unknown): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    if (!pedido || typeof pedido !== "object") return out;
    for (const [clave, valor] of Object.entries(pedido as Record<string, unknown>)) {
      const [catalog, campo] = [clave.slice(0, clave.indexOf(".")), clave.slice(clave.indexOf(".") + 1)];
      if (!clave.includes(".") || !selections[catalog] || typeof valor !== "string" || !valor.trim()) continue;
      const f = this.pack.catalogs?.find((c) => c.id === catalog)?.fields.find((x) => x.key === campo);
      const primera = f?.type === "rows" ? f.columns?.[0] : undefined;
      if (!primera) continue;
      const item = await this.catalogItems(orgId).get(selections[catalog]);
      const filas = listFrom(item?.data[campo]) as Array<Record<string, unknown>>;
      if (!filas.some((r) => r && r[primera.key] === valor.trim())) throw new HttpError(400, `${primera.label}: la opción elegida no existe`);
      out[clave] = valor.trim();
    }
    return out;
  }

  /**
   * `PATCH jobs/:id`. `archived` (RF-62) archiva o recupera con su evento en la historia; igual al estado actual, no
   * cambia nada. Con nombre, mantenedores o plantilla, si la carpeta de entrega nueva ya existe, la operación toma su
   * sufijo (RF-62 · S5)
   */
  async updateJob(
    s: Session,
    id: string,
    patch: { name?: string; params?: JobParams; selections?: Record<string, string>; templateId?: string; archived?: boolean; stage?: string; assignee?: string },
  ) {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    if (patch.templateId && patch.templateId !== j.templateId) {
      this.template(patch.templateId);
      if (j.outputs.length) throw new HttpError(409, "Este documento ya se generó; crea uno nuevo para usar otra plantilla");
    }
    // #66 RF-67: una persona cambia la etapa a cualquiera de la lista, o el responsable a otro miembro de su empresa
    const stages = this.pack.stages ?? [];
    const fromStage = currentStage(j, stages);
    let stage: { from: string | undefined; to: string } | undefined;
    if (patch.stage !== undefined) {
      if (typeof patch.stage !== "string" || !stages.some((st) => st.id === patch.stage)) throw new HttpError(400, "Etapa: la opción elegida no existe");
      if (patch.stage !== fromStage) stage = { from: fromStage, to: patch.stage };
    }
    let assignee: User | undefined;
    if (patch.assignee !== undefined) {
      // el mismo 400 para un id de otra empresa que para uno inventado: no se revela si existe
      const u = typeof patch.assignee === "string" ? await this.users.get(patch.assignee) : null;
      if (!u || u.orgId !== s.org.id) throw new HttpError(400, "Responsable: la opción elegida no existe");
      if (u.id !== (j.assignee ?? j.createdBy)) assignee = u;
    }
    const archive = typeof patch.archived === "boolean" && patch.archived !== !!j.archivedAt ? patch.archived : undefined;
    const edits = patch.name !== undefined || patch.params !== undefined || patch.selections !== undefined || patch.templateId !== undefined;
    const marks = "archived" in patch || "stage" in patch || "assignee" in patch;
    // solo `archived`, `stage` o `assignee`, iguales a lo actual: nada cambia (S7)
    if (!edits && marks && archive === undefined && !stage && !assignee) return j;
    const apply = (x: Job) => {
      if (patch.name !== undefined) x.name = patch.name.trim() || x.name;
      if (patch.params) x.params = { ...x.params, ...patch.params };
      if (patch.selections) x.selections = { ...x.selections, ...patch.selections };
      if (patch.templateId) x.templateId = patch.templateId;
    };
    let suffix = false;
    // carpeta nueva sin sufijo: se crea al moverse, como en `createJob`, para que otra operación del mismo comprador y
    // proyecto la vea ocupada y tome su sufijo (RF-62 · S5)
    let destino: string | null = null;
    const movesFolder = patch.name !== undefined || patch.selections !== undefined || patch.templateId !== undefined;
    if (movesFolder && !j.folderSuffix) {
      const next: Job = { ...j, selections: { ...j.selections } };
      apply(next);
      const [before, after] = [await this.deliveryFolder(j), await this.deliveryFolder(next)];
      suffix = after !== before && (await this.deliveryFolderTaken(next));
      if (after && after !== before && !suffix) destino = after;
    }
    const updated = await this.patchJob(j, (x) => {
      apply(x);
      if (suffix) x.folderSuffix = jobCode(x.id);
      if (archive === true) x.archivedAt = nowIso();
      if (archive === false) delete x.archivedAt;
      if (archive !== undefined) x.audit.push({ at: nowIso(), by: s.user.email, action: archive ? "archivada" : "recuperada" });
      if (stage) {
        const at = nowIso();
        const label = (sid: string | undefined) => stages.find((st) => st.id === sid)?.label ?? sid ?? "";
        x.stage = stage.to;
        x.stageHistory = [...(x.stageHistory ?? []), { stage: stage.to, at, by: s.user.email }];
        x.audit.push({ at, by: s.user.email, action: "etapa", detail: `${label(stage.from)} → ${label(stage.to)}` });
      }
      if (assignee) {
        x.assignee = assignee.id;
        x.audit.push({ at: nowIso(), by: s.user.email, action: "responsable", detail: assignee.name });
      }
    }, edits || !marks ? { by: s.user.email, action: "editado" } : undefined);
    if (destino) await this.storage.ensureDir(destino);
    return updated;
  }

  // ───────────────────────── plazos y vencimientos (#66 RF-72) ─────────────────────────
  /** `GET jobs/:id/plazos` (todo rol): los tipos del pack con su fecha o vacía y las agregadas; sin `pack.plazos`, `[]` */
  async jobPlazos(s: Session, id: string): Promise<{ plazos: PlazoOperacion[] }> {
    const j = await this.getJob(s, id);
    const tipos = this.pack.plazos?.tipos;
    return { plazos: tipos ? vistaPlazos(tipos, j.plazos) : [] };
  }

  /**
   * `PUT jobs/:id/plazos`: cuenta activa y rol editor antes de buscar el trabajo (RO-118); reemplaza la lista entera y
   * deja «plazos editados» en la historia con cada cambio. Sin cambios no escribe nada; un cuerpo no válido, 400 sin
   * escribir. Sin `pack.plazos` la ruta no existe
   */
  async saveJobPlazos(s: Session, id: string, entrada: unknown): Promise<{ plazos: PlazoOperacion[] }> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const tipos = this.pack.plazos?.tipos;
    if (!tipos) throw new HttpError(404, "Ruta no encontrada");
    const j = await this.getJob(s, id);
    const antes = vistaPlazos(tipos, j.plazos);
    const lista = aplicarPlazos(tipos, antes, entrada, () => newId("plz_"));
    if (!lista) throw new HttpError(400, PLAZOS_NO_VALIDOS);
    const cambios = cambiosPlazos(antes, lista);
    if (!cambios.length) return { plazos: antes };
    const updated = await this.patchJob(j, (x) => void (x.plazos = lista), { by: s.user.email, action: "plazos editados", detail: cambios.join("; ") });
    return { plazos: vistaPlazos(tipos, updated.plazos) };
  }

  /** `GET plazos/proximos` (todo rol): las fechas de los trabajos no archivados de la empresa que vencen en 14 días, por fecha */
  async proximosVencimientos(s: Session, ahora: Date = new Date()): Promise<{ items: VencimientoProximo[] }> {
    const tipos = this.pack.plazos?.tipos;
    const hoy = santiagoDay(ahora);
    if (!tipos || !hoy) return { items: [] };
    const items: VencimientoProximo[] = [];
    for (const j of await this.jobs(s.org.id).find()) {
      if (j.archivedAt) continue;
      for (const { plazo, dias } of proximosPlazos(vistaPlazos(tipos, j.plazos), hoy)) {
        items.push({ jobId: j.id, trabajo: j.name, plazoId: plazo.id, nombre: plazo.nombre, fecha: plazo.fecha, dias });
      }
    }
    items.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.trabajo.localeCompare(b.trabajo) || a.nombre.localeCompare(b.nombre));
    return { items };
  }

  // ───────────────────────── enlaces de seguimiento (#66 RF-73) ─────────────────────────
  /** `GET jobs/:id/seguimiento` (todo rol): los enlaces vigentes del trabajo, del más nuevo al más antiguo, sin token */
  async trackingLinks(s: Session, id: string): Promise<{ items: TrackingLink[] }> {
    const j = await this.getJob(s, id);
    return { items: await this.enlacesSeguimiento.vigentes(j.orgId, j.id) };
  }

  /**
   * `POST jobs/:id/seguimiento`: cuenta activa y rol editor antes de buscar el trabajo (RO-118). Crea el enlace, deja
   * «enlace de seguimiento creado» en la historia y devuelve su `url`: la única vez que sale el token
   */
  async createTrackingLink(s: Session, id: string): Promise<NewTrackingLink> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    const { enlace, token } = await this.enlacesSeguimiento.crear(j.orgId, j.id, s.user.id);
    await this.patchJob(j, () => undefined, { by: s.user.email, action: ACCION_ENLACE_CREADO });
    return { ...enlace, url: enlaceApp(`/seguimiento/${token}`) };
  }

  /**
   * `DELETE jobs/:id/seguimiento/:enlace`: cuenta activa y rol editor antes de buscar (RO-118). Anula un enlace vigente
   * del trabajo y deja «enlace de seguimiento anulado» en la historia; uno que no está vigente en ese trabajo, 404
   */
  async revokeTrackingLink(s: Session, id: string, enlaceId: string): Promise<{ ok: true }> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    await this.enlacesSeguimiento.anular(j.orgId, j.id, enlaceId, s.user.id);
    await this.patchJob(j, () => undefined, { by: s.user.email, action: ACCION_ENLACE_ANULADO });
    return { ok: true };
  }

  /**
   * `GET seguimiento/:token` (pública): la vista de un enlace vigente de un trabajo que existe. No escribe nada.
   * Vencido, anulado, inexistente o de un trabajo o empresa que ya no existe: el mismo 410
   */
  async trackingView(token: unknown): Promise<TrackingView> {
    const enlace = await this.enlacesSeguimiento.buscarVigente(token);
    const job = await this.jobs(enlace.orgId).get(enlace.jobId);
    const org = await this.orgs.get(enlace.orgId);
    if (!job || !org) throw enlaceSeguimientoVencido();
    return vistaSeguimiento(enlace, job, org.name, this.pack.stages ?? []);
  }

  async deleteJob(s: Session, id: string) {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    this.cancelled.add(j.id);
    await this.cola.quitarDeTrabajo(j.orgId, j.id);
    // una operación ya procesada sigue contando en el cupo de su mes (RF-56): la marca va antes de borrar el registro
    await marcarSiProcesada(this.store, j);
    // sus archivos, lo que la app dejó en la carpeta, sus correos, sus enlaces de seguimiento y sus accesos (#66 RF-75)
    await this.limpiarTrabajo(j, s.user.email);
    await this.jobs(j.orgId).remove(j.id);
  }

  /**
   * Limpieza común de un trabajo para la baja, la purga y la anonimización (#66 RF-75): borra lo que la app escribió en la
   * carpeta de entrega (las salidas entregadas y las copias de los insumos con `folderCopy`; de lo subido antes, solo un
   * archivo de la carpeta actual con el mismo nombre y los mismos bytes), cada carpeta que quede vacía, la carpeta interna
   * del trabajo, sus registros de `COLECCIONES_DE_TRABAJO` con sus archivos y sus líneas de acceso en la bitácora. No toca
   * el registro del trabajo: eso lo decide quien llama. #67 RF-77: además borra en la carpeta externa lo que la app creó
   * para el trabajo y sigue sin cambios (`borrarFuera`, con `by` en la bitácora de la empresa)
   */
  private async limpiarTrabajo(j: Job, by: string): Promise<void> {
    await this.borrarFuera(j, by);
    const root = this.orgFolderRoot(j.orgId);
    const borrados: string[] = [];
    for (const rel of copiasRegistradas(j)) {
      const ruta = joinRel(root, rel);
      if (!(await this.storage.exists(ruta))) continue;
      await this.storage.remove(ruta);
      borrados.push(ruta);
    }
    const antiguos = insumosSinCopiaRegistrada(j);
    const folder = antiguos.length ? await this.deliveryFolder(j).catch(() => null) : null;
    for (const f of folder ? antiguos : []) {
      const ruta = joinRel(folder!, f.name);
      if (borrados.includes(ruta) || !(await this.storage.exists(ruta))) continue;
      const copia = await this.storage.get(ruta).catch(() => null);
      const original = await this.storage.get(f.path).catch(() => null);
      if (!copia || !original || !copia.equals(original)) continue;
      await this.storage.remove(ruta);
      borrados.push(ruta);
    }
    await this.storage.remove(this.jobDir(j)).catch(() => undefined);
    await this.borrarCarpetasVacias(root, borrados);
    for (const { coleccion, rutas } of COLECCIONES_DE_TRABAJO) {
      const col = this.store.paraEmpresa(j.orgId).collection<RegistroDeTrabajo>(coleccion);
      for (const r of await col.find({ jobId: j.id })) {
        for (const campo of rutas) {
          const ruta = r[campo];
          if (typeof ruta === "string" && ruta) await this.storage.remove(ruta).catch(() => undefined);
        }
        await col.remove(r.id);
      }
    }
    for (const e of await this.orgAudit(j.orgId).find({ jobId: j.id })) await this.orgAudit(j.orgId).remove(e.id);
  }

  /** Borra, de abajo hacia arriba, cada carpeta de esos archivos que quedó vacía, sin llegar a la raíz de la carpeta */
  private async borrarCarpetasVacias(root: string, archivos: string[]): Promise<void> {
    const carpetas = [...new Set(archivos.map((a) => a.slice(0, a.lastIndexOf("/"))))].sort((a, b) => b.length - a.length);
    for (let dir of carpetas) {
      while (dir.startsWith(`${root}/`)) {
        if ((await this.storage.list(dir)).length) break;
        await this.storage.remove(dir);
        dir = dir.slice(0, dir.lastIndexOf("/"));
      }
    }
  }

  /**
   * #67 RF-77 · S6 (respuesta RF-77 · P2): borra en la carpeta externa, uno por uno por su id, cada ítem que la app creó
   * para el trabajo y que sigue sin cambios. Deja el cambiado, todo lo que está en una carpeta desconectada o vencida y lo
   * que el proveedor no dejó borrar; de eso queda una línea por proveedor y motivo en la bitácora de la empresa, sin
   * `jobId` (sobrevive a la limpieza del trabajo, S14). Un ítem que ya no está cuenta como borrado (S17). Nunca frena la
   * baja ni la purga
   */
  private async borrarFuera(j: Job, by: string): Promise<void> {
    const items = itemsExternos(j);
    for (const proveedor of [...new Set(items.map((i) => i.proveedor))]) {
      const lista = items.filter((i) => i.proveedor === proveedor);
      const dejados = new Map<MotivoDejado, number>();
      const dejar = (motivo: MotivoDejado, n = 1) => dejados.set(motivo, (dejados.get(motivo) ?? 0) + n);
      const destino = await this.carpetas.paraBorrar(j.orgId, proveedor);
      if ("motivo" in destino) dejar(destino.motivo, lista.length);
      else {
        let vencida = false;
        for (const { item } of lista) {
          if (vencida) {
            dejar("acceso a la carpeta vencido");
            continue;
          }
          try {
            if ((await destino.carpeta.borrar!(item)) === "cambiado") dejar("cambios hechos fuera de la app");
          } catch (e) {
            if (e instanceof AccesoVencidoCarpeta) {
              vencida = true;
              await this.carpetas.vencer(destino.conexion);
              dejar("acceso a la carpeta vencido");
            } else {
              console.error(`[capabase] no se pudo borrar un archivo de ${NOMBRE_PROVEEDOR[proveedor]} del trabajo ${j.id}: ${e instanceof Error ? e.message : "error inesperado"}`);
              dejar("el proveedor no respondió");
            }
          }
        }
      }
      for (const [motivo, n] of dejados) await this.logOrg(j.orgId, by, DEJADOS_EN_CARPETA, textoDejados(n, proveedor, motivo));
    }
  }

  // ───────────── entrega a la carpeta del cliente (#67 RF-76 y RF-77) ─────────────
  /**
   * Guarda en la carpeta efectiva de la empresa (interna, OneDrive o Google Drive). Con el acceso vencido, la conexión
   * pasa a `vencida` con su aviso y se guarda en la interna (RF-77 · S7); cualquier otra falla sube a quien llama (RF-76)
   */
  private async entregar(orgId: string, guardar: (c: CarpetaCliente) => Promise<Guardado>): Promise<Entrega> {
    const { carpeta, conexion } = await this.carpetas.efectiva(orgId);
    let c = carpeta;
    let r: Guardado;
    try {
      r = await guardar(c);
    } catch (e) {
      if (!(e instanceof AccesoVencidoCarpeta) || !conexion) throw e;
      await this.carpetas.vencer(conexion);
      c = this.carpetas.interna(orgId);
      r = await guardar(c);
    }
    return c.kind === "interna" ? { ruta: r.ruta } : { ruta: r.ruta, proveedor: c.kind, ...(r.item ? { item: r.item } : {}) };
  }

  /** Guarda una salida: «{nombre}.docx» o, en una versión nueva o con ese nombre ocupado, «{nombre} (v{n}).docx» (RF-62 · S6) */
  private entregarSalida(orgId: string, carpeta: string, baseName: string, version: number, buf: Uint8Array): Promise<Entrega> {
    return this.entregar(orgId, async (c) => {
      let fname = `${baseName}.docx`;
      if (version > 1 || (await c.existe(joinRel(carpeta, fname)))) fname = `${baseName} (v${version}).docx`;
      return c.guardar(carpeta, fname, buf);
    });
  }

  /** Los campos de la salida entregada: la ruta y, fuera, el proveedor y el ítem creado */
  private static camposDeEntrega(e: Entrega): Pick<GeneratedOutput, "deliveredTo" | "deliveredIn" | "deliveredItem"> {
    return { deliveredTo: e.ruta, ...(e.proveedor ? { deliveredIn: e.proveedor } : {}), ...(e.item ? { deliveredItem: e.item } : {}) };
  }

  /** La carpeta de entrega de una plantilla para el trabajo, relativa a la raíz (con su sufijo, RF-62 · S5) */
  private destinoDeEntrega(job: Job, t: OutputTemplate, data: Record<string, unknown>, ctx: RenderContext): string {
    return this.withFolderSuffix(job, t.deliveryPath!(data as never, ctx));
  }

  /** Los datos con que se generó (o se reintenta) una salida de esa plantilla: los mismos de `generateOne` */
  private async datosDeSalida(job: Job, t: OutputTemplate): Promise<{ data: Record<string, unknown>; ctx: RenderContext }> {
    const ctx: RenderContext = { job, fields: templateFields(this.pack, t), catalogs: await this.catalogSnapshots(job), now: new Date() };
    const allFields = this.pack.fields.filter((f) => job.fields[f.key] !== undefined || ctx.fields.includes(f));
    let data = buildTemplateData(job, allFields, ctx);
    if (t.prepare) data = t.prepare(data, ctx);
    return { data: data as Record<string, unknown>, ctx };
  }

  /**
   * #67 RF-76 · S2: la revisión horaria reintenta una vez cada salida que no llegó a la carpeta, hasta
   * `MAX_REINTENTOS_CARPETA` reintentos; la reemplazada por un cierre (RF-71) no vuelve. Un reintento que falla queda en
   * la salida y en la bitácora del trabajo, nunca en el resultado de la tarea
   */
  private async reintentarCarpeta(): Promise<void> {
    const pendiente = (o: GeneratedOutput) => !!o.folderError && !o.replacedBy && o.folderError.attempts < MAX_REINTENTOS_CARPETA;
    for (const o of await this.orgs.find()) {
      for (const j of await this.jobs(o.id).find((x) => (x.outputs ?? []).some(pendiente))) {
        for (const out of j.outputs.filter(pendiente)) {
          await this.volverAGuardar(j, out.id, STAGE_BY_SYSTEM, true).catch((e: unknown) => console.error(`[capabase] reintento de la carpeta en ${j.id}: ${e instanceof Error ? e.message : e}`));
        }
      }
    }
  }

  /**
   * `POST jobs/:id/outputs/:salida/folder` (#67 RF-76, «Volver a guardar»): un intento de entregar la salida por la misma
   * vía que la generación (la carpeta que la empresa tiene ahora, RF-77 · S7). Editor o admin con la cuenta activa, antes
   * de buscar; devuelve el trabajo. El botón no cuenta para el tope de reintentos automáticos ni lo reinicia (S1)
   */
  async saveOutputToFolder(s: Session, id: string, outputId: string): Promise<Job> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    if (!j.outputs.some((o) => o.id === outputId)) throw new HttpError(404, "El documento generado no existe");
    return this.volverAGuardar(j, outputId, s.user.email, false);
  }

  /** Un intento de entrega de una salida pendiente; una ya guardada, reemplazada o sin carpeta de entrega no se toca */
  private async volverAGuardar(ref: JobRef, outputId: string, by: string, automatico: boolean): Promise<Job> {
    const job = await this.jobs(ref.orgId).get(ref.id);
    const o = job?.outputs.find((x) => x.id === outputId);
    if (!job || !o) throw new HttpError(404, "El documento generado no existe");
    const t = this.pack.templates.find((x) => x.id === o.templateId);
    if (!o.folderError || o.replacedBy || !t?.deliveryPath) return job;
    let entrega: Entrega;
    try {
      const { data, ctx } = await this.datosDeSalida(job, t);
      const carpeta = this.destinoDeEntrega(job, t, data, ctx);
      const buf = o.format === "docx" ? await this.storage.get(o.path) : await blocksToDocx(await this.outputBlocks(job, o), { title: o.name });
      entrega = await this.entregarSalida(job.orgId, carpeta, o.name, o.version, buf);
    } catch (e) {
      const reason = motivoCarpeta(e);
      if (!(e instanceof UserFacingError || e instanceof HttpError)) console.error(`[capabase] no se pudo guardar en la carpeta (${job.id}): ${e instanceof Error ? e.message : "error inesperado"}`);
      return this.patchJob(job, (x) => {
        x.outputs = x.outputs.map((y) => (y.id === o.id && y.folderError ? { ...y, folderError: { reason, attempts: y.folderError.attempts + (automatico ? 1 : 0), at: nowIso() } } : y));
      }, { by, action: NO_SE_PUDO_CARPETA, detail: `${o.name}: ${reason}` });
    }
    return this.patchJob(job, (x) => {
      x.outputs = x.outputs.map((y) => {
        if (y.id !== o.id) return y;
        const { folderError: _f, ...resto } = y;
        return { ...resto, ...Capabase.camposDeEntrega(entrega) };
      });
    }, { by, action: GUARDADO_EN_CARPETA, detail: o.name });
  }

  // ───────────── conexión de la carpeta (#67 RF-77): solo un admin, sin exigir la cuenta activa (S11) ─────────────
  async folderConnection(s: Session): Promise<EstadoCarpeta> {
    this.requireRole(s, "admin");
    return this.carpetas.estado(s.org.id);
  }

  connectFolder(s: Session, cuerpo: { proveedor?: unknown; carpeta?: unknown }): { url: string; cookie: string } {
    this.requireRole(s, "admin");
    return this.carpetas.iniciar(s.org.id, s.user.id, cuerpo);
  }

  async folderReturn(s: Session, cookie: string | null, q: URLSearchParams): Promise<"conectada" | "error"> {
    this.requireRole(s, "admin");
    return this.carpetas.vuelta(s.org.id, s.user.id, s.user.email, cookie, q);
  }

  async disconnectFolder(s: Session): Promise<EstadoCarpeta> {
    this.requireRole(s, "admin");
    await this.carpetas.borrarDeEmpresa(s.org.id);
    return this.carpetas.estado(s.org.id);
  }

  private jobDir(j: Pick<Job, "orgId" | "id">) {
    return joinRel("orgs", j.orgId, "trabajos", j.id);
  }
  orgFolderRoot(orgId: string) {
    return joinRel("orgs", orgId, "carpeta");
  }

  private async catalogSnapshots(job: Job): Promise<Record<string, Record<string, string> | undefined>> {
    if (job.selectionSnapshots && Object.keys(job.selectionSnapshots).length) return job.selectionSnapshots;
    const out: Record<string, Record<string, string> | undefined> = {};
    for (const [cat, itemId] of Object.entries(job.selections)) out[cat] = (await this.catalogItems(job.orgId).get(itemId))?.data;
    return out;
  }

  private async renderContext(job: Job): Promise<RenderContext> {
    const t = this.template(job.templateId);
    return { job, fields: templateFields(this.pack, t), catalogs: await this.catalogSnapshots(job), now: new Date() };
  }

  /** Carpeta de entrega del trabajo dentro de la carpeta de la organización */
  async deliveryFolder(job: Job): Promise<string | null> {
    const t = this.template(job.templateId);
    if (!t.deliveryPath) return null;
    const ctx = await this.renderContext(job);
    const data = buildTemplateData(job, ctx.fields, ctx);
    return joinRel(this.orgFolderRoot(job.orgId), this.withFolderSuffix(job, t.deliveryPath(data, ctx)));
  }

  /** «{carpeta} ({sufijo})» si el trabajo tiene sufijo de carpeta (RF-62 · S5); sin carpeta o sin sufijo, igual */
  private withFolderSuffix(job: Pick<Job, "folderSuffix">, rel: string): string {
    const clean = joinRel(rel);
    return job.folderSuffix && clean ? `${clean} (${job.folderSuffix})` : clean;
  }

  async addFiles(s: Session, id: string, files: Array<{ name: string; data: Buffer }>): Promise<{ job: Job; rejected: Array<{ name: string; reason: string }> }> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    if (j.status === "extrayendo" || j.status === "generando") throw new HttpError(409, "Espera a que termine el proceso en curso");
    const { added, rejected, fallasCarpeta } = await this.acceptUploads(j, files);
    const job = await this.patchJob(j, (x) => {
      x.files.push(...added);
      if (x.files.length && x.status === "borrador") x.status = "documentos_cargados";
      x.audit.push(...Capabase.filasFallaCarpeta(s.user.email, fallasCarpeta));
    }, added.length ? { by: s.user.email, action: "archivos agregados", detail: added.map((a) => a.name).join(", ") } : undefined);
    return { job, rejected };
  }

  /**
   * Guarda los archivos subidos que se aceptan (formato, tope y apertura) y deja una copia en la carpeta de entrega; los
   * demás vuelven con su motivo. No escribe el trabajo: eso lo hace quien llama
   */
  private async acceptUploads(j: Job, files: Array<{ name: string; data: Buffer }>): Promise<{ added: StoredFile[]; rejected: Array<{ name: string; reason: string }>; fallasCarpeta: Array<{ name: string; reason: string }> }> {
    const rejected: Array<{ name: string; reason: string }> = [];
    const added: StoredFile[] = [];
    const fallasCarpeta: Array<{ name: string; reason: string }> = [];
    const folder = await this.deliveryFolder(j);
    // relativa a la raíz: la copia va a la carpeta efectiva de la empresa, interna o externa (#67 RF-77 · P3)
    const destino = folder === null ? null : folder.slice(this.orgFolderRoot(j.orgId).length + 1);
    for (const f of files) {
      const name = safeFileName(f.name);
      if (!isSupported(name)) {
        rejected.push({ name, reason: MOTIVO_FORMATO });
        continue;
      }
      if (f.data.length > this.maxFileBytes) {
        rejected.push({ name, reason: textoTope(this.maxFileBytes) });
        continue;
      }
      // con clave o dañado no se guarda en ningún lado (RF-63 · a)
      const motivo = await revisarApertura(f.data, name);
      if (motivo) {
        rejected.push({ name, reason: motivo });
        continue;
      }
      const fileId = newId("fil_");
      const rel = joinRel(this.jobDir(j), "fuentes", `${fileId}-${name}`);
      await this.storage.put(rel, f.data);
      // la copia de la carpeta de entrega queda registrada: la baja y la retención la borran (#66 RF-75); fuera, con su
      // proveedor y su ítem (#67 RF-77). Una falla no impide guardar el insumo: queda su motivo (#67 RF-76 · S4)
      let copia: Pick<StoredFile, "folderCopy" | "folderCopyIn" | "folderCopyItem" | "folderCopyError"> = {};
      if (destino !== null) {
        try {
          const e = await this.entregar(j.orgId, (c) => c.guardar(destino, name, f.data));
          copia = { folderCopy: e.ruta, ...(e.proveedor ? { folderCopyIn: e.proveedor } : {}), ...(e.item ? { folderCopyItem: e.item } : {}) };
        } catch (e) {
          const reason = motivoCarpeta(e);
          if (!(e instanceof UserFacingError || e instanceof HttpError)) console.error(`[capabase] no se pudo copiar un insumo a la carpeta (${j.id}): ${e instanceof Error ? e.message : "error inesperado"}`);
          copia = { folderCopyError: reason };
          fallasCarpeta.push({ name, reason });
        }
      }
      added.push({ id: fileId, name, size: f.data.length, mime: detectFileType(name, f.data).mime, path: rel, via: "upload", readStatus: "pendiente", uploadedAt: nowIso(), ...copia });
    }
    return { added, rejected, fallasCarpeta };
  }

  /** Las líneas de bitácora de las copias que no llegaron a la carpeta (#67 RF-76 · S4) */
  private static filasFallaCarpeta(by: string, fallas: Array<{ name: string; reason: string }>): AuditEvent[] {
    return fallas.map((f) => ({ at: nowIso(), by, action: NO_SE_PUDO_CARPETA, detail: `${f.name}: ${f.reason}` }));
  }

  async removeFile(s: Session, id: string, fileId: string) {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    const f = j.files.find((x) => x.id === fileId);
    if (!f) throw new HttpError(404, "El archivo no existe");
    if (f.via === "upload") await this.storage.remove(f.path).catch(() => undefined);
    const job = await this.patchJob(j, (x) => {
      x.files = x.files.filter((y) => y.id !== fileId);
      // su copia en la carpeta de entrega se queda, pero la baja y la retención la siguen borrando (#66 RF-75 · S5); la de
      // la carpeta externa, por el ítem que creó la app (#67 RF-77)
      if (f.folderCopyIn && f.folderCopyItem) x.copiasExternasSueltas = [...(x.copiasExternasSueltas ?? []), { proveedor: f.folderCopyIn, item: f.folderCopyItem }];
      else if (f.folderCopy) x.copiasSueltas = [...new Set([...(x.copiasSueltas ?? []), f.folderCopy])];
      if (!x.files.length && x.status === "documentos_cargados") x.status = "borrador";
    }, { by: s.user.email, action: "archivo quitado", detail: f.name });
    // sin ese archivo cambian las diferencias y los insumos de otra persona (RF-64)
    if (job.crossChecks === undefined) return job;
    return this.revalidate(await this.refreshCrossChecks(job));
  }

  /**
   * `POST jobs/:id/files/:archivo/confirm-identity` (RF-64): una persona confirma, con su motivo, que un insumo cuyo RUT
   * no es de la operación sí corresponde. Queda en la bitácora y deja de bloquear la aprobación.
   */
  async confirmFileIdentity(s: Session, id: string, fileId: string, reason: unknown) {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    const f = j.files.find((x) => x.id === fileId);
    if (!f) throw new HttpError(404, "El archivo no existe");
    const motivo = typeof reason === "string" ? reason.trim().slice(0, 500) : "";
    if (!motivo) throw new HttpError(400, "Escribe el motivo.");
    const job = await this.patchJob(j, (x) => {
      x.files = x.files.map((y) => (y.id === fileId ? { ...y, identityConfirmed: { reason: motivo, by: s.user.email, at: nowIso() } } : y));
    }, { by: s.user.email, action: "insumo de otra persona confirmado", detail: `${f.name} · ${motivo}` });
    return job.crossChecks === undefined ? job : this.revalidate(job);
  }

  /** `PATCH jobs/:id/files/:archivo` (RF-63 · b): la persona corrige el tipo de un archivo; no relee la operación */
  async setFileType(s: Session, id: string, fileId: string, documentType: unknown) {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    const f = j.files.find((x) => x.id === fileId);
    if (!f) throw new HttpError(404, "El archivo no existe");
    if (j.status === "extrayendo" || j.status === "generando") throw new HttpError(409, "Espera a que termine el proceso en curso");
    const def = this.pack.documentTypes.find((t) => t.id === documentType);
    if (!def) throw new HttpError(400, "Ese tipo de documento no existe.");
    return this.patchJob(j, (x) => {
      x.files = x.files.map((y) => {
        if (y.id !== fileId) return y;
        // El estado de lectura sigue al tipo nuevo: un archivo que se adjunta sin leer pasa a leído y al revés (los demás estados quedan).
        let readStatus = y.readStatus;
        if (def.extract === false && readStatus === "leido") readStatus = "no_se_lee";
        else if (def.extract !== false && readStatus === "no_se_lee") readStatus = "leido";
        return { ...y, documentType: def.id, documentTypeManual: true, readStatus };
      });
    }, { by: s.user.email, action: "tipo de archivo corregido", detail: `${f.name}: ${def.name}` });
  }

  async fileContent(s: Session, id: string, fileId: string) {
    const j = await this.getJob(s, id);
    const f = j.files.find((x) => x.id === fileId);
    if (!f) throw new HttpError(404, "El archivo no existe");
    return { file: f, data: await this.storage.get(f.path) };
  }

  /**
   * Línea de acceso a un documento servido (#66 RF-75): «documento visto» (en línea, como texto o en bloques) o «documento
   * descargado» (como adjunto) en la bitácora de la empresa, con el trabajo y el documento, sin tocar el registro del
   * trabajo (no cambia su `updatedAt`). Una vista no deja línea si la misma persona vio el mismo documento de ese trabajo
   * hace menos de 10 minutos; las descargas siempre la dejan. Sin `detail`, el nombre del insumo. La llama la ruta
   * después de haber encontrado el documento: lo que no existe o es ajeno ya respondió 404
   */
  async registrarAcceso(s: Session, jobId: string, docId: string, tipo: "visto" | "descargado", detail?: string): Promise<void> {
    const nombre = detail ?? (await this.getJob(s, jobId)).files.find((f) => f.id === docId)?.name;
    const by = s.user.email;
    if (tipo === "visto") {
      const desde = new Date(Date.now() - VENTANA_VISTA_MS).toISOString();
      const reciente = await this.orgAudit(s.org.id).findOne({ jobId, docId }, (e) => e.by === by && e.action === ACCION_DOCUMENTO_VISTO && e.at > desde);
      if (reciente) return;
    }
    await this.logOrg(s.org.id, by, tipo === "visto" ? ACCION_DOCUMENTO_VISTO : ACCION_DOCUMENTO_DESCARGADO, nombre, { jobId, docId });
  }

  async fileText(s: Session, id: string, fileId: string): Promise<{ text: string; status: StoredFile["readStatus"] }> {
    const j = await this.getJob(s, id);
    const f = j.files.find((x) => x.id === fileId);
    if (!f) throw new HttpError(404, "El archivo no existe");
    const cached = await this.readCached(j, f);
    return { text: cached?.text ?? "", status: f.readStatus };
  }

  /** Lista los archivos que ya están en la carpeta de entrega (insumos "desde mi carpeta") */
  async folderListing(s: Session, id: string) {
    const j = await this.getJob(s, id);
    const folder = await this.deliveryFolder(j);
    if (!folder) return { folder: null, entries: [] };
    const created = await this.storage.ensureDir(folder);
    const entries = (await this.storage.list(folder)).filter((e) => e.kind === "file");
    const root = this.orgFolderRoot(j.orgId);
    return {
      folder: folder.slice(root.length + 1),
      created,
      entries: entries.map((e) => ({ ...e, path: e.path.slice(root.length + 1), supported: isSupported(e.name), alreadyAdded: j.files.some((f) => f.name === e.name) })),
    };
  }

  async browseFolder(s: Session, rel: string) {
    const root = this.orgFolderRoot(s.org.id);
    const full = joinRel(root, rel || "");
    const entries = await this.storage.list(full);
    return { path: rel || "", entries: entries.map((e) => ({ ...e, path: e.path.slice(root.length + 1) })) };
  }

  async importFromFolder(s: Session, id: string, paths: string[]) {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    const root = this.orgFolderRoot(j.orgId);
    const added: StoredFile[] = [];
    for (const p of paths) {
      const rel = joinRel(root, p);
      const name = safeFileName(p.split("/").pop() ?? p);
      if (j.files.some((f) => f.name === name)) continue;
      if (!isSupported(name)) continue;
      added.push(await this.insumoDeCarpeta(j, name, await this.storage.get(rel)));
    }
    return this.sumarTomados(j, added, s.user.email);
  }

  /** Guarda en el trabajo los bytes de un archivo tomado de la carpeta, como insumo `via: "folder"` (no escribe el trabajo) */
  private async insumoDeCarpeta(j: Job, name: string, data: Buffer): Promise<StoredFile> {
    const fileId = newId("fil_");
    const dest = joinRel(this.jobDir(j), "fuentes", `${fileId}-${name}`);
    await this.storage.put(dest, data);
    return { id: fileId, name, size: data.length, mime: detectFileType(name, data).mime, path: dest, via: "folder", readStatus: "pendiente", uploadedAt: nowIso() };
  }

  /** Suma los insumos tomados de la carpeta con su línea «archivos tomados de la carpeta» en la historia */
  private sumarTomados(j: JobRef, added: StoredFile[], by: string) {
    return this.patchJob(j, (x) => {
      x.files.push(...added);
      if (x.files.length && x.status === "borrador") x.status = "documentos_cargados";
    }, added.length ? { by, action: "archivos tomados de la carpeta", detail: added.map((a) => a.name).join(", ") } : undefined);
  }

  /**
   * #67 RF-78: la operación en borrador que crea la carpeta vigilada, sin sesión: la crea `createJob` a nombre de quien
   * activó la carpeta (cuenta activa, rol y cupo, igual que una persona) y le suma los archivos leídos, sin copiarlos a
   * la carpeta del cliente porque ya están ahí (S10). Devuelve su id. Si sumar los archivos falla, borra el borrador
   * recién creado (nunca se procesó: no cuenta en el cupo) y relanza el error, para que la ronda siguiente lo reintente
   */
  private async crearDesdeCarpeta(org: Org, autor: User, datos: { templateId: string; name: string; selections: Record<string, string> }, archivos: ArchivoEntrada[]): Promise<string> {
    const job = await this.createJob({ user: this.publicUser(autor), org }, datos);
    try {
      await this.sumarTomados(job, await this.insumosNuevos(job, archivos), POR_CARPETA_VIGILADA);
    } catch (e) {
      await this.limpiarTrabajo(job, POR_CARPETA_VIGILADA);
      await this.jobs(job.orgId).remove(job.id);
      throw e;
    }
    return job.id;
  }

  /** #67 RF-78 · S6: suma los archivos a la operación si sigue existiendo y sin procesar; `false` si no */
  private async completarDesdeCarpeta(orgId: string, jobId: string, archivos: ArchivoEntrada[]): Promise<boolean> {
    const j = await this.jobs(orgId).get(jobId);
    if (!j || j.startedAt || (j.status !== "borrador" && j.status !== "documentos_cargados")) return false;
    await this.sumarTomados(j, await this.insumosNuevos(j, archivos), POR_CARPETA_VIGILADA);
    return true;
  }

  /**
   * Los archivos leídos, guardados como insumos (como «desde mi carpeta»). Un nombre que el trabajo ya tiene, o que otro
   * archivo de la ronda ya tomó, va con el primer número libre («contrato (2).pdf», `numberedName`): ningún archivo
   * visto se descarta en silencio
   */
  private async insumosNuevos(j: Job, archivos: ArchivoEntrada[]): Promise<StoredFile[]> {
    const added: StoredFile[] = [];
    const ocupado = (n: string) => j.files.some((f) => f.name === n) || added.some((f) => f.name === n);
    for (const a of archivos) {
      const base = safeFileName(a.name);
      let name = base;
      for (let n = 2; ocupado(name); n++) name = numberedName(base, n);
      added.push(await this.insumoDeCarpeta(j, name, a.data));
    }
    return added;
  }

  // ───────────────────────── lectura ─────────────────────────
  private textPath(j: Job, f: StoredFile) {
    return joinRel(this.jobDir(j), "textos", `${f.id}.json`);
  }

  private async readCached(j: Job, f: StoredFile): Promise<{ text: string; tables?: string[][][]; needsVision?: boolean } | null> {
    try {
      return JSON.parse((await this.storage.get(this.textPath(j, f))).toString("utf8"));
    } catch {
      return null;
    }
  }

  private classify(f: StoredFile, text: string): string | undefined {
    const name = normalizeText(f.name);
    const head = normalizeText(text.slice(0, 3000));
    let best: { id: string; score: number } | undefined;
    for (const t of this.pack.documentTypes) {
      let score = 0;
      for (const k of t.keywords ?? []) {
        const nk = normalizeText(k);
        if (name.includes(nk)) score += 3;
        if (head.includes(nk)) score += 1;
      }
      if (score && (!best || score > best.score)) best = { id: t.id, score };
    }
    return best?.id;
  }

  private async readAll(job: Job): Promise<{ docs: SourceDoc[]; vision: VisionDoc[]; files: StoredFile[] }> {
    const docs: SourceDoc[] = [];
    const vision: VisionDoc[] = [];
    const files: StoredFile[] = [];
    for (const f of job.files) {
      let cached = await this.readCached(job, f);
      const nf = { ...f };
      if (!cached) {
        const data = await this.storage.get(f.path);
        const r = await readDocument(data, f.name);
        cached = { text: r.text, tables: r.tables, needsVision: r.needsVision };
        nf.pages = r.pages;
        nf.chars = r.text.length;
        if (r.unreadablePages?.length) nf.unreadablePages = r.unreadablePages;
        else delete nf.unreadablePages;
        if (r.kind === "unsupported") {
          nf.readStatus = "no_soportado";
          nf.readError = r.error;
        } else if (r.error) {
          nf.readStatus = "ilegible";
          nf.readError = r.error;
        } else if (r.needsVision && !this.gateway.configured) {
          nf.readStatus = "ilegible";
          nf.readError = "El archivo parece escaneado o es una imagen. Para leerlo se necesita activar la lectura con IA.";
        } else nf.readStatus = "leido";
        if (!r.error) await this.storage.put(this.textPath(job, f), Buffer.from(JSON.stringify(cached)));
      }
      if (!nf.documentType) nf.documentType = this.classify(nf, cached.text);
      const def = this.pack.documentTypes.find((t) => t.id === nf.documentType);
      if (def?.extract === false) nf.readStatus = nf.readStatus === "leido" ? "no_se_lee" : nf.readStatus;
      files.push(nf);
      if (def?.extract === false || nf.readStatus === "no_soportado") continue;
      if (cached.text.trim()) docs.push({ fileId: f.id, name: f.name, documentType: nf.documentType, text: cached.text, tables: cached.tables });
      if (cached.needsVision && this.gateway.configured && f.size < 15 * 1024 * 1024) {
        const data = await this.storage.get(f.path);
        const tipo = detectFileType(f.name, data);
        // Bytes que no calzan con la extensión (p. ej. un PNG guardado como .jpg): el proveedor rechazaría
        // `application/octet-stream` y se perdería la lectura con IA de toda la operación (RF-45).
        if (tipo.mime === "application/octet-stream") {
          nf.readStatus = "ilegible";
          nf.readError = "No pudimos leer este archivo. Puede estar dañado o protegido con contraseña.";
        } else vision.push({ name: f.name, mime: tipo.mime, base64: data.toString("base64") });
      }
    }
    return { docs, vision, files };
  }

  // ───────────────────────── validaciones cruzadas (RF-64) ─────────────────────────
  /** Los textos ya leídos de los archivos, con su tipo actual (sin volver a leer ni llamar a la IA) */
  private async crossDocs(job: Job): Promise<SourceDoc[]> {
    const docs: SourceDoc[] = [];
    // los archivos del cierre (#66 RF-71) no entran a los cruces del documento principal
    for (const f of job.files.filter((x) => !x.closing)) {
      if (f.readStatus === "no_soportado" || this.pack.documentTypes.find((t) => t.id === f.documentType)?.extract === false) continue;
      const cached = await this.readCached(job, f);
      if (cached?.text.trim()) docs.push({ fileId: f.id, name: f.name, documentType: f.documentType, text: cached.text, tables: cached.tables });
    }
    return docs;
  }

  /**
   * Recalcula diferencias y RUT de identidad con los valores actuales (dentro de un `update`). Una elección se conserva
   * si la diferencia se leyó igual; una confirmación, si el RUT del archivo no cambió. Sin declaración, nada se cruza.
   */
  private applyCrossCheck(x: Job, fields: FieldDef[], docs: SourceDoc[]) {
    const config = this.pack.crossCheck;
    if (!config) {
      x.crossChecks = [];
      for (const f of x.files) delete f.identityValue;
      return;
    }
    const { checks, identities } = crossCheck(config, fields, docs, currentValues(x));
    const prev = x.crossChecks ?? [];
    x.crossChecks = checks.map((c) => {
      const p = prev.find((q) => q.field === c.field);
      return p?.chosen && sameReadings(p, c) ? { ...c, chosen: p.chosen } : c;
    });
    for (const f of x.files) {
      const id = identities[f.id];
      if (id !== f.identityValue) delete f.identityConfirmed;
      if (id) f.identityValue = id;
      else delete f.identityValue;
    }
  }

  /** Recalcula los cruces de una operación leída con RF-64 (una anterior no cambia: C12) */
  private async refreshCrossChecks(job: Job, chosen?: { keys: string[]; by: string }): Promise<Job> {
    if (job.crossChecks === undefined) return job;
    const fields = templateFields(this.pack, this.template(job.templateId));
    const docs = this.pack.crossCheck ? await this.crossDocs(job) : [];
    return this.jobs(job.orgId).update(job.id, (x) => {
      if (this.pack.crossCheck) this.applyCrossCheck(x, fields, docs);
      // guardar un valor de un dato con diferencia es elegir (RF-64 · S4)
      for (const key of chosen?.keys ?? []) {
        const c = x.crossChecks?.find((y) => y.field === key);
        if (c) c.chosen = { value: x.fields[key]?.value ?? null, by: chosen!.by, at: nowIso() };
      }
    });
  }

  /** Vuelve a calcular los avisos con los valores y cruces actuales */
  private async revalidate(job: Job): Promise<Job> {
    const t = this.template(job.templateId);
    const ctx = await this.renderContext(job);
    const unused = await this.unusedFields(job, t);
    const issues = [...validate(job, ctx.fields, this.pack.validations ?? [], ctx, unused ?? []), ...(await this.personIssues(job, t))];
    return this.jobs(job.orgId).update(job.id, (x) => {
      x.issues = issues;
      aplicarSinUso(x, ctx.fields, unused);
    });
  }

  /**
   * Tarea #95: las claves de la plantilla que la matriz que se usaría para generar (`Matrices.elegir`) no usa y ninguna
   * regla necesita. Sin matriz que corresponda (plantilla sin `matrixBy`, sin selección, sin vigente), `null`: la regla es
   * la de hoy. Un registro que no se lee tampoco frena la revisión
   */
  private async unusedFields(job: Job, t: OutputTemplate): Promise<string[] | null> {
    if (t.mode !== "fixed" || !t.matrixBy) return null;
    try {
      const faltan = await this.matrices.faltantesDeLaElegida(job, t);
      return faltan ? unusedFieldsOf(t, this.pack.validations ?? [], faltan) : null;
    } catch {
      console.error(`[capabase] no se pudo leer la matriz del trabajo ${job.id}`);
      return null;
    }
  }

  /** Tarea #95: lo que la matriz vigente de este momento decide del trabajo (se lee una vez y se aplica con `aplicarMatriz`) */
  private async vistaMatriz(job: Job, t: OutputTemplate): Promise<VistaMatriz> {
    return { unused: await this.unusedFields(job, t), etiquetas: await this.etiquetasParaPersonas(job, t) };
  }

  /**
   * Tarea #95: aplica al trabajo `x` lo que depende de la matriz: `unusedFields`, `requiresConfirmation` de los vacíos, los
   * «Falta …» de los obligatorios y el aviso de persona que falta (#93). Los demás avisos (reglas, cruces de RF-64,
   * formato) quedan como están; si los avisos que dependen de la matriz no cambian, la lista no se toca
   */
  private aplicarMatriz(x: Job, t: OutputTemplate, v: VistaMatriz): void {
    const fields = templateFields(this.pack, t);
    const claves = new Set(fields.map((f) => f.key));
    const personas = t.requiredPeople ?? [];
    aplicarSinUso(x, fields, v.unused);
    const dependen = (i: Issue) => (i.code === "requerido" && !!i.field && claves.has(i.field)) || personas.some((p) => p.field === i.field && p.message === i.message);
    const antes = x.issues.filter(dependen);
    const ahora = [...requiredIssues(x, fields, v.unused ?? []), ...this.personIssuesFrom(x, t, v.etiquetas)];
    if (!mismosAvisos(antes, ahora)) x.issues = [...ahora.filter((i) => i.code === "requerido"), ...x.issues.filter((i) => !dependen(i)), ...ahora.filter((i) => i.code !== "requerido")];
  }

  /**
   * `GET jobs/:id` (abrir la revisión, tarea #95 · S5): en un estado de revisión y con una plantilla con `matrixBy`, la
   * respuesta trae lo que depende de la matriz calculado con la vigente de este momento. No guarda nada (S12): una lectura
   * no escribe, y guardar la revisión y aprobar vuelven a calcularlo con la vigente de su momento
   */
  async openJob(s: Session, id: string): Promise<Job> {
    const j = await this.getJob(s, id);
    if (!EN_REVISION.includes(j.status)) return j;
    const t = this.template(j.templateId);
    if (!t.matrixBy) return j;
    const x = structuredClone(j);
    this.aplicarMatriz(x, t, await this.vistaMatriz(j, t));
    return x;
  }

  /**
   * #93 · S4–S6: un error por cada persona de `requiredPeople` presente en el trabajo (su campo activo según `showIf` y
   * con valor) cuya etiqueta no trae la matriz vigente elegida. Sin personas declaradas o sin matriz elegida, ninguno
   * (sin matriz manda RF-58 al generar; el modelo de ejemplo de la muestra no se compara). `tags`: las de una matriz ya leída
   */
  private async personIssues(job: Job, t: OutputTemplate, tags?: string[]): Promise<Issue[]> {
    return this.personIssuesFrom(job, t, tags ?? (await this.etiquetasParaPersonas(job, t)));
  }

  /** Las etiquetas de la matriz elegida para comparar las personas (#93); sin personas declaradas, sin matriz o si no se lee, `null` */
  private async etiquetasParaPersonas(job: Job, t: OutputTemplate): Promise<string[] | null> {
    if (!t.requiredPeople?.length || !t.matrixBy) return null;
    // Una matriz que falta o no se lee no frena la revisión: la generación falla por su camino (`matrixDocx`)
    try {
      return await this.matrices.etiquetasDeLaElegida(job, t);
    } catch {
      console.error(`[capabase] no se pudieron leer las etiquetas de la matriz del trabajo ${job.id}`);
      return null;
    }
  }

  /** `personIssues` con las etiquetas ya leídas (`null`: ningún aviso) */
  private personIssuesFrom(job: Job, t: OutputTemplate, etiquetas: string[] | null): Issue[] {
    const personas = t.requiredPeople ?? [];
    if (!personas.length || !t.matrixBy || !etiquetas) return [];
    const values = currentValues(job);
    const presente = (key: string) => {
      const def = this.pack.fields.find((f) => f.key === key);
      return !!values[key] && (!def || isFieldActive(def, values));
    };
    return personas.filter((p) => presente(p.field) && !etiquetas.includes(p.field)).map((p) => ({ level: "error" as const, field: p.field, message: p.message }));
  }

  // ───────────────────────── proceso ─────────────────────────
  /** Inicia lectura + extracción (y la generación si la plantilla no exige revisión). No bloquea. */
  async process(s: Session, id: string): Promise<Job> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    return this.iniciarLectura(await this.getJob(s, id), s.user.email);
  }

  /**
   * El camino de día de `process`, por la cola (RF-79). Lo usa también el trabajo nocturno (#67 RF-80) para lo que pasa a
   * la cola de día a las 06:00, con `detalle` = `trabajo nocturno`. El trabajo que empieza a leerse sale de la lista «Para la noche»
   */
  private async iniciarLectura(j: Job, por: string, detalle?: string): Promise<Job> {
    if (j.status === "extrayendo" || j.status === "generando") return j;
    if (!j.files.some((f) => !f.closing)) throw new HttpError(400, "Agrega al menos un archivo");
    this.cancelled.delete(j.id);
    const job = await this.patchJob(j, (x) => {
      x.status = "extrayendo";
      x.error = undefined;
      x.progress = 2;
      x.startedAt = nowIso();
      x.steps = STEPS.map((st) => ({ ...st, status: "pendiente" }));
      delete x.noche;
    }, { by: por, action: "proceso iniciado", ...(detalle ? { detail: detalle } : {}) });
    await this.encolar("leer", job, por);
    return job;
  }

  // ───────────────────────── trabajo nocturno (#67 RF-80) ─────────────────────────
  /** `GET night`: todo rol, también con la cuenta suspendida; apagado, la lista vacía */
  async night(s: Session): Promise<EstadoTrabajoNocturno> {
    return this.noche.estado(s.org.id);
  }

  /** Lo que `PUT night` y «Ahora» exigen antes de leer el cuerpo: la cuenta activa (402), editor (403) y habilitado (404) */
  async exigirListaNoche(s: Session): Promise<void> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    await this.noche.exigirHabilitado(s.org.id);
  }

  /** `PUT night`: reemplaza la lista «Para la noche» por `jobIds`, en ese orden */
  async saveNight(s: Session, jobIds: unknown): Promise<ListaNocheGuardada> {
    await this.exigirListaNoche(s);
    return this.noche.guardar(s.org.id, s.user.id, jobIds);
  }

  /**
   * `POST night/now` («Ahora»): cada operación de la lista, en su orden, por el camino de día (`process`, que la saca de la
   * lista); la que `process` rechaza con un texto para la persona (sin archivos) queda en la lista. Devuelve lo que quedó
   */
  async nightNow(s: Session): Promise<{ cola: ItemNoche[] }> {
    await this.exigirListaNoche(s);
    for (const j of await this.noche.ordenadas(s.org.id)) {
      try {
        await this.process(s, j.id);
      } catch (e) {
        if (!(e instanceof HttpError) || e.status >= 500) throw e;
      }
    }
    return { cola: (await this.noche.estado(s.org.id)).cola };
  }

  /** `GET jobs/:id/night-preview`: los bloques de la vista previa (todo rol); sin vista previa, 404. No se descarga (RN-11) */
  async nightPreview(s: Session, id: string): Promise<DocBlock[]> {
    await this.noche.exigirHabilitado(s.org.id);
    const j = await this.getJob(s, id);
    if (!j.vistaPrevia) throw new HttpError(404, "El documento generado no existe");
    return JSON.parse((await this.storage.get(j.vistaPrevia.path)).toString("utf8")) as DocBlock[];
  }

  /**
   * Una operación de la lista, de noche: la toma si sigue marcada y libre, la lee y la valida como `process` (sin
   * generar) y le deja la vista previa dentro de su carpeta interna, nunca en la de entrega (RN-11, S6 y S8). Su resultado
   * (S3): `lista`, `con_alertas` (con avisos de validación o sin vista previa por un error para la persona, su motivo) o
   * `no_procesada` (la lectura falló, con el error de la operación). Cancelada o borrada mientras tanto, sale de la lista
   */
  private async procesarDeNoche(j: Job, noche: string, por: string): Promise<void> {
    const ref: JobRef = { id: j.id, orgId: j.orgId };
    if (!j.noche || j.status === "extrayendo" || j.status === "generando") return;
    let tomado = false;
    // la toma vuelve a mirar en el mismo `update`: otro servidor pudo tomarla entre la lectura y la escritura
    await this.patchJob(ref, (x) => {
      if (!x.noche || x.status === "extrayendo" || x.status === "generando") return;
      tomado = true;
      x.status = "extrayendo";
      x.error = undefined;
      x.progress = 2;
      x.startedAt = nowIso();
      x.steps = STEPS.map((st) => ({ ...st, status: "pendiente" }));
      x.audit.push({ at: nowIso(), by: por, action: "proceso iniciado", detail: POR_LA_NOCHE });
    });
    if (!tomado) return;
    this.cancelled.delete(j.id);
    const cerrar = async (resultado: NonNullable<Job["nocheResultado"]>, vista?: Job["vistaPrevia"]) => {
      let anterior: Job["vistaPrevia"];
      try {
        await this.jobs(j.orgId).update(j.id, (x) => {
          anterior = x.vistaPrevia;
          if (vista) x.vistaPrevia = vista;
          delete x.noche;
          x.nocheResultado = resultado;
        });
      } catch (e) {
        // borrada mientras tanto: su vista previa no queda suelta
        if (vista) await this.storage.remove(vista.path).catch(() => undefined);
        throw e;
      }
      if (vista && anterior && anterior.path !== vista.path) await this.storage.remove(anterior.path).catch(() => undefined);
    };
    try {
      await this.runExtraction(ref, por, { soloLeer: true });
    } catch (e) {
      if (e instanceof CancelError || this.cancelled.has(j.id)) {
        await this.jobs(j.orgId).update(j.id, (x) => void delete x.noche).catch(() => undefined);
        return;
      }
      await this.failJob(ref, "error_extraccion", e);
      await cerrar({ noche, estado: "no_procesada", motivo: mensajeDeFalla("error_extraccion", e) });
      return;
    }
    const job = await this.jobs(j.orgId).get(j.id);
    if (!job) return;
    let estado: EstadoNoche = job.issues.length ? "con_alertas" : "lista";
    let motivo: string | undefined;
    let vista: Job["vistaPrevia"];
    try {
      vista = await this.guardarVistaPrevia(job);
    } catch (e) {
      if (!(e instanceof UserFacingError)) console.error(`[capabase] trabajo nocturno: la vista previa de ${j.id} falló:`, e);
      estado = "con_alertas";
      motivo = mensajeDeFalla("error_generacion", e);
    }
    await cerrar({ noche, estado, ...(motivo ? { motivo } : {}) }, vista);
  }

  /** Arma y guarda la vista previa de la noche: el llenado de `generateOne`, marcado, sin versión ni entrega (S6) */
  private async guardarVistaPrevia(job: Job): Promise<NonNullable<Job["vistaPrevia"]>> {
    const t = this.template(job.templateId);
    const { data: datos, ctx } = await this.datosDeSalida(job, t);
    const data = datos as ReturnType<typeof buildTemplateData>;
    const c = await this.llenarPlantilla(job, t, data, ctx, safeFileName(t.fileName ? t.fileName(data, ctx) : `${t.name} — ${job.name}`));
    const bloques = conMarca(c.tipo === "docx" ? (c.bloques ?? (await docxToBlocks(c.docx))) : c.bloques);
    const json = JSON.stringify(bloques);
    const id = newId("vp_");
    const rel = joinRel(this.jobDir(job), "vista-previa", `${id}.json`);
    await this.storage.put(rel, Buffer.from(json));
    return { id, path: rel, createdAt: nowIso(), hash: sha256(json) };
  }

  private async step(ref: JobRef, stepId: JobStep["id"], status: JobStep["status"], progress?: number) {
    if (this.cancelled.has(ref.id)) throw new CancelError();
    // la corrida renueva su toma en cada paso; si el trabajo ya no es suyo (quitado o retomado por otro servidor), se detiene
    const t = this.trabajoEnCurso.getStore();
    if (t && t.jobId === ref.id && !(await this.cola.renovar(t.id, new Date(), t))) throw new CancelError();
    await this.jobs(ref.orgId).update(ref.id, (x) => {
      x.steps = x.steps.map((st) => (st.id === stepId ? { ...st, status } : st));
      if (progress !== undefined) x.progress = progress;
      x.updatedAt = nowIso();
    });
  }

  /**
   * #108: la lectura con IA puede hacer muchas llamadas dentro de un mismo paso; antes de cada una se mira lo mismo que en
   * `step()`: con `cancelable`, un documento cancelado o borrado se detiene, y la corrida de la cola renueva su toma (si el
   * trabajo ya no es suyo, se detiene). El cierre y el cotejo que pide una persona no se cancelan (`cancel` no los toca)
   */
  private async seguirEnCurso(jobId: string, cancelable: boolean) {
    if (cancelable && this.cancelled.has(jobId)) throw new CancelError();
    const t = this.trabajoEnCurso.getStore();
    if (t && t.jobId === jobId && !(await this.cola.renovar(t.id, new Date(), t))) throw new CancelError();
  }

  /**
   * Una corrida del trabajo `leer` de la cola: lo que falla lo decide quien la corre (`correrTrabajo`). Con `soloLeer` (la
   * noche, #67 RF-80) queda en revisión aunque la plantilla no la exija: de noche nada se genera ni se entrega (RN-11)
   */
  private async runExtraction(ref: JobRef, by: string, opciones: { soloLeer?: boolean } = {}) {
    let job = (await this.jobs(ref.orgId).get(ref.id))!;
    const t = this.template(job.templateId);
    await this.step(ref, "leer", "en_curso", 8);
    // la lectura del documento principal ignora los archivos del cierre (#66 RF-71)
    const { docs, vision, files } = await this.readAll({ ...job, files: job.files.filter((f) => !f.closing) });
    job = await this.jobs(ref.orgId).update(ref.id, (x) => {
      x.files = x.files.map((f) => files.find((nf) => nf.id === f.id) ?? f);
    });
    const readable = files.filter((f) => f.readStatus === "leido" || f.readStatus === "no_se_lee");
    if (!docs.length && !vision.length && !readable.length) throw new UserFacingError(NINGUN_ARCHIVO_LEIDO);
    await this.step(ref, "leer", "hecho", 25);

    await this.step(ref, "analizar", "en_curso", 30);
    // Snapshot de mantenedores: la operación conserva la versión con que se hizo
    const snapshots: Record<string, Record<string, string>> = {};
    for (const [cat, itemId] of Object.entries(job.selections)) {
      const item = await this.catalogItems(ref.orgId).get(itemId);
      if (item) snapshots[cat] = { ...item.data, __version: String(item.version) };
    }
    // La fila elegida (RF-61) entra a la copia como "<campo rows>.<columna>": la primera que coincide
    for (const [clave, valor] of Object.entries(job.selectionRows ?? {})) {
      const [cat, campo] = [clave.slice(0, clave.indexOf(".")), clave.slice(clave.indexOf(".") + 1)];
      const primera = this.pack.catalogs?.find((c) => c.id === cat)?.fields.find((x) => x.key === campo)?.columns?.[0];
      if (!snapshots[cat] || !primera) continue;
      const fila = (listFrom(snapshots[cat][campo]) as Array<Record<string, unknown>>).find((r) => r && r[primera.key] === valor);
      for (const [col, v] of Object.entries(fila ?? {})) if (typeof v === "string") snapshots[cat][`${campo}.${col}`] = v;
    }
    job = await this.jobs(ref.orgId).update(ref.id, (x) => void (x.selectionSnapshots = snapshots));
    const fields = templateFields(this.pack, t);
    const extracted: { fields: Record<string, FieldState>; classification?: Record<string, string> } = fields.length ? await this.extractFields(job, fields, docs, vision) : { fields: {} };
    // los campos propios del cierre (#66 RF-71) no son del documento principal: volver a leerlo no los borra
    const closingKeys = this.closingFields(t).map((f) => f.key);
    job = await this.jobs(ref.orgId).update(ref.id, (x) => {
      const kept = Object.fromEntries(closingKeys.filter((k) => x.fields[k]).map((k) => [k, x.fields[k]]));
      x.fields = { ...kept, ...(extracted.fields ?? {}) };
      if (extracted.classification) {
        // un tipo que eligió una persona no lo cambia la IA (RF-63 · b)
        x.files = x.files.map((f) => (extracted.classification![f.name] && !f.documentTypeManual ? { ...f, documentType: extracted.classification![f.name] } : f));
      }
    });
    // Cruces entre documentos con el tipo final de cada archivo (RF-64 · S8), siempre con el lector local
    const tipos = new Map(job.files.map((f) => [f.id, f.documentType]));
    job = await this.jobs(ref.orgId).update(ref.id, (x) => this.applyCrossCheck(x, fields, docs.map((d) => ({ ...d, documentType: tipos.get(d.fileId) }))));
    const ctx = await this.renderContext(job);
    // tarea #95: lo que la matriz vigente no usa no da «Falta …» ni pide confirmación por estar vacío
    const unused = await this.unusedFields(job, t);
    const issues = [...validate(job, fields, this.pack.validations ?? [], ctx, unused ?? []), ...(await this.personIssues(job, t))];
    // la lectura recién calculó las confirmaciones como si la matriz usara todo: no hay «antes»
    job = await this.jobs(ref.orgId).update(ref.id, (x) => {
      x.issues = issues;
      aplicarSinUso(x, fields, unused, []);
    });
    await this.step(ref, "analizar", "hecho", 50);

    const needsReview = t.review === "required" && fields.length > 0;
    if (needsReview || opciones.soloLeer) {
      await this.patchJob(ref, (x) => {
        x.status = "pendiente_revision";
        x.progress = 50;
      }, { by: "sistema", action: "datos leídos", detail: `${Object.keys(job.fields).length} datos, ${issues.length} avisos` });
      return;
    }
    await this.patchJob(ref, (x) => void (x.status = "generando"));
    await this.runGeneration(ref, by, false);
  }

  private async extractFields(job: Job, fields: FieldDef[], docs: SourceDoc[], vision: VisionDoc[]): Promise<{ fields: Record<string, FieldState>; classification?: Record<string, string> }> {
    const result: Record<string, FieldState> = {};
    let classification: Record<string, string> | undefined;
    let aiValues: Record<string, AiValue> | null = null;
    let aiNote: string | undefined;
    // #108: los datos de un grupo que agotó sus intentos salen del lector local, con el aviso
    let localKeys = new Set<string>();
    const localNote = "La lectura con IA falló; se usó el lector local. Revisa con más cuidado.";
    // Con `readIfMissing` (RF-61) el campo también se lee: si el mantenedor no lo trae, vale lo leído
    // Un campo `manual` lo escribe la persona: no se envía a leer
    const toExtract = fields.filter((f) => !f.manual && (!f.fromCatalog || f.fromCatalog.readIfMissing));
    if (this.gateway.configured && toExtract.length && (docs.length || vision.length)) {
      const ask = (subset: FieldDef[]) =>
        this.gateway.chat(
          extractionMessages({ fields: subset, docs, vision, documentTypes: this.pack.documentTypes, domainInstructions: this.pack.extractionInstructions }),
          { json: true, level: job.params.level },
        );
      try {
        const parsed = parseJsonLoose<{ fields?: typeof aiValues; classification?: Record<string, string> }>(await ask(toExtract));
        aiValues = parsed.fields ?? {};
        classification = parsed.classification;
      } catch (e) {
        if (e instanceof TruncatedResponseError) {
          // #108: la respuesta llegó cortada; se conserva lo completo y se pide solo lo que falta, por grupos
          const byKey = new Map(toExtract.map((f) => [f.key, f]));
          // la lectura del cierre no se cancela (como en `correrTrabajo`): ahí solo cuenta la toma de la cola
          const t = this.trabajoEnCurso.getStore();
          const cancelable = !(t && t.jobId === job.id && esCierre(t.tipo));
          const read = await readInGroups({
            keys: toExtract.map((f) => f.key),
            partial: e.partial,
            ask: (keys) => ask(keys.map((k) => byKey.get(k)!)),
            beforeAsk: () => this.seguirEnCurso(job.id, cancelable),
          });
          aiValues = read.values;
          classification = read.classification;
          localKeys = new Set(read.local);
        } else aiNote = localNote;
      }
    }
    const snapshots = job.selectionSnapshots ?? {};
    const prev = job.fields;
    // #67 RF-82: las equivalencias aceptadas de la empresa, solo con un pack que las declara
    const aceptadas = this.pack.equivalences ? await this.equivalencias(job.orgId).find({ status: "aceptada" }) : [];
    for (const f of fields) {
      // Un campo `manual` no recibe estado leído: conserva el que la persona dejó, si hay
      if (f.manual) {
        if (prev[f.key]) result[f.key] = { ...prev[f.key] };
        continue;
      }
      let state: FieldState = { value: null, origin: "heuristic", confidence: 0, requiresConfirmation: false, confirmed: false, history: [] };
      // `field` con varias claves: la primera que tenga valor en el ítem elegido (la fila y, si falta, el ítem)
      const delMantenedor = f.fromCatalog ? ([] as string[]).concat(f.fromCatalog.field).map((k) => snapshots[f.fromCatalog!.catalog]?.[k]).find((v) => !!v) : undefined;
      if (f.fromCatalog && (delMantenedor || !f.fromCatalog.readIfMissing)) {
        if (delMantenedor) state = { ...state, value: normalizeValue(f, delMantenedor), origin: "catalog", confidence: 1, sourceName: `Mantenedor: ${this.catalogDef(f.fromCatalog.catalog).singular}` };
      } else if (aiValues && !localKeys.has(f.key)) {
        const a = aiValues[f.key];
        const v = a ? normalizeValue(f, a.value) : null;
        const src = a?.source ? docs.find((d) => d.name === a.source) : undefined;
        // Verificación anti-invención: la cita debe existir en el documento
        let conf = Math.max(0, Math.min(1, Number(a?.confidence ?? 0.5)));
        if (v && a?.quote && src && !normalizeText(src.text).includes(normalizeText(a.quote).slice(0, 40))) conf = Math.min(conf, 0.5);
        // Un dato leído de una imagen (o de un escaneado) no está entre los documentos con texto: su archivo se busca por nombre (RF-65)
        const fileId = src?.fileId ?? (a?.source ? job.files.find((x) => x.name === a.source)?.id : undefined);
        state = { ...state, value: v, origin: "ai", confidence: v ? conf : 0, sourceFileId: fileId, sourceName: src?.name ?? a?.source ?? undefined, quote: a?.quote ?? undefined, note: a?.note ?? undefined };
      } else {
        // los rótulos de los demás campos de la plantilla no son dato de este (tarea #94)
        const found = findField(f, docs, fields);
        if (found) state = { ...state, value: found.value, origin: "heuristic", confidence: found.confidence, sourceFileId: found.fileId, sourceName: found.fileName, quote: found.quote };
      }
      if (state.value === null && f.defaultValue !== undefined) state = { ...state, value: f.defaultValue, origin: "default", confidence: 0.6 };
      // Correcciones previas del usuario prevalecen
      const p = prev[f.key];
      if (p && p.origin === "user") state = { ...p };
      const fieldNote = aiNote ?? (localKeys.has(f.key) ? localNote : undefined);
      if (fieldNote && state.origin !== "user" && state.origin !== "catalog") state.note = state.note ?? fieldNote;
      if ((state.origin === "ai" || state.origin === "heuristic") && state.value !== null) this.provenance(f, state, docs, job.files, fields);
      // #67 RF-82 · S8: después de la cita y el nivel de lo leído, y antes de las validaciones y los cruces
      if (aceptadas.length && eligibleField(this.pack, f)) state = applyEquivalence(state, f.key, aceptadas);
      result[f.key] = state;
    }
    const values = Object.fromEntries(Object.entries(result).map(([k, v]) => [k, v.value]));
    for (const f of fields) {
      const st = result[f.key];
      if (!st) continue;
      const active = isFieldActive(f, values);
      // Un dato leído de nivel bajo pide confirmación aunque su confianza sea 0,7 o más (RF-65 · P2)
      const dudoso = st.origin !== "user" && st.origin !== "catalog" && (st.confidence < 0.7 || st.level === "bajo");
      // #93 · S2: un texto leído o del mantenedor que se pasa de su máximo queda entero, con su aviso y por confirmar
      const largo = st.origin !== "user" ? overLength(f, st.value) : null;
      if (largo) st.note = st.note ? `${tooLongReadNote(largo)} ${st.note}` : tooLongReadNote(largo);
      st.requiresConfirmation = active && !vacioOpcional(f, st.value) && (!!f.humanReview || dudoso || !!largo || (!!f.required && !st.value));
      const p = prev[f.key];
      st.confirmed = st.origin === "user" ? !!p?.confirmed : !!(p?.confirmed && p.value === st.value);
    }
    return { fields: result, classification };
  }

  /**
   * Página y nivel de un dato leído (RF-65), con reglas fijas y sin IA. Cita literal: la cita está en el texto de su
   * documento. Formato válido: `validFormat`. Acuerdo: ningún otro documento da, con el lector local, otro valor (las
   * lecturas débiles, confianza < 0,5, no cuentan: igual que en los cruces de RF-64). Una imagen es su página 1.
   * `fields` son los campos de la plantilla: el rótulo de otro campo no cuenta como desacuerdo (tarea #94).
   */
  private provenance(f: FieldDef, st: FieldState, docs: SourceDoc[], files: StoredFile[], fields: FieldDef[]) {
    const doc = st.sourceFileId ? docs.find((d) => d.fileId === st.sourceFileId) : undefined;
    const file = st.sourceFileId ? files.find((x) => x.id === st.sourceFileId) : undefined;
    const imagen = !doc && !!file && isImageName(file.name);
    const page = doc ? pageOf(doc.text, st.quote) : imagen ? 1 : undefined;
    if (page !== undefined) st.page = page;
    const agreement = docs.every((d) => {
      if (d.fileId === st.sourceFileId) return true;
      const r = findField(f, [d], fields);
      return !r?.value || r.confidence < CONFIANZA_MINIMA_DE_LECTURA || sameReadValue(f, r.value, st.value!);
    });
    st.level = readingLevel({ literal: !!doc && quoteInText(doc.text, st.quote), validFormat: validFormat(f, st.value), agreement });
  }

  /** Correcciones y confirmaciones de la revisión humana (cada cambio queda versionado) */
  async reviewFields(s: Session, id: string, changes: Record<string, { value?: string | null; confirmed?: boolean }>): Promise<Job> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    if (!["pendiente_revision", "generada", "error_generacion", "aprobada"].includes(j.status)) throw new HttpError(409, "Este documento no está en revisión");
    const t = this.template(j.templateId);
    const defs = new Map(templateFields(this.pack, t).map((f) => [f.key, f]));
    // #66 RF-71: con salida principal, también las claves propias del cierre; solas no cambian `job.status`
    const closingDefs = new Map((this.hasMainOutput(j) ? this.closingFields(t) : []).map((f) => [f.key, f]));
    const keys = Object.keys(changes);
    const toClosing = keys.some((k) => closingDefs.has(k));
    const onlyClosing = toClosing && !keys.some((k) => defs.has(k));
    // #93 · S1: un texto escrito que se pasa de su máximo no guarda nada de la petición (nombra el primero, en su orden)
    for (const [key, ch] of Object.entries(changes)) {
      const def = defs.get(key) ?? closingDefs.get(key);
      if (!def || ch.value === undefined || ch.value === null || ch.value === "") continue;
      const nv = normalizeValue(def, ch.value) ?? ch.value;
      const largo = nv !== j.fields[key]?.value ? overLength(def, nv) : null;
      if (largo) throw new HttpError(400, tooLongMessage(def.label, largo));
    }
    // #67 RF-82: los cambios de un valor leído que cuentan para una equivalencia (S2)
    let contados: Array<{ field: string; from: string; to: string }> = [];
    let job = await this.patchJob(j, (x) => {
      contados = [];
      for (const [key, ch] of Object.entries(changes)) {
        const def = defs.get(key) ?? closingDefs.get(key);
        if (!def) continue;
        const cur = x.fields[key] ?? { value: null, origin: "user", confidence: 1, requiresConfirmation: !!def.humanReview, confirmed: false, history: [] };
        if (ch.value !== undefined) {
          const nv = ch.value === null || ch.value === "" ? null : normalizeValue(def, ch.value) ?? ch.value;
          const cuenta = countedChange(this.pack, def, cur, nv);
          if (cuenta) contados.push({ field: key, ...cuenta });
          if (nv !== cur.value) {
            cur.history.push({ at: nowIso(), by: s.user.email, from: cur.value, to: nv });
            // #93 · S2: el aviso de texto largo era del valor leído; el resto de la nota se conserva
            const largoPrevio = cur.note ? overLength(def, cur.value) : null;
            if (largoPrevio && cur.note) cur.note = cur.note.replace(tooLongReadNote(largoPrevio), "").trim() || undefined;
            cur.value = nv;
            cur.origin = "user";
            cur.confidence = 1;
            cur.confirmed = true;
            cur.confirmedBy = s.user.email;
          }
        }
        if (ch.confirmed !== undefined) {
          cur.confirmed = ch.confirmed;
          cur.confirmedBy = ch.confirmed ? s.user.email : undefined;
        }
        x.fields[key] = cur;
      }
      if (!onlyClosing && (x.status === "generada" || x.status === "error_generacion")) x.status = "pendiente_revision";
      if (toClosing && t.closing) {
        x.closing ??= { templateId: t.closing.templateId, status: "borrador", issues: [] };
        if (x.closing.status === "generada" || x.closing.status === "error_generacion") x.closing.status = "pendiente_revision";
      }
    }, { by: s.user.email, action: "revisión", detail: Object.keys(changes).join(", ") });
    for (const c of contados) await this.countCorrection(s, j.id, c);
    // Con los valores nuevos cambian los dueños de los documentos y las diferencias; guardar un valor la elige (RF-64)
    const elegidos = Object.keys(changes).filter((k) => defs.has(k) && changes[k]?.value !== undefined);
    job = await this.refreshCrossChecks(job, { keys: elegidos, by: s.user.email });
    // Recalcular campos condicionales y validaciones
    const values = currentValues(job);
    const ctx = await this.renderContext(job);
    const fields = templateFields(this.pack, t);
    // tarea #95: con la matriz vigente de este momento
    const unused = await this.unusedFields(job, t);
    const issues = [...validate(job, fields, this.pack.validations ?? [], ctx, unused ?? []), ...(await this.personIssues(job, t))];
    const closingIssues = job.closing ? await this.closingIssues(job, job.closing.status !== "borrador" && job.closing.status !== "documentos_cargados") : undefined;
    job = await this.jobs(j.orgId).update(j.id, (x) => {
      x.issues = issues;
      if (x.closing && closingIssues) x.closing.issues = closingIssues;
      for (const f of [...fields, ...closingDefs.values()]) {
        const st = x.fields[f.key];
        if (!st) continue;
        const active = isFieldActive(f, values);
        if (!active) st.requiresConfirmation = false;
        else if (!vacioOpcional(f, st.value) && (f.humanReview || (isRequiredFor(f, unused ?? []) && !st.value))) st.requiresConfirmation = true;
      }
      aplicarSinUso(x, fields, unused);
    });
    return job;
  }

  // ───────────────────────── correcciones que se repiten (#67 RF-82) ─────────────────────────
  /**
   * Suma el trabajo al registro de la persona, campo, valor leído y valor nuevo (sin repetir); con el umbral, la propuesta.
   * Un error queda en el log: la corrección ya se guardó y su respuesta no cambia
   */
  private async countCorrection(s: Session, jobId: string, c: { field: string; from: string; to: string }) {
    const col = this.equivalencias(s.org.id);
    const at = nowIso();
    const id = equivalenceId({ orgId: s.org.id, userId: s.user.id, ...c });
    try {
      if (await col.get(id)) await col.update(id, (r) => addJob(r, jobId, at));
      else await col.insert(newRecord({ orgId: s.org.id, userId: s.user.id, ...c, jobId, at }));
    } catch (e) {
      console.error(`[capabase] la corrección repetida no se contó en ${jobId}: ${e instanceof Error ? e.message : "error inesperado"}`);
    }
  }

  /** El rótulo del campo del pack; sin el campo, su clave */
  private fieldLabel(key: string): string {
    return this.pack.fields.find((f) => f.key === key)?.label ?? key;
  }

  /**
   * `GET equivalences`: las propuestas de la persona de la sesión cuyo campo sigue elegible y sin una aceptada igual de la
   * empresa (S6); todo rol (el lector no corrige, así que no tiene)
   */
  async equivalenceProposals(s: Session): Promise<{ proposals: EquivalenceProposal[] }> {
    if (!this.pack.equivalences) return { proposals: [] };
    const todas = await this.equivalencias(s.org.id).find();
    const aceptadas = todas.filter((r) => r.status === "aceptada");
    const defs = new Map(this.pack.fields.map((f) => [f.key, f]));
    const proposals = todas
      .filter((r) => r.status === "propuesta" && r.userId === s.user.id && eligibleField(this.pack, defs.get(r.field)) && !aceptadas.some((a) => sameEquivalence(a, r)))
      .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
      .map((r) => publicEquivalence(r, this.fieldLabel(r.field)));
    return { proposals };
  }

  /** La propuesta de la persona de la sesión: cuenta activa y rol editor antes de buscarla (RO-118); otra persona o empresa, 404 */
  private async ownProposal(s: Session, id: string): Promise<FieldEquivalence> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const r = await this.equivalencias(s.org.id).get(id);
    if (!r || r.userId !== s.user.id) throw new HttpError(404, NO_ENCONTRADO);
    if (r.status !== "propuesta") throw new HttpError(409, PROPUESTA_YA_RESPONDIDA);
    return r;
  }

  /**
   * `POST equivalences/:id/accept`: la deja `aceptada` y, si la empresa tenía otra aceptada del mismo campo y valor leído,
   * esa queda `descartada` (una por campo y valor leído, S6). Una línea en la bitácora de la empresa, sin valores
   */
  async acceptEquivalence(s: Session, id: string): Promise<{ id: string; status: "aceptada" }> {
    const r = await this.ownProposal(s, id);
    const col = this.equivalencias(s.org.id);
    const at = nowIso();
    for (const otra of await col.find({ status: "aceptada" })) {
      if (otra.id !== r.id && otra.field === r.field && otra.from === r.from) {
        await col.update(otra.id, (x) => ({ ...x, status: "descartada", decidedBy: s.user.email, decidedAt: at, updatedAt: at }));
      }
    }
    await col.update(r.id, (x) => ({ ...x, status: "aceptada", decidedBy: s.user.email, decidedAt: at, updatedAt: at }));
    await this.logOrg(s.org.id, s.user.email, ACCION_EQUIVALENCIA_GUARDADA, this.fieldLabel(r.field));
    return { id: r.id, status: "aceptada" };
  }

  /** `POST equivalences/:id/dismiss`: la deja `descartada` (no se vuelve a proponer); una línea en la bitácora, sin valores */
  async dismissEquivalence(s: Session, id: string): Promise<{ id: string; status: "descartada" }> {
    const r = await this.ownProposal(s, id);
    const at = nowIso();
    await this.equivalencias(s.org.id).update(r.id, (x) => ({ ...x, status: "descartada", decidedBy: s.user.email, decidedAt: at, updatedAt: at }));
    await this.logOrg(s.org.id, s.user.email, ACCION_EQUIVALENCIA_DESCARTADA, this.fieldLabel(r.field));
    return { id: r.id, status: "descartada" };
  }

  /** `GET equivalences/accepted`: todas las aceptadas de la empresa, las haya aceptado quien sea; todo rol */
  async savedEquivalences(s: Session): Promise<{ equivalences: SavedEquivalence[] }> {
    const aceptadas = await this.equivalencias(s.org.id).find({ status: "aceptada" });
    const equivalences = aceptadas
      .sort((a, b) => this.fieldLabel(a.field).localeCompare(this.fieldLabel(b.field), "es") || a.from.localeCompare(b.from, "es"))
      .map((r) => publicEquivalence(r, this.fieldLabel(r.field)));
    return { equivalences };
  }

  /**
   * `DELETE equivalences/:id`: cuenta activa y rol editor antes de buscar (RO-118). Borra la aceptada de la empresa (no
   * toca los trabajos ya leídos); una que no existe o no está aceptada, 404. Una línea en la bitácora, sin valores
   */
  async removeEquivalence(s: Session, id: string): Promise<void> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const col = this.equivalencias(s.org.id);
    const r = await col.get(id);
    if (!r || r.status !== "aceptada") throw new HttpError(404, NO_ENCONTRADO);
    await col.remove(r.id);
    await this.logOrg(s.org.id, s.user.email, ACCION_EQUIVALENCIA_QUITADA, this.fieldLabel(r.field));
  }

  // ───────────────────────── cierre del trabajo (#66 RF-71) ─────────────────────────
  /** Campos de la plantilla de cierre que la plantilla principal no tiene; sin cierre declarado, ninguno */
  private closingFields(t: OutputTemplate): FieldDef[] {
    if (!t.closing) return [];
    const own = new Set(t.fields ?? []);
    return templateFields(this.pack, this.template(t.closing.templateId)).filter((f) => !own.has(f.key));
  }

  /** El trabajo tiene al menos una salida de su propia plantilla */
  private hasMainOutput(j: Job): boolean {
    return j.outputs.some((o) => o.templateId === j.templateId);
  }

  /**
   * Avisos del cierre: los de sus campos propios y las validaciones que nombran la plantilla de cierre. Sin `complete`
   * (antes de leer los archivos del cierre), solo los de un dato que una persona ya escribió: lo que falta se avisa
   * después de leerlos
   */
  private async closingIssues(job: Job, complete: boolean): Promise<Job["issues"]> {
    const t = this.template(job.templateId);
    if (!t.closing) return [];
    const closingId = t.closing.templateId;
    const rules = (this.pack.validations ?? []).filter((r) => r.templates?.includes(closingId));
    const ctx = await this.renderContext(job);
    const issues = validate({ ...job, templateId: closingId, crossChecks: [], files: [] }, this.closingFields(t), rules, ctx);
    if (complete) return issues;
    const values = currentValues(job);
    return issues.filter((i) => i.field && values[i.field] !== null && values[i.field] !== undefined && values[i.field] !== "");
  }

  /** La plantilla declara cierre (409 si no) y el documento principal está generado y sin correcciones pendientes (409 si no) */
  private closingOf(j: Job): ClosingDef {
    const def = this.template(j.templateId).closing;
    if (!def) throw new HttpError(409, "Este trabajo no tiene cierre.");
    if (j.status !== "generada" || !this.hasMainOutput(j)) throw new HttpError(409, DOCUMENTO_SIN_GENERAR);
    return def;
  }

  /** `POST jobs/:id/closing/files`: los archivos del cierre quedan en el mismo trabajo, marcados con `closing: true` */
  async addClosingFiles(s: Session, id: string, files: Array<{ name: string; data: Buffer }>): Promise<{ job: Job; rejected: Array<{ name: string; reason: string }> }> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    const def = this.closingOf(j);
    if (j.closing?.status === "extrayendo" || j.closing?.status === "generando") throw new HttpError(409, "Espera a que termine el proceso en curso");
    const { added, rejected, fallasCarpeta } = await this.acceptUploads(j, files);
    if (!added.length) return { job: j, rejected };
    const job = await this.patchJob(j, (x) => {
      x.files.push(...added.map((f) => ({ ...f, closing: true })));
      x.audit.push(...Capabase.filasFallaCarpeta(s.user.email, fallasCarpeta));
      x.closing ??= { templateId: def.templateId, status: "borrador", issues: [] };
      if (x.closing.status === "borrador") x.closing.status = "documentos_cargados";
    }, { by: s.user.email, action: "archivos del cierre agregados", detail: added.map((a) => a.name).join(", ") });
    return { job, rejected };
  }

  /** `POST jobs/:id/closing/process`: lee solo los archivos del cierre y solo sus campos propios. No bloquea */
  async processClosing(s: Session, id: string): Promise<Job> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    const def = this.closingOf(j);
    if (j.closing?.status === "extrayendo" || j.closing?.status === "generando") return j;
    if (!j.files.some((f) => f.closing)) throw new HttpError(400, "Agrega al menos un archivo");
    const job = await this.patchJob(j, (x) => {
      x.closing ??= { templateId: def.templateId, status: "borrador", issues: [] };
      x.closing.status = "extrayendo";
      x.closing.startedAt = nowIso();
      delete x.closing.error;
    }, { by: s.user.email, action: "lectura del cierre iniciada" });
    await this.encolar("leer_cierre", job, s.user.email);
    return job;
  }

  /**
   * Lee los archivos del cierre y escribe sus campos propios como la lectura principal (sin `patchJob`: un campo leído
   * no es un hecho de etapa); los compartidos conservan su valor aprobado. Corre el cotejo del cierre con cada archivo
   */
  private async runClosingExtraction(ref: JobRef) {
    let job = (await this.jobs(ref.orgId).get(ref.id))!;
    const t = this.template(job.templateId);
    const def = t.closing!;
    const own = this.closingFields(t);
    const { docs, vision, files } = await this.readAll({ ...job, files: job.files.filter((f) => f.closing) });
    job = await this.jobs(ref.orgId).update(ref.id, (x) => {
      x.files = x.files.map((f) => files.find((nf) => nf.id === f.id) ?? f);
    });
    const readable = files.filter((f) => f.readStatus === "leido" || f.readStatus === "no_se_lee");
    if (!docs.length && !vision.length && !readable.length) throw new UserFacingError(NINGUN_ARCHIVO_LEIDO);
    const extracted: { fields: Record<string, FieldState> } = own.length ? await this.extractFields(job, own, docs, vision) : { fields: {} };
    // un dato opcional del cierre que los archivos no traen lo completa la persona si quiere: no pide confirmación
    for (const f of own) {
      const st = extracted.fields[f.key];
      if (st && st.origin !== "user" && st.value === null && !f.required && !f.humanReview) st.requiresConfirmation = false;
    }
    // lo que una persona guardó mientras se leía (`reviewFields`) prevalece sobre lo leído
    job = await this.jobs(ref.orgId).update(ref.id, (x) => {
      for (const f of own) if (extracted.fields[f.key] && x.fields[f.key]?.origin !== "user") x.fields[f.key] = extracted.fields[f.key];
    });
    const cfg = def.compare ? (this.pack.compare ?? []).find((c) => c.id === def.compare) : undefined;
    const results: CompareResult[] = [];
    if (cfg && Object.keys(job.fields).length) {
      for (const d of docs) results.push(await this.compareRead(job, cfg, d.name, { text: d.text, tables: d.tables }, []));
    }
    const issues = await this.closingIssues(job, true);
    await this.patchJob(ref, (x) => {
      x.comparisons.push(...results);
      for (const r of results) x.audit.push({ at: nowIso(), by: STAGE_BY_SYSTEM, action: "cotejo", detail: `${cfg!.name}: ${r.allMatch ? "todo calza" : `${r.items.filter((i) => i.status !== "match").length} diferencias`}` });
      if (!x.closing) return;
      x.closing.status = "pendiente_revision";
      x.closing.issues = issues;
    }, { by: STAGE_BY_SYSTEM, action: "cierre leído", detail: `${Object.keys(extracted.fields).length} datos, ${issues.length} avisos` });
  }

  /**
   * Lo que falta para aprobar el cierre: sus campos propios sin confirmar y los errores de todas sus validaciones (también
   * lo que falta, aunque sus archivos no se hayan leído)
   */
  private async pendingClosing(job: Job): Promise<{ unconfirmed: string[]; errors: string[] }> {
    const own = this.closingFields(this.template(job.templateId));
    const values = currentValues(job);
    const unconfirmed = own.filter((f) => isFieldActive(f, values) && job.fields[f.key]?.requiresConfirmation && !job.fields[f.key]?.confirmed).map((f) => f.label);
    const errors = (await this.closingIssues(job, true)).filter((i) => i.level === "error").map((i) => i.message);
    return { unconfirmed, errors };
  }

  /** `POST jobs/:id/closing/approve`: con todo confirmado y sin errores, genera la salida del cierre. No bloquea */
  async approveClosing(s: Session, id: string): Promise<Job> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    const def = this.closingOf(j);
    if (j.closing?.status === "extrayendo" || j.closing?.status === "generando") return j;
    const pend = await this.pendingClosing(j);
    if (pend.unconfirmed.length || pend.errors.length) {
      throw revisionIncompleta(pend);
    }
    const job = await this.patchJob(j, (x) => {
      x.closing ??= { templateId: def.templateId, status: "borrador", issues: [] };
      x.closing.status = "generando";
      delete x.closing.error;
    }, { by: s.user.email, action: "cierre aprobado", detail: "Datos aprobados para generar" });
    await this.encolar("generar_cierre", job, s.user.email);
    return job;
  }

  /**
   * Genera la salida del cierre con todos los datos del trabajo. Quita de la carpeta de entrega la copia del acompañante
   * que reemplaza, solo si sus bytes son los que dejó la app, y lo marca `replacedBy`: las salidas anteriores siguen en
   * `job.outputs`. Una falla deja el cierre en `error_generacion` sin tocar el documento principal
   */
  private async runClosingGeneration(ref: JobRef, by: string) {
    const job = (await this.jobs(ref.orgId).get(ref.id))!;
    const def = this.template(job.templateId).closing!;
    const out = await this.generateOne(job, this.template(def.templateId));
    try {
      const replaced = def.replaces ? job.outputs.filter((o) => o.templateId === def.replaces && !o.replacedBy) : [];
      const notas = new Set<string>();
      for (const o of replaced) {
        const nota = await this.removeDeliveredCopy(job, o);
        if (nota) notas.add(nota);
      }
      const note = [...notas].join("");
      await this.patchJob(ref, (x) => {
        x.outputs = x.outputs.map((o) => (replaced.some((r) => r.id === o.id) ? { ...o, replacedBy: out.id } : o));
        x.outputs.push(out);
        x.audit.push(...Capabase.filasFallaSalidas([out]));
        if (!x.closing) return;
        x.closing.status = "generada";
        x.closing.finishedAt = nowIso();
        delete x.closing.error;
      }, { by, action: "cierre generado", detail: `${out.name} (v${out.version})${note}` });
    } catch (e) {
      await this.quitarEntregasDeCorrida(job, [out]);
      throw e;
    }
  }

  /**
   * Quita de la carpeta de entrega la copia de una salida si sigue igual a la que dejó la app (o si ya no está). Devuelve
   * la nota de la línea `cierre generado` si la dejó donde estaba (cambiada fuera de la app), o `""`. #67 RF-77 · P2: la
   * entregada fuera se borra por su id solo si sigue sin cambios y la carpeta sigue conectada; si no, la nota dice dónde
   * quedó y por qué
   */
  private async removeDeliveredCopy(job: Job, o: GeneratedOutput): Promise<string> {
    const modificado = " · El borrador de la carpeta se modificó fuera de la app y se dejó donde estaba.";
    if (o.deliveredIn && o.deliveredItem) {
      const dejado = (motivo: MotivoDejado) => ` · El borrador de la carpeta se dejó en ${NOMBRE_PROVEEDOR[o.deliveredIn!]}. Motivo: ${motivo}.`;
      const destino = await this.carpetas.paraBorrar(job.orgId, o.deliveredIn);
      if ("motivo" in destino) return dejado(destino.motivo);
      try {
        return (await destino.carpeta.borrar!(o.deliveredItem)) === "cambiado" ? modificado : "";
      } catch (e) {
        if (!(e instanceof AccesoVencidoCarpeta)) return dejado("el proveedor no respondió");
        await this.carpetas.vencer(destino.conexion);
        return dejado("acceso a la carpeta vencido");
      }
    }
    if (!o.deliveredTo) return "";
    const rel = joinRel(this.orgFolderRoot(job.orgId), o.deliveredTo);
    if (!(await this.storage.exists(rel))) return "";
    const copy = await this.storage.get(rel);
    const original = o.format === "docx" ? await this.storage.get(o.path) : await blocksToDocx(await this.outputBlocks(job, o), { title: o.name });
    if (!copy.equals(original)) return modificado;
    await this.storage.remove(rel);
    return "";
  }

  /** Las líneas de bitácora de las salidas que no llegaron a la carpeta (#67 RF-76 · C1) */
  private static filasFallaSalidas(outputs: GeneratedOutput[]): AuditEvent[] {
    return outputs.filter((o) => o.folderError).map((o) => ({ at: nowIso(), by: STAGE_BY_SYSTEM, action: NO_SE_PUDO_CARPETA, detail: `${o.name}: ${o.folderError!.reason}` }));
  }

  private async failClosing(ref: JobRef, status: "error_extraccion" | "error_generacion", e: unknown) {
    const message = mensajeDeFalla(status, e);
    if (!(e instanceof UserFacingError)) console.error(`[capabase] cierre ${status} en ${ref.id}:`, e);
    // la bitácora la pinta la pantalla: lleva el mensaje saneado; el error crudo queda solo en el log
    await this.patchJob(ref, (x) => {
      if (!x.closing) return;
      x.closing.status = status;
      x.closing.error = message;
    }, { by: STAGE_BY_SYSTEM, action: status === "error_extraccion" ? "cierre no leído" : "cierre no generado", detail: message }).catch(() => undefined);
  }

  pendingApproval(job: Job): { unconfirmed: string[]; errors: string[] } {
    const t = this.template(job.templateId);
    const fields = templateFields(this.pack, t);
    const values = currentValues(job);
    const unconfirmed = fields.filter((f) => isFieldActive(f, values) && job.fields[f.key]?.requiresConfirmation && !job.fields[f.key]?.confirmed).map((f) => f.label);
    const errors = job.issues.filter((i) => i.level === "error").map((i) => i.message);
    return { unconfirmed, errors };
  }

  /** Aprobar y generar: exige todas las confirmaciones y ningún error */
  async approve(s: Session, id: string): Promise<Job> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    if (j.status === "generando" || j.status === "extrayendo") return j;
    const t = this.template(j.templateId);
    if (t.review === "required" && !["pendiente_revision", "error_generacion", "generada", "aprobada"].includes(j.status)) throw new HttpError(409, "Primero hay que leer y revisar los datos");
    // #93 · #95: las personas, los obligatorios y lo que la matriz no usa se comparan con la matriz vigente de este
    // momento; lo guardado antes no cuenta. Sin `matrixBy`, la regla es la de hoy
    const v = t.matrixBy ? await this.vistaMatriz(j, t) : null;
    const conMatriz = structuredClone(j);
    if (v) this.aplicarMatriz(conMatriz, t, v);
    const pend = this.pendingApproval(conMatriz);
    if (pend.unconfirmed.length || pend.errors.length) {
      if (v) await this.jobs(j.orgId).update(j.id, (x) => this.aplicarMatriz(x, t, v));
      throw revisionIncompleta(pend);
    }
    this.cancelled.delete(j.id);
    // #67 RF-80: la generación sale de los datos aprobados; la vista previa de la noche se borra con su archivo
    const previa = j.vistaPrevia;
    const job = await this.patchJob(j, (x) => {
      if (v) this.aplicarMatriz(x, t, v);
      x.status = "generando";
      x.error = undefined;
      x.progress = Math.max(x.progress, 55);
      delete x.vistaPrevia;
    }, { by: s.user.email, action: "aprobado", detail: "Datos aprobados para generar" });
    if (previa) await this.storage.remove(previa.path).catch(() => undefined);
    await this.encolar("generar", job, s.user.email);
    return job;
  }

  /** Nueva versión: con plantilla fija se vuelve a generar desde los datos; con dinámica, con nuevos parámetros */
  async regenerate(s: Session, id: string, params?: JobParams): Promise<Job> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    const t = this.template(j.templateId);
    if (params && t.mode === "fixed" && params.instructions) throw new HttpError(400, "Las plantillas fijas no aceptan instrucciones de redacción: corrige los datos y vuelve a generar");
    // como en approve: un documento en curso no se vuelve a encolar (un trabajo en curso a la vez)
    if (j.status === "generando" || j.status === "extrayendo") return j;
    if (params) await this.patchJob(j, (x) => void (x.params = { ...x.params, ...params }));
    if (t.review === "required") return this.approve(s, id);
    if (!j.fields || !Object.keys(j.fields).length || j.status === "borrador" || j.status === "documentos_cargados" || j.status === "error_extraccion") return this.process(s, id);
    this.cancelled.delete(j.id);
    const job = await this.patchJob(j, (x) => {
      x.status = "generando";
      x.error = undefined;
      x.progress = 50;
      x.steps = x.steps.map((st) => (st.id === "redactar" || st.id === "formato" ? { ...st, status: "pendiente" } : { ...st, status: "hecho" }));
    }, { by: s.user.email, action: "nueva versión solicitada" });
    await this.encolar("generar", job, s.user.email);
    return job;
  }

  async cancel(s: Session, id: string): Promise<Job> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    this.cancelled.add(j.id);
    // solo los del documento principal: cancelar no toca el cierre
    await this.cola.quitarDeTrabajo(j.orgId, j.id, ["leer", "generar"]);
    return this.patchJob(j, (x) => {
      if (x.status === "extrayendo" || x.status === "generando") {
        x.status = x.outputs.length ? "generada" : x.files.length ? "documentos_cargados" : "borrador";
        x.steps = x.steps.map((st) => (st.status === "en_curso" ? { ...st, status: "pendiente" } : st));
        x.progress = x.outputs.length ? 100 : 0;
      }
    }, { by: s.user.email, action: "cancelado" });
  }

  /** La generación del trabajo `generar` de la cola (o la que sigue a una lectura sin revisión): lo que falla lo decide `correrTrabajo` */
  private async runGeneration(ref: JobRef, by: string, markRead: boolean) {
    let job = (await this.jobs(ref.orgId).get(ref.id))!;
    if (markRead) {
      job = await this.jobs(ref.orgId).update(ref.id, (x) => {
        x.steps = x.steps.map((st) => (st.id === "leer" || st.id === "analizar" ? { ...st, status: "hecho" } : st));
      });
    }
    const t = this.template(job.templateId);
    await this.step(ref, "redactar", "en_curso", 60);
    const outputs: GeneratedOutput[] = [];
    try {
      const main = await this.generateOne(job, t);
      outputs.push(main);
      await this.step(ref, "redactar", "hecho", 80);
      await this.step(ref, "formato", "en_curso", 85);
      for (const cid of t.companions ?? []) {
        // el acompañante que un cierre ya reemplazó no vuelve a generarse (#66 RF-71)
        if (cid === t.closing?.replaces && job.outputs.some((o) => o.templateId === cid && o.replacedBy)) continue;
        const ct = this.template(cid);
        outputs.push(await this.generateOne(job, ct));
      }
      await this.step(ref, "formato", "hecho", 100);
      await this.patchJob(ref, (x) => {
        x.outputs.push(...outputs);
        x.status = "generada";
        x.progress = 100;
        x.finishedAt = nowIso();
        // #67 RF-76: la salida que no llegó a la carpeta queda generada; la bitácora lo dice con su motivo
        x.audit.push(...Capabase.filasFallaSalidas(outputs));
      }, { by, action: "generado", detail: outputs.map((o) => `${o.name} (v${o.version})`).join(", ") });
    } catch (e) {
      await this.quitarEntregasDeCorrida(job, outputs);
      throw e;
    }
  }

  /**
   * Una corrida de generación que falla antes de registrar sus salidas: borra las copias que ya dejó en la carpeta de
   * entrega, que no quedan en `job.outputs` y que la baja y la retención no verían (con el reintento, una por corrida)
   */
  private async quitarEntregasDeCorrida(job: Job, outputs: GeneratedOutput[]): Promise<void> {
    for (const o of outputs) {
      // #67 RF-77: la entregada fuera se borra por su id, solo si sigue sin cambios y la carpeta sigue conectada
      if (o.deliveredIn && o.deliveredItem) {
        const destino = await this.carpetas.paraBorrar(job.orgId, o.deliveredIn);
        if (!("motivo" in destino)) await destino.carpeta.borrar!(o.deliveredItem).catch(() => undefined);
        continue;
      }
      if (o.deliveredTo) await this.storage.remove(joinRel(this.orgFolderRoot(job.orgId), o.deliveredTo)).catch(() => undefined);
    }
  }

  private async generateOne(job: Job, t: OutputTemplate): Promise<GeneratedOutput> {
    // Una plantilla acompañante puede usar campos que la principal no declaró: usa todos los del trabajo (`datosDeSalida`)
    const { data: datos, ctx } = await this.datosDeSalida(job, t);
    const data = datos as ReturnType<typeof buildTemplateData>;
    const version = job.outputs.filter((o) => o.templateId === t.id).length + 1;
    const outId = newId("out_");
    const baseName = safeFileName(t.fileName ? t.fileName(data, ctx) : `${t.name} — ${job.name}`);
    let format: GeneratedOutput["format"];
    let rel: string;
    let hash: string;
    let docxBuf: Buffer | null = null;
    let pages = 1;
    let matrix: GeneratedOutput["matrix"];

    const contenido = await this.llenarPlantilla(job, t, data, ctx, baseName);
    if (contenido.tipo === "docx") {
      docxBuf = contenido.docx;
      matrix = contenido.matrix;
      const blocks = await docxToBlocks(docxBuf);
      const text = blocksToText(blocks);
      hash = sha256(text);
      pages = Math.max(1, Math.ceil(text.split(/\s+/).length / 450));
      format = "docx";
      rel = joinRel(this.jobDir(job), "salidas", `${outId}.docx`);
      await this.storage.put(rel, docxBuf);
    } else {
      const blocks = contenido.bloques;
      const json = JSON.stringify(blocks);
      hash = sha256(json);
      pages = Math.max(1, Math.ceil(blocksToText(blocks).split(/\s+/).length / 450));
      format = "blocks";
      rel = joinRel(this.jobDir(job), "salidas", `${outId}.json`);
      await this.storage.put(rel, Buffer.from(json));
    }

    // #67 RF-77: a la carpeta efectiva de la empresa (interna, OneDrive o Google Drive); y si el nombre ya existe, el
    // primero libre: nunca se pisa un documento (RF-62 · S6). #67 RF-76: si la carpeta lo rechaza, la salida queda
    // generada con el motivo y la revisión horaria la reintenta
    let entrega: Partial<GeneratedOutput> = { deliveredTo: undefined };
    if (t.deliveryPath) {
      const carpeta = this.destinoDeEntrega(job, t, data as Record<string, unknown>, ctx);
      const buf = docxBuf ?? (await blocksToDocx(JSON.parse((await this.storage.get(rel)).toString("utf8")), { title: baseName }));
      try {
        entrega = Capabase.camposDeEntrega(await this.entregarSalida(job.orgId, carpeta, baseName, version, buf));
      } catch (e) {
        if (!(e instanceof UserFacingError || e instanceof HttpError)) console.error(`[capabase] no se pudo guardar en la carpeta (${job.id}): ${e instanceof Error ? e.message : "error inesperado"}`);
        entrega = { deliveredTo: undefined, folderError: { reason: motivoCarpeta(e), attempts: 0, at: nowIso() } };
      }
    }
    return { id: outId, templateId: t.id, templateName: t.name, name: baseName, format, path: rel, version, mode: t.mode, pages, ...entrega, createdAt: nowIso(), hash, ...(matrix ? { matrix } : {}) };
  }

  /**
   * El llenado de la plantilla con los datos del trabajo, el mismo para su salida (`generateOne`) y para la vista previa de
   * la noche (#67 RF-80 · S6). Fija: el Word lleno (con los bloques de `renderBlocks`, que conservan sus saltos de página,
   * si salió de ahí). Dinámica: el borrador en bloques, que empieza con su aviso de borrador
   */
  private async llenarPlantilla(
    job: Job,
    t: OutputTemplate,
    data: ReturnType<typeof buildTemplateData>,
    ctx: RenderContext,
    baseName: string,
  ): Promise<{ tipo: "docx"; docx: Buffer; bloques?: DocBlock[]; matrix?: GeneratedOutput["matrix"] } | { tipo: "bloques"; bloques: DocBlock[] }> {
    if (t.mode === "fixed") {
      const word = t.matrixBy ? await this.matrixDocx(job, t, ctx) : await this.templateWord(job, t);
      if (word) {
        try {
          return { tipo: "docx", docx: await fillDocxTemplate(word.tpl, data), matrix: word.matrix };
        } catch (e) {
          throw new UserFacingError(`La plantilla Word tiene un error de etiquetas: ${(e as Error).message}`);
        }
      }
      if (t.renderBlocks) {
        const bloques = t.renderBlocks(data, ctx);
        return { tipo: "docx", docx: await blocksToDocx(bloques, { title: baseName, serif: true }), bloques };
      }
      throw new UserFacingError("La plantilla fija no tiene archivo Word ni contenido definido");
    }
    const allFields = this.pack.fields.filter((f) => job.fields[f.key] !== undefined || ctx.fields.includes(f));
    const { docs, vision } = await this.readAll(job);
    const extracted: Record<string, string> = {};
    for (const f of allFields) {
      const v = job.fields[f.key]?.value;
      if (v) extracted[f.label] = displayValue(f, v);
    }
    let blocks: DocBlock[];
    if (this.gateway.configured) {
      const md = await this.gateway.chat(draftMessages({ template: t, docs, vision, params: job.params, extracted }), { level: job.params.level, temperature: 0.2 });
      blocks = markdownToBlocks(md);
    } else {
      blocks = localDraft(t, docs, job.params, extracted);
    }
    return { tipo: "bloques", bloques: [{ type: "notice", text: BORRADOR_NOTICE }, ...blocks] };
  }

  /** El Word de una plantilla fija sin `matrixBy`: la plantilla propia de la empresa o, si no hay, el modelo del repo */
  private async templateWord(job: Job, t: OutputTemplate): Promise<{ tpl: Buffer; matrix?: undefined } | null> {
    const override = joinRel(this.orgTemplatesDir(job.orgId), `${t.id}.docx`);
    if (await this.storage.exists(override)) return { tpl: await this.storage.get(override) };
    return t.docxPath ? { tpl: await fs.readFile(t.docxPath) } : null;
  }

  /**
   * El Word de una plantilla con `matrixBy` (RF-58 · RN-10): solo la matriz vigente que corresponde al trabajo. El modelo
   * del repo sirve solo para el trabajo de muestra; la plantilla propia subida antes no se usa. Sin ninguna, no se genera.
   */
  private async matrixDocx(job: Job, t: OutputTemplate, ctx: RenderContext): Promise<{ tpl: Buffer; matrix: NonNullable<GeneratedOutput["matrix"]> }> {
    const elegida = await this.matrices.elegir(job, t);
    if (elegida) {
      // #93: una persona presente sin su etiqueta en la matriz no genera ningún documento
      const faltan = t.requiredPeople?.length ? await this.personIssues(job, t, await etiquetasDeWord(elegida.data)) : [];
      if (faltan.length) throw new UserFacingError(faltan.map((i) => i.message).join(" "));
      return { tpl: elegida.data, matrix: elegida.ref };
    }
    if (job.sample && t.docxPath) {
      const tpl = await fs.readFile(t.docxPath);
      return { tpl, matrix: { id: "ejemplo", version: 0, hash: sha256(tpl) } };
    }
    const titulo = (catalog: string | undefined) => {
      if (!catalog || !job.selections[catalog]) return null;
      const def = this.pack.catalogs?.find((c) => c.id === catalog);
      return ctx.catalogs[catalog]?.[def?.titleField ?? "nombre"] ?? def?.singular ?? catalog;
    };
    const nombres = [titulo(t.matrixBy?.catalog), titulo(t.matrixBy?.optionalCatalog)].filter(Boolean).join(" y ");
    throw new UserFacingError(sinMatriz(nombres || "______"));
  }

  private async failJob(ref: JobRef, status: JobStatus, e: unknown) {
    if (e instanceof CancelError) return;
    const message = mensajeDeFalla(status, e);
    if (!(e instanceof UserFacingError)) console.error(`[capabase] ${status} en ${ref.id}:`, e);
    // la bitácora viaja en `GET jobs/:id`: lleva el mensaje saneado (como el cierre); el error crudo queda solo en el log
    await this.patchJob(ref, (x) => {
      x.status = status;
      x.error = message;
      x.steps = x.steps.map((st) => (st.status === "en_curso" ? { ...st, status: "error" } : st));
    }, { by: "sistema", action: status, detail: message }).catch(() => undefined);
  }

  // ───────────────────────── salidas ─────────────────────────
  async outputBlocks(job: Job, out: GeneratedOutput): Promise<DocBlock[]> {
    const buf = await this.storage.get(out.path);
    return out.format === "docx" ? docxToBlocks(buf) : (JSON.parse(buf.toString("utf8")) as DocBlock[]);
  }

  /** `outputId` de la respuesta: el id real de la salida servida (también con `latest`), para su línea de acceso (#66 RF-75) */
  async renderOutput(s: Session, id: string, outputId: string, format: OutputFormat | "blocks"): Promise<{ data: Buffer | string | DocBlock[]; mime: string; fileName: string; outputId: string }> {
    const j = await this.getJob(s, id);
    const out = outputId === "latest" ? j.outputs.filter((o) => o.templateId === j.templateId).at(-1) : j.outputs.find((o) => o.id === outputId);
    if (!out) throw new HttpError(404, "El documento generado no existe");
    const serif = out.mode === "fixed";
    if (format === "docx") {
      const data = out.format === "docx" ? await this.storage.get(out.path) : await blocksToDocx(await this.outputBlocks(j, out), { title: out.name, serif });
      return { data, mime: mimeFromName("x.docx"), fileName: `${out.name}.docx`, outputId: out.id };
    }
    const blocks = await this.outputBlocks(j, out);
    if (format === "blocks") return { data: blocks, mime: "application/json", fileName: `${out.name}.json`, outputId: out.id };
    if (format === "pdf") return { data: await blocksToPdf(blocks, { title: out.name, serif }), mime: "application/pdf", fileName: `${out.name}.pdf`, outputId: out.id };
    if (format === "md") return { data: blocksToMarkdown(blocks), mime: "text/markdown; charset=utf-8", fileName: `${out.name}.md`, outputId: out.id };
    return { data: blocksToHtml(blocks), mime: "text/html; charset=utf-8", fileName: `${out.name}.html`, outputId: out.id };
  }

  async feedback(s: Session, id: string, rating: "up" | "down", comment?: string) {
    await exigirCuentaActiva(this.suscripciones, s);
    const j = await this.getJob(s, id);
    return this.patchJob(j, (x) => void (x.feedback = { rating, comment, at: nowIso() }), { by: s.user.email, action: "valoración", detail: rating });
  }

  // ───────────────────────── cotejo ─────────────────────────
  /** Coteja un documento externo (p. ej. borrador de notaría) contra los datos aprobados del trabajo */
  async compare(s: Session, id: string, configId: string, file: { name: string; data: Buffer }): Promise<CompareResult> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    return this.compareFile(j, configId, file, s.user.email);
  }

  /**
   * El cotejo de un archivo en un trabajo ya autorizado, firmado por `by` en la bitácora. Si nace de un correo de entrada
   * (#66 RF-69), lleva sus datos de origen y el hecho de etapa en el mismo `patchJob`
   */
  private async compareFile(j: Job, configId: string, file: { name: string; data: Buffer }, by: string, origen?: Pick<CompareResult, "mailId" | "correo">, facts: string[] = []): Promise<CompareResult> {
    const cfg = (this.pack.compare ?? []).find((c) => c.id === configId);
    if (!cfg) throw new HttpError(404, "El tipo de cotejo no existe");
    if (!Object.keys(j.fields).length) throw new HttpError(409, "Este trabajo todavía no tiene datos aprobados para cotejar");
    const name = safeFileName(file.name);
    if (!isSupported(name)) throw new HttpError(400, "Este formato no está soportado");
    const r = await readDocument(file.data, name);
    const vision: VisionDoc[] = r.needsVision && this.gateway.configured ? [{ name, mime: mimeFromName(name), base64: file.data.toString("base64") }] : [];
    if (!r.text.trim() && !vision.length) throw new HttpError(422, "No pudimos leer el documento a cotejar. Si está escaneado, se necesita activar la lectura con IA.");
    const result: CompareResult = { ...(await this.compareRead(j, cfg, name, r, vision)), ...(origen ?? {}) };
    await this.patchJob(j, (x) => void x.comparisons.push(result), { by, action: "cotejo", detail: `${cfg.name}: ${result.allMatch ? "todo calza" : `${result.items.filter((i) => i.status !== "match").length} diferencias`}` }, facts);
    return result;
  }

  /**
   * Cotejo de un correo de entrada (#66 RF-69): con `pack.inbound.compareId`, sus datos de origen y el hecho
   * `compare-inbound:<cotejo>` (la etapa la mueve la regla de `stages.ts`). `por` = la persona que lo asocia a mano; sin
   * ella, el cotejo nace solo del correo, se firma «correo de entrada» y se avisa al responsable del trabajo
   */
  private async compareInbound(job: Job, archivo: { name: string; data: Buffer }, origen: { mailId: string; correo: CompareResult["correo"] }, por: string | null): Promise<CompareResult> {
    const inbound = this.pack.inbound;
    if (!inbound) throw new HttpError(404, "Ruta no encontrada");
    const result = await this.compareFile(job, inbound.compareId, archivo, por ?? "correo de entrada", origen, [`compare-inbound:${inbound.compareId}`]);
    if (!por) {
      const enlace = enlaceApp(inbound.reviewPath.replace("{id}", job.id));
      // un aviso que no se pudo crear no deshace el cotejo: queda en el log, sin datos del correo
      await this.avisos
        .emitir("trabajo_listo", { orgId: job.orgId, uid: responsibleUserId(job), periodo: origen.mailId, trabajo: job.name, enlace })
        .catch((e: unknown) => console.error(`[capabase] el aviso del correo de entrada no se creó en ${job.id}: ${e instanceof Error ? e.message : e}`));
    }
    return result;
  }

  // ───────────────────────── correo de entrada (#66 RF-69) ─────────────────────────
  /** `GET inbox`: todo rol; sin el correo de entrada configurado, 404 */
  async inbox(s: Session) {
    return this.correoEntrada.listar(s.org.id);
  }

  /** `POST inbox/:id/associate`: cuenta activa y rol editor antes de buscar el correo (RO-118) */
  async associateInboxMail(s: Session, id: string, jobId: unknown) {
    this.correoEntrada.exigirConfig();
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    return this.correoEntrada.asociar(s.org.id, id, jobId, s.user.email);
  }

  /** `DELETE inbox/:id`: cuenta activa y rol editor antes de buscar el correo (RO-118) */
  async discardInboxMail(s: Session, id: string): Promise<void> {
    this.correoEntrada.exigirConfig();
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    await this.correoEntrada.descartar(s.org.id, id);
  }

  // ───────────────────────── respuesta de un cotejo (#66 RF-70) ─────────────────────────
  /** El cotejo `cmpId` del trabajo y su configuración; uno que no existe (o con un tipo retirado del pack), 404 */
  private compareOf(j: Job, cmpId: string) {
    const index = j.comparisons.findIndex((c) => c.id === cmpId);
    const cotejo = j.comparisons[index];
    const cfg = cotejo && (this.pack.compare ?? []).find((c) => c.id === cotejo.configId);
    if (!cotejo || !cfg) throw new HttpError(404, "El cotejo no existe");
    return { index, cotejo, cfg };
  }

  /** `GET jobs/:id/compare/:cotejo/reply`: la respuesta lista para confirmar; todo rol (muestra lo que ya ve del trabajo) */
  async prepareCompareReply(s: Session, id: string, cmpId: string) {
    const j = await this.getJob(s, id);
    const { cotejo, cfg } = this.compareOf(j, cmpId);
    return prepareReply({ job: j, cfg, cotejo, quien: s.user.email, remitente: s.org.name, conCorreo: this.correo.proveedor !== "consola" });
  }

  /**
   * `POST jobs/:id/compare/:cotejo/reply`: cuenta activa y rol editor antes de buscar el trabajo (RO-118). Envía un solo
   * correo con el texto exacto que confirmó la persona y, solo si salió, registra el envío, la bitácora y el hecho de
   * etapa en un `patchJob`. Nunca se reintenta solo
   */
  async sendCompareReply(s: Session, id: string, cmpId: string, input: { texto?: unknown; tipo?: unknown }): Promise<CompareResult> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    const { index, cotejo, cfg } = this.compareOf(j, cmpId);
    const texto = typeof input.texto === "string" ? input.texto : "";
    if (!texto.trim()) throw new HttpError(400, "Escribe el texto de la respuesta.");
    const tipo = REPLY_KINDS.find((k) => k === input.tipo);
    if (!tipo) throw new HttpError(400, "Elige el tipo de respuesta.");
    const lista = prepareReply({ job: j, cfg, cotejo, quien: s.user.email, remitente: s.org.name, conCorreo: this.correo.proveedor !== "consola" });
    const para = lista.para;
    if (!lista.enviable || !para) throw new HttpError(409, "No se puede enviar desde la app: copia la respuesta o ábrela en tu programa de correo.");
    const mensaje = replyMessage({ ...lista, para }, cotejo, tipo, texto);
    try {
      await this.correo.enviar(mensaje);
    } catch (e) {
      console.error(`[capabase] la respuesta del cotejo no se envió en ${j.id}: ${e instanceof Error ? e.message : "error inesperado"}`);
      throw new HttpError(502, "No pudimos enviar la respuesta. Vuelve a intentar en unos minutos.");
    }
    const envio = { por: s.user.email, en: nowIso(), para, cc: lista.cc, asunto: mensaje.asunto, texto, tipo };
    const job = await this.patchJob(
      j,
      (x) => {
        const c = x.comparisons.find((y) => y.id === cmpId) ?? x.comparisons[index];
        c.envios = [...(c.envios ?? []), envio];
      },
      { by: s.user.email, action: "respuesta enviada", detail: replyAuditDetail(cfg, tipo) },
      [replyFact(cfg.id, tipo)],
    );
    return job.comparisons.find((c) => c.id === cmpId)!;
  }

  // ───────────────────────── envío del documento generado (#67 RF-81) ─────────────────────────
  /** La declaración de envío de la plantilla del trabajo y su mantenedor; una plantilla sin `send`, 404 */
  private sendOf(j: Job) {
    const send = this.template(j.templateId).send;
    if (!send) throw new HttpError(404, ENVIO_NO_DECLARADO);
    return { send, catalog: this.catalogDef(send.catalog) };
  }

  /** `GET jobs/:id/send`: el envío listo para confirmar; todo rol (muestra el mantenedor que ya ve) */
  async prepareSend(s: Session, id: string): Promise<PreparedSend> {
    const j = await this.getJob(s, id);
    const { send, catalog } = this.sendOf(j);
    const destinatarios = sendRecipients(await this.listCatalog(s, catalog.id), send, catalog.titleField);
    return prepararEnvio({ send, salida: approvedOutput(j), destinatarios, quien: s.user.email, remitente: s.org.name, conCorreo: this.correo.proveedor !== "consola" });
  }

  /**
   * `POST jobs/:id/send`: cuenta activa y rol editor antes de buscar el trabajo (RO-118). El destinatario sale del ítem
   * del mantenedor en su versión actual, nunca de la petición. Envía un solo correo con el texto exacto y la salida Word
   * guardada y, solo si salió, registra el envío y la bitácora en un `patchJob`. Nunca se reintenta solo
   */
  async sendOutput(s: Session, id: string, input: { destinoId?: unknown; texto?: unknown }): Promise<JobSend> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "editor");
    const j = await this.getJob(s, id);
    const { send, catalog } = this.sendOf(j);
    const salida = approvedOutput(j);
    if (!salida) throw new HttpError(409, ENVIO_SIN_APROBAR);
    if (this.correo.proveedor === "consola") throw new HttpError(409, ENVIO_SIN_CORREO);
    const texto = typeof input.texto === "string" ? input.texto : "";
    if (!texto.trim()) throw new HttpError(400, ENVIO_SIN_TEXTO);
    const item = typeof input.destinoId === "string" && input.destinoId ? await this.catalogItems(s.org.id).get(input.destinoId) : undefined;
    const destino = item && item.catalogId === catalog.id ? recipientOf(item, send, catalog.titleField) : null;
    if (!destino) throw new HttpError(400, ENVIO_SIN_DESTINO);
    const word = await this.renderOutput(s, j.id, salida.id, "docx");
    const mensaje = sendMessage({ para: destino.correo, quien: s.user.email, remitente: s.org.name, salida, texto, contenido: word.data as Buffer });
    try {
      await this.correo.enviar(mensaje);
    } catch (e) {
      console.error(`[capabase] el documento no se envió en ${j.id}: ${e instanceof Error ? e.message : "error inesperado"}`);
      throw new HttpError(502, ENVIO_FALLIDO);
    }
    const envio: JobSend = { por: s.user.email, en: nowIso(), para: destino.correo, cc: s.user.email, asunto: mensaje.asunto, texto, destinoId: destino.id, destinoNombre: destino.nombre, salidaId: salida.id, adjunto: word.fileName };
    await this.patchJob(j, (x) => void (x.envios = [...(x.envios ?? []), envio]), { by: s.user.email, action: ACCION_DOCUMENTO_ENVIADO, detail: sendAuditDetail(destino, salida) });
    return envio;
  }

  /** Coteja un documento ya leído contra los datos aprobados del trabajo. No escribe nada */
  private async compareRead(j: Job, cfg: NonNullable<Pack["compare"]>[number], name: string, r: { text: string; tables?: string[][][] }, vision: VisionDoc[]): Promise<CompareResult> {
    const doc: SourceDoc = { fileId: "cotejo", name, text: r.text, tables: r.tables };
    const defs = new Map(this.pack.fields.map((f) => [f.key, f]));
    // RF-68: el ítem elegido del mantenedor de `fieldsBy`, en su versión actual, dice qué datos se cotejan (S3)
    const by = cfg.fieldsBy;
    const chosen = by && j.selections[by.catalog] ? await this.catalogItems(j.orgId).get(j.selections[by.catalog]) : null;
    const expected = compareFieldsFor(cfg, by ? chosen?.data[by.field] : undefined)
      .map((k) => ({ def: defs.get(k)!, value: j.fields[k]?.value ?? null }))
      .filter((x) => x.def && x.value)
      .map((x) => ({ key: x.def.key, label: x.def.label, expected: displayValue(x.def, x.value), raw: x.value!, def: x.def }));

    type AiFound = Record<string, { found: string | null; quote?: string | null }>;
    let aiFound: AiFound | null = null;
    // #152: datos que la IA no halló en las partes que cotejó porque el documento pasa del tope; los coteja el lector local
    let bySize = new Set<string>();
    if (this.gateway.configured) {
      try {
        const parts = splitText(r.text);
        if (parts.length === 1) {
          aiFound = parseJsonLoose<{ items: AiFound | null }>(await this.gateway.chat(compareMessages({ config: cfg, expected, doc, vision }), { json: true, level: "maxima" })).items ?? {};
        } else {
          // #108: un documento largo se coteja parte por parte; cada una busca solo lo que las anteriores no encontraron.
          // #152: la IA mira como máximo `LLM_COTEJO_MAX_PARTES` partes (10 por omisión); lo que sigue pendiente tras la
          // última que mira lo coteja el lector local sobre el texto completo. Dentro del tope, un dato queda sin encontrar
          // solo después de mirar todas. Si una parte falla, el lector local coteja el texto completo
          const upTo = Math.min(parts.length, compareMaxPartsFromEnv());
          const found: AiFound = {};
          let pending = expected;
          for (let k = 0; k < upTo && pending.length; k++) {
            // el cotejo no se cancela: solo se renueva la toma cuando corre en la cola (el del cierre)
            await this.seguirEnCurso(j.id, false);
            const items =
              parseJsonLoose<{ items: AiFound | null }>(
                await this.gateway.chat(compareMessages({ config: cfg, expected: pending, doc: { ...doc, text: parts[k] }, vision, part: { k: k + 1, n: parts.length } }), { json: true, level: "maxima" }),
              ).items ?? {};
            for (const e of pending) if (items[e.key]?.found) found[e.key] = items[e.key];
            pending = pending.filter((e) => !found[e.key]);
          }
          aiFound = found;
          if (upTo < parts.length) bySize = new Set(pending.map((e) => e.key));
        }
      } catch (e) {
        // la corrida que perdió su toma se detiene; cualquier otra falla deja el cotejo al lector local
        if (e instanceof CancelError) throw e;
        aiFound = null;
        bySize = new Set();
      }
    }
    // RF-68: «calza» solo con el dato completo en el documento; lo no comprobado queda `unreadable` (regla única del núcleo)
    const items: CompareItem[] = expected.map((e) => {
      const ai = aiFound && !bySize.has(e.key) ? (aiFound[e.key] ?? { found: null }) : null;
      const { found, quote, status } = compareItem(e.def, e.raw, r.text, ai);
      return { key: e.key, label: e.label, expected: e.expected, found, quote, status };
    });
    const allMatch = items.length > 0 && items.every((i) => i.status === "match");
    let reply = cfg.approvalText;
    let replyMode: CompareResult["replyMode"] = "fixed";
    if (!allMatch) {
      const mism = items.filter((i) => i.status !== "match").map((i) => ({ label: i.label, expected: i.expected, found: i.found }));
      if (this.gateway.configured) {
        try {
          reply = (await this.gateway.chat(observationsMessages({ config: cfg, mismatches: mism }), { temperature: 0.2 })).trim();
          replyMode = "dynamic";
        } catch {
          reply = fixedObservations(mism);
        }
      } else reply = fixedObservations(mism);
    }
    const res: CompareResult = { id: newId("cmp_"), configId: cfg.id, fileName: name, createdAt: nowIso(), items, allMatch, reply, replyMode };
    if (bySize.size) res.localReader = "size";
    return res;
  }

  // ───────────────────────── plantillas Word propias de cada organización ─────────────────────────
  orgTemplatesDir(orgId: string) {
    return joinRel("orgs", orgId, "plantillas");
  }

  async listTemplates(s: Session) {
    const out = [];
    for (const t of this.pack.templates.filter((x) => x.mode === "fixed")) {
      const custom = await this.storage.exists(joinRel(this.orgTemplatesDir(s.org.id), `${t.id}.docx`));
      out.push({ id: t.id, name: t.name, hidden: !!t.hidden, editable: !!t.docxPath || custom, custom });
    }
    return out;
  }

  async templateDocx(s: Session, templateId: string): Promise<{ data: Buffer; fileName: string; custom: boolean }> {
    const t = this.template(templateId);
    const rel = joinRel(this.orgTemplatesDir(s.org.id), `${t.id}.docx`);
    if (await this.storage.exists(rel)) return { data: await this.storage.get(rel), fileName: `${t.name}.docx`, custom: true };
    if (!t.docxPath) throw new HttpError(404, "Esta plantilla no tiene versión Word editable");
    return { data: await fs.readFile(t.docxPath), fileName: `${t.name}.docx`, custom: false };
  }

  /** Sube la plantilla Word propia (matriz) de la organización; se valida antes de aceptarla */
  async setTemplateDocx(s: Session, templateId: string, data: Buffer) {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "admin");
    const t = this.template(templateId);
    if (t.mode !== "fixed") throw new HttpError(400, "Solo las plantillas fijas usan archivo Word");
    // Una sola fuente para validar un Word: la misma que las matrices (no es Word o etiquetas mal escritas → 400)
    await etiquetasDeWord(data);
    await this.storage.put(joinRel(this.orgTemplatesDir(s.org.id), `${t.id}.docx`), data);
    await this.logOrg(s.org.id, s.user.email, "plantilla Word subida", t.name);
    return { ok: true };
  }

  async resetTemplateDocx(s: Session, templateId: string) {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "admin");
    const t = this.template(templateId);
    await this.storage.remove(joinRel(this.orgTemplatesDir(s.org.id), `${templateId}.docx`));
    await this.logOrg(s.org.id, s.user.email, "plantilla Word restaurada", t.name);
    return { ok: true };
  }

  // ───────────────────────── matrices por ítem de mantenedor (RF-58) ─────────────────────────
  /** Las matrices de una plantilla con `matrixBy`: todo rol de la empresa las ve */
  async listMatrices(s: Session, templateId: string): Promise<Matrix[]> {
    return this.matrices.listar(s.org.id, templateId);
  }

  /** Cuenta activa y rol admin, antes de leer el archivo o buscar una matriz (RO-118) */
  async exigirAdminDeMatrices(s: Session): Promise<void> {
    await exigirCuentaActiva(this.suscripciones, s);
    this.requireRole(s, "admin");
  }

  /** Sube una matriz en `borrador` (solo admin); devuelve también las etiquetas que faltan y las que sobran */
  async uploadMatrix(s: Session, templateId: string, data: Buffer, selections: Record<string, string | undefined>): Promise<Matrix> {
    await this.exigirAdminDeMatrices(s);
    const m = await this.matrices.subir(s.org.id, s.user.email, templateId, data, selections);
    await this.logOrg(s.org.id, s.user.email, "matriz subida", `${this.template(templateId).name} (v${m.version})`);
    return m;
  }

  /** Deja una matriz `vigente` (retira la vigente de la misma combinación) o `retirada` (solo admin) */
  async setMatrixStatus(s: Session, templateId: string, matrixId: string, status: unknown): Promise<Matrix> {
    await this.exigirAdminDeMatrices(s);
    const m = await this.matrices.cambiarEstado(s.org.id, templateId, matrixId, status);
    await this.logOrg(s.org.id, s.user.email, "matriz: estado", `${this.template(templateId).name} (v${m.version}): ${m.status}`);
    return m;
  }

  // ───────────────────────── privacidad (Ley 21.719) ─────────────────────────
  /** Bitácora unificada de la organización: sus eventos y los de sus trabajos, del más reciente al más antiguo */
  async audit(s: Session, q: AuditQuery = {}): Promise<AuditPage> {
    this.requireRole(s, "admin");
    const inRange = (at: string) => {
      if (q.from && (q.from.length === 10 ? at.slice(0, 10) < q.from : at < q.from)) return false;
      if (q.to && (q.to.length === 10 ? at.slice(0, 10) > q.to : at > q.to)) return false;
      return true;
    };
    // #66 RF-75: el texto busca, sin distinguir mayúsculas, en la persona, la acción, el detalle y el nombre del trabajo
    const texto = (q.q ?? "").trim().toLowerCase();
    const calza = (e: AuditEntry) => !texto || [e.by, e.action, e.detail ?? "", e.jobName ?? ""].some((v) => v.toLowerCase().includes(texto));
    const jobs = await this.jobs(s.org.id).find();
    const nombres = new Map(jobs.map((j) => [j.id, j.name]));
    const all: AuditEntry[] = [];
    for (const e of await this.orgAudit(s.org.id).find()) {
      if (!inRange(e.at)) continue;
      // una línea de acceso (#66 RF-75) sale con su trabajo y el nombre actual de este
      const deTrabajo = e.jobId ? { jobId: e.jobId, ...(nombres.has(e.jobId) ? { jobName: nombres.get(e.jobId) } : {}) } : {};
      const entrada: AuditEntry = { at: e.at, by: e.by, action: e.action, ...(e.detail ? { detail: e.detail } : {}), source: "organizacion", ...deTrabajo };
      if (calza(entrada)) all.push(entrada);
    }
    for (const j of jobs) {
      for (const e of j.audit) {
        if (!inRange(e.at)) continue;
        const entrada: AuditEntry = { ...e, source: "trabajo", jobId: j.id, jobName: j.name };
        if (calza(entrada)) all.push(entrada);
      }
    }
    // Orden estable: ante el mismo instante, primero el que se registró después
    const items = all.map((e, i) => ({ e, i })).sort((a, b) => b.e.at.localeCompare(a.e.at) || b.i - a.i).map((x) => x.e);
    const limit = Math.min(500, Math.max(1, Math.floor(Number(q.limit) || 100)));
    const page = Math.max(1, Math.floor(Number(q.page) || 1));
    return { items: items.slice((page - 1) * limit, page * limit), total: items.length, page, limit };
  }

  /** Exporta todos los datos de la organización en un .zip (datos en JSON y archivos originales) */
  async exportOrg(s: Session): Promise<{ data: Buffer; fileName: string }> {
    this.requireRole(s, "admin");
    const org = await this.orgs.get(s.org.id);
    if (!org) throw new HttpError(404, "La organización no existe");
    const at = nowIso();
    await this.logOrg(org.id, s.user.email, "datos exportados");

    const PizZip = (await import("pizzip")).default;
    const zip = new PizZip();
    const put = (name: string, value: unknown) => zip.file(name, JSON.stringify(value, null, 2));

    put("organizacion.json", { organizacion: org, producto: { id: this.pack.id, nombre: this.pack.name }, exportadoEn: at, exportadoPor: s.user.email });
    const personas = (await this.users.find({ orgId: org.id })).map((u) => this.publicUser(u)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    put("personas.json", personas);
    const items = await this.catalogItems(org.id).find();
    const catalogIds = [...new Set([...(this.pack.catalogs ?? []).map((c) => c.id), ...items.map((i) => i.catalogId)])];
    put(
      "mantenedores.json",
      catalogIds.map((id) => ({
        id,
        nombre: this.pack.catalogs?.find((c) => c.id === id)?.name ?? id,
        items: items.filter((i) => i.catalogId === id).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      })),
    );
    put("trabajos.json", (await this.jobs(org.id).find()).sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
    put("bitacora.json", (await this.orgAudit(org.id).find()).sort((a, b) => a.at.localeCompare(b.at)));

    const root = joinRel("orgs", org.id);
    const files: string[] = [];
    const walk = async (dir: string) => {
      for (const e of await this.storage.list(dir)) {
        if (e.kind === "folder") await walk(e.path);
        else files.push(e.path);
      }
    };
    await walk(root);
    for (const f of files) {
      const data = await this.storage.get(f).catch(() => null);
      if (data) zip.file(joinRel("archivos", f.slice(root.length + 1)), data, { binary: true });
    }
    zip.file("LEEME.txt", leeme(org, s.user.email, at, files.length, this.pack.name));
    const data = zip.generate({ type: "nodebuffer", compression: "DEFLATE" }) as Buffer;
    return { data, fileName: `${safeFileName(`datos ${org.name}`)} ${at.slice(0, 10)}.zip` };
  }

  /**
   * Baja completa de la organización: borra trabajos (y las marcas de operaciones borradas, RF-56), mantenedores, matrices (RF-58), bitácora, personas y sus sesiones, sus enlaces de un
   * solo uso e invitaciones, sus enlaces de seguimiento (#66 RF-73), su suscripción, la organización y todos sus archivos. Exige escribir el nombre exacto de la organización
   * como confirmación. Antes de borrar, cancela el cobro en la pasarela (`cobro/baja.ts`, #90): si no puede, responde 409 o 502 sin borrar nada.
   */
  async deleteOrg(s: Session, confirmacion: string): Promise<{ ok: true }> {
    this.requireRole(s, "admin");
    const org = await this.orgs.get(s.org.id);
    if (!org) throw new HttpError(404, "La organización no existe");
    if ((confirmacion ?? "").trim() !== org.name) {
      throw new HttpError(400, `Para dar de baja la organización escribe su nombre exacto: ${org.name}`, "confirmacion_incorrecta");
    }
    // Antes de borrar nada se cancela el cobro en la pasarela; si no se puede (409 o 502), nada cambia (#90 RF-24)
    await cancelarCobroEnBaja(this.cobro.proveedor, await this.suscripciones.deEmpresa(org.id));
    const jobs = await this.jobs(org.id).find();
    for (const j of jobs) this.cancelled.add(j.id);
    await this.cola.quitarDeEmpresa(org.id);
    // Primero se cierra el acceso (sin persona ni organización, ningún token vale)
    const personas = await this.users.find({ orgId: org.id });
    await deleteOrgTokens(this.store, org.id, personas.map((u) => u.id));
    for (const u of personas) await this.users.remove(u.id);
    await this.sesiones.borrarDeEmpresa(org.id);
    await this.orgs.remove(org.id);
    for (const j of jobs) await this.jobs(org.id).remove(j.id);
    await borrarMarcasDe(this.store, org.id);
    for (const i of await this.catalogItems(org.id).find()) await this.catalogItems(org.id).remove(i.id);
    await this.matrices.borrarDeEmpresa(org.id);
    for (const e of await this.orgAudit(org.id).find()) await this.orgAudit(org.id).remove(e.id);
    // las correcciones que se repiten, también las aceptadas (#67 RF-82 · C13)
    for (const r of await this.equivalencias(org.id).find()) await this.equivalencias(org.id).remove(r.id);
    await this.avisos.borrarDeEmpresa(org.id);
    await this.correoEntrada.borrarDeEmpresa(org.id);
    await this.enlacesSeguimiento.borrarDeEmpresa(org.id);
    // la conexión de la carpeta con su credencial; no se llama al proveedor ni se borra fuera (#67 RF-77 · S18)
    await this.carpetas.borrarDeEmpresa(org.id);
    // el registro de archivos vistos de la carpeta vigilada (#67 RF-78 · S12)
    await this.carpetaVigilada.borrarDeEmpresa(org.id);
    await this.suscripciones.borrarDeEmpresa(org.id);
    // Los procesos en curso se detienen en su siguiente paso; se espera a que suelten los archivos
    const pending = jobs.map((j) => this.running.get(j.id)).filter((p): p is Promise<unknown> => !!p);
    if (pending.length) await Promise.race([Promise.allSettled(pending), new Promise((r) => setTimeout(r, DELETE_WAIT_MS))]);
    await this.storage.remove(joinRel("orgs", org.id));
    // Constancia técnica sin datos personales (solo el identificador interno)
    console.info(`[capabase] organización ${org.id} dada de baja (${jobs.length} trabajos)`);
    return { ok: true };
  }

  // ───────────────────────── retención ─────────────────────────
  async purgeExpired() {
    const auditLimit = new Date(Date.now() - ORG_AUDIT_RETENTION_DAYS * 86_400_000).toISOString();
    for (const o of await this.orgs.find()) {
      // las líneas de acceso viven y mueren con su trabajo (#66 RF-75 · S4): a los 365 días salen solo las que no tienen
      // trabajo o cuyo trabajo ya no existe
      const vivos = new Set((await this.jobs(o.id).find()).map((j) => j.id));
      for (const e of await this.orgAudit(o.id).find((x) => x.at < auditLimit && !(x.jobId && vivos.has(x.jobId)))) await this.orgAudit(o.id).remove(e.id);
      if (!o.settings.retentionDays) continue;
      const limit = new Date(Date.now() - o.settings.retentionDays * 86_400_000).toISOString();
      // #67 RF-82 · S12: las correcciones no aceptadas vencen con el plazo de la empresa, en los dos modos; las aceptadas se quedan
      for (const r of await this.equivalencias(o.id).find((x) => expiredRecord(x, limit))) {
        try {
          await this.equivalencias(o.id).remove(r.id);
        } catch (e) {
          console.error(`[capabase] purga: la corrección repetida ${r.id} no se pudo borrar: ${e instanceof Error ? e.message : e}`);
        }
      }
      // #66 RF-75: con «anonimizar» lo vencido se reduce a fechas, mantenedores conservados y etapas (lo ya anonimizado se
      // salta); con «borrar» (o sin la clave) se borra, también lo anonimizado. Las dos usan la limpieza de la baja
      const anonimizar = o.settings.retentionMode === "anonimizar";
      for (const j of await this.jobs(o.id).find((x) => x.updatedAt < limit && x.status !== "extrayendo" && x.status !== "generando")) {
        if (anonimizar && j.anonymizedAt) continue;
        try {
          await this.limpiarTrabajo(j, STAGE_BY_SYSTEM);
          if (anonimizar) await this.jobs(o.id).update(j.id, () => anonimizarTrabajo(j, this.conservadosAlAnonimizar(), nowIso()));
          else await this.jobs(o.id).remove(j.id);
        } catch (e) {
          console.error(`[capabase] purga: el trabajo ${j.id} no se pudo ${anonimizar ? "anonimizar" : "borrar"}: ${e instanceof Error ? e.message : e}`);
          avisarError(this.reportarError, e, { origen: "tarea", ruta: "tarea purga" });
        }
      }
    }
  }

  /** Los mantenedores que la anonimización conserva (`pack.anonymizeKeeps`), con el campo de su título (#66 RF-75) */
  private conservadosAlAnonimizar(): Array<{ id: string; titleField: string }> {
    return (this.pack.anonymizeKeeps ?? []).map((id) => ({ id, titleField: this.pack.catalogs?.find((c) => c.id === id)?.titleField ?? "nombre" }));
  }
}

type JobRef = Pick<Job, "id" | "orgId">;
/** Un registro de una colección de `COLECCIONES_DE_TRABAJO` (#66 RF-75) */
type RegistroDeTrabajo = { id: string; jobId?: string } & Record<string, unknown>;
class CancelError extends Error {}

/** `{ stage }` de un resumen (#66 RF-67): la guardada o la calculada; vacío sin etapas en el pack */
function stageOf(j: Job, stages: StageDef[]): { stage?: string } {
  const stage = currentStage(j, stages);
  return stage ? { stage } : {};
}

/** Lo que `jobStageFacts` compara (#66 RF-67): estado, valor de cada campo y estado del cierre, antes de guardar un cambio */
function stageSnapshot(j: Job): Job {
  return {
    ...j,
    fields: Object.fromEntries(Object.entries(j.fields).map(([k, f]) => [k, { ...f }])),
    closing: j.closing ? { ...j.closing } : undefined,
  };
}
export class UserFacingError extends Error {}

function leeme(org: Org, by: string, at: string, filesCount: number, product: string): string {
  const retention = org.settings.retentionDays ? `${org.settings.retentionDays} días desde la última modificación de cada trabajo` : "indefinida (sin purga automática)";
  return [
    `EXPORTACIÓN DE DATOS — ${org.name}`,
    "",
    `Producto: ${product}`,
    `Fecha de exportación: ${at}`,
    `Exportado por: ${by}`,
    `Retención configurada de los trabajos: ${retention}`,
    "",
    "Contenido del archivo:",
    "",
    "- organizacion.json: datos de la organización y sus ajustes.",
    "- personas.json: personas con acceso (nombre, correo, rol, fechas de alta y último ingreso).",
    "  No incluye contraseñas: el sistema solo guarda una huella irreversible de cada una y no se exporta.",
    "- mantenedores.json: registros de cada mantenedor (por ejemplo proyectos o bancos), con su versión.",
    "- trabajos.json: cada trabajo completo: archivos cargados, datos leídos con su origen y cita,",
    "  correcciones de la revisión humana con su historial, documentos generados, cotejos y la bitácora del trabajo.",
    "- bitacora.json: bitácora de la organización (ingresos, equipo, ajustes, mantenedores, plantillas, exportaciones).",
    `- archivos/: los ${filesCount} archivos guardados de la organización, con la misma estructura de carpetas:`,
    "    archivos/trabajos/<id>/fuentes/   archivos originales cargados en cada trabajo",
    "    archivos/trabajos/<id>/textos/    texto leído de cada archivo (copia de trabajo)",
    "    archivos/trabajos/<id>/salidas/   documentos generados (Word o borradores en formato de bloques)",
    "    archivos/carpeta/                 carpeta de entrega de la organización",
    "    archivos/plantillas/              plantillas Word propias de la organización",
    "",
    "Los archivos JSON usan codificación UTF-8 y fechas en formato ISO 8601 (hora UTC).",
    "Los montos se guardan como texto con su precisión decimal exacta.",
  ].join("\r\n");
}

function fixedObservations(mism: Array<{ label: string; expected: string; found: string | null }>) {
  return [
    "Junto con saludar, revisado el borrador, se formulan las siguientes observaciones:",
    "",
    ...mism.map((m, i) => `${i + 1}. ${m.label}: el borrador ${m.found === null ? "no permite leer este dato" : `indica "${m.found}"`}; debe decir "${m.expected}".`),
    "",
    "Una vez corregidas, quedo atento al nuevo borrador para otorgar el visto bueno.",
    "",
    "Saludos cordiales.",
  ].join("\n");
}
