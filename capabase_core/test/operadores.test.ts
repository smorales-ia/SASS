/**
 * RF-14 · operadores de la plataforma: alta con TOTP, entrada en dos pasos, sesión de 8 h, IP permitidas, invitar y
 * desactivar. Datos inventados; correo y base son dobles (MemoryStore), nunca red. C26, C27 y C28 se miden con
 * comandos (ver 02-pruebas.md). El TOTP se calcula aquí con `node:crypto` para que la prueba no dependa del módulo.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHash, createHmac } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "../src/server";
import { correoFromEnv } from "../src/avisos/correo";
import type { Correo } from "../src/avisos/correo";
import { createToken, listTokens } from "../src/auth/tokens";
import { RUTAS } from "../src/api/rutas";
import type { Pack } from "../src/types";
import { correoCon, correosCon } from "./ayudantes/correos";

const T = Date.parse("2026-12-01T12:00:00.000Z");
const MIN = 60_000;
const HORA = 3_600_000;
const M1 = "Este enlace venció o ya se usó. Pide un enlace nuevo.";
const M2 = "El correo o la contraseña no coinciden";
const M3 = "El código no es válido. Revisa tu app de autenticación y vuelve a intentar.";
const M4 = '{"error":"Ruta no encontrada"}';
const M5 = "Tu sesión terminó. Vuelve a entrar.";
const M6 = "Demasiados intentos. Espera unos minutos y vuelve a intentar.";
const M7 = "No pudimos enviar el correo de acceso. Vuelve a intentar en unos minutos.";
const BASE = "https://app.example.com/plataforma/alta?t=";
const ASUNTO = "Tu acceso a la consola de Producto Prueba";
const CLAVE = "clave-op-123";
const COOKIE_OP = "capabase_op_demo";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

// ───────────── TOTP local (RFC 6238, SHA-1, 6 dígitos, 30 s) ─────────────
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function b32Dec(s: string): Buffer {
  let bits = 0;
  let val = 0;
  const out: number[] = [];
  for (const ch of s.replace(/=+$/, "")) {
    val = (val << 5) | B32.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((val >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}
function codigoDe(secret: Buffer, seg: number, delta = 0): string {
  const c = Buffer.alloc(8);
  c.writeBigUInt64BE(BigInt(Math.floor(seg / 30) + delta));
  const h = createHmac("sha1", secret).update(c).digest();
  const o = h[19] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, "0");
}
const ahoraSeg = () => Math.floor(Date.now() / 1000);
/** Un código que no vale en la ventana actual */
const codigoMalo = (secret: Buffer) => {
  const validos = [-1, 0, 1].map((d) => codigoDe(secret, ahoraSeg(), d));
  return validos.includes("000000") ? "111111" : "000000";
};
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

// ───────────── armado ─────────────
type Handlers = ReturnType<typeof createHandlers>;
interface Ctl {
  fallar: number;
}
interface Mundo {
  app: Capabase;
  h: Handlers;
  store: MemoryStore;
  enviar: ReturnType<typeof vi.fn>;
  ctl: Ctl;
  correo: Correo;
  dir: string;
  secretos: Map<string, Buffer>;
  respaldos: Map<string, string[]>;
}

const enT = (ms: number) => vi.setSystemTime(ms);

async function llamar(
  h: Handlers,
  metodo: string,
  ruta: string,
  init: { cookie?: string; bearer?: string; body?: unknown; ip?: string; headers?: Record<string, string> } = {},
) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: {
      "x-forwarded-for": init.ip ?? "203.0.113.7",
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.bearer ? { authorization: `Bearer ${init.bearer}` } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(init.headers ?? {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const jsonDe = async (res: Response) => JSON.parse(await res.clone().text());

let dirs: string[] = [];

function dobleCorreo(ctl: Ctl, proveedor: "brevo" | "webhook" | "consola" = "brevo") {
  const enviar = vi.fn(async (_m: unknown) => {
    if (ctl.fallar > 0) {
      ctl.fallar--;
      throw new Error("falla de prueba");
    }
  });
  return { enviar, correo: { proveedor, enviar } as unknown as Correo };
}

async function construir(store: MemoryStore, correo: Correo): Promise<Capabase> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "oper-"));
  dirs.push(dir);
  return new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo });
}

async function armar(opts: { fallarPrimero?: number; correo?: Correo; store?: MemoryStore } = {}): Promise<Mundo> {
  enT(T);
  const ctl: Ctl = { fallar: opts.fallarPrimero ?? 0 };
  const doble = dobleCorreo(ctl);
  const correo = opts.correo ?? doble.correo;
  const store = opts.store ?? new MemoryStore();
  const app = await construir(store, correo);
  await app.whenReady();
  const dir = dirs[dirs.length - 1];
  return { app, h: createHandlers(app), store, enviar: opts.correo ? (correo.enviar as never) : doble.enviar, ctl, correo, dir, secretos: new Map(), respaldos: new Map() };
}

const tokenDeTexto = (texto: string) => {
  const m = texto.match(/plataforma\/alta\?t=([A-Za-z0-9_-]+)/);
  expect(m, `sin enlace en: ${texto}`).not.toBeNull();
  return m![1];
};
type Enviado = { para: string; asunto: string; texto: string; html: string };
const enviadosPor = (enviar: { mock: { calls: unknown[][] } }) => enviar.mock.calls.map((c) => c[0] as Enviado);
/** Los correos de alta de la consola a `para`, en el orden en que se enviaron: por asunto y destinatario (RO-99) */
const altasA = (m: Mundo, para: string) => correosCon(enviadosPor(m.enviar), { asunto: ASUNTO, para });

/** Alta de Op: GET y POST de `plataforma/auth/setup/<token>` a las 11:58 para que el primer ingreso (12:00) sea otro paso */
async function altaConToken(m: Mundo, email: string, token: string, nombre = "Operador Prueba", password = CLAVE) {
  const g = await llamar(m.h, "GET", `plataforma/auth/setup/${token}`);
  expect(g.status).toBe(200);
  const { secret } = await jsonDe(g);
  const sec = b32Dec(secret);
  const res = await llamar(m.h, "POST", `plataforma/auth/setup/${token}`, { body: { name: nombre, password, code: codigoDe(sec, ahoraSeg()) } });
  expect(res.status).toBe(200);
  const j = await jsonDe(res);
  m.secretos.set(email, sec);
  m.respaldos.set(email, j.backupCodes);
  return { secret, sec, res, json: j };
}
async function crearOperador(m: Mundo, email: string, nombre = "Operador Prueba") {
  const ahora = Date.now();
  enT(ahora - 2 * MIN);
  const { token } = await createToken(m.store, { tipo: "alta_operador", email });
  await altaConToken(m, email, token, nombre);
  enT(ahora);
  const ops = await m.store.collection<any>("operadores").find();
  return ops.find((o) => o.email === email)!.id as string;
}
/** Entrar en dos pasos con el código vigente; devuelve la cookie `nombre=valor` */
async function entrarComoOp(m: Mundo, email: string, code?: string) {
  const l = await llamar(m.h, "POST", "plataforma/auth/login", { body: { email, password: CLAVE } });
  expect(l.status).toBe(200);
  const { challenge } = await jsonDe(l);
  const t = await llamar(m.h, "POST", "plataforma/auth/totp", { body: { challenge, code: code ?? codigoDe(m.secretos.get(email)!, ahoraSeg()) } });
  expect(t.status).toBe(200);
  return cookieDe(t);
}
const loginOp = (m: Mundo, email: string, password: string, ip?: string) => llamar(m.h, "POST", "plataforma/auth/login", { body: { email, password }, ip });
const valorCookie = (c: string) => c.split("=").slice(1).join("=");
const coleccion = (m: Mundo, nombre: string) => m.store.collection<any>(nombre).find();

let mundos: Mundo[] = [];
const nuevo = async (opts: Parameters<typeof armar>[0] = {}) => {
  const m = await armar(opts);
  mundos.push(m);
  return m;
};

beforeEach(() => {
  mundos = [];
  dirs = [];
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T);
  vi.stubEnv("CAPABASE_APP_URL", "https://app.example.com");
  vi.stubEnv("CAPABASE_OPERADOR_EMAIL", "op@example.com");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-14 · arranque", () => {
  it("C4 · al arrancar se envía el enlace de alta", async () => {
    const m = await nuevo();
    expect(m.enviar).toHaveBeenCalledTimes(1);
    const arg = correoCon(enviadosPor(m.enviar), { asunto: ASUNTO, para: "op@example.com" });
    const token = tokenDeTexto(arg.texto);
    const enlace = `${BASE}${token}`;
    expect(arg.para).toBe("op@example.com");
    expect(arg.asunto).toBe(ASUNTO);
    expect(arg.texto).toBe(`Te dieron acceso a la consola de Producto Prueba. Crea tu contraseña y configura tu app de autenticación en ${enlace}. Vence en 24 horas.`);
    expect(arg.html).toContain("Producto Prueba");
    expect(arg.html).toContain("Crear mi acceso");
    expect(arg.html).toContain(`href="${enlace}"`);
    const tokens = await coleccion(m, "tokens");
    const altas = tokens.filter((t) => t.tipo === "alta_operador");
    expect(altas).toHaveLength(1);
    expect(altas[0].email).toBe("op@example.com");
    expect(altas[0].hash).toBe(sha(token));
    const guardado = JSON.stringify(tokens) + JSON.stringify(await coleccion(m, "avisos"));
    expect(guardado).not.toContain(token);
    expect(guardado).not.toContain("plataforma/alta?t=");
  });

  it("C5 · el enlace de alta se manda una sola vez", async () => {
    const m = await nuevo();
    const antes = (await coleccion(m, "tokens")).length;
    enT(T + HORA);
    const d2 = dobleCorreo({ fallar: 0 });
    const app2 = await construir(m.store, d2.correo);
    await app2.whenReady();
    expect(d2.enviar).not.toHaveBeenCalled();
    expect(await coleccion(m, "tokens")).toHaveLength(antes);

    await crearOperador(m, "op@example.com");
    const antes2 = (await coleccion(m, "tokens")).length;
    const d3 = dobleCorreo({ fallar: 0 });
    const app3 = await construir(m.store, d3.correo);
    await app3.whenReady();
    expect(d3.enviar).not.toHaveBeenCalled();
    expect(await coleccion(m, "tokens")).toHaveLength(antes2);

    vi.stubEnv("CAPABASE_OPERADOR_EMAIL", "");
    const d4 = dobleCorreo({ fallar: 0 });
    const store4 = new MemoryStore();
    const app4 = await construir(store4, d4.correo);
    await app4.whenReady();
    expect(d4.enviar).not.toHaveBeenCalled();
    expect(await store4.collection<any>("tokens").find()).toHaveLength(0);
  });

  it("C7 · un envío fallido del arranque no rompe y se repite al próximo", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const ctl: Ctl = { fallar: 1 };
    const d = dobleCorreo(ctl);
    const store = new MemoryStore();
    const app = await construir(store, d.correo);
    await expect(app.whenReady()).resolves.toBeUndefined();
    expect(d.enviar).toHaveBeenCalledTimes(1);
    const primero = tokenDeTexto(correoCon(enviadosPor(d.enviar), { asunto: ASUNTO, para: "op@example.com" }).texto);
    const todo = err.mock.calls.map((a) => a.map(String).join(" ")).join("\n");
    expect(todo).not.toContain(primero);
    expect(todo).not.toContain("plataforma/alta?t=");
    expect(await listTokens(store, { tipo: "alta_operador", email: "op@example.com" })).toEqual([]);
    const app2 = await construir(store, d.correo);
    await app2.whenReady();
    expect(d.enviar).toHaveBeenCalledTimes(2);
    // el envío fallido y el repetido van con el mismo asunto y destinatario: el segundo es el del nuevo arranque
    const segundo = tokenDeTexto(correosCon(enviadosPor(d.enviar), { asunto: ASUNTO, para: "op@example.com" })[1]!.texto);
    expect(segundo).not.toBe(primero);
    expect(await store.collection<any>("avisos").find()).toHaveLength(0);
  });
});

describe("RF-14 · alta", () => {
  it("C8 · datos para inscribir el TOTP", async () => {
    const m = await nuevo();
    const { token } = await createToken(m.store, { tipo: "alta_operador", email: "op@example.com" });
    const a = await llamar(m.h, "GET", `plataforma/auth/setup/${token}`);
    const b = await llamar(m.h, "GET", `plataforma/auth/setup/${token}`);
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    const ja = await jsonDe(a);
    const jb = await jsonDe(b);
    expect(ja.secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(b32Dec(ja.secret)).toHaveLength(20);
    expect(jb.secret).toBe(ja.secret);
    expect(ja.email).toBe("op@example.com");
    expect(ja.otpauth.startsWith("otpauth://totp/")).toBe(true);
    for (const p of [`secret=${ja.secret}`, "algorithm=SHA1", "digits=6", "period=30"]) expect(ja.otpauth).toContain(p);
    const reg = (await coleccion(m, "tokens")).find((t) => t.tipo === "alta_operador");
    expect(reg.usado).toBeFalsy();
    expect(JSON.stringify(await coleccion(m, "tokens"))).not.toContain(ja.secret);
    expect(JSON.stringify(await coleccion(m, "operadores"))).not.toContain(ja.secret);
  });

  it("C9 · alta del operador", async () => {
    const m = await nuevo();
    const { token } = await createToken(m.store, { tipo: "alta_operador", email: "op@example.com" });
    const { secret, json } = await altaConToken(m, "op@example.com", token);
    expect(json.backupCodes).toHaveLength(8);
    expect(new Set(json.backupCodes).size).toBe(8);
    const ops = await coleccion(m, "operadores");
    expect(ops).toHaveLength(1);
    expect(ops[0].email).toBe("op@example.com");
    expect(ops[0].nombre).toBe("Operador Prueba");
    expect(ops[0].activo).toBe(true);
    const txt = JSON.stringify(ops);
    for (const s of [CLAVE, secret, ...json.backupCodes]) expect(txt).not.toContain(s);
    expect((await coleccion(m, "users")).find((u) => u.email === "op@example.com")).toBeUndefined();
    const otra = await llamar(m.h, "POST", `plataforma/auth/setup/${token}`, { body: { name: "Operador Prueba", password: CLAVE, code: "123456" } });
    expect(otra.status).toBe(410);
    expect((await jsonDe(otra)).error).toBe(M1);
  });

  it("C10 · código o contraseña errados no gastan el enlace", async () => {
    const m = await nuevo();
    const { token } = await createToken(m.store, { tipo: "alta_operador", email: "op@example.com" });
    const gr = await llamar(m.h, "GET", `plataforma/auth/setup/${token}`);
    expect(gr.status).toBe(200);
    const sec = b32Dec((await jsonDe(gr)).secret);
    const malo = await llamar(m.h, "POST", `plataforma/auth/setup/${token}`, { body: { name: "Operador Prueba", password: CLAVE, code: codigoMalo(sec) } });
    expect(malo.status).toBe(400);
    expect((await jsonDe(malo)).error).toBe(M3);
    const corta = await llamar(m.h, "POST", `plataforma/auth/setup/${token}`, { body: { name: "Operador Prueba", password: "corta", code: codigoDe(sec, ahoraSeg()) } });
    expect(corta.status).toBe(400);
    expect((await jsonDe(corta)).error).toBe("La contraseña debe tener al menos 8 caracteres");
    expect(await coleccion(m, "operadores")).toHaveLength(0);
    const bueno = await llamar(m.h, "POST", `plataforma/auth/setup/${token}`, { body: { name: "Operador Prueba", password: CLAVE, code: codigoDe(sec, ahoraSeg()) } });
    expect(bueno.status).toBe(200);
  });

  it("C11 · un enlace de alta vencido responde 410", async () => {
    const m = await nuevo();
    const { token } = await createToken(m.store, { tipo: "alta_operador", email: "op@example.com" });
    enT(T + 24 * HORA + 1000);
    const g = await llamar(m.h, "GET", `plataforma/auth/setup/${token}`);
    const p = await llamar(m.h, "POST", `plataforma/auth/setup/${token}`, { body: { name: "Operador Prueba", password: CLAVE, code: "123456" } });
    for (const r of [g, p]) {
      expect(r.status).toBe(410);
      expect((await jsonDe(r)).error).toBe(M1);
    }
    expect(await coleccion(m, "operadores")).toHaveLength(0);
  });
});

describe("RF-14 · entrada en dos pasos", () => {
  it("C12 · primer paso: correo y contraseña", async () => {
    const m = await nuevo();
    await crearOperador(m, "op@example.com");
    const ok = await loginOp(m, "op@example.com", CLAVE);
    expect(ok.status).toBe(200);
    const j = await jsonDe(ok);
    expect(typeof j.challenge).toBe("string");
    expect(j.challenge.length).toBeGreaterThan(0);
    expect(ok.headers.get("set-cookie")).toBeNull();
    for (const [email, pass] of [["op@example.com", "mala"], ["nadie@example.com", CLAVE]]) {
      const r = await loginOp(m, email, pass);
      expect(r.status).toBe(401);
      expect((await jsonDe(r)).error).toBe(M2);
    }
  });

  it("C13 · segundo paso con TOTP y cookie estricta", async () => {
    const m = await nuevo();
    await crearOperador(m, "op@example.com");
    enT(T + 2 * MIN);
    const sec = m.secretos.get("op@example.com")!;
    const code = codigoDe(sec, ahoraSeg());
    const { challenge } = await jsonDe(await loginOp(m, "op@example.com", CLAVE));
    const t = await llamar(m.h, "POST", "plataforma/auth/totp", { body: { challenge, code } });
    expect(t.status).toBe(200);
    const sc = t.headers.get("set-cookie") ?? "";
    expect(sc.startsWith(`${COOKIE_OP}=`)).toBe(true);
    for (const p of ["HttpOnly", "SameSite=Strict", "Path=/", "Max-Age=28800"]) expect(sc).toContain(p);
    expect((await llamar(m.h, "GET", "plataforma/operators", { cookie: cookieDe(t) })).status).toBe(200);
    const { challenge: c2 } = await jsonDe(await loginOp(m, "op@example.com", CLAVE));
    const otra = await llamar(m.h, "POST", "plataforma/auth/totp", { body: { challenge: c2, code } });
    expect(otra.status).toBe(401);
    expect((await jsonDe(otra)).error).toBe(M3);
    expect(otra.headers.get("set-cookie")).toBeNull();
  });

  it("C14 · el challenge es de un solo uso y vence a los 5 minutos", async () => {
    const m = await nuevo();
    await crearOperador(m, "op@example.com");
    const sec = m.secretos.get("op@example.com")!;
    const { challenge } = await jsonDe(await loginOp(m, "op@example.com", CLAVE));
    const uno = await llamar(m.h, "POST", "plataforma/auth/totp", { body: { challenge, code: codigoDe(sec, ahoraSeg()) } });
    expect(uno.status).toBe(200);
    enT(T + 30_000);
    const dos = await llamar(m.h, "POST", "plataforma/auth/totp", { body: { challenge, code: codigoDe(sec, ahoraSeg()) } });
    expect(dos.status).toBe(401);
    expect(dos.headers.get("set-cookie")).toBeNull();

    const m2 = await nuevo();
    await crearOperador(m2, "op@example.com");
    const sec2 = m2.secretos.get("op@example.com")!;
    const { challenge: c2 } = await jsonDe(await loginOp(m2, "op@example.com", CLAVE));
    enT(T + 5 * MIN + 1000);
    const tarde = await llamar(m2.h, "POST", "plataforma/auth/totp", { body: { challenge: c2, code: codigoDe(sec2, ahoraSeg()) } });
    expect(tarde.status).toBe(401);
    expect(tarde.headers.get("set-cookie")).toBeNull();
  });

  it("C15 · código de respaldo de un solo uso", async () => {
    const m = await nuevo();
    await crearOperador(m, "op@example.com");
    const codigo = m.respaldos.get("op@example.com")![0];
    const c1 = (await jsonDe(await loginOp(m, "op@example.com", CLAVE))).challenge;
    const uno = await llamar(m.h, "POST", "plataforma/auth/totp", { body: { challenge: c1, code: codigo } });
    expect(uno.status).toBe(200);
    expect(uno.headers.get("set-cookie")).toContain(`${COOKIE_OP}=`);
    const c2 = (await jsonDe(await loginOp(m, "op@example.com", CLAVE))).challenge;
    const dos = await llamar(m.h, "POST", "plataforma/auth/totp", { body: { challenge: c2, code: codigo } });
    expect(dos.status).toBe(401);
    expect((await jsonDe(dos)).error).toBe(M3);
  });

  it("C16 · la sesión del operador dura 8 horas", async () => {
    const m = await nuevo();
    await crearOperador(m, "op@example.com");
    const cookie = await entrarComoOp(m, "op@example.com");
    enT(T + 7 * HORA + 59 * MIN);
    expect((await llamar(m.h, "GET", "plataforma/operators", { cookie })).status).toBe(200);
    enT(T + 8 * HORA + MIN);
    const r = await llamar(m.h, "GET", "plataforma/operators", { cookie });
    expect(r.status).toBe(401);
    expect((await jsonDe(r)).error).toBe(M5);
  });

  it("C17 · operadores y usuarios no se cruzan", async () => {
    const m = await nuevo();
    await crearOperador(m, "op@example.com");
    const cookieOp = await entrarComoOp(m, "op@example.com");
    const reg = await llamar(m.h, "POST", "auth/register", { body: { orgName: "Estudio Prueba", name: "Ana", email: "ana@example.com", password: "secreta123" } });
    expect(reg.status).toBe(201);
    const valAna = valorCookie(cookieDe(reg));
    const valOp = valorCookie(cookieOp);
    const nombreUsuario = sessionCookieName(pack.id);
    const respuestas = [
      await llamar(m.h, "GET", "auth/me", { cookie: `${nombreUsuario}=${valOp}` }),
      await llamar(m.h, "GET", "auth/me", { bearer: valOp }),
      await llamar(m.h, "GET", "plataforma/operators", { cookie: `${COOKIE_OP}=${valAna}` }),
      await llamar(m.h, "GET", "plataforma/operators", { bearer: valAna }),
    ];
    for (const r of respuestas) {
      expect(r.status).toBe(401);
      expect((await jsonDe(r)).error).toBe(M5);
    }
    const l = await llamar(m.h, "POST", "auth/login", { body: { email: "op@example.com", password: CLAVE } });
    expect(l.status).toBe(401);
    expect((await jsonDe(l)).error).toBe(M2);
  });

  it("C18 · límite de intentos propio del operador", async () => {
    const m = await nuevo();
    await crearOperador(m, "op@example.com");
    const reg = await llamar(m.h, "POST", "auth/register", { body: { orgName: "Estudio Prueba", name: "Op Usuario", email: "op@example.com", password: "secreta123" } });
    expect(reg.status).toBe(201);
    for (let i = 0; i < 8; i++) expect((await loginOp(m, "op@example.com", "mala")).status).toBe(401);
    const noveno = await loginOp(m, "op@example.com", CLAVE);
    expect(noveno.status).toBe(429);
    expect((await jsonDe(noveno)).error).toBe(M6);
    expect(noveno.headers.get("set-cookie")).toBeNull();
    const usuario = await llamar(m.h, "POST", "auth/login", { body: { email: "op@example.com", password: "secreta123" } });
    expect(usuario.status).toBe(200);

    const m2 = await nuevo();
    await crearOperador(m2, "op@example.com");
    const sec = m2.secretos.get("op@example.com")!;
    const challenges: string[] = [];
    for (let i = 0; i < 9; i++) challenges.push((await jsonDe(await loginOp(m2, "op@example.com", CLAVE))).challenge);
    const malo = codigoMalo(sec);
    for (let i = 0; i < 8; i++) {
      const r = await llamar(m2.h, "POST", "plataforma/auth/totp", { body: { challenge: challenges[i], code: malo } });
      expect(r.status).toBe(401);
    }
    const ultimo = await llamar(m2.h, "POST", "plataforma/auth/totp", { body: { challenge: challenges[8], code: codigoDe(sec, ahoraSeg()) } });
    expect(ultimo.status).toBe(429);
    expect((await jsonDe(ultimo)).error).toBe(M6);
    expect(ultimo.headers.get("set-cookie")).toBeNull();
  });

  it("C19 · solo desde las IP permitidas", async () => {
    const m = await nuevo();
    await crearOperador(m, "op@example.com");
    const cookie = await entrarComoOp(m, "op@example.com");
    const { token } = await createToken(m.store, { tipo: "alta_operador", email: "otro@example.com" });
    vi.stubEnv("CAPABASE_OPERADOR_IPS", "203.0.113.7, 198.51.100.9");
    const intentosAntes = JSON.stringify(await coleccion(m, "intentos"));
    const fuera = "192.0.2.1";
    const rs = [
      await loginOp(m, "op@example.com", "mala", fuera),
      await llamar(m.h, "GET", `plataforma/auth/setup/${token}`, { ip: fuera }),
      await llamar(m.h, "GET", "plataforma/operators", { ip: fuera, cookie }),
      await llamar(m.h, "GET", "plataforma/no-existe", { ip: fuera }),
    ];
    for (const r of rs) {
      expect(r.status).toBe(404);
      expect(await r.text()).toBe(M4);
    }
    expect(JSON.stringify(await coleccion(m, "intentos"))).toBe(intentosAntes);
    const dentro = "198.51.100.9";
    expect((await loginOp(m, "op@example.com", CLAVE, dentro)).status).toBe(200);
    expect((await llamar(m.h, "GET", `plataforma/auth/setup/${token}`, { ip: dentro })).status).toBe(200);
    expect((await llamar(m.h, "GET", "plataforma/operators", { ip: dentro, cookie })).status).toBe(200);
    vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
    expect((await llamar(m.h, "GET", "plataforma/operators", { ip: fuera, cookie })).status).toBe(200);
  });

  it("la IP permitida sale de x-real-ip o del último valor de x-forwarded-for, nunca del primero", async () => {
    const m = await nuevo();
    await crearOperador(m, "op@example.com");
    const cookie = await entrarComoOp(m, "op@example.com");
    vi.stubEnv("CAPABASE_OPERADOR_IPS", "203.0.113.7");
    const operadores = (headers: Record<string, string>) => llamar(m.h, "GET", "plataforma/operators", { cookie, headers });
    // la IP permitida escrita por el cliente al principio de x-forwarded-for no abre la consola
    const inventadas = [
      await operadores({ "x-forwarded-for": "203.0.113.7, 192.0.2.1" }),
      await operadores({ "x-forwarded-for": "203.0.113.7", "x-real-ip": "192.0.2.1" }),
    ];
    for (const r of inventadas) {
      expect(r.status).toBe(404);
      expect(await r.text()).toBe(M4);
    }
    // la x-real-ip permitida pasa el corte, aunque x-forwarded-for traiga otra
    expect((await operadores({ "x-forwarded-for": "192.0.2.1", "x-real-ip": "203.0.113.7" })).status).toBe(200);
    expect((await operadores({ "x-forwarded-for": "192.0.2.1, 203.0.113.7" })).status).toBe(200);
  });
});

describe("RF-14 · invitar, listar y desactivar", () => {
  it("C20 · un operador invita a otro", async () => {
    const m = await nuevo();
    await crearOperador(m, "op@example.com");
    const cookie = await entrarComoOp(m, "op@example.com");
    m.enviar.mockClear();
    const r = await llamar(m.h, "POST", "plataforma/operators", { cookie, body: { email: "otro@example.com" } });
    expect(r.status).toBe(201);
    const llamadas = altasA(m, "otro@example.com");
    expect(llamadas).toHaveLength(1);
    expect(m.enviar).toHaveBeenCalledTimes(1);
    const alta = correoCon(enviadosPor(m.enviar), { asunto: ASUNTO, para: "otro@example.com" });
    const token = tokenDeTexto(alta.texto);
    const altas = (await coleccion(m, "tokens")).filter((t) => t.tipo === "alta_operador" && t.email === "otro@example.com");
    expect(altas).toHaveLength(1);
    expect(alta.asunto).toBe(ASUNTO);
    expect(alta.texto).toContain(`${BASE}${token}`);
    expect(alta.html).toContain("Producto Prueba");
    expect(alta.html).toContain("Crear mi acceso");
    const cuerpo = await r.text();
    expect(Object.keys(JSON.parse(cuerpo))).not.toContain("enlace");
    expect(cuerpo).not.toContain(token);

    const tokensAntes = (await coleccion(m, "tokens")).length;
    const mal = await llamar(m.h, "POST", "plataforma/operators", { cookie, body: { email: "no-es-correo" } });
    expect(mal.status).toBe(400);
    expect((await jsonDe(mal)).error).toBe("Revisa el correo: no parece válido");
    const dup = await llamar(m.h, "POST", "plataforma/operators", { cookie, body: { email: "op@example.com" } });
    expect(dup.status).toBe(409);
    expect((await jsonDe(dup)).error).toBe("Ya existe una cuenta con ese correo");
    expect(await coleccion(m, "tokens")).toHaveLength(tokensAntes);
    expect(m.enviar).toHaveBeenCalledTimes(1);

    await altaConToken(m, "otro@example.com", token, "Otro Operador");
    expect(await coleccion(m, "operadores")).toHaveLength(2);
    expect(await coleccion(m, "avisos")).toHaveLength(0);
  });

  it("C21 · invitar de nuevo anula el enlace anterior", async () => {
    const m = await nuevo();
    await crearOperador(m, "op@example.com");
    const cookie = await entrarComoOp(m, "op@example.com");
    for (let i = 0; i < 2; i++) expect((await llamar(m.h, "POST", "plataforma/operators", { cookie, body: { email: "otro@example.com" } })).status).toBe(201);
    const llamadas = altasA(m, "otro@example.com");
    expect(llamadas).toHaveLength(2);
    const [t1, t2] = llamadas.map((c) => tokenDeTexto(c.texto));
    const viejo = await llamar(m.h, "GET", `plataforma/auth/setup/${t1}`);
    expect(viejo.status).toBe(410);
    expect((await jsonDe(viejo)).error).toBe(M1);
    expect((await llamar(m.h, "GET", `plataforma/auth/setup/${t2}`)).status).toBe(200);
  });

  it("C22 · lista de operadores sin datos sensibles", async () => {
    const m = await nuevo();
    await crearOperador(m, "op@example.com");
    await crearOperador(m, "otro@example.com", "Otro Operador");
    const cookie = await entrarComoOp(m, "op@example.com");
    const r = await llamar(m.h, "GET", "plataforma/operators", { cookie });
    expect(r.status).toBe(200);
    const texto = await r.clone().text();
    const j = JSON.parse(texto);
    const items = Array.isArray(j) ? j : j.items;
    expect(items).toHaveLength(2);
    for (const it of items) expect(Object.keys(it).sort()).toEqual(["activo", "creado", "email", "id", "nombre"]);
    expect(texto).not.toContain("passwordHash");
    expect(texto).not.toContain("totp");
  });

  it("C23 · desactivar a otro operador", async () => {
    const m = await nuevo();
    const idOp = await crearOperador(m, "op@example.com");
    const idOtro = await crearOperador(m, "otro@example.com", "Otro Operador");
    const cookieOp = await entrarComoOp(m, "op@example.com");
    const cookieOtro = await entrarComoOp(m, "otro@example.com");
    const del = await llamar(m.h, "DELETE", `plataforma/operators/${idOtro}`, { cookie: cookieOp });
    expect(del.status).toBe(200);
    const sesion = await llamar(m.h, "GET", "plataforma/operators", { cookie: cookieOtro });
    expect(sesion.status).toBe(401);
    expect((await jsonDe(sesion)).error).toBe(M5);
    const login = await loginOp(m, "otro@example.com", CLAVE);
    expect(login.status).toBe(401);
    expect((await jsonDe(login)).error).toBe(M2);
    const ops = await coleccion(m, "operadores");
    expect(ops.find((o) => o.id === idOtro)?.activo).toBe(false);
    const yo = await llamar(m.h, "DELETE", `plataforma/operators/${idOp}`, { cookie: cookieOp });
    expect(yo.status).toBe(400);
    expect((await jsonDe(yo)).error).toBe("No puedes quitarte a ti mismo");
    expect((await coleccion(m, "operadores")).find((o) => o.id === idOp)?.activo).toBe(true);
    expect((await llamar(m.h, "DELETE", "plataforma/operators/opr_no_existe", { cookie: cookieOp })).status).toBe(404);
  });

  it("una sesión emitida antes de desactivar y volver a dar de alta no vale; la del alta nueva sí", async () => {
    const m = await nuevo();
    await crearOperador(m, "op@example.com");
    const idOtro = await crearOperador(m, "otro@example.com", "Otro Operador");
    const cookieOp = await entrarComoOp(m, "op@example.com");
    const vieja = await entrarComoOp(m, "otro@example.com");
    expect((await llamar(m.h, "GET", "plataforma/operators", { cookie: vieja })).status).toBe(200);
    expect((await llamar(m.h, "DELETE", `plataforma/operators/${idOtro}`, { cookie: cookieOp })).status).toBe(200);

    // vuelve a ser invitado y completa el alta: reusa su registro y sube su versión de alta
    expect((await llamar(m.h, "POST", "plataforma/operators", { cookie: cookieOp, body: { email: "otro@example.com" } })).status).toBe(201);
    const invitaciones = altasA(m, "otro@example.com");
    await altaConToken(m, "otro@example.com", tokenDeTexto(invitaciones[invitaciones.length - 1].texto), "Otro Operador");
    const regs = (await coleccion(m, "operadores")).filter((o) => o.email === "otro@example.com");
    expect(regs).toHaveLength(1);
    expect(regs[0]).toMatchObject({ id: idOtro, activo: true, versionAlta: 2 });

    const r = await llamar(m.h, "GET", "plataforma/operators", { cookie: vieja });
    expect(r.status).toBe(401);
    expect((await jsonDe(r)).error).toBe(M5);
    // el alta gastó el paso TOTP actual: la entrada nueva va con el de dos minutos después
    enT(Date.now() + 2 * MIN);
    const nueva = await entrarComoOp(m, "otro@example.com");
    expect(nueva).not.toBe(vieja);
    expect((await llamar(m.h, "GET", "plataforma/operators", { cookie: nueva })).status).toBe(200);
    expect((await llamar(m.h, "GET", "plataforma/operators", { cookie: vieja })).status).toBe(401);
  });

  it("C24 · rutas del operador exigen su sesión", async () => {
    const m = await nuevo();
    await crearOperador(m, "op@example.com");
    const sin = [
      await llamar(m.h, "GET", "plataforma/operators"),
      await llamar(m.h, "POST", "plataforma/operators", { body: { email: "x@example.com" } }),
      await llamar(m.h, "DELETE", "plataforma/operators/opr_x"),
    ];
    for (const r of sin) {
      expect(r.status).toBe(401);
      expect((await jsonDe(r)).error).toBe(M5);
    }
    const cookie = await entrarComoOp(m, "op@example.com");
    const tokensAntes = (await coleccion(m, "tokens")).length;
    const o = await llamar(m.h, "POST", "plataforma/operators", { cookie, body: { email: "x@example.com" }, headers: { origin: "https://otro.example.net" } });
    expect(o.status).toBe(403);
    expect((await jsonDe(o)).error).toBe("Origen no permitido");
    expect(await coleccion(m, "tokens")).toHaveLength(tokensAntes);
    const out = await llamar(m.h, "POST", "plataforma/auth/logout");
    expect(out.status).toBe(200);
    const sc = out.headers.get("set-cookie") ?? "";
    expect(sc).toContain("capabase_op_");
    expect(sc).toContain("Max-Age=0");
  });

  it("C25 · las rutas del operador están en RUTAS con su marca", () => {
    const esperadas: Array<[string, string, boolean]> = [
      ["GET", "plataforma/auth/setup/:token", false],
      ["POST", "plataforma/auth/setup/:token", false],
      ["POST", "plataforma/auth/login", false],
      ["POST", "plataforma/auth/totp", false],
      ["POST", "plataforma/auth/logout", false],
      ["GET", "plataforma/operators", true],
      ["POST", "plataforma/operators", true],
      ["DELETE", "plataforma/operators/:id", true],
    ];
    for (const [metodo, patron, sesion] of esperadas) {
      const r = RUTAS.filter((x) => x.metodo === metodo && x.patron === patron);
      expect(r, `${metodo} ${patron}`).toHaveLength(1);
      expect(r[0].operador).toBe(true);
      expect(r[0].sesion).toBe(sesion);
    }
    for (const r of RUTAS.filter((x) => x.patron.startsWith("plataforma/"))) expect(r.operador, `${r.metodo} ${r.patron}`).toBe(true);
  });

  it("C29 · si el correo de la invitación falla, 502 y el enlace se anula", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const m = await nuevo();
    await crearOperador(m, "op@example.com");
    const cookie = await entrarComoOp(m, "op@example.com");
    m.enviar.mockClear();
    err.mockClear();
    m.ctl.fallar = 1;
    const r = await llamar(m.h, "POST", "plataforma/operators", { cookie, body: { email: "otro@example.com" } });
    expect(r.status).toBe(502);
    expect((await jsonDe(r)).error).toBe(M7);
    const primero = tokenDeTexto(altasA(m, "otro@example.com")[0]!.texto);
    expect(await r.text()).not.toContain(primero);
    expect(await listTokens(m.store, { tipo: "alta_operador", email: "otro@example.com" })).toEqual([]);
    expect(await coleccion(m, "avisos")).toHaveLength(0);
    expect(err).toHaveBeenCalledTimes(1);
    const linea = err.mock.calls[0].map(String).join(" ");
    expect(linea).not.toContain(primero);
    expect(linea).not.toContain("plataforma/alta?t=");

    const r2 = await llamar(m.h, "POST", "plataforma/operators", { cookie, body: { email: "otro@example.com" } });
    expect(r2.status).toBe(201);
    const segundo = tokenDeTexto(altasA(m, "otro@example.com")[1]!.texto);
    expect(segundo).not.toBe(primero);
    const viejo = await llamar(m.h, "GET", `plataforma/auth/setup/${primero}`);
    expect(viejo.status).toBe(410);
    expect((await jsonDe(viejo)).error).toBe(M1);
    expect((await llamar(m.h, "GET", `plataforma/auth/setup/${segundo}`)).status).toBe(200);
  });

  it("C30 · con consola y fuera de producción la invitación devuelve el enlace en la respuesta", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const espias = (["log", "info", "warn", "error"] as const).map((n) => vi.spyOn(console, n).mockImplementation(() => undefined));
    const consola = correoFromEnv({});
    const enviar = vi.spyOn(consola, "enviar");
    const m = await nuevo({ correo: consola });
    await crearOperador(m, "op@example.com");
    const cookie = await entrarComoOp(m, "op@example.com");
    espias.forEach((e) => e.mockClear());
    enviar.mockClear();
    const r = await llamar(m.h, "POST", "plataforma/operators", { cookie, body: { email: "otro@example.com" } });
    expect(r.status).toBe(201);
    const { enlace } = await jsonDe(r);
    expect(typeof enlace).toBe("string");
    expect(enlace.startsWith(BASE)).toBe(true);
    const t = enlace.slice(BASE.length);
    const reg = (await coleccion(m, "tokens")).find((x) => x.tipo === "alta_operador" && x.email === "otro@example.com");
    expect(reg.hash).toBe(sha(t));
    expect(JSON.stringify(await coleccion(m, "tokens"))).not.toContain(t);
    expect(JSON.stringify(await coleccion(m, "avisos"))).not.toContain(t);
    const g = await llamar(m.h, "GET", `plataforma/auth/setup/${t}`);
    expect(g.status).toBe(200);
    expect((await jsonDe(g)).email).toBe("otro@example.com");
    expect(enviar).toHaveBeenCalledTimes(1);
    for (const e of espias) for (const a of e.mock.calls) {
      const l = a.map(String).join(" ");
      expect(l).not.toContain(t);
      expect(l).not.toContain("plataforma/alta?t=");
    }

    const ctl: Ctl = { fallar: 0 };
    const d = dobleCorreo(ctl, "webhook");
    const m2 = await nuevo({ correo: d.correo });
    await crearOperador(m2, "op@example.com");
    const cookie2 = await entrarComoOp(m2, "op@example.com");
    const r2 = await llamar(m2.h, "POST", "plataforma/operators", { cookie: cookie2, body: { email: "otro@example.com" } });
    expect(r2.status).toBe(201);
    expect(Object.keys(await jsonDe(r2))).not.toContain("enlace");
  });
});

// ───────────── tarea 153 · RF-14: el enlace de alta nunca va al log ─────────────

const MARCA_ENLACE = "plataforma/alta?t=";
const OTRO = "otro@example.com";
const AVISA_FALTA = /falta configurar/i;
const AVISA_CORREO = /correo/i;

/** Espía los cinco métodos de `console`; `lineas()` son las llamadas, cada una con sus argumentos unidos */
function espiarLog() {
  const espias = (["log", "info", "warn", "error", "debug"] as const).map((n) => vi.spyOn(console, n).mockImplementation(() => undefined));
  return {
    lineas: () => espias.flatMap((e) => e.mock.calls.map((a) => a.map(String).join(" "))),
    vaciar: () => espias.forEach((e) => e.mockClear()),
  };
}
const avisosDeCorreo = (lineas: string[]) => lineas.filter((l) => AVISA_FALTA.test(l) && AVISA_CORREO.test(l));
const altasDe = async (m: Mundo, email: string) => (await coleccion(m, "tokens")).filter((t) => t.tipo === "alta_operador" && t.email === email);

/** El log del arranque con un proveedor efectivo `consola`: sin enlace ni token y con un solo aviso de que falta el correo */
async function arranqueSinCorreo(correo: Correo) {
  const log = espiarLog();
  const enviar = vi.spyOn(correo, "enviar");
  const m = await nuevo({ correo });
  expect(m.app.correo.proveedor).toBe("consola");
  const altas = await coleccion(m, "tokens");
  expect(altas).toHaveLength(1);
  expect(altas[0].tipo).toBe("alta_operador");
  expect(altas[0].email).toBe("op@example.com");
  const lineas = log.lineas();
  expect(lineas.filter((l) => l.includes(MARCA_ENLACE))).toEqual([]);
  expect(enviar).toHaveBeenCalledTimes(1);
  const token = tokenDeTexto((enviar.mock.calls[0]![0] as Enviado).texto);
  expect(lineas.filter((l) => l.includes(token))).toEqual([]);
  expect(avisosDeCorreo(lineas)).toHaveLength(1);
}

/** Operador activo con sesión que invita a `otro@example.com`; `log` queda solo con lo escrito desde el POST */
async function invitarConSesion(correo: Correo) {
  const log = espiarLog();
  const m = await nuevo({ correo });
  await crearOperador(m, "op@example.com");
  const cookie = await entrarComoOp(m, "op@example.com");
  log.vaciar();
  const r = await llamar(m.h, "POST", "plataforma/operators", { cookie, body: { email: OTRO } });
  return { m, r, log };
}

describe("RF-14 · el enlace de alta nunca va al log (tarea 153)", () => {
  it("C1 · sin proveedor de correo el arranque avisa en el log sin el enlace", async () => {
    vi.stubEnv("NODE_ENV", "development");
    await arranqueSinCorreo(correoFromEnv({}));
  });

  it("C2 · en producción con Brevo sin sus variables el arranque avisa sin el enlace", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await arranqueSinCorreo(correoFromEnv({ CORREO_PROVEEDOR: "brevo" }));
  });

  it("C3 · con proveedor real el arranque no avisa ni escribe el enlace", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const log = espiarLog();
    const d = dobleCorreo({ fallar: 0 }, "brevo");
    await nuevo({ correo: d.correo });
    expect(d.enviar).toHaveBeenCalledTimes(1);
    const enviado = d.enviar.mock.calls[0]![0] as Enviado;
    expect(enviado.para).toBe("op@example.com");
    expect(enviado.texto).toContain(BASE);
    const token = tokenDeTexto(enviado.texto);
    const lineas = log.lineas();
    expect(lineas.filter((l) => l.includes(MARCA_ENLACE) || l.includes(token))).toEqual([]);
    expect(lineas.filter((l) => AVISA_FALTA.test(l))).toEqual([]);
  });

  it("C4 · en producción la invitación con consola no devuelve el enlace", async () => {
    vi.stubEnv("NODE_ENV", "production");
    for (const env of [{}, { CORREO_PROVEEDOR: "consola" }]) {
      const consola = correoFromEnv(env);
      const enviar = vi.spyOn(consola, "enviar");
      const { m, r, log } = await invitarConSesion(consola);
      expect(r.status).toBe(201);
      const texto = await r.clone().text();
      const json = await jsonDe(r);
      expect(Object.keys(json)).toEqual(["ok", "email"]);
      expect(json).toEqual({ ok: true, email: OTRO });
      expect(texto).not.toContain(MARCA_ENLACE);
      expect(await altasDe(m, OTRO)).toHaveLength(1);
      const token = tokenDeTexto(correoCon(enviadosPor(enviar), { asunto: ASUNTO, para: OTRO }).texto);
      expect(log.lineas().filter((l) => l.includes(MARCA_ENLACE) || l.includes(token))).toEqual([]);
      vi.restoreAllMocks();
    }
  });

  it("C5 · fuera de producción la invitación con consola devuelve el enlace", async () => {
    for (const ambiente of ["development", "test"]) {
      vi.stubEnv("NODE_ENV", ambiente);
      const { m, r, log } = await invitarConSesion(correoFromEnv({}));
      expect(r.status).toBe(201);
      const { enlace } = await jsonDe(r);
      expect(typeof enlace).toBe("string");
      expect(enlace.startsWith(BASE)).toBe(true);
      const token = enlace.slice(BASE.length);
      const altas = await altasDe(m, OTRO);
      expect(altas).toHaveLength(1);
      expect(altas[0].hash).toBe(sha(token));
      const g = await llamar(m.h, "GET", `plataforma/auth/setup/${token}`);
      expect(g.status).toBe(200);
      expect((await jsonDe(g)).email).toBe(OTRO);
      expect(log.lineas().filter((l) => l.includes(MARCA_ENLACE) || l.includes(token))).toEqual([]);
      vi.restoreAllMocks();
    }
  });

  it("C6 · con otro proveedor la invitación nunca devuelve el enlace", async () => {
    vi.stubEnv("NODE_ENV", "development");
    for (const proveedor of ["webhook", "brevo"] as const) {
      const d = dobleCorreo({ fallar: 0 }, proveedor);
      const { r } = await invitarConSesion(d.correo);
      expect(r.status).toBe(201);
      const json = await jsonDe(r);
      expect(json.email).toBe(OTRO);
      expect(Object.keys(json)).not.toContain("enlace");
      vi.restoreAllMocks();
    }
  });
});
