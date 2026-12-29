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

/**
 * Solo los campos del plan que ve la empresa: un campo interno agregado después al registro no sale por la API. Sin el id
 * de la variante ni el precio en dólares (RF-44): esos los suma `conPrecioUsd` o los ve el operador (`planDeCatalogo`)
 */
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

/**
 * El plan del catálogo con lo que solo usan el núcleo y la consola (RF-44): el id de la variante en Lemon Squeezy
 * (`idsProveedor`) y el precio en dólares (`precioUsd`), si el registro los tiene
 */
export function planDeCatalogo(p: Plan): Plan {
  const ls = p.idsProveedor?.lemonsqueezy;
  return {
    ...planPublico(p),
    ...(typeof ls === "string" ? { idsProveedor: { lemonsqueezy: ls } } : {}),
    ...(typeof p.precioUsd === "string" ? { precioUsd: p.precioUsd } : {}),
  };
}

/**
 * El plan que ve la empresa con su precio en dólares (RF-44 · respuesta P3): solo con una pasarela en dólares elegida
 * (`usd`) y si el plan lo tiene; nunca el id de la variante
 */
export function planParaEmpresa(p: Plan, usd: boolean): Plan {
  return usd && p.precioUsd ? { ...planPublico(p), precioUsd: p.precioUsd } : planPublico(p);
}

/**
 * `GET plans`: los planes visibles, por `orden` ascendente, con el IVA y el total de su precio neto (RF-57, sin guardarlos)
 * y, con una pasarela en dólares elegida (`usd`), su precio en dólares (RF-44)
 */
export async function planesVisibles(store: Store, o: { usd?: boolean } = {}): Promise<Plan[]> {
  const visibles = await col(store).find((p) => p.visible === true);
  return visibles.sort((a, b) => a.orden - b.orden).map((p) => conPrecioTotal(planParaEmpresa(p, !!o.usd)));
}

/** El plan con `precioIva` y `precioTotal` (RF-57): solo para una respuesta, nunca se escribe en `planes` */
export function conPrecioTotal(p: Plan): Plan {
  return { ...p, ...precioConIva(p.precioMensual) };
}

// ───────────── administración del catálogo desde la consola (RF-16): nunca se borra un plan, se oculta ─────────────

/** `GET plataforma/plans`: todos, visibles y ocultos, por `orden` ascendente, con su variante y precio en dólares (RF-44) */
export async function todosLosPlanes(store: Store): Promise<Plan[]> {
  return (await col(store).find()).sort((a, b) => a.orden - b.orden).map(planDeCatalogo);
}

const ID_PLAN = /^[a-z0-9_]+$/;
/** CLP en texto canónico sin decimales ni separadores (RN-05) */
const PRECIO_CLP = /^[1-9][0-9]*$/;
/** USD con punto y dos decimales (RF-44 · respuesta P0) */
const PRECIO_USD = /^(?:0|[1-9][0-9]*)\.[0-9]{2}$/;
/** El id de una variante de Lemon Squeezy: solo dígitos */
const ID_VARIANTE = /^[0-9]+$/;
const CAMPOS_EDITABLES = ["nombre", "descripcion", "precioMensual", "limites", "visible", "orden", "idsProveedor", "precioUsd"] as const;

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
  // RF-44: los dos son opcionales y aceptan «» (sin variante: el plan se cobra a mano con Lemon Squeezy)
  const ids = p.idsProveedor as unknown;
  const variante = ids && typeof ids === "object" ? (ids as Record<string, unknown>).lemonsqueezy : undefined;
  if (ids !== undefined && (!ids || typeof ids !== "object" || Array.isArray(ids) || (variante !== undefined && (typeof variante !== "string" || (variante !== "" && !ID_VARIANTE.test(variante)))))) {
    throw invalido("el id de la variante lleva solo dígitos, o vacío");
  }
  if (p.precioUsd !== undefined && (typeof p.precioUsd !== "string" || (p.precioUsd !== "" && !PRECIO_USD.test(p.precioUsd)))) {
    throw invalido("el precio en dólares lleva punto y dos decimales, por ejemplo 49.00, o vacío");
  }
  return {
    ...planPublico(p),
    nombre: p.nombre.trim(),
    ...(typeof variante === "string" ? { idsProveedor: { lemonsqueezy: variante } } : {}),
    ...(p.precioUsd !== undefined ? { precioUsd: p.precioUsd } : {}),
  };
}

/** `POST plataforma/plans`: crea un plan con los 7 campos (y, si vienen, la variante y el precio en dólares); id repetido → 409 */
export async function crearPlan(store: Store, input: unknown): Promise<Plan> {
  const b = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const plan = validarPlan({ ...(b as unknown as Plan), descripcion: b.descripcion === undefined ? "" : (b.descripcion as string) });
  const c = col(store);
  if (await c.get(plan.id)) throw new HttpError(409, "Ya existe un plan con ese id");
  try {
    return planDeCatalogo(await c.insert(plan));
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
  validarPlan({ ...planDeCatalogo(actual), ...cambios });
  const guardado = await c.update(id, (x) => {
    const nuevo = validarPlan({ ...planDeCatalogo(x), ...cambios });
    Object.assign(x, nuevo, { id: x.id });
  });
  return planDeCatalogo(guardado);
}

/**
 * Un plan por su id (el de una suscripción), con su variante y precio en dólares (`planDeCatalogo`: los usan contratar y
 * cambiar de plan con Lemon Squeezy); `undefined` si ya no está en el catálogo. Para una respuesta a la empresa, pasa por
 * `planParaEmpresa`
 */
export async function planPorId(store: Store, id: string): Promise<Plan | undefined> {
  const p = await col(store).get(id);
  return p ? planDeCatalogo(p) : undefined;
}
