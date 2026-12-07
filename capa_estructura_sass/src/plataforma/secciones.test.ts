/**
 * RF-41 · reglas puras de la consola del operador (C8 a C11). Sin DOM, sin red. Datos inventados.
 * Supuestos (la spec no fija los nombres): `hrefPlataforma(pantalla)` recibe el objeto de `resolverPantalla`;
 * `accionesDisponibles(estado)` devuelve objetos con `etiqueta` y `deshabilitada`.
 */
import { describe, expect, it } from "vitest";
import { claveDia } from "../lib/formato";
import { accionesDisponibles, filtrarBitacora, hrefPlataforma, idDePlan, resolverPantalla } from "./secciones";

describe("RF-41 · secciones de la consola", () => {
  it("C8 · pantallas y enlaces de la consola", () => {
    expect(resolverPantalla(undefined)).toEqual({ tipo: "resumen" });
    expect(resolverPantalla([])).toEqual({ tipo: "resumen" });
    expect(resolverPantalla(["entrar"])).toEqual({ tipo: "entrar" });
    expect(resolverPantalla(["alta"])).toEqual({ tipo: "alta" });
    expect(resolverPantalla(["empresas"])).toEqual({ tipo: "empresas" });
    expect(resolverPantalla(["empresas", "org_1"])).toEqual({ tipo: "empresa", id: "org_1" });
    expect(resolverPantalla(["planes"])).toEqual({ tipo: "planes" });
    expect(resolverPantalla(["cobros"])).toEqual({ tipo: "cobros" });
    expect(resolverPantalla(["avisos"])).toEqual({ tipo: "avisos" });
    expect(resolverPantalla(["bitacora"])).toEqual({ tipo: "bitacora" });
    expect(resolverPantalla(["operadores"])).toEqual({ tipo: "operadores" });
    expect(resolverPantalla(["x"])).toBeNull();
    expect(resolverPantalla(["entrar", "x"])).toBeNull();

    const href = (r: string[] | undefined) => hrefPlataforma(resolverPantalla(r)!);
    expect(href(undefined)).toBe("/plataforma");
    expect(href(["empresas"])).toBe("/plataforma/empresas");
    expect(href(["empresas", "org_1"])).toBe("/plataforma/empresas/org_1");
    expect(href(["planes"])).toBe("/plataforma/planes");
    expect(href(["cobros"])).toBe("/plataforma/cobros");
    expect(href(["avisos"])).toBe("/plataforma/avisos");
    expect(href(["bitacora"])).toBe("/plataforma/bitacora");
    expect(href(["operadores"])).toBe("/plataforma/operadores");
    expect(href(["entrar"])).toBe("/plataforma/entrar");
  });

  it("C9 · acciones según el estado de la cuenta", () => {
    const vista = (estado: "activa" | "prueba" | "suspendida") =>
      accionesDisponibles(estado).map((a) => [a.etiqueta, Boolean(a.deshabilitada)] as const);

    expect(vista("activa")).toEqual([
      ["Suspender", false],
      ["Cambiar plan", false],
      ["Extender prueba", true],
      ["Registrar pago manual", false],
      ["Sincronizar con el procesador de pagos", false],
      ["Entrar como soporte", false],
    ]);
    expect(vista("prueba")).toEqual([
      ["Suspender", false],
      ["Cambiar plan", false],
      ["Extender prueba", false],
      ["Registrar pago manual", false],
      ["Sincronizar con el procesador de pagos", false],
      ["Entrar como soporte", false],
    ]);
    const suspendida = vista("suspendida");
    expect(suspendida.map(([e]) => e)).toEqual(["Reactivar", "Cambiar plan", "Extender prueba", "Registrar pago manual", "Sincronizar con el procesador de pagos", "Entrar como soporte"]);
    expect(suspendida[2]).toEqual(["Extender prueba", true]);
    expect(suspendida.map(([e]) => e)).not.toContain("Suspender");
  });

  it("C10 · búsqueda y días de la bitácora", () => {
    const filas = [
      { operador: "Olga Prueba", accion: "suspend", detalle: "", motivo: "Pidió la baja", fecha: "2026-12-02T15:00:00.000Z" },
      { operador: "Pedro Prueba", accion: "crear-plan", detalle: "plan basico", motivo: "", fecha: "2026-12-02T02:00:00.000Z" },
      { operador: "Pedro Prueba", accion: "anular-cobro", detalle: "cobro cob_1", motivo: "Duplicado", fecha: "2026-12-01T12:00:00.000Z" },
    ];
    expect(filtrarBitacora(filas, "  OLGA ")).toHaveLength(1);
    expect(filtrarBitacora(filas, "  OLGA ")[0].operador).toBe("Olga Prueba");
    expect(filtrarBitacora(filas, "basico")).toHaveLength(1);
    expect(filtrarBitacora(filas, "basico")[0].accion).toBe("crear-plan");
    expect(filtrarBitacora(filas, "duplicado")).toHaveLength(1);
    expect(filtrarBitacora(filas, "duplicado")[0].accion).toBe("anular-cobro");
    expect(filtrarBitacora(filas, "")).toHaveLength(3);
    // sin coincidencia, ninguna fila (gemelo de las presencias)
    expect(filtrarBitacora(filas, "inexistente")).toHaveLength(0);

    // por día en America/Santiago: las 02:00 UTC del 2 de diciembre son las 23:00 del 1 (UTC−3 en verano)
    expect(claveDia(filas[0].fecha)).toBe("2026-12-02");
    expect(claveDia(filas[1].fecha)).toBe("2026-12-01");
    expect(claveDia(filas[2].fecha)).toBe("2026-12-01");
  });

  it("C11 · id de un plan nuevo", () => {
    const casos: Array<[string, string]> = [
      ["Plan Pyme Ñandú", "plan_pyme_nandu"],
      ["  Básico  ", "basico"],
      ["Pro + 2026", "pro_2026"],
    ];
    for (const [nombre, id] of casos) {
      expect(idDePlan(nombre)).toBe(id);
      expect(idDePlan(nombre)).toMatch(/^[a-z0-9_]+$/);
    }
  });
});
