/**
 * #63 RF-23 · Mercado Pago: fecha del rechazo, devolución y contracargo, cancelación hecha por el cliente y cierre sin
 * llamar al proveedor. Datos inventados (RO-86). Nada de red: `fetch` es un doble y la base un MemoryStore.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { POR_CONFIRMAR_MP, mercadoPagoFromEnv } from "../src/cobro/mercadopago";
import { cobros } from "../src/cobro/morosidad";
import type { EventoCobro, NotificacionCobro, ProveedorCobro } from "../src/cobro/proveedor";
import type { Pack, Suscripcion } from "../src/types";

type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;

const BASE = "https://mp.prueba.test";
const SECRETO = "secreto-falso-de-prueba";
const FIN = "2027-01-10T12:00:00.000Z";
const ENV = { MP_ACCESS_TOKEN: "token-de-prueba", MP_WEBHOOK_SECRET: SECRETO, MP_API_URL: BASE, CAPABASE_APP_URL: "https://app.prueba.test" };
const SUS: Suscripcion = { id: "sus_org_prueba", orgId: "org_prueba", planId: "inicial", estado: "activa", pruebaHasta: "2026-12-30T00:00:00.000Z", periodoInicio: "2026-12-10T12:00:00.000Z", periodoFin: FIN };

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

const adaptador = (): ProveedorCobro => mercadoPagoFromEnv(ENV)!;

/** Doble de `fetch`: responde por «ruta» (sin la base); lo que no está responde 404. Anota cada llamada */
function simular(rutas: Record<string, unknown>) {
  const llamadas: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: unknown, init: RequestInit = {}) => {
      const ruta = String(entrada).slice(BASE.length);
      const clave = `${(init.method ?? "GET").toUpperCase()} ${ruta}`;
      llamadas.push(clave);
      return clave in rutas ? new Response(JSON.stringify(rutas[clave]), { status: 200, headers: { "content-type": "application/json" } }) : new Response("{}", { status: 404 });
    }),
  );
  return llamadas;
}

function notificacion(dataId: string, tipo: string): NotificacionCobro {
  const ts = Math.floor(Date.now() / 1000);
  const v1 = createHmac("sha256", SECRETO).update(`id:${dataId.toLowerCase()};request-id:req-1;ts:${ts};`).digest("hex");
  return { cabeceras: { "x-signature": `ts=${ts},v1=${v1}`, "x-request-id": "req-1" }, query: { "data.id": dataId, type: tipo }, cuerpo: "{}" };
}

const pre = (id: string, status: string) => ({ id, status, external_reference: "org_prueba" });
const PRE_1 = "GET /preapproval/pre-1";
const BUSQUEDA = "GET /preapproval/search?external_reference=org_prueba";
const busquedaCobros = (id: string) => `GET ${POR_CONFIRMAR_MP.busquedaCobros.replace("{id}", id)}`;
const cuota = (id: string, estadoPago: string, extra: Reg = {}) => ({
  id,
  preapproval_id: "pre-1",
  status: "processed",
  transaction_amount: 49000,
  debit_date: "2026-12-10T11:00:00.000-03:00",
  payment: { id: 1, status: estadoPago },
  ...extra,
});
const conCuotas = (...cuotas: Reg[]) => ({ [BUSQUEDA]: { results: [pre("pre-1", "authorized")] }, [busquedaCobros("pre-1")]: { results: cuotas }, [PRE_1]: pre("pre-1", "authorized") });
const porId = (l: EventoCobro[]) => [...l].sort((a, b) => String(a.idExterno).localeCompare(String(b.idExterno)));

const rechazado = { tipo: "pago_rechazado", orgId: "org_prueba", idExterno: "C-7:rechazado", motivo: "Mercado Pago rechazó el cobro", fecha: "2026-12-10", suscripcionExterna: "pre-1" };
const devuelto = (id: string) => ({ tipo: "pago_rechazado", orgId: "org_prueba", idExterno: `${id}:devuelto`, motivo: "el pago fue devuelto o desconocido", fecha: "2026-12-10", devuelto: true, monto: "49000", suscripcionExterna: "pre-1" });

const dirs: string[] = [];
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("#63 RF-23 · Mercado Pago", () => {
  it("C4 · rechazo, devolución y contracargo con su fecha", async () => {
    const c5 = cuota("C-5", "refunded");
    simular({ ...conCuotas(cuota("C-7", "rejected"), c5, cuota("C-6", "charged_back")), [`GET ${POR_CONFIRMAR_MP.consultaCobro.replace("{id}", "C-5")}`]: c5 });
    expect(porId(await adaptador().sincronizar(SUS))).toEqual([devuelto("C-5"), devuelto("C-6"), rechazado]);
    expect(await adaptador().procesarNotificacion(notificacion("C-5", "subscription_authorized_payment"))).toEqual([devuelto("C-5")]);
    const tabla = JSON.stringify(POR_CONFIRMAR_MP);
    expect(tabla).toContain('"refunded"');
    expect(tabla).toContain('"charged_back"');
  });

  it("C4 · la fecha del rechazo es el día en Santiago y sin fecha válida o importe legible no se inventan", async () => {
    simular(
      conCuotas(
        cuota("C-1", "rejected", { debit_date: "2026-12-10T01:00:00.000Z" }),
        cuota("C-2", "rejected", { debit_date: undefined, date_created: "2026-12-08T15:00:00.000Z" }),
        cuota("C-3", "rejected", { debit_date: undefined }),
        cuota("C-4", "refunded", { transaction_amount: "no legible" }),
      ),
    );
    const [c1, c2, c3, c4] = porId(await adaptador().sincronizar(SUS)) as Reg[];
    expect(c1).toMatchObject({ idExterno: "C-1:rechazado", fecha: "2026-12-09" });
    expect(c2).toMatchObject({ idExterno: "C-2:rechazado", fecha: "2026-12-08" });
    expect(c3.idExterno).toBe("C-3:rechazado");
    expect(Object.keys(c3)).not.toContain("fecha");
    expect(c4).toMatchObject({ idExterno: "C-4:devuelto", devuelto: true, fecha: "2026-12-10" });
    expect(Object.keys(c4)).not.toContain("monto");
  });

  it("C10 · la cancelación dice qué suscripción se canceló", async () => {
    simular({ [PRE_1]: pre("pre-1", "cancelled") });
    expect(await adaptador().procesarNotificacion(notificacion("pre-1", "subscription_preapproval"))).toEqual([
      { tipo: "suscripcion_cancelada", orgId: "org_prueba", idExterno: "pre-1:cancelada", suscripcionExterna: "pre-1" },
    ]);
  });

  it("C15 · la tarea cierra la cuenta cuya suscripción ya canceló el cliente", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.parse("2026-12-15T12:00:00.000Z"));
    for (const [k, v] of Object.entries(ENV)) vi.stubEnv(k, v);
    vi.stubEnv("CAPABASE_COBRO", "mercadopago");
    const llamadas = simular({});
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-mp-cierre-"));
    dirs.push(dir);
    const store = new MemoryStore();
    // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
    for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
      await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
    const correo = { proveedor: "brevo", enviar: async () => undefined } as unknown as Correo;
    const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, cobro: adaptador() } as never);
    await app.whenReady();
    await store.collection<Ent>("orgs").insert({ id: "org_prueba", name: "Empresa Prueba", packId: "demo", settings: {}, createdAt: "2026-12-01T12:00:00.000Z" });
    await store.collection<Ent>("users").insert({ id: "usr_admin", orgId: "org_prueba", email: "admin@prueba.test", name: "Ana Prueba", role: "admin", passwordHash: "x", createdAt: "2026-12-01T12:00:00.000Z" });
    const subs = store.paraEmpresa("org_prueba").collection<Ent>("suscripciones");
    await subs.insert({ ...SUS, proveedor: "mercadopago", suscripcionExterna: "pre-1", suscripcionExternaCancelada: "pre-1", cancelarAlFinal: true } as unknown as Ent);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.setSystemTime(Date.parse(FIN));
    const resumen = await cobros({ store: app.store, suscripciones: (app as any).suscripciones, avisos: app.avisos, cobro: app.cobro }, new Date(FIN));
    expect(llamadas).toEqual([]);
    expect(resumen).toMatchObject({ cerradas: 1, errores: 0 });
    expect((await subs.find())[0]).toMatchObject({ estado: "suspendida", suspendidaPor: "cancelacion" });
    expect((await store.paraEmpresa("org_prueba").collection<Ent>("avisos").find()).filter((a) => a.evento === "cuenta_suspendida")).toHaveLength(2);
  });

  it("C16 · sincronizar recupera la cancelación de la suscripción pagada", async () => {
    const rutas = (status: string) => ({
      [BUSQUEDA]: { results: [pre("pre-1", status), pre("pre-abandonada", "cancelled")] },
      [busquedaCobros("pre-1")]: { results: [] },
      [busquedaCobros("pre-abandonada")]: { results: [] },
    });
    const pagada = { ...SUS, suscripcionExterna: "pre-1" };
    simular(rutas("cancelled"));
    expect(await adaptador().sincronizar(pagada)).toEqual([{ tipo: "suscripcion_cancelada", orgId: "org_prueba", idExterno: "pre-1:cancelada", suscripcionExterna: "pre-1" }]);
    expect(await adaptador().sincronizar(SUS)).toEqual([]);
    simular(rutas("authorized"));
    expect(await adaptador().sincronizar(pagada)).toEqual([]);
  });
});
