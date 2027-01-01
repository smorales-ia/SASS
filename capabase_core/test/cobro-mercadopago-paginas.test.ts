/**
 * #91 · Mercado Pago: la suscripción de cada rechazo y devolución, y `sincronizar` por todas las páginas. Datos inventados
 * (RO-86). Nada de red: `fetch` es un doble.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import { POR_CONFIRMAR_MP, mercadoPagoFromEnv } from "../src/cobro/mercadopago";
import type { NotificacionCobro, ProveedorCobro } from "../src/cobro/proveedor";
import type { Suscripcion } from "../src/types";

type Reg = Record<string, any>;

const BASE = "https://mp.prueba.test";
const SECRETO = "secreto-falso-de-prueba";
const ENV = { MP_ACCESS_TOKEN: "token-de-prueba", MP_WEBHOOK_SECRET: SECRETO, MP_API_URL: BASE, CAPABASE_APP_URL: "https://app.prueba.test" };
const SUS: Suscripcion = { id: "sus_org_prueba", orgId: "org_prueba", planId: "inicial", estado: "activa", pruebaHasta: "2026-12-30T00:00:00.000Z", periodoInicio: "2026-12-10T12:00:00.000Z", periodoFin: "2027-01-10T12:00:00.000Z" };
const BUSQUEDA = "/preapproval/search?external_reference=org_prueba";
const busquedaCobros = (id: string) => POR_CONFIRMAR_MP.busquedaCobros.replace("{id}", id);

const adaptador = (): ProveedorCobro => mercadoPagoFromEnv(ENV)!;

/** Doble de `fetch`: `responder` recibe la ruta sin la base; `undefined` responde 404. Anota cada ruta pedida */
function simular(responder: (ruta: string) => unknown) {
  const rutas: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: unknown) => {
      const ruta = String(entrada).slice(BASE.length);
      rutas.push(ruta);
      const r = responder(ruta);
      return r === undefined ? new Response("{}", { status: 404 }) : new Response(JSON.stringify(r), { status: 200, headers: { "content-type": "application/json" } });
    }),
  );
  return rutas;
}
const tabla = (rutas: Record<string, unknown>) => (ruta: string) => rutas[ruta];

function notificacion(dataId: string, tipo: string): NotificacionCobro {
  const ts = Math.floor(Date.now() / 1000);
  const v1 = createHmac("sha256", SECRETO).update(`id:${dataId.toLowerCase()};request-id:req-1;ts:${ts};`).digest("hex");
  return { cabeceras: { "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": "req-1" }, query: { "data.id": dataId, type: tipo }, cuerpo: "{}" };
}

const pre = (id: string) => ({ id, status: "authorized", external_reference: "org_prueba" });
const cuota = (id: string, estadoPago: string, preId = "pre-1") => ({
  id,
  preapproval_id: preId,
  status: "processed",
  transaction_amount: 49000,
  debit_date: "2026-12-10T11:00:00.000-03:00",
  payment: { id: 1, status: estadoPago },
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("#91 · Mercado Pago", () => {
  it("C14 · el rechazo y la devolución dicen su suscripción", async () => {
    simular(
      tabla({
        [BUSQUEDA]: { results: [pre("pre-1")] },
        [busquedaCobros("pre-1")]: { results: [cuota("C-7", "rejected"), cuota("C-5", "refunded")] },
        [POR_CONFIRMAR_MP.consultaCobro.replace("{id}", "C-7")]: cuota("C-7", "rejected"),
        "/preapproval/pre-1": pre("pre-1"),
      }),
    );
    const sincronizados = (await adaptador().sincronizar(SUS)) as Reg[];
    const notificados = (await adaptador().procesarNotificacion(notificacion("C-7", "subscription_authorized_payment"))) as Reg[];

    expect(sincronizados.map((e) => [e.tipo, e.idExterno, e.suscripcionExterna]).sort()).toEqual([
      ["pago_rechazado", "C-5:devuelto", "pre-1"],
      ["pago_rechazado", "C-7:rechazado", "pre-1"],
    ]);
    expect(notificados.map((e) => [e.tipo, e.idExterno, e.suscripcionExterna])).toEqual([["pago_rechazado", "C-7:rechazado", "pre-1"]]);
  });

  it("C16 · sincronizar recorre todas las páginas", async () => {
    const pagina = (results: unknown[], offset: number) => ({ results, paging: { total: 2, offset, limit: 1 } });
    const rutas = simular(
      tabla({
        [BUSQUEDA]: pagina([pre("pre-1")], 0),
        [`${BUSQUEDA}&offset=1`]: pagina([pre("pre-2")], 1),
        [busquedaCobros("pre-1")]: pagina([cuota("C-1", "approved")], 0),
        [`${busquedaCobros("pre-1")}&offset=1`]: pagina([cuota("C-2", "approved")], 1),
        [busquedaCobros("pre-2")]: { results: [cuota("C-3", "approved", "pre-2")] },
      }),
    );
    const eventos = (await adaptador().sincronizar(SUS)) as Reg[];

    expect(eventos).toHaveLength(3);
    expect(eventos.map((e) => [e.tipo, e.idExterno]).sort()).toEqual([
      ["pago_confirmado", "C-1"],
      ["pago_confirmado", "C-2"],
      ["pago_confirmado", "C-3"],
    ]);
    for (const base of [BUSQUEDA, busquedaCobros("pre-1"), busquedaCobros("pre-2")]) {
      const pedidas = rutas.filter((r) => r === base || r.startsWith(`${base}&`));
      expect(pedidas[0], base).toBe(base);
    }
    const json = JSON.stringify(POR_CONFIRMAR_MP);
    expect(json).toContain('"offset"');
    expect(json).toContain('"paging"');
  });

  it("C17 · la paginación se corta en 50 páginas y lo avisa en el log", async () => {
    let paginas = 0;
    const rutas = simular((ruta) => {
      if (ruta.startsWith(BUSQUEDA)) return { results: [pre(`pre-${++paginas}`)], paging: { total: 1000, offset: paginas - 1, limit: 1 } };
      return { results: [] };
    });
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    await adaptador().sincronizar(SUS);

    expect(rutas.filter((r) => r.startsWith(BUSQUEDA))).toHaveLength(50);
    expect(aviso).toHaveBeenCalledTimes(1);
    expect(aviso.mock.calls[0].join(" ")).toContain("50 páginas");
  });
});
