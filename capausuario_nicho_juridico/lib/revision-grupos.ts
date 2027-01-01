/**
 * Tarea #95: los campos de la pantalla de revisión, separados en los grupos de siempre (por `group`, en el orden recibido,
 * sin grupos vacíos) y los que la matriz vigente no usa (`job.unusedFields`), que se muestran aparte. Sin la lista, los
 * grupos son los de hoy.
 */
export interface SeparadosPorMatriz<F> {
  grupos: Array<[string, F[]]>;
  fueraDeMatriz: F[];
}

/** Grupo de un campo sin `group` */
export const OTROS_DATOS = "Otros datos";

export function separarPorMatriz<F extends { key: string; group?: string }>(fields: F[], unusedFields?: readonly string[]): SeparadosPorMatriz<F> {
  const fuera = new Set(unusedFields ?? []);
  const mapa = new Map<string, F[]>();
  const fueraDeMatriz: F[] = [];
  for (const f of fields) {
    if (fuera.has(f.key)) {
      fueraDeMatriz.push(f);
      continue;
    }
    const g = f.group ?? OTROS_DATOS;
    if (!mapa.has(g)) mapa.set(g, []);
    mapa.get(g)!.push(f);
  }
  return { grupos: [...mapa.entries()], fueraDeMatriz };
}
