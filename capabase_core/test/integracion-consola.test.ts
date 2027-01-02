/**
 * INT-1 · integración con la consola (bloques 6 y 7): la sesión de una empresa no entra, suspender y reactivar, la consola
 * no expone tokens, el alta de otro operador, soporte en solo lectura y la baja que conserva cobros y bitácora.
 * Datos inventados; Brevo es un `fetch` simulado con clave falsa y la base un MemoryStore: nunca red.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "../src/server";
import { RUTAS, claveRuta } from "../src/api/rutas";
import type { Pack } from "../src/types";
import { entrarComoOperador } from "./ayudantes/operador";

const T = Date.parse("2026-12-01T12:00:00.000Z");
const BREVO = "https://api.brevo.com/v3/smtp/email";
const M = { motivo: "Motivo de prueba" };
const M5 = "Tu sesión terminó. Vuelve a entrar.";
const M7 = "No pudimos enviar el correo de acceso. Vuelve a intentar en unos minutos.";
const M1 = "Este enlace venció o ya se usó. Pide un enlace nuevo.";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
} as Pack;

type Handlers = ReturnType<typeof createHandlers>;
type Reg = { id: string } & Record<string, any>;
interface Llamada {
  url: string;
  init: RequestInit;
}
interface Correo {
  to: string;
  subject: string;
  texto: string;
  html: string;
}

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; bearer?: string } = {}) {
  const conCuerpo = init.body !== undefined && metodo !== "GET";
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: {
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.bearer ? { authorization: `Bearer ${init.bearer}` } : {}),
      ...(conCuerpo ? { "Content-Type": "application/json" } : {}),
    },
    body: conCuerpo ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("?")[0].split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const tokenDe = (c: Correo) => /\?t=([A-Za-z0-9_-]{43})/.exec(c.texto)![1];
const botones = (c: Correo) => [...c.html.matchAll(/<a href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map((x) => ({ href: x[1].replace(/&amp;/g, "&"), texto: x[2] }));

const dirs: string[] = [];
let llamadas: Llamada[] = [];
let statusBrevo = 201;

interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  correos: () => Correo[];
  de: (email: string) => Correo[];
  esperar: (n: number) => Promise<void>;
  A1: string;
  tokenAna: string;
  orgId: string;
  jobId: string;
  OP: string;
}

/** Lo común de la consola: Ana registrada y verificada, un trabajo suyo y la cookie del operador */
async function mundo(): Promise<Mundo> {
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.stubEnv("CORREO_PROVEEDOR", "brevo");
  vi.stubEnv("BREVO_API_KEY", "clave-falsa-de-prueba");
  vi.stubEnv("CORREO_REMITENTE", "avisos@prueba.test");
  vi.stubEnv("CAPABASE_PLAN_PRUEBA", "");
  vi.stubEnv("CAPABASE_DIAS_PRUEBA", "");
  vi.stubEnv("CAPABASE_OPERADOR_EMAIL", "");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  llamadas = [];
  statusBrevo = 201;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: unknown, init: RequestInit = {}) => {
      llamadas.push({ url: String(url), init });
      return new Response(statusBrevo < 300 ? '{"messageId":"m-1"}' : "{}", { status: statusBrevo });
    }),
  );
  vi.setSystemTime(T);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "int-consola-"));
  dirs.push(dir);
  const store = new MemoryStore();
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", demo: false });
  await app.whenReady();
  const h = createHandlers(app);
  const correos = (): Correo[] =>
    llamadas
      .filter((c) => c.url === BREVO)
      .map((c) => {
        const j = JSON.parse(String(c.init.body));
        return { to: j.to[0].email, subject: j.subject, texto: j.textContent, html: j.htmlContent };
      });
  const esperar = (n: number) => vi.waitFor(() => expect(correos().length).toBeGreaterThanOrEqual(n));
  const R1 = await llamar(h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Ana", email: "ana@prueba.test", password: "secreta123" } });
  expect(R1.status).toBe(201);
  const A1 = cookieDe(R1);
  const orgId = (await R1.json()).org.id as string;
  await esperar(1);
  const tokenAna = tokenDe(correos()[0]);
  expect((await llamar(h, "POST", "auth/verify", { body: { token: tokenAna } })).status).toBe(200);
  const job = await llamar(h, "POST", "jobs", { cookie: A1, body: { templateId: "t", name: "Trabajo Prueba" } });
  expect(job.status).toBe(201);
  const jobId = (await job.json()).id as string;
  const op = await entrarComoOperador(app, h, { email: "operador@prueba.test", nombre: "Operador Prueba" });
  return { app, h, store, correos, de: (e) => correos().filter((c) => c.to === e), esperar, A1, tokenAna, orgId, jobId, OP: op.cookie };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
});
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("INT-1 · consola, soporte y baja", () => {
  it("C12 · la consola rechaza la sesión de una empresa", async () => {
    const m = await mundo();
    const login = await llamar(m.h, "POST", "auth/login", { body: { email: "ana@prueba.test", password: "secreta123" } });
    const tokenAna = (login.headers.get("set-cookie") ?? "").split(";")[0].split("=")[1];
    expect(tokenAna).toBeTruthy();
    const plat = RUTAS.filter((r) => r.patron.startsWith("plataforma/"));
    expect(plat.every((r) => r.operador === true)).toBe(true);
    // sin cuentas a mano (RO-99): toda ruta `plataforma/auth/` va sin sesión, y las sin sesión son esas más las tareas
    const delAcceso = plat.filter((r) => r.patron.startsWith("plataforma/auth/"));
    expect(delAcceso.map(claveRuta)).toContain("POST plataforma/auth/login"); // presencia: el conjunto no queda vacío
    expect(delAcceso.every((r) => !r.sesion)).toBe(true);
    expect(plat.filter((r) => !r.sesion).map(claveRuta).sort()).toEqual([...delAcceso.map(claveRuta), "POST plataforma/tareas"].sort());
    const conSesion = plat.filter((r) => !r.patron.startsWith("plataforma/auth/") && r.patron !== "plataforma/tareas");
    // las cuentas salen de RUTAS (RO-99); esta presencia evita que el barrido quede vacío
    expect(conSesion.map(claveRuta)).toEqual(expect.arrayContaining(["GET plataforma/summary", "GET plataforma/contacts", "POST plataforma/contacts/:id/answered"]));
    expect(conSesion.every((r) => r.sesion)).toBe(true);
    let n = 0;
    for (const r of conSesion) {
      const ruta = r.patron
        .split("/")
        .map((s) => (s === ":id" ? m.orgId : s.startsWith(":") ? "x_no_existe" : s))
        .join("/");
      for (const credencial of [{ cookie: m.A1 }, { bearer: tokenAna }]) {
        const res = await llamar(m.h, r.metodo, ruta, { ...credencial, body: {} });
        const texto = await res.text();
        expect(res.status, `${r.metodo} ${ruta}`).toBe(401);
        expect(JSON.parse(texto).error).toBe(M5);
        expect(texto).not.toContain("Empresa Prueba");
        expect(texto).not.toContain("porEstado");
        n++;
      }
    }
    expect(n).toBe(conSesion.length * 2);
    const sum = await llamar(m.h, "GET", "plataforma/summary", { cookie: m.OP });
    expect(sum.status).toBe(200);
    expect((await sum.json()).porEstado.prueba).toBe(1);
    const valorOp = m.OP.slice(m.OP.indexOf("=") + 1);
    const me = await llamar(m.h, "GET", "auth/me", { cookie: `${sessionCookieName(pack.id)}=${valorOp}` });
    expect(me.status).toBe(401);
  });

  it("C13 · suspender deja solo lectura, reactivar la devuelve y ambos avisan", async () => {
    const m = await mundo();
    const put = await llamar(m.h, "PUT", "notifications/preferences", { cookie: m.A1, body: { correo: { cuenta_suspendida: false, cuenta_reactivada: false } } });
    expect(put.status).toBe(200);
    const items: Reg[] = (await put.json()).items;
    for (const e of ["cuenta_suspendida", "cuenta_reactivada"]) expect(items.find((i) => i.evento === e)).toMatchObject({ correo: true, bloqueado: true });
    const n0 = m.correos().length;
    vi.setSystemTime(T + 60_000);
    const sus = await llamar(m.h, "POST", `plataforma/orgs/${m.orgId}/suspend`, { cookie: m.OP, body: M });
    expect(sus.status).toBe(200);
    const body = { templateId: "t", name: "Trabajo Prueba" };
    const p1 = await llamar(m.h, "POST", "jobs", { cookie: m.A1, body });
    expect(p1.status).toBe(402);
    expect(await p1.json()).toEqual({ error: "Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.", code: "cuenta_suspendida" });
    const g = await llamar(m.h, "GET", "jobs", { cookie: m.A1 });
    expect(g.status).toBe(200);
    expect(await g.text()).toContain(m.jobId);
    const c1 = await (await llamar(m.h, "GET", "account", { cookie: m.A1 })).json();
    expect(c1.estado).toBe("suspendida");
    expect(c1.motivoSuspension).toBe("operador");
    const franja = c1.franjas.find((f: Reg) => f.tipo === "suspendida");
    expect(franja?.texto).toBe("Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.");
    const notif = await (await llamar(m.h, "GET", "notifications", { cookie: m.A1 })).json();
    expect(notif.items.some((i: Reg) => i.evento === "cuenta_suspendida")).toBe(true);
    const lista = await llamar(m.h, "GET", "plataforma/orgs?estado=suspendida", { cookie: m.OP });
    expect(lista.status).toBe(200);
    const li: Reg[] = (await lista.json()).items;
    expect(li).toHaveLength(1);
    expect(li[0].nombre).toBe("Empresa Prueba");
    vi.setSystemTime(T + 2 * 60_000);
    const rea = await llamar(m.h, "POST", `plataforma/orgs/${m.orgId}/reactivate`, { cookie: m.OP, body: M });
    expect(rea.status).toBe(200);
    expect((await llamar(m.h, "POST", "jobs", { cookie: m.A1, body })).status).toBe(201);
    const c2 = await (await llamar(m.h, "GET", "account", { cookie: m.A1 })).json();
    expect(c2.estado).toBe("activa");
    expect(c2.franjas.some((f: Reg) => f.tipo === "suspendida")).toBe(false);
    const audit: Reg[] = (await (await llamar(m.h, "GET", "audit", { cookie: m.A1 })).json()).items;
    const conMotivo = audit.filter((e) => String(e.detail).includes("Motivo de prueba") && String(e.by).includes("Operador Prueba"));
    expect(conMotivo.length).toBeGreaterThanOrEqual(2);
    const plat: Reg[] = (await (await llamar(m.h, "GET", "plataforma/audit", { cookie: m.OP })).json()).items;
    for (const a of ["suspend", "reactivate"]) expect(plat.some((e) => e.accion === a && e.orgId === m.orgId), a).toBe(true);
    await m.esperar(n0 + 2);
    const delRegistro = ["Confirma tu correo", "Tu cuenta en Producto Prueba está lista"];
    const nuevos = m.de("ana@prueba.test").filter((c) => !delRegistro.includes(c.subject));
    expect(nuevos.map((c) => c.subject)).toEqual(["Tu cuenta quedó suspendida", "Tu cuenta está activa"]);
    expect(nuevos[0].texto).toContain("quedó suspendida (Motivo de prueba)");
    expect(botones(nuevos[0])).toEqual([{ href: "https://app.prueba.test/configuracion/plan", texto: "Abrir Producto Prueba" }]);
    expect(botones(nuevos[1])).toEqual([]);
  });

  it("C14 · la consola no expone los enlaces con token ni los reintenta", async () => {
    const m = await mundo();
    statusBrevo = 500;
    const n0 = m.correos().length;
    const inv = await llamar(m.h, "POST", "team", { cookie: m.A1, body: { email: "beto@prueba.test", role: "editor" } });
    expect(inv.status).toBe(201);
    await m.esperar(n0 + 1);
    const tokBeto = tokenDe(m.de("beto@prueba.test")[0]);
    statusBrevo = 201;
    await vi.waitFor(async () => {
      const a = await m.store.collection<Reg>("avisos").find({ evento: "invitacion" } as never);
      expect(a[0]?.estado).toBe("fallido");
    });
    const org = await llamar(m.h, "GET", `plataforma/orgs/${m.orgId}`, { cookie: m.OP });
    expect(org.status).toBe(200);
    const t1 = await org.text();
    const avisos: Reg[] = JSON.parse(t1).avisos;
    expect(avisos.map((a) => a.evento)).toEqual(expect.arrayContaining(["verificar_correo", "invitacion"]));
    for (const a of avisos) for (const k of Object.keys(a)) expect(["canal", "error", "estado", "evento", "fecha", "id", "intentos"], k).toContain(k);
    const fallidos = await llamar(m.h, "GET", "plataforma/notifications?estado=fallido", { cookie: m.OP });
    expect(fallidos.status).toBe(200);
    const t2 = await fallidos.text();
    const lista: Reg[] = JSON.parse(t2).items;
    const inv1 = lista.find((a) => a.evento === "invitacion");
    expect(inv1?.estado).toBe("fallido");
    for (const a of lista) {
      expect(Object.keys(a)).not.toContain("cuerpo");
      expect(Object.keys(a)).not.toContain("clave");
    }
    const llamadasAntes = llamadas.length;
    const retry = await llamar(m.h, "POST", `plataforma/notifications/${inv1!.id}/retry`, { cookie: m.OP, body: {} });
    expect(retry.status).toBe(409);
    const t3 = await retry.text();
    expect(llamadas.length).toBe(llamadasAntes);
    expect((await m.store.collection<Reg>("avisos").get(inv1!.id))?.estado).toBe("fallido");
    for (const t of [t1, t2, t3]) {
      expect(t).not.toContain(m.tokenAna);
      expect(t).not.toContain(tokBeto);
      expect(t).not.toContain("https://app.prueba.test/acceso/");
    }
  });

  it("C18 · invitar a otro operador manda su correo por Brevo sin dejarlo en avisos", async () => {
    const m = await mundo();
    const dest = "otro.operador@prueba.test";
    const inv = await llamar(m.h, "POST", "plataforma/operators", { cookie: m.OP, body: { email: dest } });
    expect(inv.status).toBe(201);
    const txt = await inv.text();
    expect(Object.keys(JSON.parse(txt))).not.toContain("enlace");
    await m.esperar(2);
    const cs = m.de(dest);
    expect(cs).toHaveLength(1);
    const c = cs[0];
    const tok = tokenDe(c);
    const enlace = `https://app.prueba.test/plataforma/alta?t=${tok}`;
    expect(txt).not.toContain(tok);
    expect(c.subject).toBe("Tu acceso a la consola de Producto Prueba");
    expect(c.texto).toContain(`Te dieron acceso a la consola de Producto Prueba. Crea tu contraseña y configura tu app de autenticación en ${enlace}. Vence en 24 horas.`);
    expect(botones(c)).toEqual([{ href: enlace, texto: "Crear mi acceso" }]);
    const setup = await llamar(m.h, "GET", `plataforma/auth/setup/${tok}`);
    expect(setup.status).toBe(200);
    expect((await setup.json()).email).toBe(dest);
    const avisos = JSON.stringify(await m.app.store.collection("avisos").find());
    expect(avisos).not.toContain(dest);
    expect(avisos).not.toContain(tok);
    const tokens = JSON.stringify(await m.app.store.collection("tokens").find());
    expect(tokens).not.toContain(tok);
    expect(tokens).toContain(sha(tok));
    const audit: Reg[] = (await (await llamar(m.h, "GET", "plataforma/audit", { cookie: m.OP })).json()).items;
    expect(audit.some((e) => !e.orgId && JSON.stringify(e).includes("Operador Prueba"))).toBe(true);
  });

  it("C19 · soporte entra en solo lectura, queda en la bitácora y avisa aunque se intente apagar", async () => {
    const m = await mundo();
    const put = await llamar(m.h, "PUT", "notifications/preferences", { cookie: m.A1, body: { correo: { soporte_ingreso: false } } });
    expect(put.status).toBe(200);
    expect((await put.json()).items.find((i: Reg) => i.evento === "soporte_ingreso")).toMatchObject({ correo: true, bloqueado: true });
    const motivo = "Revisar un trabajo con error";
    const imp = await llamar(m.h, "POST", `plataforma/orgs/${m.orgId}/impersonate`, { cookie: m.OP, body: { motivo } });
    expect(imp.status).toBe(200);
    expect((imp.headers.get("set-cookie") ?? "").startsWith(`${sessionCookieName(pack.id)}=`)).toBe(true);
    const S = cookieDe(imp);
    const me = await llamar(m.h, "GET", "auth/me", { cookie: S });
    expect(me.status).toBe(200);
    const mj = await me.json();
    expect(mj.user.role).toBe("lector");
    expect(mj.org.id).toBe(m.orgId);
    const jobs = await llamar(m.h, "GET", "jobs", { cookie: S });
    expect(jobs.status).toBe(200);
    expect(await jobs.text()).toContain(m.jobId);
    const acc = await llamar(m.h, "GET", "account", { cookie: S });
    expect(acc.status).toBe(200);
    const fr = (await acc.json()).franjas.find((f: Reg) => f.tipo === "soporte");
    expect(String(fr?.texto).startsWith("Sesión de soporte de Operador Prueba · solo lectura · termina a las ")).toBe(true);
    for (const [ruta, body] of [
      ["jobs", { templateId: "t", name: "Trabajo Prueba" }],
      ["team", { email: "x@prueba.test", role: "lector" }],
    ] as const) {
      const r = await llamar(m.h, "POST", ruta, { cookie: S, body });
      expect(r.status, ruta).toBe(403);
      expect((await r.json()).error).toBe("Tu rol no permite esta acción");
    }
    const audit: Reg[] = (await (await llamar(m.h, "GET", "audit", { cookie: m.A1 })).json()).items;
    const e = audit.find((x) => x.action === "ingreso de soporte");
    expect(String(e?.by)).toContain("Operador Prueba");
    expect(String(e?.detail)).toContain(motivo);
    const notif = await (await llamar(m.h, "GET", "notifications", { cookie: m.A1 })).json();
    expect(notif.items.some((i: Reg) => i.evento === "soporte_ingreso")).toBe(true);
    await m.esperar(2);
    await new Promise((r) => setTimeout(r, 50));
    const cs = m.de("ana@prueba.test").filter((c) => c.subject === "Ingreso de soporte en tu cuenta");
    expect(cs).toHaveLength(1);
    expect(cs[0].texto).toContain(`Operador Prueba ingresó a Empresa Prueba en modo solo lectura el 1 de diciembre de 2026 por este motivo: ${motivo}.`);
    expect(botones(cs[0])).toEqual([]);
    expect(cs[0].html).toContain("Producto Prueba");
  });

  it("C20 · invitar a otro operador con Brevo caído responde 502 y anula el enlace", async () => {
    const m = await mundo();
    const dest = "otro.operador@prueba.test";
    statusBrevo = 500;
    const n0 = m.correos().length;
    const p1 = await llamar(m.h, "POST", "plataforma/operators", { cookie: m.OP, body: { email: dest } });
    expect(p1.status).toBe(502);
    const t1txt = await p1.text();
    expect(JSON.parse(t1txt).error).toBe(M7);
    await m.esperar(n0 + 1);
    const t1 = tokenDe(m.de(dest)[0]);
    expect(t1txt).not.toContain(t1);
    const avisos = JSON.stringify(await m.app.store.collection("avisos").find());
    expect(avisos).not.toContain(dest);
    expect(avisos).not.toContain(t1);
    statusBrevo = 201;
    const p2 = await llamar(m.h, "POST", "plataforma/operators", { cookie: m.OP, body: { email: dest } });
    expect(p2.status).toBe(201);
    expect(Object.keys(await p2.json())).not.toContain("enlace");
    await m.esperar(n0 + 2);
    const t2 = tokenDe(m.de(dest)[1]);
    expect(t2).not.toBe(t1);
    const s1 = await llamar(m.h, "GET", `plataforma/auth/setup/${t1}`);
    expect(s1.status).toBe(410);
    expect((await s1.json()).error).toBe(M1);
    const s2 = await llamar(m.h, "GET", `plataforma/auth/setup/${t2}`);
    expect(s2.status).toBe(200);
    expect((await s2.json()).email).toBe(dest);
  });

  it("C21 · la baja borra lo de la empresa y conserva sus cobros y la bitácora de plataforma", async () => {
    const m = await mundo();
    const ext = await llamar(m.h, "POST", `plataforma/orgs/${m.orgId}/extend-trial`, { cookie: m.OP, body: { dias: 7, ...M } });
    expect(ext.status).toBe(200);
    const pago = await llamar(m.h, "POST", `plataforma/orgs/${m.orgId}/payments`, { cookie: m.OP, body: { monto: "45000", fecha: "2026-11-30", medio: "transferencia", periodo: "2026-12", ...M } });
    expect(pago.status).toBe(201);
    const cobros0 = structuredClone(await m.store.paraEmpresa(m.orgId).collection<Reg>("cobros").find());
    const bit0 = structuredClone(await m.store.collection<Reg>("bitacora_plataforma").find());
    expect(cobros0.length).toBe(1);
    expect(bit0.length).toBeGreaterThan(0);
    const del = await llamar(m.h, "DELETE", "org", { cookie: m.A1, body: { confirmacion: "Empresa Prueba" } });
    expect(del.status).toBe(200);
    const cobros1 = await m.store.paraEmpresa(m.orgId).collection<Reg>("cobros").find();
    const bit1 = await m.store.collection<Reg>("bitacora_plataforma").find();
    expect(cobros1).toEqual(cobros0);
    expect(bit1).toEqual(bit0);
    expect(cobros1).toHaveLength(1);
    expect(cobros1[0].monto === "45000").toBe(true);
    const pagos = await llamar(m.h, "GET", "plataforma/payments", { cookie: m.OP });
    expect(pagos.status).toBe(200);
    expect((await pagos.json()).items).toContainEqual(expect.objectContaining({ monto: "45000", empresa: "" }));
    const aud = await llamar(m.h, "GET", "plataforma/audit", { cookie: m.OP });
    expect(aud.status).toBe(200);
    const items: Reg[] = (await aud.json()).items;
    for (const a of ["payments", "extend-trial"]) expect(items.some((e) => e.accion === a && e.orgId === m.orgId), a).toBe(true);
    expect(JSON.stringify(bit1)).not.toContain("ana@prueba.test");
    for (const n of ["sesiones", "tokens", "avisos", "suscripciones"]) expect(JSON.stringify(await m.app.store.collection(n).find()), n).not.toContain(m.orgId);
    expect((await llamar(m.h, "GET", "auth/me", { cookie: m.A1 })).status).toBe(401);
  });
});
