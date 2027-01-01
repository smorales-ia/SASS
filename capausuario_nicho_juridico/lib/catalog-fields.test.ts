/**
 * RF-61 · ayudantes de pantalla de los mantenedores (C16–C18). Puro, sin DOM. Datos inventados.
 */
import { describe, expect, it } from "vitest";
import type { CatalogDef, CatalogItem } from "@capabase/core";
import { parseRefs, parseRows, proposedRef, rowChoices, tableColumns } from "./catalog-fields";
import { pack } from "./pack";

const def = (id: string) => (pack.catalogs ?? []).find((c) => c.id === id) as CatalogDef;
const claves = (columnas: Array<string | { key: string }>) => columnas.map((c) => (typeof c === "string" ? c : c.key));
const item = (data: Record<string, string>): CatalogItem => ({ id: "cat_1", orgId: "org_1", catalogId: "proyectos", data, version: 1, createdAt: "", updatedAt: "" });

describe("RF-61 · campos de mantenedor en pantalla", () => {
  it("C16 · leer filas y referencias guardadas", () => {
    expect(parseRows('[{"unidad":"Lote 1","direccion":"Pasaje 1"}]')).toEqual([{ unidad: "Lote 1", direccion: "Pasaje 1" }]);
    expect(parseRefs('["cat_1","cat_2"]')).toEqual(["cat_1", "cat_2"]);
    for (const malo of [undefined, "", "no es json", '{"a":1}']) {
      expect(parseRows(malo), String(malo)).toEqual([]);
      expect(parseRefs(malo), String(malo)).toEqual([]);
    }
  });

  it("C17 · la tabla no muestra listas ni textos largos", () => {
    expect(claves(tableColumns(def("proyectos")))).toEqual(["comuna", "conservador"]);
    expect(claves(tableColumns(def("apoderados")))).toEqual(["rut", "representa"]);
    const prueba: CatalogDef = {
      id: "p",
      name: "P",
      singular: "P",
      titleField: "nombre",
      fields: [
        { key: "nombre", label: "Nombre", type: "text" },
        { key: "a", label: "A", type: "refs", ref: { catalog: "otros" } },
        { key: "b", label: "B", type: "rows", columns: [{ key: "x", label: "X", type: "text" }] },
        { key: "c", label: "C", type: "longtext" },
        { key: "d", label: "D", type: "text" },
        { key: "e", label: "E", type: "rut" },
        { key: "f", label: "F", type: "text" },
      ],
    };
    expect(claves(tableColumns(prueba))).toEqual(["d", "e"]);
  });

  it("C18 · unidades que se pueden elegir", () => {
    const con = item({ nombre: "P", unidades: JSON.stringify([{ unidad: "Lote 1" }, { unidad: "Lote 2" }]) });
    expect(rowChoices(def("proyectos"), con)).toEqual({ key: "proyectos.unidades", label: "Unidad", options: ["Lote 1", "Lote 2"] });
    expect(rowChoices(def("proyectos"), item({ nombre: "P" }))).toBeNull();
    expect(rowChoices(def("proyectos"), item({ nombre: "P", unidades: "[]" }))).toBeNull();
    expect(rowChoices(def("mutuarias"), con)).toBeNull();
  });

  it("C18 · banco propuesto por el proyecto", () => {
    const lista = [{ id: "b2" }, { id: "b3" }];
    const proponer = (proyecto: CatalogItem | undefined) => proposedRef(proyecto, "bancosAlzantes", lista);
    expect(proponer(item({ nombre: "P", bancosAlzantes: '["b9","b2","b3"]' }))).toBe("b2");
    expect(proponer(item({ nombre: "P" }))).toBeNull();
    expect(proponer(item({ nombre: "P", bancosAlzantes: "[]" }))).toBeNull();
    expect(proponer(undefined)).toBeNull();
  });
});
