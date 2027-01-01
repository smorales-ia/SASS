// @vitest-environment jsdom
/**
 * #91 · un cobro devuelto se lee «Devuelto» en el historial del cliente y en la consola. Sin red ni base. Datos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";

import { claseEstadoCobro } from "../componentes/plan/etiquetas";
import { HistorialDeCobros } from "../componentes/plan/historial-de-cobros";
import { etiquetaEstadoCobro } from "./insignias";
import { ListaCobros } from "./lista-cobros";

const nada = async () => {};
const texto = () => (document.body.textContent ?? "").replace(/\s+/g, " ");

afterEach(cleanup);

describe("#91 · cobro devuelto", () => {
  it("C19 · el historial del cliente muestra Devuelto", () => {
    const cobros: any = [{ id: "cob_1", fecha: "2026-12-10", periodo: "2026-12", monto: "49000", estado: "devuelto" }];
    render(<HistorialDeCobros cobros={cobros} onDescargarFactura={vi.fn(nada)} />);

    expect(texto()).toContain("Devuelto");
    const clases = claseEstadoCobro as Record<string, string>;
    expect(clases.devuelto).toBe(clases.rechazado);
  });

  it("C20 · la consola muestra Devuelto", () => {
    const cobro = (id: string, empresa: string, estado: string, proveedor: string) => ({ id, orgId: `org_${id}`, empresa, estado, proveedor, moneda: "CLP", monto: "49000", fecha: "2026-12-01", periodo: "2026-12" });
    const cobros: any = [cobro("cob_4", "Cuarta Prueba", "devuelto", "mercadopago"), cobro("cob_5", "Quinta Prueba", "pagado", "manual")];
    render(<ListaCobros cobros={cobros} hrefEmpresa={(id) => `/plataforma/empresas/${id}`} onRegistrarFactura={nada} onAnular={nada} />);

    const tabla = screen.getByRole("table");
    const fila = (nombre: string) => within(tabla).getByText(nombre).closest("tr") as HTMLElement;
    expect(fila("Cuarta Prueba").textContent).toContain("Devuelto");
    expect(within(fila("Cuarta Prueba")).queryByRole("button", { name: /Registrar factura|Anular/ })).toBeNull();
    // gemelo de presencia: un cobro manual pagado sí trae los dos botones
    expect(within(fila("Quinta Prueba")).getAllByRole("button", { name: /Registrar factura|Anular/ })).toHaveLength(2);
    expect(Object.keys(etiquetaEstadoCobro)).toContain("devuelto");
  });
});
