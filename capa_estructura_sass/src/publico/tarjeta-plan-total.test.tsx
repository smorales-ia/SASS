// @vitest-environment jsdom
/**
 * Tarea 89 · la tarjeta pública de plan muestra el total con IVA que entrega el servidor (C9). Sin red. Montos inventados.
 */
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";

import { TarjetaPlan } from "./tarjeta-plan";

afterEach(cleanup);

/** El texto de la tarjeta de un plan con esos montos */
function textoDe(montos: { precioMensual: string; precioTotal?: string; precioUsd?: string }): string {
  cleanup();
  const plan = {
    id: "profesional",
    nombre: "Profesional",
    descripcion: "Descripción de prueba",
    limites: { trabajosMes: 30, miembros: 3 },
    visible: true,
    orden: 1,
    ...montos,
  };
  const { container } = render(<TarjetaPlan plan={plan} hrefCrearCuenta="/crear-cuenta" hrefContacto="/contacto" />);
  return (container.textContent ?? "").replace(/\s+/g, " ");
}

describe("tarea 89 · total con IVA", () => {
  it("C9 · total con IVA en la tarjeta", () => {
    const conTotal = textoDe({ precioMensual: "49900", precioTotal: "59381" });
    for (const parte of ["$49.900", "+ IVA", "Por mes", "Total con IVA: $59.381"]) expect(conTotal).toContain(parte);
    expect(conTotal.indexOf("Total con IVA")).toBeGreaterThan(conTotal.indexOf("Por mes"));

    // el total es el del servidor: la pantalla no lo calcula
    expect(textoDe({ precioMensual: "49900", precioTotal: "60000" })).toContain("Total con IVA: $60.000");

    // sin precio en pesos o sin total no hay línea; cada caso prueba primero que la tarjeta se dibujó
    const sinLinea: Array<[Parameters<typeof textoDe>[0], string]> = [
      [{ precioMensual: "", precioTotal: "59381" }, "A convenir"],
      [{ precioMensual: "49900" }, "$49.900"],
      [{ precioMensual: "49900", precioTotal: "" }, "$49.900"],
      [{ precioMensual: "49900", precioTotal: "59381", precioUsd: "49.00" }, "US$ 49.00"],
    ];
    for (const [montos, presente] of sinLinea) {
      const t = textoDe(montos);
      expect(t, JSON.stringify(montos)).toContain(presente);
      expect(t, JSON.stringify(montos)).not.toContain("Total con IVA");
    }
  });
});
