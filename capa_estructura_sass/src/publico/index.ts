/**
 * Páginas públicas: precios (RF-42), portada de venta (RF-53), contacto (RF-54) y términos y privacidad (RF-55).
 * Componentes por props, la carga con el SDK y sus contenedores.
 */
export { CabeceraPublica, type CabeceraPublicaProps } from "./cabecera-publica";
export { TarjetaPlan, TarjetaPlanSkeleton, type TarjetaPlanProps } from "./tarjeta-plan";
export { PreguntasFrecuentes, type PreguntaFrecuente } from "./preguntas-frecuentes";
export { PiePublico, type PiePublicoProps } from "./pie-publico";
export { PaginaPrecios, type PaginaPreciosProps } from "./pagina-precios";
export { cargarPrecios, destinoContacto, type DatosPrecios, type SdkPrecios } from "./cargar-precios";
export { PaginaPreciosConectada, type PaginaPreciosConectadaProps } from "./precios-conectada";
/** Portada de venta (RF-53) */
export { PaginaVenta, type PaginaVentaProps } from "./pagina-venta";
export { PaginaVentaConectada, type PaginaVentaConectadaProps } from "./venta-conectada";
/** Página de contacto (RF-54) */
export { FormContacto, type FormContactoProps } from "./form-contacto";
export { PaginaContacto, type PaginaContactoProps } from "./pagina-contacto";
export { PaginaContactoConectada, type PaginaContactoConectadaProps } from "./contacto-conectada";
/** Términos de servicio y política de privacidad (RF-55) */
export { PaginaCondiciones, type PaginaCondicionesProps, type DocumentoCondiciones } from "./pagina-condiciones";
