/**
 * Formatea un monto en pesos chilenos trabajando sobre el texto, sin convertirlo a número,
 * para no perder precisión en montos grandes.
 * "49000" → "$49.000"; "" → "A convenir".
 */
export function formatoCLP(monto: string): string {
  const digitos = monto.replace(/\D/g, "")
  if (digitos === "") return "A convenir"
  const sinCerosIniciales = digitos.replace(/^0+(?=\d)/, "")
  return `$${sinCerosIniciales.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`
}

const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/

/**
 * Fecha en español de Chile. Las fechas sin hora ("2027-01-05") se muestran tal cual,
 * sin desplazarlas por zona horaria; las fechas con hora se muestran en hora de Santiago.
 */
export function formatoFecha(iso: string, conHora = false): string {
  const esSoloFecha = SOLO_FECHA.test(iso)
  const fecha = new Date(esSoloFecha ? `${iso}T00:00:00Z` : iso)
  if (Number.isNaN(fecha.getTime())) return iso
  return new Intl.DateTimeFormat("es-CL", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(conHora && !esSoloFecha ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: esSoloFecha ? "UTC" : "America/Santiago",
  }).format(fecha)
}

export function formatoNumero(valor: number): string {
  return new Intl.NumberFormat("es-CL").format(valor)
}
