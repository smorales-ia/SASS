/**
 * Ayudante de pruebas (tarea 136 · RO-99): la lista única de rutas sin sesión y sin operador que `RUTAS`
 * (`src/api/rutas.ts`) puede traer. La comparan con igualdad exacta `aislamiento.test.ts` (C1) y las pruebas de
 * integración de cada tanda: una ruta pública nueva se agrega aquí, en un solo archivo, y la guarda no se debilita.
 */
export const PUBLICAS_PERMITIDAS: string[] = [
  "GET health", "GET pack", "POST auth/login", "POST auth/register", "POST auth/logout",
  "POST auth/verify", "POST auth/forgot", "POST auth/reset", "GET auth/invitation/:token", "POST auth/invitation/:token/accept",
  "GET plans",
  "POST cobro/:proveedor/notificacion", "GET cobro/:proveedor/vuelta", "POST cobro/:proveedor/vuelta",
  // segundo factor (RF-51) e ingreso con Google (RF-50)
  "POST auth/login/totp", "GET auth/google", "GET auth/google/vuelta", "POST auth/google/cuenta",
  // contacto (RF-54)
  "POST contacto",
  // #66 RF-69: aviso del proveedor de correo, con su secreto en la ruta
  "POST entrada/correo/:secreto",
  // #66 RF-73: vista pública de un enlace de seguimiento (solo lee)
  "GET seguimiento/:token",
];
