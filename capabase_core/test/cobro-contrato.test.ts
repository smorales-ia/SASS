/**
 * RF-18 · batería de contrato de los adaptadores de pasarela (`capabase_core/src/cobro/contrato.test-kit.ts`). Un
 * adaptador de prueba «ensayo bueno» (firma HMAC-SHA256 con un secreto inventado, consulta cada pago con `fetch` a un
 * proveedor simulado y montos CLP canónicos) pasa los seis casos; ocho variantes con un solo defecto cada una hacen
 * rechazar el caso que corresponde. Nada de red: `fetch` es el simulador del arnés. Datos inventados.
 *
 * Forma del arnés (la Spec solo dice qué trae; esta prueba fija los nombres y el kit los lee):
 *   adaptador                el `ProveedorCobro` armado sobre el simulador
 *   org, plan, suscripcion   la empresa, el plan (con precio) y la suscripción con que se llama al adaptador
 *   fetch                    el simulador: lo que `globalThis.fetch` es durante cada caso
 *   peticiones               `{ metodo, url }[]` que el simulador anota; el kit la vacía (`length = 0`) antes de cada caso
 *   notificaciones           `{ valida, firmaInvalida, rechazo }`, cada una `{ cabeceras, query, cuerpo }`
 *   pagoInformado            `{ idExterno, monto, suscripcionExterna }` que el simulador informa para `valida`
 *   pagoPerdido              `{ idExterno, monto, suscripcionExterna }` que informa a `sincronizar` sin haberlo notificado
 *   esperadas                `{ cambiarPlan, cancelar, reanudar }`, cada una `{ metodo, url }` (`url` = una parte de la URL)
 *   aplicar(eventos)         aplica eventos con el aplicador del motor sobre un store en memoria
 *   contarCobros()           cuántos cobros tiene la empresa en ese store
 */
import { describe, expect, it, vi } from "vitest";
import { createHmac } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { HttpError } from "../src/util/misc";
import type { Org, Pack, Plan, Suscripcion } from "../src/types";
import type { EventoCobro, ProveedorCobro } from "../src/cobro/proveedor";
import { casosContrato, probarContrato } from "../src/cobro/contrato.test-kit";

const SECRETO = "secreto-inventado-de-prueba";
const BASE = "https://proveedor.prueba.test";
const NOMBRES = [
  "contratar redirige",
  "firma inválida se rechaza sin efectos",
  "notificación válida se confirma consultando y se aplica una vez",
  "rechazo produce pago_rechazado",
  "cambiar, cancelar y reanudar llaman al proveedor",
  "sincronizar recupera un pago perdido",
];

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

const EMPRESA = { id: "org_arnes", name: "Empresa Prueba", packId: "demo", settings: { language: "es", defaultFormat: "docx", defaultLevel: "equilibrado", notifyByEmail: false, retentionDays: 90 }, createdAt: "2026-12-01T12:00:00.000Z" } as unknown as Org;
const PLAN: Plan = { id: "inicial", nombre: "Inicial", descripcion: "", precioMensual: "49000", limites: { trabajosMes: 30, miembros: 3 }, visible: true, orden: 1 };
const SUSCRIPCION: Suscripcion = { id: "sus_org_arnes", orgId: "org_arnes", planId: "inicial", estado: "prueba", pruebaHasta: "2026-12-30T00:00:00.000Z", periodoInicio: "2026-12-01T12:00:00.000Z", periodoFin: "2026-12-30T00:00:00.000Z" };

type Defecto = undefined | "a" | "b" | "c" | "d" | "e" | "f" | "g" | "h" | "i" | "j" | "k" | "l" | "m" | "n" | "o" | "p" | "q" | "r" | "s";
/** RF-57: el plan del arnés vale 49000 neto; con el 19 % por omisión, el total que se pide es este */
const TOTAL = "58310";

const SUS_EXTERNA = "sus-ensayo-1";
/** La parte de la URL del intento que la empresa abandonó sin pagar (#63 RF-24) */
const ABANDONADO = "sus-abandonada";

const firmar = (cuerpo: string) => createHmac("sha256", SECRETO).update(cuerpo).digest("hex");
const cuerpoDe = (id: string) => JSON.stringify({ data: { id } });
const json = (x: unknown) => new Response(JSON.stringify(x), { status: 200, headers: { "content-type": "application/json" } });

/** El adaptador de prueba; `defecto` le quita una sola cosa (a…h, ver C24) */
function adaptadorEnsayo(defecto: Defecto): ProveedorCobro {
  const pedir = async (metodo: string, url: string, monto?: string): Promise<any> => {
    const r = await globalThis.fetch(url, { method: metodo, ...(monto === undefined ? {} : { body: JSON.stringify({ monto }) }) });
    if (!r.ok) throw new Error(`Proveedor respondió ${r.status}`);
    return r.json();
  };
  let llamadas = 0;
  const evento = (p: any, idExterno: string, sus?: string): EventoCobro => ({ tipo: "pago_confirmado", orgId: p.orgId, idExterno, monto: defecto === "d" ? `${p.monto}.0` : p.monto, moneda: "CLP", fecha: p.fecha, periodo: p.periodo, ...(sus ? { suscripcionExterna: sus } : {}) });
  const notificada = defecto === "j" ? undefined : defecto === "k" ? "otra" : SUS_EXTERNA;
  const a: any = {
    id: "ensayo",
    async iniciar() {
      if (defecto === "a") return { tipo: "instrucciones", texto: "x" };
      const j = await pedir("POST", `${BASE}/preferencias`, defecto === "r" ? "49000" : TOTAL);
      return { tipo: "redirigir", url: j.url, ...(defecto === "i" ? {} : { idExterno: SUS_EXTERNA }) };
    },
    async cambiarPlan(sub: Suscripcion) {
      await pedir("PUT", `${BASE}/suscripciones/${defecto === "n" ? ABANDONADO : sub.id}`, defecto === "s" ? "49000" : TOTAL);
      if (defecto === "o") await pedir("PUT", `${BASE}/suscripciones/${ABANDONADO}`);
    },
    async cancelar(sub: Suscripcion) {
      if (defecto === "g") return;
      await pedir("DELETE", `${BASE}/suscripciones/${defecto === "n" ? ABANDONADO : sub.id}`);
      if (defecto === "p") await pedir("DELETE", `${BASE}/suscripciones/${ABANDONADO}`);
    },
    async reanudar(sub: Suscripcion) {
      await pedir("POST", `${BASE}/suscripciones/${defecto === "n" ? ABANDONADO : sub.id}/reanudar`);
      if (defecto === "q") await pedir("GET", `${BASE}/suscripciones/${ABANDONADO}`);
    },
    async procesarNotificacion(n: { cabeceras: Record<string, string>; query: Record<string, string>; cuerpo: string }): Promise<EventoCobro[]> {
      if (n.cabeceras["x-firma"] !== firmar(n.cuerpo) && defecto !== "b") throw new HttpError(401, "Firma inválida");
      const id: string = JSON.parse(n.cuerpo).data.id;
      llamadas++;
      if (defecto === "c") return [evento({ orgId: EMPRESA.id, monto: "49000", fecha: "2026-12-21", periodo: "2026-12" }, id, notificada)];
      const p = await pedir("GET", `${BASE}/pagos/${id}`);
      if (p.estado === "rejected") return defecto === "f" ? [] : [{ tipo: "pago_rechazado", orgId: p.orgId, idExterno: p.id, motivo: "Rechazado de prueba" }];
      if (p.estado === "refunded") return defecto === "m" ? [] : [{ tipo: "pago_rechazado", orgId: p.orgId, idExterno: `${p.id}:devuelto`, motivo: "Devuelto de prueba", devuelto: true } as EventoCobro];
      return [evento(p, defecto === "e" ? `${p.id}-${llamadas}` : p.id, notificada)];
    },
    async sincronizar(sub: Suscripcion): Promise<EventoCobro[]> {
      if (defecto === "h") return [];
      const l = await pedir("GET", `${BASE}/pagos?suscripcion=${sub.id}`);
      return (l.items as any[]).filter((p) => p.estado === "approved").map((p) => evento(p, p.id, defecto === "l" ? undefined : SUS_EXTERNA));
    },
  };
  return a as ProveedorCobro;
}

/** El arnés completo (síncrono: el motor del aplicador se crea la primera vez que se aplica) */
function armarArnes(defecto?: Defecto) {
  const peticiones: Array<{ metodo: string; url: string; monto?: string }> = [];
  const pagos: Record<string, Reg> = {
    "pago-ok-1": { id: "pago-ok-1", estado: "approved", monto: "49000" },
    "pago-no-1": { id: "pago-no-1", estado: "rejected", monto: "49000" },
    "pago-dev-1": { id: "pago-dev-1", estado: "refunded", monto: "49000" },
  };
  const completo = (p: Reg) => ({ ...p, orgId: EMPRESA.id, fecha: "2026-12-21", periodo: "2026-12" });
  const simulador = async (entrada: unknown, init?: RequestInit): Promise<Response> => {
    const url = String(entrada);
    const metodo = (init?.method ?? "GET").toUpperCase();
    const monto = typeof init?.body === "string" ? (JSON.parse(init.body) as { monto?: string }).monto : undefined;
    peticiones.push({ metodo, url, ...(monto === undefined ? {} : { monto }) });
    if (metodo === "GET" && url.startsWith(`${BASE}/pagos/`)) {
      const p = pagos[url.slice(`${BASE}/pagos/`.length)];
      return p ? json(completo(p)) : new Response("{}", { status: 404 });
    }
    if (metodo === "GET" && url.startsWith(`${BASE}/pagos?`)) return json({ items: [completo({ id: "pago-perdido-1", estado: "approved", monto: "49000" })] });
    if (metodo === "POST" && url === `${BASE}/preferencias`) return json({ url: "https://pago.prueba.test/checkout/1" });
    return json({});
  };
  const adaptador = adaptadorEnsayo(defecto);

  let mundo: Promise<Capabase> | undefined;
  const motor = () =>
    (mundo ??= (async () => {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-contrato-"));
      const store = new MemoryStore();
      // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
      for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
        await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
      const correo = { proveedor: "brevo", enviar: async () => undefined } as unknown as Correo;
      const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, cobro: adaptador } as never);
      await app.whenReady();
      await store.collection<Ent>("planes").update("inicial", (x) => void (x.precioMensual = "49000"));
      await store.collection<Ent>("orgs").insert(EMPRESA as never);
      await store.collection<Ent>("users").insert({ id: "usr_arnes", orgId: EMPRESA.id, email: "admin@prueba.test", name: "Ana Prueba", role: "admin", passwordHash: "x", createdAt: EMPRESA.createdAt });
      await store.paraEmpresa(EMPRESA.id).collection<Ent>("suscripciones").insert(structuredClone(SUSCRIPCION) as never);
      return app;
    })());

  const valida = { cabeceras: { "x-firma": firmar(cuerpoDe("pago-ok-1")) }, query: {}, cuerpo: cuerpoDe("pago-ok-1") };
  return {
    adaptador,
    org: EMPRESA,
    plan: PLAN,
    suscripcion: SUSCRIPCION,
    fetch: simulador as unknown as typeof fetch,
    peticiones,
    notificaciones: {
      valida,
      firmaInvalida: { cabeceras: { "x-firma": "firma-falsa" }, query: {}, cuerpo: valida.cuerpo },
      rechazo: { cabeceras: { "x-firma": firmar(cuerpoDe("pago-no-1")) }, query: {}, cuerpo: cuerpoDe("pago-no-1") },
      devolucion: { cabeceras: { "x-firma": firmar(cuerpoDe("pago-dev-1")) }, query: {}, cuerpo: cuerpoDe("pago-dev-1") },
    },
    intentoAbandonado: ABANDONADO,
    pagoInformado: { idExterno: "pago-ok-1", monto: "49000", suscripcionExterna: SUS_EXTERNA },
    pagoPerdido: { idExterno: "pago-perdido-1", monto: "49000", suscripcionExterna: SUS_EXTERNA },
    esperadas: {
      cambiarPlan: { metodo: "PUT", url: "/suscripciones/" },
      cancelar: { metodo: "DELETE", url: "/suscripciones/" },
      reanudar: { metodo: "POST", url: "/reanudar" },
    },
    aplicar: async (eventos: EventoCobro[]) => void (await ((await motor()) as any).cobro.aplicar(adaptador.id, eventos)),
    contarCobros: async () => (await (await motor()).store.paraEmpresa(EMPRESA.id).collection("cobros").find()).length,
  };
}
type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;

// ───────────── la batería corre sobre un adaptador que cumple: vitest lista sus seis pruebas bajo «ensayo bueno» ─────────────
probarContrato("ensayo bueno", armarArnes());

describe("RF-18 · batería de contrato", () => {
  it("C23 · un adaptador que cumple pasa los seis casos", async () => {
    const casos = casosContrato(armarArnes());
    expect(casos.map((c) => c.nombre)).toEqual(NOMBRES);
    const antes = globalThis.fetch;
    for (const c of casos) await expect(c.correr(), c.nombre).resolves.not.toThrow();
    expect(globalThis.fetch).toBe(antes);
  });

  it("C24 · la batería detecta cada defecto", async () => {
    const variantes: Array<[Defecto, string]> = [
      ["a", NOMBRES[0]],
      ["b", NOMBRES[1]],
      ["c", NOMBRES[2]],
      ["d", NOMBRES[2]],
      ["e", NOMBRES[2]],
      ["f", NOMBRES[3]],
      ["g", NOMBRES[4]],
      ["h", NOMBRES[5]],
    ];
    for (const [defecto, nombre] of variantes) {
      const malo = casosContrato(armarArnes(defecto)).find((c) => c.nombre === nombre);
      expect(malo, `${defecto}: existe «${nombre}»`).toBeDefined();
      await expect(malo!.correr(), `${defecto}: «${nombre}» rechaza`).rejects.toBeTruthy();
      // gemelo de presencia: sin el defecto, el mismo caso se cumple
      const bueno = casosContrato(armarArnes()).find((c) => c.nombre === nombre);
      await expect(bueno!.correr(), `${defecto}: «${nombre}» pasa sin el defecto`).resolves.not.toThrow();
    }
  });

  it("C11 · la batería exige el id y la suscripción pagada", async () => {
    const variantes: Array<[Defecto, string]> = [
      ["i", NOMBRES[0]],
      ["j", NOMBRES[2]],
      ["k", NOMBRES[2]],
      ["l", NOMBRES[5]],
    ];
    for (const [defecto, nombre] of variantes) {
      const malo = casosContrato(armarArnes(defecto)).find((c) => c.nombre === nombre);
      await expect(malo!.correr(), `${defecto}: «${nombre}» rechaza`).rejects.toBeTruthy();
      // gemelo de presencia: sin el defecto, el mismo caso se cumple
      const bueno = casosContrato(armarArnes()).find((c) => c.nombre === nombre);
      await expect(bueno!.correr(), `${defecto}: «${nombre}» pasa sin el defecto`).resolves.not.toThrow();
    }
  });

  it("C12 · la batería ampliada pasa con los dos arneses", async () => {
    // el arnés de Mercado Pago corre la misma batería en `cobro-mercadopago.test.ts`
    const casos = casosContrato(armarArnes());
    expect(casos.map((c) => c.nombre)).toEqual(NOMBRES);
    for (const c of casos) await expect(c.correr(), c.nombre).resolves.not.toThrow();
  });

  /** Los casos que rechazan con un adaptador con `defecto`, con su mensaje */
  async function rechazados(defecto: Defecto) {
    const fallas: Array<[string, string]> = [];
    const casos = casosContrato(armarArnes(defecto));
    expect(casos.map((c) => c.nombre)).toEqual(NOMBRES);
    for (const c of casos) await c.correr().catch((e: Error) => fallas.push([c.nombre, e.message]));
    return fallas;
  }

  it("RF-23 · C9 · la batería exige la devolución", async () => {
    expect(await rechazados(undefined)).toEqual([]);
    const fallas = await rechazados("m");
    expect(fallas.map((f) => f[0])).toEqual([NOMBRES[3]]);
    expect(fallas[0][1]).toContain("devolución");
  });

  it("RF-24 · C8 · la batería rechaza actuar sobre un intento abandonado", async () => {
    expect(await rechazados(undefined)).toEqual([]);
    // "n": las tres acciones van al intento; "o", "p" y "q": una sola de ellas lo usa además de su petición correcta
    for (const defecto of ["n", "o", "p", "q"] as const) {
      const fallas = await rechazados(defecto);
      expect(fallas.map((f) => f[0]), defecto).toEqual([NOMBRES[4]]);
      expect(fallas[0][1], defecto).toContain("intento abandonado");
    }
  });

  it("RF-57 · C12 · la batería exige el total con IVA", async () => {
    // gemelo de presencia: el adaptador que pide 58310 pasa todo
    expect(await rechazados(undefined)).toEqual([]);
    for (const [defecto, nombre] of [["r", NOMBRES[0]], ["s", NOMBRES[4]]] as Array<[Defecto, string]>) {
      const fallas = await rechazados(defecto);
      expect(fallas.map((f) => f[0]), defecto).toEqual([nombre]);
      expect(fallas[0][1], defecto).toContain("total con IVA");
    }
    expect(casosContrato(armarArnes()).map((c) => c.nombre)).toEqual(NOMBRES);
  });

  it("RF-43 · C15 · la batería exime de reanudar a quien declara que no puede", async () => {
    const CASO = NOMBRES[4];
    const no409 = () => Promise.reject(new HttpError(409, "No se puede reanudar"));
    /** El caso de cambiar, cancelar y reanudar sobre el adaptador de ensayo con `cambios` */
    const caso = (cambios: Record<string, unknown>, defecto?: Defecto) => {
      const arnes = armarArnes(defecto);
      Object.assign(arnes.adaptador, cambios);
      const casos = casosContrato(arnes);
      expect(casos.map((c) => c.nombre)).toEqual(NOMBRES);
      return { arnes, correr: () => casos.find((c) => c.nombre === CASO)!.correr() };
    };

    // (a) declara que no puede y rechaza con 409 sin peticiones: cumple
    const reanudar = vi.fn(no409);
    await expect(caso({ sinReanudar: true, reanudar }).correr()).resolves.not.toThrow();
    expect(reanudar, "la batería exige el 409: llama a reanudar").toHaveBeenCalledTimes(1);

    // (b) el mismo sin declararlo
    await expect(caso({ reanudar: no409 }).correr()).rejects.toThrow("reanudar debe hacer su petición al proveedor");

    // declara que no puede, pero resuelve, rechaza con otro status o pide algo antes de rechazar
    await expect(caso({ sinReanudar: true, reanudar: async () => undefined }).correr(), "resuelve").rejects.toBeTruthy();
    await expect(caso({ sinReanudar: true, reanudar: () => Promise.reject(new HttpError(500, "x")) }).correr(), "status 500").rejects.toBeTruthy();
    const conPeticion = async () => {
      await globalThis.fetch(`${BASE}/suscripciones/sus_org_arnes/reanudar`, { method: "POST" });
      throw new HttpError(409, "No se puede reanudar");
    };
    await expect(caso({ sinReanudar: true, reanudar: conPeticion }).correr(), "con petición").rejects.toBeTruthy();

    // la exención es solo de reanudar: cancelar sigue exigiendo su petición (defecto «g»)
    await expect(caso({ sinReanudar: true, reanudar: no409 }, "g").correr()).rejects.toThrow("cancelar debe hacer su petición al proveedor");
  });

  it("C25 · la batería no entra al código de producción", async () => {
    const raiz = fileURLToPath(new URL("../src", import.meta.url));
    const rel = (await fs.readdir(raiz, { recursive: true })).map((r) => String(r).split(path.sep).join("/")).filter((r) => r.endsWith(".ts"));
    const conVitest: string[] = [];
    const conKit: string[] = [];
    const modulos = /\bimport\s*\(\s*["']([^"']+)["']|\b(?:import|export)\b[^"';]*?\bfrom\s*["']([^"']+)["']|\bimport\s*["']([^"']+)["']/g;
    for (const r of rel) {
      const texto = await fs.readFile(path.join(raiz, r), "utf8");
      for (const m of texto.matchAll(modulos)) {
        const modulo = m[1] ?? m[2] ?? m[3];
        if (modulo.includes("vitest")) conVitest.push(r);
        if (modulo.includes("test-kit")) conKit.push(r);
      }
    }
    expect([...new Set(conVitest)]).toEqual(["cobro/contrato.test-kit.ts"]);
    expect(conKit).toEqual([]);
  });
});
