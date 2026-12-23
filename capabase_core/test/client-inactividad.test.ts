/**
 * RF-52 · el SDK avisa el motivo del 401 (C10). `fetch` y `window` simulados: sin red. Datos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../src/client";

const INACTIVA = "Tu sesión se cerró por inactividad.";
const TERMINO = "Tu sesión terminó. Vuelve a entrar.";

function simular(cuerpo: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(JSON.stringify(cuerpo), { status: 401, headers: { "Content-Type": "application/json" } })),
  );
}

/** `window` simulado; devuelve los `detail.code` de cada `capabase:unauthorized` emitido */
function escuchar() {
  const ventana = new EventTarget();
  const codigos: unknown[] = [];
  ventana.addEventListener("capabase:unauthorized", (e) => codigos.push((e as CustomEvent<{ code?: string } | null>).detail?.code));
  vi.stubGlobal("window", ventana);
  return codigos;
}

const fallo = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: unknown) => e as ApiError,
  );

afterEach(() => vi.unstubAllGlobals());

describe("RF-52 · cierre por inactividad en el SDK", () => {
  it("C10 · el evento lleva el código", async () => {
    let codigos = escuchar();
    simular({ error: INACTIVA, code: "sesion_inactiva" });
    const e = await fallo(api.me());
    expect(e).toBeInstanceOf(ApiError);
    expect(e).toMatchObject({ status: 401, message: INACTIVA, code: "sesion_inactiva" });
    expect(codigos).toEqual(["sesion_inactiva"]);

    codigos = escuchar();
    simular({ error: TERMINO });
    await fallo(api.account());
    expect(codigos).toEqual([undefined]);

    codigos = escuchar();
    simular({ error: "El correo o la contraseña no coinciden" });
    expect(await fallo(api.login("ana@prueba.test", "clave-prueba-1"))).toMatchObject({ status: 401 });
    expect(codigos).toEqual([]);
  });
});
