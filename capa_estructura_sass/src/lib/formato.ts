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

const numero = new Intl.NumberFormat("es-CL");

/** Un conteo con separador de miles («1.000»). */
export function formatoNumero(valor: number): string {
  return numero.format(valor);
}
