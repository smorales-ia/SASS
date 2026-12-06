/**
 * Acceso filtrado por empresa (Spec RF-01 · RN-01). Es la única forma de abrir una colección por empresa
 * (`jobs`, `catalog_items`, `org_audit`, …): pone el `orgId` al insertar, agrega `orgId` a cada búsqueda y trata un
 * registro de otra empresa igual que uno que no existe. Los stores (`FileStore`, `MemoryStore`, `PostgresStore`)
 * delegan aquí su `paraEmpresa(orgId)`; fuera de esta carpeta una colección por empresa no se abre con
 * `store.collection` (lo comprueba `capabase_core/test/aislamiento.test.ts`).
 */
import type { ColeccionesDeEmpresa, Collection, Entity, Filtro, Predicado, Store } from "../store/store";
import { partirConsulta } from "../store/store";
import { HttpError } from "../util/misc";

/** Mismo 404 que da `update` de un id inexistente en los stores: lo ajeno no se distingue de lo que no existe */
const NO_EXISTE = "No encontramos lo que buscas";

const orgDe = (item: unknown) => (item as { orgId?: unknown }).orgId;

export function paraEmpresa(store: Pick<Store, "collection">, orgId: string): ColeccionesDeEmpresa {
  if (!orgId) throw new Error("paraEmpresa necesita el id de la empresa");
  return { collection: <T extends Entity>(name: string) => coleccionDeEmpresa(store.collection<T>(name), orgId) };
}

function coleccionDeEmpresa<T extends Entity>(raw: Collection<T>, orgId: string): Collection<T> {
  const deLaEmpresa = (item: T | undefined): T | undefined => (item && orgDe(item) === orgId ? item : undefined);
  /** El filtro de la llamada más el `orgId`; `null` si la llamada pide otra empresa (no hay nada que buscar) */
  const conEmpresa = (filtro: Filtro): Filtro | null => (filtro.orgId !== undefined && filtro.orgId !== orgId ? null : { ...filtro, orgId });

  return {
    get: async (id) => deLaEmpresa(await raw.get(id)),
    find: async (f?: Filtro | Predicado<T>, p?: Predicado<T>) => {
      const { filtro, pred } = partirConsulta(f, p);
      const propio = conEmpresa(filtro);
      return propio ? raw.find(propio, pred) : [];
    },
    findOne: async (f: Filtro | Predicado<T>, p?: Predicado<T>) => {
      const { filtro, pred } = partirConsulta(f, p);
      const propio = conEmpresa(filtro);
      return propio ? raw.findOne(propio, pred) : undefined;
    },
    insert: async (item) => {
      const actual = orgDe(item);
      if (actual !== undefined && actual !== orgId) throw new Error("El registro pertenece a otra empresa");
      return raw.insert({ ...item, orgId });
    },
    update: (id, mutate) =>
      raw.update(id, (item) => {
        // Dentro de la lectura-modificación-escritura del store: si no es de la empresa, nada se escribe
        if (orgDe(item) !== orgId) throw new HttpError(404, NO_EXISTE);
        const res = mutate(item) ?? item;
        if (orgDe(res) !== orgId) throw new Error("Un registro no puede cambiar de empresa");
        return res;
      }),
    remove: async (id) => (deLaEmpresa(await raw.get(id)) ? raw.remove(id) : false),
  };
}
