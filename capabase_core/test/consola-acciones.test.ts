/**
 * RF-16 · acciones de la consola sobre una empresa (suspender, reactivar, cambiar plan, extender la prueba, pago manual y
 * sincronizar), siempre con motivo y con huella en las dos bitácoras (RN-04). Datos inventados; el correo es un doble y la
 * base un MemoryStore, nunca red. C27, C28 y C29 se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { hashPassword } from "../src/auth/auth";
import { RUTAS } from "../src/api/rutas";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

const T = Date.parse("2026-12-01T12:00:00.000Z");
const D = 86_400_000;
const IP = "203.0.113.7";
const M5 = '{"error":"Tu sesión terminó. Vuelve a entrar."}';
const MOTIVO = "Motivo de prueba";
const M = { motivo: MOTIVO };
const PAGO = { monto: "45000", fecha: "2026-11-30", medio: "transferencia", periodo: "2026-12" };

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

type Handlers = ReturnType<typeof createHandlers>;
type Reg = Record<string, any>;
type Ent = { id: string } & Record<string, any>;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; ip?: string } = {}) {
  const [camino, consulta] = ruta.split("?");
  const esForm = typeof FormData !== "undefined" && init.body instanceof FormData;
  const req = new Request(`http://localhost/api/${camino}${consulta ? `?${consulta}` : ""}`, {
    method: metodo,
    headers: {
      "x-forwarded-for": init.ip ?? IP,
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.body !== undefined && !esForm ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body === undefined ? undefined : esForm ? (init.body as FormData) : JSON.stringify(init.body),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: camino.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const enT = (ms: number) => vi.setSystemTime(ms);

const dirs: string[] = [];
interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  enviar: ReturnType<typeof vi.fn>;
  ctl: { error?: string };
  A: { oid: string; uid: string; cookie: string };
  B: { oid: string; uid: string; cookie: string };
  olga: { cookie: string; id: string };
  pablo: { cookie: string; id: string };
}

async function mundo(): Promise<Mundo> {
  enT(T);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "consola-acc-"));
  dirs.push(dir);
  const ctl: { error?: string } = {};
  const enviar = vi.fn(async (_m: unknown) => {
    if (ctl.error) throw new Error(ctl.error);
  });
  const correo = { proveedor: "brevo", enviar } as unknown as Correo;
  const store = new MemoryStore();
  // RF-56 cambió la semilla: este archivo mide otra cosa y sigue con los tres planes de antes (RO-99)
  for (const [i, [id, nombre, trabajosMes, miembros]] of ([["inicial", "Inicial", 30, 3], ["profesional", "Profesional", 150, 10], ["empresa", "Empresa", 1000, 50]] as const).entries())
    await store.collection<any>("planes").insert({ id, nombre, descripcion: "", precioMensual: "", limites: { trabajosMes, miembros }, visible: true, orden: i + 1 });
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo });
  await app.whenReady();
  const h = createHandlers(app);
  const reg = async (orgName: string, name: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name, email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    return { oid: j.org.id as string, uid: j.user.id as string, cookie: cookieDe(res) };
  };
  const A = await reg("Empresa Prueba A", "Ana Admin", "admin-a@prueba.test");
  await store.collection<Ent>("users").insert({ id: "u_eva", orgId: A.oid, email: "editor-a@prueba.test", name: "Eva Editora", role: "editor", passwordHash: await hashPassword("secreta123"), createdAt: new Date(T).toISOString() });
  const B = await reg("Empresa Prueba B", "Bruno Admin", "admin-b@prueba.test");
  const olga = await entrarComoOperador(app, h, { email: "olga@prueba.test", nombre: "Olga Operadora", ip: IP });
  const pablo = await entrarComoOperador(app, h, { email: "pablo@prueba.test", nombre: "Pablo Operador", ip: IP });
  enviar.mockClear();
  return { app, h, store, enviar, ctl, A, B, olga, pablo };
}

const subDe = async (w: Mundo, oid: string) => {
  const l = await w.store.paraEmpresa(oid).collection<Ent>("suscripciones").find();
  expect(l).toHaveLength(1);
  return l[0];
};
const cobrosDe = (w: Mundo, oid: string) => w.store.paraEmpresa(oid).collection<Ent>("cobros").find();
const avisosDe = (w: Mundo, oid: string) => w.store.paraEmpresa(oid).collection<Ent>("avisos").find();
const bitPlat = (w: Mundo) => w.store.collection<Ent>("bitacora_plataforma").find();
const bitEmpresa = (w: Mundo, oid: string) => w.store.paraEmpresa(oid).collection<Ent>("org_audit").find();
const foto = async (w: Mundo) =>
  structuredClone({
    planes: await w.store.collection<Ent>("planes").find(),
    subA: await subDe(w, w.A.oid),
    subB: await subDe(w, w.B.oid),
    cobrosA: await cobrosDe(w, w.A.oid),
    cobrosB: await cobrosDe(w, w.B.oid),
    avisosA: await avisosDe(w, w.A.oid),
    avisosB: await avisosDe(w, w.B.oid),
    bitPlat: await bitPlat(w),
    bitA: await bitEmpresa(w, w.A.oid),
    bitB: await bitEmpresa(w, w.B.oid),
  });
const accion = (w: Mundo, oid: string, nombre: string, body: unknown, cookie = w.olga.cookie) => llamar(w.h, "POST", `plataforma/orgs/${oid}/${nombre}`, { cookie, body });
const cuentaDe = async (w: Mundo, cookie: string) => (await llamar(w.h, "GET", "account", { cookie })).json() as Promise<Reg>;
const insertarCobro = (w: Mundo, oid: string, id: string, extra: Reg = {}) =>
  w.store.paraEmpresa(oid).collection<Ent>("cobros").insert({ id, orgId: oid, monto: "45000", moneda: "CLP", estado: "pagado", proveedor: "manual", fecha: "2026-11-30", periodo: "2026-12", medio: "transferencia", registradoPor: w.olga.id, ...extra });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  enT(T);
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

const RUTAS_RF16: Array<[string, string]> = [
  ["POST", "plataforma/orgs/:id/suspend"],
  ["POST", "plataforma/orgs/:id/reactivate"],
  ["POST", "plataforma/orgs/:id/change-plan"],
  ["POST", "plataforma/orgs/:id/extend-trial"],
  ["POST", "plataforma/orgs/:id/payments"],
  ["POST", "plataforma/orgs/:id/sync"],
  ["GET", "plataforma/plans"],
  ["POST", "plataforma/plans"],
  ["PATCH", "plataforma/plans/:id"],
  ["GET", "plataforma/payments"],
  ["PATCH", "plataforma/payments/:id"],
  ["PUT", "plataforma/payments/:id/invoice"],
  ["GET", "plataforma/notifications"],
  ["POST", "plataforma/notifications/:id/retry"],
  ["GET", "plataforma/audit"],
];

const pdf = () => {
  const f = new FormData();
  f.set("folio", "F-100");
  f.set("file", new File([new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a])], "factura.pdf", { type: "application/pdf" }));
  return f;
};

describe("RF-16 · acciones de la consola", () => {
  it("C1 · las 15 rutas de la consola están en RUTAS con la marca de operador", () => {
    for (const [metodo, patron] of RUTAS_RF16) {
      const con = RUTAS.filter((r) => r.metodo === metodo && r.patron === patron);
      expect(con, `${metodo} ${patron}`).toHaveLength(1);
      expect(con[0].operador).toBe(true);
    }
    expect(RUTAS.filter((r) => r.metodo === "DELETE" && r.patron === "plataforma/plans/:id")).toHaveLength(0);
  });

  it("C2 · sin sesión de operador activa o desde otra IP, sin efectos", async () => {
    const w = await mundo();
    await insertarCobro(w, w.A.oid, "cobA");
    await w.store.paraEmpresa(w.A.oid).collection<Ent>("avisos").insert({ id: "avA", orgId: w.A.oid, uid: w.A.uid, evento: "cuenta_suspendida", canal: "correo", estado: "fallido", intentos: 1, asunto: "a", cuerpo: "c", clave: "k_avA", creado: new Date(T).toISOString(), error: "x" });
    await w.store.collection<Ent>("operadores").update(w.pablo.id, (o) => void (o.activo = false));
    const llamadas: Array<[string, string, () => unknown]> = [
      ["POST", `plataforma/orgs/${w.A.oid}/suspend`, () => M],
      ["POST", `plataforma/orgs/${w.A.oid}/reactivate`, () => M],
      ["POST", `plataforma/orgs/${w.A.oid}/change-plan`, () => ({ planId: "empresa", ...M })],
      ["POST", `plataforma/orgs/${w.A.oid}/extend-trial`, () => ({ dias: 7, ...M })],
      ["POST", `plataforma/orgs/${w.A.oid}/payments`, () => ({ ...PAGO, ...M })],
      ["POST", `plataforma/orgs/${w.A.oid}/sync`, () => M],
      ["GET", "plataforma/plans", () => undefined],
      ["POST", "plataforma/plans", () => ({ id: "a_medida", nombre: "A medida", descripcion: "", precioMensual: "90000", limites: { trabajosMes: 500, miembros: 20 }, visible: false, orden: 4 })],
      ["PATCH", "plataforma/plans/profesional", () => ({ visible: false })],
      ["GET", "plataforma/payments", () => undefined],
      ["PATCH", "plataforma/payments/cobA", () => ({ estado: "anulado", ...M })],
      ["PUT", "plataforma/payments/cobA/invoice", pdf],
      ["GET", "plataforma/notifications", () => undefined],
      ["POST", "plataforma/notifications/avA/retry", () => ({})],
      ["GET", "plataforma/audit", () => undefined],
    ];
    expect(llamadas).toHaveLength(15);
    const antes = await foto(w);
    for (const cookie of [undefined, w.A.cookie, w.pablo.cookie]) {
      for (const [metodo, ruta, cuerpo] of llamadas) {
        const res = await llamar(w.h, metodo, ruta, { cookie, body: cuerpo() });
        expect(res.status, `${metodo} ${ruta}`).toBe(401);
        expect(await res.text()).toBe(M5);
      }
    }
    vi.stubEnv("CAPABASE_OPERADOR_IPS", IP);
    for (const [metodo, ruta, cuerpo] of llamadas) {
      const res = await llamar(w.h, metodo, ruta, { cookie: w.olga.cookie, body: cuerpo(), ip: "192.0.2.1" });
      expect(res.status, `${metodo} ${ruta}`).toBe(404);
      expect(await res.text()).toBe('{"error":"Ruta no encontrada"}');
    }
    expect(await foto(w)).toEqual(antes);
    expect(w.enviar).not.toHaveBeenCalled();
  });

  it("C3 · suspender con motivo deja las dos bitácoras", async () => {
    const w = await mundo();
    const antes = await foto(w);
    const res = await accion(w, w.A.oid, "suspend", M);
    expect(res.status).toBe(200);
    const sub = await subDe(w, w.A.oid);
    expect(sub.estado).toBe("suspendida");
    expect(sub.suspendidaPor).toBe("operador");
    const cuenta = await cuentaDe(w, w.A.cookie);
    expect(cuenta.estado).toBe("suspendida");
    expect(cuenta.motivoSuspension).toBe("operador");
    const plat = await bitPlat(w);
    expect(plat).toHaveLength(antes.bitPlat.length + 1);
    expect(plat[plat.length - 1]).toMatchObject({ operadorId: w.olga.id, accion: "suspend", orgId: w.A.oid, motivo: MOTIVO });
    const bit = await bitEmpresa(w, w.A.oid);
    expect(bit).toHaveLength(antes.bitA.length + 1);
    const nueva = bit.find((e) => !antes.bitA.some((x: Reg) => x.id === e.id))!;
    expect(nueva.detail).toContain(MOTIVO);
    expect(nueva.by).toContain("Olga Operadora");
    expect(await subDe(w, w.B.oid)).toEqual(antes.subB);
  });

  it("C4 · suspender avisa a los admins con el motivo escrito", async () => {
    const w = await mundo();
    expect((await accion(w, w.A.oid, "suspend", M)).status).toBe(200);
    const susp = (await avisosDe(w, w.A.oid)).filter((a) => a.evento === "cuenta_suspendida");
    const correo = susp.find((a) => a.canal === "correo" && a.uid === w.A.uid);
    expect(correo).toBeDefined();
    expect(correo!.asunto).toBe("Tu cuenta quedó suspendida");
    expect(correo!.cuerpo).toBe("La cuenta de Empresa Prueba A en Producto Prueba quedó suspendida (Motivo de prueba). Puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan en https://app.prueba.test/configuracion/plan.");
    expect(susp.some((a) => a.uid === "u_eva")).toBe(false);
    expect((await avisosDe(w, w.B.oid)).filter((a) => a.evento === "cuenta_suspendida")).toHaveLength(0);
  });

  it("C5 · reactivar deja la cuenta activa y avisa", async () => {
    const w = await mundo();
    const { periodoInicio, periodoFin } = await subDe(w, w.A.oid);
    expect((await accion(w, w.A.oid, "suspend", M)).status).toBe(200);
    enT(T + 1000);
    const platAntes = (await bitPlat(w)).length;
    const bitAntes = (await bitEmpresa(w, w.A.oid)).length;
    const res = await accion(w, w.A.oid, "reactivate", M);
    expect(res.status).toBe(200);
    const sub = await subDe(w, w.A.oid);
    expect(sub.estado).toBe("activa");
    expect(sub.suspendidaPor).toBeUndefined();
    expect(sub.periodoInicio).toBe(periodoInicio);
    expect(sub.periodoFin).toBe(periodoFin);
    const cuenta = await cuentaDe(w, w.A.cookie);
    expect(cuenta.estado).toBe("activa");
    expect(cuenta.motivoSuspension).toBeUndefined();
    const plat = await bitPlat(w);
    expect(plat).toHaveLength(platAntes + 1);
    expect(plat.filter((e) => e.accion === "reactivate" && e.orgId === w.A.oid)).toHaveLength(1);
    const bit = await bitEmpresa(w, w.A.oid);
    expect(bit).toHaveLength(bitAntes + 1);
    expect(bit.filter((e) => String(e.detail ?? "").includes(MOTIVO)).length).toBeGreaterThanOrEqual(2);
    const reac = (await avisosDe(w, w.A.oid)).find((a) => a.evento === "cuenta_reactivada" && a.uid === w.A.uid && a.canal === "correo");
    expect(reac?.cuerpo).toBe("La cuenta de Empresa Prueba A en Producto Prueba está activa otra vez.");
    enT(T + 2000);
    expect((await accion(w, w.A.oid, "suspend", M)).status).toBe(200);
    const correos = (await avisosDe(w, w.A.oid)).filter((a) => a.evento === "cuenta_suspendida" && a.canal === "correo" && a.uid === w.A.uid);
    expect(correos).toHaveLength(2);
  });

  it("C6 · suspender dos veces o reactivar sin suspender da 409", async () => {
    const w = await mundo();
    expect((await accion(w, w.A.oid, "suspend", M)).status).toBe(200);
    enT(T + 1000);
    const antes = await foto(w);
    expect((await accion(w, w.A.oid, "suspend", M)).status).toBe(409);
    expect((await accion(w, w.B.oid, "reactivate", M)).status).toBe(409);
    expect(await foto(w)).toEqual(antes);
  });

  it("C7 · cambiar el plan de una empresa desde ya", async () => {
    const w = await mundo();
    await w.store.collection<Ent>("planes").insert({ id: "a_medida", nombre: "A medida", descripcion: "", precioMensual: "", limites: { trabajosMes: 500, miembros: 20 }, visible: false, orden: 4 });
    const inicial = await subDe(w, w.A.oid);
    expect(inicial.planId).toBe("profesional");
    const casos: Array<[string, { trabajosMes: number; miembros: number }]> = [
      ["empresa", { trabajosMes: 1000, miembros: 50 }],
      ["a_medida", { trabajosMes: 500, miembros: 20 }],
    ];
    for (const [planId, limites] of casos) {
      const res = await accion(w, w.A.oid, "change-plan", { planId, ...M });
      expect(res.status, planId).toBe(200);
      const cuenta = await cuentaDe(w, w.A.cookie);
      expect(cuenta.plan.id).toBe(planId);
      expect(cuenta.limites).toEqual(limites);
      expect(cuenta.estado).toBe("prueba");
      expect((await subDe(w, w.A.oid)).pruebaHasta).toBe(inicial.pruebaHasta);
    }
    expect((await accion(w, w.A.oid, "change-plan", { planId: "no_existe", ...M })).status).toBe(400);
    expect((await subDe(w, w.A.oid)).planId).toBe("a_medida");
    expect((await bitPlat(w)).filter((e) => e.accion === "change-plan")).toHaveLength(2);
  });

  it("C8 · extender la prueba", async () => {
    const w = await mundo();
    const res = await accion(w, w.A.oid, "extend-trial", { dias: 7, ...M });
    expect(res.status).toBe(200);
    const sub = await subDe(w, w.A.oid);
    expect(new Date(sub.pruebaHasta).getTime()).toBe(T + 21 * D);
    expect(new Date(sub.periodoFin).getTime()).toBe(T + 21 * D);
    expect((await cuentaDe(w, w.A.cookie)).pruebaDiasRestantes).toBe(21);
    for (const dias of [0, -1, 2.5, "7"]) {
      expect((await accion(w, w.A.oid, "extend-trial", { dias, ...M })).status, String(dias)).toBe(400);
    }
    const hasta = (await subDe(w, w.A.oid)).pruebaHasta;
    const sus = w.store.paraEmpresa(w.A.oid).collection<Ent>("suscripciones");
    for (const cambio of [{ estado: "activa" }, { estado: "suspendida", suspendidaPor: "fin_prueba" }]) {
      await sus.update(sub.id, (x) => void Object.assign(x, cambio));
      expect((await accion(w, w.A.oid, "extend-trial", { dias: 7, ...M })).status, JSON.stringify(cambio)).toBe(409);
      const ahora = await subDe(w, w.A.oid);
      expect(ahora.pruebaHasta).toBe(hasta);
      expect(ahora.estado).toBe(cambio.estado);
    }
  });

  it("C9 · registrar un pago manual", async () => {
    const w = await mundo();
    const antes = await foto(w);
    const res = await accion(w, w.A.oid, "payments", { ...PAGO, ...M });
    expect(res.status).toBe(201);
    const cobros = await cobrosDe(w, w.A.oid);
    expect(cobros).toHaveLength(1);
    expect(cobros[0].orgId).toBe(w.A.oid);
    expect(cobros[0].monto === "45000").toBe(true);
    expect(cobros[0]).toMatchObject({ moneda: "CLP", estado: "pagado", proveedor: "manual", fecha: "2026-11-30", periodo: "2026-12", medio: "transferencia", registradoPor: w.olga.id });
    expect((await subDe(w, w.A.oid)).estado).toBe("activa");
    const plat = await bitPlat(w);
    expect(plat).toHaveLength(antes.bitPlat.length + 1);
    expect(plat[plat.length - 1].accion).toBe("payments");
    expect(await bitEmpresa(w, w.A.oid)).toHaveLength(antes.bitA.length + 1);
  });

  it("C10 · un pago con datos inválidos no se registra", async () => {
    const w = await mundo();
    const base = { ...PAGO, ...M };
    const malos: Array<Reg> = [{ monto: 45000 }, { monto: "45000.5" }, { monto: "045000" }, { monto: "45.000" }, { monto: "" }, { medio: "" }, { fecha: "30-11-2026" }, { periodo: "2026-13" }];
    const platAntes = (await bitPlat(w)).length;
    for (const cambio of malos) {
      const res = await accion(w, w.A.oid, "payments", { ...base, ...cambio });
      expect(res.status, JSON.stringify(cambio)).toBe(400);
    }
    expect(await cobrosDe(w, w.A.oid)).toEqual([]);
    expect(await bitPlat(w)).toHaveLength(platAntes);
  });

  it("C11 · sin motivo no hay acción (RN-04)", async () => {
    const w = await mundo();
    await insertarCobro(w, w.A.oid, "cobMan");
    const antes = await foto(w);
    const acciones: Array<[string, string, string, Reg]> = [
      ["POST", `plataforma/orgs/${w.A.oid}/suspend`, "suspend", {}],
      ["POST", `plataforma/orgs/${w.A.oid}/reactivate`, "reactivate", {}],
      ["POST", `plataforma/orgs/${w.A.oid}/change-plan`, "change-plan", { planId: "empresa" }],
      ["POST", `plataforma/orgs/${w.A.oid}/extend-trial`, "extend-trial", { dias: 7 }],
      ["POST", `plataforma/orgs/${w.A.oid}/payments`, "payments", PAGO],
      ["POST", `plataforma/orgs/${w.A.oid}/sync`, "sync", {}],
      ["PATCH", "plataforma/payments/cobMan", "anular", { estado: "anulado" }],
    ];
    let n = 0;
    for (const [metodo, ruta, nombre, cuerpo] of acciones) {
      for (const motivo of [undefined, "", "   "]) {
        const res = await llamar(w.h, metodo, ruta, { cookie: w.olga.cookie, body: motivo === undefined ? cuerpo : { ...cuerpo, motivo } });
        const j = await res.json();
        expect(res.status, `${nombre} ${JSON.stringify(motivo)}`).toBe(400);
        expect(typeof j.error === "string" && j.error.length > 0).toBe(true);
        n++;
      }
    }
    expect(n).toBe(21);
    expect(await foto(w)).toEqual(antes);
  });

  it("un cuerpo literal null da el mismo 400 que un cuerpo sin motivo", async () => {
    const w = await mundo();
    await insertarCobro(w, w.A.oid, "cobMan");
    const antes = await foto(w);
    const acciones: Array<[string, string]> = [
      ["POST", `plataforma/orgs/${w.A.oid}/suspend`],
      ["PATCH", "plataforma/payments/cobMan"],
      ["POST", `plataforma/orgs/${w.A.oid}/impersonate`],
    ];
    for (const [metodo, ruta] of acciones) {
      const vacio = await llamar(w.h, metodo, ruta, { cookie: w.olga.cookie, body: {} });
      const nulo = await llamar(w.h, metodo, ruta, { cookie: w.olga.cookie, body: null });
      expect(vacio.status, ruta).toBe(400);
      expect(nulo.status, ruta).toBe(400);
      expect((await nulo.json()).error, ruta).toBe((await vacio.json()).error);
    }
    expect(await foto(w)).toEqual(antes);
  });

  it("C12 · empresa inexistente da 404", async () => {
    const w = await mundo();
    const cuerpos: Array<[string, Reg]> = [
      ["suspend", M],
      ["reactivate", M],
      ["change-plan", { planId: "empresa", ...M }],
      ["extend-trial", { dias: 7, ...M }],
      ["payments", { ...PAGO, ...M }],
      ["sync", M],
    ];
    const antes = (await bitPlat(w)).length;
    for (const [nombre, cuerpo] of cuerpos) {
      const res = await accion(w, "org_inexistente", nombre, cuerpo);
      expect(res.status, nombre).toBe(404);
      expect(await res.text()).toBe('{"error":"La organización no existe"}');
    }
    expect(await bitPlat(w)).toHaveLength(antes);
  });

  it("C13 · sincronizar con cobro manual no cambia nada y queda en bitácora", async () => {
    const w = await mundo();
    const antes = await foto(w);
    const res = await accion(w, w.A.oid, "sync", M);
    expect(res.status).toBe(200);
    expect(await subDe(w, w.A.oid)).toEqual(antes.subA);
    expect(await cobrosDe(w, w.A.oid)).toEqual(antes.cobrosA);
    const plat = await bitPlat(w);
    expect(plat).toHaveLength(antes.bitPlat.length + 1);
    expect(plat[plat.length - 1]).toMatchObject({ accion: "sync", orgId: w.A.oid });
    const bit = await bitEmpresa(w, w.A.oid);
    expect(bit).toHaveLength(antes.bitA.length + 1);
    expect(bit.some((e) => String(e.detail ?? "").includes(MOTIVO))).toBe(true);
  });
});
