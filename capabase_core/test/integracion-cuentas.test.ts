/**
 * INT-1 · integración de la tanda A, bloques 1 a 5 juntos (cuentas, invitaciones, recuperación, correos, límites, baja).
 * Datos inventados; Brevo es un `fetch` simulado con clave falsa y la base vive en una carpeta temporal: nunca red.
 * C15 se mide con comandos (ver 02-pruebas.md); C10 suma, además de lo de aquí, el comando de aislamiento.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, createHandlers, sessionCookieName } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { RUTAS } from "../src/api/rutas";
import { catalogoAvisos } from "../src/avisos/catalogo";
import { TEXTOS_AVISOS } from "../src/avisos/textos";
import type { Pack } from "../src/types";

const T = Date.parse("2026-12-01T12:00:00.000Z");
const MIN = 60_000;
const BREVO = "https://api.brevo.com/v3/smtp/email";
const M5 = "Tu sesión terminó. Vuelve a entrar.";
const M2 = "Esta invitación venció o fue anulada. Pide a quien te invitó que la envíe de nuevo.";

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
  headers: Headers;
  method: string;
  sender: string;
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

const dirs: string[] = [];
let llamadas: Llamada[] = [];
let statusBrevo = 201;

interface Mundo {
  app: Capabase;
  h: Handlers;
  tmp: string;
  correos: () => Correo[];
  esperar: (n: number) => Promise<void>;
  paso: () => void;
}

async function mundo(plan?: string): Promise<Mundo> {
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.stubEnv("CORREO_PROVEEDOR", "brevo");
  vi.stubEnv("BREVO_API_KEY", "clave-falsa-de-prueba");
  vi.stubEnv("CORREO_REMITENTE", "avisos@prueba.test");
  vi.stubEnv("CAPABASE_PLAN_PRUEBA", plan ?? "");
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
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "int-cuentas-"));
  dirs.push(tmp);
  const app = new Capabase({ pack, dataDir: tmp, storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s", demo: false });
  await app.whenReady();
  let reloj = T;
  const correos = (): Correo[] =>
    llamadas
      .filter((c) => c.url === BREVO)
      .map((c) => {
        const j = JSON.parse(String(c.init.body));
        return { to: j.to[0].email, subject: j.subject, texto: j.textContent, html: j.htmlContent, headers: new Headers(c.init.headers as HeadersInit), method: String(c.init.method), sender: j.sender.email };
      });
  return {
    app,
    h: createHandlers(app),
    tmp,
    correos,
    esperar: (n) => vi.waitFor(() => expect(llamadas.filter((c) => c.url === BREVO).length).toBeGreaterThanOrEqual(n)),
    paso: () => {
      reloj += MIN;
      vi.setSystemTime(reloj);
    },
  };
}

const tokenDe = (c: Correo) => /\?t=([A-Za-z0-9_-]{43})/.exec(c.texto)![1];
const ultimoConfirma = (m: Mundo, email: string) => [...m.correos()].reverse().find((c) => c.to === email && c.subject === "Confirma tu correo")!;
const ultimoA = (m: Mundo, email: string) => [...m.correos()].reverse().find((c) => c.to === email)!;
const botones = (c: Correo) => [...c.html.matchAll(/<a href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map((x) => ({ href: x[1].replace(/&amp;/g, "&"), texto: x[2] }));

interface Recorrido {
  r: Record<string, Response>;
  A1: string;
  B1?: string;
  B2?: string;
  B3?: string;
  orgId: string;
  anaId: string;
  betoId?: string;
  tokAna?: string;
  tokBeto?: string;
  tokReset?: string;
}

/** R1…R<hasta> del recorrido de la spec, cada paso desde R3 un minuto después del anterior */
async function recorrer(m: Mundo, hasta: number): Promise<Recorrido> {
  const { h } = m;
  const out: Recorrido = { r: {}, A1: "", orgId: "", anaId: "" };
  const R = out.r;
  R.R1 = await llamar(h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Ana", email: "ana@prueba.test", password: "secreta123" } });
  const j1 = await R.R1.clone().json();
  out.A1 = cookieDe(R.R1);
  out.orgId = j1.org.id;
  out.anaId = j1.user.id;
  if (hasta < 2) return out;
  R.R2 = await llamar(h, "GET", "account", { cookie: out.A1 });
  if (hasta < 3) return out;
  m.paso();
  R.R3 = await llamar(h, "POST", "team", { cookie: out.A1, body: { email: "beto@prueba.test", name: "Beto", role: "editor" } });
  if (hasta < 4) return out;
  m.paso();
  await m.esperar(1);
  out.tokAna = tokenDe(m.correos()[0]);
  R.R4 = await llamar(h, "POST", "auth/verify", { body: { token: out.tokAna } });
  if (hasta < 5) return out;
  m.paso();
  R.R5 = await llamar(h, "GET", "account", { cookie: out.A1 });
  if (hasta < 6) return out;
  m.paso();
  R.R6 = await llamar(h, "POST", "team", { cookie: out.A1, body: { email: "beto@prueba.test", name: "Beto", role: "editor" } });
  if (hasta < 7) return out;
  m.paso();
  await m.esperar(2);
  out.tokBeto = tokenDe(ultimoA(m, "beto@prueba.test"));
  R.R7 = await llamar(h, "GET", `auth/invitation/${out.tokBeto}`);
  if (hasta < 8) return out;
  m.paso();
  R.R8 = await llamar(h, "POST", `auth/invitation/${out.tokBeto}/accept`, { body: { name: "Beto", password: "secreta456" } });
  out.B1 = cookieDe(R.R8);
  const eq = await (await llamar(h, "GET", "team", { cookie: out.A1 })).json();
  out.betoId = eq.miembros.find((u: Reg) => u.email === "beto@prueba.test")?.id;
  if (hasta < 9) return out;
  m.paso();
  R.R9 = await llamar(h, "POST", "auth/login", { body: { email: "beto@prueba.test", password: "secreta456" } });
  out.B2 = cookieDe(R.R9);
  if (hasta < 10) return out;
  m.paso();
  R.R10 = await llamar(h, "POST", `team/${out.betoId}/reset-link`, { cookie: out.A1 });
  if (hasta < 11) return out;
  await m.esperar(3);
  out.tokReset = tokenDe(ultimoA(m, "beto@prueba.test"));
  m.paso();
  R.R11 = await llamar(h, "POST", "auth/reset", { body: { token: out.tokReset, password: "clave-nueva-1" } });
  if (hasta < 12) return out;
  await m.esperar(4);
  m.paso();
  R.R12 = await llamar(h, "POST", "auth/login", { body: { email: "beto@prueba.test", password: "clave-nueva-1" } });
  out.B3 = cookieDe(R.R12);
  return out;
}

/** Cuenta base: R1, R4, R6 y R8 hechos */
const base = (m: Mundo) => recorrer(m, 8);

async function archivos(dir: string): Promise<string[]> {
  const res: string[] = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) res.push(...(await archivos(p)));
    else res.push(p);
  }
  return res;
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

describe("INT-1 · cuentas, invitaciones, correos y baja", () => {
  it("C1 · cuenta nueva: prueba, verificación e invitar", async () => {
    const m = await mundo();
    const o = await recorrer(m, 5);
    expect(o.r.R1.status).toBe(201);
    expect(o.r.R1.headers.get("set-cookie")).toBeTruthy();
    expect(o.r.R2.status).toBe(200);
    const c2 = await o.r.R2.json();
    expect(c2.estado).toBe("prueba");
    expect(c2.plan.id).toBe("profesional");
    expect(c2.franjas).toContainEqual(expect.objectContaining({ tipo: "correo_sin_verificar", texto: "Confirma tu correo" }));
    expect(c2.franjas).toContainEqual(expect.objectContaining({ tipo: "prueba", texto: "Te quedan 14 días de prueba" }));
    expect(o.r.R3.status).toBe(403);
    expect((await o.r.R3.json()).error).toBe("Confirma tu correo para continuar");
    expect(m.correos().some((c) => c.to === "beto@prueba.test")).toBe(false);
    expect(o.r.R4.status).toBe(200);
    const c5 = await o.r.R5.json();
    expect(c5.estado).toBe("prueba");
    expect(c5.franjas.some((f: Reg) => f.tipo === "correo_sin_verificar")).toBe(false);
  });

  it("C2 · la invitación aceptada deja una persona verificada con sesión", async () => {
    const m = await mundo();
    const o = await recorrer(m, 8);
    expect(o.r.R6.status).toBe(201);
    expect(o.r.R7.status).toBe(200);
    expect(await o.r.R7.json()).toEqual({ empresa: "Empresa Prueba", invitador: "Ana", rol: "editor", email: "beto@prueba.test" });
    expect(o.r.R8.status).toBe(201);
    expect(o.r.R8.headers.get("set-cookie")).toBeTruthy();
    const me = await (await llamar(m.h, "GET", "auth/me", { cookie: o.B1 })).json();
    expect(me.user.role).toBe("editor");
    expect(me.user.correoVerificado).toBe(true);
    expect(me.org.id).toBe(o.orgId);
    const ses = await (await llamar(m.h, "GET", "auth/sessions", { cookie: o.B1 })).json();
    const lista: Reg[] = Array.isArray(ses) ? ses : ses.items;
    expect(lista).toHaveLength(1);
    expect(lista[0].actual).toBe(true);
    const teamRes = await llamar(m.h, "GET", "team", { cookie: o.A1 });
    const texto = await teamRes.text();
    const eq = JSON.parse(texto);
    expect(eq.miembros.map((u: Reg) => u.email)).toContain("beto@prueba.test");
    expect(eq.invitaciones).toEqual([]);
    expect(texto).not.toContain("preferenciasAvisos");
    expect(texto).not.toContain("passwordHash");
    const audit = await (await llamar(m.h, "GET", "audit", { cookie: o.A1 })).json();
    expect(audit.items.find((e: Reg) => e.action === "persona invitada")?.detail).toBe("beto@prueba.test (editor)");
    const cuenta = await (await llamar(m.h, "GET", "account", { cookie: o.A1 })).json();
    expect(cuenta.uso.miembros).toBe(2);
  });

  it("C3 · restablecer cierra las sesiones de la persona y la avisa", async () => {
    const m = await mundo();
    const o = await recorrer(m, 9);
    const antes = await (await llamar(m.h, "GET", "auth/sessions", { cookie: o.B1 })).json();
    expect(Array.isArray(antes) ? antes : antes.items).toHaveLength(2);
    m.paso();
    const R10 = await llamar(m.h, "POST", `team/${o.betoId}/reset-link`, { cookie: o.A1 });
    expect(R10.status).toBe(200);
    expect(Object.keys(await R10.json())).not.toContain("temporaryPassword");
    await m.esperar(3);
    const tok = tokenDe(ultimoA(m, "beto@prueba.test"));
    m.paso();
    const R11 = await llamar(m.h, "POST", "auth/reset", { body: { token: tok, password: "clave-nueva-1" } });
    expect(R11.status).toBe(200);
    expect(R11.headers.get("set-cookie")).toBeNull();
    m.paso();
    const R12 = await llamar(m.h, "POST", "auth/login", { body: { email: "beto@prueba.test", password: "clave-nueva-1" } });
    expect(R12.status).toBe(200);
    const B3 = cookieDe(R12);
    for (const c of [o.B1, o.B2]) {
      const r = await llamar(m.h, "GET", "auth/me", { cookie: c });
      expect(r.status).toBe(401);
      expect((await r.json()).error).toBe(M5);
    }
    expect((await llamar(m.h, "GET", "auth/me", { cookie: o.A1 })).status).toBe(200);
    const s3 = await (await llamar(m.h, "GET", "auth/sessions", { cookie: B3 })).json();
    expect(Array.isArray(s3) ? s3 : s3.items).toHaveLength(1);
    const notif = await (await llamar(m.h, "GET", "notifications", { cookie: B3 })).json();
    expect(notif.items.some((i: Reg) => i.evento === "contrasena_cambiada")).toBe(true);
    expect(notif.unread).toBeGreaterThanOrEqual(1);
    const audit = await (await llamar(m.h, "GET", "audit", { cookie: o.A1 })).json();
    expect(audit.items.find((e: Reg) => e.action === "acceso restablecido")?.detail).toContain("beto@prueba.test");
  });

  it("C4 · los correos de la tanda salen por Brevo con su texto y su botón", async () => {
    const m = await mundo();
    const o = await recorrer(m, 12);
    await m.esperar(5);
    const cs = m.correos();
    expect(cs).toHaveLength(5);
    expect(cs.map((c) => [c.to, c.subject])).toEqual([
      ["ana@prueba.test", "Confirma tu correo"],
      ["ana@prueba.test", "Tu cuenta en Producto Prueba está lista"],
      ["beto@prueba.test", "Ana te invitó a Empresa Prueba"],
      ["beto@prueba.test", "Crea una contraseña nueva"],
      ["beto@prueba.test", "Tu contraseña cambió"],
    ]);
    for (const c of cs) {
      expect(c.method).toBe("POST");
      expect(c.headers.get("api-key")).toBe("clave-falsa-de-prueba");
      expect(c.sender).toBe("avisos@prueba.test");
    }
    const [c1, cb, c2, c3, c4] = cs;
    const e1 = `https://app.prueba.test/acceso/verificar?t=${tokenDe(c1)}`;
    const e2 = `https://app.prueba.test/acceso/invitacion?t=${tokenDe(c2)}`;
    const e3 = `https://app.prueba.test/acceso/restablecer?t=${tokenDe(c3)}`;
    expect(c1.texto).toContain(`Hola Ana. Para confirmar tu correo en Producto Prueba, usa este enlace: ${e1}. Vence en 24 horas.`);
    expect(c2.texto).toContain(e2);
    expect(c2.texto).toContain("Vence en 7 días.");
    expect(c3.texto).toContain(e3);
    expect(c3.texto).toContain("Vence en 1 hora.");
    expect(c4.texto).toContain("La contraseña de tu cuenta en Producto Prueba cambió el 1 de diciembre de 2026. Cerramos tus demás sesiones. Si no fuiste tú, escríbenos respondiendo este correo.");
    expect(botones(c1)).toEqual([{ href: e1, texto: "Confirmar mi correo" }]);
    expect(cb.texto).toContain("Te dejamos los primeros pasos en https://app.prueba.test/bienvenida.");
    expect(botones(cb)).toEqual([{ href: "https://app.prueba.test/bienvenida", texto: "Abrir Producto Prueba" }]);
    expect(botones(c2)).toEqual([{ href: e2, texto: "Aceptar invitación" }]);
    expect(botones(c3)).toEqual([{ href: e3, texto: "Crear contraseña nueva" }]);
    expect(botones(c4)).toEqual([]);
    for (const c of cs) {
      expect(c.html).toContain("Producto Prueba");
      expect(c.html.toLowerCase()).not.toContain("<img");
      expect(c.html.toLowerCase()).not.toContain("<script");
      expect(c.html.toLowerCase()).not.toContain("src=");
      for (const t of [c.subject, c.texto]) for (const x of ["{", "}", "!", "¡"]) expect(t).not.toContain(x);
    }
    expect(o.tokAna).toBe(tokenDe(c1));
  });

  it("C5 · ningún token en claro queda en la base", async () => {
    const m = await mundo();
    await recorrer(m, 12);
    await m.esperar(5);
    const conToken = m.correos().filter((c) => /\?t=/.test(c.texto));
    expect(conToken).toHaveLength(3);
    const tokens = conToken.map(tokenDe);
    const todos = await Promise.all((await archivos(m.tmp)).map((f) => fs.readFile(f, "utf8")));
    expect(todos.length).toBeGreaterThan(0);
    for (const t of tokens) {
      for (const c of todos) expect(c).not.toContain(t);
      expect(todos.some((c) => c.includes(sha(t)))).toBe(true);
    }
    for (const c of todos) expect(c).not.toContain("?t=");
  });

  it("C6 · un correo con token que falla no se reintenta y uno sin token sí", async () => {
    const m = await mundo();
    statusBrevo = 500;
    const R1 = await llamar(m.h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Ana", email: "ana@prueba.test", password: "secreta123" } });
    expect(R1.status).toBe(201);
    const A1 = cookieDe(R1);
    await m.esperar(1);
    const tok1 = tokenDe(m.correos()[0]);
    vi.setSystemTime(T + 2 * MIN);
    const pw = await llamar(m.h, "POST", "auth/password", { cookie: A1, body: { current: "secreta123", next: "clave-nueva-2" } });
    expect(pw.status).toBe(200);
    await m.esperar(3);
    const avisos = () => m.app.store.collection<Reg>("avisos").find();
    await vi.waitFor(async () => {
      const a = await avisos();
      expect(a.find((x) => x.evento === "verificar_correo" && x.canal === "correo")?.estado).toBe("fallido");
      expect(a.find((x) => x.evento === "contrasena_cambiada" && x.canal === "correo")?.intentos).toBe(1);
    });
    const antes = await avisos();
    const v = antes.find((x) => x.evento === "verificar_correo" && x.canal === "correo")!;
    const c = antes.find((x) => x.evento === "contrasena_cambiada" && x.canal === "correo")!;
    expect(v).toMatchObject({ estado: "fallido", intentos: 1 });
    expect(c).toMatchObject({ estado: "pendiente", intentos: 1 });
    const b = antes.find((x) => x.evento === "bienvenida" && x.canal === "correo")!;
    expect(b).toMatchObject({ estado: "pendiente", intentos: 1 });
    for (const x of [v, c]) {
      expect(String(x.error)).toContain("respondió 500");
      expect(String(x.error)).not.toContain("clave-falsa-de-prueba");
      expect(String(x.error)).not.toContain("ana@prueba.test");
    }
    expect(JSON.stringify(antes)).not.toContain("?t=");

    statusBrevo = 201;
    vi.setSystemTime(T + 3 * 60 * MIN);
    const n0 = m.correos().length;
    await m.app.avisos.reintentar(new Date());
    const tras = m.correos();
    expect(tras.length - n0).toBe(2);
    const reenviados = tras.slice(n0);
    for (const r of reenviados) expect(r.to).toBe("ana@prueba.test");
    expect(reenviados.map((r) => r.subject).sort()).toEqual(["Tu contraseña cambió", "Tu cuenta en Producto Prueba está lista"].sort());
    const despues = await avisos();
    expect(despues.find((x) => x.id === c.id)?.estado).toBe("enviado");
    expect(despues.find((x) => x.id === b.id)?.estado).toBe("enviado");
    expect(despues.find((x) => x.id === v.id)?.estado).toBe("fallido");

    const rs = await llamar(m.h, "POST", "auth/verify/resend", { cookie: A1 });
    expect(rs.status).toBe(200);
    await m.esperar(n0 + 3);
    const ult = m.correos()[m.correos().length - 1];
    expect(ult.to).toBe("ana@prueba.test");
    expect(ult.subject).toBe("Confirma tu correo");
    const tok2 = tokenDe(ult);
    expect(tok2).not.toBe(tok1);
    expect((await llamar(m.h, "POST", "auth/verify", { body: { token: tok2 } })).status).toBe(200);
    const me = await (await llamar(m.h, "GET", "auth/me", { cookie: A1 })).json();
    expect(me.user.correoVerificado).toBe(true);
  });

  it("C7 · catálogo, textos y preferencias dicen lo mismo", async () => {
    const m = await mundo();
    const o = await base(m);
    const clavesCat = Object.keys(catalogoAvisos).sort();
    expect(clavesCat.length).toBeGreaterThanOrEqual(22); // piso, no total: un evento nuevo no rompe esta prueba (RO-99)
    expect(Object.keys(TEXTOS_AVISOS).sort()).toEqual(clavesCat);
    for (const e of clavesCat) {
      expect(catalogoAvisos[e as keyof typeof catalogoAvisos].asunto).toBe(TEXTOS_AVISOS[e as keyof typeof TEXTOS_AVISOS].asunto);
      expect(catalogoAvisos[e as keyof typeof catalogoAvisos].cuerpo).toBe(TEXTOS_AVISOS[e as keyof typeof TEXTOS_AVISOS].cuerpo);
    }
    const apagables = clavesCat.filter((e) => catalogoAvisos[e as keyof typeof catalogoAvisos].apagable).sort();
    expect(apagables).toEqual(["bienvenida", "bienvenida_recordatorio", "cuota_100", "cuota_80", "prueba_por_terminar", "resumen_mensual", "trabajo_listo", "vencimiento_proximo", "carpeta_vencida", "carpeta_vigilada", "resumen_noche"].sort());
    expect(clavesCat.filter((e) => !catalogoAvisos[e as keyof typeof catalogoAvisos].apagable).length).toBeGreaterThanOrEqual(16);
    expect(catalogoAvisos.operador_pago_manual.apagable).toBe(false);

    const res = await llamar(m.h, "GET", "notifications/preferences", { cookie: o.A1 });
    expect(res.status).toBe(200);
    const items: Reg[] = (await res.json()).items;
    const esperados = Object.entries(catalogoAvisos)
      .filter(([, v]) => v.canales.includes("correo") && v.destinatarios !== "operadores")
      .map(([k]) => k)
      .sort();
    expect(items.map((i) => i.evento).sort()).toEqual(esperados);
    expect(items.some((i) => i.evento === "operador_pago_manual")).toBe(false);
    for (const i of items) expect(i.bloqueado).toBe(!catalogoAvisos[i.evento as keyof typeof catalogoAvisos].apagable);
    expect(items.filter((i) => i.bloqueado).map((i) => i.evento).sort()).toEqual(
      ["verificar_correo", "recuperar_contrasena", "contrasena_cambiada", "invitacion", "pago_recibido", "pago_fallido", "prueba_terminada", "cuenta_suspendida", "cuenta_reactivada", "soporte_ingreso", "segundo_factor_quitado", "segundo_factor_desactivado", "codigos_respaldo_nuevos"].sort(),
    );
    expect(items.filter((i) => !i.bloqueado).map((i) => i.evento).sort()).toEqual(["prueba_por_terminar", "cuota_80", "cuota_100", "trabajo_listo", "bienvenida", "bienvenida_recordatorio", "vencimiento_proximo", "resumen_mensual", "carpeta_vencida", "carpeta_vigilada", "resumen_noche"].sort());
  });

  it("C8 · un aviso de seguridad llega aunque se intente apagar", async () => {
    const m = await mundo();
    const o = await base(m);
    await m.esperar(2);
    const n0 = m.correos().length;
    const put = await llamar(m.h, "PUT", "notifications/preferences", { cookie: o.A1, body: { correo: { contrasena_cambiada: false } } });
    expect(put.status).toBe(200);
    const item = (await put.json()).items.find((i: Reg) => i.evento === "contrasena_cambiada");
    expect(item).toMatchObject({ correo: true, bloqueado: true });
    m.paso();
    const pw = await llamar(m.h, "POST", "auth/password", { cookie: o.A1, body: { current: "secreta123", next: "clave-nueva-2" } });
    expect(pw.status).toBe(200);
    await m.esperar(n0 + 1);
    const nuevo = m.correos().slice(n0);
    expect(nuevo.some((c) => c.to === "ana@prueba.test" && c.subject === "Tu contraseña cambió")).toBe(true);
  });

  it("C9 · el límite de miembros cuenta invitaciones pendientes y anuladas", async () => {
    // RF-56: `estudio` es el plan de la semilla con los mismos límites que medía este caso (30 y 3)
    const m = await mundo("estudio");
    const o = await base(m);
    await m.esperar(2);
    m.paso();
    const c = await llamar(m.h, "POST", "team", { cookie: o.A1, body: { email: "carla@prueba.test", role: "lector" } });
    expect(c.status).toBe(201);
    const idCarla = (await c.json()).id;
    await m.esperar(3);
    const tokCarla = tokenDe(ultimoA(m, "carla@prueba.test"));
    const n0 = m.correos().length;
    m.paso();
    const d = await llamar(m.h, "POST", "team", { cookie: o.A1, body: { email: "dario@prueba.test", role: "lector" } });
    expect(d.status).toBe(402);
    expect(await d.json()).toEqual({ error: "Tu plan permite 3 personas. Cambia de plan o quita a alguien para invitar.", code: "limite_miembros" });
    await new Promise((r) => setTimeout(r, 50));
    expect(m.correos().length).toBe(n0);
    expect(m.correos().some((x) => x.to === "dario@prueba.test")).toBe(false);
    m.paso();
    expect((await llamar(m.h, "DELETE", `team/invitations/${idCarla}`, { cookie: o.A1 })).status).toBe(200);
    expect((await llamar(m.h, "GET", `auth/invitation/${tokCarla}`)).status).toBe(410);
    m.paso();
    expect((await llamar(m.h, "POST", "team", { cookie: o.A1, body: { email: "dario@prueba.test", role: "lector" } })).status).toBe(201);
    const cuenta = await (await llamar(m.h, "GET", "account", { cookie: o.A1 })).json();
    expect(cuenta.limites).toEqual({ trabajosMes: 30, miembros: 3 });
    expect(cuenta.uso.miembros).toBe(3);
  });

  it("C10 · RUTAS trae las rutas de toda la tanda con su marca", () => {
    const k = (r: { metodo: string; patron: string }) => `${r.metodo} ${r.patron}`;
    const publicas = RUTAS.filter((r) => !r.sesion && !r.operador).map(k).sort();
    expect(publicas).toEqual(
      [
        "GET health", "GET pack", "POST auth/login", "POST auth/register", "POST auth/logout", "POST auth/verify", "POST auth/forgot", "POST auth/reset",
        "GET auth/invitation/:token", "POST auth/invitation/:token/accept", "GET plans",
        "POST cobro/:proveedor/notificacion", "GET cobro/:proveedor/vuelta", "POST cobro/:proveedor/vuelta",
        "POST auth/login/totp", "GET auth/google", "GET auth/google/vuelta", "POST auth/google/cuenta",
        "POST contacto", "POST entrada/correo/:secreto", "GET seguimiento/:token",
      ].sort(),
    );
    const conSesion = RUTAS.filter((r) => r.sesion && !r.operador).map(k);
    for (const e of [
      "GET auth/sessions", "DELETE auth/sessions/:id", "POST auth/sessions/close-others", "POST auth/password", "POST auth/verify/resend", "GET notifications",
      "POST notifications/:id/read", "POST notifications/read-all", "GET notifications/preferences", "PUT notifications/preferences", "POST team/invitations/:id/resend",
      "DELETE team/invitations/:id", "POST team/:id/reset-link", "GET account",
    ]) expect(conSesion, e).toContain(e);
    expect(RUTAS.map(k)).not.toContain("POST team/:id/reset-password");
    const consola = RUTAS.filter((r) => r.patron.startsWith("plataforma/"));
    expect(consola.length).toBeGreaterThan(0);
    expect(consola.filter((r) => !r.operador).map(k)).toEqual([]);
  });

  it("C11 · lo que ve y hace cada rol de la app", async () => {
    const m = await mundo();
    const o = await base(m);
    await m.esperar(2);
    await m.app.store.collection("users").insert({
      id: "u_eva",
      orgId: o.orgId,
      email: "eva@prueba.test",
      name: "Eva",
      role: "lector",
      correoVerificado: true,
      passwordHash: await hashPassword("secreta789"),
      createdAt: new Date().toISOString(),
    } as never);
    const E1 = cookieDe(await llamar(m.h, "POST", "auth/login", { body: { email: "eva@prueba.test", password: "secreta789" } }));
    expect(E1).toContain("=");
    const n0 = m.correos().length;
    for (const cookie of [o.B1!, E1]) {
      for (const [metodo, ruta, body] of [
        ["POST", "team", { email: "x@prueba.test", role: "lector" }],
        ["POST", `team/${o.anaId}/reset-link`, undefined],
      ] as const) {
        const r = await llamar(m.h, metodo, ruta, { cookie, body });
        expect(r.status).toBe(403);
        expect((await r.json()).error).toBe("Tu rol no permite esta acción");
      }
    }
    await new Promise((r) => setTimeout(r, 50));
    expect(m.correos().length).toBe(n0);
    const lecturas = ["notifications", "notifications/preferences", "account", "auth/sessions"];
    for (const cookie of [o.A1, o.B1!, E1]) for (const ruta of lecturas) expect((await llamar(m.h, "GET", ruta, { cookie })).status, ruta).toBe(200);
    for (const ruta of lecturas) {
      const r = await llamar(m.h, "GET", ruta);
      expect(r.status, ruta).toBe(401);
      expect((await r.json()).error).toBe(M5);
    }
  });

  it("C16 · la baja borra lo de la empresa en las colecciones nuevas y no toca otra", async () => {
    const m = await mundo();
    const o = await recorrer(m, 10);
    await m.esperar(3);
    const tr = o.tokReset ?? tokenDe(ultimoA(m, "beto@prueba.test"));
    m.paso();
    const c = await llamar(m.h, "POST", "team", { cookie: o.A1, body: { email: "carla@prueba.test", role: "lector" } });
    expect(c.status).toBe(201);
    await m.esperar(4);
    const tc = tokenDe(ultimoA(m, "carla@prueba.test"));
    m.paso();
    const ro = await llamar(m.h, "POST", "auth/register", { body: { orgName: "Otra Empresa", name: "Olga", email: "olga@prueba.test", password: "secreta321" } });
    expect(ro.status).toBe(201);
    const O1 = cookieDe(ro);
    const jo = await ro.json();
    await m.esperar(5);
    const cols = ["sesiones", "tokens", "avisos", "suscripciones"];
    const delOlga = async () => {
      const foto: Record<string, Reg[]> = {};
      for (const n of cols) foto[n] = (await m.app.store.collection<Reg>(n).find()).filter((x) => JSON.stringify(x).includes(jo.org.id) || JSON.stringify(x).includes(jo.user.id));
      return foto;
    };
    await vi.waitFor(async () => {
      const a = (await delOlga()).avisos;
      expect(a.length).toBeGreaterThan(0);
      expect(a.every((x) => x.estado === "enviado")).toBe(true);
    });
    const antes = await delOlga();
    for (const n of cols) expect(antes[n].length, n).toBeGreaterThan(0);

    m.paso();
    const del = await llamar(m.h, "DELETE", "org", { cookie: o.A1, body: { confirmacion: "Empresa Prueba" } });
    expect(del.status).toBe(200);
    for (const n of cols) {
      const txt = JSON.stringify(await m.app.store.collection<Reg>(n).find());
      for (const x of [o.orgId, o.anaId, o.betoId!, "carla@prueba.test"]) expect(txt, `${n} ${x}`).not.toContain(x);
    }
    expect(await delOlga()).toEqual(antes);
    expect((await llamar(m.h, "GET", `auth/invitation/${tc}`)).status).toBe(410);
    expect((await llamar(m.h, "POST", "auth/reset", { body: { token: tr, password: "clave-nueva-3" } })).status).toBe(410);
    expect((await llamar(m.h, "GET", "auth/me", { cookie: o.B1 })).status).toBe(401);
    expect((await llamar(m.h, "GET", "auth/me", { cookie: O1 })).status).toBe(200);
    const cuenta = await llamar(m.h, "GET", "account", { cookie: O1 });
    expect(cuenta.status).toBe(200);
    expect((await cuenta.json()).estado).toBe("prueba");
  });

  it("C17 · capabase.ts solo cablea los módulos de la tanda", async () => {
    const src = await fs.readFile(path.join(__dirname, "../src/engine/capabase.ts"), "utf8");
    const patron = /createHash|htmlCorreo|botonCorreo|textoAviso|formatDateLong|Confirma tu correo|Tu plan permite|Tu cuenta está suspendida|Este enlace venció|"(sesiones|tokens|avisos|suscripciones|operadores|cobros|planes|bitacora_plataforma)"/;
    expect(src.split("\n").filter((l) => patron.test(l))).toEqual([]);
    // gemelo de presencia: el motor sí crea y usa los módulos
    expect(src).toContain("new Avisos(");
  });

  it("C22 · la invitación de otra empresa al mismo correo sobrevive a la baja de A", async () => {
    const m = await mundo();
    const o = await base(m);
    await m.esperar(3);
    m.paso();
    const ro = await llamar(m.h, "POST", "auth/register", { body: { orgName: "Otra Empresa", name: "Olga", email: "olga@prueba.test", password: "secreta321" } });
    expect(ro.status).toBe(201);
    const O1 = cookieDe(ro);
    const orgOlga = (await ro.json()).org.id;
    await m.esperar(4);
    m.paso();
    expect((await llamar(m.h, "POST", "auth/verify", { body: { token: tokenDe(ultimoConfirma(m, "olga@prueba.test")) } })).status).toBe(200);
    m.paso();
    const ia = await llamar(m.h, "POST", "team", { cookie: o.A1, body: { email: "carla@prueba.test", role: "lector" } });
    expect(ia.status).toBe(201);
    await m.esperar(5);
    const ta = tokenDe(m.correos().filter((c) => c.subject === "Ana te invitó a Empresa Prueba" && c.to === "carla@prueba.test")[0]);
    m.paso();
    const io = await llamar(m.h, "POST", "team", { cookie: O1, body: { email: "carla@prueba.test", role: "editor" } });
    expect(io.status).toBe(201);
    await m.esperar(6);
    const to = tokenDe(m.correos().filter((c) => c.subject === "Olga te invitó a Otra Empresa" && c.to === "carla@prueba.test")[0]);
    const va = await llamar(m.h, "GET", `auth/invitation/${ta}`);
    expect(va.status).toBe(200);
    expect(await va.json()).toMatchObject({ empresa: "Empresa Prueba", rol: "lector" });
    const vo = await llamar(m.h, "GET", `auth/invitation/${to}`);
    expect(vo.status).toBe(200);
    expect(await vo.json()).toMatchObject({ empresa: "Otra Empresa", rol: "editor" });
    m.paso();
    expect((await llamar(m.h, "DELETE", "org", { cookie: o.A1, body: { confirmacion: "Empresa Prueba" } })).status).toBe(200);
    const ta2 = await llamar(m.h, "GET", `auth/invitation/${ta}`);
    expect(ta2.status).toBe(410);
    expect((await ta2.json()).error).toBe(M2);
    const to2 = await llamar(m.h, "GET", `auth/invitation/${to}`);
    expect(to2.status).toBe(200);
    expect((await to2.json()).empresa).toBe("Otra Empresa");
    m.paso();
    const ac = await llamar(m.h, "POST", `auth/invitation/${to}/accept`, { body: { name: "Carla", password: "secreta654" } });
    expect(ac.status).toBe(201);
    const C1 = cookieDe(ac);
    expect(ac.headers.get("set-cookie")!.startsWith(`${sessionCookieName(pack.id)}=`)).toBe(true);
    const me = await (await llamar(m.h, "GET", "auth/me", { cookie: C1 })).json();
    expect(me.user.role).toBe("editor");
    expect(me.org.id).toBe(orgOlga);
    const eq = await (await llamar(m.h, "GET", "team", { cookie: O1 })).json();
    expect(eq.miembros.map((u: Reg) => u.email)).toContain("carla@prueba.test");
    expect(eq.invitaciones).toEqual([]);
  });
});
