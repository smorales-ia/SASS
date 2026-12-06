/**
 * Lector de cobros de todas las empresas, para la consola del operador (Spec RF-15 · RF-16). Es la única lectura de la
 * colección por empresa `cobros` que cruza empresas y vive aquí, en `datos/`, junto a `paraEmpresa` (lista blanca de
 * RF-03). Incluye los cobros de una empresa dada de baja: la baja los conserva (respuesta RF-16 · P1). Solo lee; todo
 * cambio a un cobro va por `paraEmpresa(cobro.orgId)` en `plataforma/cobros.ts`. Solo lo llaman las rutas de operador.
 */
import type { Store } from "../store/store";
import type { Cobro } from "../types";

const col = (store: Pick<Store, "collection">) => store.collection<Cobro>("cobros");

/** Todos los cobros guardados, de todas las empresas (también de las dadas de baja) */
export async function cobrosDeTodas(store: Pick<Store, "collection">): Promise<Cobro[]> {
  return col(store).find();
}

/** Un cobro por su id, sea de la empresa que sea; `undefined` si no existe */
export async function cobroPorId(store: Pick<Store, "collection">, id: string): Promise<Cobro | undefined> {
  return col(store).get(id);
}
