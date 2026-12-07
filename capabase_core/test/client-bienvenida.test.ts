/**
 * RF-37 · SDK de bienvenida (C1 a C3). `fetch` simulado: sin red ni base real. Datos inventados.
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

describe("RF-37 · SDK de bienvenida", () => {
  it("C1 · onboarding hace GET /api/onboarding", async () => {
    const estado = { pasos: [{ id: "empresa", hecho: true, omitible: false }], oculta: false };
    const fn = simular(respuesta(estado));
    const r = await api.onboarding();
    expect(fn).toHaveBeenCalledTimes(1);
    const [url, init] = fn.mock.calls[0];
    expect(url).toBe("/api/onboarding");
    expect(init?.method ?? "GET").toBe("GET");
    expect(r).toEqual(estado);
  });

  it("C2 · skip, hide y sample-job", async () => {
    const fn = simular(
      respuesta({ pasos: [], oculta: false }),
      respuesta({ pasos: [], oculta: true }),
      respuesta({ id: "job_1" }),
    );
    await api.skipOnboardingStep("equipo");
    await api.hideOnboarding();
    const muestra = await api.createSampleJob();
    expect(fn).toHaveBeenCalledTimes(3);
    expect(fn.mock.calls[0][0]).toBe("/api/onboarding/skip");
    expect(fn.mock.calls[0][1].method).toBe("POST");
    expect(JSON.parse(fn.mock.calls[0][1].body)).toEqual({ paso: "equipo" });
    expect(fn.mock.calls[1][0]).toBe("/api/onboarding/hide");
    expect(fn.mock.calls[1][1].method).toBe("POST");
    expect(fn.mock.calls[2][0]).toBe("/api/onboarding/sample-job");
    expect(fn.mock.calls[2][1].method).toBe("POST");
    expect(muestra).toEqual({ id: "job_1" });
  });

  it("C3 · el 404 llega como ApiError", async () => {
    simular(respuesta({ error: "Este producto no tiene documentos de muestra" }, 404));
    const e = await api.createSampleJob().then(
      () => null,
      (x: unknown) => x,
    );
    expect(e).toBeInstanceOf(ApiError);
    expect((e as ApiError).status).toBe(404);
    expect((e as ApiError).message).toBe("Este producto no tiene documentos de muestra");
  });
});
