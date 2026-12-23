/**
 * Persistencia de entidades. La interfaz es mínima para poder cambiar el
 * respaldo (archivo JSON hoy; Postgres/Supabase en producción) sin tocar el motor.
 */
export interface Entity {
  id: string;
}

/** Filtro de igualdad sobre campos de primer nivel (valores de texto): el registro cumple todos los campos */
export type Filtro = Record<string, string>;
export type Predicado<T> = (item: T) => boolean;

export interface Collection<T extends Entity> {
  get(id: string): Promise<T | undefined>;
  /** `find(pred)` filtra solo con el predicado (como siempre); `find(filtro, pred?)` cumple el filtro y el predicado */
  find(filtro?: Filtro | Predicado<T>, pred?: Predicado<T>): Promise<T[]>;
  findOne(filtro: Filtro | Predicado<T>, pred?: Predicado<T>): Promise<T | undefined>;
  insert(item: T): Promise<T>;
  /** Reemplaza el ítem entero (lectura-modificación-escritura serializada por colección) */
  update(id: string, mutate: (item: T) => T | void): Promise<T>;
  remove(id: string): Promise<boolean>;
}

/** Colecciones de una sola empresa (ver `capabase_core/src/datos/para-empresa.ts`) */
export interface ColeccionesDeEmpresa {
  collection<T extends Entity>(name: string): Collection<T>;
}

export interface Store {
  collection<T extends Entity>(name: string): Collection<T>;
  /** Única puerta a las colecciones por empresa: pone el `orgId` al insertar y trata lo ajeno como inexistente */
  paraEmpresa(orgId: string): ColeccionesDeEmpresa;
  /** Nombres de las colecciones con al menos un registro, ordenados (RF-49: respaldo y «base vacía»; RO-106) */
  colecciones(): Promise<string[]>;
}

/** Separa los argumentos de `find`/`findOne`: una función sola es el predicado de siempre */
export function partirConsulta<T>(filtro?: Filtro | Predicado<T>, pred?: Predicado<T>): { filtro: Filtro; pred?: Predicado<T> } {
  return typeof filtro === "function" ? { filtro: {}, pred: filtro } : { filtro: filtro ?? {}, pred };
}

/** El mismo filtro de igualdad en memoria (FileStore y MemoryStore) */
export function cumpleFiltro(item: unknown, filtro: Filtro): boolean {
  for (const [k, v] of Object.entries(filtro)) if ((item as Record<string, unknown>)[k] !== v) return false;
  return true;
}
