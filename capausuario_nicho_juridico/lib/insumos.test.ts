/**
 * Tarea 65 · RF-63 · insumos exigidos, recibidos y faltantes, correo para pedirlos y páginas sin leer (C13 a C19).
 * Funciones puras de `lib/insumos.ts`, con datos inventados (RO-86). El módulo se carga en cada caso: así cada uno
 * falla por su cuenta y C19 (el pack) no depende de que exista.
 */
import { describe, expect, it } from "vitest";
import type { DocumentTypeDef, StoredFile } from "@capabase/core/client";
import { pack } from "./pack";

/** Las firmas que la pantalla usa */
interface Insumos {
  CAMPO_INSUMOS_EXIGIDOS: string;
  insumosExigidos(valor: string | undefined, tipos: DocumentTypeDef[]): string[];
  estadoInsumos(
    archivos: Array<Pick<StoredFile, "name" | "documentType">>,
    tipos: DocumentTypeDef[],
    exigidos: string[],
  ): { recibidos: DocumentTypeDef[]; faltantes: DocumentTypeDef[]; resumen: string };
  correoInsumosFaltantes(operacion: string, faltantes: DocumentTypeDef[]): { asunto: string; cuerpo: string; mailto: string };
  textoPaginasSinLeer(paginas: number[]): string;
  pasarSolaALaRevision(archivos: Array<{ unreadablePages?: number[] }>): boolean;
  escribirInsumosExigidos(ids: string[]): string;
  leerInsumosExigidos(valor: string | undefined): string[];
}

const MODULO: string = "./insumos";
const cargar = async () => (await import(/* @vite-ignore */ MODULO)) as Insumos;

/** Los tipos del pack que la plantilla `escritura` acepta, en el orden del pack */
function tiposDeEscritura() {
  const acepta = pack.templates.find((t) => t.id === "escritura")?.documentTypes ?? [];
  return pack.documentTypes.filter((t) => acepta.includes(t.id));
}
const tipo = (id: string) => pack.documentTypes.find((t) => t.id === id)!;

describe("RF-63 · insumos exigidos", () => {
  it("C13 · la mutuaria define los insumos exigidos; por omisión, la ODE", async () => {
    const { insumosExigidos } = await cargar();
    const tipos = tiposDeEscritura();
    expect(tipos.map((t) => t.id)).toContain("ode");
    expect(tipos.map((t) => t.id)).not.toContain("inscripcion-cbr");
    const tabla: Array<[string | undefined, string[]]> = [
      [undefined, ["ode"]],
      ["", ["ode"]],
      ["hoja-resumen,resolucion-subsidio", ["hoja-resumen", "resolucion-subsidio"]],
      ["inexistente", ["ode"]],
      ["ode,inscripcion-cbr", ["ode"]],
      ["resolucion-subsidio,hoja-resumen", ["hoja-resumen", "resolucion-subsidio"]],
    ];
    for (const [valor, esperado] of tabla) expect(insumosExigidos(valor, tipos), String(valor)).toEqual(esperado);
  });

  it("C14 · recibidos y faltantes de la operación", async () => {
    const { estadoInsumos } = await cargar();
    const estado = estadoInsumos(
      [{ name: "ODE ejemplo.xlsx" }, { name: "scan.pdf", documentType: "certificado" }],
      tiposDeEscritura(),
      ["ode", "hoja-resumen"],
    );
    expect(estado.recibidos.map((t) => t.id)).toEqual(["ode"]);
    expect(estado.faltantes.map((t) => t.id)).toEqual(["hoja-resumen"]);
    expect(estado.faltantes[0]?.name).toBe("Hoja resumen del crédito");
    expect(estado.resumen).toBe("Recibidos: 1 de 2");
  });

  it("C15 · el correo para pedir lo que falta", async () => {
    const { correoInsumosFaltantes } = await cargar();
    const correo = correoInsumosFaltantes("Operación Prueba", [tipo("hoja-resumen"), tipo("resolucion-subsidio")]);
    const asunto = "Insumos pendientes: Operación Prueba";
    const cuerpo =
      "Hola:\n\nPara preparar la escritura de la operación Operación Prueba faltan estos documentos:\n- Hoja resumen del crédito\n- Resolución del subsidio\n\nPuedes enviarlos respondiendo a este correo.\n\nGracias.";
    expect(correo.asunto).toBe(asunto);
    expect(correo.cuerpo).toBe(cuerpo);
    expect(correo.mailto).toBe("mailto:?subject=" + encodeURIComponent(asunto) + "&body=" + encodeURIComponent(cuerpo));
  });
});

describe("RF-63 · páginas sin leer", () => {
  it("C16 · el texto de las páginas sin leer", async () => {
    const { textoPaginasSinLeer } = await cargar();
    expect(textoPaginasSinLeer([3])).toBe("No se pudo leer la página 3.");
    expect(textoPaginasSinLeer([2, 5])).toBe("No se pudieron leer las páginas 2 y 5.");
    expect(textoPaginasSinLeer([2, 4, 5])).toBe("No se pudieron leer las páginas 2, 4 y 5.");
  });

  it("C17 · con páginas sin leer no pasa sola a la revisión", async () => {
    const { pasarSolaALaRevision } = await cargar();
    expect(pasarSolaALaRevision([{}, { unreadablePages: [2] }])).toBe(false);
    expect(pasarSolaALaRevision([{ unreadablePages: [1, 3] }])).toBe(false);
    expect(pasarSolaALaRevision([{}, {}])).toBe(true);
    expect(pasarSolaALaRevision([{ unreadablePages: [] }, { unreadablePages: [] }])).toBe(true);
  });
});

describe("RF-63 · campo del mantenedor", () => {
  it("C18 · el campo guarda los ids separados por coma", async () => {
    const { CAMPO_INSUMOS_EXIGIDOS, escribirInsumosExigidos, leerInsumosExigidos } = await cargar();
    expect(escribirInsumosExigidos(["ode", "hoja-resumen"])).toBe("ode,hoja-resumen");
    expect(leerInsumosExigidos(" ode, hoja-resumen,")).toEqual(["ode", "hoja-resumen"]);
    expect(CAMPO_INSUMOS_EXIGIDOS).toBe("insumosExigidos");
  });

  it("C19 · Mutuarias trae el campo de insumos exigidos", () => {
    const campos = pack.catalogs?.find((c) => c.id === "mutuarias")?.fields ?? [];
    // RO-99: el orden de las 9 claves, sin fijar la lista entera
    const claves = ["nombre", "rut", "domicilio", "representante", "representanteRut", "personeria", "correoVistoBueno", "datosCotejo", "insumosExigidos"];
    expect(campos.map((f) => f.key).filter((k) => claves.includes(k))).toEqual(claves);
    expect(campos.at(-1)).toEqual({ key: "insumosExigidos", label: "Insumos exigidos", type: "text", hint: "Si no marcas ninguno, se exige la ODE." });
  });
});
