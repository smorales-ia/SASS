// Todas las fechas se muestran en hora de Chile continental, así el servidor y el navegador
// producen el mismo texto aunque estén en zonas horarias distintas.
const ZONA = "America/Santiago";
const LOCALE = "es-CL";

const fmtFecha = new Intl.DateTimeFormat(LOCALE, { timeZone: ZONA, day: "numeric", month: "long", year: "numeric" });
const fmtHora = new Intl.DateTimeFormat(LOCALE, { timeZone: ZONA, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const fmtClaveDia = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" });
const fmtDiaLargo = new Intl.DateTimeFormat(LOCALE, { timeZone: ZONA, weekday: "long", day: "numeric", month: "long" });
const fmtDiaLargoConAnio = new Intl.DateTimeFormat(LOCALE, { timeZone: ZONA, weekday: "long", day: "numeric", month: "long", year: "numeric" });
const fmtRelativo = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });

/** "49000" → "$49.000"; "" → "A convenir". No convierte a número, así no pierde precisión. */
export function formatoCLP(monto: string): string {
  const limpio = monto.trim();
  if (limpio === "") return "A convenir";
  if (!/^\d+$/.test(limpio)) return limpio;
  const sinCeros = limpio.replace(/^0+(?=\d)/, "");
  return "$" + sinCeros.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** "2026-12-05T14:00:00-03:00" → "5 de diciembre de 2026" */
export function formatoFecha(iso: string): string {
  return fmtFecha.format(new Date(iso));
}

/** "14:32" */
export function formatoHora(iso: string): string {
  return fmtHora.format(new Date(iso));
}

/** "hace 2 horas", "ayer", "hace 3 días"; sobre una semana muestra la fecha. */
export function formatoFechaRelativa(iso: string, ahora: string | Date = new Date()): string {
  const fecha = new Date(iso).getTime();
  const base = new Date(ahora).getTime();
  const segundos = Math.round((fecha - base) / 1000);
  const abs = Math.abs(segundos);
  if (abs < 60) return "hace un momento";
  if (abs < 3600) return fmtRelativo.format(Math.round(segundos / 60), "minute");
  if (abs < 86400) return fmtRelativo.format(Math.round(segundos / 3600), "hour");
  if (abs < 86400 * 7) return fmtRelativo.format(Math.round(segundos / 86400), "day");
  return formatoFecha(iso);
}

/** Clave "AAAA-MM-DD" del día en hora de Chile, útil para agrupar. */
export function claveDia(iso: string | Date): string {
  return fmtClaveDia.format(new Date(iso));
}

/** "Hoy", "Ayer" o "Viernes 28 de noviembre". */
export function etiquetaDia(iso: string, ahora: string | Date = new Date()): string {
  const clave = claveDia(iso);
  const hoy = claveDia(ahora);
  const ayer = claveDia(new Date(new Date(ahora).getTime() - 86400000));
  if (clave === hoy) return "Hoy";
  if (clave === ayer) return "Ayer";
  const mismoAnio = clave.slice(0, 4) === hoy.slice(0, 4);
  const texto = (mismoAnio ? fmtDiaLargo : fmtDiaLargoConAnio).format(new Date(iso));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Texto de la franja de soporte. */
export function textoSoporte(operador: string, terminaIso: string): string {
  return `Sesión de soporte de ${operador} · solo lectura · termina a las ${formatoHora(terminaIso)}`;
}
