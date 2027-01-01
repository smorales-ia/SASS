/**
 * Matrices Word por ítem de mantenedor (Spec RF-58 · RN-10). Una plantilla fija con `matrixBy` se genera solo desde la
 * matriz que cada empresa sube para el ítem principal elegido en el trabajo (y, si quiere, para el ítem opcional):
 *
 * - Subir deja la matriz en `borrador`, con versión correlativa por plantilla y combinación de ítems, autor, fecha y
 *   huella (sha256 de los bytes). Las etiquetas mal escritas la rechazan; las que faltan y las que sobran solo se informan.
 * - Una sola `vigente` por plantilla y combinación: dejar una vigente retira la anterior.
 * - Al generar se usa la vigente del ítem principal y del opcional del trabajo o, si no hay, la del principal sin
 *   opcional; nunca la de otro ítem. Sin ninguna, el trabajo de muestra usa el modelo de ejemplo (`docxPath`) y los demás
 *   no generan nada.
 *
 * La colección `matrices` se abre solo por `paraEmpresa` (RF-01): lo ajeno es inexistente. Los archivos viven bajo la
 * carpeta de la empresa (`orgs/<empresa>/matrices/`), que la baja borra entera. Los permisos los exige el motor.
 */
import type { Store } from "../store/store";
import { type FileStorage, joinRel } from "../storage/storage";
import type { CatalogItem, FieldDef, FieldState, Job, Matrix, MatrixStatus, OutputTemplate, Pack, RenderContext, TemplateData } from "../types";
import { buildTemplateData, templateFields } from "../engine/data";
import { HttpError, newId, nowIso, sha256 } from "../util/misc";

/** Error de una plantilla con `matrixBy` sin matriz que corresponda (texto literal de RF-58) */
export const sinMatriz = (nombres: string) => `No hay una matriz vigente para ${nombres}. Súbela en Plantillas.`;
export const ESTADO_NO_PERMITIDO = "El estado debe ser vigente o retirada";
const NO_EXISTE = "La matriz no existe";
const ESTADOS_DE_CAMBIO: MatrixStatus[] = ["vigente", "retirada"];

/** El registro guardado: la matriz y la ruta de su archivo (la ruta no sale de la API) */
interface RegistroMatriz extends Matrix {
  path: string;
}

/** La matriz elegida para generar: los bytes y lo que la salida guarda */
export interface MatrizElegida {
  data: Buffer;
  ref: { id: string; version: number; hash: string };
}

interface Deps {
  store: Store;
  storage: FileStorage;
  pack: Pack;
}

const publica = ({ path: _p, ...m }: RegistroMatriz): Matrix => m;

/** Clave de la combinación de ítems de una matriz o de un trabajo */
function combinacion(t: OutputTemplate, sel: Record<string, string | undefined>): string {
  const by = t.matrixBy!;
  return `${sel[by.catalog] ?? ""}|${by.optionalCatalog ? (sel[by.optionalCatalog] ?? "") : ""}`;
}

/**
 * Las etiquetas de un Word, en el orden en que aparecen y sin repetir. Las mal escritas lo rechazan con el mismo 400 que
 * la plantilla propia (`setTemplateDocx`).
 */
export async function etiquetasDeWord(data: Buffer): Promise<string[]> {
  if (data.subarray(0, 2).toString() !== "PK") throw new HttpError(400, "El archivo debe ser un Word (.docx)");
  const PizZip = (await import("pizzip")).default;
  const Docxtemplater = (await import("docxtemplater")).default;
  const tags: string[] = [];
  try {
    const doc = new Docxtemplater(new PizZip(data), {
      paragraphLoop: true,
      linebreaks: true,
      nullGetter: () => "",
      parser: (tag: string) => {
        tags.push(tag.trim());
        return { get: () => undefined };
      },
    });
    doc.render({});
  } catch (e) {
    const err = e as { properties?: { errors?: Array<{ properties?: { explanation?: string } }> } };
    const detail = err.properties?.errors?.map((x) => x.properties?.explanation).filter(Boolean).slice(0, 3).join(" · ");
    throw new HttpError(400, `La plantilla tiene etiquetas mal escritas${detail ? ": " + detail : ""}`);
  }
  return [...new Set(tags.filter((t) => t && t !== "."))];
}

/** Un valor de ejemplo por tipo, para ver qué etiquetas producen los datos cuando hay valores */
function valorDeEjemplo(f: FieldDef): string {
  switch (f.type) {
    case "number":
    case "money":
    case "percent":
      return "1";
    case "date":
      return "2026-01-01";
    case "boolean":
      return "true";
    case "enum":
      return f.options?.[0] ?? "x";
    case "rut":
      return "11.111.111-1";
    case "email":
      return "a@b.cl";
    default:
      return "x";
  }
}

/** Los datos que recibe la plantilla al generar (campos del pack con sus variantes, `prepare`, `hoy`…), sin valores o con valores de ejemplo */
function datosDeEjemplo(pack: Pack, t: OutputTemplate, conValores: boolean): TemplateData {
  const fields: Record<string, FieldState> = {};
  for (const f of pack.fields) {
    fields[f.key] = { value: conValores ? valorDeEjemplo(f) : null, origin: "default", confidence: 0, requiresConfirmation: false, confirmed: false, history: [] };
  }
  const job = { id: "", name: "", fields, selections: {}, outputs: [] } as unknown as Job;
  const ctx: RenderContext = { job, fields: templateFields(pack, t), catalogs: {}, now: new Date() };
  const data = buildTemplateData(job, pack.fields, ctx);
  if (!t.prepare) return data;
  try {
    return t.prepare(data, ctx);
  } catch {
    return data;
  }
}

function existeRuta(obj: unknown, ruta: string): boolean {
  let cur = obj;
  for (const p of ruta.split(".").map((x) => x.trim())) {
    if (cur === null || typeof cur !== "object" || !(p in (cur as Record<string, unknown>))) return false;
    cur = (cur as Record<string, unknown>)[p];
  }
  return true;
}

/**
 * Faltan = claves de `fields` de la plantilla que la matriz no usa: ni la etiqueta igual, ni una que empiece por
 * `<clave>_`, ni una que `derivedTags` declare derivada de esa clave. Sobran = etiquetas que los datos de la plantilla
 * no producen; una declarada en `derivedTags` nunca sobra. Ninguna de las dos impide subir ni dejar vigente.
 */
export function faltanYSobran(pack: Pack, t: OutputTemplate, tags: string[]): { missingTags: string[]; extraTags: string[] } {
  const derivadas = t.derivedTags ?? {};
  const usadas = new Set(tags);
  const missingTags = (t.fields ?? []).filter(
    (k) => !usadas.has(k) && !tags.some((x) => x.startsWith(`${k}_`)) && !Object.entries(derivadas).some(([tag, origen]) => usadas.has(tag) && origen.includes(k)),
  );
  const muestras = [datosDeEjemplo(pack, t, false), datosDeEjemplo(pack, t, true)];
  const enums = pack.fields.filter((f) => f.type === "enum").map((f) => `${f.key}_es.`);
  const extraTags = tags.filter(
    (x) =>
      !(x in derivadas) &&
      x !== "catalogos" &&
      !x.startsWith("catalogos.") &&
      !enums.some((p) => x.startsWith(p)) &&
      !muestras.some((d) => existeRuta(d, x)),
  );
  return { missingTags, extraTags };
}

export class Matrices {
  constructor(private deps: Deps) {}

  private col(orgId: string) {
    return this.deps.store.paraEmpresa(orgId).collection<RegistroMatriz>("matrices");
  }

  private items(orgId: string) {
    return this.deps.store.paraEmpresa(orgId).collection<CatalogItem>("catalog_items");
  }

  /** La plantilla, si existe y usa matrices; si no, 404 */
  plantilla(templateId: string): OutputTemplate {
    const t = this.deps.pack.templates.find((x) => x.id === templateId);
    if (!t || t.mode !== "fixed" || !t.matrixBy) throw new HttpError(404, "La plantilla no existe");
    return t;
  }

  /** Rótulo del mantenedor en la plantilla («Emisor»): el de `requires` o, si no está, el singular del mantenedor */
  private rotulo(t: OutputTemplate, catalogId: string): string {
    return t.requires?.find((r) => r.catalog === catalogId)?.label ?? this.deps.pack.catalogs?.find((c) => c.id === catalogId)?.singular ?? catalogId;
  }

  /** Las matrices de la plantilla en la empresa, de la más reciente a la más antigua */
  async listar(orgId: string, templateId: string): Promise<Matrix[]> {
    const t = this.plantilla(templateId);
    const lista = await this.col(orgId).find({ templateId: t.id });
    return lista.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.version - a.version).map(publica);
  }

  /** Sube una matriz en `borrador`; `selecciones` trae el id del ítem principal (obligatorio) y del opcional */
  async subir(orgId: string, por: string, templateId: string, data: Buffer, selecciones: Record<string, string | undefined>): Promise<Matrix> {
    const t = this.plantilla(templateId);
    const tags = await etiquetasDeWord(data);
    const by = t.matrixBy!;
    const pedidos: Array<[string, boolean]> = [[by.catalog, true]];
    if (by.optionalCatalog) pedidos.push([by.optionalCatalog, false]);
    const selections: Record<string, string> = {};
    for (const [catalog, obligatorio] of pedidos) {
      const id = (selecciones[catalog] ?? "").trim();
      const label = this.rotulo(t, catalog);
      if (!id) {
        if (obligatorio) throw new HttpError(400, `Elige ${label.toLowerCase()}`);
        continue;
      }
      const item = await this.items(orgId).get(id);
      if (!item || item.catalogId !== catalog) throw new HttpError(400, `${label}: la opción elegida no existe`);
      selections[catalog] = id;
    }
    const clave = combinacion(t, selections);
    const anteriores = (await this.col(orgId).find({ templateId: t.id })).filter((m) => combinacion(t, m.selections) === clave);
    const id = newId("mtz_");
    const ruta = joinRel("orgs", orgId, "matrices", `${id}.docx`);
    await this.deps.storage.put(ruta, data);
    const ahora = nowIso();
    const registro: RegistroMatriz = {
      id,
      orgId,
      templateId: t.id,
      selections,
      version: anteriores.reduce((max, m) => Math.max(max, m.version), 0) + 1,
      status: "borrador",
      uploadedBy: por,
      hash: sha256(data),
      ...faltanYSobran(this.deps.pack, t, tags),
      createdAt: ahora,
      updatedAt: ahora,
      path: ruta,
    };
    return publica(await this.col(orgId).insert(registro));
  }

  /** Cambia el estado a `vigente` (retira la vigente de la misma combinación) o a `retirada` */
  async cambiarEstado(orgId: string, templateId: string, id: string, status: unknown): Promise<Matrix> {
    const t = this.plantilla(templateId);
    if (typeof status !== "string" || !ESTADOS_DE_CAMBIO.includes(status as MatrixStatus)) throw new HttpError(400, ESTADO_NO_PERMITIDO);
    const actual = await this.col(orgId).get(id);
    if (!actual || actual.templateId !== t.id) throw new HttpError(404, NO_EXISTE);
    if (status === "vigente") {
      const clave = combinacion(t, actual.selections);
      for (const m of await this.col(orgId).find({ templateId: t.id, status: "vigente" })) {
        if (m.id !== id && combinacion(t, m.selections) === clave) {
          await this.col(orgId).update(m.id, (x) => {
            x.status = "retirada";
            x.updatedAt = nowIso();
          });
        }
      }
    }
    const guardada = await this.col(orgId).update(id, (x) => {
      x.status = status as MatrixStatus;
      x.updatedAt = nowIso();
    });
    return publica(guardada);
  }

  /** La vigente del ítem principal y del opcional del trabajo o, si no hay, la del principal sin opcional (RN-10) */
  async elegir(job: Pick<Job, "orgId" | "selections">, t: OutputTemplate): Promise<MatrizElegida | null> {
    const m = await this.registroElegido(job, t);
    return m ? { data: await this.deps.storage.get(m.path), ref: { id: m.id, version: m.version, hash: m.hash } } : null;
  }

  /** El registro de la matriz que `elegir` da para el trabajo, sin leer sus bytes; sin matriz que corresponda, `null` */
  private async registroElegido(job: Pick<Job, "orgId" | "selections">, t: OutputTemplate): Promise<RegistroMatriz | null> {
    const by = t.matrixBy;
    const principal = by ? job.selections[by.catalog] : undefined;
    if (!by || !principal) return null;
    const opcional = by.optionalCatalog ? job.selections[by.optionalCatalog] : undefined;
    const vigentes = await this.col(job.orgId).find({ templateId: t.id, status: "vigente" });
    const claves = [combinacion(t, { [by.catalog]: principal })];
    if (opcional && by.optionalCatalog) claves.unshift(combinacion(t, { [by.catalog]: principal, [by.optionalCatalog]: opcional }));
    for (const clave of claves) {
      const m = vigentes.find((x) => combinacion(t, x.selections) === clave);
      if (m) return m;
    }
    return null;
  }

  /**
   * Tarea #95: las claves de la plantilla que no usa la matriz que `elegir` da para el trabajo (su `missingTags`, guardado
   * al subirla, RF-58), sin leer sus bytes; sin matriz que corresponda, `null`
   */
  async faltantesDeLaElegida(job: Pick<Job, "orgId" | "selections">, t: OutputTemplate): Promise<string[] | null> {
    const m = await this.registroElegido(job, t);
    return m ? (m.missingTags ?? []) : null;
  }

  /**
   * Las etiquetas de la matriz que `elegir` da para el trabajo (#93 · S5), leídas de sus bytes con `etiquetasDeWord`
   * (también las de una sección `{#…}…{/…}`); sin matriz elegida, `null`
   */
  async etiquetasDeLaElegida(job: Pick<Job, "orgId" | "selections">, t: OutputTemplate): Promise<string[] | null> {
    const elegida = await this.elegir(job, t);
    return elegida ? etiquetasDeWord(elegida.data) : null;
  }

  /** Borra los registros de la empresa (sus archivos se van con la carpeta de la empresa) */
  async borrarDeEmpresa(orgId: string): Promise<void> {
    for (const m of await this.col(orgId).find()) await this.col(orgId).remove(m.id);
  }
}
