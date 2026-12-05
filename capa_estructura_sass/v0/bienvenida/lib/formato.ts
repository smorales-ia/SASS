/**
 * Formatea un monto en pesos chilenos a partir de un texto de dígitos.
 * No convierte a número, para no perder precisión en montos grandes.
 * "49000" → "$49.000" · "" → "A convenir"
 */
export function formatoCLP(monto: string): string {
  const digitos = monto.trim()
  if (digitos === "") return "A convenir"
  const conMiles = digitos.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  return `$${conMiles}`
}

const formateadorFecha = new Intl.DateTimeFormat("es-CL", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "America/Santiago",
})

/** "2026-05-12T14:30:00-04:00" → "12 de mayo de 2026" */
export function formatoFecha(iso: string): string {
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return iso
  return formateadorFecha.format(fecha)
}
