/**
 * Tarea 66 · bloque 6 · RF-74 · reportes del nicho (C18 a C22): el pack y las funciones puras de `lib/reportes.ts`.
 * Datos inventados (RN-12). El módulo se carga en cada caso: así cada uno falla por su cuenta.
 */
import { describe, expect, it } from "vitest";
import type { JobSummary } from "@capabase/core/client";
import { pack } from "./pack";
import { consultaOperaciones, type FiltrosOperaciones } from "./lista-operaciones";

/** Las firmas que las pantallas usan */
interface Reportes {
  consultaExportacion(f: FiltrosOperaciones): Record<string, unknown>;
  mesInicial(mes: string | null | undefined, ahora: Date): string;
  vistaMensual(
    reporte: unknown,
    etapas: Array<{ id: string; label: string }>,
  ): {
    vacia: boolean;
    grupos: Array<{ nombre: string; total: number; etapas: Array<{ rotulo: string; total: number }> }>;
    tiempos: string[];
    corregidos: Array<{ rotulo: string; total: number }>;
  };
  textoExportar: string;
  enCursoExportar: string;
}

const MODULO: string = "./reportes";
const cargar = async () => (await import(/* @vite-ignore */ MODULO)) as Reportes;

const filtros: FiltrosOperaciones = { q: "", status: "todos", template: "todas", mutuaria: "todas", proyecto: "todos", from: "", to: "", page: 1, ver: "activas", etapa: "todas" };

describe("RF-74 · reportes del nicho", () => {
  it("C18 · columnas del Excel en el pack", () => {
    const { reports } = pack as unknown as { reports?: { groupBy: string; path: string; columns: Array<{ header: string; value: (j: JobSummary) => string }> } };
    expect(reports?.groupBy).toBe("mutuarias");
    expect(reports?.path).toBe("/reportes");
    expect(reports?.columns.map((c) => c.header)).toEqual(["Identificador", "Comprador", "Mutuaria", "Proyecto"]);
    const j = { code: "AB12CD34", name: "Ana Prueba", selectionTitles: {}, listValues: { "comprador2.tiene": "true", "comprador2.nombre": "Luis Prueba" } } as unknown as JobSummary;
    expect(reports?.columns.map((c) => c.value(j))).toEqual(["AB12CD34", "Ana Prueba y Luis Prueba", "Sin dato", "Sin dato"]);
  });

  it("C19 · la exportación usa los filtros de la lista", async () => {
    const { consultaExportacion } = await cargar();
    const f: FiltrosOperaciones = { ...filtros, q: "ana", mutuaria: "m1", ver: "archivadas", page: 3 };
    const { page: _p, pageSize: _s, ...sinPagina } = consultaOperaciones(f);
    expect(consultaExportacion(f)).toEqual(sinPagina);
    expect(Object.keys(consultaExportacion(f))).not.toContain("page");
    expect(Object.keys(consultaExportacion(f))).not.toContain("pageSize");
    expect(consultaExportacion(filtros)).toEqual({});
  });

  it("C20 · mes inicial de la vista", async () => {
    const { mesInicial } = await cargar();
    const ahora = new Date("2027-03-15T12:00:00.000Z");
    expect(mesInicial("2027-02", ahora)).toBe("2027-02");
    for (const mes of ["2027-13", "", null, undefined]) expect(mesInicial(mes, ahora), String(mes)).toBe("2027-03");
    // el mes de Santiago, no el de UTC
    expect(mesInicial(null, new Date("2027-03-01T02:00:00.000Z"))).toBe("2027-02");
  });

  it("C21 · filas de la vista mensual", async () => {
    const { vistaMensual } = await cargar();
    const etapas = [{ id: "uno", label: "Uno" }, { id: "dos", label: "Dos" }, { id: "tres", label: "Tres" }];
    const reporte = {
      month: "2027-02",
      total: 5,
      byGroup: [
        { group: "Grupo A", total: 3, counts: { uno: 1, dos: 2, tres: 0 } },
        { group: "Grupo B", total: 1, counts: { uno: 0, dos: 0, tres: 1 } },
        { group: null, total: 1, counts: { uno: 1, dos: 0, tres: 0 } },
      ],
      stageTimes: [
        { stage: "uno", averageDays: 1.8, jobs: 2 },
        { stage: "dos", averageDays: 1, jobs: 2 },
        { stage: "tres", averageDays: 39.3, jobs: 2 },
      ],
      corrections: [{ field: "a", label: "Campo A", jobs: 2 }],
    };
    const v = vistaMensual(reporte, etapas);
    expect(v.vacia).toBe(false);
    expect(v.grupos.map((g) => g.nombre)).toEqual(["Grupo A", "Grupo B", "Sin dato"]);
    expect(v.grupos[0].etapas).toEqual([{ rotulo: "Uno", total: 1 }, { rotulo: "Dos", total: 2 }, { rotulo: "Tres", total: 0 }]);
    expect(v.grupos[1].etapas).toEqual([{ rotulo: "Uno", total: 0 }, { rotulo: "Dos", total: 0 }, { rotulo: "Tres", total: 1 }]);
    expect(v.tiempos).toEqual(["Uno: 1,8 días", "Dos: 1 día", "Tres: 39,3 días"]);
    expect(v.corregidos).toEqual([{ rotulo: "Campo A", total: 2 }]);

    const sinNada = vistaMensual({ month: "2027-01", total: 0, byGroup: [], stageTimes: [{ stage: "uno", averageDays: null, jobs: 0 }], corrections: [] }, etapas);
    expect(sinNada.vacia).toBe(true);
    expect(sinNada.tiempos).toEqual(["Uno: Sin dato"]);
  });

  it("C22 · textos de Regla D del botón", async () => {
    const m = await cargar();
    expect(m.textoExportar).toBe("Exportar a Excel");
    expect(m.enCursoExportar).toBe("Exportando…");
  });
});
