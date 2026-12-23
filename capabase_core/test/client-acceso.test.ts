/**
 * RF-36 · SDK de acceso (C1 a C4 y C6). `fetch` simulado: sin red ni base real. Datos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../src/client";

const respuesta = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });

function simular(...respuestas: Response[]) {
  const fn = vi.fn();
  for (const r of respuestas) fn.mockResolvedValueOnce(r);
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("RF-36 · SDK de acceso", () => {
  it("C1 · verificar y reenviar", async () => {
    const fn = simular(respuesta({ ok: true }), respuesta({ ok: true }));
    const a = await api.verifyEmail("tok-ok");
    const b = await api.resendVerification();
    expect(fn).toHaveBeenCalledTimes(2);
    const [url1, init1] = fn.mock.calls[0];
    const [url2, init2] = fn.mock.calls[1];
    expect(url1).toBe("/api/auth/verify");
    expect(init1.method).toBe("POST");
    expect(JSON.parse(init1.body)).toEqual({ token: "tok-ok" });
    expect(init1.credentials).toBe("same-origin");
    expect(url2).toBe("/api/auth/verify/resend");
    expect(init2.method).toBe("POST");
    expect(init2.credentials).toBe("same-origin");
    expect(a).toEqual({ ok: true });
    expect(b).toEqual({ ok: true });
  });

  it("C2 · pedir enlace y restablecer", async () => {
    const servidor = { ok: true, mensaje: "Si el correo está registrado, te enviamos un enlace." };
    const fn = simular(respuesta(servidor), respuesta({ ok: true }));
    const a = await api.forgotPassword("ana@prueba.test");
    await api.resetPassword("tok-reset", "clave-prueba-1");
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn.mock.calls[0][0]).toBe("/api/auth/forgot");
    expect(fn.mock.calls[0][1].method).toBe("POST");
    expect(JSON.parse(fn.mock.calls[0][1].body)).toEqual({ email: "ana@prueba.test" });
    expect(fn.mock.calls[1][0]).toBe("/api/auth/reset");
    expect(fn.mock.calls[1][1].method).toBe("POST");
    expect(JSON.parse(fn.mock.calls[1][1].body)).toEqual({ token: "tok-reset", password: "clave-prueba-1" });
    expect(a).toEqual(servidor);
  });

  it("C3 · leer y aceptar invitación", async () => {
    const datos = { empresa: "Empresa Prueba", invitador: "Ana Prueba", rol: "editor", email: "beto@prueba.test" };
    const sesion = { user: { id: "u1", name: "Beto Prueba" }, org: { id: "o1", name: "Empresa Prueba" } };
    const fn = simular(respuesta(datos), respuesta(sesion, 201));
    const a = await api.invitation("a/b+c");
    const b = await api.acceptInvitation("a/b+c", { name: "Beto Prueba", password: "clave-prueba-2" });
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn.mock.calls[0][0]).toBe("/api/auth/invitation/a%2Fb%2Bc");
    expect(fn.mock.calls[0][1].method ?? "GET").toBe("GET");
    expect(fn.mock.calls[1][0]).toBe("/api/auth/invitation/a%2Fb%2Bc/accept");
    expect(fn.mock.calls[1][1].method).toBe("POST");
    expect(JSON.parse(fn.mock.calls[1][1].body)).toEqual({ name: "Beto Prueba", password: "clave-prueba-2" });
    expect(a).toEqual(datos);
    expect(b).toEqual(sesion);
  });

  it("C4 · 410 llega como ApiError", async () => {
    const msg = "Este enlace venció o ya se usó. Pide un enlace nuevo.";
    simular(respuesta({ error: msg }, 410));
    const err = await api.resetPassword("tok-reset", "clave-prueba-1").then(
      () => null,
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(410);
    expect((err as ApiError).message).toBe(msg);
  });

  it("C6 · días de prueba desde GET plans", async () => {
    const casos: Array<[unknown, number]> = [
      [{ items: [], diasPrueba: 14 }, 14],
      [{ items: [] }, 0],
      [{ items: [], diasPrueba: 0 }, 0],
      [{ items: [], diasPrueba: -3 }, 0],
      [{ items: [], diasPrueba: "14" }, 0],
    ];
    for (const [cuerpo, esperado] of casos) {
      const fn = simular(respuesta(cuerpo));
      const dias = await api.trialDays();
      expect(fn, JSON.stringify(cuerpo)).toHaveBeenCalledTimes(1);
      expect(fn.mock.calls[0][0]).toBe("/api/plans");
      expect(fn.mock.calls[0][1].method ?? "GET").toBe("GET");
      expect(fn.mock.calls[0][1].credentials).toBe("same-origin");
      expect(dias, JSON.stringify(cuerpo)).toBe(esperado);
    }

    simular(respuesta({ error: "Algo no salió bien. Inténtalo de nuevo en unos segundos." }, 500));
    const err = await api.trialDays().then(
      () => null,
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(500);
  });
});

describe("RF-51 · SDK del segundo factor", () => {
  it("C25 · SDK del segundo factor", async () => {
    const fn = simular(...Array.from({ length: 6 }, () => respuesta({ ok: true })));
    const sdk = api as unknown as Record<string, (...a: string[]) => Promise<unknown>>;
    await sdk.loginTotp("ch_1", "123456");
    await sdk.totpSetup();
    await sdk.totpEnable("123456");
    await sdk.totpDisable("654321");
    await sdk.totpBackupCodes("111111");
    await sdk.removeMemberTotp("usr_1");
    const pedidos = fn.mock.calls.map(([url, init]) => [init.method, url, init.body ? JSON.parse(init.body) : undefined]);
    expect(pedidos).toEqual([
      ["POST", "/api/auth/login/totp", { challenge: "ch_1", code: "123456" }],
      ["POST", "/api/auth/totp/setup", undefined],
      ["POST", "/api/auth/totp/enable", { code: "123456" }],
      ["POST", "/api/auth/totp/disable", { code: "654321" }],
      ["POST", "/api/auth/totp/backup-codes", { code: "111111" }],
      ["DELETE", "/api/team/usr_1/totp", undefined],
    ]);
  });
});
