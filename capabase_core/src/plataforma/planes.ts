/**
 * Catálogo de planes (Spec RF-10 · RN-07). La colección global `planes` guarda nombre, precio y límites de cada plan:
 * son datos que el operador cambia después, no constantes del código. Este archivo es el único que conoce los valores de
 * partida, y solo para sembrarlos cuando `planes` está vacía al arrancar; si ya tiene algo, el arranque no la toca.
 * `GET plans` (pública) entrega los visibles ordenados, con solo los campos del plan más el IVA y el total de su precio
 * neto (RF-57, `cobro/iva.ts`; calculados en cada respuesta, nunca guardados). El operador ve todos, crea y edita
 * planes desde la consola (RF-16): nunca se borra uno, se oculta con `visible: false`.
 */
import { precioConIva } from "../cobro/iva";
import type { Store } from "../store/store";
import type { Plan } from "../types";
import { HttpError } from "../util/misc";

/**
 * Planes de partida por operación (RF-56, reemplaza la semilla de RF-10): el responsable pone los precios y los valores
 * definitivos en la consola (RF-16)
 */
const SEMILLA: Plan[] = [
  { id: "independiente", nombre: "Independiente", descripcion: "", precioMensual: "", limites: { trabajosMes: 10, miembros: 1 }, visible: true, orden: 1 },
  { id: "estudio", nombre: "Estudio", descripcion: "", precioMensual: "", limites: { trabajosMes: 30, miembros: 3 }, visible: true, orden: 2 },
  { id: "profesional", nombre: "Profesional", descripcion: "", precioMensual: "", limites: { trabajosMes: 100, miembros: 10 }, visible: true, orden: 3 },
  { id: "empresa", nombre: "Empresa", descripcion: "", precioMensual: "", limites: { trabajosMes: 400, miembros: 50 }, visible: true, orden: 4 },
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

/** `GET plans`: los planes visibles, por `orden` ascendente, con el IVA y el total de su precio neto (RF-57, sin guardarlos) */
export async function planesVisibles(store: Store): Promise<Plan[]> {
  const visibles = await col(store).find((p) => p.visible === true);
  return visibles.sort((a, b) => a.orden - b.orden).map((p) => conPrecioTotal(planPublico(p)));
}

/** El plan con `precioIva` y `precioTotal` (RF-57): solo para una respuesta, nunca se escribe en `planes` */
export function conPrecioTotal(p: Plan): Plan {
  return { ...p, ...precioConIva(p.precioMensual) };
}

// ───────────── administración del catálogo desde la consola (RF-16): nunca se borra un plan, se oculta ─────────────

/** `GET plataforma/plans`: todos, visibles y ocultos, por `orden` ascendente */
export async function todosLosPlanes(store: Store): Promise<Plan[]> {
  return (await col(store).find()).sort((a, b) => a.orden - b.orden).map(planPublico);
}

const ID_PLAN = /^[a-z0-9_]+$/;
/** CLP en texto canónico sin decimales ni separadores (RN-05) */
const PRECIO_CLP = /^[1-9][0-9]*$/;
const CAMPOS_EDITABLES = ["nombre", "descripcion", "precioMensual", "limites", "visible", "orden"] as const;

const invalido = (que: string) => new HttpError(400, `Revisa el plan: ${que}`);
const entero = (v: unknown, min: number) => typeof v === "number" && Number.isInteger(v) && v >= min;

/** Valida un plan completo; 400 con el primer campo que no cumple */
function validarPlan(p: Plan): Plan {
  if (typeof p.id !== "string" || !ID_PLAN.test(p.id)) throw invalido("el id usa solo minúsculas, dígitos y _");
  if (typeof p.nombre !== "string" || !p.nombre.trim()) throw invalido("el nombre no puede quedar vacío");
  if (typeof p.descripcion !== "string") throw invalido("la descripción debe ser texto");
  if (typeof p.precioMensual !== "string" || (p.precioMensual !== "" && !PRECIO_CLP.test(p.precioMensual))) {
    throw invalido("el precio es un monto en pesos sin puntos ni decimales, o vacío");
  }
  const l = p.limites as unknown as Record<string, unknown> | null;
  if (!l || typeof l !== "object" || !entero(l.trabajosMes, 1) || !entero(l.miembros, 1)) throw invalido("los límites son enteros de 1 o más");
  if (typeof p.visible !== "boolean") throw invalido("visible es sí o no");
  if (!entero(p.orden, 0)) throw invalido("el orden es un entero");
  return { ...planPublico(p), nombre: p.nombre.trim() };
}

/** `POST plataforma/plans`: crea un plan con los 7 campos; id repetido → 409 */
export async function crearPlan(store: Store, input: unknown): Promise<Plan> {
  const b = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const plan = validarPlan({ ...(b as unknown as Plan), descripcion: b.descripcion === undefined ? "" : (b.descripcion as string) });
  const c = col(store);
  if (await c.get(plan.id)) throw new HttpError(409, "Ya existe un plan con ese id");
  try {
    return planPublico(await c.insert(plan));
  } catch (e) {
    if (await c.get(plan.id)) throw new HttpError(409, "Ya existe un plan con ese id");
    throw e;
  }
}

/** `PATCH plataforma/plans/:id`: cambia los campos editables (nunca el `id`); inexistente → 404 */
export async function editarPlan(store: Store, id: string, input: unknown): Promise<Plan> {
  const b = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const c = col(store);
  const actual = await c.get(id);
  if (!actual) throw new HttpError(404, "El plan no existe");
  const cambios: Partial<Plan> = {};
  for (const k of CAMPOS_EDITABLES) if (b[k] !== undefined) (cambios as Record<string, unknown>)[k] = b[k];
  validarPlan({ ...planPublico(actual), ...cambios });
  const guardado = await c.update(id, (x) => {
    const nuevo = validarPlan({ ...planPublico(x), ...cambios });
    Object.assign(x, nuevo, { id: x.id });
  });
  return planPublico(guardado);
}

/** Un plan por su id (el de una suscripción); `undefined` si ya no está en el catálogo */
export async function planPorId(store: Store, id: string): Promise<Plan | undefined> {
  const p = await col(store).get(id);
  return p ? planPublico(p) : undefined;
}
