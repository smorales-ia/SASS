/**
 * Agrega separador de miles y signo $ a un texto de dígitos sin convertirlo a
 * número, para no perder precisión ni depender de la configuración regional.
 */
export function formatoCLP(monto: string): string {
  const digitos = monto.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  if (digitos === "") return "A convenir";
  return `$${digitos.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

const ZONA = "America/Santiago";

const fecha = new Intl.DateTimeFormat("es-CL", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: ZONA,
});

const fechaHora = new Intl.DateTimeFormat("es-CL", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: ZONA,
});

export function formatoFecha(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Sin fecha";
  return fecha.format(d);
}

export function formatoFechaHora(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Sin fecha";
  return fechaHora.format(d);
}
