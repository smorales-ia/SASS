/**
 * Tarea 66 · bloque 6 · RF-75 · retención del nicho (C19, C20 y C23): el pack, los textos públicos y las funciones puras
 * de `lib/retencion.ts`. El módulo se carga en el caso que lo usa: así cada uno falla por su cuenta.
 */
import { describe, expect, it } from "vitest";
import { TEXTOS_LEGALES } from "./legal";
import { pack } from "./pack";

type Modo = "borrar" | "anonimizar" | "indefinida";

/** Las firmas que Privacidad usa */
interface Retencion {
  MODOS_RETENCION: Array<{ value: Modo; label: string }>;
  PLAZOS_RETENCION: Array<{ value: number; label: string }>;
  ETIQUETA_MODO: string;
  ETIQUETA_PLAZO: string;
  AYUDAS_RETENCION: Record<Modo, string>;
  opcionDeAjustes(ajustes: { retentionDays: number; retentionMode?: "borrar" | "anonimizar" }): { modo: Modo; plazo: number };
  ajustesDeOpcion(opcion: { modo: Modo; plazo: number }): { retentionDays: number; retentionMode: "borrar" | "anonimizar" };
}

const MODULO: string = "./retencion";
const cargar = async () => (await import(/* @vite-ignore */ MODULO)) as Retencion;

/** El primer objeto, a cualquier profundidad, con ese `titulo` */
function conTitulo(raiz: unknown, titulo: string): Record<string, unknown> | undefined {
  if (!raiz || typeof raiz !== "object") return undefined;
  if ((raiz as { titulo?: unknown }).titulo === titulo) return raiz as Record<string, unknown>;
  for (const hijo of Object.values(raiz)) {
    const hallado = conTitulo(hijo, titulo);
    if (hallado) return hallado;
  }
  return undefined;
}

describe("RF-75 · retención del nicho", () => {
  it("C19 · opciones y ajustes de retención", async () => {
    const r = await cargar();
    expect(r.ETIQUETA_MODO).toBe("Qué hacer con las operaciones");
    expect(r.MODOS_RETENCION.map((m) => [m.value, m.label])).toEqual([
      ["borrar", "Borrarlas después del plazo"],
      ["anonimizar", "Anonimizarlas después del plazo"],
      ["indefinida", "Conservarlas indefinidamente"],
    ]);
    expect(r.ETIQUETA_PLAZO).toBe("Plazo");
    expect(r.PLAZOS_RETENCION.map((p) => [p.value, p.label])).toEqual([
      [30, "30 días"],
      [90, "90 días"],
      [365, "12 meses"],
      [730, "24 meses"],
    ]);
    expect(r.opcionDeAjustes({ retentionDays: 0 }).modo).toBe("indefinida");
    expect(r.opcionDeAjustes({ retentionDays: 730 })).toEqual({ modo: "borrar", plazo: 730 });
    expect(r.opcionDeAjustes({ retentionDays: 90, retentionMode: "anonimizar" })).toEqual({ modo: "anonimizar", plazo: 90 });
    expect(r.ajustesDeOpcion({ modo: "indefinida", plazo: 730 })).toEqual({ retentionDays: 0, retentionMode: "borrar" });
    expect(r.ajustesDeOpcion({ modo: "borrar", plazo: 730 })).toEqual({ retentionDays: 730, retentionMode: "borrar" });
    expect(r.ajustesDeOpcion({ modo: "anonimizar", plazo: 365 })).toEqual({ retentionDays: 365, retentionMode: "anonimizar" });
    expect(r.AYUDAS_RETENCION).toEqual({
      borrar: "Al vencer el plazo, contado desde la última modificación, se borra la operación con sus insumos, documentos, correos, enlaces y los archivos que la app guardó en tu carpeta.",
      anonimizar: "Al vencer el plazo se borra todo eso y se conservan solo fechas, mutuaria, proyecto y tiempos de cada etapa.",
      indefinida: "Las operaciones se conservan hasta que las borres.",
    });
  });

  it("C20 · retención del pack jurídico", () => {
    const p = pack as unknown as { defaultRetentionDays?: number; anonymizeKeeps?: string[] };
    expect(p.defaultRetentionDays).toBe(730);
    expect(p.anonymizeKeeps).toEqual(["mutuarias", "proyectos"]);
    for (const id of p.anonymizeKeeps ?? []) expect((pack.catalogs ?? []).map((c) => c.id)).toContain(id);
  });

  it("C23 · los textos públicos cuentan lo que hace la retención", () => {
    const politica = conTitulo(TEXTOS_LEGALES, "Cuánto tiempo los guardamos") as { parrafos: string[] } | undefined;
    const portada = conTitulo(pack, "Tú decides cuánto se guardan") as { texto: string } | undefined;
    expect(politica).toBeDefined();
    expect(portada).toBeDefined();
    for (const texto of [politica!.parrafos.join(" "), portada!.texto]) {
      expect(texto).not.toContain("se mantienen mientras exista la cuenta");
      expect(texto).toContain("anonimiz");
      expect(texto).toContain("carpeta");
    }
  });
});

describe("RF-77 · política de privacidad", () => {
  // Tarea 89 (C4 y C5): la versión y la fecha las comprueba `legal.test.ts` (C1)
  it("RF-77 · C35 · la política dice qué se borra en la carpeta externa", async () => {
    const unidos = (titulo: string) => {
      const seccion = conTitulo(TEXTOS_LEGALES.privacidad, titulo) as { parrafos: string[] } | undefined;
      expect(seccion, `falta la sección «${titulo}»`).toBeDefined();
      return seccion!.parrafos.join(" ");
    };
    const dias = (pack as unknown as { defaultRetentionDays?: number }).defaultRetentionDays;
    expect(dias).toBe(730);
    const { PLAZOS_RETENCION } = await cargar();
    expect(PLAZOS_RETENCION.find((p) => p.value === dias)?.label).toBe("24 meses");
    expect(unidos("Cuánto tiempo los guardamos")).toContain("24 meses si no lo cambia");
    expect(unidos("Qué pasa si das de baja la cuenta")).toContain("La baja no borra los archivos que la app dejó en tu carpeta de OneDrive o Google Drive");
  });
});
