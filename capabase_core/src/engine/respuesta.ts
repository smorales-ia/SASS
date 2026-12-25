/**
 * Respuesta a un cotejo (#66 RF-70): funciones puras, sin términos de ningún rubro. A quién va, con qué asunto, si sigue
 * la cadena del correo de origen y qué hecho de etapa deja su envío. Quién puede enviarla y cómo se registra lo decide el
 * motor (`capabase.ts`); el texto lo escribe y confirma una persona.
 *
 * - Cotejo nacido de un correo del remitente autorizado del mantenedor (sin `deMiembro`): se responde a su `responderA`
 *   o, sin él, a su `de`, en la misma cadena («Re: » + su asunto, con `In-Reply-To` y `References`).
 * - Sin correo de origen, o reenviado por un miembro de la empresa (`deMiembro: true`): se responde al valor de
 *   `CompareConfig.destinatario` en `job.selectionSnapshots`, fuera de la cadena; nunca a quien reenvió.
 */
import type { CompareConfig, CompareResult, Job, PreparedReply, ReplyKind } from "../types";
import { type MensajeCorreo, htmlCorreo } from "../avisos/correo";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const pareceCorreo = (v: unknown): v is string => typeof v === "string" && EMAIL_RE.test(v.trim());

/** Los dos tipos de respuesta que una persona puede confirmar */
export const REPLY_KINDS: readonly ReplyKind[] = ["conforme", "observaciones"];

/** `true` si el cotejo trae un correo de origen que se responde en su misma cadena */
function enCadena(cotejo: Pick<CompareResult, "correo">): boolean {
  return !!cotejo.correo && cotejo.correo.deMiembro !== true;
}

/** El valor de `"<catálogo>.<campo>"` en la foto de los ítems elegidos del trabajo; `null` si falta o no es un correo */
export function snapshotRecipient(job: Pick<Job, "selectionSnapshots">, ref: string | undefined): string | null {
  if (!ref) return null;
  const punto = ref.indexOf(".");
  if (punto <= 0) return null;
  const valor = job.selectionSnapshots?.[ref.slice(0, punto)]?.[ref.slice(punto + 1)];
  return pareceCorreo(valor) ? valor.trim() : null;
}

/** A quién se responde: el origen en la cadena, o el destinatario declarado del cotejo; `null` si no hay ninguno válido */
export function replyRecipient(job: Pick<Job, "selectionSnapshots">, cfg: Pick<CompareConfig, "destinatario">, cotejo: Pick<CompareResult, "correo">): string | null {
  if (enCadena(cotejo)) {
    const origen = cotejo.correo!.responderA || cotejo.correo!.de;
    return pareceCorreo(origen) ? origen.trim() : null;
  }
  return snapshotRecipient(job, cfg.destinatario);
}

/** «Re: » + el asunto, salvo que ya empiece por «re:» (sin importar mayúsculas) */
function conRe(asunto: string): string {
  return /^\s*re:/i.test(asunto) ? asunto : `Re: ${asunto}`;
}

/** El asunto de cada tipo: en la cadena, el del origen con «Re: »; si no, `<cotejo> · <trabajo>` u `Observaciones · <trabajo>` */
export function replySubjects(job: Pick<Job, "name">, cfg: Pick<CompareConfig, "name">, cotejo: Pick<CompareResult, "correo">): Record<ReplyKind, string> {
  if (enCadena(cotejo)) {
    const asunto = conRe(cotejo.correo!.asunto);
    return { conforme: asunto, observaciones: asunto };
  }
  return { conforme: `${cfg.name} · ${job.name}`, observaciones: `Observaciones · ${job.name}` };
}

/** Las cabeceras para seguir la cadena del correo de origen; `undefined` fuera de la cadena */
export function threadHeaders(cotejo: Pick<CompareResult, "correo">): Record<string, string> | undefined {
  if (!enCadena(cotejo)) return undefined;
  const { messageId, referencias } = cotejo.correo!;
  return { "In-Reply-To": messageId, References: [...(referencias ?? []), messageId].join(" ") };
}

/** El hecho de etapa que deja el envío confirmado (regla de `stages.ts`): `reply-approved:<cotejo>` o `reply-objected:<cotejo>` */
export function replyFact(compareId: string, tipo: ReplyKind): string {
  return `${tipo === "conforme" ? "reply-approved" : "reply-objected"}:${compareId}`;
}

/** El texto de la bitácora del trabajo para un envío: `<cotejo> · conforme` o `<cotejo> · con observaciones` */
export function replyAuditDetail(cfg: Pick<CompareConfig, "name">, tipo: ReplyKind): string {
  return `${cfg.name} · ${tipo === "conforme" ? "conforme" : "con observaciones"}`;
}

/**
 * El correo de un envío confirmado: el texto exacto, el asunto del tipo elegido, copia y «responder a» de quien confirma,
 * el nombre visible del remitente y, solo en la cadena, sus cabeceras. `lista.para` ya viene comprobado
 */
export function replyMessage(lista: PreparedReply & { para: string }, cotejo: Pick<CompareResult, "correo">, tipo: ReplyKind, texto: string): MensajeCorreo {
  const asunto = lista.asuntos[tipo];
  const cabeceras = threadHeaders(cotejo);
  return {
    para: lista.para,
    asunto,
    texto,
    html: htmlCorreo(asunto, texto),
    cc: lista.cc,
    responderA: lista.responderA,
    nombreRemitente: lista.remitente,
    ...(cabeceras ? { cabeceras } : {}),
  };
}

/**
 * La respuesta lista para confirmar: `quien` (correo de la persona) va en copia y como «responder a»; `remitente` es el
 * nombre visible; `conCorreo` = hay un proveedor de correo que envía. El `tipo` es el sugerido por el cotejo
 */
export function prepareReply(o: {
  job: Pick<Job, "name" | "selectionSnapshots">;
  cfg: Pick<CompareConfig, "name" | "destinatario">;
  cotejo: Pick<CompareResult, "correo" | "allMatch">;
  quien: string;
  remitente: string;
  conCorreo: boolean;
}): PreparedReply {
  const para = replyRecipient(o.job, o.cfg, o.cotejo);
  const asuntos = replySubjects(o.job, o.cfg, o.cotejo);
  const tipo: ReplyKind = o.cotejo.allMatch ? "conforme" : "observaciones";
  const motivo = !para ? "sin_destinatario" : !o.conCorreo ? "sin_correo" : null;
  return {
    enviable: motivo === null,
    motivo,
    para,
    cc: o.quien,
    responderA: o.quien,
    remitente: o.remitente,
    tipo,
    asunto: asuntos[tipo],
    asuntos,
    enCadena: enCadena(o.cotejo),
  };
}
