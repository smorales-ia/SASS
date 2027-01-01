/**
 * RF-20 · cobro manual: `POST account/subscribe` (orden fijo de comprobaciones, plan próximo, instrucciones de pago y aviso a
 * los operadores), los reintentos de esos correos por el id del operador y el pago del operador aplicado como
 * `pago_confirmado`. Datos inventados; el correo es un doble, el cobro de otra pasarela es un simulado con espías y la
 * base un MemoryStore, nunca red. C23 se mide con comandos (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { hashPassword } from "../src/auth/auth";
import { RUTAS } from "../src/api/rutas";
import type { Pack } from "../src/types";
import type { EventoCobro, ProveedorCobro } from "../src/cobro/proveedor";
import { entrarComoOperador } from "./ayudantes/operador";
import { correoCon, correosCon } from "./ayudantes/correos";

const T = Date.parse("2026-12-21T15:00:00.000Z");
const IP = "203.0.113.7";
const INSTRUCCIONES = "Te contactaremos para coordinar el pago.";
const CUERPO_C1 = `{"tipo":"instrucciones","texto":"${INSTRUCCIONES}"}`;
const FIN_PRUEBA = "2026-12-30T00:00:00.000Z";
const PERFIL = { razonSocial: "Empresa Prueba SpA", rut: "11.111.111-1", giro: "Servicios", direccion: "Calle Prueba 123", comuna: "Santiago", correoFacturacion: "facturas@prueba.test" };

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
  const req = new Request(`http://localhost/api/${camino}${consulta ? `?${consulta}` : ""}`, {
    method: metodo,
    headers: {
      "x-forwarded-for": init.ip ?? IP,
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: camino.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));

function simulado() {
  const espias = {
    iniciar: vi.fn(async (..._a: unknown[]): Promise<unknown> => ({ tipo: "redirigir", url: "https://pago.ejemplo.test/p-1" })),
    cambiarPlan: vi.fn(async (..._a: unknown[]) => undefined),
    cancelar: vi.fn(async (..._a: unknown[]) => undefined),
    reanudar: vi.fn(async (..._a: unknown[]) => undefined),
    procesarNotificacion: vi.fn(async (..._a: unknown[]): Promise<EventoCobro[]> => []),
    sincronizar: vi.fn(async (..._a: unknown[]): Promise<EventoCobro[]> => []),
  };
  return { id: "ensayo", ...espias } as unknown as ProveedorCobro & typeof espias;
}
type Simulado = ReturnType<typeof simulado>;

const dirs: string[] = [];
interface Persona {
  id: string;
  cookie: string;
}
interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  enviar: ReturnType<typeof vi.fn>;
  ctl: { error?: string };
  sim: Simulado | null;
  oid: string;
  admin: Persona;
  editor: Persona;
  lector: Persona;
  op1: Persona;
  op2: Persona;
}

async function mundo(o: { sim?: boolean; operadorExtra?: boolean } = {}): Promise<Mundo> {
  vi.setSystemTime(T);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "cobro-manual-"));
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
  const sim = o.sim ? simulado() : null;
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, ...(sim ? { cobro: sim } : {}) } as never);
  await app.whenReady();
  const planes = store.collection<Ent>("planes");
  await planes.update("inicial", (x) => void (x.precioMensual = "45000"));
  await planes.update("profesional", (x) => void (x.precioMensual = "90000"));
  await planes.insert({ id: "especial", nombre: "Especial", descripcion: "", precioMensual: "120000", limites: { trabajosMes: 100, miembros: 10 }, visible: false, orden: 4 });
  await planes.insert({ id: "a_convenir", nombre: "A convenir", descripcion: "", precioMensual: "", limites: { trabajosMes: 100, miembros: 50 }, visible: true, orden: 5 });
  const h = createHandlers(app);
  const res = await llamar(h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Ana Prueba", email: "admin@prueba.test", password: "secreta123" } });
  expect(res.status).toBe(201);
  const j = await res.json();
  const oid = j.org.id as string;
  await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
  await store.collection<Ent>("orgs").update(oid, (x) => void (x.perfilFacturacion = structuredClone(PERFIL)));
  await store.paraEmpresa(oid).collection<Ent>("suscripciones").update(`sus_${oid}`, (s) => {
    s.planId = "profesional";
    s.estado = "prueba";
    s.pruebaHasta = FIN_PRUEBA;
    s.periodoFin = FIN_PRUEBA;
  });
  const miembro = async (id: string, email: string, role: string) => {
    await store.collection<Ent>("users").insert({ id, orgId: oid, email, name: id, role, passwordHash: await hashPassword("secreta123"), createdAt: new Date(T).toISOString(), correoVerificado: true });
    const r = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta123" } });
    expect(r.status).toBe(200);
    return { id, cookie: cookieDe(r) };
  };
  const editor = await miembro("u_editor", "editor@prueba.test", "editor");
  const lector = await miembro("u_lector", "lector@prueba.test", "lector");
  const op1 = await entrarComoOperador(app, h, { email: "op1@ejemplo.test", nombre: "Operador Uno", ip: IP });
  const op2 = await entrarComoOperador(app, h, { email: "op2@ejemplo.test", nombre: "Operador Dos", ip: IP });
  await store.collection<Ent>("operadores").update(op2.id, (x) => void (x.activo = false));
  await esperaReal(60); // los correos de verificación del registro no son de esta prueba
  enviar.mockClear();
  return { app, h, store, enviar, ctl, sim, oid, admin: { id: j.user.id, cookie: cookieDe(res) }, editor, lector, op1: { id: op1.id, cookie: op1.cookie }, op2: { id: op2.id, cookie: op2.cookie } };
}

const subCol = (w: Mundo) => w.store.paraEmpresa(w.oid).collection<Ent>("suscripciones");
const subDe = async (w: Mundo) => (await subCol(w).find())[0];
const fijarSub = (w: Mundo, cambios: Reg) => subCol(w).update(`sus_${w.oid}`, (s) => void Object.assign(s, cambios));
const cobrosDe = (w: Mundo) => w.store.paraEmpresa(w.oid).collection<Ent>("cobros").find();
const avisosDe = (w: Mundo) => w.store.paraEmpresa(w.oid).collection<Ent>("avisos").find();
const pedidos = async (w: Mundo) => (await avisosDe(w)).filter((a) => a.evento === "operador_pago_manual");
const eventosCobro = (w: Mundo) => w.store.collection<Ent>("eventos_cobro").find();
const contratar = (w: Mundo, planId: unknown, cookie = w.admin.cookie) => llamar(w.h, "POST", "account/subscribe", { cookie, body: planId === undefined ? {} : { planId } });
const mensajes = (w: Mundo) => (w.enviar.mock.calls as Array<[{ para: string; asunto: string; texto: string }]>).map(([m]) => m);
/** El correo del pedido de plan al operador activo: se busca por asunto y destinatario, no por posición (RO-99) */
const PEDIDO_A_OP1 = { asunto: "Pedido de plan con pago manual", para: "op1@ejemplo.test" };
const sinPerfil = (w: Mundo) => w.store.collection<Ent>("orgs").update(w.oid, (x) => void delete x.perfilFacturacion);
const usuario = (w: Mundo, id: string, email: string, role: string, extra: Reg = {}) =>
  w.store.collection<Ent>("users").insert({ id, orgId: w.oid, email, name: id, role, passwordHash: "x", createdAt: new Date(T).toISOString(), correoVerificado: true, ...extra });

/** «Sin efectos»: la suscripción igual, `cobros` vacía, ningún pedido a operadores y el correo sin llamadas */
async function sinEfectos(w: Mundo, antes: Reg, caso: string) {
  expect(await subDe(w), caso).toEqual(antes);
  expect(await cobrosDe(w), caso).toEqual([]);
  expect(await pedidos(w), caso).toEqual([]);
  expect(w.enviar, caso).not.toHaveBeenCalled();
}
async function esperar(w: Mundo, res: Response, status: number, error: string, caso: string) {
  expect(res.status, caso).toBe(status);
  expect(await res.text(), caso).toBe(`{"error":"${error}"}`);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T);
  vi.stubEnv("CAPABASE_APP_URL", "https://app.ejemplo.test");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_COBRO", "");
  vi.stubEnv("CAPABASE_COBRO_INSTRUCCIONES", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-20 · cobro manual", () => {
  it("C1 · instrucciones por omisión y plan próximo guardado", async () => {
    for (const valor of [undefined, ""]) {
      if (valor === undefined) delete process.env.CAPABASE_COBRO_INSTRUCCIONES;
      else vi.stubEnv("CAPABASE_COBRO_INSTRUCCIONES", valor);
      const w = await mundo();
      const antes = await subDe(w);
      const res = await contratar(w, "inicial");
      expect(res.status, String(valor)).toBe(200);
      expect(await res.text(), String(valor)).toBe(CUERPO_C1);
      const sub = await subDe(w);
      expect(sub, String(valor)).toMatchObject({ planProximo: "inicial", planId: "profesional", estado: "prueba", pruebaHasta: antes.pruebaHasta, periodoInicio: antes.periodoInicio, periodoFin: antes.periodoFin });
      expect(await cobrosDe(w), String(valor)).toEqual([]);
    }
  });

  it("C2 · instrucciones de la variable", async () => {
    vi.stubEnv("CAPABASE_COBRO_INSTRUCCIONES", "Transfiere a la cuenta 000-000 del Banco Ejemplo");
    const w = await mundo();
    const res = await contratar(w, "inicial");
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('{"tipo":"instrucciones","texto":"Transfiere a la cuenta 000-000 del Banco Ejemplo"}');
  });

  it("C3 · avisa solo a los operadores activos, sin guardar su correo", async () => {
    const w = await mundo();
    expect((await contratar(w, "inicial")).status).toBe(200);
    const m = mensajes(w);
    expect(m).toHaveLength(1);
    const pedido = correoCon(m, PEDIDO_A_OP1);
    expect(pedido.para).toBe("op1@ejemplo.test");
    expect(pedido.asunto).toBe("Pedido de plan con pago manual");
    expect(pedido.texto.startsWith("Empresa Prueba pidió el plan Inicial. Coordina el pago y regístralo en la consola: https://app.ejemplo.test/plataforma")).toBe(true);
    expect(pedido.texto.endsWith(".")).toBe(true);
    const regs = await pedidos(w);
    expect(regs).toHaveLength(1);
    expect(regs[0].canal).toBe("correo");
    expect(regs[0].operadorId).toBe(w.op1.id);
    expect(regs[0].uid).toBeUndefined();
    expect(JSON.stringify(regs[0]).includes("op1@ejemplo.test")).toBe(false);
    expect(regs.filter((a) => a.canal === "app")).toEqual([]);
  });

  it("C4 · cada pedido avisa y el plan actual no queda como próximo", async () => {
    const w = await mundo();
    expect((await contratar(w, "inicial")).status).toBe(200);
    expect((await contratar(w, "profesional")).status).toBe(200);
    const m = mensajes(w);
    expect(m).toHaveLength(2);
    for (const x of m) expect(x.para).toBe("op1@ejemplo.test");
    // dos pedidos con el mismo asunto y destinatario: dentro de ellos el orden de envío es lo que se mide
    expect(correosCon(m, PEDIDO_A_OP1)[1].texto.startsWith("Empresa Prueba pidió el plan Profesional.")).toBe(true);
    const sub = await subDe(w);
    expect(sub.planId).toBe("profesional");
    expect(sub.planProximo).toBeUndefined();
  });

  it("C5 · sin operadores activos contratar responde igual", async () => {
    const w = await mundo();
    await w.store.collection<Ent>("operadores").update(w.op1.id, (x) => void (x.activo = false));
    const res = await contratar(w, "inicial");
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(CUERPO_C1);
    expect(w.enviar).not.toHaveBeenCalled();
    expect(await pedidos(w)).toEqual([]);
    expect((await subDe(w)).planProximo).toBe("inicial");
  });

  it("C6 · el correo caído no cambia la respuesta", async () => {
    const w = await mundo();
    w.ctl.error = "caído";
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const res = await contratar(w, "inicial");
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(CUERPO_C1);
    const regs = await pedidos(w);
    expect(regs).toHaveLength(1);
    expect(regs[0]).toMatchObject({ estado: "pendiente", intentos: 1, error: "caído", operadorId: w.op1.id });
  });

  it("C7 · solo un admin contrata", async () => {
    const w = await mundo();
    const antes = structuredClone(await subDe(w));
    const sop = await llamar(w.h, "POST", `plataforma/orgs/${w.oid}/impersonate`, { cookie: w.op1.cookie, body: { motivo: "Revisión de prueba" } });
    expect(sop.status).toBe(200);
    w.enviar.mockClear();
    for (const [quien, cookie] of [["editor", w.editor.cookie], ["lector", w.lector.cookie], ["soporte", cookieDe(sop)]]) {
      await esperar(w, await contratar(w, "inicial", cookie), 403, "Tu rol no permite esta acción", quien);
      await sinEfectos(w, antes, quien);
    }
  });

  it("C8 · sin correo confirmado no se contrata", async () => {
    const w = await mundo();
    await w.store.collection<Ent>("users").update(w.admin.id, (u) => void (u.correoVerificado = false));
    const antes = structuredClone(await subDe(w));
    await esperar(w, await contratar(w, "inicial"), 403, "Confirma tu correo para continuar", "sin verificar");
    await sinEfectos(w, antes, "sin verificar");
  });

  it("C9 · plan inexistente", async () => {
    const w = await mundo();
    const antes = structuredClone(await subDe(w));
    await esperar(w, await contratar(w, "no_existe"), 400, "El plan no existe", "no_existe");
    await esperar(w, await contratar(w, undefined), 400, "El plan no existe", "{}");
    await sinEfectos(w, antes, "plan inexistente");
  });

  it("C10 · un plan oculto solo si ya es el actual", async () => {
    const w = await mundo();
    const antes = structuredClone(await subDe(w));
    await esperar(w, await contratar(w, "especial"), 400, "El plan no existe", "oculto");
    await sinEfectos(w, antes, "oculto");
    await fijarSub(w, { planId: "especial" });
    const res = await contratar(w, "especial");
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(CUERPO_C1);
    const sub = await subDe(w);
    expect(sub.planId).toBe("especial");
    expect(sub.planProximo).toBeUndefined();
  });

  it("C11 · con plan contratado se responde 409; prueba y suspendida por impago contratan; la del operador, 409 (#92)", async () => {
    for (const estado of ["activa", "pago_pendiente"]) {
      const w = await mundo();
      await fijarSub(w, { estado });
      const antes = structuredClone(await subDe(w));
      await esperar(w, await contratar(w, "inicial"), 409, "Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.", estado);
      await sinEfectos(w, antes, estado);
    }
    // #92: la suspensión del operador manda y no contrata (RO-99)
    const op = await mundo();
    await fijarSub(op, { estado: "suspendida", suspendidaPor: "operador" });
    const previa = structuredClone(await subDe(op));
    await esperar(op, await contratar(op, "inicial"), 409, "Tu cuenta está suspendida. Escríbenos para reactivarla.", "operador");
    await sinEfectos(op, previa, "operador");
    for (const motivo of ["impago"]) {
      const w = await mundo();
      await fijarSub(w, { estado: "suspendida", suspendidaPor: motivo });
      const res = await contratar(w, "inicial");
      expect(res.status, motivo).toBe(200);
      expect(await res.text(), motivo).toBe(CUERPO_C1);
      expect(await subDe(w), motivo).toMatchObject({ planProximo: "inicial", estado: "suspendida", suspendidaPor: motivo });
    }
  });

  it("C12 · contratar aplica la regla de miembros", async () => {
    const w = await mundo();
    const inv = await llamar(w.h, "POST", "team", { cookie: w.admin.cookie, body: { email: "invitado@prueba.test", role: "lector" } });
    expect(inv.status).toBe(201);
    const antes = structuredClone(await subDe(w));
    const mailsInvitacion = w.enviar.mock.calls.length;
    await esperar(w, await contratar(w, "inicial"), 409, "Quita personas antes de cambiar a este plan", "4 miembros");
    expect(await subDe(w)).toEqual(antes);
    expect(await cobrosDe(w)).toEqual([]);
    expect(await pedidos(w)).toEqual([]);
    expect(w.enviar.mock.calls.length).toBe(mailsInvitacion); // el rechazo no envía nada más
    const equipo = await (await llamar(w.h, "GET", "team", { cookie: w.admin.cookie })).json();
    const id = equipo.invitaciones[0].id as string;
    expect((await llamar(w.h, "DELETE", `team/invitations/${id}`, { cookie: w.admin.cookie })).status).toBe(200);
    const ok = await contratar(w, "inicial");
    expect(ok.status).toBe(200);
    expect((await subDe(w)).planProximo).toBe("inicial");
  });

  it("C13 · el texto de miembros vive en un solo lugar", async () => {
    const raiz = fileURLToPath(new URL("../src", import.meta.url));
    const rel = (await fs.readdir(raiz, { recursive: true })).map((r) => String(r).split(path.sep).join("/")).filter((r) => r.endsWith(".ts"));
    const con: string[] = [];
    for (const r of rel) {
      const t = await fs.readFile(path.join(raiz, r), "utf8");
      for (const _ of t.split("Quita personas antes de cambiar a este plan").slice(1)) con.push(r);
    }
    expect(con).toEqual(["plataforma/limites.ts"]);
  });

  it("C14 · orden fijo de las comprobaciones", async () => {
    // (a) editor sin correo confirmado, plan inexistente → rol
    const a = await mundo();
    await a.store.collection<Ent>("users").update("u_editor", (u) => void (u.correoVerificado = false));
    await esperar(a, await contratar(a, "no_existe", a.editor.cookie), 403, "Tu rol no permite esta acción", "a");
    // (b) admin sin correo confirmado, plan inexistente → correo
    const b = await mundo();
    await b.store.collection<Ent>("users").update(b.admin.id, (u) => void (u.correoVerificado = false));
    await esperar(b, await contratar(b, "no_existe"), 403, "Confirma tu correo para continuar", "b");
    // (c) sin perfil, plan inexistente → plan
    const c = await mundo();
    await sinPerfil(c);
    await esperar(c, await contratar(c, "no_existe"), 400, "El plan no existe", "c");
    // (d) sin perfil y cuenta activa → facturación
    const d = await mundo();
    await sinPerfil(d);
    await fijarSub(d, { estado: "activa" });
    await esperar(d, await contratar(d, "inicial"), 400, "Completa los datos de facturación de tu empresa", "d");
    // (e) activa con 4 miembros → plan ya contratado
    const e = await mundo();
    await fijarSub(e, { estado: "activa" });
    await usuario(e, "u_cuarto", "cuarto@prueba.test", "lector");
    await esperar(e, await contratar(e, "inicial"), 409, "Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.", "e");
    for (const [caso, w] of [["a", a], ["b", b], ["c", c], ["d", d], ["e", e]] as Array<[string, Mundo]>) {
      expect(await cobrosDe(w), caso).toEqual([]);
      expect((await subDe(w)).planProximo, caso).toBeUndefined();
      expect(await pedidos(w), caso).toEqual([]);
      expect(w.enviar, caso).not.toHaveBeenCalled();
    }
  });

  it("C15 · otro proveedor responde su iniciar; sin precio va manual", async () => {
    const w = await mundo({ sim: true });
    const r1 = await contratar(w, "inicial");
    expect(r1.status).toBe(200);
    expect(await r1.text()).toBe('{"tipo":"redirigir","url":"https://pago.ejemplo.test/p-1"}');
    expect(w.sim!.iniciar).toHaveBeenCalledTimes(1);
    const [org, plan] = w.sim!.iniciar.mock.calls[0] as [Reg, Reg];
    expect(org.id).toBe(w.oid);
    expect(plan.id).toBe("inicial");
    expect((await subDe(w)).planProximo).toBe("inicial");
    expect(w.enviar).not.toHaveBeenCalled();
    const r2 = await contratar(w, "a_convenir");
    expect(r2.status).toBe(200);
    expect(await r2.text()).toBe(CUERPO_C1);
    expect(w.sim!.iniciar).toHaveBeenCalledTimes(1);
    expect((await subDe(w)).planProximo).toBe("a_convenir");
    const m = mensajes(w);
    expect(m).toHaveLength(1);
    const pedido = correoCon(m, PEDIDO_A_OP1);
    expect(pedido.para).toBe("op1@ejemplo.test");
    expect(pedido.texto.startsWith("Empresa Prueba pidió el plan A convenir.")).toBe(true);
  });

  it("C16 · si el proveedor falla no se guarda nada", async () => {
    const w = await mundo({ sim: true });
    w.sim!.iniciar.mockRejectedValue(new Error("Proveedor respondió 503"));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const antes = structuredClone(await subDe(w));
    const res = await contratar(w, "inicial");
    expect(res.status).toBe(500);
    expect(await res.text()).toBe('{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}');
    expect(w.sim!.iniciar).toHaveBeenCalledTimes(1); // gemelo de presencia: llegó al proveedor
    await sinEfectos(w, antes, "proveedor caído");
    expect((await subDe(w)).planProximo).toBeUndefined();
  });

  const PAGO = { monto: "45000", fecha: "2026-12-21", medio: "transferencia", periodo: "2026-12", motivo: "Transferencia recibida" };

  it("C17 · el pago del operador se aplica como pago_confirmado con el plan pedido", async () => {
    const w = await mundo();
    expect((await contratar(w, "inicial")).status).toBe(200);
    const res = await llamar(w.h, "POST", `plataforma/orgs/${w.oid}/payments`, { cookie: w.op1.cookie, body: PAGO });
    expect(res.status).toBe(201);
    const sub = await subDe(w);
    expect(sub.estado).toBe("activa");
    expect(sub.planId).toBe("inicial");
    expect(sub.planProximo).toBeUndefined();
    const cobros = await cobrosDe(w);
    expect(cobros).toHaveLength(1);
    expect(cobros[0]).toMatchObject({ estado: "pagado", proveedor: "manual", monto: "45000", registradoPor: w.op1.id });
    expect((await eventosCobro(w)).map((e) => e.id)).toEqual([`manual:${cobros[0].id}`]);
    const recibos = (await avisosDe(w)).filter((a) => a.evento === "pago_recibido" && a.canal === "app");
    expect(recibos).toHaveLength(1);
    expect(recibos[0].uid).toBe(w.admin.id);
    expect(recibos[0].cuerpo).toBe("Recibimos el pago de $45.000 por el plan Inicial de Empresa Prueba, período diciembre de 2026. Gracias.");
  });

  it("C18 · el pago confirmado de otro proveedor también aplica el plan próximo", async () => {
    const w = await mundo({ sim: true });
    expect((await contratar(w, "inicial")).status).toBe(200);
    expect((await subDe(w)).planProximo).toBe("inicial");
    await (w.app as any).cobro.aplicar("ensayo", [{ tipo: "pago_confirmado", orgId: w.oid, idExterno: "pago-1", monto: "45000", moneda: "CLP", fecha: "2026-12-21", periodo: "2026-12" }]);
    const sub = await subDe(w);
    expect(sub.estado).toBe("activa");
    expect(sub.planId).toBe("inicial");
    expect(sub.planProximo).toBeUndefined();
  });

  it("C19 · un pago inválido no aplica nada", async () => {
    const w = await mundo();
    expect((await contratar(w, "inicial")).status).toBe(200);
    const res = await llamar(w.h, "POST", `plataforma/orgs/${w.oid}/payments`, { cookie: w.op1.cookie, body: { ...PAGO, monto: "45.000" } });
    expect(res.status).toBe(400);
    expect(await subDe(w)).toMatchObject({ estado: "prueba", planProximo: "inicial", planId: "profesional" });
    expect(await cobrosDe(w)).toEqual([]);
    expect((await eventosCobro(w)).filter((e) => e.id.startsWith("manual:"))).toEqual([]);
    expect((await avisosDe(w)).filter((a) => a.evento === "pago_recibido")).toEqual([]);
  });

  it("C20 · el reintento horario llega al operador por su id", async () => {
    for (const caso of ["activo", "inactivo", "borrado"]) {
      const w = await mundo();
      w.ctl.error = "caído";
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      expect((await contratar(w, "inicial")).status, caso).toBe(200);
      const reg = (await pedidos(w))[0];
      expect(reg.estado, caso).toBe("pendiente");
      w.ctl.error = undefined;
      w.enviar.mockClear();
      if (caso === "inactivo") await w.store.collection<Ent>("operadores").update(w.op1.id, (x) => void (x.activo = false));
      if (caso === "borrado") await w.store.collection<Ent>("operadores").remove(w.op1.id);
      await w.app.avisos.reintentar(new Date(Date.parse(reg.creado) + 2 * 3_600_000));
      const despues = (await pedidos(w))[0];
      if (caso === "activo") {
        expect(mensajes(w).map((m) => m.para), caso).toEqual(["op1@ejemplo.test"]);
        expect(despues, caso).toMatchObject({ estado: "enviado", intentos: 2 });
      } else {
        expect(w.enviar, caso).not.toHaveBeenCalled();
        expect(despues, caso).toMatchObject({ estado: "fallido", error: "El operador ya no está activo" });
      }
    }
  });

  it("C21 · el reintento desde la consola llega al operador por su id", async () => {
    for (const caso of ["activo", "inactivo"]) {
      const w = await mundo();
      const op3 = await entrarComoOperador(w.app, w.h, { email: "op3@ejemplo.test", nombre: "Operador Tres", ip: IP });
      await w.store.paraEmpresa(w.oid).collection<Ent>("avisos").insert({
        id: "av_fallido",
        orgId: w.oid,
        evento: "operador_pago_manual",
        canal: "correo",
        estado: "fallido",
        intentos: 3,
        asunto: "Pedido de plan con pago manual",
        cuerpo: "Empresa Prueba pidió el plan Inicial. Coordina el pago y regístralo en la consola: https://app.ejemplo.test/plataforma.",
        clave: "clave-de-prueba",
        creado: new Date(T).toISOString(),
        error: "caído",
        operadorId: w.op1.id,
      });
      if (caso === "inactivo") await w.store.collection<Ent>("operadores").update(w.op1.id, (x) => void (x.activo = false));
      w.enviar.mockClear();
      const res = await llamar(w.h, "POST", "plataforma/notifications/av_fallido/retry", { cookie: op3.cookie });
      const reg = (await avisosDe(w)).find((a) => a.id === "av_fallido")!;
      if (caso === "activo") {
        expect(res.status, caso).toBe(200);
        expect(await res.json(), caso).toEqual({ ok: true, estado: "enviado" });
        expect(mensajes(w).map((m) => m.para), caso).toEqual(["op1@ejemplo.test"]);
      } else {
        expect(res.status, caso).toBe(409);
        expect(await res.text(), caso).toBe('{"error":"El operador ya no está activo"}');
        expect(w.enviar, caso).not.toHaveBeenCalled();
        expect(reg, caso).toMatchObject({ estado: "fallido", error: "El operador ya no está activo" });
      }
    }
  });

  it("C22 · la ruta de contratar es con sesión de empresa", async () => {
    const r = RUTAS.filter((x) => x.metodo === "POST" && x.patron === "account/subscribe");
    expect(r).toHaveLength(1);
    expect(r[0].sesion).toBe(true);
    expect(r[0].operador).toBeUndefined();
    const w = await mundo();
    const res = await llamar(w.h, "POST", "account/subscribe", { body: { planId: "inicial" } });
    expect(res.status).toBe(401);
    expect(await res.text()).toBe('{"error":"Tu sesión terminó. Vuelve a entrar."}');
  });
});
