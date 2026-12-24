/**
 * Tarea 66 · RF-71 · lógica de la pantalla del informe final (C23 a C26): funciones puras de `lib/informe-final.ts`.
 * Datos inventados (RN-12).
 */
import { describe, expect, it } from "vitest";
import type { Job } from "@capabase/core";
import { pack } from "./pack";

type Salida = { id: string; templateId: string; version: number; replacedBy?: string };
/** Las firmas que las pantallas usan */
interface Informe {
  camposDelCierre(p: typeof pack, templateId: string): string[];
  estadoInformeFinal(job: Job): { definitivo: Salida | null; borrador: Salida | null; historial: Array<{ rotulo: string; salida: Salida }> };
  pendientesDelCierre(p: typeof pack, job: Job): string[];
  puedeGenerarInforme(job: Job): boolean;
  enlaceSeguro(valor: string | null): boolean;
}

const MODULO: string = "./informe-final";
const cargar = async () => (await import(/* @vite-ignore */ MODULO)) as Informe;

const CBR = ["dominio", "hipoteca", "prohibicionAcreedor", "prohibicionServiu"].flatMap((i) => ["fojas", "numero", "anio"].map((p) => `cbr.${i}.${p}`));
const camposDe = (id: string) => pack.templates.find((t) => t.id === id)!.fields ?? [];
const etiqueta = (clave: string) => pack.fields.find((f) => f.key === clave)!.label;

describe("RF-71 · pantalla del informe final", () => {
  it("C23 · campos propios del cierre", async () => {
    const { camposDelCierre } = await cargar();
    const escritura = new Set(camposDe("escritura"));
    const campos = camposDelCierre(pack, "escritura");
    expect(campos).toEqual(camposDe("informe-final-cierre").filter((k) => !escritura.has(k)));
    expect(campos).toEqual(expect.arrayContaining(["conservador.caratula", "conservador.enlaceSeguimiento", ...CBR, "abogado.nombre"]));
    expect(campos).not.toContain("comprador.nombre");
    expect(camposDelCierre(pack, "informe-final-cierre")).toEqual([]);
  });

  it("C24 · estado e historial del informe final", async () => {
    const { estadoInformeFinal } = await cargar();
    const escritura = { id: "o1", templateId: "escritura", version: 1 };
    const borrador = { id: "o2", templateId: "informe-final", version: 1, replacedBy: "o3" };
    const definitivo = { id: "o3", templateId: "informe-final-cierre", version: 1 };
    const con = estadoInformeFinal({ templateId: "escritura", outputs: [escritura, borrador, definitivo] } as unknown as Job);
    expect(con.definitivo).toEqual(definitivo);
    expect(con.borrador).toEqual(borrador);
    expect(con.historial.map((h) => [h.rotulo, h.salida.id])).toEqual([["Definitivo · versión 1", "o3"], ["Borrador · reemplazado", "o2"]]);
    const solo = { id: "o2", templateId: "informe-final", version: 1 };
    const sin = estadoInformeFinal({ templateId: "escritura", outputs: [escritura, solo] } as unknown as Job);
    expect(sin.definitivo).toBeNull();
    expect(sin.historial.map((h) => [h.rotulo, h.salida.id])).toEqual([["Borrador · versión 1", "o2"]]);
  });

  it("C25 · pendientes y cuándo se puede generar", async () => {
    const { pendientesDelCierre, puedeGenerarInforme } = await cargar();
    const pendiente = { value: "1", requiresConfirmation: true, confirmed: false };
    const trabajo = (status: string, cierre: string, errores: string[] = []) =>
      ({
        templateId: "escritura",
        status,
        fields: { "cbr.dominio.fojas": pendiente, "comprador.nombre": pendiente },
        closing: { templateId: "informe-final-cierre", status: cierre, issues: errores.map((message) => ({ level: "error", message })) },
      }) as unknown as Job;
    const lista = pendientesDelCierre(pack, trabajo("generada", "pendiente_revision"));
    expect(lista).toContain(etiqueta("cbr.dominio.fojas"));
    expect(lista).not.toContain(etiqueta("comprador.nombre"));
    expect(puedeGenerarInforme(trabajo("generada", "pendiente_revision"))).toBe(true);
    expect(puedeGenerarInforme(trabajo("pendiente_revision", "pendiente_revision"))).toBe(false);
    expect(puedeGenerarInforme(trabajo("generada", "extrayendo"))).toBe(false);
    expect(puedeGenerarInforme(trabajo("generada", "generando"))).toBe(false);
    expect(puedeGenerarInforme(trabajo("generada", "pendiente_revision", ["Error inventado"]))).toBe(false);
  });

  it("C26 · solo se enlaza un enlace http o https", async () => {
    const { enlaceSeguro } = await cargar();
    expect(enlaceSeguro("https://conservador.example/c/1")).toBe(true);
    expect(enlaceSeguro("http://conservador.example/c/1")).toBe(true);
    for (const malo of ["javascript:alert(1)", "conservador.example", "", null]) expect(enlaceSeguro(malo), String(malo)).toBe(false);
  });
});
