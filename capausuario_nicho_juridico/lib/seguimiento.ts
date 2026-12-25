/**
 * Seguimiento por enlace (#66 RF-73) en las pantallas: funciones puras y los textos aprobados (Respuesta RF-73 · P1).
 * La sección de la operación (`components/app/seguimiento-enlaces.tsx`) y la página pública
 * (`components/app/seguimiento-publico.tsx`) solo los muestran.
 */
import type { TrackingView } from "@capabase/core/client";
import { SIN_DATO } from "./etapas";
import { formatDate } from "./format";

export const TEXTOS = {
  titulo: "Seguimiento por enlace",
  descripcion: "Un enlace de solo lectura con la etapa, las fechas y el próximo paso. No muestra documentos, montos, RUT ni datos de contacto. Vence a los 90 días.",
  crear: "Crear enlace",
  creando: "Creando…",
  creado: "Enlace creado",
  etiqueta: "Enlace",
  copiar: "Copiar enlace",
  copiado: "Enlace copiado",
  ayuda: "Copia el enlace ahora: no se vuelve a mostrar.",
  vacio: "No hay enlaces vigentes.",
  errorCarga: "No pudimos cargar los enlaces",
  anular: "Anular",
  anularTitulo: "¿Anular este enlace?",
  anularTexto: "Quien lo tenga dejará de ver el seguimiento. No se puede deshacer.",
  cancelar: "Cancelar",
  anularConfirmar: "Anular enlace",
  anulando: "Anulando…",
  anulado: "Enlace anulado",
  publicoCargando: "Cargando el seguimiento…",
  publicoError: "No pudimos mostrar el seguimiento",
} as const;

/** La url del enlace con el origen de la app si llega relativa (sin `CAPABASE_APP_URL` en el servidor); completa, igual */
export function urlCompleta(url: string, origen: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `${origen.replace(/\/+$/, "")}/${url.replace(/^\/+/, "")}`;
}

/** «Creado el {fecha} · Vence el {fecha}» */
export function filaEnlace(enlace: { creado: string; vence: string }): string {
  return `Creado el ${formatDate(enlace.creado)} · Vence el ${formatDate(enlace.vence)}`;
}

/** Los textos de la página pública; sin etapa, «Sin dato», sin próximo paso y sin lista de etapas */
export function vistaPublica(vista: TrackingView): {
  titulo: string;
  empresa: string;
  operacion: string;
  etapaActual: string;
  proximoPaso: string | null;
  inicio: string;
  etapas: string[];
  vence: string;
} {
  const conEtapa = vista.etapa !== null;
  return {
    titulo: "Seguimiento de la operación",
    empresa: vista.empresa,
    operacion: `Operación ${vista.operacion}`,
    etapaActual: `Etapa actual: ${vista.etapa ?? SIN_DATO}`,
    proximoPaso: conEtapa && vista.proximoPaso ? `Próximo paso: ${vista.proximoPaso}` : null,
    inicio: `Inicio: ${formatDate(vista.inicio)}`,
    etapas: conEtapa ? vista.etapas.map((e) => `${e.etapa} · desde el ${formatDate(e.desde)}`) : [],
    vence: `Este enlace vence el ${formatDate(vista.vence)}.`,
  };
}
