/**
 * Catálogo de eventos de aviso (Spec RF-29): por cada evento de la tabla de RF-30, a quién va, por qué canales, si la
 * persona lo puede apagar y su texto fijo (tomado de `avisos/textos.ts`, sin copiarlo). Es la regla única de
 * `apagable` (respuesta RF-27 · P1): ningún otro archivo le asigna un valor. `{producto}` lo pone el módulo de avisos
 * con `pack.branding.productName`.
 */
import { type EventoAviso, TEXTOS_AVISOS } from "./textos";

/**
 * `usuario`: la persona `datos.uid` de la empresa · `admins`: los admins de la empresa · `invitado`: el correo
 * `datos.email`, sin cuenta · `operadores`: los operadores de la plataforma (RF-14)
 */
export type DestinatariosAviso = "usuario" | "admins" | "invitado" | "operadores";
export type CanalAviso = "app" | "correo";

export interface EntradaCatalogo {
  destinatarios: DestinatariosAviso;
  canales: CanalAviso[];
  /** true: la persona puede dejar de recibirlo por correo (RF-27) */
  apagable: boolean;
  asunto: string;
  cuerpo: string;
}

export type CatalogoAvisos = Record<string, EntradaCatalogo>;

const APP_Y_CORREO: CanalAviso[] = ["app", "correo"];
/** Los que llevan un enlace con token (RF-09) y los de operadores no tienen bandeja de la app */
const SOLO_CORREO: CanalAviso[] = ["correo"];

/** La entrada de un evento: sus reglas y su texto de `TEXTOS_AVISOS` */
const entrada = (evento: EventoAviso, reglas: Pick<EntradaCatalogo, "destinatarios" | "canales" | "apagable">): EntradaCatalogo => ({
  ...reglas,
  canales: [...reglas.canales],
  ...TEXTOS_AVISOS[evento],
});

/**
 * Los 17 eventos, en el orden de la tabla de RF-30, `operador_pago_sin_plan` (#63, respuesta RF-18 · P1),
 * `operador_pago_devuelto` (#63, respuesta RF-23 · P1), los tres del segundo factor (#64, RF-51): solo a la persona,
 * por correo y sin poder apagarlos, `operador_respaldo_atrasado` (#64, RF-49 · P3): a los operadores, solo correo, y
 * `vencimiento_proximo` (#66, RF-72) y `resumen_mensual` (#66, RF-74)
 */
export const catalogoAvisos: Record<EventoAviso, EntradaCatalogo> = {
  bienvenida: entrada("bienvenida", { destinatarios: "usuario", canales: APP_Y_CORREO, apagable: true }),
  verificar_correo: entrada("verificar_correo", { destinatarios: "usuario", canales: SOLO_CORREO, apagable: false }),
  invitacion: entrada("invitacion", { destinatarios: "invitado", canales: SOLO_CORREO, apagable: false }),
  recuperar_contrasena: entrada("recuperar_contrasena", { destinatarios: "usuario", canales: SOLO_CORREO, apagable: false }),
  contrasena_cambiada: entrada("contrasena_cambiada", { destinatarios: "usuario", canales: APP_Y_CORREO, apagable: false }),
  bienvenida_recordatorio: entrada("bienvenida_recordatorio", { destinatarios: "admins", canales: APP_Y_CORREO, apagable: true }),
  prueba_por_terminar: entrada("prueba_por_terminar", { destinatarios: "admins", canales: APP_Y_CORREO, apagable: true }),
  prueba_terminada: entrada("prueba_terminada", { destinatarios: "admins", canales: APP_Y_CORREO, apagable: false }),
  pago_recibido: entrada("pago_recibido", { destinatarios: "admins", canales: APP_Y_CORREO, apagable: false }),
  pago_fallido: entrada("pago_fallido", { destinatarios: "admins", canales: APP_Y_CORREO, apagable: false }),
  cuenta_suspendida: entrada("cuenta_suspendida", { destinatarios: "admins", canales: APP_Y_CORREO, apagable: false }),
  cuenta_reactivada: entrada("cuenta_reactivada", { destinatarios: "admins", canales: APP_Y_CORREO, apagable: false }),
  cuota_80: entrada("cuota_80", { destinatarios: "admins", canales: APP_Y_CORREO, apagable: true }),
  cuota_100: entrada("cuota_100", { destinatarios: "admins", canales: APP_Y_CORREO, apagable: true }),
  trabajo_listo: entrada("trabajo_listo", { destinatarios: "usuario", canales: APP_Y_CORREO, apagable: true }),
  soporte_ingreso: entrada("soporte_ingreso", { destinatarios: "admins", canales: APP_Y_CORREO, apagable: false }),
  // su `false` solo deja constancia de que siempre sale: no está en las preferencias de nadie
  operador_pago_manual: entrada("operador_pago_manual", { destinatarios: "operadores", canales: SOLO_CORREO, apagable: false }),
  operador_pago_sin_plan: entrada("operador_pago_sin_plan", { destinatarios: "operadores", canales: SOLO_CORREO, apagable: false }),
  operador_pago_devuelto: entrada("operador_pago_devuelto", { destinatarios: "operadores", canales: SOLO_CORREO, apagable: false }),
  // #92 · S7: como `operador_pago_devuelto`, a los operadores, solo correo
  operador_cobro_vencido: entrada("operador_cobro_vencido", { destinatarios: "operadores", canales: SOLO_CORREO, apagable: false }),
  segundo_factor_quitado: entrada("segundo_factor_quitado", { destinatarios: "usuario", canales: SOLO_CORREO, apagable: false }),
  segundo_factor_desactivado: entrada("segundo_factor_desactivado", { destinatarios: "usuario", canales: SOLO_CORREO, apagable: false }),
  codigos_respaldo_nuevos: entrada("codigos_respaldo_nuevos", { destinatarios: "usuario", canales: SOLO_CORREO, apagable: false }),
  operador_respaldo_atrasado: entrada("operador_respaldo_atrasado", { destinatarios: "operadores", canales: SOLO_CORREO, apagable: false }),
  // #66 RF-72: al responsable del trabajo (`datos.uid`), por la app y por correo; no es de seguridad ni de cobro (RF-27)
  vencimiento_proximo: entrada("vencimiento_proximo", { destinatarios: "usuario", canales: APP_Y_CORREO, apagable: true }),
  // #66 RF-74 (respuesta RF-74 · P3): a los admins, solo por correo, activo por omisión y cada admin lo puede apagar
  resumen_mensual: entrada("resumen_mensual", { destinatarios: "admins", canales: SOLO_CORREO, apagable: true }),
  // #67 RF-77 (respuesta RF-77 · P1): a los admins, por la app y por correo; no es de seguridad ni de cobro (RF-27)
  carpeta_vencida: entrada("carpeta_vencida", { destinatarios: "admins", canales: APP_Y_CORREO, apagable: true }),
  // #67 RF-78 (S9): a los admins, por la app y por correo, una vez por ronda; cada admin lo puede apagar
  carpeta_vigilada: entrada("carpeta_vigilada", { destinatarios: "admins", canales: APP_Y_CORREO, apagable: true }),
  // #67 RF-80 (respuesta RF-80 · P2): a quien marcó cada operación para la noche (`datos.uid`), solo por correo; cada
  // persona lo puede apagar
  resumen_noche: entrada("resumen_noche", { destinatarios: "usuario", canales: SOLO_CORREO, apagable: true }),
};
