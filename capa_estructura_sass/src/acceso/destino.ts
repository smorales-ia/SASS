/**
 * Destino tras entrar (Respuesta RF-35 · P1): `volver` solo si es una ruta relativa del mismo sitio; si no, `hrefInicio`.
 * Una sola definición: la de `src/comun/volver.ts` (bloque 1), que además descarta barras invertidas y caracteres de
 * control. Este módulo la reexporta para las pantallas de acceso.
 */
export { destinoTrasEntrar } from "../comun/volver";
