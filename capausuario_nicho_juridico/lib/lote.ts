/**
 * Crear desde la ODE y en lote (RF-66). Funciones puras que usan «Nueva operación» y la pantalla del lote: agrupar las
 * lecturas por el RUT del comprador, decidir si el lote se puede crear, los textos, poner la propuesta de la ODE en el
 * formulario y crear el lote con el SDK que se recibe. Nada se adivina: lo que no coincide queda sin elegir y lo que no
 * se pudo asociar queda a la vista (supuestos S3 a S6 de la spec).
 */
import type { CatalogItem, IntakeProposal, IntakeUnmatched, TemplateRequirement } from "@capabase/core/client";
import { errorMessage } from "./format";

/** Hasta cuántas operaciones crea un lote (S5) */
export const LIMITE_LOTE = 30;

/** Rótulo del campo del nombre en «Nueva operación» (lo que falta completar a mano) */
export const ETIQUETA_NOMBRE = "Nombre del comprador";

/** Carga de los mantenedores en «Nueva operación» y en el lote */
export const TITULO_ERROR_MANTENEDORES = "No pudimos cargar las mutuarias y los proyectos";
export const TEXTO_CARGANDO_MANTENEDORES = "Cargando mutuarias y proyectos…";

/** Sin ítems en un mantenedor obligatorio no se crea ninguna operación: «Nueva operación» y el lote lo dicen igual */
export const DESCRIPCION_SIN_MANTENEDORES =
  "La escritura toma de los mantenedores al representante del acreedor, los antecedentes del inmueble matriz, los deslindes y las superficies. Sin ellos no se puede crear la operación.";

/** El título de un ítem en los selectores: el campo `titleField` de su mantenedor o, sin él, su id */
export function titleOf(defs: Array<{ id: string; titleField: string }>, catalogId: string, item: CatalogItem): string {
  const def = defs.find((c) => c.id === catalogId);
  return item.data[def?.titleField ?? "nombre"] ?? item.id;
}

/** Los mantenedores obligatorios que la plantilla pide y no tienen ningún ítem (con la lista ya cargada); lo opcional no falta */
export function mantenedoresFaltantes(requires: TemplateRequirement[], catalogos: Record<string, unknown[]> | undefined): TemplateRequirement[] {
  return requires.filter((r) => r.required !== false && catalogos && !catalogos[r.catalog]?.length);
}

/** «Primero agrega una mutuaria y un proyecto» */
export function textoPrimeroAgrega(faltantes: TemplateRequirement[]): string {
  return `Primero agrega ${faltantes.map((m) => (m.catalog === "mutuarias" ? "una mutuaria" : m.catalog === "proyectos" ? "un proyecto" : m.label.toLowerCase())).join(" y ")}`;
}

/** La lectura de un archivo: la propuesta del servidor o, si la rechazó, su nombre y el mensaje */
export type LecturaLote = IntakeProposal | { fileName: string; error: string };

/** Un comprador del lote: su RUT, el nombre de la operación, lo elegido de cada mantenedor y sus archivos */
export interface GrupoLote {
  rut: string;
  nombre: string;
  selections: Record<string, string>;
  archivos: string[];
}

export interface SinAsociar {
  archivo: string;
  motivo: string;
}

/** Lo que `crearLote` usa del SDK */
export interface ApiLote {
  createJob(input: { templateId: string; name: string; selections: Record<string, string> }): Promise<{ id: string }>;
  uploadFiles(id: string, files: File[]): Promise<{ rejected: Array<{ name: string; reason: string }> }>;
}

export interface ResultadoLote {
  creadas: Array<{ rut: string; jobId: string; noSubidos: SinAsociar[] }>;
  error: string | null;
}

const MOTIVOS: Record<IntakeUnmatched, string> = {
  unreadable: "No pudimos leer este archivo.",
  missing: "No encontramos el RUT del comprador.",
  ambiguous: "Trae más de un RUT de comprador y no sabemos a cuál corresponde.",
};

export function textoMotivo(motivo: IntakeUnmatched): string {
  return MOTIVOS[motivo];
}

export function textoBotonCrear(total: number): string {
  return total === 1 ? "Crear 1 operación" : `Crear ${total} operaciones`;
}

export function textoLeyendo(actual: number, total: number): string {
  return `Leyendo ${actual} de ${total} archivos…`;
}

export function textoExcesoLote(total: number): string {
  return `Puedes crear hasta ${LIMITE_LOTE} operaciones por lote y este trae ${total} compradores. Empieza de nuevo con menos archivos.`;
}

/** «Se crearon 3 operaciones.», «Se creó 1 de 5 operaciones.», «No se creó ninguna operación.» */
export function textoResultadoLote(creadas: number, total: number): string {
  if (creadas === 0) return "No se creó ninguna operación.";
  const verbo = creadas === 1 ? "Se creó" : "Se crearon";
  if (creadas === total) return `${verbo} ${creadas} ${creadas === 1 ? "operación" : "operaciones"}.`;
  return `${verbo} ${creadas} de ${total} operaciones.`;
}

/**
 * Agrupa las lecturas por RUT, en el orden en que se soltaron. El nombre es el del primer archivo que lo trae; cada
 * mantenedor, el que proponen todos los archivos del grupo que proponen uno (si no coinciden, ninguno). Un archivo
 * rechazado o sin RUT queda en `sinAsociar` con su motivo y no se sube a ninguna operación.
 */
export function agruparLote(lecturas: LecturaLote[]): { grupos: GrupoLote[]; sinAsociar: SinAsociar[] } {
  const porRut = new Map<string, { nombre: string; propuestas: Record<string, Set<string>>; archivos: string[] }>();
  const sinAsociar: SinAsociar[] = [];
  for (const l of lecturas) {
    if ("error" in l) {
      sinAsociar.push({ archivo: l.fileName, motivo: l.error });
      continue;
    }
    if (!l.group) {
      sinAsociar.push({ archivo: l.fileName, motivo: textoMotivo(l.unmatched ?? "missing") });
      continue;
    }
    const g = porRut.get(l.group) ?? { nombre: "", propuestas: {}, archivos: [] };
    if (!g.nombre && l.title?.trim()) g.nombre = l.title.trim();
    for (const [catalogo, id] of Object.entries(l.selections ?? {})) (g.propuestas[catalogo] ??= new Set()).add(id);
    g.archivos.push(l.fileName);
    porRut.set(l.group, g);
  }
  const grupos = [...porRut.entries()].map(([rut, g]) => ({
    rut,
    nombre: g.nombre,
    selections: Object.fromEntries(Object.entries(g.propuestas).flatMap(([catalogo, ids]) => (ids.size === 1 ? [[catalogo, [...ids][0]]] : []))),
    archivos: g.archivos,
  }));
  return { grupos, sinAsociar };
}

/** Un grupo se puede crear con un nombre de 2 o más letras y cada mantenedor obligatorio elegido */
export function grupoListo(grupo: GrupoLote, requires: TemplateRequirement[]): boolean {
  return grupo.nombre.trim().length > 1 && requires.every((r) => r.required === false || !!grupo.selections[r.catalog]);
}

/** El lote se puede crear con 1 a `LIMITE_LOTE` grupos, todos listos */
export function puedeCrearLote(grupos: GrupoLote[], requires: TemplateRequirement[]): boolean {
  return grupos.length > 0 && grupos.length <= LIMITE_LOTE && grupos.every((g) => grupoListo(g, requires));
}

/** Lo que la propuesta de la ODE pone en el formulario: un id que no está en la lista cargada no se usa */
export function aplicarPropuesta(p: IntakeProposal, requires: TemplateRequirement[], catalogos: Record<string, Array<{ id: string }>>): { name: string; selections: Record<string, string> } {
  const selections: Record<string, string> = {};
  for (const r of requires) {
    const id = p.selections?.[r.catalog];
    if (id && (catalogos[r.catalog] ?? []).some((i) => i.id === id)) selections[r.catalog] = id;
  }
  return { name: p.title?.trim() ?? "", selections };
}

/** Lo que una propuesta puso en el formulario (lo que devolvió `aplicarPropuesta`) */
export type PropuestaAplicada = ReturnType<typeof aplicarPropuesta>;

/** El formulario de «Nueva operación»: el nombre, el ítem de cada mantenedor y su fila (RF-61, `"<mantenedor>.<campo>"`) */
export interface FormularioOde {
  name: string;
  selections: Record<string, string>;
  rows: Record<string, string>;
}

/**
 * Pone la propuesta de una ODE nueva en el formulario sin dejar la de la anterior: lo que la anterior puso y sigue igual
 * (el nombre, cada ítem) se vacía antes; lo que la persona escribió o cambió a mano se queda. La propuesta nueva manda en
 * lo que trae, y la fila de un mantenedor que se vació, cambió o que la propuesta nueva pone se borra (RF-61: la fila es
 * de esta operación, no de la anterior).
 */
export function reemplazarPropuesta(form: FormularioOde, anterior: PropuestaAplicada | null, nueva: PropuestaAplicada): FormularioOde {
  const base = anterior && form.name === anterior.name ? "" : form.name;
  const selections = Object.fromEntries(Object.entries(form.selections).filter(([c, id]) => anterior?.selections[c] !== id));
  Object.assign(selections, nueva.selections);
  const cambio = (c: string) => c in nueva.selections || selections[c] !== form.selections[c];
  const rows = Object.fromEntries(Object.entries(form.rows).filter(([k]) => !cambio(k.split(".")[0])));
  return { name: nueva.name || base, selections, rows };
}

/** Los rótulos de lo obligatorio que la propuesta no trajo y hay que completar a mano (lo opcional no se pide) */
export function pendientesPropuesta(p: IntakeProposal, requires: TemplateRequirement[], catalogos: Record<string, Array<{ id: string }>>): string[] {
  const aplicada = aplicarPropuesta(p, requires, catalogos);
  return [...(aplicada.name ? [] : [ETIQUETA_NOMBRE]), ...requires.filter((r) => r.required !== false && !aplicada.selections[r.catalog]).map((r) => r.label)];
}

/** «Completa a mano lo que no encontramos en la ODE: Nombre del comprador, Mutuaria y Proyecto.»; sin pendientes, `null` */
export function textoPendientesPropuesta(pendientes: string[]): string | null {
  if (!pendientes.length) return null;
  const lista = pendientes.length === 1 ? pendientes[0] : `${pendientes.slice(0, -1).join(", ")} y ${pendientes[pendientes.length - 1]}`;
  return `Completa a mano lo que no encontramos en la ODE: ${lista}.`;
}

/**
 * Crea las operaciones una a una y sube cada archivo a la suya, uno por petición (S6). Un archivo rechazado no detiene
 * el lote; un error de la API sí: lo creado queda, y lo que no se subió de esa operación se informa con el mismo motivo.
 */
export async function crearLote(entrada: { templateId: string; grupos: GrupoLote[]; archivos: Map<string, File>; api: ApiLote }): Promise<ResultadoLote> {
  const { templateId, grupos, archivos, api } = entrada;
  const creadas: ResultadoLote["creadas"] = [];
  for (const grupo of grupos) {
    let jobId: string;
    try {
      jobId = (await api.createJob({ templateId, name: grupo.nombre.trim(), selections: grupo.selections })).id;
    } catch (e) {
      return { creadas, error: errorMessage(e) };
    }
    const creada = { rut: grupo.rut, jobId, noSubidos: [] as SinAsociar[] };
    creadas.push(creada);
    for (let i = 0; i < grupo.archivos.length; i++) {
      const nombre = grupo.archivos[i];
      const archivo = archivos.get(nombre);
      if (!archivo) {
        creada.noSubidos.push({ archivo: nombre, motivo: errorMessage(null) });
        continue;
      }
      try {
        const { rejected } = await api.uploadFiles(jobId, [archivo]);
        for (const r of rejected) creada.noSubidos.push({ archivo: nombre, motivo: r.reason });
      } catch (e) {
        const motivo = errorMessage(e);
        for (const resto of grupo.archivos.slice(i)) creada.noSubidos.push({ archivo: resto, motivo });
        return { creadas, error: motivo };
      }
    }
  }
  return { creadas, error: null };
}
