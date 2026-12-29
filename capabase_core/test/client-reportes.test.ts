/**
 * Tarea 66 · bloque 6 · RF-74 · SDK de reportes (C15). `fetch` simulado: sin red ni base real. Datos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../src/client";

interface Reportes {
  exportJobs(q: { q?: string; stage?: string; selections?: Record<string, string>; archived?: boolean }): Promise<Blob>;
  monthlyReport(month?: string): Promise<unknown>;
}
const sdk = api as unknown as Reportes;

const json = (cuerpo: unknown = {}, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });

afterEach(() => vi.unstubAllGlobals());

describe("RF-74 · SDK", () => {
  it("C15 · SDK de reportes", async () => {
    const fn = vi.fn();
    fn.mockResolvedValueOnce(new Response("libro", { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" } }));
    fn.mockResolvedValueOnce(json({ month: "2027-02" }));
    fn.mockResolvedValueOnce(json({ month: "2027-03" }));
    vi.stubGlobal("fetch", fn);

    const blob = await sdk.exportJobs({ q: "ana", stage: "dos", selections: { grupos: "g1" }, archived: true });
    expect(blob).toBeInstanceOf(Blob);
    expect(await blob.text()).toBe("libro");
    expect(await sdk.monthlyReport("2027-02")).toEqual({ month: "2027-02" });
    await sdk.monthlyReport();

    expect(fn).toHaveBeenCalledTimes(3);
    const llamadas = fn.mock.calls as unknown as [string, RequestInit | undefined][];
    const [exportar, ...resto] = llamadas;
    const url = new URL(exportar[0], "http://localhost");
    expect(url.pathname).toBe("/api/jobs/export");
    expect([...url.searchParams].sort()).toEqual([["archived", "1"], ["q", "ana"], ["sel.grupos", "g1"], ["stage", "dos"]]);
    expect(exportar[1]?.method ?? "GET").toBe("GET");
    expect(resto.map(([u]) => u.replace(/\?$/, ""))).toEqual(["/api/reports/monthly?month=2027-02", "/api/reports/monthly"]);

    vi.stubGlobal("fetch", vi.fn(async () => json({ error: "Tu rol no permite esta acción" }, 403)));
    const error = await sdk.exportJobs({}).then(() => null, (e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(403);
    expect((error as ApiError).message).toBe("Tu rol no permite esta acción");
  });
});
