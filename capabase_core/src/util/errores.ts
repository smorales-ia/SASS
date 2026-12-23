/**
 * Registro de errores (Spec RF-48): la lógica común y pura del aviso a Sentry. Sin Node ni Next ni el SDK: el núcleo
 * recibe `reportarError` por su configuración y el nicho que se despliega pone el SDK (`@sentry/nextjs`).
 *
 * - El filtro es una **lista blanca**: un evento enviado no se puede retirar, así que todo campo que el SDK sume queda
 *   fuera hasta que se agregue a `POR_CONFIRMAR_SENTRY`. Nunca sale el mensaje del error (`value`), solo su tipo y la
 *   pila; el mensaje completo queda en `console.error` (el log del hosting).
 * - La ruta va como patrón (`jobs/:id` en la API, `/operaciones/[id]` en las pantallas), nunca con el id real.
 * - Sin DSN válido o fuera de producción (`next dev`, vitest) no hay opciones: el SDK no se inicia.
 */

/**
 * Lo que se confirma con la cuenta real (plan de cierre §5 B y C.3). Por confirmar: que llega y se agrupa un evento
 * con solo `camposEvento`; el host de ingesta del DSN real (lo toma `origenSentry` del propio DSN); que el panel
 * muestra `environment` (`dev` y `production`, separados) y `release`.
 */
export const POR_CONFIRMAR_SENTRY = {
  /** Claves de primer nivel del evento que salen; las demás se quitan */
  camposEvento: ["event_id", "timestamp", "platform", "level", "environment", "release", "sdk", "tags", "exception"],
  /** Etiquetas (`tags`) que salen; las demás se quitan */
  etiquetas: ["origen", "metodo", "ruta"],
} as const;

/** De dónde viene el error y la ruta como patrón (nunca el id real ni la consulta) */
export interface ContextoError {
  origen: "api" | "tarea" | "pantalla";
  ruta: string;
  metodo?: string;
}

/** El aviso que el nicho entrega al núcleo (`CapabaseConfig.reportarError`) */
export type ReportarError = (error: unknown, contexto: ContextoError) => unknown;

type Registro = Record<string, unknown>;

const esRegistro = (v: unknown): v is Registro => typeof v === "object" && v !== null && !Array.isArray(v);

/** Campos de un marco de la pila que salen: sin `vars` ni líneas de código */
const CAMPOS_MARCO = ["filename", "function", "module", "lineno", "colno", "in_app"] as const;

function filtrarMarco(marco: unknown): Registro {
  const fuera: Registro = {};
  if (!esRegistro(marco)) return fuera;
  for (const c of CAMPOS_MARCO) if (marco[c] !== undefined) fuera[c] = marco[c];
  return fuera;
}

/** De cada excepción, solo `type` y los marcos de la pila filtrados (sin `value`) */
function filtrarExcepcion(exc: unknown): Registro | undefined {
  if (!esRegistro(exc) || !Array.isArray(exc.values)) return undefined;
  const values = exc.values.filter(esRegistro).map((v) => {
    const fuera: Registro = {};
    if (typeof v.type === "string") fuera.type = v.type;
    if (esRegistro(v.stacktrace) && Array.isArray(v.stacktrace.frames)) fuera.stacktrace = { frames: v.stacktrace.frames.map(filtrarMarco) };
    return fuera;
  });
  return { values };
}

/** Del `sdk`, solo su nombre y versión */
function filtrarSdk(sdk: unknown): Registro | undefined {
  if (!esRegistro(sdk)) return undefined;
  const fuera: Registro = {};
  if (typeof sdk.name === "string") fuera.name = sdk.name;
  if (typeof sdk.version === "string") fuera.version = sdk.version;
  return fuera;
}

/**
 * Un evento nuevo con solo las claves de `POR_CONFIRMAR_SENTRY.camposEvento`; de `tags`, solo las de `etiquetas` (las
 * que falten se toman de `porOmision`); de cada excepción, solo `type` y los marcos de la pila.
 */
export function filtrarEvento<E extends object>(evento: E, porOmision: Partial<ContextoError> = {}): E {
  const origen = evento as Registro;
  const fuera: Registro = {};
  for (const clave of POR_CONFIRMAR_SENTRY.camposEvento) {
    const valor = origen[clave];
    if (clave === "tags") {
      const tags: Registro = {};
      const delEvento = esRegistro(valor) ? valor : {};
      for (const e of POR_CONFIRMAR_SENTRY.etiquetas) {
        const v = delEvento[e] ?? porOmision[e];
        if (v !== undefined && v !== null) tags[e] = String(v);
      }
      if (Object.keys(tags).length > 0) fuera.tags = tags;
    } else if (clave === "exception") {
      const exc = filtrarExcepcion(valor);
      if (exc) fuera.exception = exc;
    } else if (clave === "sdk") {
      const sdk = filtrarSdk(valor);
      if (sdk) fuera.sdk = sdk;
    } else if (typeof valor === "string" || typeof valor === "number") {
      fuera[clave] = valor;
    }
  }
  return fuera as E;
}

/** Segmento que se conserva: solo letras minúsculas a–z separadas por guiones */
const SEGMENTO_FIJO = /^[a-z]+(?:-[a-z]+)*$/;

/** La ruta de una pantalla como patrón: sin consulta ni fragmento y con `[id]` en todo segmento que no sea fijo */
export function rutaComoPatron(pathname: string): string {
  const sinConsulta = pathname.split(/[?#]/, 1)[0] ?? "";
  return sinConsulta
    .split("/")
    .map((s) => (s === "" || SEGMENTO_FIJO.test(s) ? s : "[id]"))
    .join("/");
}

/** El origen `https://<host>` del DSN, sin la clave; `null` si el DSN falta o no es una URL `https:` */
export function origenSentry(dsn: string | undefined | null): string | null {
  if (!dsn) return null;
  let url: URL;
  try {
    url = new URL(dsn);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !url.host) return null;
  return `https://${url.host}`;
}

export interface EntradaOpcionesSentry {
  dsn: string | undefined | null;
  nodeEnv: string | undefined;
  ambiente?: string | null;
  version?: string | null;
  origen: ContextoError["origen"];
  /** La ruta actual de la pantalla (en el navegador, `location.pathname`) */
  rutaActual?: () => string;
}

export interface OpcionesSentry {
  dsn: string;
  environment: string;
  release?: string;
  sendDefaultPii: false;
  beforeBreadcrumb: () => null;
  beforeSend: <E extends object>(evento: E) => E;
}

/**
 * Las opciones de `Sentry.init`, o `null` si no hay un DSN válido o si `nodeEnv` no es `production`. Sin trazas ni
 * repeticiones, sin migas y con el filtro de la lista blanca antes de enviar.
 */
export function opcionesSentry(e: EntradaOpcionesSentry): OpcionesSentry | null {
  if (!e.dsn || !origenSentry(e.dsn) || e.nodeEnv !== "production") return null;
  const { origen, rutaActual } = e;
  return {
    dsn: e.dsn,
    environment: e.ambiente || "production",
    ...(e.version ? { release: e.version } : {}),
    sendDefaultPii: false,
    beforeBreadcrumb: () => null,
    beforeSend: (evento) => {
      let ruta: string | undefined;
      try {
        ruta = rutaActual ? rutaComoPatron(rutaActual()) : undefined;
      } catch {
        ruta = undefined;
      }
      return filtrarEvento(evento, ruta === undefined ? { origen } : { origen, ruta });
    },
  };
}

/** Llama a `reportar` si existe. Nunca lanza y absorbe una promesa rechazada: un aviso caído no cambia la respuesta */
export function avisarError(reportar: ReportarError | undefined | null, error: unknown, contexto: ContextoError): void {
  if (typeof reportar !== "function") return;
  try {
    const r = reportar(error, contexto);
    if (r && typeof (r as PromiseLike<unknown>).then === "function") Promise.resolve(r).catch(() => undefined);
  } catch {
    // un aviso que falla no se propaga
  }
}
