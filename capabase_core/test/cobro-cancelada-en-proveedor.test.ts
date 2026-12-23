/**
 * #65 RF-23 · volver a contratar cuando la pasarela ya informó cancelada la suscripción pagada. Datos inventados (RO-86).
 * Nada de red: el correo es un doble, el proveedor de cobro `ensayo` es un simulado con espías (en C5, el adaptador de
 * Mercado Pago con `fetch` simulado) y la base un MemoryStore. El reloj se fija con `vi.setSystemTime` (solo `Date`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { hashPassword } from "../src/auth/auth";
import { cobros } from "../src/cobro/morosidad";
import type { EventoCobro, ProveedorCobro } from "../src/cobro/proveedor";
import type { Pack } from "../src/types";

type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;
type Handlers = ReturnType<typeof createHandlers>;

const AHORA = "2026-12-15T12:00:00.000Z";
const VENCIDO = "2027-01-11T12:00:00.000Z";
const IP = "203.0.113.7";
const CLAVE = "secreta123";
const APP = "https://app.prueba.test";
const MP = "https://mp.prueba.test";

const PREFIJO = "Tu suscripción fue cancelada en el proveedor de cobro y ya no se puede reanudar.";
const HASTA = (f: string) => ({ error: `${PREFIJO} Podrás contratar un plan desde el ${f}.` });
const VOLVER = { error: `${PREFIJO} Vuelve a contratar un plan.` };
const YA = { error: "Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan." };

const ADMIN = "admin@prueba.test";
const EDITOR = "editor@prueba.test";
const LECTORA = "lector@prueba.test";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

const PERFIL = { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios", direccion: "Calle Falsa 123", comuna: "Santiago", correoFacturacion: "facturas@prueba.test" };

/** «Cancelada»: la pasarela ya informó cancelada la suscripción pagada `pre-1` */
const CANCELADA = {
  planId: "inicial",
  estado: "activa",
  proveedor: "ensayo",
  suscripcionExterna: "pre-1",
  suscripcionExternaCancelada: "pre-1",
  cancelarAlFinal: true,
  periodoInicio: "2026-12-10T12:00:00.000Z",
  periodoFin: "2027-01-10T12:00:00.000Z",
};
const EN_MORA = { estado: "pago_pendiente", morosaDesde: "2026-12-12T12:00:00.000Z", motivoMora: "Tarjeta rechazada de prueba" };

/** Proveedor `ensayo` con espías */
function simulado() {
  const espias = {
    iniciar: vi.fn(async (..._a: unknown[]): Promise<Reg> => ({ tipo: "redirigir", url: "https://pago.prueba.test/p-1" })),
    cambiarPlan: vi.fn(async (..._a: unknown[]) => undefined),
    cancelar: vi.fn(async (..._a: unknown[]) => undefined),
    reanudar: vi.fn(async (..._a: unknown[]) => undefined),
    cerrarCancelacion: vi.fn(async (..._a: unknown[]) => undefined),
    procesarNotificacion: vi.fn(async (..._a: unknown[]): Promise<EventoCobro[]> => []),
    sincronizar: vi.fn(async (..._a: unknown[]): Promise<EventoCobro[]> => []),
  };
  return { id: "ensayo", ...espias } as unknown as ProveedorCobro & typeof espias;
}

const dirs: string[] = [];
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));
const enT = (iso: string) => vi.setSystemTime(Date.parse(iso));

async function llamar(h: Handlers, metodo: "GET" | "POST", ruta: string, init: { cookie?: string; body?: unknown } = {}): Promise<Response> {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { "x-forwarded-for": IP, ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  sim: ReturnType<typeof simulado>;
  A: string;
}

/** Empresa A con admin, editor, lectora y perfil de facturación; `mercadopago` usa el adaptador del entorno */
async function mundo(o: { mercadopago?: boolean } = {}): Promise<Mundo> {
  enT(AHORA);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-cancelada-"));
  dirs.push(dir);
  const correo = { proveedor: "brevo", enviar: vi.fn(async (_m: unknown) => undefined) } as unknown as Correo;
  const store = new MemoryStore();
  for (const [i, [id, nombre, precioMensual, miembros]] of ([["inicial", "Inicial", "49000", 3], ["profesional", "Profesional", "99000", 10]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual, limites: { trabajosMes: 150, miembros }, visible: true, orden: i + 1 });
  const sim = simulado();
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, ...(o.mercadopago ? {} : { cobro: sim }) } as never);
  await app.whenReady();
  const h = createHandlers(app);
  const res = await llamar(h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Ana Prueba", email: ADMIN, password: CLAVE } });
  expect(res.status).toBe(201);
  const j = await res.json();
  const A = j.org.id as string;
  await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
  await store.collection<Ent>("orgs").update(A, (x) => void (x.perfilFacturacion = { ...PERFIL }));
  for (const [id, email, name, role] of [["u_editor", EDITOR, "Edu Editor", "editor"], ["u_lector", LECTORA, "Lola Lectora", "lector"]])
    await store.collection<Ent>("users").insert({ id, orgId: A, email, name, role, passwordHash: await hashPassword(CLAVE), correoVerificado: true, createdAt: AHORA });
  await esperaReal(60); // los correos del registro no son de esta prueba
  return { app, h, store, sim, A };
}

const subCol = (w: Mundo) => w.store.paraEmpresa(w.A).collection<Ent>("suscripciones");
const subDe = async (w: Mundo) => {
  const l = await subCol(w).find();
  expect(l).toHaveLength(1);
  return structuredClone(l[0]);
};
/** Escribe sobre la suscripción de A; un valor `undefined` quita la clave */
const fijarSub = (w: Mundo, cambios: Reg) =>
  subCol(w).update(`sus_${w.A}`, (s) => {
    for (const [k, v] of Object.entries(cambios)) {
      if (v === undefined) delete s[k];
      else s[k] = v;
    }
  });
/** Mundo con A en «Cancelada» más `cambios`, y el reloj en `reloj` */
async function cancelada(cambios: Reg = {}, reloj = AHORA, o: { mercadopago?: boolean } = {}): Promise<Mundo> {
  const w = await mundo(o);
  await fijarSub(w, { ...CANCELADA, ...cambios });
  enT(reloj);
  return w;
}
const avisosDe = async (w: Mundo) => structuredClone(await w.store.paraEmpresa(w.A).collection<Ent>("avisos").find());
const deEvento = async (w: Mundo, evento: string) => (await avisosDe(w)).filter((a) => a.evento === evento);

/** Entra con la hora vigente, así la sesión no depende de cuánto se movió el reloj */
async function sesion(w: Mundo, email: string): Promise<string> {
  const res = await llamar(w.h, "POST", "auth/login", { body: { email, password: CLAVE } });
  expect(res.status).toBe(200);
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}
const reanudar = async (w: Mundo, email = ADMIN) => llamar(w.h, "POST", "account/resume", { cookie: await sesion(w, email) });
const contratar = async (w: Mundo, planId: string) => llamar(w.h, "POST", "account/subscribe", { cookie: await sesion(w, ADMIN), body: { planId } });
const verCuenta = async (w: Mundo, email = LECTORA) => llamar(w.h, "GET", "account", { cookie: await sesion(w, email) });

const aplicar = (w: Mundo, ev: EventoCobro): Promise<number> => (w.app as any).cobro.aplicar("ensayo", [ev]);
function correrCobros(w: Mundo, iso: string) {
  enT(iso);
  return cobros({ store: w.app.store, suscripciones: (w.app as any).suscripciones, avisos: w.app.avisos, cobro: w.app.cobro }, new Date(iso));
}
const pagoPre1 = (w: Mundo) =>
  ({ tipo: "pago_confirmado", orgId: w.A, idExterno: "cuota-20", monto: "58310", moneda: "CLP", fecha: "2026-12-15", periodo: "2026-12", suscripcionExterna: "pre-1" }) as EventoCobro;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.stubEnv("CAPABASE_APP_URL", APP);
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
  vi.stubEnv("CAPABASE_DIAS_GRACIA", "");
  vi.stubEnv("CAPABASE_COBRO", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("#65 RF-23 · reanudar una suscripción cancelada en la pasarela", () => {
  it("C1 · reanudar una suscripción que la pasarela canceló responde 409 con la fecha y sin llamar al proveedor", async () => {
    const w = await cancelada();
    const antes = { sub: await subDe(w), avisos: await avisosDe(w) };
    const res = await reanudar(w);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual(HASTA("10 de enero de 2027"));
    expect(w.sim.reanudar).not.toHaveBeenCalled();
    expect(w.sim.cancelar).not.toHaveBeenCalled();
    expect(w.sim.cambiarPlan).not.toHaveBeenCalled();
    expect(await subDe(w)).toEqual(antes.sub);
    expect(await avisosDe(w)).toEqual(antes.avisos);
  });

  it("C2 · en mora, suspendida o con el período vencido el 409 dice que vuelvas a contratar", async () => {
    const casos: Array<[string, Reg, string]> = [
      ["a: en mora", { ...EN_MORA, cancelarAlFinal: undefined }, AHORA],
      ["b: suspendida", { estado: "suspendida", suspendidaPor: "cancelacion", cancelarAlFinal: undefined }, AHORA],
      ["c: período vencido", {}, VENCIDO],
    ];
    for (const [nombre, cambios, reloj] of casos) {
      const w = await cancelada(cambios, reloj);
      const antes = await subDe(w);
      const res = await reanudar(w);
      expect(res.status, nombre).toBe(409);
      expect(await res.json(), nombre).toEqual(VOLVER);
      expect(w.sim.reanudar, nombre).not.toHaveBeenCalled();
      expect(await subDe(w), nombre).toEqual(antes);
    }
  });

  it("C3 · sin la pagada cancelada, reanudar sigue como antes", async () => {
    const casos: Array<[string, Reg]> = [
      ["a: otra cancelada", { suscripcionExternaCancelada: "pre-0" }],
      ["b: ninguna cancelada", { suscripcionExternaCancelada: undefined }],
    ];
    for (const [nombre, cambios] of casos) {
      const w = await cancelada(cambios);
      const res = await reanudar(w);
      expect(res.status, nombre).toBe(200);
      expect(await res.json(), nombre).toEqual({ ok: true });
      expect(w.sim.reanudar, nombre).toHaveBeenCalledTimes(1);
      expect(Object.keys(await subDe(w)), nombre).not.toContain("cancelarAlFinal");
    }
    const w = await cancelada({ cancelarAlFinal: undefined, suscripcionExternaCancelada: undefined });
    const antes = await subDe(w);
    const res = await reanudar(w);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "Tu plan no tiene una cancelación pendiente" });
    expect(w.sim.reanudar).not.toHaveBeenCalled();
    expect(await subDe(w)).toEqual(antes);
  });

  it("C4 · el rol se mira antes que la suscripción cancelada", async () => {
    const w = await cancelada();
    const antes = await subDe(w);
    for (const email of [EDITOR, LECTORA]) {
      const res = await reanudar(w, email);
      expect(res.status, email).toBe(403);
      expect(await res.json(), email).toEqual({ error: "Tu rol no permite esta acción" });
    }
    const sinCookie = await llamar(w.h, "POST", "account/resume");
    expect(sinCookie.status).toBe(401);
    expect(await sinCookie.json()).toEqual({ error: "Tu sesión terminó. Vuelve a entrar." });
    expect(w.sim.reanudar).not.toHaveBeenCalled();
    expect(await subDe(w)).toEqual(antes);
  });

  it("C5 · con Mercado Pago, reanudar una suscripción cancelada no llama a la pasarela", async () => {
    vi.stubEnv("CAPABASE_COBRO", "mercadopago");
    vi.stubEnv("MP_ACCESS_TOKEN", "token-falso-de-prueba");
    vi.stubEnv("MP_WEBHOOK_SECRET", "secreto-falso-de-prueba");
    vi.stubEnv("MP_API_URL", MP);
    const llamadas: Array<{ metodo: string; url: string; cuerpo?: Reg }> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (entrada: unknown, init: RequestInit = {}) => {
        const metodo = (init.method ?? "GET").toUpperCase();
        llamadas.push({ metodo, url: String(entrada), cuerpo: typeof init.body === "string" ? JSON.parse(init.body) : undefined });
        return new Response("{}", { status: metodo === "PUT" ? 200 : 404 });
      }),
    );
    const conPre = { proveedor: "mercadopago", suscripcionExterna: "pre-123", suscripcionExternaCancelada: "pre-123" };

    const w = await cancelada(conPre, AHORA, { mercadopago: true });
    llamadas.length = 0;
    const res = await reanudar(w);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual(HASTA("10 de enero de 2027"));
    expect(llamadas).toEqual([]);

    // gemelo de presencia: sin la marca, el mismo pedido sí llega a la pasarela
    const otra = await cancelada({ ...conPre, suscripcionExternaCancelada: undefined }, AHORA, { mercadopago: true });
    llamadas.length = 0;
    expect((await reanudar(otra)).status).toBe(200);
    expect(llamadas).toHaveLength(1);
    expect(llamadas[0].metodo).toBe("PUT");
    expect(llamadas[0].url).toBe(`${MP}/preapproval/pre-123`);
    expect(llamadas[0].cuerpo).toMatchObject({ status: "authorized" });
  });
});

describe("#65 RF-23 · volver a contratar", () => {
  it("C6 · en mora con la pagada cancelada se contrata de inmediato", async () => {
    for (const cancelarAlFinal of [undefined, true]) {
      const nombre = `cancelarAlFinal: ${cancelarAlFinal}`;
      const w = await cancelada({ ...EN_MORA, cancelarAlFinal });
      const res = await contratar(w, "profesional");
      expect(res.status, nombre).toBe(200);
      expect(await res.json(), nombre).toMatchObject({ tipo: "redirigir", url: "https://pago.prueba.test/p-1" });
      expect(w.sim.iniciar, nombre).toHaveBeenCalledTimes(1);
      expect(await subDe(w), nombre).toMatchObject({ planProximo: "profesional", estado: "pago_pendiente", suscripcionExternaCancelada: "pre-1" });
    }
  });

  it("C7 · activa con la pagada cancelada espera hasta el fin del período y el 409 dice la fecha", async () => {
    const casos: Array<[string, Reg, Reg]> = [
      ["a: cancelada", {}, HASTA("10 de enero de 2027")],
      ["b: activa sin la marca", { suscripcionExternaCancelada: undefined }, YA],
      ["c: en mora sin la marca", { ...EN_MORA, suscripcionExternaCancelada: undefined }, YA],
    ];
    for (const [nombre, cambios, cuerpo] of casos) {
      const w = await cancelada(cambios);
      const antes = await subDe(w);
      const res = await contratar(w, "profesional");
      expect(res.status, nombre).toBe(409);
      expect(await res.json(), nombre).toEqual(cuerpo);
      expect(w.sim.iniciar, nombre).not.toHaveBeenCalled();
      expect(await subDe(w), nombre).toEqual(antes);
    }
  });

  it("C8 · el plan contratado tras la cancelación de la pasarela no hereda la cancelación", async () => {
    const casos = [
      { nombre: "a: período vencido", cambios: {}, reloj: VENCIDO, fecha: "2027-01-11", tarea: "2027-01-21T12:00:00.000Z", fin: "2027-02-11T12:00:00.000Z" },
      { nombre: "b: en mora", cambios: { ...EN_MORA, cancelarAlFinal: true }, reloj: AHORA, fecha: "2026-12-15", tarea: "2026-12-25T12:00:00.000Z", fin: "2027-01-15T12:00:00.000Z" },
    ];
    for (const c of casos) {
      const w = await cancelada(c.cambios, c.reloj);
      w.sim.iniciar.mockResolvedValue({ tipo: "redirigir", url: "https://pago.prueba.test/p-2", idExterno: "pre-2" });
      expect((await contratar(w, "profesional")).status, c.nombre).toBe(200);
      const intento = (await subDe(w)).intentos?.find((i: Reg) => i.suscripcionExterna === "pre-2");
      expect(intento, c.nombre).toBeDefined();
      const pago = { tipo: "pago_confirmado", orgId: w.A, idExterno: "cuota-30", monto: intento.monto, moneda: "CLP", fecha: c.fecha, periodo: c.fecha.slice(0, 7), suscripcionExterna: "pre-2" } as EventoCobro;
      expect(await aplicar(w, pago), c.nombre).toBe(1);
      const sub = await subDe(w);
      expect(sub, c.nombre).toMatchObject({ estado: "activa", planId: "profesional", suscripcionExterna: "pre-2", suscripcionExternaCancelada: "pre-1", periodoFin: c.fin });
      expect(Object.keys(sub), c.nombre).not.toContain("cancelarAlFinal");
      await correrCobros(w, c.tarea);
      expect((await subDe(w)).estado, c.nombre).toBe("activa");
      expect(w.sim.cerrarCancelacion, c.nombre).not.toHaveBeenCalled();
      expect(await deEvento(w, "cuenta_suspendida"), c.nombre).toEqual([]);
    }
  });

  it("C9 · la cuenta dice cuándo se puede volver a contratar", async () => {
    const casos: Array<[string, Reg, string, boolean]> = [
      ["a: en mora", EN_MORA, AHORA, true],
      ["b: período vencido", {}, VENCIDO, true],
      ["c: antes del fin", {}, AHORA, false],
      ["d: sin la marca", { suscripcionExternaCancelada: undefined }, AHORA, false],
      ["e: suspendida", { estado: "suspendida", suspendidaPor: "cancelacion" }, AHORA, false],
    ];
    for (const [nombre, cambios, reloj, puede] of casos) {
      const w = await cancelada(cambios, reloj);
      const res = await verCuenta(w);
      expect(res.status, nombre).toBe(200);
      const cuerpo = await res.json();
      if (puede) expect(cuerpo.volverAContratar, nombre).toBe(true);
      else expect(Object.keys(cuerpo), nombre).not.toContain("volverAContratar");
    }
  });
});

describe("#65 RF-23 · el pago de la suscripción cancelada deja la cancelación puesta", () => {
  it("C10 · la renovación de una suscripción cancelada sigue con cancelación y no se reanuda", async () => {
    const FIN = "2027-01-15T12:00:00.000Z";
    const w = await cancelada();
    expect(await aplicar(w, pagoPre1(w))).toBe(1);
    expect(await subDe(w)).toMatchObject({ estado: "activa", cancelarAlFinal: true, periodoFin: FIN, suscripcionExterna: "pre-1", suscripcionExternaCancelada: "pre-1" });
    const res = await reanudar(w);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual(HASTA("15 de enero de 2027"));
    expect((await subDe(w)).cancelarAlFinal).toBe(true);
    await correrCobros(w, FIN);
    expect(await subDe(w)).toMatchObject({ estado: "suspendida", suspendidaPor: "cancelacion" });
    const avisos = await deEvento(w, "cuenta_suspendida");
    expect(avisos).toHaveLength(2);
    for (const a of avisos) expect(a.cuerpo).toContain("quedó suspendida (plan cancelado)");
    expect(w.sim.reanudar).not.toHaveBeenCalled();
    expect(w.sim.cerrarCancelacion).not.toHaveBeenCalled();
  });

  it("C11 · un pago de la suscripción cancelada reactiva una suspendida y deja la cancelación puesta", async () => {
    const w = await cancelada({ estado: "suspendida", suspendidaPor: "cancelacion", cancelarAlFinal: undefined });
    expect(await aplicar(w, pagoPre1(w))).toBe(1);
    const sub = await subDe(w);
    expect(sub).toMatchObject({ estado: "activa", cancelarAlFinal: true, periodoFin: "2027-01-15T12:00:00.000Z", suscripcionExternaCancelada: "pre-1" });
    expect(Object.keys(sub)).not.toContain("suspendidaPor");
    expect(await deEvento(w, "cuenta_reactivada")).toHaveLength(2);
  });
});

describe("#65 RF-23 · el pago manual tras la cancelación de la pasarela", () => {
  it("C16 · el pago manual del plan contratado tras la cancelación de la pasarela no hereda la cancelación", async () => {
    // como lo deja Contratar: en mora, con la cancelación puesta y el plan pedido
    const w = await cancelada({ ...EN_MORA, cancelarAlFinal: true, planProximo: "profesional" });
    const pago = { tipo: "pago_confirmado", orgId: w.A, idExterno: "cob-manual-40", monto: "117810", moneda: "CLP", fecha: "2026-12-15", periodo: "2026-12" } as EventoCobro;
    expect(await (w.app as any).cobro.aplicar("manual", [pago])).toBe(1);

    const sub = await subDe(w);
    expect(sub).toMatchObject({ estado: "activa", proveedor: "manual", planId: "profesional", periodoFin: "2027-02-10T12:00:00.000Z" });
    for (const clave of ["cancelarAlFinal", "suscripcionExterna", "suscripcionExternaCancelada"]) expect(Object.keys(sub), clave).not.toContain(clave);

    const cuenta = await verCuenta(w);
    expect(cuenta.status).toBe(200);
    expect(Object.keys(await cuenta.json())).not.toContain("volverAContratar");

    const res = await contratar(w, "profesional");
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual(YA);
    expect(w.sim.iniciar).not.toHaveBeenCalled();

    // la tarea sí pasa por la cuenta: el período manual vencido entra en mora, no se cierra por cancelación
    const corrida = await correrCobros(w, "2027-02-11T12:00:00.000Z");
    expect(corrida.enMora).toBe(1);
    const despues = await subDe(w);
    expect(despues.estado).toBe("pago_pendiente");
    expect(despues.suspendidaPor).not.toBe("cancelacion");
    expect(w.sim.cerrarCancelacion).not.toHaveBeenCalled();
    expect((await deEvento(w, "cuenta_suspendida")).filter((a) => a.cuerpo.includes("plan cancelado"))).toEqual([]);
  });
});
