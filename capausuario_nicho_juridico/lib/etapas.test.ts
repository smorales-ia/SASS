/**
 * Tarea 66 · RF-67 · etapas del nicho (C17 a C23): el pack real y las funciones puras de `lib/etapas.ts`. Datos
 * inventados (RN-12). El módulo se carga en cada caso: así cada uno falla por su cuenta y C17 no depende de que exista.
 */
import { describe, expect, it } from "vitest";
import * as nucleo from "@capabase/core";
import type { Job } from "@capabase/core";
import { pack } from "./pack";

interface StageDef {
  id: string;
  label: string;
  next?: string;
  enters?: Array<{ on: string; templates?: string[]; from?: string[] }>;
}
type Historia = Array<{ stage: string; at: string; by: string }>;

/** Las firmas que las pantallas usan */
interface Etapas {
  proximoPaso(stages: StageDef[], stage: string | undefined): string | null;
  tiempoPorEtapa(stages: StageDef[], history: Historia | undefined, ahora: Date): string[];
  gruposInicio(byStage: Record<string, number> | undefined): Array<{ rotulo: string; total: number; href: string }>;
  responsableMostrado(job: { assignee?: string; createdBy?: string }, miembros: Array<{ id: string; name: string }>): string;
  opcionesEtapa(stages: StageDef[]): Array<{ value: string; label: string }>;
  enCurso: string;
}

const MODULO: string = "./etapas";
const cargar = async () => (await import(/* @vite-ignore */ MODULO)) as Etapas;

const etapasDelPack = () => (pack as unknown as { stages?: StageDef[] }).stages ?? [];

const ESPERADAS: StageDef[] = [
  { id: "en_preparacion", label: "En preparación", next: "por_revisar", enters: [] },
  { id: "por_revisar", label: "Por revisar", next: "escritura_lista", enters: [{ on: "status:pendiente_revision" }] },
  { id: "escritura_lista", label: "Escritura lista", next: "en_visto_bueno", enters: [{ on: "status:generada", templates: ["escritura"] }] },
  { id: "en_visto_bueno", label: "En visto bueno", next: "visto_bueno_dado", enters: [{ on: "compare-inbound:visto-bueno", from: ["con_reparos"] }] },
  { id: "con_reparos", label: "Con reparos", next: "en_visto_bueno", enters: [{ on: "reply-objected:visto-bueno" }] },
  { id: "visto_bueno_dado", label: "Visto bueno dado", next: "en_conservador", enters: [{ on: "reply-approved:visto-bueno" }] },
  { id: "en_conservador", label: "En el Conservador", next: "informe_final_listo", enters: [{ on: "field:conservador.caratula" }] },
  { id: "informe_final_listo", label: "Informe final listo", enters: [{ on: "closing:generada" }, { on: "status:generada", templates: ["informe-final-cierre"] }] },
];

describe("RF-67 · etapas del nicho", () => {
  it("C17 · las 8 etapas de RF-67 y sus hechos en el pack", () => {
    expect(etapasDelPack().map((s) => ({ ...s, enters: s.enters ?? [] }))).toEqual(ESPERADAS);
  });

  it("C18 · los hechos de la respuesta recorren las etapas", () => {
    const { applyStageFacts } = nucleo as unknown as { applyStageFacts(job: Job, stages: StageDef[], facts: string[], by: string, at: string): boolean };
    const trabajo = (stage: string) => ({ templateId: "escritura", status: "borrador", fields: {}, audit: [], stageHistory: [], stage }) as unknown as Job & { stage: string; stageHistory: Historia };
    const job = trabajo("en_preparacion");
    const recorrido = [
      ["status:pendiente_revision", "por_revisar"],
      ["status:generada", "escritura_lista"],
      ["compare-inbound:visto-bueno", "en_visto_bueno"],
      ["reply-objected:visto-bueno", "con_reparos"],
      ["compare-inbound:visto-bueno", "en_visto_bueno"],
      ["reply-approved:visto-bueno", "visto_bueno_dado"],
      ["field:conservador.caratula", "en_conservador"],
      ["closing:generada", "informe_final_listo"],
    ] as const;
    for (const [hecho, etapa] of recorrido) {
      applyStageFacts(job, etapasDelPack(), [hecho], "sistema", "2026-01-01T00:00:00.000Z");
      expect(job.stage, hecho).toBe(etapa);
    }
    expect(job.stageHistory.map((e) => e.by)).toEqual(recorrido.map(() => "sistema"));
    const dado = trabajo("visto_bueno_dado");
    applyStageFacts(dado, etapasDelPack(), ["compare-inbound:visto-bueno"], "sistema", "2026-01-01T00:00:00.000Z");
    expect(dado.stage).toBe("visto_bueno_dado");
  });

  it("C19 · próximo paso", async () => {
    const { proximoPaso } = await cargar();
    expect(proximoPaso(ESPERADAS, "en_visto_bueno")).toBe("Próximo paso: Visto bueno dado");
    expect(proximoPaso(ESPERADAS, "informe_final_listo")).toBeNull();
  });

  it("C20 · tiempo en cada etapa", async () => {
    const { tiempoPorEtapa } = await cargar();
    const por = "sistema";
    const historia: Historia = [
      { stage: "en_preparacion", at: "2026-01-01T00:00:00.000Z", by: por },
      { stage: "por_revisar", at: "2026-01-03T12:00:00.000Z", by: por },
      { stage: "en_preparacion", at: "2026-01-04T12:00:00.000Z", by: por },
    ];
    const ahora = new Date("2026-01-06T12:00:00.000Z");
    expect(tiempoPorEtapa(ESPERADAS, historia, ahora)).toEqual(["En preparación: 4 días", "Por revisar: 1 día"]);
    expect(tiempoPorEtapa(ESPERADAS, [], ahora)).toEqual([]);
    expect(tiempoPorEtapa(ESPERADAS, undefined, ahora)).toEqual([]);
  });

  it("C21 · grupos de Inicio", async () => {
    const { gruposInicio } = await cargar();
    const tarjetas = (vistos: number, informes: number) => [
      { rotulo: "Vistos buenos pendientes", total: vistos, href: "/operaciones?etapa=en_visto_bueno" },
      { rotulo: "Informes por cerrar", total: informes, href: "/operaciones?etapa=en_conservador" },
    ];
    expect(gruposInicio({ en_visto_bueno: 2, con_reparos: 5, en_conservador: 3 })).toEqual(tarjetas(2, 3));
    expect(gruposInicio(undefined)).toEqual(tarjetas(0, 0));
  });

  it("C22 · responsable mostrado", async () => {
    const { responsableMostrado } = await cargar();
    const equipo = [{ id: "usr_1", name: "Cliente Prueba" }];
    expect(responsableMostrado({ assignee: "usr_1", createdBy: "usr_9" }, equipo)).toBe("Cliente Prueba");
    expect(responsableMostrado({ createdBy: "usr_1" }, equipo)).toBe("Cliente Prueba");
    expect(responsableMostrado({ assignee: "usr_fuera", createdBy: "usr_1" }, equipo)).toBe("Sin dato");
  });

  it("C23 · opciones del filtro y texto en vuelo", async () => {
    const { opcionesEtapa, enCurso } = await cargar();
    expect(opcionesEtapa(etapasDelPack())).toEqual([{ value: "todas", label: "Todas las etapas" }, ...ESPERADAS.map((s) => ({ value: s.id, label: s.label }))]);
    expect(enCurso).toBe("Guardando\u2026");
  });
});
