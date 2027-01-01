/**
 * Ayudantes de pantalla para los campos de mantenedor `refs` y `rows` (RF-61). El núcleo los guarda como texto JSON
 * (`capabase_core/src/engine/capabase.ts`, `cleanCatalogData`); aquí se leen para editarlos, para elegir las columnas
 * de la tabla y para ofrecer las filas (unidades) de un ítem al crear una operación. Puros, sin DOM.
 */
import type { CatalogDef, CatalogFieldDef, CatalogItem } from "@capabase/core";
import { listFrom } from "@capabase/core/client";

/** Las filas guardadas de un campo `rows` (cada una `{ columna: valor }`) */
export function parseRows(raw: string | undefined): Array<Record<string, string>> {
  return listFrom(raw)
    .filter((r): r is Record<string, unknown> => !!r && typeof r === "object" && !Array.isArray(r))
    .map((r) => Object.fromEntries(Object.entries(r).filter(([, v]) => typeof v === "string")) as Record<string, string>);
}

/** Los ids guardados de un campo `refs` */
export function parseRefs(raw: string | undefined): string[] {
  return listFrom(raw).filter((x): x is string => typeof x === "string");
}

/** Las columnas de la tabla del mantenedor: las dos primeras que no son el título, una lista (`refs`, `rows`) ni texto largo */
export function tableColumns(def: Pick<CatalogDef, "titleField" | "fields">): CatalogFieldDef[] {
  return def.fields.filter((f) => f.key !== def.titleField && f.type !== "longtext" && f.type !== "refs" && f.type !== "rows").slice(0, 2);
}

/**
 * #96: la opción que un ítem propone por su campo `refs` (p. ej. el banco alzante asociado al proyecto): el primer id
 * guardado que existe en la lista cargada; sin ítem, sin ids o sin ninguno en la lista, `null`
 */
export function proposedRef(item: Pick<CatalogItem, "data"> | undefined, campo: string, lista: Array<Pick<CatalogItem, "id">>): string | null {
  if (!item) return null;
  const existentes = new Set(lista.map((x) => x.id));
  return parseRefs(item.data[campo]).find((id) => existentes.has(id)) ?? null;
}

/** Lo que se puede elegir de un ítem: las filas de su primer campo `rows`, por su primera columna; sin filas, `null` */
export function rowChoices(def: Pick<CatalogDef, "id" | "fields">, item: Pick<CatalogItem, "data"> | undefined): { key: string; label: string; options: string[] } | null {
  const campo = def.fields.find((f) => f.type === "rows" && f.columns?.length);
  const primera = campo?.columns?.[0];
  if (!campo || !primera || !item) return null;
  const options = [...new Set(parseRows(item.data[campo.key]).map((r) => r[primera.key]).filter((v): v is string => !!v))];
  return options.length ? { key: `${def.id}.${campo.key}`, label: primera.label, options } : null;
}
