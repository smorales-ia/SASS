/**
 * Destino tras entrar: `volver` solo si es una ruta relativa del mismo sitio; si no, el inicio del nicho.
 * Se descarta lo ausente, lo que no es texto, lo que no empieza con `/`, lo de protocolo relativo (`//…`),
 * cualquier barra invertida y los caracteres de control (los navegadores los quitan y `/\t/x` acaba en `//x`).
 */
export function destinoTrasEntrar(volver: unknown, hrefInicio: string): string {
  if (typeof volver !== "string" || volver === "") return hrefInicio;
  if (!volver.startsWith("/") || volver.startsWith("//")) return hrefInicio;
  if (volver.includes("\\")) return hrefInicio;
  if (/[\u0000-\u001f\u007f]/.test(volver)) return hrefInicio;
  return volver;
}

/** Código del 401 de una sesión cerrada por inactividad (RF-52), el `code` que entrega el núcleo. */
const SESION_INACTIVA = "sesion_inactiva";

/**
 * Entrada tras un cierre por inactividad (RF-52): con el código `sesion_inactiva`, `/entrar` con el motivo y la ruta
 * actual como `volver` (solo si es del mismo sitio, igual que `destinoTrasEntrar`); con otro código o sin código, `null`.
 */
export function entradaPorInactividad(code: string | undefined, rutaActual: string): string | null {
  if (code !== SESION_INACTIVA) return null;
  const volver = destinoTrasEntrar(rutaActual, "");
  return volver ? `/entrar?volver=${encodeURIComponent(volver)}&motivo=inactividad` : "/entrar?motivo=inactividad";
}
