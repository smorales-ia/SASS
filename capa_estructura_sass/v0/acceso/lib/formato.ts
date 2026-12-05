/**
 * Formatea un monto en pesos chilenos a partir de un texto de dígitos.
 * Trabaja sobre el texto, sin convertirlo a número, para no perder precisión.
 * "49000" → "$49.000" · "" → "A convenir"
 */
export function formatoCLP(monto: string): string {
  const digitos = monto.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  if (digitos === "") return "A convenir";
  return `$${digitos.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Formatea una fecha ISO en es-CL ("12 de mayo de 2026").
 * Las fechas sin hora se leen en UTC para que no se corran un día por la zona horaria.
 */
export function formatoFecha(iso: string, opciones: { conHora?: boolean } = {}): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return "";
  const soloFecha = SOLO_FECHA.test(iso);
  return new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(opciones.conHora && !soloFecha ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: soloFecha ? "UTC" : "America/Santiago",
  }).format(fecha);
}
