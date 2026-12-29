/** Piezas del marco que cada nicho monta en su barra, su layout y su inicio. */
export { CampanaAvisos } from "./campana-avisos";
export { FranjaCuenta } from "./franja-cuenta";
export { ListaBienvenida, type ListaBienvenidaProps } from "./lista-bienvenida";
/** Plazos y vencimientos (#66 RF-72): la sección de una operación y los próximos 14 días del inicio. */
export { PlazosOperacion, type PlazosOperacionProps } from "./plazos-operacion";
export { ProximosVencimientos, type ProximosVencimientosProps } from "./proximos-vencimientos";
/** Salidas que no llegaron a la carpeta, con «Volver a guardar» (#67 RF-76): cada nicho la monta en su resultado. */
export { CarpetaPendiente, type CarpetaPendienteProps } from "./carpeta-pendiente";
/** Trabajo nocturno (#67 RF-80): el panel «Para la noche» y el botón de cada fila en Operaciones, y el resultado en Inicio. */
export { BotonParaLaNoche, type BotonParaLaNocheProps, ParaLaNoche, type ParaLaNocheProps, ResultadoNoche, type ResultadoNocheProps } from "./trabajo-nocturno";
/** La bitácora de la empresa con filtros (#66 RF-75): cada nicho la monta en Privacidad, solo para un admin. */
export { BitacoraPrivacidad } from "./bitacora-privacidad";
/** Baja un `Blob` como archivo sin dejar la pantalla (#66 RF-74): Plan y la exportación a Excel de cada nicho. */
export { guardarArchivo } from "../comun/guardar-archivo";
/** Vuelta a Entrar tras un cierre por inactividad (RF-52): la usa el proveedor de sesión de cada nicho. */
export { entradaPorInactividad } from "../comun/volver";
