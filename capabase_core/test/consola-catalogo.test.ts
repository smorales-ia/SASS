/**
 * RF-16 · catálogo de planes, cobros y facturas, avisos fallidos y bitácora de plataforma de la consola; baja de la empresa. Datos inventados; el correo es un doble y la
 * base un MemoryStore, nunca red. C27, C28 y C29 se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import { hashPassword } from "../src/auth/auth";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";
import { correoCon } from "./ayudantes/correos";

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

const formFactura = (bytes: number[] | null, folio: string | null) => {
  const f = new FormData();
  if (folio !== null) f.set("folio", folio);
  if (bytes) f.set("file", new File([new Uint8Array(bytes)], "factura.pdf", { type: "application/pdf" }));
  return f;
};
const BYTES_PDF = [...Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n")];
const PLAN_NUEVO = { id: "a_medida", nombre: "A medida", descripcion: "", precioMensual: "90000", limites: { trabajosMes: 500, miembros: 20 }, visible: false, orden: 4 };
const planesDe = (w: Mundo) => w.store.collection<Ent>("planes").find();
const peticion = async (w: Mundo, metodo: string, ruta: string, body?: unknown, cookie = w.olga.cookie) => {
  const res = await llamar(w.h, metodo, ruta, { cookie, body });
  const texto = await res.clone().text();
  return { status: res.status, texto, json: (() => { try { return JSON.parse(texto) as Reg; } catch { return {} as Reg; } })() };
};
const pagoDeA = async (w: Mundo) => {
  expect((await accion(w, w.A.oid, "payments", { ...PAGO, ...M })).status).toBe(201);
  return (await cobrosDe(w, w.A.oid))[0];
};
const avisoCorreo = async (w: Mundo, oid: string, uid: string, evento: string) => (await avisosDe(w, oid)).find((a) => a.canal === "correo" && a.uid === uid && a.evento === evento)!;

describe("RF-16 · catálogo, cobros, avisos y bitácora de plataforma", () => {
  it("C14 · crear un plan y verlo en la consola", async () => {
    const w = await mundo();
    const platAntes = (await bitPlat(w)).length;
    const res = await peticion(w, "POST", "plataforma/plans", PLAN_NUEVO);
    expect(res.status).toBe(201);
    const creado = (await planesDe(w)).find((p) => p.id === "a_medida");
    expect(creado).toBeDefined();
    expect(creado!.precioMensual === "90000").toBe(true);
    const lista = await peticion(w, "GET", "plataforma/plans");
    expect(lista.status).toBe(200);
    expect((lista.json.items as Reg[]).map((p) => p.id)).toEqual(["inicial", "profesional", "empresa", "a_medida"]);
    const publica = await peticion(w, "GET", "plans", undefined, "");
    expect((publica.json.items as Reg[]).some((p) => p.id === "a_medida")).toBe(false);
    const plat = await bitPlat(w);
    expect(plat).toHaveLength(platAntes + 1);
    expect(plat[plat.length - 1].orgId).toBeUndefined();
    const inicialAntes = structuredClone((await planesDe(w)).find((p) => p.id === "inicial"));
    const repetido = await peticion(w, "POST", "plataforma/plans", { ...PLAN_NUEVO, id: "inicial" });
    expect(repetido.status).toBe(409);
    expect((await planesDe(w)).find((p) => p.id === "inicial")).toEqual(inicialAntes);
  });

  it("C15 · un plan inválido no se crea", async () => {
    const w = await mundo();
    const malos: Array<[string, Reg]> = [
      ["precio con punto de miles", { precioMensual: "90.000" }],
      ["precio con decimales", { precioMensual: "90000.00" }],
      ["precio número", { precioMensual: 90000 }],
      ["límite cero", { limites: { trabajosMes: 0, miembros: 20 } }],
      ["límite decimal", { limites: { trabajosMes: 1.5, miembros: 20 } }],
      ["nombre vacío", { nombre: "" }],
      ["id con mayúsculas y espacio", { id: "A Medida" }],
    ];
    for (const [nombre, cambio] of malos) {
      const res = await peticion(w, "POST", "plataforma/plans", { ...PLAN_NUEVO, ...cambio });
      expect(res.status, nombre).toBe(400);
    }
    expect(await planesDe(w)).toHaveLength(3);
  });

  it("C16 · editar y ocultar un plan, nunca borrarlo", async () => {
    const w = await mundo();
    const edit = await peticion(w, "PATCH", "plataforma/plans/profesional", { visible: false, precioMensual: "49000", id: "otro" });
    expect(edit.status).toBe(200);
    const planes = await planesDe(w);
    const prof = planes.find((p) => p.id === "profesional");
    expect(prof).toMatchObject({ visible: false, precioMensual: "49000" });
    expect(planes.some((p) => p.id === "otro")).toBe(false);
    const publica = await peticion(w, "GET", "plans", undefined, "");
    expect((publica.json.items as Reg[]).some((p) => p.id === "profesional")).toBe(false);
    expect((await cuentaDe(w, w.A.cookie)).plan.id).toBe("profesional");
    expect((await peticion(w, "PATCH", "plataforma/plans/no_existe", { visible: false })).status).toBe(404);
    const borrar = await peticion(w, "DELETE", "plataforma/plans/profesional");
    expect(borrar.status).toBe(404);
    expect(borrar.texto).toBe('{"error":"Ruta no encontrada"}');
    expect(await planesDe(w)).toHaveLength(3);
  });

  it("C17 · cobros de todas las empresas con filtros", async () => {
    const w = await mundo();
    await pagoDeA(w);
    await insertarCobro(w, w.B.oid, "cobB", { monto: "30000", estado: "pendiente", periodo: "2026-11" });
    const todos = await peticion(w, "GET", "plataforma/payments");
    expect(todos.status).toBe(200);
    const items = todos.json.items as Reg[];
    expect(items).toHaveLength(2);
    expect(items.find((c) => c.orgId === w.A.oid)).toMatchObject({ empresa: "Empresa Prueba A", monto: "45000" });
    expect(items.find((c) => c.orgId === w.B.oid)).toMatchObject({ empresa: "Empresa Prueba B", monto: "30000" });
    const pagados = (await peticion(w, "GET", "plataforma/payments?estado=pagado")).json.items as Reg[];
    expect(pagados.map((c) => c.orgId)).toEqual([w.A.oid]);
    const nov = (await peticion(w, "GET", "plataforma/payments?periodo=2026-11")).json.items as Reg[];
    expect(nov.map((c) => c.orgId)).toEqual([w.B.oid]);
  });

  it("C18 · anular un cobro manual", async () => {
    const w = await mundo();
    const manual = await pagoDeA(w);
    await insertarCobro(w, w.A.oid, "cobMP", { proveedor: "mercadopago" });
    const platAntes = (await bitPlat(w)).length;
    const bitAntes = (await bitEmpresa(w, w.A.oid)).length;
    const anular = { estado: "anulado", ...M };
    const primero = await peticion(w, "PATCH", `plataforma/payments/${manual.id}`, anular);
    expect(primero.status).toBe(200);
    const anulado = (await cobrosDe(w, w.A.oid)).find((c) => c.id === manual.id)!;
    expect(anulado).toMatchObject({ estado: "anulado", monto: "45000" });
    const plat = await bitPlat(w);
    expect(plat).toHaveLength(platAntes + 1);
    expect(plat[plat.length - 1]).toMatchObject({ orgId: w.A.oid, motivo: MOTIVO });
    expect(await bitEmpresa(w, w.A.oid)).toHaveLength(bitAntes + 1);
    const cobrosAntes = structuredClone(await cobrosDe(w, w.A.oid));
    expect((await peticion(w, "PATCH", `plataforma/payments/${manual.id}`, anular)).status).toBe(409);
    expect((await peticion(w, "PATCH", "plataforma/payments/cobMP", anular)).status).toBe(409);
    expect((await peticion(w, "PATCH", `plataforma/payments/${manual.id}`, { estado: "pagado", ...M })).status).toBe(400);
    expect((await peticion(w, "PATCH", "plataforma/payments/cob_inexistente", anular)).status).toBe(404);
    expect(await cobrosDe(w, w.A.oid)).toEqual(cobrosAntes);
    expect(await bitPlat(w)).toHaveLength(platAntes + 1);
    expect(await bitEmpresa(w, w.A.oid)).toHaveLength(bitAntes + 1);
  });

  it("C19 · registrar folio y PDF de la factura", async () => {
    const w = await mundo();
    const cobro = await pagoDeA(w);
    const platAntes = (await bitPlat(w)).length;
    const ok = await peticion(w, "PUT", `plataforma/payments/${cobro.id}/invoice`, formFactura(BYTES_PDF, "F-100"));
    expect(ok.status).toBe(200);
    const guardado = (await cobrosDe(w, w.A.oid)).find((c) => c.id === cobro.id)!;
    expect(guardado.factura.folio).toBe("F-100");
    const bytes = await w.app.storage.get(guardado.factura.archivo);
    expect(Buffer.from(bytes).equals(Buffer.from(BYTES_PDF))).toBe(true);
    const plat = await bitPlat(w);
    expect(plat).toHaveLength(platAntes + 1);
    expect(plat[plat.length - 1].orgId).toBe(w.A.oid);
    const factura = structuredClone(guardado.factura);
    const pk = await peticion(w, "PUT", `plataforma/payments/${cobro.id}/invoice`, formFactura([0x50, 0x4b, 0x03, 0x04, 0x00], "F-101"));
    expect(pk.status).toBe(400);
    const sinFolio = await peticion(w, "PUT", `plataforma/payments/${cobro.id}/invoice`, formFactura(BYTES_PDF, null));
    expect(sinFolio.status).toBe(400);
    const inexistente = await peticion(w, "PUT", "plataforma/payments/cob_inexistente/invoice", formFactura(BYTES_PDF, "F-102"));
    expect(inexistente.status).toBe(404);
    expect((await cobrosDe(w, w.A.oid)).find((c) => c.id === cobro.id)!.factura).toEqual(factura);
  });

  it("una factura con content-length sobre el tope se corta sin leer el cuerpo", async () => {
    const w = await mundo();
    const cobro = await pagoDeA(w);
    const platAntes = await bitPlat(w);
    const max = w.app.maxFileBytes;
    const pedir = (largo: number) => {
      const req = new Request(`http://localhost/api/plataforma/payments/${cobro.id}/invoice`, {
        method: "PUT",
        headers: { "x-forwarded-for": IP, cookie: w.olga.cookie, "content-length": String(largo) },
        body: formFactura(BYTES_PDF, "F-100"),
      });
      return { req, res: w.h.PUT(req, { params: Promise.resolve({ path: ["plataforma", "payments", cobro.id, "invoice"] }) }) };
    };
    const grande = pedir(max + 64 * 1024 + 1);
    const res = await grande.res;
    expect(res.status).toBe(413);
    expect((await res.json()).error).toBe(`Supera el máximo de ${Math.round(max / 1024 / 1024)} MB por archivo`);
    expect(grande.req.bodyUsed).toBe(false);
    expect((await cobrosDe(w, w.A.oid)).find((c) => c.id === cobro.id)!.factura).toBeUndefined();
    expect(await bitPlat(w)).toEqual(platAntes);
    // un archivo en el tope con su sobre multipart pasa el corte y la factura queda guardada
    const justo = pedir(max + 1024);
    expect((await justo.res).status).toBe(200);
    expect((await cobrosDe(w, w.A.oid)).find((c) => c.id === cobro.id)!.factura.folio).toBe("F-100");
  });

  it("C20 · avisos de todas las empresas sin cuerpo", async () => {
    const w = await mundo();
    for (const oid of [w.A.oid, w.B.oid]) for (const a of await avisosDe(w, oid)) await w.store.paraEmpresa(oid).collection<Ent>("avisos").remove(a.id);
    await w.store.paraEmpresa(w.A.oid).collection<Ent>("avisos").insert({ id: "avF", orgId: w.A.oid, uid: w.A.uid, evento: "cuenta_suspendida", canal: "correo", estado: "fallido", intentos: 2, asunto: "Asunto", cuerpo: "Cuerpo de prueba único", clave: "k_avF", creado: new Date(T).toISOString(), error: "falla de prueba" });
    await w.store.paraEmpresa(w.B.oid).collection<Ent>("avisos").insert({ id: "avB", orgId: w.B.oid, uid: w.B.uid, evento: "cuota_80", canal: "app", estado: "enviado", intentos: 0, asunto: "Asunto B", cuerpo: "Cuerpo B", clave: "k_avB", creado: new Date(T).toISOString() });
    const todos = await peticion(w, "GET", "plataforma/notifications");
    expect(todos.status).toBe(200);
    const items = todos.json.items as Reg[];
    expect(items).toHaveLength(2);
    expect(items.find((a) => a.id === "avF")).toMatchObject({ empresa: "Empresa Prueba A", estado: "fallido", intentos: 2, error: "falla de prueba" });
    for (const a of items) {
      expect("cuerpo" in a).toBe(false);
      expect("clave" in a).toBe(false);
    }
    expect(todos.texto).not.toContain("Cuerpo de prueba único");
    const fallidos = (await peticion(w, "GET", "plataforma/notifications?estado=fallido")).json.items as Reg[];
    expect(fallidos.map((a) => a.id)).toEqual(["avF"]);
  });

  it("C21 · reintentar un aviso fallido", async () => {
    const w = await mundo();
    w.ctl.error = "falla de prueba";
    expect((await accion(w, w.A.oid, "suspend", M)).status).toBe(200);
    const col = w.store.paraEmpresa(w.A.oid).collection<Ent>("avisos");
    const base = await avisoCorreo(w, w.A.oid, w.A.uid, "cuenta_suspendida");
    await col.update(base.id, (x) => void (x.estado = "fallido"));
    await w.store.paraEmpresa(w.B.oid).collection<Ent>("avisos").insert({ id: "avB", orgId: w.B.oid, uid: w.B.uid, evento: "cuota_80", canal: "app", estado: "enviado", intentos: 0, asunto: "Asunto B", cuerpo: "Cuerpo B", clave: "k_avB", creado: new Date(T).toISOString() });
    const registro = (await col.get(base.id))!;
    w.ctl.error = undefined;
    w.enviar.mockClear();
    const platAntes = (await bitPlat(w)).length;
    const ok = await peticion(w, "POST", `plataforma/notifications/${base.id}/retry`, {});
    expect(ok.status).toBe(200);
    expect(w.enviar).toHaveBeenCalledTimes(1);
    const enviados = w.enviar.mock.calls.map((c) => c[0] as { para: string; asunto: string; texto: string; html: string });
    const msg = correoCon(enviados, { asunto: "Tu cuenta quedó suspendida", para: "admin-a@prueba.test" });
    expect(msg.para).toBe("admin-a@prueba.test");
    expect(msg.asunto).toBe("Tu cuenta quedó suspendida");
    expect(msg.texto).toBe(registro.cuerpo);
    for (const frag of ["Producto Prueba", "Abrir Producto Prueba", "https://app.prueba.test/configuracion/plan"]) expect(msg.html).toContain(frag);
    expect((await col.get(base.id))!.estado).toBe("enviado");
    const plat = await bitPlat(w);
    expect(plat).toHaveLength(platAntes + 1);
    expect(plat[plat.length - 1].orgId).toBe(w.A.oid);

    await col.update(base.id, (x) => void (x.estado = "fallido"));
    w.ctl.error = "falla de prueba 2";
    const falla = await peticion(w, "POST", `plataforma/notifications/${base.id}/retry`, {});
    expect(falla.status).toBe(200);
    const despues = (await col.get(base.id))!;
    expect(despues.estado).toBe("fallido");
    expect(String(despues.error)).toContain("falla de prueba 2");

    w.ctl.error = undefined;
    w.enviar.mockClear();
    expect((await peticion(w, "POST", "plataforma/notifications/avB/retry", {})).status).toBe(409);
    expect(w.enviar).not.toHaveBeenCalled();
    expect((await peticion(w, "POST", "plataforma/notifications/av_inexistente/retry", {})).status).toBe(404);
  });

  it("C22 · un correo con token no se reintenta", async () => {
    const w = await mundo();
    const col = w.store.paraEmpresa(w.A.oid).collection<Ent>("avisos");
    const eventos = ["verificar_correo", "recuperar_contrasena", "invitacion"];
    for (const [i, evento] of eventos.entries()) {
      await col.insert({ id: `avT${i}`, orgId: w.A.oid, uid: w.A.uid, evento, canal: "correo", estado: "fallido", intentos: 1, asunto: "Asunto", cuerpo: "Cuerpo sin enlace", clave: `k_t${i}`, creado: new Date(T).toISOString(), error: "x" });
    }
    const platAntes = (await bitPlat(w)).length;
    w.enviar.mockClear();
    for (const [i, evento] of eventos.entries()) {
      const res = await peticion(w, "POST", `plataforma/notifications/avT${i}/retry`, {});
      expect(res.status, evento).toBe(409);
    }
    expect(w.enviar).not.toHaveBeenCalled();
    for (const i of eventos.keys()) expect((await col.get(`avT${i}`))!.estado).toBe("fallido");
    expect(await bitPlat(w)).toHaveLength(platAntes);
  });

  it("C23 · bitácora de plataforma de la más reciente a la más antigua", async () => {
    const w = await mundo();
    expect((await accion(w, w.A.oid, "suspend", M)).status).toBe(200);
    enT(T + 1000);
    expect((await peticion(w, "POST", "plataforma/plans", PLAN_NUEVO)).status).toBe(201);
    const res = await peticion(w, "GET", "plataforma/audit");
    expect(res.status).toBe(200);
    const items = res.json.items as Reg[];
    expect(items[0].orgId).toBeUndefined();
    expect(items[1]).toMatchObject({ accion: "suspend", orgId: w.A.oid, motivo: MOTIVO });
    expect(JSON.stringify(items[1])).toContain("Olga Operadora");
  });

  it("C24 · invitar y desactivar operadores queda en la bitácora", async () => {
    const w = await mundo();
    expect(await bitPlat(w)).toEqual([]);
    const invitar = await peticion(w, "POST", "plataforma/operators", { email: "quique@prueba.test" });
    expect(invitar.status).toBe(201);
    const msg = correoCon(w.enviar.mock.calls.map((c) => c[0] as { para: string; asunto: string; texto: string }), { asunto: "Tu acceso a la consola de Producto Prueba", para: "quique@prueba.test" });
    const enlace = msg.texto.match(/autenticación en (.+?)\. Vence/)?.[1];
    expect(enlace, msg.texto).toBeTruthy();
    expect((await peticion(w, "POST", "plataforma/operators", { email: "quique@" })).status).toBe(400);
    w.ctl.error = "falla de prueba";
    expect((await peticion(w, "POST", "plataforma/operators", { email: "rita@prueba.test" })).status).toBe(502);
    w.ctl.error = undefined;
    expect((await peticion(w, "DELETE", `plataforma/operators/${w.pablo.id}`)).status).toBe(200);
    const plat = await bitPlat(w);
    expect(plat).toHaveLength(2);
    for (const fila of plat) {
      expect(fila.operadorId).toBe(w.olga.id);
      expect(fila.orgId).toBeUndefined();
    }
    expect(JSON.stringify(plat)).not.toContain(enlace!);
  });

  it("C25 · la baja de la empresa conserva sus cobros y la bitácora de plataforma", async () => {
    const w = await mundo();
    await pagoDeA(w);
    await insertarCobro(w, w.B.oid, "cobB", { monto: "30000", estado: "pendiente", periodo: "2026-11" });
    const cobrosA = structuredClone(await cobrosDe(w, w.A.oid));
    const bitacora = structuredClone(await bitPlat(w));
    const baja = await llamar(w.h, "DELETE", "org", { cookie: w.A.cookie, body: { confirmacion: "Empresa Prueba A" } });
    expect(baja.status).toBe(200);
    expect(await cobrosDe(w, w.A.oid)).toEqual(cobrosA);
    expect(await bitPlat(w)).toEqual(bitacora);
    const pagos = (await peticion(w, "GET", "plataforma/payments")).json.items as Reg[];
    expect(pagos).toHaveLength(2);
    expect(pagos.find((c) => c.orgId === w.A.oid)).toMatchObject({ empresa: "", monto: "45000" });
    expect(pagos.find((c) => c.orgId === w.B.oid)).toMatchObject({ empresa: "Empresa Prueba B" });
    const audit = (await peticion(w, "GET", "plataforma/audit")).json.items as Reg[];
    expect(audit.some((e) => e.accion === "payments" && e.orgId === w.A.oid)).toBe(true);
  });

  it("C26 · la bitácora de plataforma no guarda datos de personas de la empresa", async () => {
    const w = await mundo();
    const platAntes = (await bitPlat(w)).length;
    expect((await accion(w, w.A.oid, "change-plan", { planId: "empresa", ...M })).status).toBe(200);
    expect((await accion(w, w.A.oid, "extend-trial", { dias: 7, ...M })).status).toBe(200);
    const cobro = await pagoDeA(w);
    expect((await accion(w, w.A.oid, "sync", M)).status).toBe(200);
    expect((await accion(w, w.A.oid, "suspend", M)).status).toBe(200);
    enT(T + 1000);
    expect((await accion(w, w.A.oid, "reactivate", M)).status).toBe(200);
    expect((await peticion(w, "PATCH", `plataforma/payments/${cobro.id}`, { estado: "anulado", ...M })).status).toBe(200);
    expect((await peticion(w, "PUT", `plataforma/payments/${cobro.id}/invoice`, formFactura(BYTES_PDF, "F-100"))).status).toBe(200);
    const plat = await bitPlat(w);
    expect(plat).toHaveLength(platAntes + 8);
    for (const fila of plat) expect(fila.orgId).toBe(w.A.oid);
    const texto = JSON.stringify(plat);
    for (const dato of ["admin-a@prueba.test", "editor-a@prueba.test", "Ana Admin", "Eva Editora"]) expect(texto).not.toContain(dato);
  });
});
