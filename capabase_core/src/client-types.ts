import type { AvisoConsola } from "./types";

export type * from "./types";
/** Una fila de `GET notifications/preferences` (RF-27) */
export type { PreferenciaAviso } from "./avisos/preferencias";
/** Un aviso de la app en `GET notifications` (RF-25) */
export type { AvisoApp } from "./avisos/avisos";
/** Un operador de la plataforma en `GET plataforma/operators` (RF-14): sin contraseña, TOTP ni códigos */
export type { OperadorPublico as OperadorPlataforma } from "./plataforma/operadores";
/** Un cobro de cualquier empresa en `GET plataforma/payments` (RF-16), con el nombre de su empresa */
export type { CobroConsola } from "./plataforma/cobros";
/** Una fila de `GET plataforma/audit` (RF-16), con el nombre del operador */
export type { FilaBitacoraPlataforma } from "./plataforma/bitacora";
/** Un mensaje de la página de contacto en `GET plataforma/contacts` (RF-54) y lo que se envía en `POST contacto` */
export type { Contacto } from "./plataforma/contactos";

/** `POST contacto` (RF-54): `sitio` es el campo trampa, que una persona deja vacío */
export interface EntradaContacto {
  nombre: string;
  correo: string;
  empresa: string;
  telefono?: string;
  mensaje: string;
  sitio?: string;
}

/** `POST auth/login` cuando la versión de los términos cambió (RF-55): sin sesión; se repite con `aceptaTerminos` */
export interface TerminosPendientes {
  terminosPendientes: true;
}

/** `GET plataforma/me` (respuesta RF-41 · P1): el operador de la sesión, solo nombre y correo */
export interface OperadorActual {
  nombre: string;
  email: string;
}

/** `POST plataforma/operators`: `enlace` llega solo con el proveedor de correo `consola` y `NODE_ENV` distinto de `production` */
export interface InvitacionOperador {
  ok: true;
  email: string;
  enlace?: string;
}

/** `GET plataforma/auth/setup/:token`: datos para inscribir la app de autenticación (el QR lo dibuja la pantalla) */
export interface DatosAltaOperador {
  email: string;
  secret: string;
  otpauth: string;
}

/** Un envío en `GET plataforma/notifications` (RF-16), con su empresa */
export type EnvioAvisoPlataforma = AvisoConsola & { orgId: string; empresa: string };

export interface FolderEntryInfo {
  name: string;
  path: string;
  kind: "file" | "folder";
  size?: number;
  modifiedAt?: string;
}
