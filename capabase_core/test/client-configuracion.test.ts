/**
 * RF-38 · SDK de configuración (C1 a C3). `fetch` simulado: sin red ni base real. Datos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "../src/client";

const respuesta = (cuerpo: unknown = {}, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });

function simular(cantidad: number) {
  const fn = vi.fn();
  for (let i = 0; i < cantidad; i++) fn.mockResolvedValueOnce(respuesta({}));
  vi.stubGlobal("fetch", fn);
  return fn;
}

const metodo = (init: { method?: string } | undefined) => init?.method ?? "GET";

afterEach(() => vi.unstubAllGlobals());

describe("RF-38 · SDK de configuración", () => {
  it("C1 · sesiones y contraseña", async () => {
    const fn = simular(5);
    await api.changePassword("clave-actual-1", "clave-nueva-1");
    await api.resendVerification();
    await api.sessions();
    await api.closeSession("s2");
    await api.closeOtherSessions();
    expect(fn).toHaveBeenCalledTimes(5);
    const llamadas = fn.mock.calls.map(([url, init]) => [url, metodo(init)]);
    expect(llamadas).toEqual([
      ["/api/auth/password", "POST"],
      ["/api/auth/verify/resend", "POST"],
      ["/api/auth/sessions", "GET"],
      ["/api/auth/sessions/s2", "DELETE"],
      ["/api/auth/sessions/close-others", "POST"],
    ]);
    expect(JSON.parse(fn.mock.calls[0][1].body)).toEqual({ current: "clave-actual-1", next: "clave-nueva-1" });
  });

  it("C2 · invitaciones y cuenta", async () => {
    const fn = simular(3);
    await api.resendInvitation("i1");
    await api.cancelInvitation("i1");
    await api.account();
    expect(fn).toHaveBeenCalledTimes(3);
    const llamadas = fn.mock.calls.map(([url, init]) => [url, metodo(init)]);
    expect(llamadas).toEqual([
      ["/api/team/invitations/i1/resend", "POST"],
      ["/api/team/invitations/i1", "DELETE"],
      ["/api/account", "GET"],
    ]);
  });

  it("C3 · facturación y preferencias", async () => {
    const fn = simular(4);
    const perfil = {
      razonSocial: "Empresa Prueba SpA",
      rut: "11.111.111-1",
      giro: "Servicios",
      direccion: "Calle Falsa 123",
      comuna: "Comuna Prueba",
      correoFacturacion: "facturas@ejemplo.cl",
    };
    await api.billingProfile();
    await api.saveBillingProfile(perfil);
    await api.notificationPreferences();
    await api.saveNotificationPreferences({ trabajo_listo: false });
    expect(fn).toHaveBeenCalledTimes(4);
    const llamadas = fn.mock.calls.map(([url, init]) => [url, metodo(init)]);
    expect(llamadas).toEqual([
      ["/api/account/billing-profile", "GET"],
      ["/api/account/billing-profile", "PUT"],
      ["/api/notifications/preferences", "GET"],
      ["/api/notifications/preferences", "PUT"],
    ]);
    expect(JSON.parse(fn.mock.calls[1][1].body)).toEqual(perfil);
    expect(JSON.parse(fn.mock.calls[3][1].body)).toEqual({ correo: { trabajo_listo: false } });
  });
});
