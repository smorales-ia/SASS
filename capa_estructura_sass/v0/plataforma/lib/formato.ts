/**
 * Formatea un monto en pesos chilenos que llega como texto de dígitos.
 * Trabaja sobre el texto para no perder precisión ni redondear: "49000" → "$49.000".
 */
export function formatoCLP(monto: string): string {
  const digitos = (monto ?? "").trim();
  if (digitos === "") return "A convenir";
  if (!/^\d+$/.test(digitos)) return digitos;
  const sinCeros = digitos.replace(/^0+(?=\d)/, "");
  return "$" + sinCeros.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

const fechaCL = new Intl.DateTimeFormat("es-CL", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "America/Santiago",
});

const fechaHoraCL = new Intl.DateTimeFormat("es-CL", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Santiago",
});

function aFecha(iso: string): Date | null {
  const fecha = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

export function formatoFecha(iso?: string): string {
  if (!iso) return "Sin registro";
  const fecha = aFecha(iso);
  return fecha ? fechaCL.format(fecha) : iso;
}

export function formatoFechaHora(iso?: string): string {
  if (!iso) return "Sin registro";
  const fecha = aFecha(iso);
  return fecha ? fechaHoraCL.format(fecha) : iso;
}

/** "2026-11" → "noviembre 2026" */
export function formatoPeriodo(periodo: string): string {
  const [anio, mes] = periodo.split("-");
  if (!anio || !mes) return periodo;
  const fecha = new Date(Number(anio), Number(mes) - 1, 15);
  if (Number.isNaN(fecha.getTime())) return periodo;
  return new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric" }).format(fecha);
}
