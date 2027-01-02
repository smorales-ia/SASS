/**
 * SDK de navegador para las capas de usuario. Tipado contra la API del núcleo.
 *
 *   import { api } from "@capabase/core/client";
 *   const pack = await api.pack();
 */
import type {
  AuditPage,
  AuditQuery,
  AvisoApp,
  CatalogItem,
  CobroConsola,
  CobroHistorial,
  CompareResult,
  Contacto,
  Cuenta,
  DatosAltaOperador,
  DatosInvitacion,
  DetalleEmpresa,
  DocBlock,
  EmpresaResumen,
  EntradaContacto,
  EnvioAvisoPlataforma,
  EstadoCarpeta,
  EstadoTrabajoNocturno,
  Equipo,
  FilaBitacoraPlataforma,
  FolderEntryInfo,
  InboxItem,
  IntakeProposal,
  Invitacion,
  ItemNoche,
  ListaNocheGuardada,
  InvitacionOperador,
  PasoSegundoFactor,
  Job,
  JobParams,
  JobSummary,
  Matrix,
  MonthlyReport,
  NewTrackingLink,
  Org,
  OperadorActual,
  OperadorPlataforma,
  OrgSettings,
  OutputFormat,
  PackInfo,
  PerfilFacturacion,
  Plan,
  PlazoOperacion,
  PreferenciaAviso,
  PreparedReply,
  PreparedSend,
  JobSend,
  EquivalenceProposal,
  SavedEquivalence,
  ProveedorCarpeta,
  PublicUser,
  ReplyKind,
  ResumenPlataforma,
  RespuestaPerfilFacturacion,
  Role,
  SesionActiva,
  Session,
  Stats,
  TerminosPendientes,
  TrackingLink,
  TrackingView,
  VencimientoProximo,
} from "./client-types";
import type { EstadoBienvenida, IdPaso } from "./bienvenida/estado";
import { CODIGO_SESION_INACTIVA } from "./types";

export type * from "./client-types";
export type { EstadoBienvenida, IdPaso as IdPasoBienvenida, PasoBienvenida } from "./bienvenida/estado";
/** Plazos, texto y código del cierre por inactividad (RF-52), la misma fuente que usa el servidor */
export { CODIGO_SESION_INACTIVA, PLAZOS_INACTIVIDAD, PLAZO_INACTIVIDAD_OMISION, SESION_INACTIVA, plazoInactividad } from "./types";
/** Texto del 400 sin aceptar los términos y del error de la casilla sin marcar (RF-55), la misma fuente que usa el servidor */
export { ACEPTAR_TERMINOS } from "./types";
/** Texto del 409 del cierre sin el documento generado (RF-71), la misma fuente que usa el servidor */
export { DOCUMENTO_SIN_GENERAR } from "./types";
/** Aviso y botón de una salida o copia que no llegó a la carpeta y tope de reintentos automáticos (#67 RF-76), la misma fuente que usa el servidor */
export { MAX_REINTENTOS_CARPETA, NO_SE_PUDO_GUARDAR_EN_CARPETA, VOLVER_A_GUARDAR } from "./types";
/** El nombre visible de cada proveedor de la carpeta del cliente (#67 RF-77), la misma fuente que usa el servidor */
export { NOMBRE_PROVEEDOR_CARPETA } from "./types";
/** La carpeta de entrada por omisión y el texto con Google Drive conectado (#67 RF-78), la misma fuente que usa el servidor */
export { CARPETA_VIGILADA_SIN_GOOGLE, RUTA_CARPETA_VIGILADA } from "./types";
/** La marca de cada página de la vista previa de la noche (#67 RF-80), la misma fuente que usa el servidor */
export { BORRADOR_SIN_REVISAR } from "./types";
/** Una lista que llega como lista o como su texto JSON (campos `refs` y `rows` de un mantenedor, RF-61), la misma fuente que usa el servidor */
export { listFrom } from "./engine/values";
/** Tramos de página de un PDF (marca `[Página N]` del lector) y qué archivo es una imagen (RF-65), la misma fuente que usa el servidor */
export { isImageName, pageSpans } from "./engine/values";
/** Qué datos se cotejan según la elección del mantenedor (#66 RF-68), la misma fuente que usa el servidor */
export { compareFieldList, compareFieldsFor } from "./types";
/** Días de aviso de vencimientos (#66 RF-72): los de omisión, los de una empresa y su validación, la misma fuente que usa el servidor */
export { DIAS_AVISO_VENCIMIENTO_OMISION, diasAvisoVencimiento, normalizarDiasAviso } from "./types";
/** Topes de las fechas agregadas y días que muestra «Próximos vencimientos» (#66 RF-72), la misma fuente que usa el servidor */
export { DIAS_PROXIMOS, MAX_NOMBRE_PLAZO, MAX_PLAZOS_AGREGADOS } from "./plazos/plazos";

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

/**
 * Los rótulos de los dos datos de facturación de una empresa de fuera de Chile (RF-44 · respuesta P2, con las palabras de
 * RF-44): los usan el formulario de Empresa y el detalle de la consola
 */
export const ROTULOS_PERFIL_INTERNACIONAL = { pais: "País", nombreLegal: "Nombre legal" } as const;

/** El mensaje canónico de una llamada que no llegó al servidor (sin red); una pantalla que recibe un corte lo reutiliza */
export const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";

/**
 * El mensaje canónico de una respuesta que no se pudo leer (#157): un 200 que no trae JSON, una descarga cortada o
 * cualquier otro fallo del navegador. Ningún texto técnico (`SyntaxError`, página del borde) llega a la pantalla
 */
export const RESPUESTA_INESPERADA = "Algo no salió bien. Inténtalo de nuevo.";

let BASE = "/api";
export function setApiBase(base: string) {
  BASE = base.replace(/\/$/, "");
}

/** Lo que responde `POST account/subscribe` (RF-20, RF-21): ir a pagar a la URL del proveedor o las instrucciones del pago manual */
export type InicioContratacion = { tipo: "redirigir"; url: string } | { tipo: "instrucciones"; texto: string };

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await send(path, init);
  return cuerpoJson<T>(res);
}

/** El cuerpo JSON de una respuesta correcta (#157): si no es JSON, un `ApiError` con el mensaje canónico, nunca el técnico */
async function cuerpoJson<T>(res: Response): Promise<T> {
  try {
    return (await res.json()) as T;
  } catch {
    throw new ApiError(res.status, RESPUESTA_INESPERADA);
  }
}

/** Los bytes de una descarga (#157): una lectura cortada tampoco deja salir el texto técnico del navegador */
async function cuerpoBinario(res: Response): Promise<Blob> {
  try {
    return await res.blob();
  } catch {
    throw new ApiError(res.status, RESPUESTA_INESPERADA);
  }
}

/** Hace la llamada y convierte una respuesta de error en `ApiError` con el mensaje del núcleo tal cual */
async function send(path: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { credentials: "same-origin", ...init, headers: init.body instanceof FormData ? init.headers : { "Content-Type": "application/json", ...(init.headers ?? {}) } });
  } catch {
    throw new ApiError(0, SIN_CONEXION);
  }
  if (!res.ok) {
    let msg = RESPUESTA_INESPERADA;
    let code: string | undefined;
    try {
      const j = await res.json();
      msg = j.error ?? msg;
      code = j.code;
    } catch {
      /* respuesta sin JSON */
    }
    // `detail.code` dice el motivo; un cierre por inactividad (RF-52) se avisa en cualquier ruta, también `/auth/me`
    if (res.status === 401 && typeof window !== "undefined" && (!path.startsWith("/auth/") || code === CODIGO_SESION_INACTIVA)) {
      window.dispatchEvent(new CustomEvent("capabase:unauthorized", { detail: { code } }));
    }
    throw new ApiError(res.status, msg, code);
  }
  return res;
}

const jsonBody = (b: unknown) => JSON.stringify(b ?? {});

export interface JobListQuery {
  q?: string;
  status?: string;
  template?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
  /** El ítem elegido de cada mantenedor, `{ <catálogo>: <itemId> }` (RF-62): viaja como `sel.<catálogo>` */
  selections?: Record<string, string>;
  /** `true`: solo las archivadas (RF-62); sin él o `false`, solo las activas */
  archived?: boolean;
  /** Etapa o etapas separadas por coma (#66 RF-67): viaja como `stage` */
  stage?: string;
}

/** Los filtros de la lista en la URL (RF-62): `selections` viaja como `sel.<catálogo>` y `archived` como `archived=1` */
function paramsDeLista(q: JobListQuery): URLSearchParams {
  const { selections, archived, ...rest } = q;
  const p = new URLSearchParams();
  Object.entries(rest).forEach(([k, v]) => v !== undefined && v !== "" && p.set(k, String(v)));
  Object.entries(selections ?? {}).forEach(([cat, itemId]) => itemId && p.set(`sel.${cat}`, itemId));
  if (archived) p.set("archived", "1");
  return p;
}

export const api = {
  // sesión
  health: () => request<{ ok: boolean; pack: string; ai: string }>("/health"),
  pack: () => request<PackInfo>("/pack"),
  /**
   * Entra con correo y contraseña: la sesión, el paso del segundo factor si la persona lo tiene o su empresa lo exige
   * (RF-51), o `{ terminosPendientes: true }` si la versión de los términos cambió (RF-55): se repite con
   * `{ aceptaTerminos: true }`
   */
  login: (email: string, password: string, opciones: { aceptaTerminos?: boolean } = {}) =>
    request<Session | PasoSegundoFactor | TerminosPendientes>("/auth/login", {
      method: "POST",
      body: jsonBody({ email, password, ...(opciones.aceptaTerminos ? { aceptaTerminos: true } : {}) }),
    }),
  /** Segundo paso de entrar (RF-51): el `challenge` y el código de la app o uno de respaldo; al inscribir, trae los códigos */
  loginTotp: (challenge: string, code: string) =>
    request<Session & { backupCodes?: string[] }>("/auth/login/totp", { method: "POST", body: jsonBody({ challenge, code }) }),
  /**
   * Crea la cuenta del alta pendiente con Google (RF-50) con el nombre de la empresa y abre la sesión. `aceptaTerminos`:
   * la casilla de los términos (RF-55); sin él, el cuerpo no lleva la clave
   */
  googleSignup: (orgName: string, aceptaTerminos?: boolean) =>
    request<Session>("/auth/google/cuenta", { method: "POST", body: jsonBody({ orgName, ...(aceptaTerminos ? { aceptaTerminos: true } : {}) }) }),
  // segundo factor propio (RF-51)
  /** Un secreto nuevo para la app de autenticación; queda pendiente hasta confirmarlo con `totpEnable` */
  totpSetup: () => request<{ secret: string; otpauth: string }>("/auth/totp/setup", { method: "POST" }),
  /** Activa el segundo factor con el primer código; entrega los 10 códigos de respaldo */
  totpEnable: (code: string) => request<{ backupCodes: string[] }>("/auth/totp/enable", { method: "POST", body: jsonBody({ code }) }),
  /** Desactiva el segundo factor propio con un código vigente; 409 si la empresa lo exige */
  totpDisable: (code: string) => request<{ ok: true }>("/auth/totp/disable", { method: "POST", body: jsonBody({ code }) }),
  /** 10 códigos de respaldo nuevos con un código vigente; los anteriores dejan de servir */
  totpBackupCodes: (code: string) => request<{ backupCodes: string[] }>("/auth/totp/backup-codes", { method: "POST", body: jsonBody({ code }) }),
  /** Crea la cuenta; `aceptaTerminos`: la casilla de los términos, si el producto los tiene (RF-55) */
  /** `l`: el token del embudo de venta que trajo `/crear-cuenta?l=` (issue #82), tal cual */
  register: (input: { orgName: string; name: string; email: string; password: string; aceptaTerminos?: boolean; l?: string }) => request<Session>("/auth/register", { method: "POST", body: jsonBody(input) }),
  logout: () => request<{ ok: true }>("/auth/logout", { method: "POST" }),
  me: () => request<Session>("/auth/me"),
  updateProfile: (input: { name?: string; password?: string; currentPassword?: string }) => request<PublicUser>("/auth/profile", { method: "PATCH", body: jsonBody(input) }),
  /** Cambia la contraseña de la persona de la sesión (RF-04): exige la actual y cierra sus demás sesiones */
  changePassword: (current: string, next: string) => request<{ ok: true }>("/auth/password", { method: "POST", body: jsonBody({ current, next }) }),
  /** Las sesiones abiertas de la persona (RF-04); `actual` marca la de esta consulta */
  sessions: () => request<SesionActiva[]>("/auth/sessions"),
  /** Cierra una sesión propia (RF-04) */
  closeSession: (id: string) => request<{ ok: true }>(`/auth/sessions/${encodeURIComponent(id)}`, { method: "DELETE" }),
  /** Cierra todas las sesiones propias menos la actual (RF-04) */
  closeOtherSessions: () => request<{ ok: true }>("/auth/sessions/close-others", { method: "POST" }),

  // enlaces del correo (RF-06…RF-09) y días de prueba (RF-11)
  /** Confirma el correo con el token del enlace; sin sesión */
  verifyEmail: (token: string) => request<{ ok: true }>("/auth/verify", { method: "POST", body: jsonBody({ token }) }),
  /** Envía otro enlace de confirmación a la persona de la sesión */
  resendVerification: () => request<{ ok: true }>("/auth/verify/resend", { method: "POST" }),
  /** Pide un enlace para crear una contraseña nueva; responde lo mismo esté o no registrado el correo */
  forgotPassword: (email: string) => request<{ ok: boolean; mensaje: string }>("/auth/forgot", { method: "POST", body: jsonBody({ email }) }),
  /** Crea la contraseña nueva con el token del enlace; no abre sesión */
  resetPassword: (token: string, password: string) => request<{ ok: true }>("/auth/reset", { method: "POST", body: jsonBody({ token, password }) }),
  /** Lo que ve la persona invitada antes de aceptar */
  invitation: (token: string) => request<DatosInvitacion>(`/auth/invitation/${encodeURIComponent(token)}`),
  /** Acepta la invitación y abre la sesión; `aceptaTerminos`: la casilla de los términos, si el producto los tiene (RF-55) */
  acceptInvitation: (token: string, input: { name: string; password: string; aceptaTerminos?: boolean }) =>
    request<Session>(`/auth/invitation/${encodeURIComponent(token)}/accept`, { method: "POST", body: jsonBody(input) }),
  /** Días de prueba que entrega `GET plans`; si no llega un entero mayor que 0, 0 */
  trialDays: async () => {
    const { diasPrueba } = await request<{ diasPrueba?: unknown }>("/plans");
    return typeof diasPrueba === "number" && Number.isInteger(diasPrueba) && diasPrueba > 0 ? diasPrueba : 0;
  },

  // panel
  stats: () => request<Stats>("/stats"),

  // trabajos
  listJobs: (q: JobListQuery = {}) => request<{ items: JobSummary[]; total: number; page: number; pageSize: number }>(`/jobs?${paramsDeLista(q)}`),
  /** La lista filtrada en Excel (#66 RF-74): los mismos filtros de `listJobs`, sin paginar; solo editor o admin */
  exportJobs: async (q: Omit<JobListQuery, "page" | "pageSize"> = {}) => {
    const { page: _p, pageSize: _s, ...filtros } = q as JobListQuery;
    return cuerpoBinario(await send(`/jobs/export?${paramsDeLista(filtros)}`));
  },
  /** La vista mensual (#66 RF-74) de `month` («AAAA-MM»); sin él, la del mes actual */
  monthlyReport: (month?: string) => request<MonthlyReport>(`/reports/monthly${month ? `?${new URLSearchParams({ month })}` : ""}`),
  /** `selectionRows` (RF-61): la fila elegida de un campo `rows` del ítem elegido, `{ "<catálogo>.<campo>": "<primera columna>" }` */
  createJob: (input: { templateId: string; name?: string; selections?: Record<string, string>; selectionRows?: Record<string, string>; params?: JobParams }) => request<Job>("/jobs", { method: "POST", body: jsonBody(input) }),
  getJob: (id: string) => request<Job>(`/jobs/${id}`),
  /**
   * `archived` (RF-62): `true` archiva y `false` recupera la operación. `stage` y `assignee` (#66 RF-67): una persona
   * cambia la etapa o el responsable (id de un miembro de su empresa)
   */
  updateJob: (id: string, patch: { name?: string; params?: JobParams; selections?: Record<string, string>; templateId?: string; archived?: boolean; stage?: string; assignee?: string }) =>
    request<Job>(`/jobs/${id}`, { method: "PATCH", body: jsonBody(patch) }),
  deleteJob: (id: string) => request<{ ok: true }>(`/jobs/${id}`, { method: "DELETE" }),

  uploadFiles: (id: string, files: File[] | FileList) => {
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append("files", f));
    return request<{ job: Job; rejected: Array<{ name: string; reason: string }> }>(`/jobs/${id}/files`, { method: "POST", body: fd });
  },
  /** Subida con progreso por archivo (XMLHttpRequest) */
  uploadFileWithProgress: (id: string, file: File, onProgress: (pct: number) => void) =>
    new Promise<{ job: Job; rejected: Array<{ name: string; reason: string }> }>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const fd = new FormData();
      fd.append("files", file);
      xhr.open("POST", `${BASE}/jobs/${id}/files`);
      xhr.withCredentials = true;
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText);
          if (xhr.status >= 200 && xhr.status < 300) resolve(data);
          else reject(new ApiError(xhr.status, data.error ?? "No pudimos subir el archivo"));
        } catch {
          reject(new ApiError(xhr.status, "No pudimos subir el archivo"));
        }
      };
      xhr.onerror = () => reject(new ApiError(0, "Se cortó la conexión al subir el archivo"));
      xhr.send(fd);
    }),
  removeFile: (id: string, fileId: string) => request<Job>(`/jobs/${id}/files/${fileId}`, { method: "DELETE" }),
  /** Corrige el tipo de un archivo (RF-63): la lectura y la IA ya no lo cambian */
  setFileType: (id: string, fileId: string, documentType: string) => request<Job>(`/jobs/${id}/files/${fileId}`, { method: "PATCH", body: jsonBody({ documentType }) }),
  /** Confirma con motivo que un insumo de otra persona corresponde (RF-64) */
  confirmFileIdentity: (id: string, fileId: string, reason: string) => request<Job>(`/jobs/${id}/files/${fileId}/confirm-identity`, { method: "POST", body: jsonBody({ reason }) }),
  fileUrl: (id: string, fileId: string, download = false) => `${BASE}/jobs/${id}/files/${fileId}${download ? "?download=1" : ""}`,
  fileText: (id: string, fileId: string) => request<{ text: string; status: string }>(`/jobs/${id}/files/${fileId}/text`),

  folderListing: (id: string) => request<{ folder: string | null; created?: boolean; entries: Array<FolderEntryInfo & { supported: boolean; alreadyAdded: boolean }> }>(`/jobs/${id}/folder`),
  importFromFolder: (id: string, paths: string[]) => request<Job>(`/jobs/${id}/folder/import`, { method: "POST", body: jsonBody({ paths }) }),
  browseFolder: (path = "") => request<{ path: string; entries: FolderEntryInfo[] }>(`/folder?path=${encodeURIComponent(path)}`),

  process: (id: string) => request<Job>(`/jobs/${id}/process`, { method: "POST" }),
  reviewFields: (id: string, changes: Record<string, { value?: string | null; confirmed?: boolean }>) => request<Job>(`/jobs/${id}/fields`, { method: "PATCH", body: jsonBody({ changes }) }),
  approve: (id: string) => request<Job>(`/jobs/${id}/approve`, { method: "POST" }),
  regenerate: (id: string, params?: JobParams) => request<Job>(`/jobs/${id}/regenerate`, { method: "POST", body: jsonBody({ params }) }),
  cancel: (id: string) => request<Job>(`/jobs/${id}/cancel`, { method: "POST" }),
  feedback: (id: string, rating: "up" | "down", comment?: string) => request<Job>(`/jobs/${id}/feedback`, { method: "POST", body: jsonBody({ rating, comment }) }),

  // plazos y vencimientos (#66 RF-72): sin `plazos` en el pack, la lista llega vacía y guardar responde 404
  /** Los tipos del pack con su fecha (o `null`) y las fechas agregadas */
  jobPlazos: (id: string) => request<{ plazos: PlazoOperacion[] }>(`/jobs/${id}/plazos`),
  /** Reemplaza la lista entera: un tipo `{ tipo, fecha }`, una agregada `{ id?, nombre, fecha }` (sin `id`, nueva) */
  saveJobPlazos: (id: string, plazos: Array<{ tipo?: string; id?: string; nombre?: string; fecha: string | null }>) =>
    request<{ plazos: PlazoOperacion[] }>(`/jobs/${id}/plazos`, { method: "PUT", body: jsonBody({ plazos }) }),
  /** Lo que vence en los próximos 14 días en los trabajos no archivados de la empresa, por fecha */
  proximosVencimientos: () => request<{ items: VencimientoProximo[] }>("/plazos/proximos"),

  // enlaces de seguimiento (#66 RF-73): listar, todo rol; crear y anular, editor o admin con la cuenta activa
  /** Los enlaces vigentes del trabajo, del más nuevo al más antiguo, sin token */
  trackingLinks: (id: string) => request<{ items: TrackingLink[] }>(`/jobs/${id}/seguimiento`),
  /** Crea un enlace: su `url` (con el token) sale solo en esta respuesta */
  createTrackingLink: (id: string) => request<NewTrackingLink>(`/jobs/${id}/seguimiento`, { method: "POST", body: jsonBody({}) }),
  /** Anula un enlace vigente del trabajo */
  revokeTrackingLink: (id: string, enlaceId: string) => request<{ ok: true }>(`/jobs/${id}/seguimiento/${encodeURIComponent(enlaceId)}`, { method: "DELETE" }),
  /** Vista pública de un enlace (sin sesión); vencido o anulado, 410 con su mensaje */
  trackingView: (token: string) => request<TrackingView>(`/seguimiento/${encodeURIComponent(token)}`),

  outputUrl: (id: string, outputId: string, format: OutputFormat, download = true) => `${BASE}/jobs/${id}/outputs/${outputId}?format=${format}${download ? "&download=1" : ""}`,
  outputBlocks: (id: string, outputId: string) => request<DocBlock[]>(`/jobs/${id}/outputs/${outputId}?format=blocks`),
  /** «Volver a guardar» una salida en la carpeta (#67 RF-76): un intento, editor o admin; devuelve el trabajo */
  saveOutputToFolder: (id: string, outputId: string) => request<Job>(`/jobs/${id}/outputs/${encodeURIComponent(outputId)}/folder`, { method: "POST", body: jsonBody({}) }),

  // trabajo nocturno (#67 RF-80): apagado, la lista llega vacía y lo demás responde 404
  /** La lista «Para la noche» y el resultado de la última noche (todo rol) */
  night: () => request<EstadoTrabajoNocturno>("/night"),
  /** Reemplaza la lista por `jobIds`, en ese orden (editor con la cuenta activa); dice cuáles no entraron y qué les falta */
  saveNight: (jobIds: string[]) => request<ListaNocheGuardada>("/night", { method: "PUT", body: jsonBody({ jobIds }) }),
  /** «Ahora»: procesa la lista ya, en su orden, por el camino de día; devuelve lo que quedó en la lista */
  nightNow: () => request<{ cola: ItemNoche[] }>("/night/now", { method: "POST" }),
  /** Los bloques de la vista previa de la noche, marcados «Borrador sin revisar»: no se descarga */
  nightPreview: async (id: string) => (await request<{ blocks: DocBlock[] }>(`/jobs/${encodeURIComponent(id)}/night-preview`)).blocks,

  compare: (id: string, file: File, configId?: string) => {
    const fd = new FormData();
    fd.append("file", file);
    if (configId) fd.append("configId", configId);
    return request<CompareResult>(`/jobs/${id}/compare`, { method: "POST", body: fd });
  },
  /** #66 RF-70: la respuesta de un cotejo lista para confirmar (destinatarios a la vista; `tipo` es el sugerido) */
  compareReply: (id: string, compareId: string) => request<PreparedReply>(`/jobs/${id}/compare/${encodeURIComponent(compareId)}/reply`),
  /** #66 RF-70: envía la respuesta con el texto exacto y el tipo que confirmó la persona; devuelve el cotejo con su envío */
  sendCompareReply: (id: string, compareId: string, input: { texto: string; tipo: ReplyKind }) =>
    request<CompareResult>(`/jobs/${id}/compare/${encodeURIComponent(compareId)}/reply`, { method: "POST", body: jsonBody(input) }),

  // correo de entrada «Por asociar» (#66 RF-69): sin el correo de entrada configurado, las tres responden 404
  inbox: () => request<{ address: string; items: InboxItem[] }>("/inbox"),
  /** Con adjunto coteja como la persona (`comparison`); sin adjunto solo asocia (`comparison: null`) */
  associateInboxMail: (id: string, jobId: string) =>
    request<{ jobId: string; comparison: CompareResult | null }>(`/inbox/${encodeURIComponent(id)}/associate`, { method: "POST", body: jsonBody({ jobId }) }),
  /** Borra el correo y su adjunto, sin vuelta atrás */
  discardInboxMail: (id: string) => request<{ ok: true }>(`/inbox/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // envío del documento generado (#67 RF-81): una plantilla sin `send` responde 404
  /** El envío listo para confirmar: destinatarios del mantenedor, sobre, texto fijo y adjunto (`motivo` si no se puede) */
  prepareSend: (id: string) => request<PreparedSend>(`/jobs/${encodeURIComponent(id)}/send`),
  /** Envía la salida Word con el texto exacto al ítem elegido del mantenedor; devuelve el envío registrado */
  sendOutput: (id: string, input: { destinoId: string; texto: string }) => request<JobSend>(`/jobs/${encodeURIComponent(id)}/send`, { method: "POST", body: jsonBody(input) }),

  // correcciones que se repiten (#67 RF-82)
  /** Las propuestas de equivalencia de la persona de la sesión */
  equivalenceProposals: () => request<{ proposals: EquivalenceProposal[] }>("/equivalences"),
  /** Guarda la propuesta como equivalencia de la empresa: se aplica en las próximas lecturas */
  acceptEquivalence: (id: string) => request<{ id: string; status: "aceptada" }>(`/equivalences/${encodeURIComponent(id)}/accept`, { method: "POST" }),
  /** Descarta la propuesta: no se vuelve a proponer */
  dismissEquivalence: (id: string) => request<{ id: string; status: "descartada" }>(`/equivalences/${encodeURIComponent(id)}/dismiss`, { method: "POST" }),
  /** Las equivalencias aceptadas de la empresa */
  savedEquivalences: () => request<{ equivalences: SavedEquivalence[] }>("/equivalences/accepted"),
  /** Quita una equivalencia aceptada: deja de aplicarse en las próximas lecturas, sin cambiar lo ya leído */
  removeEquivalence: (id: string) => request<{ ok: true }>(`/equivalences/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // cierre dentro del mismo trabajo (#66 RF-71): un archivo por petición
  uploadClosingFile: (id: string, file: File) => {
    const fd = new FormData();
    fd.append("files", file);
    return request<{ job: Job; rejected: Array<{ name: string; reason: string }> }>(`/jobs/${id}/closing/files`, { method: "POST", body: fd });
  },
  processClosing: (id: string) => request<Job>(`/jobs/${id}/closing/process`, { method: "POST" }),
  approveClosing: (id: string) => request<Job>(`/jobs/${id}/closing/approve`, { method: "POST" }),

  // plantillas Word propias
  listTemplates: () => request<Array<{ id: string; name: string; hidden: boolean; editable: boolean; custom: boolean }>>("/templates"),
  templateDocxUrl: (templateId: string) => `${BASE}/templates/${templateId}/docx`,
  uploadTemplateDocx: (templateId: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<{ ok: true }>(`/templates/${templateId}/docx`, { method: "PUT", body: fd });
  },
  resetTemplateDocx: (templateId: string) => request<{ ok: true }>(`/templates/${templateId}/docx`, { method: "DELETE" }),

  // matrices por ítem de mantenedor (RF-58): plantillas con `matrixBy`
  listMatrices: (templateId: string) => request<Matrix[]>(`/templates/${templateId}/matrices`),
  /** Sube una matriz en borrador; `selections` lleva el id del ítem principal y, si se eligió, el del opcional */
  uploadMatrix: (templateId: string, file: File, selections: Record<string, string>) => {
    const fd = new FormData();
    fd.append("file", file);
    for (const [k, v] of Object.entries(selections)) fd.append(k, v);
    return request<Matrix>(`/templates/${templateId}/matrices`, { method: "POST", body: fd });
  },
  setMatrixStatus: (templateId: string, matrixId: string, status: "vigente" | "retirada") =>
    request<Matrix>(`/templates/${templateId}/matrices/${matrixId}`, { method: "PATCH", body: jsonBody({ status }) }),
  /** Propone un trabajo desde un documento (RF-66), en plantillas con `intake`: lee el archivo sin guardarlo ni crear nada */
  proposeFromFile: (templateId: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<IntakeProposal>(`/templates/${templateId}/intake`, { method: "POST", body: fd });
  },

  // mantenedores
  listCatalog: (catalogId: string) => request<CatalogItem[]>(`/catalogs/${catalogId}`),
  createCatalogItem: (catalogId: string, data: Record<string, string>) => request<CatalogItem>(`/catalogs/${catalogId}`, { method: "POST", body: jsonBody(data) }),
  updateCatalogItem: (catalogId: string, itemId: string, data: Record<string, string>) => request<CatalogItem>(`/catalogs/${catalogId}/${itemId}`, { method: "PATCH", body: jsonBody(data) }),
  deleteCatalogItem: (catalogId: string, itemId: string) => request<{ ok: true }>(`/catalogs/${catalogId}/${itemId}`, { method: "DELETE" }),

  // equipo y ajustes
  /** Las personas de la organización y sus invitaciones pendientes */
  team: () => request<Equipo>("/team"),
  /** Crea una invitación y envía el enlace por correo a la persona (vence en 7 días) */
  invite: (input: { email: string; name?: string; role: Role }) => request<Invitacion>("/team", { method: "POST", body: jsonBody(input) }),
  setRole: (userId: string, role: Role) => request<PublicUser>(`/team/${userId}`, { method: "PATCH", body: jsonBody({ role }) }),
  removeMember: (userId: string) => request<{ ok: true }>(`/team/${userId}`, { method: "DELETE" }),
  /** Quita el segundo factor de otra persona de la empresa (RF-51, solo admin) */
  removeMemberTotp: (userId: string) => request<{ ok: true }>(`/team/${encodeURIComponent(userId)}/totp`, { method: "DELETE" }),
  /** Envía al miembro un enlace para crear una contraseña nueva; la actual sigue valiendo hasta que la cambie */
  sendResetLink: (userId: string) => request<{ ok: true }>(`/team/${userId}/reset-link`, { method: "POST" }),
  /** Vuelve a enviar una invitación pendiente (RF-08, solo admin) */
  resendInvitation: (id: string) => request<{ ok: true }>(`/team/invitations/${encodeURIComponent(id)}/resend`, { method: "POST" }),
  /** Anula una invitación pendiente: su enlace deja de servir (RF-08, solo admin) */
  cancelInvitation: (id: string) => request<{ ok: true }>(`/team/invitations/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // cuenta, facturación y avisos por correo
  /** Estado de la cuenta de la empresa: plan, uso y límites (RF-11) */
  account: () => request<Cuenta>("/account"),
  /**
   * Datos de facturación de la empresa (RF-19, solo admin); campo sin dato: `""`. Con Lemon Squeezy elegido trae
   * `internacional: true`: el formulario pide país y nombre legal (RF-44 · respuesta P2)
   */
  billingProfile: () => request<RespuestaPerfilFacturacion>("/account/billing-profile"),
  /** Guarda los datos de facturación (RF-19, solo admin); el núcleo valida el RUT y el correo */
  saveBillingProfile: (input: PerfilFacturacion) => request<PerfilFacturacion>("/account/billing-profile", { method: "PUT", body: jsonBody(input) }),

  // plan y cobros (RF-10, RF-20…RF-24)
  /** Los planes del catálogo (RF-10) */
  plans: async () => (await request<{ items: Plan[] }>("/plans")).items,
  /** Envía un mensaje desde la página de contacto (RF-54), sin sesión; responde con el texto que se muestra */
  contact: (input: EntradaContacto) => request<{ mensaje: string }>("/contacto", { method: "POST", body: jsonBody(input) }),
  /** Contrata un plan (RF-20, RF-21, solo admin): la URL de pago del proveedor o las instrucciones del pago manual */
  subscribe: (planId: string) => request<InicioContratacion>("/account/subscribe", { method: "POST", body: jsonBody({ planId }) }),
  /** Programa el cambio de plan desde el próximo período (RF-24, solo admin) */
  changePlan: (planId: string) => request<{ ok: true }>("/account/change-plan", { method: "POST", body: jsonBody({ planId }) }),
  /** Cancela el plan al final del período (RF-24, solo admin) */
  cancelPlan: () => request<{ ok: true }>("/account/cancel", { method: "POST" }),
  /** Deja sin efecto una cancelación pendiente (RF-24, solo admin) */
  resumePlan: () => request<{ ok: true }>("/account/resume", { method: "POST" }),
  /** Historial de cobros de la empresa (RF-22, solo admin), del más reciente al más antiguo */
  payments: async () => (await request<{ items: CobroHistorial[] }>("/account/payments")).items,
  /** La factura PDF de un cobro (RF-22, solo admin) */
  paymentInvoice: async (id: string) => cuerpoBinario(await send(`/account/payments/${encodeURIComponent(id)}/invoice`)),
  // avisos de la app (RF-25)
  /** Los avisos de la app de la persona de la sesión, del más nuevo al más viejo, y cuántos no leyó */
  notifications: () => request<{ items: AvisoApp[]; unread: number }>("/notifications"),
  /** Marca leído un aviso de la app de la persona de la sesión */
  readNotification: (id: string) => request<{ ok: true }>(`/notifications/${encodeURIComponent(id)}/read`, { method: "POST" }),
  /** Marca leídos todos los avisos de la app de la persona de la sesión */
  readAllNotifications: () => request<{ ok: true }>("/notifications/read-all", { method: "POST" }),
  /** Qué avisos recibe por correo la persona de la sesión (RF-27); los bloqueados no se apagan */
  notificationPreferences: () => request<{ items: PreferenciaAviso[] }>("/notifications/preferences"),
  /** Guarda solo los eventos nombrados (`{ evento: boolean }`) de la persona de la sesión (RF-27) */
  saveNotificationPreferences: (correo: Record<string, boolean>) =>
    request<{ items: PreferenciaAviso[] }>("/notifications/preferences", { method: "PUT", body: jsonBody({ correo }) }),
  // bienvenida (RF-31, RF-32)
  /** Los pasos de la bienvenida de la empresa y si la persona ocultó la lista */
  onboarding: () => request<EstadoBienvenida>("/onboarding"),
  /** Deja un paso para después; el núcleo solo deja omitir `equipo` (solo admin) */
  skipOnboardingStep: (paso: IdPaso) => request<EstadoBienvenida>("/onboarding/skip", { method: "POST", body: jsonBody({ paso }) }),
  /** Oculta la lista de primeros pasos (solo admin); no tiene vuelta atrás */
  hideOnboarding: () => request<EstadoBienvenida>("/onboarding/hide", { method: "POST" }),
  /** Crea el trabajo de muestra; sin muestras en el producto responde 404 */
  createSampleJob: () => request<{ id: string }>("/onboarding/sample-job", { method: "POST" }),

  // carpeta del cliente (#67 RF-77, solo admin): interna, OneDrive o Google Drive
  /** El estado de la carpeta de la empresa y los proveedores disponibles; nunca trae la credencial */
  folderConnection: () => request<EstadoCarpeta>("/carpeta"),
  /** La URL de autorización del proveedor, a la que la pantalla redirige; sin las variables del proveedor, 404 */
  connectFolder: (input: { proveedor: ProveedorCarpeta; carpeta: string }) => request<{ url: string }>("/carpeta/conectar", { method: "POST", body: jsonBody(input) }),
  /** Desconecta la carpeta (vuelve a la interna) y devuelve el estado nuevo */
  disconnectFolder: () => request<EstadoCarpeta>("/carpeta", { method: "DELETE" }),

  settings: () => request<Org>("/settings"),
  /** `carpetaVigilada` (#67 RF-78) va sin `activadaPor`: lo pone el servidor */
  updateSettings: (patch: Omit<Partial<OrgSettings>, "carpetaVigilada"> & { orgName?: string; carpetaVigilada?: { activa: boolean; ruta?: string } }) =>
    request<Org>("/settings", { method: "PATCH", body: jsonBody(patch) }),

  // privacidad (solo admin)
  /** URL de descarga del .zip con todos los datos de la organización */
  exportOrgUrl: () => `${BASE}/org/export`,
  /** Baja completa de la organización; `confirmacion` debe ser su nombre exacto. Cierra la sesión. */
  deleteOrg: (confirmacion: string) => request<{ ok: true }>("/org", { method: "DELETE", body: jsonBody({ confirmacion }) }),
  /** Bitácora unificada (organización y trabajos), del evento más reciente al más antiguo */
  audit: (q: AuditQuery = {}) => {
    const p = new URLSearchParams();
    Object.entries(q).forEach(([k, v]) => v !== undefined && v !== "" && p.set(k, String(v)));
    return request<AuditPage>(`/audit?${p}`);
  },

  /**
   * Consola del operador de la plataforma (RF-14…RF-17 y `GET plataforma/me`). Su sesión es una cookie propia que el
   * núcleo pone al entrar en dos pasos; fuera de las IP permitidas toda ruta responde 404.
   */
  plataforma: {
    /** El operador de la sesión: nombre y correo (401 sin sesión de operador) */
    me: () => request<OperadorActual>("/plataforma/me"),
    /** Indicadores de la plataforma; montos como texto canónico (RN-05) */
    summary: () => request<ResumenPlataforma>("/plataforma/summary"),
    /** Empresas con búsqueda y filtros que aplica el núcleo; un filtro vacío no se envía */
    orgs: async (filtro: FiltroEmpresas = {}) => (await request<{ items: EmpresaResumen[] }>(`/plataforma/orgs${consulta(filtro)}`)).items,
    org: (id: string) => request<DetalleEmpresa>(`/plataforma/orgs/${encodeURIComponent(id)}`),
    /** Todos los planes, también los ocultos */
    plans: async () => (await request<{ items: Plan[] }>("/plataforma/plans")).items,
    payments: async (filtro: FiltroCobros = {}) => (await request<{ items: CobroConsola[] }>(`/plataforma/payments${consulta(filtro)}`)).items,
    notifications: async (filtro: { estado?: string } = {}) =>
      (await request<{ items: EnvioAvisoPlataforma[] }>(`/plataforma/notifications${consulta(filtro)}`)).items,
    audit: async () => (await request<{ items: FilaBitacoraPlataforma[] }>("/plataforma/audit")).items,
    operators: async () => (await request<{ items: OperadorPlataforma[] }>("/plataforma/operators")).items,
    /** Mensajes de la página de contacto (RF-54), del más nuevo al más viejo */
    contacts: async () => (await request<{ items: Contacto[] }>("/plataforma/contacts")).items,
    /** Marca un mensaje de contacto como respondido; repetirlo no cambia la primera fecha */
    markContactAnswered: (id: string) => request<{ ok: true }>(`/plataforma/contacts/${encodeURIComponent(id)}/answered`, { method: "POST" }),

    // alta y entrada en dos pasos (sin sesión)
    /** Datos para inscribir la app de autenticación; 410 si el enlace venció o ya se usó */
    setupInfo: (token: string) => request<DatosAltaOperador>(`/plataforma/auth/setup/${encodeURIComponent(token)}`),
    /** Completa el alta y entrega los 8 códigos de respaldo */
    completeSetup: (token: string, input: { name: string; password: string; code: string }) =>
      request<{ backupCodes: string[] }>(`/plataforma/auth/setup/${encodeURIComponent(token)}`, { method: "POST", body: jsonBody(input) }),
    /** Paso 1: correo y contraseña; el `challenge` sirve para el paso 2 */
    login: (email: string, password: string) => request<{ challenge: string }>("/plataforma/auth/login", { method: "POST", body: jsonBody({ email, password }) }),
    /** Paso 2: el código de la app o uno de respaldo; abre la sesión del operador */
    verifyCode: (challenge: string, code: string) => request<{ ok: true }>("/plataforma/auth/totp", { method: "POST", body: jsonBody({ challenge, code }) }),
    logout: () => request<{ ok: true }>("/plataforma/auth/logout", { method: "POST" }),

    // acciones sobre una empresa (RF-16, RF-17): todas con motivo
    orgAction: (id: string, accion: AccionEmpresaPlataforma, cuerpo: Record<string, unknown> & { motivo: string }) =>
      request<unknown>(`/plataforma/orgs/${encodeURIComponent(id)}/${accion}`, { method: "POST", body: jsonBody(cuerpo) }),
    /** Habilita o deshabilita el trabajo nocturno de la empresa, con motivo (#67 RF-80) */
    nightWork: (id: string, habilitado: boolean, motivo: string) =>
      request<{ trabajoNocturno: boolean }>(`/plataforma/orgs/${encodeURIComponent(id)}/night-work`, { method: "POST", body: jsonBody({ habilitado, motivo }) }),
    /** Entrar como soporte: deja la cookie de usuario de la app por 30 minutos, solo lectura */
    impersonate: (id: string, motivo: string) =>
      request<{ ok: true }>(`/plataforma/orgs/${encodeURIComponent(id)}/impersonate`, { method: "POST", body: jsonBody({ motivo }) }),

    // planes, cobros, avisos y operadores (RF-14, RF-16)
    createPlan: (plan: Plan) => request<Plan>("/plataforma/plans", { method: "POST", body: jsonBody(plan) }),
    updatePlan: (id: string, cambios: Partial<Omit<Plan, "id">>) =>
      request<Plan>(`/plataforma/plans/${encodeURIComponent(id)}`, { method: "PATCH", body: jsonBody(cambios) }),
    /** Anula un cobro manual con su motivo */
    voidPayment: (id: string, motivo: string) =>
      request<CobroConsola>(`/plataforma/payments/${encodeURIComponent(id)}`, { method: "PATCH", body: jsonBody({ estado: "anulado", motivo }) }),
    /** Registra el folio y el PDF de la factura de un cobro (RF-22) */
    uploadInvoice: (id: string, folio: string, file: File) => {
      const fd = new FormData();
      fd.append("folio", folio);
      fd.append("file", file);
      return request<CobroConsola>(`/plataforma/payments/${encodeURIComponent(id)}/invoice`, { method: "PUT", body: fd });
    },
    retryNotification: (id: string) => request<unknown>(`/plataforma/notifications/${encodeURIComponent(id)}/retry`, { method: "POST" }),
    /** Invita a un operador por correo; `enlace` llega solo con el proveedor de correo `consola` */
    inviteOperator: (email: string) => request<InvitacionOperador>("/plataforma/operators", { method: "POST", body: jsonBody({ email }) }),
    deactivateOperator: (id: string) => request<{ ok: true }>(`/plataforma/operators/${encodeURIComponent(id)}`, { method: "DELETE" }),
  },
};

/** Ruta de una acción sobre una empresa en `POST plataforma/orgs/:id/<acción>` (RF-16) */
export type AccionEmpresaPlataforma = "suspend" | "reactivate" | "change-plan" | "extend-trial" | "payments" | "sync";
export interface FiltroEmpresas {
  q?: string;
  estado?: string;
  plan?: string;
}
export interface FiltroCobros {
  estado?: string;
  periodo?: string;
}

/** `?a=1&b=2` con los filtros que traen valor; sin ninguno, `""` */
function consulta(filtro: object): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(filtro)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  const texto = p.toString();
  return texto ? `?${texto}` : "";
}
