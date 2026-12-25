/**
 * Lector de enlaces de seguimiento por su hash, sin conocer la empresa (#66 RF-73). Es la única lectura de la colección
 * por empresa `enlaces_seguimiento` que cruza empresas y vive aquí, en `datos/`, junto a `paraEmpresa` (lista blanca de
 * RF-03): la vista pública solo trae el token del enlace. Solo lee; crear, anular y borrar van por
 * `paraEmpresa(orgId)` en `seguimiento/enlaces.ts`.
 */
import type { Store } from "../store/store";
import type { RegistroEnlace } from "../seguimiento/enlaces";

/** El enlace guardado con ese hash (SHA-256 hexadecimal del token), de la empresa que sea; `undefined` si no existe */
export async function enlacePorHash(store: Pick<Store, "collection">, hash: string): Promise<RegistroEnlace | undefined> {
  return store.collection<RegistroEnlace>("enlaces_seguimiento").findOne({ hash });
}
