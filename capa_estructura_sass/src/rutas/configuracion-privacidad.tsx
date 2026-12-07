import { PaginaPrivacidad, type PaginaPrivacidadProps } from "../contenedores/configuracion/pagina-privacidad";

/** Valores que el nicho pasa a la pantalla de privacidad: su contenido de privacidad como `children`. */
export type ConfiguracionPrivacidadProps = PaginaPrivacidadProps;

/** Punto de montaje de `/configuracion/privacidad`: la pantalla de Privacidad del paquete con el contenido del nicho (RF-38). */
export default PaginaPrivacidad;
