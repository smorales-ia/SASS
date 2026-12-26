/**
 * Rótulo de cada evento en las preferencias de avisos: el asunto fijo del correo (Spec RF-30, tabla «Textos de
 * avisos»), sin descripción. Valores: `{producto}` = `branding.productName`, `{empresa}` = la empresa de la sesión,
 * `{porcentaje}` = 80 o 100 según el evento, `{dias}` = 3 (RF-33) e `{invitador}` = «Un administrador» (RF-08).
 */
export interface ValoresRotulo {
  producto: string;
  empresa: string;
}

const ASUNTOS: Record<string, (v: ValoresRotulo) => string> = {
  bienvenida: (v) => `Tu cuenta en ${v.producto} está lista`,
  verificar_correo: () => "Confirma tu correo",
  invitacion: (v) => `Un administrador te invitó a ${v.empresa}`,
  recuperar_contrasena: () => "Crea una contraseña nueva",
  contrasena_cambiada: () => "Tu contraseña cambió",
  bienvenida_recordatorio: (v) => `Tu primer documento en ${v.producto}`,
  prueba_por_terminar: () => "Tu prueba termina en 3 días",
  prueba_terminada: () => "Tu prueba terminó",
  pago_recibido: () => "Recibimos tu pago",
  pago_fallido: () => "No pudimos cobrar tu plan",
  cuenta_suspendida: () => "Tu cuenta quedó suspendida",
  cuenta_reactivada: () => "Tu cuenta está activa",
  cuota_80: () => "Usaste el 80 % de tu plan este mes",
  cuota_100: () => "Usaste el 100 % de tu plan este mes",
  trabajo_listo: () => "Un documento espera tu revisión",
  soporte_ingreso: () => "Ingreso de soporte en tu cuenta",
  operador_pago_manual: () => "Pedido de plan con pago manual",
  // #66 RF-72 (respuesta RF-72 · P1): el asunto del aviso
  vencimiento_proximo: () => "Una fecha de vencimiento se acerca",
  // #66 RF-74 (respuesta RF-74 · P1): el asunto del resumen del día 1
  resumen_mensual: () => "Tu resumen mensual",
  // #67 RF-77 (respuesta RF-77 · P1): el asunto del aviso de acceso vencido a la carpeta
  carpeta_vencida: () => "El acceso a tu carpeta venció",
  // #67 RF-78 (respuesta RF-78 · P1): el asunto del aviso de la carpeta vigilada
  carpeta_vigilada: () => "Llegaron archivos a la carpeta de entrada",
  // #67 RF-80 (respuesta INT-1 · P4): el asunto del correo de la mañana con el resultado de la noche
  resumen_noche: () => "Resultado de la noche",
};

/** El rótulo del evento; uno que no está en la tabla sale con su nombre legible («evento_nuevo» → «Evento nuevo»). */
export function rotuloAviso(evento: string, valores: ValoresRotulo): string {
  if (Object.hasOwn(ASUNTOS, evento)) return ASUNTOS[evento](valores);
  const legible = evento.replace(/_/g, " ").trim();
  return legible.charAt(0).toUpperCase() + legible.slice(1);
}
