/**
 * #67 RF-44 · C11: la batería de RF-18 usa la moneda del arnés. Un adaptador falso que no manda montos y cobra en USD.
 * Datos inventados; sin red (el `fetch` es el simulador del arnés) y con MemoryStore.
 */
import { afterEach, describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { casosContrato, type ArnesContrato } from "../src/cobro/contrato.test-kit";
import type { EventoCobro, NotificacionCobro, ProveedorCobro } from "../src/cobro/proveedor";
import { HttpError } from "../src/util/misc";
import type { Org, Pack, Plan, Suscripcion } from "../src/types";

type Ent = { id: string } & Record<string, any>;
type Arnes = ArnesContrato & { moneda?: "CLP" | "USD" };

const BASE = "https://proveedor.prueba.test";
const SECRETO = "secreto-inventado";
const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};
const EMPRESA = { id: "org_arnes", name: "Empresa Prueba", packId: "demo", settings: { language: "es", defaultFormat: "docx", defaultLevel: "equilibrado", notifyByEmail: false, retentionDays: 90 }, createdAt: "2026-12-01T12:00:00.000Z" } as unknown as Org;
const PLAN: Plan = { id: "estudio", nombre: "Estudio", descripcion: "", precioMensual: "49000", limites: { trabajosMes: 30, miembros: 3 }, visible: true, orden: 1 };
const SUS: Suscripcion = { id: "sus_org_arnes", orgId: "org_arnes", planId: "estudio", estado: "activa", suscripcionExterna: "sus-1", pruebaHasta: "2026-12-01T00:00:00.000Z", periodoInicio: "2026-12-01T12:00:00.000Z", periodoFin: "2027-01-01T12:00:00.000Z" };

const firmar = (c: string) => createHmac("sha256", SECRETO).update(c).digest("hex");
const aviso = (id: string): NotificacionCobro => ({ cabeceras: { "x-firma": firmar(id) }, query: {}, cuerpo: id });
const json = (x: unknown) => new Response(JSON.stringify(x), { status: 200, headers: { "content-type": "application/json" } });

const dirs: string[] = [];
afterEach(async () => {
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

/** El adaptador falso: cumple todo y nunca manda un monto. `pago` es la moneda y el monto que informa */
function armarArnes(o: { moneda?: "USD"; pago?: { monto: string; moneda: string } } = {}): Arnes {
  const pago = o.pago ?? { monto: "49.00", moneda: "USD" };
  const pedir = async (metodo: string, url: string): Promise<any> => (await globalThis.fetch(url, { method: metodo })).json();
  const evento = (idExterno: string) =>
    ({ tipo: "pago_confirmado", orgId: EMPRESA.id, idExterno, ...pago, fecha: "2026-12-21", periodo: "2026-12", suscripcionExterna: "sus-1" }) as unknown as EventoCobro;
  const falso: ProveedorCobro = {
    id: "falso",
    async iniciar() {
      const j = await pedir("POST", `${BASE}/checkouts`);
      return { tipo: "redirigir", url: j.url, idExterno: "intento-1" };
    },
    async cambiarPlan(s) {
      await pedir("PATCH", `${BASE}/suscripciones/${s.suscripcionExterna}`);
    },
    async cancelar(s) {
      await pedir("DELETE", `${BASE}/suscripciones/${s.suscripcionExterna}`);
    },
    async reanudar(s) {
      await pedir("POST", `${BASE}/suscripciones/${s.suscripcionExterna}/reanudar`);
    },
    async procesarNotificacion(n) {
      if (n.cabeceras["x-firma"] !== firmar(n.cuerpo)) throw new HttpError(401, "Firma inválida");
      await pedir("GET", `${BASE}/pagos/${n.cuerpo}`);
      if (n.cuerpo === "pago-no") return [{ tipo: "pago_rechazado", orgId: EMPRESA.id, idExterno: n.cuerpo, motivo: "Rechazado de prueba" }];
      if (n.cuerpo === "pago-dev") return [{ tipo: "pago_rechazado", orgId: EMPRESA.id, idExterno: `${n.cuerpo}:devuelto`, motivo: "Devuelto de prueba", devuelto: true }];
      return [evento(n.cuerpo)];
    },
    async sincronizar() {
      await pedir("GET", `${BASE}/pagos?suscripcion=sus-1`);
      return [evento("pago-perdido")];
    },
  };

  const peticiones: ArnesContrato["peticiones"] = [];
  const simulador = (async (entrada: unknown, init: RequestInit = {}) => {
    peticiones.push({ metodo: (init.method ?? "GET").toUpperCase(), url: String(entrada) });
    return json({ url: "https://pago.prueba.test/checkout/1" });
  }) as typeof fetch;

  let listo: Promise<{ app: Capabase; store: MemoryStore }> | undefined;
  const base = () =>
    (listo ??= (async () => {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-moneda-"));
      dirs.push(dir);
      const store = new MemoryStore();
      await store.collection<any>("planes").insert(structuredClone(PLAN));
      const correo = { proveedor: "brevo", enviar: async () => undefined } as unknown as Correo;
      const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, cobro: falso } as never);
      await app.whenReady();
      await store.collection<Ent>("orgs").insert(structuredClone(EMPRESA) as never);
      await store.collection<Ent>("users").insert({ id: "usr_arnes", orgId: EMPRESA.id, email: "admin@prueba.test", name: "Ana Prueba", role: "admin", passwordHash: "x", createdAt: EMPRESA.createdAt });
      await store.paraEmpresa(EMPRESA.id).collection<Ent>("suscripciones").insert(structuredClone(SUS) as never);
      return { app, store };
    })());

  return {
    ...(o.moneda ? { moneda: o.moneda } : {}),
    adaptador: falso,
    org: EMPRESA,
    plan: PLAN,
    suscripcion: SUS,
    fetch: simulador,
    peticiones,
    notificaciones: { valida: aviso("pago-ok"), firmaInvalida: { cabeceras: { "x-firma": "falsa" }, query: {}, cuerpo: "pago-ok" }, rechazo: aviso("pago-no"), devolucion: aviso("pago-dev") },
    intentoAbandonado: "sus-abandonada",
    pagoInformado: { idExterno: "pago-ok", monto: "49.00", suscripcionExterna: "sus-1" },
    pagoPerdido: { idExterno: "pago-perdido", monto: "49.00", suscripcionExterna: "sus-1" },
    esperadas: {
      cambiarPlan: { metodo: "PATCH", url: "/suscripciones/" },
      cancelar: { metodo: "DELETE", url: "/suscripciones/" },
      reanudar: { metodo: "POST", url: "/reanudar" },
    },
    aplicar: async (eventos: EventoCobro[]) => void (await ((await base()).app as any).cobro.aplicar(falso.id, eventos)),
    contarCobros: async () => (await (await base()).store.paraEmpresa(EMPRESA.id).collection("cobros").find()).length,
  };
}

const NOTIFICACION = "notificación válida se confirma consultando y se aplica una vez";
const caso = (arnes: Arnes, nombre: string) => casosContrato(arnes).find((c) => c.nombre === nombre)!;

describe("#67 RF-44 · batería por moneda", () => {
  it("C11 · la batería exige la moneda del arnés", async () => {
    // con moneda USD, los seis casos resuelven sin que el adaptador mande montos
    const casos = casosContrato(armarArnes({ moneda: "USD" }));
    expect(casos).toHaveLength(6);
    for (const c of casos) await expect(c.correr(), c.nombre).resolves.toBeUndefined();

    for (const [nombre, pago] of [
      ["moneda CLP", { monto: "49.00", moneda: "CLP" }],
      ["monto sin decimales", { monto: "49", moneda: "USD" }],
    ] as const) {
      await expect(caso(armarArnes({ moneda: "USD", pago }), NOTIFICACION).correr(), nombre).rejects.toThrow("USD");
    }

    // sin moneda en el arnés, la exigencia de hoy
    await expect(caso(armarArnes(), "contratar redirige").correr()).rejects.toThrow("total con IVA");
  });
});
