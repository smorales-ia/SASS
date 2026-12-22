/**
 * Reglas puras de la consola del operador (RF-41): qué pantalla corresponde a `/plataforma/**`, su enlace, qué acciones
 * ofrece una empresa según su estado, la búsqueda de la bitácora y el id de un plan nuevo. Sin DOM ni red.
 */
import type { EstadoCuenta } from "@capabase/core/client";

/** Las 8 secciones del menú de la consola, en su orden; «Contactos» (RF-54) va al final. */
export type SeccionPlataforma = "resumen" | "empresas" | "planes" | "cobros" | "avisos" | "bitacora" | "operadores" | "contactos";

/** Una pantalla de `/plataforma/**`: entrar y alta van sin sesión; las demás, dentro de la consola. */
export type PantallaPlataforma =
  | { tipo: "entrar" }
  | { tipo: "alta" }
  | { tipo: "resumen" }
  | { tipo: "empresas" }
  | { tipo: "empresa"; id: string }
  | { tipo: "planes" }
  | { tipo: "cobros" }
  | { tipo: "avisos" }
  | { tipo: "bitacora" }
  | { tipo: "operadores" }
  | { tipo: "contactos" };

export const BASE_PLATAFORMA = "/plataforma";
export const HREF_ENTRAR = `${BASE_PLATAFORMA}/entrar`;

export const SECCIONES: ReadonlyArray<{ id: SeccionPlataforma; etiqueta: string }> = [
  { id: "resumen", etiqueta: "Resumen" },
  { id: "empresas", etiqueta: "Empresas" },
  { id: "planes", etiqueta: "Planes" },
  { id: "cobros", etiqueta: "Cobros" },
  { id: "avisos", etiqueta: "Avisos" },
  { id: "bitacora", etiqueta: "Bitácora" },
  { id: "operadores", etiqueta: "Operadores" },
  { id: "contactos", etiqueta: "Contactos" },
];

/** Segmentos de un solo nivel que nombran una pantalla (`/plataforma/<segmento>`). */
const SIMPLES = new Set(["entrar", "alta", "empresas", "planes", "cobros", "avisos", "bitacora", "operadores", "contactos"]);

/** La pantalla de los segmentos bajo `/plataforma`; `null` = la ruta no existe. */
export function resolverPantalla(ruta: string[] | undefined): PantallaPlataforma | null {
  const segmentos = ruta ?? [];
  if (segmentos.length === 0) return { tipo: "resumen" };
  const [primero, segundo] = segmentos;
  if (segmentos.length === 1 && SIMPLES.has(primero)) return { tipo: primero } as PantallaPlataforma;
  if (segmentos.length === 2 && primero === "empresas" && segundo) return { tipo: "empresa", id: segundo };
  return null;
}

/** El enlace de una pantalla. */
export function hrefPlataforma(pantalla: PantallaPlataforma): string {
  switch (pantalla.tipo) {
    case "resumen":
      return BASE_PLATAFORMA;
    case "empresa":
      return `${BASE_PLATAFORMA}/empresas/${encodeURIComponent(pantalla.id)}`;
    default:
      return `${BASE_PLATAFORMA}/${pantalla.tipo}`;
  }
}

/** La sección del menú que se marca en una pantalla de la consola (el detalle de una empresa marca «Empresas»). */
export function seccionDe(pantalla: PantallaPlataforma): SeccionPlataforma | undefined {
  if (pantalla.tipo === "empresa") return "empresas";
  return SECCIONES.some((s) => s.id === pantalla.tipo) ? (pantalla.tipo as SeccionPlataforma) : undefined;
}

/** Una acción sobre una empresa, como la nombra el controlador. */
export type AccionEmpresa = "suspender" | "reactivar" | "cambiar_plan" | "extender_prueba" | "pago_manual" | "sincronizar" | "soporte";

export interface AccionDisponible {
  accion: AccionEmpresa;
  etiqueta: string;
  deshabilitada: boolean;
}

/**
 * Las acciones del menú «Acciones» de una empresa, en su orden: «Reactivar» en lugar de «Suspender» si está
 * suspendida, y «Extender prueba» solo habilitada en prueba.
 */
export function accionesDisponibles(estado: EstadoCuenta): AccionDisponible[] {
  const suspendida = estado === "suspendida";
  return [
    suspendida
      ? { accion: "reactivar", etiqueta: "Reactivar", deshabilitada: false }
      : { accion: "suspender", etiqueta: "Suspender", deshabilitada: false },
    { accion: "cambiar_plan", etiqueta: "Cambiar plan", deshabilitada: false },
    { accion: "extender_prueba", etiqueta: "Extender prueba", deshabilitada: estado !== "prueba" },
    { accion: "pago_manual", etiqueta: "Registrar pago manual", deshabilitada: false },
    { accion: "sincronizar", etiqueta: "Sincronizar con el procesador de pagos", deshabilitada: false },
    { accion: "soporte", etiqueta: "Entrar como soporte", deshabilitada: false },
  ];
}

/** Lo que se busca de una fila de la bitácora de plataforma. */
export interface FilaBuscable {
  operador: string;
  accion: string;
  detalle: string;
  motivo: string;
}

const normalizar = (texto: string) => texto.toLocaleLowerCase("es-CL");

/** Filas cuyo operador, acción, detalle o motivo contienen el texto, sin distinguir mayúsculas; vacío = todas. */
export function filtrarBitacora<T extends FilaBuscable>(filas: T[], q: string): T[] {
  const buscado = normalizar(q.trim());
  if (!buscado) return filas;
  return filas.filter((f) => [f.operador, f.accion, f.detalle, f.motivo].some((t) => normalizar(t ?? "").includes(buscado)));
}

/**
 * El id de un plan nuevo a partir de su nombre, como lo exige el núcleo (`^[a-z0-9_]+$`): minúsculas, sin tildes, «ñ» →
 * «n», cada tramo que no es letra ni dígito pasa a un `_`, sin `_` a los lados.
 */
export function idDePlan(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}
