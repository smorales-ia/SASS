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
