/**
 * Persistencia de entidades. La interfaz es mínima para poder cambiar el
 * respaldo (archivo JSON hoy; Postgres/Supabase en producción) sin tocar el motor.
 */
export interface Entity {
  id: string;
}

export interface Collection<T extends Entity> {
  get(id: string): Promise<T | undefined>;
  find(pred?: (item: T) => boolean): Promise<T[]>;
  findOne(pred: (item: T) => boolean): Promise<T | undefined>;
  insert(item: T): Promise<T>;
  /** Reemplaza el ítem entero (lectura-modificación-escritura serializada por colección) */
  update(id: string, mutate: (item: T) => T | void): Promise<T>;
  remove(id: string): Promise<boolean>;
}

export interface Store {
  collection<T extends Entity>(name: string): Collection<T>;
}
