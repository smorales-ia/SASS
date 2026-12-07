/**
 * Textos fijos de la bienvenida (RF-37, RN-06) y su unión con el estado que entrega el núcleo (`GET onboarding`).
 * El sustantivo de trabajo de cada producto va sin artículo ni adjetivo con género por delante (respuesta RF-37 · P2):
 * así el mismo texto vale para un sustantivo masculino o femenino.
 */
import type { EstadoBienvenida, IdPasoBienvenida, PasoBienvenida } from "@capabase/core/client";

export type IdPaso = IdPasoBienvenida;

/** Orden del asistente y de la tarjeta del inicio. */
export const ORDEN_PASOS: IdPaso[] = ["empresa", "equipo", "primer_trabajo", "listo"];

/** Título y descripción de cada paso. */
export const TEXTOS_PASOS: Record<IdPaso, { titulo: string; descripcion: string }> = {
  empresa: { titulo: "Confirma tu empresa", descripcion: "Revisa el nombre con el que vas a trabajar." },
  equipo: { titulo: "Invita a tu equipo", descripcion: "Suma a las personas que van a trabajar contigo." },
  primer_trabajo: {
    titulo: "Haz una primera prueba",
    descripcion: "Prueba con un documento de muestra o con tus propios archivos.",
  },
  listo: { titulo: "Todo listo", descripcion: "Esto es lo que dejaste configurado." },
};

/** Un paso del núcleo con sus textos. */
export interface PasoConTexto extends PasoBienvenida {
  titulo: string;
  descripcion: string;
}

/** Los cuatro pasos en orden, con su estado del núcleo (un paso que no llega se toma como no hecho). */
export function pasosConTexto(estado: EstadoBienvenida): PasoConTexto[] {
  return ORDEN_PASOS.map((id) => {
    const paso = estado.pasos.find((p) => p.id === id);
    return { id, hecho: paso?.hecho ?? false, omitible: paso?.omitible ?? false, ...TEXTOS_PASOS[id] };
  });
}

/** Textos que nombran el trabajo de este producto. */
export function textosTrabajo(jobNoun: string) {
  return {
    /** Etiqueta del paso en el indicador del asistente. */
    etiquetaPaso: `Tu ${jobNoun} inicial`,
    /** Tarjeta del paso para empezar con archivos propios. */
    crearConArchivos: `Crear ${jobNoun} con tus archivos`,
    /** Enlace del paso en la tarjeta del inicio. */
    crear: `Crear ${jobNoun}`,
    /** Resumen del paso Listo. */
    pendiente: `Tu ${jobNoun} quedó pendiente.`,
    hecho: `Hiciste tu ${jobNoun} inicial`,
  };
}
