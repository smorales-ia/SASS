/**
 * RF-40 · SDK de los avisos de la app (C4). `fetch` simulado: sin red ni base real. Datos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { ApiError, api } from "../src/client";

const respuesta = (cuerpo: unknown = {}, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });

const metodo = (init: { method?: string } | undefined) => init?.method ?? "GET";

afterEach(() => vi.unstubAllGlobals());

describe("RF-40 · SDK de avisos", () => {
  it("C4 · métodos de avisos del SDK", async () => {
    const fn = vi.fn();
    fn.mockResolvedValueOnce(respuesta({ items: [], unread: 0 }));
    fn.mockResolvedValueOnce(respuesta({ ok: true }));
    fn.mockResolvedValueOnce(respuesta({ ok: true }));
    vi.stubGlobal("fetch", fn);

    const lista = await api.notifications();
    await api.readNotification("a/1");
    await api.readAllNotifications();

    expect(lista).toEqual({ items: [], unread: 0 });
    expect(fn).toHaveBeenCalledTimes(3);
    const llamadas = fn.mock.calls as unknown as [string, RequestInit][];
    expect(llamadas.map(([url, init]) => `${metodo(init)} ${url}`)).toEqual([
      "GET /api/notifications",
      "POST /api/notifications/a%2F1/read",
      "POST /api/notifications/read-all",
    ]);
    for (const [, init] of llamadas) expect(init.credentials).toBe("same-origin");

    const prohibido = vi.fn(async () => respuesta({ error: "Tu rol no permite esta acción" }, 403));
    vi.stubGlobal("fetch", prohibido);
    const error = await api.readAllNotifications().then(
      () => null,
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(403);
    expect((error as ApiError).message).toBe("Tu rol no permite esta acción");

    const texto = readFileSync(path.resolve(__dirname, "../src/client.ts"), "utf8");
    for (const ruta of ['"/notifications"', '"/notifications/read-all"', '"/account"', '"/auth/verify/resend"']) {
      expect(texto.split(ruta).length - 1, `${ruta} aparece una sola vez en client.ts`).toBe(1);
    }
  });
});
