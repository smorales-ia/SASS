/**
 * Retención de las operaciones en Privacidad (#66 RF-75): las tres opciones (borrar o anonimizar después del plazo, o
 * conservar indefinidamente), los plazos y el paso entre los ajustes de la empresa (`retentionDays`, `retentionMode`) y lo
 * que elige la persona. Funciones puras: la pantalla las usa y el servidor valida igual.
 */
export type ModoRetencion = "borrar" | "anonimizar" | "indefinida";

/** Ajustes de retención de la empresa: `retentionDays` 0 = indefinida; sin `retentionMode`, borrar */
export interface AjustesRetencion {
  retentionDays: number;
  retentionMode?: "borrar" | "anonimizar";
}

export const ETIQUETA_MODO = "Qué hacer con las operaciones";
export const ETIQUETA_PLAZO = "Plazo";

export const MODOS_RETENCION: Array<{ value: ModoRetencion; label: string }> = [
  { value: "borrar", label: "Borrarlas después del plazo" },
  { value: "anonimizar", label: "Anonimizarlas después del plazo" },
  { value: "indefinida", label: "Conservarlas indefinidamente" },
];

export const PLAZOS_RETENCION: Array<{ value: number; label: string }> = [
  { value: 30, label: "30 días" },
  { value: 90, label: "90 días" },
  { value: 365, label: "12 meses" },
  { value: 730, label: "24 meses" },
];

/** El texto de ayuda de cada opción */
export const AYUDAS_RETENCION: Record<ModoRetencion, string> = {
  borrar: "Al vencer el plazo, contado desde la última modificación, se borra la operación con sus insumos, documentos, correos, enlaces y los archivos que la app guardó en tu carpeta.",
  anonimizar: "Al vencer el plazo se borra todo eso y se conservan solo fechas, mutuaria, proyecto y tiempos de cada etapa.",
  indefinida: "Las operaciones se conservan hasta que las borres.",
};

/** El plazo que se muestra cuando la opción es «indefinida» o el plazo guardado no está en la lista: 24 meses */
const PLAZO_POR_OMISION = 730;

/** De los ajustes de la empresa a lo que muestra la pantalla */
export function opcionDeAjustes(ajustes: AjustesRetencion): { modo: ModoRetencion; plazo: number } {
  if (!ajustes.retentionDays) return { modo: "indefinida", plazo: PLAZO_POR_OMISION };
  return { modo: ajustes.retentionMode === "anonimizar" ? "anonimizar" : "borrar", plazo: ajustes.retentionDays };
}

/** De lo que eligió la persona a los ajustes que se guardan */
export function ajustesDeOpcion(opcion: { modo: ModoRetencion; plazo: number }): Required<AjustesRetencion> {
  if (opcion.modo === "indefinida") return { retentionDays: 0, retentionMode: "borrar" };
  return { retentionDays: opcion.plazo, retentionMode: opcion.modo };
}
