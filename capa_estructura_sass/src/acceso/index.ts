/** Pantallas de acceso (RF-36): componentes por props, contenedores con el SDK y el destino tras entrar. */
export { AccesoMarco, Isotipo, Marca, type AccesoMarcoProps } from "./acceso-marco";
export { EncabezadoTarjeta, EnlaceTexto, EstadoMensaje } from "./partes";
export { FormEntrar, type DatosEntrar, type FormEntrarProps } from "./form-entrar";
export { FormCrearCuenta, type DatosCrearCuenta, type FormCrearCuentaProps } from "./form-crear-cuenta";
export { EstadoVerificacion, type EstadoVerificacionProps } from "./estado-verificacion";
export { FormOlvide, type FormOlvideProps } from "./form-olvide";
export { FormRestablecer, type FormRestablecerProps } from "./form-restablecer";
export { TarjetaInvitacion, type TarjetaInvitacionProps } from "./tarjeta-invitacion";
export { BotonGoogle } from "./boton-google";
export { FormEmpresaGoogle, type FormEmpresaGoogleProps } from "./form-empresa-google";
/** Términos y privacidad al crear cuenta, aceptar una invitación y entrar (RF-55) */
export { ACEPTAR_TERMINOS, CasillaTerminos, type CasillaTerminosProps } from "./casilla-terminos";
export { PasoTerminos, type PasoTerminosProps } from "./paso-terminos";
export {
  CodigosRespaldo,
  InscribirFactor,
  PasoCodigo,
  type CodigosRespaldoProps,
  type InscribirFactorProps,
  type PasoCodigoProps,
} from "./form-segundo-factor";
export {
  PaginaCrearCuenta,
  PaginaEntrar,
  PaginaGoogle,
  PaginaInvitacion,
  PaginaOlvide,
  PaginaRestablecer,
  PaginaVerificar,
  type ValoresAcceso,
} from "./paginas";
export { destinoTrasEntrar } from "./destino";
