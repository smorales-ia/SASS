/**
 * RF-07 · recuperar contraseña (`POST auth/forgot` y `POST auth/reset`). Datos inventados; `fetch` es un doble de
 * Brevo, nunca red.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { Capabase, FileStore, LocalGateway, LocalStorage, PostgresStore, createHandlers } from "../src/server";
import type { Store } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { RUTAS } from "../src/api/rutas";
import type { Pack } from "../src/types";

const T = Date.parse("2026-12-01T12:00:00.000Z");
const MIN = 60_000;
const HORA = 3_600_000;
const M1 = "Este enlace venció o ya se usó. Pide un enlace nuevo.";
const TERMINO = "Tu sesión terminó. Vuelve a entrar.";
const FRASE = "Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva.";
const ENLACE = /https:\/\/app\.prueba\.test\/acceso\/restablecer\?t=([A-Za-z0-9_-]{43})/;
const ASUNTO_REC = "Crea una contraseña nueva";
const ASUNTO_CAMBIO = "Tu contraseña cambió";

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

interface CorreoBrevo {
  to: Array<{ email: string }>;
  subject: string;
  textContent: string;
  htmlContent: string;
}
type Responder = (correo: CorreoBrevo, n: number) => number;
const siempre201: Responder = () => 201;

type Handlers = ReturnType<typeof createHandlers>;
interface Mundo {
  app: Capabase;
  h: Handlers;
  dir: string;
  llamadas: CorreoBrevo[];
  responder: { actual: Responder };
  limpiar: () => Promise<void>;
}

const enT = (ms: number) => vi.setSystemTime(ms);
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

/** Capabase con Brevo simulado y Ana registrada a la hora actual del reloj */
async function armar(opts: { store?: Store; conAna?: boolean; conBeto?: boolean } = {}): Promise<Mundo & { ana?: { cookie: string; id: string; oid: string } }> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "recup-"));
  const llamadas: CorreoBrevo[] = [];
  const responder = { actual: siempre201 };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: unknown, init: RequestInit = {}) => {
      const cuerpo = JSON.parse(String(init.body)) as CorreoBrevo;
      llamadas.push(cuerpo);
      const status = responder.actual(cuerpo, llamadas.length);
      return new Response(status < 300 ? '{"messageId":"m-1"}' : "{}", { status });
    }),
  );
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.stubEnv("CORREO_PROVEEDOR", "brevo");
  vi.stubEnv("BREVO_API_KEY", "clave-falsa-de-prueba");
  vi.stubEnv("CORREO_REMITENTE", "avisos@prueba.test");
  const store = opts.store ?? new FileStore(path.join(dir, "db"));
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s" });
  await app.whenReady();
  const h = createHandlers(app);
  let ana: { cookie: string; id: string; oid: string } | undefined;
  if (opts.conAna !== false) {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName: "Estudio Prueba", name: "Ana", email: "ana@example.com", password: "secreta123" } });
    expect(res.status).toBe(201);
    const cookie = cookieDe(res);
    const info = await (await llamar(h, "GET", "auth/me", { cookie })).json();
    ana = { cookie, id: info.user.id, oid: info.org.id };
    if (opts.conBeto) {
      await store.collection<any>("users").insert({
        id: "usr_beto",
        orgId: info.org.id,
        email: "beto@example.com",
        name: "Beto",
        role: "editor",
        passwordHash: await hashPassword("secreta456"),
        createdAt: new Date(T).toISOString(),
      } as never);
    }
  }
  return { app, h, dir, llamadas, responder, ana, limpiar: async () => void (await fs.rm(dir, { recursive: true, force: true })) };
}

const deRecuperacion = (m: Mundo) => m.llamadas.filter((c) => c.subject === ASUNTO_REC);
const deCambio = (m: Mundo) => m.llamadas.filter((c) => c.subject === ASUNTO_CAMBIO);
const paraEmail = (cs: CorreoBrevo[], email: string) => cs.filter((c) => c.to[0].email === email);
const tokenDe = (c: CorreoBrevo, re: RegExp = ENLACE) => {
  const m = c.textContent.match(re);
  expect(m, `sin enlace en: ${c.textContent}`).not.toBeNull();
  return m![1];
};

/** Espera (hasta 1 s) a que `cuenta()` llegue a `n`; después deja pasar un instante para detectar envíos de más */
async function esperarCuenta(cuenta: () => number, n: number) {
  const t0 = performance.now();
  while (cuenta() < n && performance.now() - t0 < 1000) await esperaReal(10);
  await esperaReal(40);
  expect(cuenta()).toBe(n);
}

const forgot = (m: Mundo, email: unknown) => llamar(m.h, "POST", "auth/forgot", { body: email === undefined ? {} : { email } });
const reset = (m: Mundo, token: string, password: string) => llamar(m.h, "POST", "auth/reset", { body: { token, password } });
const login = (m: Mundo, email: string, password: string) => llamar(m.h, "POST", "auth/login", { body: { email, password } });
const tokensDe = async (m: Mundo, email: string) => (await m.app.store.collection<any>("tokens").find()).filter((t) => t.tipo === "recuperacion" && t.email === email);

let mundos: Mundo[] = [];
const nuevo = async (opts: Parameters<typeof armar>[0] = {}) => {
  const m = await armar(opts);
  mundos.push(m);
  return m;
};

beforeEach(() => {
  mundos = [];
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T);
});
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  for (const m of mundos) await m.limpiar();
});

describe("RF-07 · recuperar contraseña", () => {
  it("C1 · pedir el enlace envía el correo de recuperación", async () => {
    const m = await nuevo();
    const res = await forgot(m, "ana@example.com");
    expect(res.status).toBe(200);
    expect(await res.text()).toContain(FRASE);
    await esperarCuenta(() => deRecuperacion(m).length, 1);
    const c = deRecuperacion(m)[0];
    expect(c.to[0].email).toBe("ana@example.com");
    expect(c.textContent).toContain("Vence en 1 hora.");
    expect(c.textContent).toMatch(ENLACE);
    expect(c.htmlContent).toContain("Crear contraseña nueva");
    expect(c.htmlContent).toContain("Producto Prueba");
  });

  it("C2 · la respuesta no revela si el correo existe", async () => {
    const referencia = await nuevo();
    const textoC1 = await (await forgot(referencia, "ana@example.com")).text();
    expect(textoC1).toContain(FRASE);
    const m = await nuevo();
    const textos: string[] = [];
    for (const e of ["nadie@example.com", "no-es-correo", undefined]) {
      const res = await forgot(m, e);
      expect(res.status).toBe(200);
      textos.push(await res.text());
    }
    expect(textos).toEqual([textoC1, textoC1, textoC1]);
    await esperaReal(1000);
    expect(deRecuperacion(m)).toEqual([]);
    expect(await tokensDe(m, "nadie@example.com")).toHaveLength(0);
  });

  it("C3 · el correo se normaliza como en el login", async () => {
    const m = await nuevo();
    expect((await forgot(m, "  ANA@Example.COM ")).status).toBe(200);
    await esperarCuenta(() => deRecuperacion(m).length, 1);
    expect(deRecuperacion(m)[0].to[0].email).toBe("ana@example.com");
  });

  it("C4 · máximo 3 enlaces por correo por hora", async () => {
    const m = await nuevo({ conBeto: true });
    const textoUno = await (await forgot(m, "ana@example.com")).text();
    await esperarCuenta(() => paraEmail(deRecuperacion(m), "ana@example.com").length, 1);
    const estados: Array<[number, string]> = [];
    for (const min of [10, 20, 30]) {
      enT(T + min * MIN);
      const res = await forgot(m, "ana@example.com");
      estados.push([res.status, await res.text()]);
      await esperarCuenta(() => paraEmail(deRecuperacion(m), "ana@example.com").length, Math.min(3, 1 + [10, 20, 30].indexOf(min) + 1));
    }
    const resBeto = await forgot(m, "beto@example.com");
    estados.push([resBeto.status, await resBeto.text()]);
    await esperarCuenta(() => paraEmail(deRecuperacion(m), "beto@example.com").length, 1);
    expect(paraEmail(deRecuperacion(m), "ana@example.com")).toHaveLength(3);
    enT(T + 2 * HORA);
    const res2h = await forgot(m, "ana@example.com");
    estados.push([res2h.status, await res2h.text()]);
    await esperarCuenta(() => paraEmail(deRecuperacion(m), "ana@example.com").length, 4);
    for (const [status, texto] of estados) {
      expect(status).toBe(200);
      expect(texto).toBe(textoUno);
    }
    expect(paraEmail(deRecuperacion(m), "beto@example.com")).toHaveLength(1);
  });

  it("C5 · ni el token ni el enlace quedan guardados", async () => {
    const m = await nuevo();
    await forgot(m, "ana@example.com");
    await esperarCuenta(() => deRecuperacion(m).length, 1);
    const t = tokenDe(deRecuperacion(m)[0]);
    const archivos = (await fs.readdir(path.join(m.dir, "db"), { recursive: true })).map((r) => path.join(m.dir, "db", r));
    const textos: string[] = [];
    for (const a of archivos) {
      const st = await fs.stat(a);
      if (st.isFile()) textos.push(await fs.readFile(a, "utf8"));
    }
    expect(textos.length).toBeGreaterThan(0);
    for (const x of textos) {
      expect(x).not.toContain(t);
      expect(x).not.toContain("acceso/restablecer");
    }
    const hash = createHash("sha256").update(t).digest("hex");
    expect(textos.some((x) => x.includes(hash))).toBe(true);
    const tokens = await tokensDe(m, "ana@example.com");
    expect(tokens).toHaveLength(1);
    const info = await (await llamar(m.h, "GET", "auth/me", { cookie: (m as any).ana.cookie })).json();
    expect(tokens[0].uid).toBe(info.user.id);
    expect(tokens[0].oid).toBe(info.org.id);
  });

  it("C6 · restablecer cambia la contraseña y cierra todas las sesiones", async () => {
    const m = await nuevo();
    const s1 = cookieDe(await login(m, "ana@example.com", "secreta123"));
    const s2 = cookieDe(await login(m, "ana@example.com", "secreta123"));
    await forgot(m, "ana@example.com");
    await esperarCuenta(() => deRecuperacion(m).length, 1);
    const t = tokenDe(deRecuperacion(m)[0]);
    const res = await reset(m, t, "clave-nueva-1");
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toBeNull();
    for (const c of [s1, s2]) {
      const r = await llamar(m.h, "GET", "auth/me", { cookie: c });
      expect(r.status).toBe(401);
      expect((await r.json()).error).toBe(TERMINO);
    }
    const vieja = await login(m, "ana@example.com", "secreta123");
    expect(vieja.status).toBe(401);
    expect((await vieja.json()).error).toBe("El correo o la contraseña no coinciden");
    expect((await login(m, "ana@example.com", "clave-nueva-1")).status).toBe(200);
  });

  it("C7 · restablecer avisa por correo y en la app", async () => {
    const m = await nuevo();
    await forgot(m, "ana@example.com");
    await esperarCuenta(() => deRecuperacion(m).length, 1);
    expect(deCambio(m)).toEqual([]);
    const t = tokenDe(deRecuperacion(m)[0]);
    expect((await reset(m, t, "clave-nueva-1")).status).toBe(200);
    await esperarCuenta(() => deCambio(m).length, 1);
    expect(deCambio(m)[0].to[0].email).toBe("ana@example.com");
    expect(deCambio(m)[0].textContent).toContain("Cerramos tus demás sesiones.");
    const avisos = await m.app.store.collection<any>("avisos").find();
    const reg = avisos.find((a) => a.evento === "contrasena_cambiada" && a.canal === "app");
    expect(reg).toBeDefined();
    expect(reg.uid).toBe((m as any).ana.id);
  });

  it("C8 · contraseña corta no consume el token", async () => {
    const m = await nuevo();
    const s1 = cookieDe(await login(m, "ana@example.com", "secreta123"));
    await forgot(m, "ana@example.com");
    await esperarCuenta(() => deRecuperacion(m).length, 1);
    const t = tokenDe(deRecuperacion(m)[0]);
    const corta = await reset(m, t, "corta12");
    expect(corta.status).toBe(400);
    expect((await corta.json()).error).toBe("La contraseña debe tener al menos 8 caracteres");
    expect((await llamar(m.h, "GET", "auth/me", { cookie: s1 })).status).toBe(200);
    expect((await login(m, "ana@example.com", "secreta123")).status).toBe(200);
    await esperaReal(50);
    expect(deCambio(m)).toEqual([]);
    expect((await reset(m, t, "clave-nueva-1")).status).toBe(200);
  });

  it("C9 · un token usado responde 410", async () => {
    const m = await nuevo();
    await forgot(m, "ana@example.com");
    await esperarCuenta(() => deRecuperacion(m).length, 1);
    const t = tokenDe(deRecuperacion(m)[0]);
    expect((await reset(m, t, "clave-nueva-1")).status).toBe(200);
    const otra = await reset(m, t, "otra-clave-2");
    expect(otra.status).toBe(410);
    expect((await otra.json()).error).toBe(M1);
    expect((await login(m, "ana@example.com", "clave-nueva-1")).status).toBe(200);
    expect((await login(m, "ana@example.com", "otra-clave-2")).status).toBe(401);
  });

  it("C10 · el enlace vence a la hora", async () => {
    const a = await nuevo();
    await forgot(a, "ana@example.com");
    await esperarCuenta(() => deRecuperacion(a).length, 1);
    const ta = tokenDe(deRecuperacion(a)[0]);
    enT(T + HORA + 1000);
    const venc = await reset(a, ta, "clave-nueva-1");
    expect(venc.status).toBe(410);
    expect((await venc.json()).error).toBe(M1);
    expect((await login(a, "ana@example.com", "secreta123")).status).toBe(200);

    enT(T);
    const b = await nuevo();
    await forgot(b, "ana@example.com");
    await esperarCuenta(() => deRecuperacion(b).length, 1);
    const tb = tokenDe(deRecuperacion(b)[0]);
    enT(T + 59 * MIN);
    expect((await reset(b, tb, "clave-nueva-1")).status).toBe(200);
  });

  it("C11 · un token inexistente o de otro tipo no restablece", async () => {
    const m = await nuevo();
    const s1 = cookieDe(await login(m, "ana@example.com", "secreta123"));
    await esperarCuenta(() => m.llamadas.filter((c) => c.subject === "Confirma tu correo").length, 1);
    const verif = tokenDe(m.llamadas.find((c) => c.subject === "Confirma tu correo")!, /\?t=([A-Za-z0-9_-]{43})/);
    for (const t of [verif, "x".repeat(43)]) {
      const res = await reset(m, t, "clave-nueva-1");
      expect(res.status).toBe(410);
      expect((await res.json()).error).toBe(M1);
    }
    expect((await llamar(m.h, "GET", "auth/me", { cookie: s1 })).status).toBe(200);
    expect((await login(m, "ana@example.com", "secreta123")).status).toBe(200);
  });

  it("C12 · el mismo token no sirve dos veces a la vez", async () => {
    const db = await PGlite.create();
    try {
      const m = await nuevo({ store: new PostgresStore(db) });
      await forgot(m, "ana@example.com");
      await esperarCuenta(() => deRecuperacion(m).length, 1);
      const t = tokenDe(deRecuperacion(m)[0]);
      const claves = ["clave-nueva-A", "clave-nueva-B"];
      const res = await Promise.all(claves.map((c) => reset(m, t, c)));
      expect(res.map((r) => r.status).sort()).toEqual([200, 410]);
      const gana = claves[res.findIndex((r) => r.status === 200)];
      const pierde = claves.find((c) => c !== gana)!;
      expect((await login(m, "ana@example.com", gana)).status).toBe(200);
      expect((await login(m, "ana@example.com", pierde)).status).toBe(401);
      await esperarCuenta(() => deCambio(m).length, 1);
    } finally {
      await db.close();
    }
  }, 60_000);

  it("C13 · un enlace nuevo anula los anteriores", async () => {
    const m = await nuevo();
    await forgot(m, "ana@example.com");
    await esperarCuenta(() => deRecuperacion(m).length, 1);
    const t1 = tokenDe(deRecuperacion(m)[0]);
    enT(T + 5 * MIN);
    await forgot(m, "ana@example.com");
    await esperarCuenta(() => deRecuperacion(m).length, 2);
    const t2 = tokenDe(deRecuperacion(m)[1]);
    expect(t1).not.toBe(t2);
    enT(T + 6 * MIN);
    const r1 = await reset(m, t1, "clave-nueva-1");
    expect(r1.status).toBe(410);
    expect((await r1.json()).error).toBe(M1);
    expect((await login(m, "ana@example.com", "secreta123")).status).toBe(200);
    expect((await reset(m, t2, "clave-nueva-2")).status).toBe(200);
    expect((await login(m, "ana@example.com", "clave-nueva-2")).status).toBe(200);
  });

  it("C14 · un correo de recuperación fallido no se reintenta", async () => {
    const m = await nuevo();
    m.responder.actual = () => 500;
    const textoUno = await (await forgot(m, "ana@example.com")).text();
    expect(textoUno).toContain(FRASE);
    await esperarCuenta(() => deRecuperacion(m).length, 1);
    const primero = tokenDe(deRecuperacion(m)[0]);
    const t0 = performance.now();
    const recuperar = async () => (await m.app.store.collection<any>("avisos").find()).filter((a) => a.evento === "recuperar_contrasena");
    while ((await recuperar()).every((a) => a.estado !== "fallido") && performance.now() - t0 < 1000) await esperaReal(10);
    const antes = await recuperar();
    expect(antes).toHaveLength(1);
    expect(antes[0].estado).toBe("fallido");
    expect(JSON.stringify(antes)).not.toContain("acceso/restablecer");
    expect(JSON.stringify(antes)).not.toContain(primero);
    m.responder.actual = siempre201;
    const llamadasAntes = m.llamadas.length;
    await m.app.avisos.reintentar(new Date(T + 2 * HORA));
    expect(m.llamadas.length).toBe(llamadasAntes);
    enT(T + 2 * HORA + MIN);
    expect((await forgot(m, "ana@example.com")).status).toBe(200);
    await esperarCuenta(() => deRecuperacion(m).length, 2);
    const segundo = tokenDe(deRecuperacion(m)[1]);
    expect(segundo).not.toBe(primero);
    expect((await reset(m, segundo, "clave-nueva-1")).status).toBe(200);
  });

  it("C15 · las rutas de recuperación son públicas y están en la lista permitida", async () => {
    const forgotR = RUTAS.find((r) => r.metodo === "POST" && r.patron === "auth/forgot");
    const resetR = RUTAS.find((r) => r.metodo === "POST" && r.patron === "auth/reset");
    expect(forgotR).toMatchObject({ metodo: "POST", patron: "auth/forgot", sesion: false });
    expect(resetR).toMatchObject({ metodo: "POST", patron: "auth/reset", sesion: false });
    expect(forgotR?.operador).not.toBe(true);
    expect(resetR?.operador).not.toBe(true);
    const m = await nuevo();
    expect((await forgot(m, "ana@example.com")).status).not.toBe(401);
    await esperarCuenta(() => deRecuperacion(m).length, 1);
    expect((await reset(m, tokenDe(deRecuperacion(m)[0]), "clave-nueva-1")).status).not.toBe(401);
  });

  it("C16 · el límite cuenta los tokens creados en la hora, también fallidos y anulados", async () => {
    const m = await nuevo();
    let primera = true;
    m.responder.actual = (c) => {
      if (c.subject === ASUNTO_REC && primera) {
        primera = false;
        return 500;
      }
      return 201;
    };
    const textos: string[] = [];
    const pasos: Array<[number, number]> = [
      [0, 1],
      [10 * MIN, 2],
      [20 * MIN, 3],
      [30 * MIN, 3],
      [50 * MIN, 3],
    ];
    for (const [ms, esperados] of pasos) {
      enT(T + ms);
      const res = await forgot(m, "ana@example.com");
      expect(res.status).toBe(200);
      textos.push(await res.text());
      await esperarCuenta(() => deRecuperacion(m).length, esperados);
    }
    const tokens = await tokensDe(m, "ana@example.com");
    expect(tokens).toHaveLength(3);
    expect(tokens.filter((t) => t.anulado === true)).toHaveLength(2);
    enT(T + HORA + 1000);
    const res = await forgot(m, "ana@example.com");
    expect(res.status).toBe(200);
    textos.push(await res.text());
    await esperarCuenta(() => deRecuperacion(m).length, 4);
    expect(new Set(textos).size).toBe(1);
    expect(textos[0]).toContain(FRASE);
    const ultimo = tokenDe(deRecuperacion(m)[3]);
    expect((await reset(m, ultimo, "clave-nueva-1")).status).toBe(200);
  });

  it("C17 · los pedidos para un correo sin cuenta no cuentan", async () => {
    const m = await nuevo();
    const textos: string[] = [];
    for (const min of [0, 1, 2]) {
      enT(T + min * MIN);
      const res = await forgot(m, "carla@example.com");
      expect(res.status).toBe(200);
      textos.push(await res.text());
    }
    await esperaReal(150);
    expect(paraEmail(deRecuperacion(m), "carla@example.com")).toEqual([]);
    expect(await tokensDe(m, "carla@example.com")).toHaveLength(0);
    enT(T + 5 * MIN);
    const reg = await llamar(m.h, "POST", "auth/register", { body: { orgName: "Estudio Otro", name: "Carla", email: "carla@example.com", password: "secreta789" } });
    expect(reg.status).toBe(201);
    for (const min of [10, 15, 20]) {
      enT(T + min * MIN);
      const res = await forgot(m, "carla@example.com");
      expect(res.status).toBe(200);
      textos.push(await res.text());
    }
    await esperarCuenta(() => paraEmail(deRecuperacion(m), "carla@example.com").length, 3);
    expect(new Set(textos).size).toBe(1);
    expect(textos[0]).toContain(FRASE);
  });
});
