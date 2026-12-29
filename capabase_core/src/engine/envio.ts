/**
 * Envío del documento generado a un destinatario del mantenedor (#67 RF-81): funciones puras, sin términos de ningún
 * rubro. Quiénes pueden recibirlo (los ítems del mantenedor de `OutputTemplate.send` con correo válido), por qué todavía
 * no se envía, el correo que sale y el texto de la bitácora. Quién puede enviarlo y cómo se registra lo decide el motor
 * (`capabase.ts`); el texto lo edita y confirma una persona (ADR-010).
 *
 * El sobre es el de la respuesta de un cotejo (#66 RF-70): el nombre de la empresa como remitente visible, y copia y
 * «responder a» al correo de quien confirma, para que el destinatario conteste a la persona.
 */
import type { CatalogItem, GeneratedOutput, Job, PreparedSend, SendBlocker, SendRecipient, TemplateSend } from "../types";
import { type MensajeCorreo, htmlCorreo } from "../avisos/correo";
import { snapshotRecipient } from "./respuesta";

/** La acción de la bitácora del trabajo de un envío confirmado */
export const ACCION_DOCUMENTO_ENVIADO = "documento enviado";

/** Textos de los errores del envío (#67 RF-81 · S7) */
export const ENVIO_NO_DECLARADO = "Este documento no se envía desde la app";
export const ENVIO_SIN_APROBAR = "Aprueba los datos y genera el documento antes de enviarlo.";
export const ENVIO_SIN_CORREO = "No se puede enviar desde la app porque el correo no está configurado. Descarga el documento y envíalo desde tu correo.";
export const ENVIO_SIN_TEXTO = "Escribe el texto del correo.";
export const ENVIO_SIN_DESTINO = "Elige un destinatario de la lista.";
export const ENVIO_FALLIDO = "No pudimos enviar el correo. Vuelve a intentar en unos minutos.";

/**
 * El destinatario de un ítem del mantenedor: su título y el correo de `emailField`; `null` si el correo falta o no es
 * válido. El correo se valida igual que el de la respuesta de un cotejo (`snapshotRecipient`, #66 RF-70)
 */
export function recipientOf(item: Pick<CatalogItem, "id" | "data">, send: Pick<TemplateSend, "emailField">, titleField: string): SendRecipient | null {
  const correo = snapshotRecipient({ selectionSnapshots: { item: item.data } }, `item.${send.emailField}`);
  if (!correo) return null;
  return { id: item.id, nombre: item.data[titleField] ?? "", correo };
}

/** Los destinatarios de los ítems (en el orden recibido), sin los que no tienen un correo válido */
export function sendRecipients(items: Array<Pick<CatalogItem, "id" | "data">>, send: Pick<TemplateSend, "emailField">, titleField: string): SendRecipient[] {
  return items.map((i) => recipientOf(i, send, titleField)).filter((r): r is SendRecipient => r !== null);
}

/** La salida que se envía: la última de la plantilla del trabajo, solo con el trabajo en `generada` (RN-11); si no, `null` */
export function approvedOutput(job: Pick<Job, "status" | "templateId" | "outputs">): GeneratedOutput | null {
  if (job.status !== "generada") return null;
  return job.outputs.filter((o) => o.templateId === job.templateId).at(-1) ?? null;
}

/** Por qué no se puede enviar, en este orden: sin salida aprobada, sin proveedor de correo, sin destinatarios; `null` si se puede */
export function sendBlocker(o: { salida: GeneratedOutput | null; conCorreo: boolean; destinatarios: SendRecipient[] }): SendBlocker | null {
  if (!o.salida) return "sin_aprobar";
  if (!o.conCorreo) return "sin_correo";
  if (!o.destinatarios.length) return "sin_destinatarios";
  return null;
}

/** El nombre del adjunto: la salida en Word */
export function attachmentName(salida: Pick<GeneratedOutput, "name">): string {
  return `${salida.name}.docx`;
}

/**
 * El envío listo para confirmar: `quien` (correo de la persona) va en copia y como «responder a»; `remitente` es el
 * nombre visible; el asunto es el nombre de la salida y el texto, el fijo de la plantilla
 */
export function prepareSend(o: { send: TemplateSend; salida: GeneratedOutput | null; destinatarios: SendRecipient[]; quien: string; remitente: string; conCorreo: boolean }): PreparedSend {
  const motivo = sendBlocker(o);
  return {
    enviable: motivo === null,
    motivo,
    destinatarios: o.destinatarios,
    cc: o.quien,
    responderA: o.quien,
    remitente: o.remitente,
    asunto: o.salida ? o.salida.name : null,
    texto: o.send.text,
    adjunto: o.salida ? attachmentName(o.salida) : null,
  };
}

/** El correo de un envío confirmado: el texto exacto, el asunto de la salida, el sobre de RF-70 y la salida Word adjunta */
export function sendMessage(o: { para: string; quien: string; remitente: string; salida: Pick<GeneratedOutput, "name">; texto: string; contenido: Buffer }): MensajeCorreo {
  const asunto = o.salida.name;
  return {
    para: o.para,
    asunto,
    texto: o.texto,
    html: htmlCorreo(asunto, o.texto),
    cc: o.quien,
    responderA: o.quien,
    nombreRemitente: o.remitente,
    adjuntos: [{ nombre: attachmentName(o.salida), contenido: o.contenido }],
  };
}

/** El detalle de la bitácora del trabajo: «<destinatario> · <salida> (v<versión>)», sin el texto ni ninguna dirección */
export function sendAuditDetail(destino: Pick<SendRecipient, "nombre">, salida: Pick<GeneratedOutput, "name" | "version">): string {
  return `${destino.nombre} · ${salida.name} (v${salida.version})`;
}
