/**
 * RF-25 · registro de avisos, canal app y reintentos de correo. El módulo se arma con
 * `new Avisos({ store, correo, catalogo, producto })` (contrato fijado en 02-pruebas.md). C15, C21, C22, C23 y C25
 * se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { Capabase, FileStore, LocalGateway, LocalStorage, MemoryStore, PostgresStore, createHandlers } from "../src/server";
import type { Store } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { Avisos } from "../src/avisos/avisos";
import { catalogoAvisos } from "../src/avisos/catalogo";
import { RUTAS } from "../src/api/rutas";
import type { Pack } from "../src/types";
import { correoCon } from "./ayudantes/correos";

const EV = "evento_de_prueba";
const CATALOGO_PRUEBA = {
  [EV]: { destinatarios: "admins", canales: ["app", "correo"], apagable: true, asunto: "Asunto de prueba", cuerpo: "Texto de prueba." },
};
const A = "org_a_prueba";
const B = "org_b_prueba";
const U1 = "usr_admin1";
const T0 = Date.parse("2026-12-01T10:00:00Z");
const H = 3_600_000;
const BASE = { passwordHash: "x", createdAt: "2026-12-01T00:00:00.000Z" };

type Mensaje = { para: string; asunto: string; texto: string; html: string };
type Modo = "bien" | "falla" | ((n: number) => boolean);

/** Doble de `Correo.enviar`: guarda sus llamadas; `modo` decide si responde bien o lanza (función: recibe el número de llamada, true = lanza) */
function crearDoble(modo: Modo = "bien") {
  const estado = { modo, llamadas: [] as Mensaje[] };
  const correo = {
    proveedor: "consola" as const,
    enviar: async (m: Mensaje) => {
      estado.llamadas.push(m);
      const falla = estado.modo === "falla" || (typeof estado.modo === "function" && estado.modo(estado.llamadas.length));
      if (falla) throw new Error("falla de prueba");
    },
  };
  return { correo, estado };
}

async function sembrarEmpresas(store: Store, opts: { conB?: boolean; soloUnaAdmin?: boolean } = {}) {
  const o = (id: string, name: string) => store.collection<any>("orgs").insert({ id, name, packId: "demo", settings: {}, createdAt: BASE.createdAt });
  const u = (id: string, orgId: string, email: string, role: string) => store.collection<any>("users").insert({ id, orgId, email, name: email.split("@")[0], role, ...BASE });
  await o(A, "Empresa Prueba");
  await u(U1, A, "admin1@prueba.test", "admin");
  if (!opts.soloUnaAdmin) {
    await u("usr_admin2", A, "admin2@prueba.test", "admin");
    await u("usr_editor", A, "editor@prueba.test", "editor");
  }
  if (opts.conB !== false) {
    await o(B, "Otra Empresa");
    await u("usr_admin_b", B, "admin.b@prueba.test", "admin");
  }
}

async function armar(opts: { store?: Store; modo?: Modo; catalogo?: Record<string, any>; soloUnaAdmin?: boolean; conB?: boolean } = {}) {
  const store = opts.store ?? new MemoryStore();
  await sembrarEmpresas(store, opts);
  const { correo, estado } = crearDoble(opts.modo);
  const avisos = new Avisos({ store, correo, catalogo: (opts.catalogo ?? CATALOGO_PRUEBA) as never, producto: "Producto Prueba" });
  return { store, avisos, estado };
}

const todos = (store: Store) => store.collection<any>("avisos").find();
const correos = async (store: Store) => (await todos(store)).filter((r) => r.canal === "correo");
const enT = (ms: number) => vi.setSystemTime(ms);
const botones = (html: string) => html.split("<a ").length - 1;
const catalogoReal = { ...(catalogoAvisos as Record<string, unknown>), ...CATALOGO_PRUEBA };

describe("RF-25 · registro de avisos", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(T0);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("C1 · un registro por destinatario y canal", async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "avisos-"));
    const { store, avisos, estado } = await armar({ store: new FileStore(dir) });
    await avisos.emitir(EV, { orgId: A, periodo: "2026-12" });
    const regs = await todos(store);
    expect(regs).toHaveLength(4);
    for (const r of regs) {
      expect(r.orgId).toBe(A);
      expect(r.evento).toBe(EV);
      expect(String(r.clave).length).toBeGreaterThan(0);
      expect(r.creado).toBeTruthy();
      expect(r.uid).not.toBe("usr_editor");
    }
    expect(regs.filter((r) => r.canal === "app").map((r) => r.uid).sort()).toEqual([U1, "usr_admin2"]);
    const cor = regs.filter((r) => r.canal === "correo");
    expect(cor.map((r) => r.uid).sort()).toEqual([U1, "usr_admin2"]);
    for (const r of cor) expect(r.estado).toBe("enviado");
    expect(estado.llamadas.map((c) => c.para).sort()).toEqual(["admin1@prueba.test", "admin2@prueba.test"]);
  });

  it("C2 · la misma clave no duplica", async () => {
    const { store, avisos, estado } = await armar();
    await avisos.emitir(EV, { orgId: A, periodo: "2026-12" });
    await avisos.emitir(EV, { orgId: A, periodo: "2026-12" });
    expect(await todos(store)).toHaveLength(4);
    expect(estado.llamadas).toHaveLength(2);
  });

  it("C3 · dos emisiones simultáneas no duplican", async () => {
    const db = await PGlite.create();
    try {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), "avisos-c3-"));
      for (const store of [new FileStore(dir), new PostgresStore(db)] as Store[]) {
        const { avisos, estado } = await armar({ store, soloUnaAdmin: true, conB: false });
        const res = await Promise.allSettled([avisos.emitir(EV, { orgId: A, periodo: "2026-12" }), avisos.emitir(EV, { orgId: A, periodo: "2026-12" })]);
        expect(res.map((r) => r.status)).toEqual(["fulfilled", "fulfilled"]);
        const regs = await todos(store);
        expect(regs).toHaveLength(2);
        expect(regs.map((r) => r.canal).sort()).toEqual(["app", "correo"]);
        expect(estado.llamadas).toHaveLength(1);
      }
    } finally {
      await db.close();
    }
  }, 60_000);

  it("C4 · otro período crea avisos nuevos", async () => {
    const { store, avisos, estado } = await armar();
    await avisos.emitir(EV, { orgId: A, periodo: "2026-12" });
    await avisos.emitir(EV, { orgId: A, periodo: "2027-01" });
    expect(await todos(store)).toHaveLength(8);
    expect(estado.llamadas).toHaveLength(4);
  });

  it("C5 · un correo que falla no rompe la emisión", async () => {
    const { store, avisos } = await armar({ modo: "falla", soloUnaAdmin: true, conB: false });
    await expect(avisos.emitir(EV, { orgId: A, periodo: "2026-12" })).resolves.not.toThrow();
    const regs = await todos(store);
    expect(regs.filter((r) => r.canal === "app")).toHaveLength(1);
    const cor = regs.filter((r) => r.canal === "correo");
    expect(cor).toHaveLength(1);
    expect(cor[0].estado).toBe("pendiente");
    expect(cor[0].intentos).toBe(1);
    expect(String(cor[0].error).length).toBeGreaterThan(0);
  });

  it("C6 · reintentos a 1, 2, 4, 8 y 16 h y después fallido", async () => {
    const { store, avisos, estado } = await armar({ modo: "falla", soloUnaAdmin: true, conB: false });
    await avisos.emitir(EV, { orgId: A, periodo: "2026-12" });
    const pasos: Array<[number, number, string?]> = [
      [59 * 60_000, 1],
      [H, 2],
      [2 * H + 59 * 60_000, 2],
      [3 * H, 3],
      [7 * H, 4],
      [15 * H, 5],
      [31 * H, 6],
      [100 * H, 6],
    ];
    for (const [despues, llamadasEsperadas] of pasos) {
      enT(T0 + despues);
      await avisos.reintentar(new Date(T0 + despues));
      expect(estado.llamadas, `a t0+${despues / 60_000} min`).toHaveLength(llamadasEsperadas);
      const [c] = await correos(store);
      if (despues < 31 * H) expect(c.estado).toBe("pendiente");
    }
    const [c] = await correos(store);
    expect(c.estado).toBe("fallido");
    expect(c.intentos).toBe(6);
  });

  it("C7 · un reintento que sale deja el correo enviado", async () => {
    const { store, avisos, estado } = await armar({ modo: (n) => n === 1, soloUnaAdmin: true, conB: false });
    await avisos.emitir(EV, { orgId: A, periodo: "2026-12" });
    enT(T0 + H);
    await avisos.reintentar(new Date(T0 + H));
    const [c] = await correos(store);
    expect(c.estado).toBe("enviado");
    expect(estado.llamadas).toHaveLength(2);
    enT(T0 + 5 * H);
    await avisos.reintentar(new Date(T0 + 5 * H));
    expect(estado.llamadas).toHaveLength(2);
    const [primera, reintento] = estado.llamadas;
    expect(reintento.para).toBe("admin1@prueba.test");
    expect(reintento.asunto).toBe(primera.asunto);
    expect(reintento.texto).toBe(primera.texto);
    expect(reintento.html).toBe(primera.html);
    expect(reintento.html).toContain("Producto Prueba");
    expect(reintento.html).not.toContain("<a ");
  });

  it("C8 · reintentar solo toca correos pendientes, de toda empresa", async () => {
    const { store, avisos, estado } = await armar({ catalogo: catalogoReal, modo: "falla" });
    await avisos.emitir(EV, { orgId: A, periodo: "2026-12" });
    await avisos.emitir(EV, { orgId: B, periodo: "2026-12" });
    await avisos.emitir("verificar_correo", { orgId: A, uid: U1, nombre: "Persona Prueba", enlace: "https://app.prueba.test/acceso/verificar?t=tokfalso0", periodo: "v-0" });
    estado.modo = "bien";
    await avisos.emitir(EV, { orgId: A, periodo: "2027-01" });
    const antes = await todos(store);
    const quietos = antes.filter((r) => r.estado !== "pendiente");
    expect(quietos.some((r) => r.estado === "fallido")).toBe(true); // gemelos de presencia
    expect(quietos.some((r) => r.estado === "enviado")).toBe(true);
    expect(quietos.some((r) => r.canal === "app")).toBe(true);
    expect(antes.filter((r) => r.estado === "pendiente" && r.canal === "correo")).toHaveLength(3);
    estado.llamadas.length = 0;
    enT(T0 + H);
    await avisos.reintentar(new Date(T0 + H));
    expect(estado.llamadas).toHaveLength(3);
    const despues = await todos(store);
    for (const q of quietos) expect(despues.find((r) => r.id === q.id)).toEqual(q);
  });
});

// ───────────────────────── HTTP ─────────────────────────

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};
type Handlers = Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return h[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

async function mundoHttp() {
  vi.stubEnv("CORREO_PROVEEDOR", "");
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "avisos-http-"));
  const store = new MemoryStore();
  const app = new Capabase({ pack, dataDir, store, storage: new LocalStorage(path.join(dataDir, "f")), gateway: new LocalGateway(), secret: "s", demo: false });
  await app.whenReady();
  const h = createHandlers(app) as unknown as Handlers;
  const reg = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: email.split("@")[0], email, password: "secreta123" } });
    expect(res.status).toBe(201);
    return cookieDe(res);
  };
  const c1 = await reg("Empresa Prueba", "admin1@prueba.test");
  const cB = await reg("Otra Empresa", "adminb@prueba.test");
  const users = await store.collection<any>("users").find();
  const u = (email: string) => users.find((x) => x.email === email);
  return { app, store, h, c1, cB, u1: u("admin1@prueba.test"), uB: u("adminb@prueba.test") };
}
type Mundo = Awaited<ReturnType<typeof mundoHttp>>;

async function insertarUsuario(m: Mundo, orgId: string, email: string, role: string) {
  const id = `usr_${email.split("@")[0]}`;
  await m.store.collection<any>("users").insert({ id, orgId, email, name: email.split("@")[0], role, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString() });
  const res = await llamar(m.h, "POST", "auth/login", { body: { email, password: "secreta123" } });
  expect(res.status).toBe(200);
  return { id, cookie: cookieDe(res) };
}

async function sembrarAvisos(m: Mundo) {
  const col = m.store.collection<any>("avisos");
  for (const r of await col.find()) await col.remove(r.id);
  const admin2 = await insertarUsuario(m, m.u1.orgId, "admin2@prueba.test", "admin");
  const app = (id: string, uid: string, orgId: string, creado: string, estado: string) => col.insert({ id, orgId, uid, evento: "cuota_80", canal: "app", estado, intentos: 0, asunto: "Asunto", cuerpo: "Cuerpo", clave: `k-${id}`, creado });
  await app("av1", m.u1.id, m.u1.orgId, "2026-12-01T10:00:00.000Z", "enviado");
  await app("av2", m.u1.id, m.u1.orgId, "2026-12-02T10:00:00.000Z", "leido");
  await app("av3", m.u1.id, m.u1.orgId, "2026-12-03T10:00:00.000Z", "enviado");
  await col.insert({ id: "av4", orgId: m.u1.orgId, uid: m.u1.id, evento: "cuota_80", canal: "correo", estado: "enviado", intentos: 1, asunto: "Asunto", cuerpo: "Cuerpo", clave: "k-av4", creado: "2026-12-04T10:00:00.000Z" });
  await app("av5", admin2.id, m.u1.orgId, "2026-12-01T11:00:00.000Z", "enviado");
  await app("av6", m.uB.id, m.uB.orgId, "2026-12-01T12:00:00.000Z", "enviado");
  return admin2;
}

const listar = async (m: Mundo, cookie: string) => {
  const res = await llamar(m.h, "GET", "notifications", { cookie });
  expect(res.status).toBe(200);
  return (await res.json()) as { items: Array<{ id: string; evento: string; estado: string }>; unread: number };
};

describe("RF-25 · canal app por HTTP", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("C9 · GET notifications lista lo propio con no leídos", async () => {
    const m = await mundoHttp();
    await sembrarAvisos(m);
    const r = await listar(m, m.c1);
    expect(r.items.map((i) => i.id)).toEqual(["av3", "av2", "av1"]);
    for (const i of r.items) {
      expect(i.evento).toBe("cuota_80");
      expect(i.estado).toBeTruthy();
    }
    expect(r.unread).toBe(2);
  });

  it("C10 · marcar un aviso como leído", async () => {
    const m = await mundoHttp();
    await sembrarAvisos(m);
    const res = await llamar(m.h, "POST", "notifications/av3/read", { cookie: m.c1 });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const r = await listar(m, m.c1);
    expect(r.items.find((i) => i.id === "av3")!.estado).toBe("leido");
    expect(r.unread).toBe(1);
  });

  it("C11 · un aviso ajeno responde 404 y no cambia", async () => {
    const m = await mundoHttp();
    await sembrarAvisos(m);
    const antes = [await m.store.collection<any>("avisos").get("av5"), await m.store.collection<any>("avisos").get("av6")];
    for (const id of ["av5", "av6"]) {
      const res = await llamar(m.h, "POST", `notifications/${id}/read`, { cookie: m.c1 });
      expect(res.status).toBe(404);
    }
    expect([await m.store.collection<any>("avisos").get("av5"), await m.store.collection<any>("avisos").get("av6")]).toEqual(antes);
    expect(antes[0]!.estado).toBe("enviado"); // gemelo de presencia: el aviso existía y sin leer
  });

  it("C12 · marcar todo como leído solo toca lo propio", async () => {
    const m = await mundoHttp();
    await sembrarAvisos(m);
    const ajenos = [await m.store.collection<any>("avisos").get("av5"), await m.store.collection<any>("avisos").get("av6")];
    const res = await llamar(m.h, "POST", "notifications/read-all", { cookie: m.c1 });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect((await listar(m, m.c1)).unread).toBe(0);
    expect([await m.store.collection<any>("avisos").get("av5"), await m.store.collection<any>("avisos").get("av6")]).toEqual(ajenos);
  });

  it("C13 · sin sesión responde 401", async () => {
    const m = await mundoHttp();
    for (const [metodo, ruta] of [["GET", "notifications"], ["POST", "notifications/av1/read"], ["POST", "notifications/read-all"]]) {
      const res = await llamar(m.h, metodo, ruta);
      expect(res.status, `${metodo} ${ruta}`).toBe(401);
      expect((await res.json()).error).toBe("Tu sesión terminó. Vuelve a entrar.");
    }
  });

  it("C14 · editor y lector usan sus avisos", async () => {
    const m = await mundoHttp();
    await sembrarAvisos(m);
    for (const [email, role] of [["editor@prueba.test", "editor"], ["lector@prueba.test", "lector"]]) {
      const p = await insertarUsuario(m, m.u1.orgId, email, role);
      await m.store.collection<any>("avisos").insert({ id: `av_${role}`, orgId: m.u1.orgId, uid: p.id, evento: "cuota_80", canal: "app", estado: "enviado", intentos: 0, asunto: "Asunto", cuerpo: "Cuerpo", clave: `k-${role}`, creado: "2026-12-05T10:00:00.000Z" });
      const antes = await listar(m, p.cookie);
      expect(antes.unread).toBe(1);
      const res = await llamar(m.h, "POST", "notifications/read-all", { cookie: p.cookie });
      expect(res.status).toBe(200);
      expect((await listar(m, p.cookie)).unread).toBe(0);
    }
  });
});

describe("RF-25 · armado por el motor y la matriz", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("C19 · la baja de la empresa borra sus avisos", async () => {
    const m = await mundoHttp();
    for (const r of await m.store.collection<any>("avisos").find()) await m.store.collection<any>("avisos").remove(r.id);
    await m.app.avisos.emitir("cuenta_reactivada", { orgId: m.u1.orgId, empresa: "Empresa Prueba", periodo: "2026-12" });
    await m.app.avisos.emitir("cuenta_reactivada", { orgId: m.uB.orgId, empresa: "Otra Empresa", periodo: "2026-12" });
    const delOtro = async () => (await m.store.collection<any>("avisos").find()).filter((r) => r.orgId === m.uB.orgId);
    const antes = await delOtro();
    expect(antes.length).toBeGreaterThanOrEqual(2);
    expect((await m.store.collection<any>("avisos").find()).filter((r) => r.orgId === m.u1.orgId).length).toBeGreaterThanOrEqual(2);
    const res = await llamar(m.h, "DELETE", "org", { cookie: m.c1, body: { confirmacion: "Empresa Prueba" } });
    expect(res.status).toBe(200);
    expect((await m.store.collection<any>("avisos").find()).filter((r) => r.orgId === m.u1.orgId)).toEqual([]);
    expect(await delOtro()).toEqual(antes);
  });

  it("C20 · las rutas de avisos están en RUTAS y en la matriz", async () => {
    const esperadas = [
      { metodo: "GET", patron: "notifications" },
      { metodo: "POST", patron: "notifications/:id/read" },
      { metodo: "POST", patron: "notifications/read-all" },
    ];
    for (const e of esperadas) {
      const r = RUTAS.find((x) => x.metodo === e.metodo && x.patron === e.patron);
      expect(r, `${e.metodo} ${e.patron}`).toBeDefined();
      expect(r!.sesion).toBe(true);
      expect(r!.operador).toBeFalsy();
    }
    const ruta = "./aislamiento/casos-notificaciones"; // lo crea el constructor: import dinámico para que typecheck no lo exija antes
    const mod = (await import(/* @vite-ignore */ ruta)) as { casos: Array<{ clave: string }> };
    expect(mod.casos.map((c) => c.clave).sort()).toEqual(esperadas.map((e) => `${e.metodo} ${e.patron}`).sort());
  });
});

// ───────────────────────── correo con botón y token ─────────────────────────

describe("RF-25 · correo con HTML, botón y token", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(T0);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const ENLACES = { verificar: "https://app.prueba.test/acceso/verificar?t=tokfalso1", recuperar: "https://app.prueba.test/acceso/restablecer?t=tokfalso2", invitacion: "https://app.prueba.test/acceso/invitacion?t=tokfalso3" };
  const emitirConToken = async (avisos: Avisos) => {
    await avisos.emitir("verificar_correo", { orgId: A, uid: U1, nombre: "Persona Prueba", enlace: ENLACES.verificar, periodo: "b-1" });
    await avisos.emitir("recuperar_contrasena", { orgId: A, uid: U1, enlace: ENLACES.recuperar, periodo: "b-2" });
    await avisos.emitir("invitacion", { orgId: A, email: "invitada@prueba.test", invitador: "Admin Prueba", empresa: "Empresa Prueba", rol: "editor", enlace: ENLACES.invitacion, periodo: "b-3" });
  };

  it("C16 · cada correo lleva el HTML con el botón de su evento y el producto", async () => {
    const { avisos, estado } = await armar({ catalogo: catalogoAvisos as Record<string, unknown> });
    const E = (n: number) => `https://app.prueba.test/x${n}`;
    const casos: Array<[string, Record<string, unknown>, string | null]> = [
      ["verificar_correo", { orgId: A, uid: U1, nombre: "Persona Prueba", enlace: E(1), periodo: "b-1" }, "Confirmar mi correo"],
      ["recuperar_contrasena", { orgId: A, uid: U1, enlace: E(2), periodo: "b-2" }, "Crear contraseña nueva"],
      ["invitacion", { orgId: A, email: "invitada@prueba.test", invitador: "Admin Prueba", empresa: "Empresa Prueba", rol: "editor", enlace: E(3), periodo: "b-3" }, "Aceptar invitación"],
      ["prueba_terminada", { orgId: A, empresa: "Empresa Prueba", enlace: E(4), periodo: "b-4" }, "Abrir Producto Prueba"],
      ["cuenta_reactivada", { orgId: A, empresa: "Empresa Prueba", periodo: "b-5" }, null],
      ["pago_recibido", { orgId: A, monto: "10000.00", plan: "Plan Prueba", empresa: "Empresa Prueba", periodo: "2026-12" }, null],
    ];
    let n = 0;
    for (const [evento, datos, texto] of casos) {
      n++;
      estado.llamadas.length = 0;
      await avisos.emitir(evento, datos);
      expect(estado.llamadas.length, evento).toBeGreaterThan(0);
      for (const c of estado.llamadas) {
        expect(c.html, evento).toContain("Producto Prueba");
        if (texto === null) {
          expect(botones(c.html), evento).toBe(0);
        } else {
          expect(botones(c.html), evento).toBe(1);
          expect(c.html, evento).toContain(`href="${E(n)}"`);
          expect(c.html, evento).toMatch(new RegExp(`<a [^>]*>\\s*${texto}\\s*</a>`));
        }
      }
    }
  });

  it("C17 · un correo con token no deja el enlace en avisos", async () => {
    const { store, avisos, estado } = await armar({ catalogo: catalogoAvisos as Record<string, unknown> });
    await emitirConToken(avisos);
    expect(estado.llamadas).toHaveLength(3);
    expect(correoCon(estado.llamadas, { asunto: "Confirma tu correo", para: "admin1@prueba.test" }).texto).toContain(ENLACES.verificar);
    expect(correoCon(estado.llamadas, { asunto: "Crea una contraseña nueva", para: "admin1@prueba.test" }).texto).toContain(ENLACES.recuperar);
    expect(correoCon(estado.llamadas, { asunto: "Admin Prueba te invitó a Empresa Prueba", para: "invitada@prueba.test" }).texto).toContain(ENLACES.invitacion);
    const regs = await todos(store);
    expect(regs).toHaveLength(3);
    for (const r of regs) {
      expect(r.canal).toBe("correo");
      expect(r.estado).toBe("enviado");
    }
    const json = JSON.stringify(regs);
    for (const prohibido of ["tokfalso1", "tokfalso2", "tokfalso3", "?t="]) expect(json).not.toContain(prohibido);
  });

  it("C18 · un correo con token que falla queda fallido y no se reintenta", async () => {
    const { store, avisos, estado } = await armar({ catalogo: catalogoAvisos as Record<string, unknown>, modo: "falla" });
    await expect(emitirConToken(avisos)).resolves.toBeUndefined();
    for (const horas of [1, 31, 100]) {
      enT(T0 + horas * H);
      await avisos.reintentar(new Date(T0 + horas * H));
    }
    const regs = await todos(store);
    expect(regs).toHaveLength(3);
    for (const r of regs) {
      expect(r.estado).toBe("fallido");
      expect(r.intentos).toBe(1);
      expect(String(r.error).length).toBeGreaterThan(0);
    }
    expect(estado.llamadas).toHaveLength(3);
    const json = JSON.stringify(regs);
    for (const prohibido of ["tokfalso1", "tokfalso2", "tokfalso3"]) expect(json).not.toContain(prohibido);
  });

  it("C24 · un reintento conserva el botón y el producto", async () => {
    const { store, avisos, estado } = await armar({ catalogo: catalogoAvisos as Record<string, unknown>, modo: (n) => n <= 2 });
    const enlace = "https://app.prueba.test/configuracion/plan";
    await avisos.emitir("prueba_terminada", { orgId: A, empresa: "Empresa Prueba", enlace, periodo: "2026-12" });
    const cor = await correos(store);
    expect(cor).toHaveLength(2);
    for (const r of cor) expect(r.estado).toBe("pendiente");
    expect(estado.llamadas).toHaveLength(2);
    const primeras = [...estado.llamadas];
    enT(T0 + H);
    await avisos.reintentar(new Date(T0 + H));
    expect(estado.llamadas).toHaveLength(4);
    const nuevas = estado.llamadas.slice(2);
    expect(nuevas.map((c) => c.para).sort()).toEqual(["admin1@prueba.test", "admin2@prueba.test"]);
    for (const n of nuevas) {
      const original = correoCon(primeras, { asunto: n.asunto, para: n.para });
      expect(n.html).toBe(original.html);
      expect(n.html).toContain("Producto Prueba");
      expect(botones(n.html)).toBe(1);
      expect(n.html).toContain(`href="${enlace}"`);
      expect(n.html).toMatch(/<a [^>]*>\s*Abrir Producto Prueba\s*<\/a>/);
    }
    for (const r of await correos(store)) expect(r.estado).toBe("enviado");
  });
});
