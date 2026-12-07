/**
 * RF-41 · SDK de la consola del operador, `api.plataforma` (C2 a C6). `fetch` simulado: sin red ni base real.
 * Datos inventados.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../src/client";

const respuesta = (cuerpo: unknown = {}, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });

const metodo = (init: { method?: string } | undefined) => init?.method ?? "GET";

type Llamada = [string, RequestInit];
const llamadasDe = (fn: { mock: { calls: unknown[][] } }) => fn.mock.calls as unknown as Llamada[];
const resumen = (fn: { mock: { calls: unknown[][] } }) => llamadasDe(fn).map(([url, init]) => `${metodo(init)} ${url}`);

const plan = {
  id: "basico",
  nombre: "Básico",
  descripcion: "Plan de prueba",
  precioMensual: "",
  limites: { trabajosMes: 30, miembros: 3 },
  visible: true,
  orden: 1,
};

afterEach(() => vi.unstubAllGlobals());

describe("RF-41 · SDK de la consola del operador", () => {
  it("C2 · lecturas de la consola", async () => {
    const fn = vi.fn(async () => respuesta({ nombre: "Olga Prueba", email: "olga@prueba.test" }));
    vi.stubGlobal("fetch", fn);
    const p = api.plataforma;

    const yo = await p.me();
    await p.summary();
    await p.orgs({ q: "prueba", estado: "activa", plan: "" });
    await p.org("org_1");
    await p.plans();
    await p.payments({ estado: "pagado", periodo: "2026-11" });
    await p.notifications({ estado: "fallido" });
    await p.audit();
    await p.operators();

    expect(fn).toHaveBeenCalledTimes(9);
    expect(resumen(fn)).toEqual([
      "GET /api/plataforma/me",
      "GET /api/plataforma/summary",
      "GET /api/plataforma/orgs?q=prueba&estado=activa",
      "GET /api/plataforma/orgs/org_1",
      "GET /api/plataforma/plans",
      "GET /api/plataforma/payments?estado=pagado&periodo=2026-11",
      "GET /api/plataforma/notifications?estado=fallido",
      "GET /api/plataforma/audit",
      "GET /api/plataforma/operators",
    ]);
    for (const [, init] of llamadasDe(fn)) expect(init.credentials).toBe("same-origin");
    expect(yo).toEqual({ nombre: "Olga Prueba", email: "olga@prueba.test" });

    fn.mockClear();
    await p.orgs();
    expect(resumen(fn)).toEqual(["GET /api/plataforma/orgs"]);
  });

  it("C2 · las listas resuelven con el arreglo items", async () => {
    const items = [{ id: "org_1" }];
    vi.stubGlobal("fetch", vi.fn(async () => respuesta({ items })));
    const p = api.plataforma;
    expect(await p.orgs()).toEqual(items);
    expect(await p.plans()).toEqual(items);
    expect(await p.payments()).toEqual(items);
    expect(await p.notifications()).toEqual(items);
    expect(await p.audit()).toEqual(items);
    expect(await p.operators()).toEqual(items);
  });

  it("C3 · alta y entrada del operador", async () => {
    const fn = vi.fn(async (url: string) => (url.endsWith("/auth/login") ? respuesta({ challenge: "ch_1" }) : respuesta({ ok: true })));
    vi.stubGlobal("fetch", fn);
    const p = api.plataforma;

    await p.setupInfo("tok_alta");
    await p.completeSetup("tok_alta", { name: "Olga Prueba", password: "clave-prueba-1", code: "123456" });
    const login = await p.login("olga@prueba.test", "clave-prueba-1");
    await p.verifyCode("ch_1", "123456");
    await p.logout();

    expect(fn).toHaveBeenCalledTimes(5);
    expect(resumen(fn)).toEqual([
      "GET /api/plataforma/auth/setup/tok_alta",
      "POST /api/plataforma/auth/setup/tok_alta",
      "POST /api/plataforma/auth/login",
      "POST /api/plataforma/auth/totp",
      "POST /api/plataforma/auth/logout",
    ]);
    const llamadas = llamadasDe(fn);
    expect(JSON.parse(String(llamadas[1][1].body))).toEqual({ name: "Olga Prueba", password: "clave-prueba-1", code: "123456" });
    expect(JSON.parse(String(llamadas[2][1].body))).toEqual({ email: "olga@prueba.test", password: "clave-prueba-1" });
    expect(JSON.parse(String(llamadas[3][1].body))).toEqual({ challenge: "ch_1", code: "123456" });
    for (const [, init] of llamadas) expect(init.credentials).toBe("same-origin");
    expect(login).toEqual({ challenge: "ch_1" });
  });

  it("C4 · acciones sobre una empresa", async () => {
    const fn = vi.fn(async () => respuesta({ ok: true }));
    vi.stubGlobal("fetch", fn);
    const p = api.plataforma;
    const pago = { monto: "49000", fecha: "2026-12-01", medio: "transferencia", periodo: "2026-12", motivo: "Pago recibido" };

    await p.orgAction("org_1", "suspend", { motivo: "Pidió la baja" });
    await p.orgAction("org_1", "change-plan", { planId: "basico", motivo: "Ajuste" });
    await p.orgAction("org_1", "extend-trial", { dias: 7, motivo: "Demo larga" });
    await p.orgAction("org_1", "payments", pago);
    await p.impersonate("org_1", "Revisión");

    expect(fn).toHaveBeenCalledTimes(5);
    expect(resumen(fn)).toEqual([
      "POST /api/plataforma/orgs/org_1/suspend",
      "POST /api/plataforma/orgs/org_1/change-plan",
      "POST /api/plataforma/orgs/org_1/extend-trial",
      "POST /api/plataforma/orgs/org_1/payments",
      "POST /api/plataforma/orgs/org_1/impersonate",
    ]);
    const cuerpos = llamadasDe(fn).map(([, init]) => JSON.parse(String(init.body)));
    expect(cuerpos).toEqual([
      { motivo: "Pidió la baja" },
      { planId: "basico", motivo: "Ajuste" },
      { dias: 7, motivo: "Demo larga" },
      pago,
      { motivo: "Revisión" },
    ]);
    expect(typeof cuerpos[2].dias).toBe("number");
    for (const [, init] of llamadasDe(fn)) expect(init.credentials).toBe("same-origin");
  });

  it("C5 · planes, cobros, avisos y operadores", async () => {
    const invitacion = { ok: true, email: "nuevo@prueba.test", enlace: "http://localhost/plataforma/alta?t=tok_invita" };
    const fn = vi.fn(async (url: string, init?: RequestInit) => (url === "/api/plataforma/operators" && metodo(init) === "POST" ? respuesta(invitacion) : respuesta({ ok: true })));
    vi.stubGlobal("fetch", fn);
    const p = api.plataforma;
    const archivo = new File(["%PDF-prueba"], "factura.pdf", { type: "application/pdf" });

    await p.createPlan(plan);
    await p.updatePlan("basico", { visible: false });
    await p.voidPayment("cob_1", "Duplicado");
    await p.uploadInvoice("cob_1", "100", archivo);
    await p.retryNotification("avi_1");
    const invitada = await p.inviteOperator("nuevo@prueba.test");
    await p.deactivateOperator("opr_2");

    expect(fn).toHaveBeenCalledTimes(7);
    expect(resumen(fn)).toEqual([
      "POST /api/plataforma/plans",
      "PATCH /api/plataforma/plans/basico",
      "PATCH /api/plataforma/payments/cob_1",
      "PUT /api/plataforma/payments/cob_1/invoice",
      "POST /api/plataforma/notifications/avi_1/retry",
      "POST /api/plataforma/operators",
      "DELETE /api/plataforma/operators/opr_2",
    ]);
    const llamadas = llamadasDe(fn);
    expect(JSON.parse(String(llamadas[0][1].body))).toEqual(plan);
    expect(JSON.parse(String(llamadas[1][1].body))).toEqual({ visible: false });
    expect(JSON.parse(String(llamadas[2][1].body))).toEqual({ estado: "anulado", motivo: "Duplicado" });

    const factura = llamadas[3][1];
    expect(factura.body).toBeInstanceOf(FormData);
    const form = factura.body as FormData;
    expect(form.get("folio")).toBe("100");
    expect(form.get("file")).toBeInstanceOf(File);
    expect((form.get("file") as File).name).toBe("factura.pdf");
    const cabeceras = new Headers(factura.headers);
    expect(cabeceras.get("content-type") ?? "").not.toContain("json");

    expect(JSON.parse(String(llamadas[5][1].body))).toEqual({ email: "nuevo@prueba.test" });
    expect(invitada).toEqual(invitacion);
    expect(invitada.enlace).toBe("http://localhost/plataforma/alta?t=tok_invita");
    for (const [, init] of llamadas) expect(init.credentials).toBe("same-origin");
  });

  it("C6 · errores tal como llegan e ids codificados", async () => {
    const fn = vi.fn(async (url: string) => {
      if (url === "/api/plataforma/me") return respuesta({ error: "Tu sesión terminó. Vuelve a entrar." }, 401);
      if (url === "/api/plataforma/orgs/org_1/suspend") return respuesta({ error: "Escribe el motivo de la acción" }, 400);
      return respuesta({ id: "a/b" });
    });
    vi.stubGlobal("fetch", fn);
    const p = api.plataforma;

    const e401 = await p.me().then(
      () => null,
      (e: unknown) => e,
    );
    expect(e401).toBeInstanceOf(ApiError);
    expect((e401 as ApiError).status).toBe(401);
    expect((e401 as ApiError).message).toBe("Tu sesión terminó. Vuelve a entrar.");

    const e400 = await p.orgAction("org_1", "suspend", { motivo: "" }).then(
      () => null,
      (e: unknown) => e,
    );
    expect(e400).toBeInstanceOf(ApiError);
    expect((e400 as ApiError).status).toBe(400);
    expect((e400 as ApiError).message).toBe("Escribe el motivo de la acción");

    fn.mockClear();
    await p.org("a/b");
    expect(llamadasDe(fn)[0][0]).toBe("/api/plataforma/orgs/a%2Fb");
  });
});
