/**
 * Todas las colecciones de la base, de una vez (Spec RF-49): el respaldo las vuelca y la restauración las carga en una
 * base vacía. Es el único lugar del núcleo que abre una colección por un nombre variable, y vive aquí, en `datos/`,
 * junto a `paraEmpresa` (lista blanca de RF-03, `capabase_core/test/aislamiento.test.ts`). Cruza empresas a propósito:
 * solo lo llaman la tarea `respaldo` y el comando de restauración, nunca una ruta.
 */
import type { Entity, Store } from "../store/store";

/** `{ "<colección>": [registros…] }` */
export type Volcado = Record<string, Entity[]>;

/** Cada colección con registros (`store.colecciones()`) con todos sus registros */
export async function volcarColecciones(store: Pick<Store, "collection" | "colecciones">): Promise<Volcado> {
  const volcado: Volcado = {};
  for (const nombre of await store.colecciones()) volcado[nombre] = await store.collection<Entity>(nombre).find();
  return volcado;
}

/** Inserta cada registro en su colección; devuelve cuántas colecciones y registros cargó */
export async function cargarColecciones(store: Pick<Store, "collection">, volcado: Volcado): Promise<{ colecciones: number; registros: number }> {
  let colecciones = 0;
  let registros = 0;
  for (const [nombre, lista] of Object.entries(volcado)) {
    if (!Array.isArray(lista) || lista.length === 0) continue;
    const col = store.collection<Entity>(nombre);
    for (const r of lista) {
      await col.insert(r);
      registros += 1;
    }
    colecciones += 1;
  }
  return { colecciones, registros };
}
