/**
 * Textos fijos de los avisos (Spec RF-30, tabla «Textos de avisos» de §1.7 · RN-06). Es el único lugar del núcleo
 * con el asunto y el cuerpo completos de cada evento: el catálogo (`avisos/catalogo.ts`, RF-29) los toma de aquí.
 * Sin IA y sin signos de exclamación; una variable sin valor sale `______` (ADR-010). Los textos de los botones del
 * correo no viven aquí: son de `botonCorreo` en `avisos/correo.ts` (RF-26).
 */

/** Asunto y cuerpo de un aviso (o de un correo propio, como `alta_operador`), con sus `{variables}` sin reemplazar */
export interface TextoAviso {
  asunto: string;
  cuerpo: string;
}

/** Valores de las `{variables}`: llegan ya escritos (montos, fechas, porcentajes, enlaces) */
export type VariablesAviso = Record<string, unknown>;

/** Lo que sale en lugar de una variable sin valor (ausente, `null` o vacía) */
export const SIN_DATO = "______";

/** `{unidad}` = la unidad del cupo en plural, la del pack (`pack.branding.jobNoun.plural`, RF-56) */
const CUOTA: TextoAviso = {
  asunto: "Usaste el {porcentaje} % de tu plan este mes",
  cuerpo: "{empresa} usó {usados} de {limite} {unidad} del plan {plan} este mes. Puedes cambiar de plan en {enlace}.",
};

/**
 * Los 17 eventos de la tabla, en su orden, `operador_pago_sin_plan` y `operador_pago_devuelto` (#63), los tres del
 * segundo factor (#64, RF-51), `operador_respaldo_atrasado` (#64, RF-49), `vencimiento_proximo` (#66, RF-72) y
 * `resumen_mensual` (#66, RF-74)
 */
export const TEXTOS_AVISOS = {
  bienvenida: {
    asunto: "Tu cuenta en {producto} está lista",
    cuerpo: "Hola {nombre}. Creaste la cuenta de {empresa}. Tienes {dias} días de prueba con todas las funciones. Te dejamos los primeros pasos en {enlace}.",
  },
  verificar_correo: {
    asunto: "Confirma tu correo",
    cuerpo: "Hola {nombre}. Para confirmar tu correo en {producto}, usa este enlace: {enlace}. Vence en 24 horas.",
  },
  invitacion: {
    asunto: "{invitador} te invitó a {empresa}",
    cuerpo: "{invitador} te invitó a trabajar en {empresa} en {producto} con el rol {rol}. Acepta la invitación en {enlace}. Vence en 7 días.",
  },
  recuperar_contrasena: {
    asunto: "Crea una contraseña nueva",
    cuerpo: "Recibimos un pedido para crear una contraseña nueva en {producto}. Usa este enlace: {enlace}. Vence en 1 hora. Si no lo pediste, ignora este correo.",
  },
  contrasena_cambiada: {
    asunto: "Tu contraseña cambió",
    cuerpo: "La contraseña de tu cuenta en {producto} cambió el {fecha}. Cerramos tus demás sesiones. Si no fuiste tú, escríbenos respondiendo este correo.",
  },
  bienvenida_recordatorio: {
    asunto: "Tu primer documento en {producto}",
    cuerpo: "Hola {nombre}. Aún no generas tu primer documento. Puedes probar con un documento de muestra en {enlace}.",
  },
  prueba_por_terminar: {
    asunto: "Tu prueba termina en {dias} días",
    cuerpo: "La prueba de {empresa} en {producto} termina el {fecha}. Para seguir generando documentos, elige un plan en {enlace}. Tus datos se conservan.",
  },
  prueba_terminada: {
    asunto: "Tu prueba terminó",
    cuerpo: "La prueba de {empresa} terminó. Tu cuenta quedó en solo lectura: puedes ver y exportar tus datos. Para seguir, elige un plan en {enlace}.",
  },
  pago_recibido: {
    asunto: "Recibimos tu pago",
    cuerpo: "Recibimos el pago de {monto} por el plan {plan} de {empresa}, período {periodo}. Gracias.",
  },
  pago_fallido: {
    asunto: "No pudimos cobrar tu plan",
    cuerpo: "No pudimos cobrar el plan {plan} de {empresa}: {motivo}. Actualiza el medio de pago en {enlace} antes del {fecha} para evitar la suspensión.",
  },
  cuenta_suspendida: {
    asunto: "Tu cuenta quedó suspendida",
    cuerpo: "La cuenta de {empresa} en {producto} quedó suspendida ({motivo}). Puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan en {enlace}.",
  },
  cuenta_reactivada: {
    asunto: "Tu cuenta está activa",
    cuerpo: "La cuenta de {empresa} en {producto} está activa otra vez.",
  },
  cuota_80: CUOTA,
  cuota_100: CUOTA,
  trabajo_listo: {
    asunto: "Un documento espera tu revisión",
    cuerpo: "El trabajo «{trabajo}» está listo para revisar en {enlace}.",
  },
  soporte_ingreso: {
    asunto: "Ingreso de soporte en tu cuenta",
    cuerpo: "{operador} ingresó a {empresa} en modo solo lectura el {fecha} por este motivo: {motivo}.",
  },
  operador_pago_manual: {
    asunto: "Pedido de plan con pago manual",
    cuerpo: "{empresa} pidió el plan {plan}. Coordina el pago y regístralo en la consola: {enlace}.",
  },
  // #63 · respuesta RF-18 · P1: aún no está en la tabla de RF-30 (la fila la agrega una sesión aparte)
  operador_pago_sin_plan: {
    asunto: "Pago sin plan asociado",
    cuerpo: "{empresa} pagó {monto} y el pago no corresponde a ningún plan pedido. Revísalo en la consola: {enlace}.",
  },
  // #63 · respuesta RF-23 · P1: aún no está en la tabla de RF-30 (la fila la agrega una sesión aparte)
  operador_pago_devuelto: {
    asunto: "Pago devuelto",
    cuerpo: "El pago de {monto} de {empresa} fue devuelto o desconocido. La cuenta quedó con el pago pendiente. Revísala en la consola: {enlace}.",
  },
  // #92 · S7 (texto propuesto, P1): la cuenta por pasarela sin pago más de 12 días tras `periodoFin` entró en mora;
  // `{fecha}` = el día de `periodoFin`; aún no está en la tabla de RF-30 (la fila la agrega una sesión aparte)
  operador_cobro_vencido: {
    asunto: "Cobro automático sin pago",
    cuerpo: "{empresa} no registra un pago del cobro automático desde el {fecha}. La cuenta quedó con el pago pendiente. Revísala en la consola: {enlace}.",
  },
  // #64 · RF-51 y respuestas RF-51 · P1 y P2: aún no están en la tabla de RF-30
  segundo_factor_quitado: {
    asunto: "Quitaron tu segundo factor",
    cuerpo: "Un administrador de {empresa} quitó el segundo factor de tu cuenta en {producto} el {fecha}. Puedes volver a activarlo en Seguridad.",
  },
  segundo_factor_desactivado: {
    asunto: "Tu segundo factor se desactivó",
    cuerpo: "El segundo factor de tu cuenta en {producto} se desactivó el {fecha}. Si no fuiste tú, escríbenos respondiendo este correo.",
  },
  codigos_respaldo_nuevos: {
    asunto: "Tus códigos de respaldo cambiaron",
    cuerpo: "Se generaron 10 códigos de respaldo nuevos para tu cuenta en {producto} el {fecha}. Los anteriores ya no sirven. Si no fuiste tú, escríbenos respondiendo este correo.",
  },
  // #64 · RF-49 y respuestas RF-49 · P1 y P3: a los operadores, solo correo; aún no está en la tabla de RF-30
  operador_respaldo_atrasado: {
    asunto: "Sin respaldo hace más de 48 horas",
    cuerpo: "{producto} lleva más de 48 horas sin un respaldo nuevo. Último respaldo: {fecha}. Revisa la consola: {enlace}.",
  },
  // #66 · RF-72 y respuesta RF-72 · P1: al responsable del trabajo; `{dias}` = 1 sale «en 1 día»; aún no está en la tabla de RF-30
  vencimiento_proximo: {
    asunto: "Una fecha de vencimiento se acerca",
    cuerpo: "La fecha «{plazo}» de «{trabajo}» vence el {fecha}, en {dias} días. Revisa los próximos vencimientos en {enlace}.",
  },
  // #66 RF-74 (respuesta RF-74 · P1): `{periodo}` = el mes en palabras («febrero de 2027»), `{unidad}` como en la cuota
  resumen_mensual: {
    asunto: "Tu resumen mensual",
    cuerpo: "Este es el resumen de {periodo} de {empresa}. Total de {unidad} del mes: {total}. Revisa el detalle en {enlace}.",
  },
  // #67 RF-77 (respuesta RF-77 · P1): a los admins cuando vence el acceso a la carpeta externa; `{proveedor}` = «OneDrive»
  // o «Google Drive»; aún no está en la tabla de RF-30
  carpeta_vencida: {
    asunto: "El acceso a tu carpeta venció",
    cuerpo: "El acceso de {empresa} a su carpeta en {proveedor} venció. Los documentos nuevos se guardan en la carpeta interna de {producto}. Conéctala de nuevo en {enlace}.",
  },
  // #67 RF-78 (respuesta RF-78 · P1): a los admins tras una ronda de la carpeta vigilada que tomó archivos; `{asociados}` y
  // `{sinAsociar}` son cantidades de archivos y `{enlace}`, Inicio; aún no está en la tabla de RF-30
  carpeta_vigilada: {
    asunto: "Llegaron archivos a la carpeta de entrada",
    cuerpo: "Revisamos la carpeta de entrada de {empresa}. Archivos asociados: {asociados}. Archivos sin asociar: {sinAsociar}. Nada se aprobó: revisa los borradores en {enlace}.",
  },
  // #67 RF-80 (respuesta RF-80 · P1 y P2): en la mañana, a cada persona que marcó operaciones para la noche; `{fecha}` es
  // la del día en que empezó la noche, `{listas}`, `{alertas}` y `{noProcesadas}` son cantidades y `{enlace}`, Inicio
  resumen_noche: {
    asunto: "Resultado de la noche",
    cuerpo: "Esto dejó la noche del {fecha} en {empresa}: {listas} listas, {alertas} con alertas y {noProcesadas} no procesadas. Revisa el detalle en {enlace}.",
  },
} satisfies Record<string, TextoAviso>;

/**
 * Correo `alta_operador` (RF-14): el enlace para darse de alta como operador de la plataforma. No es un aviso de una
 * empresa ni pasa por `avisos`, por eso va fuera de `TEXTOS_AVISOS` (que tiene solo eventos de aviso).
 */
export const TEXTO_ALTA_OPERADOR: TextoAviso = {
  asunto: "Tu acceso a la consola de {producto}",
  cuerpo: "Te dieron acceso a la consola de {producto}. Crea tu contraseña y configura tu app de autenticación en {enlace}. Vence en 24 horas.",
};

/**
 * Correo a cada operador activo cuando llega un mensaje de la página de contacto (RF-54, respuesta RF-54 · P3). Como
 * `alta_operador`, no es un aviso de una empresa ni pasa por `avisos`. No lleva el mensaje ni los datos de contacto de
 * quien escribe: el operador los lee en la consola.
 */
export const TEXTO_CONTACTO_OPERADOR: TextoAviso = {
  asunto: "Nuevo mensaje de contacto",
  cuerpo: "Llegó un mensaje de contacto de {empresa} en {producto}. Revísalo en la consola: {enlace}.",
};

/** Un evento de la tabla de RF-30 */
export type EventoAviso = keyof typeof TEXTOS_AVISOS;

function valor(v: unknown): string {
  const t = typeof v === "string" ? v : typeof v === "number" && Number.isFinite(v) ? String(v) : "";
  return t === "" ? SIN_DATO : t;
}

/**
 * Reemplaza cada `{variable}` de un texto por su valor, en una sola pasada: un valor que trae `{…}` queda literal y no
 * se vuelve a reemplazar. Sirve para los textos de la tabla y para el de cualquier entrada del catálogo. Con `dias` = 1,
 * «{dias} días» sale «1 día» (respuesta RF-33 · P6): la plantilla no cambia.
 */
export function armarTexto(plantilla: TextoAviso, vars: VariablesAviso): TextoAviso {
  const unDia = Object.hasOwn(vars, "dias") && valor(vars.dias) === "1";
  const rellenar = (t: string) => (unDia ? t.replace(/\{dias\} días/g, "{dias} día") : t).replace(/\{(\w+)\}/g, (_m, k: string) => valor(Object.hasOwn(vars, k) ? vars[k] : undefined));
  return { asunto: rellenar(plantilla.asunto), cuerpo: rellenar(plantilla.cuerpo) };
}

/** Asunto y cuerpo de un evento de la tabla con sus variables; un evento que no está en la tabla lanza */
export function textoAviso(evento: string, vars: VariablesAviso): TextoAviso {
  if (!Object.hasOwn(TEXTOS_AVISOS, evento)) throw new Error(`No hay texto para el evento de aviso «${evento}»`);
  return armarTexto(TEXTOS_AVISOS[evento as EventoAviso], vars);
}
