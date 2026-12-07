import { PaginaBienvenida } from "../bienvenida/pagina-bienvenida";

export type { PaginaBienvenidaProps as BienvenidaProps } from "../bienvenida/pagina-bienvenida";

/**
 * Punto de montaje de `/bienvenida` (RF-35 · RF-37): el asistente de la primera vez del paquete. El nicho le pasa su
 * inicio y su pantalla de nuevo trabajo; con otro rol que no sea admin, la pantalla vuelve a ese inicio.
 */
export default PaginaBienvenida;
