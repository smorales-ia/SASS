/**
 * Contrato del núcleo (capabase_core).
 *
 * Un SaaS = núcleo + "Pack" de nicho + interfaz visual.
 * El Pack describe el dominio (qué documentos entran, qué datos se leen,
 * qué documentos salen y con qué reglas); el núcleo hace todo el trabajo:
 * leer, extraer, validar, pedir revisión humana, generar y entregar.
 */

// ───────────────────────── Campos y datos ─────────────────────────

export type FieldType =
  | "text"
  | "longtext"
  | "number"
  | "money" // montos (UF, pesos): se guardan con todos sus decimales
  | "percent"
  | "date"
  | "rut" // identificador tributario chileno (con dígito verificador)
  | "email"
  | "enum"
  | "boolean";

export interface FieldDef {
  /** Clave con puntos para agrupar: "comprador.rut" → data.comprador.rut */
  key: string;
  label: string;
  type: FieldType;
  /** Grupo visual en la pantalla de revisión ("Comprador", "Crédito"...) */
  group?: string;
  required?: boolean;
  /** Valores posibles para type = "enum" */
  options?: string[];
  /** Criterio humano: siempre exige confirmación explícita, aunque la lectura sea segura */
  humanReview?: boolean;
  /** Pista para el lector de IA */
  hint?: string;
  /** Rótulos con que el dato aparece en los documentos fuente (lector sin IA) */
  aliases?: string[];
  /** Decimales a mostrar para number/money/percent (se guardan todos) */
  decimals?: number;
  /**
   * number/money: conserva los ceros a la derecha con que el valor se leyó o se escribió («10,02566400» se guarda
   * «10.02566400» y sale así en la etiqueta); la variante `_palabras` no cambia (tarea #95)
   */
  keepDecimals?: boolean;
  /**
   * Equivalencias fijas del pack (tarea #95): al leer o escribir, un valor igual a una clave (sin distinguir mayúsculas,
   * tildes ni espacios de los bordes) se guarda como su valor. Las claves se escriben en minúsculas y sin tildes
   */
  valueMap?: Record<string, string>;
  /** Unidad para mostrar ("UF", "meses", "%", "m²") */
  unit?: string;
  /**
   * Precarga desde un mantenedor: valor del campo `field` del ítem elegido en `catalog` (con una fila elegida,
   * `field` puede ser `"<campo rows>.<columna>"`). Con `readIfMissing`, si el mantenedor no trae el dato se lee de los
   * insumos como un campo común; sin él, nunca se lee de los insumos (RF-61). `field` puede ser una lista de claves:
   * vale la primera que tenga valor en el ítem elegido (p. ej. la columna de la fila y, si falta, el campo del ítem)
   */
  fromCatalog?: { catalog: string; field: string | string[]; readIfMissing?: boolean };
  /**
   * Vacío opcional: si el campo queda sin valor, no pide confirmación (queda `______` en el documento). Con valor se
   * confirma como cualquier otro (nivel bajo, `humanReview`, `required`)
   */
  blankOk?: boolean;
  /** Valor por defecto si nada lo aporta */
  defaultValue?: string;
  /** Mostrar solo si se cumple: otra clave tiene ese valor ("true" para booleanos) */
  showIf?: { key: string; equals: string | string[] };
  /**
   * Lo escribe la persona; no se lee de los archivos: la lectura no lo envía a leer ni le crea estado, y vacío no pide
   * confirmación (salvo que sea `required` o `humanReview`)
   */
  manual?: boolean;
}

/** Valores canónicos: siempre string (números con punto decimal, fechas ISO, booleanos "true"/"false"). */
export type FieldValue = string | null;

/** `equivalence` (#67 RF-82): el valor leído se reemplazó por una equivalencia aceptada de la empresa */
export type FieldOrigin = "ai" | "heuristic" | "catalog" | "user" | "default" | "equivalence";

export interface FieldChange {
  at: string;
  by: string;
  from: FieldValue;
  to: FieldValue;
  note?: string;
}

/** Nivel de un dato leído, calculado con reglas fijas (RF-65): cita literal, formato válido y acuerdo entre documentos */
export type ReadingLevel = "alto" | "medio" | "bajo";

export interface FieldState {
  value: FieldValue;
  origin: FieldOrigin;
  /** 0..1 */
  confidence: number;
  sourceFileId?: string;
  sourceName?: string;
  /** Texto del documento de donde salió el dato */
  quote?: string;
  /** Página de la cita en su documento (marca `[Página N]`; una imagen es la 1). Solo en un dato leído (RF-65) */
  page?: number;
  /** Nivel del dato leído (RF-65); «bajo» pide confirmación. Un registro anterior no lo trae */
  level?: ReadingLevel;
  requiresConfirmation: boolean;
  confirmed: boolean;
  confirmedBy?: string;
  /** Aviso del lector ("ilegible", "dos valores distintos"...) */
  note?: string;
  history: FieldChange[];
  /** #67 RF-82: con `origin: "equivalence"`, la equivalencia aplicada y el valor que se leyó */
  equivalence?: { id: string; from: string };
}

// ───────────────────────── Documentos de entrada ─────────────────────────

export interface DocumentTypeDef {
  id: string;
  name: string;
  description?: string;
  /** Palabras que delatan el tipo (en el nombre del archivo o en el texto) */
  keywords?: string[];
  /** false = se adjunta pero no se lee (p. ej. anexos que solo se protocolizan) */
  extract?: boolean;
  required?: boolean;
}

// ───────────────────────── Mantenedores ─────────────────────────

/**
 * Campo de un mantenedor: los tipos de `FieldDef` más dos propios de los mantenedores (RF-61). Se guardan en `data`
 * como texto JSON, completos:
 *   refs  lista de ids de ítems de otro mantenedor de la misma empresa (`ref.catalog`), sin repetidos
 *   rows  lista de filas; cada fila con las claves de `columns`
 */
export interface CatalogFieldDef extends Omit<FieldDef, "type"> {
  type: FieldType | "refs" | "rows";
  /** Para `refs`: el mantenedor al que apuntan los ids */
  ref?: { catalog: string };
  /** Para `rows`: las columnas de cada fila; la primera identifica la fila (p. ej. al elegirla en una operación) */
  columns?: FieldDef[];
}

export interface CatalogDef {
  id: string;
  name: string; // plural, para el menú
  singular: string;
  description?: string;
  /** Campo que se usa como título del ítem */
  titleField: string;
  fields: CatalogFieldDef[];
  /** Ítems que se crean al iniciar una organización nueva (datos de ejemplo) */
  seed?: Array<Record<string, string>>;
}

export interface CatalogItem {
  id: string;
  orgId: string;
  catalogId: string;
  data: Record<string, string>;
  version: number;
  createdAt: string;
  updatedAt: string;
}

// ───────────────────────── Plantillas de salida ─────────────────────────

export type TemplateMode = "fixed" | "dynamic";
export type ReviewPolicy = "required" | "optional" | "none";

export interface TemplateRequirement {
  catalog: string;
  label: string;
  required?: boolean;
}

/** Contexto que reciben los hooks de plantilla */
export interface RenderContext {
  job: Job;
  fields: FieldDef[];
  catalogs: Record<string, Record<string, string> | undefined>;
  now: Date;
}

export interface OutputTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  /** Nombre de ícono lucide sugerido para la interfaz */
  icon?: string;
  /** "Informe, actas, planillas → Resumen de 1-2 páginas" */
  inputHint?: string;
  outputHint?: string;
  /**
   * fixed   = plantilla fija: mismo texto siempre, solo cambian los datos (nunca redacta la IA)
   * dynamic = la IA redacta un borrador a partir de los documentos (siempre marcado como borrador)
   */
  mode: TemplateMode;
  review: ReviewPolicy;
  /** Tipos de documento que acepta (ids del pack). Vacío = cualquiera */
  documentTypes?: string[];
  /** Campos (claves del pack) que se leen y revisan para esta plantilla */
  fields?: string[];
  /** Mantenedores que hay que elegir al crear el trabajo */
  requires?: TemplateRequirement[];
  /**
   * Plantilla fija generada desde matrices Word que sube cada empresa (RF-58), una por ítem de `catalog` y, si se quiere,
   * por ítem de `optionalCatalog`. Con esto, se genera solo con la matriz vigente que corresponde al trabajo; `docxPath`
   * queda solo para el trabajo de muestra
   */
  matrixBy?: { catalog: string; optionalCatalog?: string };
  /**
   * Etiquetas que arma `prepare` y las claves de campo de las que salen (RF-58): al subir una matriz, una etiqueta
   * derivada da por presente su campo de origen y nunca sobra
   */
  derivedTags?: Record<string, string[]>;
  /**
   * Personas que no pueden faltar en la matriz (#93): `field` es la clave del campo con el nombre de la persona y
   * `message`, el aviso literal que fija el pack. Una persona presente (su campo activo según `showIf` y con valor) cuya
   * etiqueta no está en la matriz vigente elegida deja un error en la revisión, impide aprobar y no genera
   */
  requiredPeople?: Array<{ field: string; message: string }>;
  /**
   * Crear el trabajo desde un documento (RF-66): `titleField` es la clave del campo que da el nombre del trabajo y
   * `groupField`, la del campo de tipo `rut` que agrupa varios documentos en un mismo trabajo. Sin esto,
   * `POST templates/:id/intake` responde 400
   */
  intake?: { titleField: string; groupField: string };

  // — Plantilla fija —
  /** Ruta absoluta a un .docx con etiquetas {campo} (docxtemplater) */
  docxPath?: string;
  /** Alternativa en código: devuelve bloques deterministas */
  renderBlocks?: (data: TemplateData, ctx: RenderContext) => DocBlock[];
  /** Agrega datos derivados antes de rellenar (frases según estado civil, montos en palabras...) */
  prepare?: (data: TemplateData, ctx: RenderContext) => TemplateData;

  // — Plantilla dinámica —
  /** Instrucciones de redacción para la IA */
  prompt?: string;
  /** Secciones esperadas, en orden */
  sections?: string[];

  /** Nombre del archivo de salida, sin extensión */
  fileName?: (data: TemplateData, ctx: RenderContext) => string;
  /** Carpeta de entrega relativa a la carpeta de la organización ("Mutuaria/Proyecto/...") */
  deliveryPath?: (data: TemplateData, ctx: RenderContext) => string;
  /** Plantillas que se generan junto con esta al aprobar (p. ej. borrador del informe final) */
  companions?: string[];
  /** Oculta la plantilla de la galería (solo se genera como acompañante) */
  hidden?: boolean;
  /**
   * Cierre del trabajo (#66 RF-71): una plantilla que se completa dentro del mismo trabajo después de generar el documento
   * principal. `replaces` = el acompañante que reemplaza en la carpeta de entrega; `compare` = el cotejo que se corre con
   * cada archivo del cierre
   */
  closing?: ClosingDef;
  /**
   * Envío del documento generado (#67 RF-81): `catalog` = el mantenedor de los destinatarios, `emailField` = el campo con
   * su correo y `text` = el texto fijo del correo, que la persona edita antes de confirmar. Sin esto, el documento no se
   * envía desde la app (`jobs/:id/send` responde 404)
   */
  send?: TemplateSend;
}

/** Declaración del envío del documento generado de una plantilla (#67 RF-81) */
export interface TemplateSend {
  catalog: string;
  emailField: string;
  text: string;
}

/** Declaración del cierre de una plantilla (#66 RF-71) */
export interface ClosingDef {
  templateId: string;
  replaces?: string;
  compare?: string;
}

/** Estado del cierre de un trabajo (#66 RF-71), separado de `Job.status` y de `Job.issues` */
export interface JobClosing {
  templateId: string;
  /** Usa los valores de `JobStatus` */
  status: JobStatus;
  issues: Issue[];
  error?: string;
  startedAt?: string;
  finishedAt?: string;
}

export type TemplateData = Record<string, unknown>;

// ───────────────────────── Validaciones ─────────────────────────

export type IssueLevel = "error" | "warning" | "info";

export interface Issue {
  level: IssueLevel;
  message: string;
  field?: string;
  code?: string;
  /** Archivo al que se refiere el aviso (RF-64: `otra-persona`) */
  fileId?: string;
}

// ───────────────────────── Validaciones cruzadas (RF-64) ─────────────────────────

/**
 * Qué datos se comparan entre documentos y en qué tipos (RF-64). Sin esta declaración no hay cruces.
 * `identityField` identifica a la persona principal de cada documento; `people` son personas adicionales: su campo de
 * identidad y, por cada dato de la principal, la clave del mismo dato de esa persona.
 */
export interface CrossCheckConfig {
  fields: Array<{ key: string; documentTypes: string[] }>;
  identityField?: string;
  people?: Array<{ identityField: string; fields: Record<string, string> }>;
}

/** Un dato que los documentos no dicen igual: un valor por documento; `chosen`, cuando una persona eligió (RF-64) */
export interface CrossCheck {
  field: string;
  values: Array<{ value: string; fileId: string; fileName: string; quote: string }>;
  chosen?: { value: string | null; by: string; at: string };
}

export interface ValidationRule {
  id: string;
  description: string;
  /** Si se indica, solo corre para estas plantillas */
  templates?: string[];
  /**
   * Las claves que la regla necesita (tarea #95): siguen obligatorias aunque la matriz vigente no las use. Sin el campo,
   * la regla no exige ningún dato
   */
  fields?: string[];
  check: (values: Record<string, FieldValue>, ctx: RenderContext) => Issue[];
}

// ───────────────────────── Cotejo ─────────────────────────

export interface CompareConfig {
  id: string;
  name: string;
  description?: string;
  /** Campos del trabajo que se buscan en el documento a cotejar */
  fields: string[];
  /**
   * Quién elige qué campos se cotejan (#66 RF-68): el ítem del mantenedor `catalog` elegido en el trabajo, en su versión
   * actual, guarda en su campo `field` las claves separadas por coma. Solo cuentan las de `fields`; sin elección, todas
   */
  fieldsBy?: { catalog: string; field: string };
  /** Texto de respuesta cuando todo calza */
  approvalText: string;
  /** Instrucción para redactar observaciones cuando algo no calza */
  observationsPrompt?: string;
  /**
   * A quién se responde (#66 RF-70) cuando el cotejo no viene de un correo, o lo reenvió un miembro de la empresa:
   * `"<catálogo>.<campo>"`, leído de `job.selectionSnapshots`
   */
  destinatario?: string;
}

/**
 * Las claves guardadas en el campo de `fieldsBy` (#66 RF-68): separadas por coma, sin vacíos. Vive aquí, y no en
 * `engine/cotejo.ts` (que la reexporta), porque el SDK del navegador no puede cargar el lector por rótulo de ese módulo
 */
export function compareFieldList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Las claves que se cotejan con la elección `value` (#66 RF-68): las de `cfg.fields` que la elección nombra, en el orden
 * de `cfg.fields`. Una clave fuera de `cfg.fields` se ignora; sin ninguna válida se cotejan todas
 */
export function compareFieldsFor(cfg: CompareConfig, value: string | undefined): string[] {
  const elegidas = new Set(compareFieldList(value));
  const fields = cfg.fields.filter((k) => elegidas.has(k));
  return fields.length ? fields : [...cfg.fields];
}

export type CompareStatus = "match" | "mismatch" | "unreadable";

export interface CompareItem {
  key: string;
  label: string;
  expected: string;
  found: string | null;
  quote?: string;
  status: CompareStatus;
}

export interface CompareResult {
  id: string;
  configId: string;
  fileName: string;
  createdAt: string;
  items: CompareItem[];
  allMatch: boolean;
  /** Borrador de respuesta (siempre requiere confirmación humana) */
  reply: string;
  replyMode: "fixed" | "dynamic";
  /**
   * `"size"` si el documento pasó del tope de partes que coteja la IA (`LLM_COTEJO_MAX_PARTES`, #152) y el lector local
   * cotejó al menos un dato que la IA no halló en ellas. Sin la propiedad en cualquier otro caso
   */
  localReader?: "size";
  /** Id del correo de entrada del que nació el cotejo (#66 RF-69) */
  mailId?: string;
  /** Datos del correo de origen (#66 RF-69 los llena; RF-70 los lee para responder) */
  correo?: CompareMailOrigin;
  /** Respuestas enviadas desde la app, en orden de envío (#66 RF-70) */
  envios?: ReplySend[];
}

/**
 * Datos del correo del que nació un cotejo (#66 RF-69): `messageId`, `asunto` y `de` tal como llegan; `deMiembro: true`
 * solo si el remitente autorizado fue un miembro de la empresa (sin él, `responderA` es el `ReplyTo` recibido);
 * `referencias`, la cabecera `References` partida por espacios
 */
export interface CompareMailOrigin {
  messageId: string;
  asunto: string;
  de: string;
  responderA?: string;
  referencias?: string[];
  deMiembro?: true;
}

/** Tipo de respuesta que confirma la persona (#66 RF-70): todo conforme o con observaciones */
export type ReplyKind = "conforme" | "observaciones";

/** Un envío confirmado de la respuesta de un cotejo (#66 RF-70): quién, cuándo, a quién, el texto exacto y su tipo */
export interface ReplySend {
  por: string;
  en: string;
  para: string;
  cc: string;
  asunto: string;
  texto: string;
  tipo: ReplyKind;
}

/** `GET jobs/:id/compare/:cotejo/reply` (#66 RF-70): la respuesta lista para confirmar; `tipo` es solo el sugerido */
export interface PreparedReply {
  enviable: boolean;
  motivo: "sin_destinatario" | "sin_correo" | null;
  para: string | null;
  cc: string;
  responderA: string;
  remitente: string;
  tipo: ReplyKind;
  asunto: string;
  asuntos: Record<ReplyKind, string>;
  enCadena: boolean;
}

/**
 * Correo de entrada (#66 RF-69): el cotejo que corre (`compareId`), las plantillas cuyos trabajos se pueden asociar, el
 * mantenedor y el campo con el correo autorizado, las claves de campo que identifican el trabajo y la ruta de la pantalla
 * del cotejo (`{id}` = id del trabajo)
 */
export interface InboundMailConfig {
  compareId: string;
  templates: string[];
  senderCatalog: string;
  senderField: string;
  matchFields: string[];
  reviewPath: string;
}

/** Por qué un correo de entrada quedó sin asociar (#66 RF-69) */
export type InboxReason = "sin_adjunto" | "sin_coincidencia" | "varias";

/** Un correo «Por asociar» en `GET inbox` (#66 RF-69) */
export interface InboxItem {
  id: string;
  from: string;
  subject: string;
  receivedAt: string;
  attachmentName: string | null;
  reason: InboxReason;
}

// ───────────────────────── Pack de nicho ─────────────────────────

export interface PackBranding {
  productName: string;
  tagline?: string;
  /** Nombre del "trabajo" en este nicho: "documento", "operación"... */
  jobNoun: { singular: string; plural: string };
  locale?: string;
  /** Hasta 3 textos del panel «Así funciona» de las pantallas de acceso; sin ellos, no hay panel */
  lineasAcceso?: string[];
  /** Correo del pie «¿Necesitas ayuda?» de las pantallas de acceso; sin él, no hay pie */
  correoSoporte?: string;
  /** Textos de la portada de venta (RF-53); sin ellos, la portada muestra solo nombre, lema, botones y planes */
  venta?: PackVenta;
}

/** Un ítem de una sección de la portada de venta (RF-53) */
export interface ItemVenta {
  titulo: string;
  texto: string;
}

/** Sección de la portada de venta: título y sus ítems (RF-53) */
export interface SeccionVenta {
  titulo: string;
  items: ItemVenta[];
}

/** Textos de la portada pública de venta del nicho (RF-53). Sin cifras de ahorro ni testimonios */
export interface PackVenta {
  /** Título principal de la portada */
  titulo: string;
  /** Párrafo bajo el título */
  bajada: string;
  /** Los entregables del producto */
  entregables: SeccionVenta;
  /** Cómo funciona, en pasos */
  pasos: SeccionVenta;
  /** La regla de la matriz y la aprobación */
  regla: string;
  /** Resguardo de datos */
  resguardo: SeccionVenta;
  preguntas: { pregunta: string; respuesta: string }[];
}

/** Una sección de los términos o de la política de privacidad (RF-55) */
export interface SeccionLegal {
  titulo: string;
  parrafos: string[];
}

/** Términos de servicio y política de privacidad del nicho (RF-55); una sola versión y fecha para los dos */
export interface PackLegal {
  version: string;
  /** AAAA-MM-DD */
  fecha: string;
  /** Mientras el responsable no los apruebe, las páginas muestran «Versión preliminar» */
  preliminar: boolean;
  terminos: SeccionLegal[];
  privacidad: SeccionLegal[];
}

export interface Pack {
  id: string;
  name: string;
  branding: PackBranding;
  documentTypes: DocumentTypeDef[];
  fields: FieldDef[];
  catalogs?: CatalogDef[];
  templates: OutputTemplate[];
  validations?: ValidationRule[];
  compare?: CompareConfig[];
  /** Validaciones cruzadas entre documentos (RF-64): sin la declaración, nada se cruza */
  crossCheck?: CrossCheckConfig;
  /** Instrucciones de dominio comunes para el lector de IA */
  extractionInstructions?: string;
  /**
   * Documentos de muestra (RF-32, `bienvenida/muestra.ts`): la plantilla del trabajo de muestra y las rutas absolutas de
   * sus archivos ficticios del repo. Sin este campo, `POST onboarding/sample-job` responde 404. No sale en `PackInfo`
   */
  muestras?: { templateId: string; files: string[] };
  /**
   * Términos de servicio y política de privacidad (RF-55). Con este campo, crear cuenta, aceptar una invitación y entrar
   * exigen aceptar su versión; sin él, nada de eso cambia. No sale en `PackInfo`
   */
  legal?: PackLegal;
  /**
   * Campos en que también busca `GET jobs?q=` (RF-62), además del nombre, el identificador y los títulos de los
   * mantenedores elegidos. No sale en `PackInfo`
   */
  searchFields?: string[];
  /** Campos cuyo valor viaja en `JobSummary.listValues` para mostrarlos en la lista (RF-62). No sale en `PackInfo` */
  listFields?: string[];
  /**
   * Etapas del trabajo (#66 RF-67), en orden: la primera es la de partida. Sin este campo, el trabajo no tiene etapa
   */
  stages?: StageDef[];
  /**
   * Correo de entrada (#66 RF-69): sin este campo, o sin `CORREO_ENTRADA_DOMINIO` y `CORREO_ENTRADA_SECRETO`, sus rutas
   * responden 404. No sale en `PackInfo`
   */
  inbound?: InboundMailConfig;
  /**
   * Fechas con vencimiento de cada trabajo (#66 RF-72): los tipos del rubro y la ruta de la app a la que lleva su aviso.
   * Sin este campo no hay plazos ni avisos de vencimiento
   */
  plazos?: PackPlazos;
  /**
   * Reportes (#66 RF-74): la exportación a Excel de la lista (`columns`, en orden), el mantenedor por el que agrupa la vista
   * mensual (`groupBy`) y la ruta de esa vista en la app (`path`, la del enlace del resumen del día 1). Sin este campo,
   * `GET jobs/export` y `GET reports/monthly` responden 404 y la tarea `resumen_mensual` no avisa. No sale en `PackInfo`
   */
  reports?: { groupBy: string; path: string; columns: ReportColumn[] };
  /** Plazo de retención, en días, de una empresa nueva (#66 RF-75); sin el campo, 90. Las empresas existentes conservan el suyo */
  defaultRetentionDays?: number;
  /** Mantenedores (ids) que la anonimización conserva con su título (#66 RF-75); sin el campo, ninguno */
  anonymizeKeeps?: string[];
  /**
   * Insumos exigidos que le faltan a un trabajo (#67 RF-80): los nombres que se muestran. `catalogos` es como
   * `RenderContext.catalogs`. Un trabajo con faltantes no entra a la lista «Para la noche»; sin el campo, no falta nada.
   * No sale en `PackInfo`
   */
  missingInputs?: (job: Job, catalogos: RenderContext["catalogs"]) => string[];
  /**
   * Correcciones que se repiten (#67 RF-82): sin el campo, no se cuentan, no se proponen ni se aplican. Con él, cuenta todo
   * campo cuyo tipo no sea RUT, monto, fecha, número ni porcentaje y cuya clave no esté en `exclude`. No sale en `PackInfo`
   */
  equivalences?: { exclude: string[] };
}

/** #67 RF-82: en qué va un registro de correcciones repetidas */
export type EquivalenceStatus = "contando" | "propuesta" | "aceptada" | "descartada";

/**
 * #67 RF-82: un registro de la colección de empresa `equivalencias`: la misma persona (`userId`) cambió en `jobIds` el
 * valor leído `from` del campo `field` por `to`. Con 3 trabajos pasa a `propuesta`; la persona la acepta o la descarta
 */
export interface FieldEquivalence {
  id: string;
  orgId: string;
  userId: string;
  field: string;
  from: string;
  to: string;
  jobIds: string[];
  status: EquivalenceStatus;
  createdAt: string;
  updatedAt: string;
  decidedBy?: string;
  decidedAt?: string;
}

/** #67 RF-82: una propuesta de `GET equivalences` */
export interface EquivalenceProposal {
  id: string;
  field: string;
  label: string;
  from: string;
  to: string;
}

/** #67 RF-82: una equivalencia aceptada de la empresa en `GET equivalences/accepted` */
export type SavedEquivalence = EquivalenceProposal;

/** Una columna del Excel de la lista (#66 RF-74): su encabezado y su valor, calculado sobre el resumen de cada trabajo */
export interface ReportColumn {
  header: string;
  value: (j: JobSummary) => string;
}

/**
 * Vista mensual (#66 RF-74, `GET reports/monthly`): los trabajos creados en ese mes de America/Santiago, archivados
 * incluidos. `byGroup`: por ítem del mantenedor `reports.groupBy` (su título; `null` sin ítem), de mayor a menor total,
 * luego por nombre y el `null` al final, con el conteo de cada etapa del pack (también en 0). `stageTimes`: en el orden de
 * `pack.stages`, el promedio en días (un decimal) entre los trabajos que estuvieron en la etapa; `null` si ninguno.
 * `corrections`: campos con al menos un trabajo en que una persona cambió un valor que ya había, de más a menos trabajos
 */
export interface MonthlyReport {
  month: string;
  total: number;
  byGroup: { group: string | null; total: number; counts: Record<string, number> }[];
  stageTimes: { stage: string; averageDays: number | null; jobs: number }[];
  corrections: { field: string; label: string; jobs: number }[];
}

/** Qué pasa con un trabajo al vencer la retención (#66 RF-75): sin la clave guardada, `borrar` */
export type RetentionMode = "borrar" | "anonimizar";

/** Un tipo de fecha con vencimiento que declara el pack (#66 RF-72); el núcleo solo conoce su id y su nombre */
export interface PlazoTipo {
  id: string;
  nombre: string;
}

/** Plazos del pack (#66 RF-72): `enlace` = ruta de la app (p. ej. `/inicio`) del aviso `vencimiento_proximo` */
export interface PackPlazos {
  tipos: PlazoTipo[];
  enlace: string;
}

/**
 * Una fecha con vencimiento de un trabajo (#66 RF-72). Con `tipo`, la de un tipo del pack (`id` = el del tipo); sin él,
 * una que agregó la persona. `fecha` AAAA-MM-DD o `null`: nunca se propone ni se calcula desde los documentos
 */
export interface PlazoOperacion {
  id: string;
  tipo?: string;
  nombre: string;
  fecha: string | null;
}

/** Una fecha que vence en los próximos 14 días (#66 RF-72, `GET plazos/proximos`); `dias` = 0 si vence hoy */
export interface VencimientoProximo {
  jobId: string;
  trabajo: string;
  plazoId: string;
  nombre: string;
  fecha: string;
  dias: number;
}

/** Un enlace de seguimiento vigente de un trabajo (#66 RF-73, `GET jobs/:id/seguimiento`): sin el token ni su hash */
export interface TrackingLink {
  id: string;
  creado: string;
  vence: string;
}

/** El enlace recién creado (`POST jobs/:id/seguimiento`): la única vez que sale su `url` con el token */
export interface NewTrackingLink extends TrackingLink {
  url: string;
}

/**
 * Lo que ve quien abre un enlace de seguimiento (`GET seguimiento/:token`): la empresa, el código del trabajo, la etapa,
 * el próximo paso y sus fechas. Nada más del trabajo (ni nombre, datos, archivos, montos ni contactos)
 */
export interface TrackingView {
  empresa: string;
  /** Código del trabajo (`jobCode`) */
  operacion: string;
  etapa: string | null;
  proximoPaso: string | null;
  /** Creación del trabajo */
  inicio: string;
  /** Cada etapa de la historia con el instante en que entró */
  etapas: { etapa: string; desde: string }[];
  vence: string;
}

/**
 * Disparador de una etapa (#66 RF-67): el hecho `on` («<clase>:<argumento>») lleva a la etapa que lo declara si está más
 * adelante que la actual o si la actual está en `from`; con `templates`, solo en trabajos de esas plantillas
 */
export interface StageTrigger {
  on: string;
  templates?: string[];
  from?: string[];
}

/** Etapa de un trabajo (#66 RF-67): `next` = la etapa que sigue (el próximo paso); `enters` = sus disparadores */
export interface StageDef {
  id: string;
  label: string;
  next?: string;
  enters?: StageTrigger[];
}

/** Entrada de la historia de etapas de un trabajo (#66 RF-67): `by` = correo de la persona o `"sistema"` */
export interface StageHistoryEntry {
  stage: string;
  at: string;
  by: string;
}

/** Versión serializable del pack (lo que recibe la interfaz) */
export interface PackInfo {
  id: string;
  name: string;
  branding: PackBranding;
  documentTypes: DocumentTypeDef[];
  fields: Omit<FieldDef, "aliases" | "hint">[];
  catalogs: Omit<CatalogDef, "seed">[];
  templates: Array<
    Pick<
      OutputTemplate,
      | "id"
      | "name"
      | "description"
      | "category"
      | "icon"
      | "inputHint"
      | "outputHint"
      | "mode"
      | "review"
      | "documentTypes"
      | "fields"
      | "requires"
      | "sections"
      | "companions"
      | "hidden"
      | "matrixBy"
      | "intake"
      | "closing"
      | "send"
    >
  >;
  compare: CompareConfig[];
  /** Etapas del pack (#66 RF-67); `[]` sin etapas */
  stages: StageDef[];
  /** Plazos del pack (#66 RF-72); falta si el pack no los declara */
  plazos?: PackPlazos;
  ai: { provider: string; configured: boolean };
}

/** Motivo por el que un documento no se pudo asociar a un grupo (RF-66) */
export type IntakeUnmatched = "unreadable" | "missing" | "ambiguous";

/**
 * Propuesta para crear un trabajo desde un documento (RF-66, `POST templates/:id/intake`). Se arma solo con el lector
 * local y no escribe nada: `group` es el RUT del campo `groupField` (`null` con su motivo en `unmatched`), `title` el
 * valor de `titleField` y `selections` el único ítem de cada mantenedor de `requires` que el texto nombra
 */
export interface IntakeProposal {
  fileName: string;
  group: string | null;
  title: string | null;
  selections: Record<string, string>;
  unmatched?: IntakeUnmatched;
}

// ───────────────────────── Trabajos ─────────────────────────

export type JobStatus =
  | "borrador"
  | "documentos_cargados"
  | "extrayendo"
  | "pendiente_revision"
  | "aprobada"
  | "generando"
  | "generada"
  | "cancelada"
  | "error_extraccion"
  | "error_generacion";

export type ProcessingLevel = "rapido" | "equilibrado" | "maxima";
export type OutputFormat = "docx" | "pdf" | "md" | "html";
export type Length = "breve" | "estandar" | "detallado";

export interface JobParams {
  language?: string;
  length?: Length;
  level?: ProcessingLevel;
  instructions?: string;
}

export interface StoredFile {
  id: string;
  name: string;
  size: number;
  mime: string;
  /** Ruta relativa dentro del almacenamiento */
  path: string;
  documentType?: string;
  /** El tipo lo eligió una persona (RF-63): la lectura y la IA no lo cambian */
  documentTypeManual?: boolean;
  /** "upload" = subido en la app; "folder" = tomado de la carpeta de la organización */
  via: "upload" | "folder";
  readStatus: "pendiente" | "leido" | "ilegible" | "no_soportado" | "no_se_lee";
  readError?: string;
  pages?: number;
  /** Páginas de un PDF que no se pudieron leer, desde 1 (RF-63); sin el campo, ninguna */
  unreadablePages?: number[];
  chars?: number;
  uploadedAt: string;
  /** RUT de identidad leído en el documento por las reglas fijas (RF-64); sin el campo, no se leyó o fue ambiguo */
  identityValue?: string;
  /** Una persona confirmó que el archivo corresponde aunque su RUT no sea de la operación (RF-64) */
  identityConfirmed?: { reason: string; by: string; at: string };
  /** Archivo del cierre (#66 RF-71): la lectura del documento principal lo ignora */
  closing?: boolean;
  /**
   * Ruta de la copia que la app dejó en la carpeta de entrega al subirlo (#66 RF-75), relativa a la raíz de la carpeta
   * como `GeneratedOutput.deliveredTo`; la baja y la retención la borran. Sin el campo, no se copió o se subió antes
   */
  folderCopy?: string;
  /** #67 RF-77: la copia quedó en la carpeta externa de ese proveedor (sin el campo, en la interna) */
  folderCopyIn?: ProveedorCarpeta;
  /** #67 RF-77: id y marca de cambio del ítem que creó la copia externa; la baja y la retención lo borran por su id */
  folderCopyItem?: ItemCarpeta;
  /** #67 RF-76: la copia en la carpeta no se pudo guardar; el motivo para la pantalla, nunca el error crudo */
  folderCopyError?: string;
}

/** #67 RF-77: un proveedor externo de la carpeta del cliente */
export type ProveedorCarpeta = "onedrive" | "google_drive";
/** #67 RF-77: el nombre visible de cada proveedor (pantalla, aviso `carpeta_vencida` y bitácora) */
export const NOMBRE_PROVEEDOR_CARPETA: Record<ProveedorCarpeta, string> = { onedrive: "OneDrive", google_drive: "Google Drive" };

/** #67 RF-77: el ítem que la app creó en la carpeta externa: su id y la marca de cambio que dio el proveedor */
export interface ItemCarpeta {
  id: string;
  marca: string;
}

/** #67 RF-77: `GET carpeta`, el estado público de la carpeta de la empresa; nunca trae la credencial */
export interface EstadoCarpeta {
  proveedor: "interna" | ProveedorCarpeta;
  estado: "conectada" | "vencida" | null;
  carpeta?: string;
  conectadaPor?: string;
  conectadaEn?: string;
  /** Los proveedores con sus variables puestas (el interruptor de ADR-050) */
  disponibles: ProveedorCarpeta[];
}

/** #67 RF-76: el texto del aviso de una salida o una copia que no llegó a la carpeta (Spec §1.15 · RF-76) */
export const NO_SE_PUDO_GUARDAR_EN_CARPETA = "No se pudo guardar en la carpeta";
/** #67 RF-76: el botón que vuelve a intentar la entrega de una salida (Spec §1.15 · RF-76) */
export const VOLVER_A_GUARDAR = "Volver a guardar";
/** #67 RF-76 · S1: reintentos automáticos después de la primera falla; el botón no cuenta ni lo reinicia */
export const MAX_REINTENTOS_CARPETA = 5;

export interface GeneratedOutput {
  id: string;
  templateId: string;
  templateName: string;
  name: string;
  /** Formato nativo guardado */
  format: "docx" | "blocks";
  path: string;
  version: number;
  mode: TemplateMode;
  pages?: number;
  deliveredTo?: string;
  createdAt: string;
  /** Huella del contenido (para verificar que la plantilla fija da siempre lo mismo) */
  hash: string;
  /** Matriz Word con que se generó (RF-58), solo en plantillas con `matrixBy`; el modelo de ejemplo es `id: "ejemplo"`, `version: 0` */
  matrix?: { id: string; version: number; hash: string };
  /** Id de la salida del cierre que la reemplazó en la carpeta de entrega (#66 RF-71); sigue en el historial */
  replacedBy?: string;
  /** #67 RF-77: se entregó en la carpeta externa de ese proveedor (sin el campo, en la interna) */
  deliveredIn?: ProveedorCarpeta;
  /** #67 RF-77: id y marca de cambio del ítem creado fuera; la baja, la retención y el cierre lo borran por su id */
  deliveredItem?: ItemCarpeta;
  /**
   * #67 RF-76: la entrega a la carpeta falló; el documento sigue generado. `reason` es el motivo para la pantalla,
   * `attempts` los reintentos automáticos hechos (hasta `MAX_REINTENTOS_CARPETA`) y `at`, el último intento
   */
  folderError?: { reason: string; attempts: number; at: string };
}

// ───────────────────────── Matrices (RF-58) ─────────────────────────

export type MatrixStatus = "borrador" | "vigente" | "retirada";

/** Matriz Word de una plantilla con `matrixBy`, atada a ítems de mantenedor de la empresa */
export interface Matrix {
  id: string;
  orgId: string;
  templateId: string;
  /** Ítems elegidos, como `Job.selections`: `{ <catálogo>: <id> }`; sin la clave del opcional si no se eligió */
  selections: Record<string, string>;
  /** Correlativa por plantilla y combinación de ítems */
  version: number;
  status: MatrixStatus;
  /** Correo de quien la subió */
  uploadedBy: string;
  /** sha256 en hexadecimal de los bytes subidos */
  hash: string;
  /** Claves de campo de la plantilla que la matriz no usa */
  missingTags: string[];
  /** Etiquetas de la matriz que los datos de la plantilla no producen */
  extraTags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface JobStep {
  id: "leer" | "analizar" | "redactar" | "formato";
  label: string;
  status: "pendiente" | "en_curso" | "hecho" | "error";
}

export interface AuditEvent {
  at: string;
  by: string;
  action: string;
  detail?: string;
}

/**
 * Evento de la bitácora de la organización (lo que no pertenece a un trabajo: accesos, equipo,
 * ajustes, mantenedores, plantillas, exportaciones). Nunca guarda contraseñas ni tokens.
 */
export interface OrgAuditEvent extends AuditEvent {
  id: string;
  orgId: string;
  /**
   * Trabajo de una línea de acceso a un documento (#66 RF-75: «documento visto» o «documento descargado»); la línea vive y
   * muere con el trabajo
   */
  jobId?: string;
  /** Id del insumo o de la salida de una línea de acceso (#66 RF-75) */
  docId?: string;
}

/** Entrada de la bitácora unificada: eventos de la organización y de sus trabajos */
export interface AuditEntry extends AuditEvent {
  source: "organizacion" | "trabajo";
  jobId?: string;
  jobName?: string;
}

export interface AuditQuery {
  /** Fecha (AAAA-MM-DD) o instante ISO desde el que se incluyen eventos */
  from?: string;
  /** Fecha (AAAA-MM-DD, día incluido) o instante ISO hasta el que se incluyen eventos */
  to?: string;
  /** Eventos por página (1 a 500; por defecto 100) */
  limit?: number;
  /** Página, desde 1 */
  page?: number;
  /** Texto (#66 RF-75), sin distinguir mayúsculas, sobre la persona, la acción, el detalle y el nombre del trabajo */
  q?: string;
}

export interface AuditPage {
  items: AuditEntry[];
  total: number;
  page: number;
  limit: number;
}

export interface Job {
  id: string;
  orgId: string;
  createdBy: string;
  name: string;
  templateId: string;
  status: JobStatus;
  params: JobParams;
  /** Ítems de mantenedor elegidos: { proyectos: "<itemId>" } */
  selections: Record<string, string>;
  /**
   * Fila elegida de un campo `rows` del ítem elegido (RF-61): `{ "<catálogo>.<campo rows>": "<valor de la primera
   * columna>" }`. Al leer, sus columnas entran a la copia del ítem como `"<campo rows>.<columna>"`
   */
  selectionRows?: Record<string, string>;
  /** Versión del ítem de mantenedor usada (las escrituras anteriores conservan la suya) */
  selectionSnapshots?: Record<string, Record<string, string>>;
  /** Trabajo de muestra (RF-32): solo lo marca el servidor (`bienvenida/muestra.ts`), nunca la petición */
  sample?: true;
  /** Archivada (RF-62): sale de la lista por omisión, de Inicio y de `GET stats`; sigue contando en el cupo del mes */
  archivedAt?: string;
  /**
   * Sufijo de la carpeta de entrega (RF-62): si al crearla o al cambiarle nombre o mantenedores su carpeta ya existía,
   * la operación usa «{carpeta} ({sufijo})». Es su identificador corto y no se quita
   */
  folderSuffix?: string;
  files: StoredFile[];
  fields: Record<string, FieldState>;
  issues: Issue[];
  /**
   * Tarea #95: claves de la plantilla que la matriz vigente no usa y ninguna regla necesita, en el orden de `fields` de la
   * plantilla. Se calcula con la matriz vigente al leer, al guardar la revisión, al abrirla y al aprobar; sin matriz que
   * corresponda, vacía. Un obligatorio de esta lista no da «Falta …» ni pide confirmación por estar vacío
   */
  unusedFields?: string[];
  /** Diferencias entre documentos (RF-64); sin el campo, la operación se leyó antes de RF-64 */
  crossChecks?: CrossCheck[];
  outputs: GeneratedOutput[];
  comparisons: CompareResult[];
  steps: JobStep[];
  progress: number;
  error?: string;
  feedback?: { rating: "up" | "down"; comment?: string; at: string };
  audit: AuditEvent[];
  startedAt?: string;
  finishedAt?: string;
  createdAt: string;
  updatedAt: string;
  /** Etapa actual (#66 RF-67), solo con un pack con etapas; sin el campo, se calcula al leer */
  stage?: string;
  /** Historia de etapas (#66 RF-67) */
  stageHistory?: StageHistoryEntry[];
  /** Responsable asignado (#66 RF-67): id de un usuario de la empresa; por omisión, quien lo creó */
  assignee?: string;
  /** Cierre del trabajo (#66 RF-71) */
  closing?: JobClosing;
  /** Fechas con vencimiento (#66 RF-72), solo con un pack con `plazos`; las escribe una persona (`PUT jobs/:id/plazos`) */
  plazos?: PlazoOperacion[];
  /** Anonimizado por la retención (#66 RF-75): solo conserva fechas, los mantenedores de `pack.anonymizeKeeps` y sus etapas */
  anonymizedAt?: string;
  /**
   * Copias en la carpeta de entrega (rutas relativas a su raíz) de insumos ya quitados (#66 RF-75 · S5): quitar un insumo
   * no borra su copia, pero la baja y la retención sí
   */
  copiasSueltas?: string[];
  /**
   * #67 RF-77: copias en la carpeta externa de insumos ya quitados: el proveedor y el ítem que creó la app. La baja y la
   * retención las borran por su id, solo si siguen sin cambios
   */
  copiasExternasSueltas?: Array<{ proveedor: ProveedorCarpeta; item: ItemCarpeta }>;
  /** #67 RF-80: en la lista «Para la noche» de su empresa, en el lugar `orden` (desde 1), y quién lo marcó */
  noche?: { orden: number; marcadaPor: string; marcadaEn: string };
  /** #67 RF-80: lo que dejó la noche `noche` (AAAA-MM-DD de Santiago del día en que empezó) con el trabajo */
  nocheResultado?: { noche: string; estado: EstadoNoche; motivo?: string };
  /**
   * #67 RF-80: la vista previa de la noche, «Borrador sin revisar». Vive en la carpeta interna del trabajo, fuera de
   * `outputs`: no se descarga ni llega a la carpeta de entrega (RN-11). Aprobar y dar de baja el trabajo la borran
   */
  vistaPrevia?: { id: string; path: string; createdAt: string; hash: string };
  /** #67 RF-81: envíos confirmados del documento generado, en orden de envío */
  envios?: JobSend[];
}

/**
 * #67 RF-81: un envío confirmado del documento generado: quién lo confirmó, cuándo, a quién (dirección e ítem del
 * mantenedor), el texto exacto, el asunto, la salida que se adjuntó y el nombre del adjunto
 */
export interface JobSend {
  por: string;
  en: string;
  para: string;
  cc: string;
  asunto: string;
  texto: string;
  destinoId: string;
  destinoNombre: string;
  salidaId: string;
  adjunto: string;
}

/** #67 RF-81: un destinatario del mantenedor del envío, con correo válido */
export interface SendRecipient {
  id: string;
  nombre: string;
  correo: string;
}

/** #67 RF-81: por qué el documento todavía no se puede enviar, en el orden en que se evalúa */
export type SendBlocker = "sin_aprobar" | "sin_correo" | "sin_destinatarios";

/** #67 RF-81: `GET jobs/:id/send`, el envío listo para confirmar; `adjunto` = nombre del Word, `null` sin salida aprobada */
export interface PreparedSend {
  enviable: boolean;
  motivo: SendBlocker | null;
  destinatarios: SendRecipient[];
  cc: string;
  responderA: string;
  remitente: string;
  asunto: string | null;
  texto: string;
  adjunto: string | null;
}

/** #67 RF-80: lo que dejó la noche con un trabajo */
export type EstadoNoche = "lista" | "con_alertas" | "no_procesada";

/** #67 RF-80: la marca de cada página de la vista previa de la noche (Spec RF-80) */
export const BORRADOR_SIN_REVISAR = "Borrador sin revisar";

/** #67 RF-80: un trabajo de la lista «Para la noche» */
export interface ItemNoche {
  jobId: string;
  nombre: string;
  orden: number;
}

/** #67 RF-80: `GET night`; con el trabajo nocturno apagado, `habilitado: false` y la lista vacía */
export interface EstadoTrabajoNocturno {
  habilitado: boolean;
  cola: ItemNoche[];
  ultimaNoche: null | {
    noche: string;
    listas: Array<{ jobId: string; nombre: string }>;
    conAlertas: Array<{ jobId: string; nombre: string; motivo?: string }>;
    noProcesadas: Array<{ jobId: string; nombre: string; motivo: string }>;
  };
}

/** #67 RF-80: `PUT night`; `rechazadas` son las que no entraron por insumos exigidos que faltan */
export interface ListaNocheGuardada {
  cola: ItemNoche[];
  rechazadas: Array<{ jobId: string; nombre: string; faltan: string[] }>;
}

/** Versión liviana para listados */
export interface JobSummary {
  id: string;
  name: string;
  templateId: string;
  templateName: string;
  status: JobStatus;
  progress: number;
  filesCount: number;
  outputsCount: number;
  pendingConfirmations: number;
  createdAt: string;
  updatedAt: string;
  /** Solo en una operación ya procesada (`POST jobs/:id/process`): borrarla no devuelve el cupo del mes (RF-56) */
  startedAt?: string;
  /** Identificador corto (RF-62): los 8 últimos caracteres del `id` en mayúsculas */
  code: string;
  /** Título de cada ítem de mantenedor elegido, `{ <catálogo>: <título> }`; falta la clave si el ítem ya no existe */
  selectionTitles: Record<string, string>;
  /** Valores de los campos que el pack nombra en `listFields` (solo los que tienen valor) */
  listValues: Record<string, string>;
  /** Solo en una operación archivada */
  archivedAt?: string;
  /** Etapa (#66 RF-67): la guardada o la calculada; solo con un pack con etapas */
  stage?: string;
  /** Responsable asignado (#66 RF-67); falta si no hay */
  assignee?: string;
}

// ───────────────────────── Organizaciones y usuarios ─────────────────────────

export type Role = "admin" | "editor" | "lector";

export interface Org {
  id: string;
  name: string;
  packId: string;
  settings: OrgSettings;
  createdAt: string;
  /** Datos de facturación (RF-19): solo en el registro de `orgs`; ninguna sesión los entrega (`cuentas/facturacion.ts`) */
  perfilFacturacion?: PerfilFacturacion;
  /**
   * Bienvenida de la empresa (RF-31, `bienvenida/estado.ts`): `equipoOmitido` y `oculta` los deja un admin; las marcas
   * `equipoHecho` y `primerTrabajoHecho` solo la tarea diaria `bienvenida` (RF-33), y no se borran
   */
  bienvenida?: { equipoOmitido?: true; oculta?: true; equipoHecho?: true; primerTrabajoHecho?: true };
  /**
   * Trabajo nocturno (#67 RF-80): sin el campo, apagado. Solo lo cambia el operador (`POST plataforma/orgs/:id/night-work`,
   * con motivo); un admin no lo cambia por `PATCH settings`
   */
  trabajoNocturno?: { habilitado: boolean; cambiadoEn: string };
  /**
   * Llegada desde el embudo de venta (issue #82, `embudo/conversion.ts`): `token` = el `l` del enlace de entrada, tal cual
   * (hasta 2 048 caracteres), guardado al crear la cuenta solo con un pack con términos; `planAvisado` = ya se avisó el
   * primer plan contratado. Sin el campo, la empresa no avisa nada al embudo
   */
  embudo?: { token: string; planAvisado?: true };
}

export interface OrgSettings {
  language: string;
  defaultFormat: OutputFormat;
  defaultLevel: ProcessingLevel;
  notifyByEmail: boolean;
  /** Días de retención de documentos, contados desde la última modificación de cada trabajo; 0 = indefinido */
  retentionDays: number;
  /** Qué pasa al vencer la retención (#66 RF-75); sin la clave, `borrar`. Solo un admin */
  retentionMode?: RetentionMode;
  /**
   * Minutos sin uso que cierran una sesión de usuario (RF-52): 30, 60, 480 o 0 (nunca). Una empresa nueva nace con 480;
   * una que no tiene la clave guardada vale 480
   */
  inactividadMinutos?: number;
  /** Segundo factor obligatorio para toda la empresa (RF-51): quien no lo tiene lo inscribe al entrar. Solo un admin */
  exigirSegundoFactor?: boolean;
  /**
   * Días antes de cada vencimiento en que se avisa al responsable (#66 RF-72): de 1 a 4 enteros distintos entre 1 y 90,
   * de mayor a menor. Solo un admin; sin la clave guardada vale `[7, 1]`
   */
  diasAvisoVencimiento?: number[];
  /**
   * Carpeta vigilada (#67 RF-78): si está `activa`, cada 15 minutos el servidor revisa la carpeta de entrada `ruta`
   * (relativa a la raíz de la carpeta de la empresa) y crea o completa borradores. Solo un admin; `activadaPor` lo pone
   * el servidor. Sin la clave, apagada
   */
  carpetaVigilada?: CarpetaVigilada;
}

/** #67 RF-78: el ajuste de la carpeta vigilada de una empresa */
export interface CarpetaVigilada {
  activa: boolean;
  ruta: string;
  /** Id de quien guardó el ajuste: figura como creador de las operaciones que crea la ronda */
  activadaPor: string;
}

/** #67 RF-78: la carpeta de entrada de una empresa que no eligió otra (y de una ruta vacía) */
export const RUTA_CARPETA_VIGILADA = "Entrada";
/** #67 RF-78 (respuesta INT-1 · P3): el 400 del ajuste y el texto de la pantalla con Google Drive conectado */
export const CARPETA_VIGILADA_SIN_GOOGLE = "La carpeta vigilada todavía no funciona con Google Drive.";

/** Días de aviso de vencimientos de una empresa sin la clave guardada (#66 RF-72) */
export const DIAS_AVISO_VENCIMIENTO_OMISION: readonly number[] = [7, 1];

/**
 * Días de aviso válidos (#66 RF-72, respuesta RF-72 · P2): de 1 a 4 enteros distintos entre 1 y 90, devueltos de mayor
 * a menor; `null` si el valor no cumple. La usan el servidor al guardar y la pantalla antes de enviar
 */
export function normalizarDiasAviso(v: unknown): number[] | null {
  if (!Array.isArray(v) || v.length < 1 || v.length > 4) return null;
  if (!v.every((d) => typeof d === "number" && Number.isInteger(d) && d >= 1 && d <= 90)) return null;
  if (new Set(v).size !== v.length) return null;
  return [...(v as number[])].sort((a, b) => b - a);
}

/** Días de aviso de vencimientos de una empresa; sin un valor válido, `[7, 1]` (#66 RF-72) */
export function diasAvisoVencimiento(settings: Partial<OrgSettings> | null | undefined): number[] {
  return normalizarDiasAviso(settings?.diasAvisoVencimiento) ?? [...DIAS_AVISO_VENCIMIENTO_OMISION];
}

/** Plazos de inactividad que una empresa puede elegir (RF-52), en minutos; `0` = nunca */
export const PLAZOS_INACTIVIDAD: readonly number[] = [30, 60, 480, 0];
/** Plazo de una empresa nueva y de una que no tiene la clave guardada (RF-52) */
export const PLAZO_INACTIVIDAD_OMISION = 480;
/** El 401 de una sesión cerrada por inactividad (RF-52): texto literal de la Spec y su código */
export const SESION_INACTIVA = "Tu sesión se cerró por inactividad.";
export const CODIGO_SESION_INACTIVA = "sesion_inactiva";

/** 400 de crear cuenta o aceptar una invitación sin aceptar los términos del pack y error de la casilla sin marcar (RF-55, respuesta RF-55 · P2) */
export const ACEPTAR_TERMINOS = "Para crear la cuenta debes aceptar los términos y la política de privacidad.";

/** Texto del 409 al abrir o aprobar el cierre sin el documento generado y del aviso de su pantalla (RF-71): una sola fuente para el servidor y la pantalla */
export const DOCUMENTO_SIN_GENERAR = "Primero aprueba los datos y genera el documento.";

/** Minutos de inactividad que cierran una sesión según los ajustes de la empresa; sin un valor válido, 480 (RF-52) */
export function plazoInactividad(settings: Partial<OrgSettings> | null | undefined): number {
  const v = settings?.inactividadMinutos;
  return typeof v === "number" && PLAZOS_INACTIVIDAD.includes(v) ? v : PLAZO_INACTIVIDAD_OMISION;
}

export interface User {
  id: string;
  orgId: string;
  email: string;
  name: string;
  role: Role;
  passwordHash: string;
  createdAt: string;
  lastLoginAt?: string;
  /** Eventos que la persona apagó (`false`) o volvió a encender por correo (RF-27); sin la clave, lo recibe */
  preferenciasAvisos?: Record<string, boolean>;
  /**
   * Si la persona confirmó su correo (RF-06). Una cuenta nueva nace con `false`; quien acepta una invitación, con
   * `true`. Sin el campo (personas que ya existían): verificada (`capabase_core/src/cuentas/verificacion.ts`).
   */
  correoVerificado?: boolean;
  /** Identificador de la cuenta de Google enlazada (RF-50, `sub` del token del ID). Nunca sale del servidor */
  googleSub?: string;
  /** Segundo factor activo (RF-51): el secreto TOTP, solo cifrado (`auth/segundo-factor.ts`) */
  totpSecretoCifrado?: string;
  /** Secreto TOTP inscrito y aún sin confirmar con un primer código, solo cifrado */
  totpPendienteCifrado?: string;
  /** Último paso TOTP aceptado: un código de ese paso o de uno anterior ya no sirve */
  totpUltimoPaso?: number | null;
  /** SHA-256 de cada código de respaldo sin usar */
  codigosRespaldo?: string[];
  /** Versión de los términos y la privacidad del pack que la persona aceptó, y cuándo (RF-55) */
  terminos?: { version: string; fecha: string };
}

/** Lo que nunca sale del servidor en una persona: la contraseña, sus preferencias, el enlace con Google y su segundo factor */
type CamposPrivados = "passwordHash" | "preferenciasAvisos" | "googleSub" | "totpSecretoCifrado" | "totpPendienteCifrado" | "totpUltimoPaso" | "codigosRespaldo";

/**
 * Sin la huella de la contraseña ni las preferencias de avisos (cada persona ve las suyas en su propio endpoint). Del
 * segundo factor sale solo si está activo (RF-51)
 */
export type PublicUser = Omit<User, CamposPrivados> & { segundoFactor?: boolean };

/**
 * Respuesta de `POST auth/login` cuando falta el segundo factor (RF-51): sin sesión todavía. `codigo`: pide el código de
 * la app o uno de respaldo; `inscribir`: la empresa lo exige y la persona no lo tiene, así que lo inscribe al entrar
 */
export type PasoSegundoFactor =
  | { segundoFactor: "codigo"; challenge: string }
  | { segundoFactor: "inscribir"; challenge: string; secret: string; otpauth: string };

/** Una invitación pendiente (RF-08): `enviada` y `vence` en ISO 8601 (UTC) */
export interface Invitacion {
  id: string;
  email: string;
  rol: Role;
  enviada: string;
  vence: string;
}

/** `GET team`: las personas de la empresa y sus invitaciones pendientes (no aceptadas, no anuladas, no vencidas) */
export interface Equipo {
  miembros: PublicUser[];
  invitaciones: Invitacion[];
}

/** `GET auth/invitation/:token`: lo que ve la persona invitada antes de aceptar */
export interface DatosInvitacion {
  empresa: string;
  invitador: string;
  rol: Role;
  email: string;
}

export interface Session {
  user: PublicUser;
  org: Org;
  /** Solo en una sesión de soporte (RF-17): el nombre del operador y cuándo termina; la persona es un lector de la empresa */
  soporte?: { operador: string; hasta: string };
}

/** Marca de una sesión de soporte en su registro (RF-17): quién entró, por qué y hasta cuándo (= `expira`) */
export interface SoporteSesion {
  operadorId: string;
  /** Nombre del operador, para la marca de `GET auth/me` y la franja */
  operador: string;
  motivo: string;
  hasta: string;
}

/**
 * Registro de una sesión de usuario en el servidor (colección `sesiones`, `capabase_core/src/auth/sesiones.ts`).
 * Nunca guarda el token: el token firmado lleva su `id` como `sid`. Fechas ISO 8601 en UTC.
 */
export interface RegistroSesion {
  id: string;
  uid: string;
  oid: string;
  creada: string;
  /** creada + la duración de la sesión (14 días por defecto); no se extiende con el uso */
  expira: string;
  /** se escribe como mucho una vez cada 5 minutos */
  ultimoUso: string;
  /** IP del cliente: `x-real-ip` o, si no viene, el último valor de `x-forwarded-for` (`ipCliente` de la API) */
  ip: string;
  /** dispositivo resumido del `User-Agent` (navegador y sistema), no el texto completo */
  agente: string;
  /** cuándo se cerró la sesión; `null` mientras siga abierta */
  revocada: string | null;
  /** Solo si el núcleo la cerró por inactividad (RF-52): su 401 lo dice. Otro cierre no la lleva */
  cierre?: "inactividad";
  /** Solo en una sesión de soporte (RF-17): sin persona de `users` como dueña, 30 minutos que no se renuevan */
  soporte?: SoporteSesion;
}

/** Una sesión vigente en `GET auth/sessions` */
export interface SesionActiva {
  id: string;
  dispositivo: string;
  ip: string;
  ultimoUso: string;
  /** true: es la sesión con la que se hizo la consulta */
  actual: boolean;
}

// ───────────────────────── Planes, suscripción y cuenta (RF-10, RF-11) ─────────────────────────

/** Un plan del catálogo global `planes` (RF-10). Nombres, precios y límites son datos, no constantes (RN-07) */
export interface Plan {
  id: string;
  nombre: string;
  descripcion: string;
  /** Monto mensual en CLP como texto canónico sin decimales; `""` = sin precio (la pantalla muestra «A convenir») */
  precioMensual: string;
  limites: { trabajosMes: number; miembros: number };
  visible: boolean;
  orden: number;
  /**
   * Solo en las respuestas de `GET plans` y `GET plataforma/orgs/:id` (RF-57), nunca guardados: el IVA y el total del
   * precio neto como texto canónico; `""` si el plan no tiene precio
   */
  precioIva?: string;
  precioTotal?: string;
  /**
   * El id del plan en cada pasarela que cobra por un producto propio (Lemon Squeezy, RF-44: su variante, solo dígitos;
   * `""` = sin variante, el plan se cobra a mano). Lo edita la consola; nunca sale en `GET plans` ni en `GET account`
   */
  idsProveedor?: { lemonsqueezy?: string };
  /**
   * Precio mensual en dólares, solo para mostrar (RF-44 · respuesta P3): texto canónico con punto y dos decimales
   * («49.00»); `""` = sin precio en dólares. `GET plans` y `GET account` lo entregan solo con Lemon Squeezy elegido
   */
  precioUsd?: string;
}

export type EstadoCuenta = "prueba" | "activa" | "pago_pendiente" | "suspendida";
export type MotivoSuspension = "fin_prueba" | "impago" | "operador" | "cancelacion";

/** La suscripción de una empresa (RF-11): una por empresa. Fechas ISO 8601 en UTC */
export interface Suscripcion {
  id: string;
  orgId: string;
  planId: string;
  estado: EstadoCuenta;
  pruebaHasta: string;
  periodoInicio: string;
  periodoFin: string;
  /** Solo con `estado` suspendida */
  suspendidaPor?: MotivoSuspension;
  /** Proveedor de cobro que confirmó el último pago (RF-18); sin valor se lee `manual` (RN-09) */
  proveedor?: string;
  /** Plan pedido al contratar (RF-20) o al cambiar de plan (RF-24): pasa a `planId` cuando se confirma el pago */
  planProximo?: string;
  /** Inicio de la mora (RF-23): instante ISO en que la cuenta pasó a `pago_pendiente`; se borra al salir de la mora */
  morosaDesde?: string;
  /** Por qué entró en mora (RF-23): el motivo del rechazo o el del período manual vencido */
  motivoMora?: string;
  /** Cancelación pedida por el admin (RF-24): la cuenta se suspende al llegar a `periodoFin` */
  cancelarAlFinal?: boolean;
  /** Suscripciones creadas en la pasarela al contratar (RF-21): con ellas se sabe qué plan se pagó (RF-18) */
  intentos?: IntentoCobro[];
  /** La suscripción de la pasarela que se pagó (RF-18): la que se renueva cada mes */
  suscripcionExterna?: string;
  /**
   * La suscripción pagada que la pasarela informó cancelada (RF-23, #63): con el mismo valor que `suscripcionExterna`,
   * el cierre de la cancelación al fin del período no vuelve a pedirle al proveedor que la cancele
   */
  suscripcionExternaCancelada?: string;
  /**
   * La pasarela que cobra `suscripcionExterna` (#92 · S2): la escribe `pagoConfirmado` con un pago de la pasarela que
   * calza y se borra donde se suelta `suscripcionExterna` (un pago manual tras la cancelación en la pasarela). Un pago
   * manual no la cambia: cambiar, cancelar, reanudar, cerrar y la baja la leen (`pasarelaDeSuscripcion`)
   */
  proveedorSuscripcion?: string;
}

/**
 * Un intento de cobro (RF-21): la suscripción que la pasarela creó al contratar, con el plan y el monto que se le
 * mandaron. Nunca se borra: un intento anulado que igual se paga activa su plan (RF-18).
 */
export interface IntentoCobro {
  /** Id de la suscripción en la pasarela */
  suscripcionExterna: string;
  planId: string;
  /** Precio mensual enviado a la pasarela, texto canónico (RN-05) */
  monto: string;
  /** Id del proveedor de cobro (`mercadopago`, …) */
  proveedor: string;
  /** Instante ISO de la contratación */
  creado: string;
  /** Se anuló en la pasarela al volver a contratar */
  anulado?: true;
  /** Un pago suyo activó su plan */
  pagado?: true;
}

/** Una franja de cuenta que la interfaz muestra arriba de la app (RF-11, RF-40) */
export interface Franja {
  tipo: "prueba" | "pago_pendiente" | "suspendida" | "cuota" | "correo_sin_verificar" | "soporte";
  texto: string;
  accion?: { etiqueta: string; href: string };
}

/** `GET account`: el estado de la cuenta de la empresa de la sesión */
export interface Cuenta {
  estado: EstadoCuenta;
  /** Solo con `estado` suspendida */
  motivoSuspension?: MotivoSuspension;
  /** El plan de la suscripción; `null` si ya no está en el catálogo */
  plan: Plan | null;
  periodoInicio: string;
  periodoFin: string;
  /** Solo en prueba; nunca menor que 0 */
  pruebaDiasRestantes?: number;
  uso: { trabajosMes: number; miembros: number };
  /** Los del plan; `null` sin plan */
  limites: Plan["limites"] | null;
  franjas: Franja[];
  /** La cancelación pedida al final del período (RF-24); siempre presente */
  cancelarAlFinal: boolean;
  /** El plan que rige desde el próximo período (RF-20, RF-24); solo si la suscripción lo tiene */
  planProximo?: Plan;
  /**
   * La pasarela canceló la suscripción pagada y `subscribe` ya deja contratar (#65 RF-23): en `pago_pendiente`, o en
   * `activa` desde `periodoFin`. Sin la clave en los demás casos
   */
  volverAContratar?: true;
  /**
   * El adaptador de cobro de la suscripción no deshace una cancelación (Flow, respuesta RF-43 · P0): la pantalla no ofrece
   * reanudar. Sin la clave en los demás casos
   */
  sinReanudar?: true;
}

// ───────────────────────── Consola de la plataforma (RF-15, RF-16) ─────────────────────────

/**
 * Un cobro de una empresa (colección por empresa `cobros`). `monto`: CLP en texto canónico sin decimales (RN-05), o USD
 * con punto y dos decimales («49.00») en un cobro de Lemon Squeezy (RF-44 · respuesta P0), que no lleva `neto` ni `iva`.
 * Un cobro guardado sin `moneda` se lee CLP
 */
export interface Cobro {
  id: string;
  orgId: string;
  monto: string;
  moneda: "CLP" | "USD";
  /** `devuelto`: un pago cobrado que la pasarela informó devuelto o desconocido (#91) */
  estado: "pendiente" | "pagado" | "rechazado" | "anulado" | "devuelto";
  /** `manual` = registrado a mano desde la consola */
  proveedor: string;
  /** `AAAA-MM-DD` (o un instante ISO, si lo trae el proveedor) */
  fecha: string;
  /** `AAAA-MM` */
  periodo?: string;
  medio?: string;
  /** Id del operador que lo registró */
  registradoPor?: string;
  factura?: { folio: string; archivo: string };
  /** Id del pago en el proveedor de cobro (RF-18) */
  idExterno?: string;
  /** Neto e IVA del cobro, desglosados de `monto` (el total pagado) con la tasa vigente (RF-57 · respuesta P1) */
  neto?: string;
  iva?: string;
}

/** Un ítem de `GET account/payments` (RF-22): `folio` solo si el cobro tiene factura */
export interface CobroHistorial {
  id: string;
  fecha: string;
  periodo?: string;
  monto: string;
  /** La moneda del cobro (RF-44): solo si la empresa tiene algún cobro en dólares; sin la clave, CLP */
  moneda?: Cobro["moneda"];
  estado: Cobro["estado"];
  folio?: string;
}

/** Un registro de la bitácora de plataforma (RN-04): ids, nunca correos ni nombres de personas de una empresa */
export interface EntradaBitacoraPlataforma {
  id: string;
  operadorId: string;
  accion: string;
  orgId?: string;
  motivo: string;
  detalle: string;
  fecha: string;
}

/** `GET plataforma/summary`: montos como texto canónico (RN-05) */
export interface ResumenPlataforma {
  porEstado: Record<EstadoCuenta, number>;
  altas30: number;
  ingresoMensual: string;
  cobrosMes: string;
  /**
   * Lo mismo en dólares, sumado aparte (RF-44 · respuesta P0): `precioUsd` de los planes de las empresas `activa` que pagan
   * con Lemon Squeezy y los cobros `USD` del mes. Solo si hay alguna de esas empresas o de esos cobros; si no, sin las claves
   */
  ingresoMensualUsd?: string;
  cobrosMesUsd?: string;
  /** El último respaldo de la base y si está atrasado (RF-49) */
  respaldo?: EstadoRespaldo;
}

/**
 * Estado del respaldo diario (RF-49): el último archivo de `respaldos/` (por la fecha de su nombre) con su fecha de
 * modificación (ISO) y su tamaño en bytes, o `null` si no hay ninguno; `atrasado` = sin respaldo o más de 48 horas.
 */
export interface EstadoRespaldo {
  ultimo: { archivo: string; fecha: string; bytes: number } | null;
  atrasado: boolean;
}

/** Un ítem de `GET plataforma/orgs` */
export interface EmpresaResumen {
  id: string;
  nombre: string;
  plan: string;
  estado: EstadoCuenta;
  trabajosMes: number;
  limiteTrabajos: number | null;
  miembros: number;
  ultimoIngreso?: string;
  alta: string;
}

/** Perfil de facturación de una empresa (lo escribe RF-19 en `orgs`; la consola solo lo lee). Campo sin dato: `""` */
export interface PerfilFacturacion {
  razonSocial: string;
  rut: string;
  giro: string;
  direccion: string;
  comuna: string;
  correoFacturacion: string;
  /**
   * Los datos de una empresa de fuera de Chile (RF-44 · respuesta P2): con Lemon Squeezy elegido, contratar exige país,
   * nombre legal, dirección y correo de facturación en vez de los datos chilenos. Solo están si se guardaron
   */
  pais?: string;
  nombreLegal?: string;
}

/**
 * `GET account/billing-profile`: el perfil y, con Lemon Squeezy elegido, `internacional: true` (la pantalla pide país y
 * nombre legal, RF-44 · respuesta P2). Sin la clave con otro proveedor
 */
export type RespuestaPerfilFacturacion = PerfilFacturacion & { internacional?: true };

/** Un aviso como lo ve el operador: el registro del envío, nunca su asunto ni su cuerpo */
export interface AvisoConsola {
  id: string;
  fecha: string;
  evento: string;
  canal: "app" | "correo";
  estado: string;
  intentos: number;
  error?: string;
}

/** `GET plataforma/orgs/:id` */
export interface DetalleEmpresa {
  empresa: { id: string; nombre: string; alta: string };
  suscripcion: Suscripcion;
  plan: Plan | null;
  perfilFacturacion: PerfilFacturacion | null;
  uso: { trabajosMes: number; miembros: number };
  limites: Plan["limites"] | null;
  miembros: Array<{ id: string; nombre: string; email: string; rol: Role; ultimoIngreso?: string }>;
  cobros: Cobro[];
  avisos: AvisoConsola[];
  bitacora: AuditEvent[];
  /** Trabajo nocturno habilitado (#67 RF-80); el núcleo siempre lo envía */
  trabajoNocturno?: boolean;
  /**
   * La pasarela sigue cobrando sola (#92 · S8, `cobroAutomaticoActivo`): la consola avisa al suspender y al registrar un
   * pago manual; el núcleo siempre lo envía
   */
  cobroAutomatico?: boolean;
}

// ───────────────────────── Documento renderizable ─────────────────────────

export type InlineRun = { text: string; bold?: boolean; italic?: boolean; underline?: boolean };

export type DocBlock =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "paragraph"; runs: InlineRun[]; align?: "left" | "center" | "right" | "justify" }
  | { type: "list"; ordered?: boolean; items: string[] }
  | { type: "table"; header?: string[]; rows: string[][] }
  | { type: "notice"; text: string }
  | { type: "pagebreak" };

// ───────────────────────── Estadísticas ─────────────────────────

export interface Stats {
  total: number;
  generated: number;
  inProgress: number;
  pendingReview: number;
  thisMonth: number;
  errors: number;
  /** Conteo por etapa sin lo archivado (#66 RF-67), solo con un pack con etapas */
  byStage?: Record<string, number>;
}
