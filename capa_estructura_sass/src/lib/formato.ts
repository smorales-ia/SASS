/** Formatos de fecha de las pantallas comunes, en la zona de Chile y sin depender de la configuración del navegador. */
const ZONA = "America/Santiago";

const fecha = new Intl.DateTimeFormat("es-CL", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: ZONA,
});

/** Fecha corta («2 ene 2026») para «Último ingreso», «Vence» y «Último uso»; un texto que no es fecha sale «Sin fecha». */
export function formatoFecha(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Sin fecha";
  return fecha.format(d);
}

const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Fecha larga («5 de enero de 2027») para el plan y los cobros. Una fecha sin hora («2026-12-01») se muestra tal cual,
 * sin correrla por la zona horaria; una con hora, en la hora de Chile. Un texto que no es fecha sale «Sin fecha».
 */
export function formatoFechaLarga(iso: string): string {
  const soloFecha = SOLO_FECHA.test(iso);
  const d = new Date(soloFecha ? `${iso}T00:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return "Sin fecha";
  return new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: soloFecha ? "UTC" : ZONA,
  }).format(d);
}

/**
 * Monto en pesos chilenos desde su texto canónico (RN-05), sin pasarlo a número para no perder cifras:
 * «49000» → «$49.000»; sin precio («») → «A convenir» (RN-07).
 */
export function formatoCLP(monto: string): string {
  const [entero = "", decimales = ""] = monto.trim().split(".");
  const digitos = entero.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  if (digitos === "") return "A convenir";
  const miles = digitos.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const fraccion = decimales.replace(/\D/g, "").replace(/0+$/, "");
  return fraccion ? `$${miles},${fraccion}` : `$${miles}`;
}

/**
 * Monto en dólares desde su texto canónico (RF-44 · respuesta P3), sin pasarlo a número: punto decimal y dos decimales,
 * con el prefijo «US$ » («49» → «US$ 49.00», «49.5» → «US$ 49.50»). Sin precio («») → «A convenir».
 */
export function formatoUSD(monto: string): string {
  const [entero = "", decimales = ""] = monto.trim().split(".");
  const digitos = entero.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  if (digitos === "") return "A convenir";
  const fraccion = decimales.replace(/\D/g, "").padEnd(2, "0");
  return `US$ ${digitos}.${fraccion}`;
}

/** Un monto según su moneda: «USD» con `formatoUSD`; otra o ninguna (un cobro guardado sin moneda es CLP), `formatoCLP`. */
export function formatoMonto(monto: string, moneda?: string): string {
  return moneda === "USD" ? formatoUSD(monto) : formatoCLP(monto);
}

/** La nota que acompaña un precio en dólares (RF-44 · respuesta P3) */
export const NOTA_IMPUESTOS_USD = "Los impuestos de tu país se calculan al pagar.";

/**
 * Si un plan se muestra en dólares: tiene precio y el servidor le entregó `precioUsd` (solo lo hace con Lemon Squeezy
 * elegido, RF-44). Un plan sin precio sigue «A convenir» (RN-07).
 */
export function precioEnDolares(plan: { precioMensual: string; precioUsd?: string }): boolean {
  return plan.precioMensual.trim() !== "" && !!plan.precioUsd?.trim();
}

const hora = new Intl.DateTimeFormat("es-CL", { timeZone: ZONA, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const clave = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" });
const diaLargo = new Intl.DateTimeFormat("es-CL", { timeZone: ZONA, weekday: "long", day: "numeric", month: "long" });
const diaLargoConAnio = new Intl.DateTimeFormat("es-CL", { timeZone: ZONA, weekday: "long", day: "numeric", month: "long", year: "numeric" });
const relativo = new Intl.RelativeTimeFormat("es-CL", { numeric: "auto" });

/** Hora del día en Chile («14:32»). */
export function formatoHora(iso: string): string {
  return hora.format(new Date(iso));
}

/** «hace 2 horas», «ayer», «hace 3 días»; desde una semana, la fecha larga. */
export function formatoFechaRelativa(iso: string, ahora: string | Date = new Date()): string {
  const segundos = Math.round((new Date(iso).getTime() - new Date(ahora).getTime()) / 1000);
  const abs = Math.abs(segundos);
  if (abs < 60) return "hace un momento";
  if (abs < 3600) return relativo.format(Math.round(segundos / 60), "minute");
  if (abs < 86400) return relativo.format(Math.round(segundos / 3600), "hour");
  if (abs < 86400 * 7) return relativo.format(Math.round(segundos / 86400), "day");
  return formatoFechaLarga(iso);
}

/** Clave «AAAA-MM-DD» del día en Chile, para agrupar por día. */
export function claveDia(iso: string | Date): string {
  return clave.format(new Date(iso));
}

/** «Hoy», «Ayer» o el día con su nombre («Viernes 28 de noviembre»; con el año si no es el actual). */
export function etiquetaDia(iso: string, ahora: string | Date = new Date()): string {
  const dia = claveDia(iso);
  const hoy = claveDia(ahora);
  const ayer = claveDia(new Date(new Date(ahora).getTime() - 86_400_000));
  if (dia === hoy) return "Hoy";
  if (dia === ayer) return "Ayer";
  const texto = (dia.slice(0, 4) === hoy.slice(0, 4) ? diaLargo : diaLargoConAnio).format(new Date(iso));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const fechaHora = new Intl.DateTimeFormat("es-CL", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: ZONA,
});

/** Fecha y hora cortas en Chile («2 dic 2026, 12:00»); un texto que no es fecha sale «Sin fecha». */
export function formatoFechaHora(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Sin fecha";
  return fechaHora.format(d);
}

const mesAnio = new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric", timeZone: "UTC" });

/** Un período «AAAA-MM» como mes y año («noviembre de 2026»); otro texto sale tal cual. */
export function formatoPeriodo(periodo: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(periodo);
  if (!m) return periodo;
  return mesAnio.format(new Date(`${m[1]}-${m[2]}-15T12:00:00Z`));
}

const numero = new Intl.NumberFormat("es-CL");

/** Un conteo con separador de miles («1.000»). */
export function formatoNumero(valor: number): string {
  return numero.format(valor);
}

const unDecimal = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 });
const UNIDADES_TAMANO = ["KB", "MB", "GB", "TB"] as const;

/** Tamaño de un archivo en bytes, en base 1024 y con un decimal: «512 B», «2,4 KB», «1,5 MB». */
export function formatoTamano(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${formatoNumero(Math.max(0, Math.round(Number.isFinite(bytes) ? bytes : 0)))} B`;
  let valor = bytes;
  let i = -1;
  do {
    valor /= 1024;
    i += 1;
  } while (valor >= 1024 && i < UNIDADES_TAMANO.length - 1);
  return `${unDecimal.format(valor)} ${UNIDADES_TAMANO[i]}`;
}
