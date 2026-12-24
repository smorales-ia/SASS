/** Piezas del marco que cada nicho monta en su barra, su layout y su inicio. */
export { CampanaAvisos } from "./campana-avisos";
export { FranjaCuenta } from "./franja-cuenta";
export { ListaBienvenida, type ListaBienvenidaProps } from "./lista-bienvenida";
/** Plazos y vencimientos (#66 RF-72): la sección de una operación y los próximos 14 días del inicio. */
export { PlazosOperacion, type PlazosOperacionProps } from "./plazos-operacion";
export { ProximosVencimientos, type ProximosVencimientosProps } from "./proximos-vencimientos";
/** Vuelta a Entrar tras un cierre por inactividad (RF-52): la usa el proveedor de sesión de cada nicho. */
export { entradaPorInactividad } from "../comun/volver";
