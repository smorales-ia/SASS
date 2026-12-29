/**
 * Tarea 65 · RF-62 · lista de operaciones del nicho (C14 a C17): el pack dice dónde se busca, y las funciones puras de
 * `lib/lista-operaciones.ts` arman la fila, la consulta y los textos de archivar. Datos inventados (RO-86). El módulo se
 * carga en cada caso: así cada uno falla por su cuenta y C14 (el pack) no depende de que exista.
 */
import { describe, expect, it } from "vitest";
import type { JobSummary } from "@capabase/core/client";
import { pack } from "./pack";

/** Las firmas que las pantallas usan */
interface Lista {
  filaOperacion(j: JobSummary, etapas?: Array<{ id: string; label: string }>): { identificador: string; comprador: string; mutuaria: string; proyecto: string; etapa: string };
  consultaOperaciones(filtros: {
    q: string;
    status: string;
    template: string;
    mutuaria: string;
    proyecto: string;
    from: string;
    to: string;
    page: number;
    ver: "activas" | "archivadas";
    etapa?: string;
  }): unknown;
  accionArchivo(j: JobSummary): { archived: boolean; etiqueta: string; enCurso: string; aria: string; aviso: string };
}

const MODULO: string = "./lista-operaciones";
const cargar = async () => (await import(/* @vite-ignore */ MODULO)) as Lista;

type Extra = { code?: string; selectionTitles?: Record<string, string>; listValues?: Record<string, string>; archivedAt?: string; stage?: string };

const resumen = (extra: Extra = {}) =>
  ({
    id: "job_prueba",
    name: "Cliente Prueba",
    templateId: "escritura",
    templateName: "Escritura",
    status: "borrador",
    progress: 0,
    filesCount: 0,
    outputsCount: 0,
    pendingConfirmations: 0,
    createdAt: "2026-12-23T12:00:00.000Z",
    updatedAt: "2026-12-23T12:00:00.000Z",
    code: "AB12CD34",
    selectionTitles: { mutuarias: "Mutuaria Prueba", proyectos: "Proyecto Prueba" },
    listValues: {},
    ...extra,
  }) as unknown as JobSummary;

describe("RF-62 · lista de operaciones", () => {
  it("C14 · el pack dice dónde se busca y qué va a la lista", () => {
    const { searchFields, listFields } = pack as typeof pack & { searchFields?: string[]; listFields?: string[] };
    const claves = pack.fields.map((f) => f.key);
    const segundo = ["comprador2.nombre", "comprador2.rut"].filter((k) => claves.includes(k));
    expect(searchFields).toEqual(
      expect.arrayContaining([
        "operacion.numero",
        "comprador.nombre",
        "comprador.rut",
        "inmueble.rol",
        "cbr.dominio.fojas",
        "cbr.hipoteca.fojas",
        "cbr.prohibicionAcreedor.fojas",
        "cbr.prohibicionServiu.fojas",
        ...segundo,
      ]),
    );
    const enLista = ["comprador2.tiene", "comprador2.nombre"];
    expect(listFields).toEqual(enLista.every((k) => claves.includes(k)) ? enLista : []);
    for (const k of [...searchFields!, ...listFields!]) expect(claves, k).toContain(k);
  });

  it("C15 · la fila de una operación", async () => {
    const { filaOperacion } = await cargar();
    const base = { identificador: "AB12CD34", comprador: "Cliente Prueba", mutuaria: "Mutuaria Prueba", proyecto: "Proyecto Prueba", etapa: "Sin dato" };
    expect(filaOperacion(resumen())).toEqual(base);
    expect(filaOperacion(resumen({ listValues: { "comprador2.tiene": "true", "comprador2.nombre": "Pedro Prueba" } }))).toEqual({ ...base, comprador: "Cliente Prueba y Pedro Prueba" });
    expect(filaOperacion(resumen({ listValues: { "comprador2.tiene": "false", "comprador2.nombre": "Pedro Prueba" } }))).toEqual(base);
    expect(filaOperacion(resumen({ selectionTitles: {} }))).toEqual({ ...base, mutuaria: "Sin dato", proyecto: "Sin dato" });
  });

  it("C16 · los filtros arman la consulta", async () => {
    const { consultaOperaciones } = await cargar();
    expect(consultaOperaciones({ q: "ana", status: "todos", template: "todas", mutuaria: "todas", proyecto: "todos", from: "", to: "", page: 1, ver: "activas" })).toEqual({ q: "ana", page: 1, pageSize: 15 });
    expect(
      consultaOperaciones({ q: "rol", status: "generada", template: "escritura", mutuaria: "cat_1", proyecto: "cat_2", from: "2026-01-01", to: "2026-01-31", page: 2, ver: "archivadas" }),
    ).toEqual({
      q: "rol",
      status: "generada",
      template: "escritura",
      from: "2026-01-01",
      to: "2026-01-31",
      page: 2,
      pageSize: 15,
      selections: { mutuarias: "cat_1", proyectos: "cat_2" },
      archived: true,
    });
  });

  it("C17 · los textos de archivar y recuperar", async () => {
    const { accionArchivo } = await cargar();
    expect(accionArchivo(resumen())).toEqual({
      archived: true,
      etiqueta: "Archivar",
      enCurso: "Archivando…",
      aria: "Archivar la operación de Cliente Prueba",
      aviso: "Archivaste la operación de Cliente Prueba.",
    });
    expect(accionArchivo(resumen({ archivedAt: "2026-12-23T12:00:00.000Z" }))).toEqual({
      archived: false,
      etiqueta: "Recuperar",
      enCurso: "Recuperando…",
      aria: "Recuperar la operación de Cliente Prueba",
      aviso: "Recuperaste la operación de Cliente Prueba.",
    });
  });
});

describe("RF-67 · etapa en la lista", () => {
  const filtros = { q: "", status: "todos", template: "todas", mutuaria: "todas", proyecto: "todos", from: "", to: "", page: 1, ver: "activas" as const };

  it("C24 · filtro por etapa", async () => {
    const { consultaOperaciones } = await cargar();
    expect(consultaOperaciones({ ...filtros, etapa: "con_reparos" })).toEqual({ page: 1, pageSize: 15, stage: "con_reparos" });
    expect(consultaOperaciones({ ...filtros, etapa: "todas" })).toEqual({ page: 1, pageSize: 15 });
  });

  it("C25 · etapa en la fila", async () => {
    const { filaOperacion } = await cargar();
    const etapas = (pack as unknown as { stages?: Array<{ id: string; label: string }> }).stages;
    expect(filaOperacion(resumen({ stage: "en_conservador" }), etapas).etapa).toBe("En el Conservador");
    expect(filaOperacion(resumen(), etapas).etapa).toBe("Sin dato");
  });
});
