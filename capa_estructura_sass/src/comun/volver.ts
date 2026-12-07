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
