import type { InboxReason } from "@capabase/core/client";

/** #66 RF-69 · textos de la pantalla «Por asociar»: por qué el correo quedó sin asociar */
const MOTIVOS: Record<InboxReason, string> = {
  sin_adjunto: "Llegó sin un borrador adjunto.",
  sin_coincidencia: "No encontramos la operación a la que corresponde.",
  varias: "Coincide con más de una operación.",
};

export function textoMotivo(motivo: InboxReason): string {
  return MOTIVOS[motivo] ?? MOTIVOS.sin_coincidencia;
}

/** Botón de asociar: con adjunto, asociar también coteja el borrador */
export function textoBotonAsociar(conAdjunto: boolean): string {
  return conAdjunto ? "Asociar y cotejar" : "Asociar";
}

/** Regla D: el texto del botón de asociar mientras la acción está en vuelo */
export function textoAsociando(conAdjunto: boolean): string {
  return conAdjunto ? "Cotejando…" : "Asociando…";
}
