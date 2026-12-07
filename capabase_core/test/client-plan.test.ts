/**
 * RF-39 · SDK del plan y la facturación (C1 a C3). `fetch` simulado: sin red ni base real. Datos inventados.
 * Nombre del método de la factura (la spec no lo fija): `api.paymentInvoice(id)`.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../src/client";

const respuesta = (cuerpo: unknown = {}, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });

const metodo = (init: { method?: string } | undefined) => init?.method ?? "GET";

const cobro = { id: "cob_1", fecha: "2026-12-01", periodo: "2026-12", monto: "49000", estado: "pagado", folio: "F-100" };
const planProfesional = {
  id: "profesional",
  nombre: "Profesional",
  descripcion: "Plan de prueba",
  precioMensual: "49000",
  limites: { trabajosMes: 150, miembros: 10 },
  visible: true,
  orden: 3,
};

afterEach(() => vi.unstubAllGlobals());

describe("RF-39 · SDK del plan", () => {
  it("C1 · lecturas del plan", async () => {
    const fn = vi.fn(async (url: string) => {
      if (url === "/api/account/payments") return respuesta({ items: [cobro] });
      if (url === "/api/plans") return respuesta({ items: [planProfesional] });
      return respuesta({ estado: "activa" });
    });
    vi.stubGlobal("fetch", fn);

    const cuenta = await api.account();
    const planes = await api.plans();
    const cobros = await api.payments();
    const perfil = await api.billingProfile();

    expect(fn).toHaveBeenCalledTimes(4);
    expect(fn.mock.calls.map(([url]) => url)).toEqual([
      "/api/account",
      "/api/plans",
      "/api/account/payments",
      "/api/account/billing-profile",
    ]);
    for (const [, init] of fn.mock.calls as unknown as [string, RequestInit][]) {
      expect(metodo(init)).toBe("GET");
      expect(init.credentials).toBe("same-origin");
    }
    expect(cobros).toEqual([cobro]);
    expect(planes).toEqual([planProfesional]);
    expect(cuenta).toMatchObject({ estado: "activa" });
    expect(perfil).toMatchObject({ estado: "activa" });
  });

  it("C2 · mutaciones del plan", async () => {
    const fn = vi.fn();
    fn.mockResolvedValueOnce(respuesta({ tipo: "redirigir", url: "https://pago.ejemplo.cl/abc" }));
    fn.mockResolvedValueOnce(respuesta({ ok: true }));
    fn.mockResolvedValueOnce(respuesta({ ok: true }));
    fn.mockResolvedValueOnce(respuesta({ ok: true }));
    vi.stubGlobal("fetch", fn);

    const inicio = await api.subscribe("profesional");
    await api.changePlan("empresa");
    await api.cancelPlan();
    await api.resumePlan();

    expect(fn).toHaveBeenCalledTimes(4);
    expect(fn.mock.calls.map(([url, init]) => [url, metodo(init)])).toEqual([
      ["/api/account/subscribe", "POST"],
      ["/api/account/change-plan", "POST"],
      ["/api/account/cancel", "POST"],
      ["/api/account/resume", "POST"],
    ]);
    expect(JSON.parse(fn.mock.calls[0][1].body)).toEqual({ planId: "profesional" });
    expect(JSON.parse(fn.mock.calls[1][1].body)).toEqual({ planId: "empresa" });
    expect(inicio).toEqual({ tipo: "redirigir", url: "https://pago.ejemplo.cl/abc" });

    const manual = vi.fn().mockResolvedValueOnce(respuesta({ tipo: "instrucciones", texto: "Transferir a la cuenta de prueba 000" }));
    vi.stubGlobal("fetch", manual);
    expect(await api.subscribe("inicial")).toEqual({ tipo: "instrucciones", texto: "Transferir a la cuenta de prueba 000" });

    const mensaje = "Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(respuesta({ error: mensaje }, 409)));
    const error = await api.subscribe("profesional").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(409);
    expect((error as ApiError).message).toBe(mensaje);
  });

  it("C3 · factura de un cobro", async () => {
    const fn = vi.fn(async (url: string) => {
      if (url === "/api/account/payments/cob_1/invoice") {
        return new Response("%PDF-1.4 prueba", { status: 200, headers: { "Content-Type": "application/pdf" } });
      }
      return respuesta({ error: "El cobro no tiene factura" }, 404);
    });
    vi.stubGlobal("fetch", fn);

    const pdf = await api.paymentInvoice("cob_1");
    expect(pdf).toBeInstanceOf(Blob);
    expect(pdf.type).toBe("application/pdf");

    const error = await api.paymentInvoice("cob_2").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(404);
    expect((error as ApiError).message).toBe("El cobro no tiene factura");

    expect(fn.mock.calls.map(([url]) => url)).toEqual([
      "/api/account/payments/cob_1/invoice",
      "/api/account/payments/cob_2/invoice",
    ]);
  });
});
