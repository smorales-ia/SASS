/**
 * Tarea 66 · RF-73 · seguimiento por enlace en el nicho (C13 a C15): funciones puras de `lib/seguimiento.ts`. Datos
 * inventados (RN-12). El módulo se carga en cada caso: así cada uno falla por su cuenta.
 */
import { describe, expect, it } from "vitest";
import { formatDate } from "./format";

/** La forma de la vista pública que entrega el núcleo (spec §5) */
interface TrackingView {
  empresa: string;
  operacion: string;
  etapa: string | null;
  proximoPaso: string | null;
  inicio: string;
  etapas: { etapa: string; desde: string }[];
  vence: string;
}

/** Las firmas que las pantallas usan */
interface Seguimiento {
  urlCompleta(url: string, origen: string): string;
  filaEnlace(enlace: { creado: string; vence: string }): string;
  vistaPublica(vista: TrackingView): {
    titulo: string;
    empresa: string;
    operacion: string;
    etapaActual: string;
    proximoPaso: string | null;
    inicio: string;
    etapas: string[];
    vence: string;
  };
  TEXTOS: { creando: string; anulando: string; vacio: string };
}

const MODULO: string = "./seguimiento";
const cargar = async () => (await import(/* @vite-ignore */ MODULO)) as Seguimiento;

const VISTA: TrackingView = {
  empresa: "Empresa Prueba",
  operacion: "ABCD1234",
  etapa: "Dos",
  proximoPaso: "Tres",
  inicio: "2027-01-02T15:00:00.000Z",
  etapas: [
    { etapa: "Uno", desde: "2027-01-04T15:00:00.000Z" },
    { etapa: "Dos", desde: "2027-01-10T15:00:00.000Z" },
  ],
  vence: "2027-04-15T15:00:00.000Z",
};

describe("RF-73 · seguimiento por enlace (nicho jurídico)", () => {
  it("C13 · url completa y fila del enlace", async () => {
    const { urlCompleta, filaEnlace } = await cargar();
    expect(urlCompleta("/seguimiento/abc", "https://app.ejemplo.test")).toBe("https://app.ejemplo.test/seguimiento/abc");
    expect(urlCompleta("https://otra.ejemplo.test/seguimiento/abc", "https://app.ejemplo.test")).toBe("https://otra.ejemplo.test/seguimiento/abc");
    const enlace = { creado: "2027-01-04T15:00:00.000Z", vence: "2027-04-04T15:00:00.000Z" };
    expect(filaEnlace(enlace)).toBe(`Creado el ${formatDate(enlace.creado)} · Vence el ${formatDate(enlace.vence)}`);
  });

  it("C14 · vista pública", async () => {
    const { vistaPublica } = await cargar();
    expect(vistaPublica(VISTA)).toEqual({
      titulo: "Seguimiento de la operación",
      empresa: "Empresa Prueba",
      operacion: "Operación ABCD1234",
      etapaActual: "Etapa actual: Dos",
      proximoPaso: "Próximo paso: Tres",
      inicio: `Inicio: ${formatDate(VISTA.inicio)}`,
      etapas: [`Uno · desde el ${formatDate("2027-01-04T15:00:00.000Z")}`, `Dos · desde el ${formatDate("2027-01-10T15:00:00.000Z")}`],
      vence: `Este enlace vence el ${formatDate(VISTA.vence)}.`,
    });

    const sinEtapa = vistaPublica({ ...VISTA, etapa: null, proximoPaso: null, etapas: [] });
    expect(sinEtapa.etapaActual).toBe("Etapa actual: Sin dato");
    expect(sinEtapa.proximoPaso).toBeNull();
    expect(sinEtapa.etapas).toEqual([]);
  });

  it("C15 · textos en vuelo y lista vacía", async () => {
    const { TEXTOS } = await cargar();
    expect(TEXTOS.creando).toBe("Creando…");
    expect(TEXTOS.anulando).toBe("Anulando…");
    expect(TEXTOS.vacio).toBe("No hay enlaces vigentes.");
  });
});
