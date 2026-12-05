/**
 * Formatea un monto en pesos chilenos trabajando sobre el texto,
 * sin convertirlo a número, para no perder precisión ni alterar el valor.
 * "49000" → "$49.000"; "" → "A convenir".
 */
export function formatoCLP(monto: string): string {
  const limpio = monto.trim();
  if (limpio === "") return "A convenir";
  if (!/^\d+$/.test(limpio)) return limpio;
  const sinCerosIniciales = limpio.replace(/^0+(?=\d)/, "");
  return "$" + sinCerosIniciales.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Formatea una fecha ISO en español de Chile.
 * Las fechas sin hora ("2026-05-12") se leen en UTC para que no cambien de día
 * al mostrarse en la zona horaria de Chile.
 */
export function formatoFecha(
  iso: string,
  opciones: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" },
): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  return new Intl.DateTimeFormat("es-CL", {
    ...opciones,
    timeZone: SOLO_FECHA.test(iso) ? "UTC" : "America/Santiago",
  }).format(fecha);
}

export function formatoNumero(valor: number): string {
  return new Intl.NumberFormat("es-CL").format(valor);
}
