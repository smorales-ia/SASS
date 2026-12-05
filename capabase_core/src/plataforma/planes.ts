/**
 * Catálogo de planes (Spec RF-10 · RN-07). La colección global `planes` guarda nombre, precio y límites de cada plan:
 * son datos que el operador cambia después, no constantes del código. Este archivo es el único que conoce los valores de
 * partida, y solo para sembrarlos cuando `planes` está vacía al arrancar; si ya tiene algo, el arranque no la toca.
 * `GET plans` (pública) entrega los visibles ordenados, con solo los campos del plan.
 */
import type { Store } from "../store/store";
import type { Plan } from "../types";

/** Planes de partida: el responsable pone los valores definitivos en la consola (RF-16) */
const SEMILLA: Plan[] = [
  { id: "inicial", nombre: "Inicial", descripcion: "", precioMensual: "", limites: { trabajosMes: 30, miembros: 3 }, visible: true, orden: 1 },
  { id: "profesional", nombre: "Profesional", descripcion: "", precioMensual: "", limites: { trabajosMes: 150, miembros: 10 }, visible: true, orden: 2 },
  { id: "empresa", nombre: "Empresa", descripcion: "", precioMensual: "", limites: { trabajosMes: 1000, miembros: 50 }, visible: true, orden: 3 },
];

const col = (store: Store) => store.collection<Plan>("planes");

/**
 * Siembra los planes de partida si `planes` no tiene ningún registro. Tolera dos arranques a la vez sobre la misma base:
 * si otro proceso ya insertó un plan con ese id («Duplicado»), se deja el suyo y se sigue.
 */
export async function sembrarPlanes(store: Store): Promise<void> {
  const c = col(store);
  if ((await c.find()).length) return;
  for (const p of SEMILLA) {
    try {
      await c.insert(structuredClone(p));
    } catch (e) {
      if (!(await c.get(p.id))) throw e;
    }
  }
}

/** Solo los campos del plan: un campo interno agregado después al registro no sale por la API */
export function planPublico(p: Plan): Plan {
  return {
    id: p.id,
    nombre: p.nombre,
    descripcion: p.descripcion,
    precioMensual: p.precioMensual,
    limites: { trabajosMes: p.limites.trabajosMes, miembros: p.limites.miembros },
    visible: p.visible,
    orden: p.orden,
  };
}

/** `GET plans`: los planes visibles, por `orden` ascendente */
export async function planesVisibles(store: Store): Promise<Plan[]> {
  const visibles = await col(store).find((p) => p.visible === true);
  return visibles.sort((a, b) => a.orden - b.orden).map(planPublico);
}

/** Un plan por su id (el de una suscripción); `undefined` si ya no está en el catálogo */
export async function planPorId(store: Store, id: string): Promise<Plan | undefined> {
  const p = await col(store).get(id);
  return p ? planPublico(p) : undefined;
}
