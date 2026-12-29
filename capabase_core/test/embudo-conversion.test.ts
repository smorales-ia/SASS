/**
 * Tarea 82 · aviso de conversión al embudo (C1–C3 y C5–C14). El embudo y Google son un `fetch` simulado, la base un
 * `MemoryStore` y el correo un doble: nunca red. Datos inventados (RO-86).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { createHmac } from "node:crypto";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import type { EventoCobro } from "../src/cobro/proveedor";
import type { Pack } from "../src/types";

const T0 = "2027-01-10T12:00:00.000Z";
const BASE = "https://embudo.prueba.test";
const AVISO = `${BASE}/api/conversion`;
const SECRETO = "secreto-falso-de-prueba";
const TOKEN = "tok.Prueba-123_abc";
const EMAIL = "ana@prueba.test";
const CRON = "cron-prueba-0000-0000";
const URL_CANJE = "https://oauth2.googleapis.com/token";

type Handlers = ReturnType<typeof createHandlers>;
type Fila = { id: string } & Record<string, any>;
interface Llamada {
  metodo: string;
  url: string;
  cabeceras: Headers;
  crudo: string;
}

const dirs: string[] = [];
/** Todo lo que salió por `fetch` hacia el embudo */
let avisos: Llamada[] = [];
/** Lo que responde el embudo en cada llamada (por omisión 200) */
let embudo: (n: number) => Response | Promise<Response>;
/** Los datos del token del ID que devuelve el canje simulado de Google */
let claims: Record<string, unknown> = {};

const pack = (conTerminos = true) =>
  ({
    id: "demo",
    name: "Demo",
    branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
    documentTypes: [],
    fields: [],
    templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
    ...(conTerminos ? { legal: { version: "0.1", fecha: "2026-12-22", preliminar: true, terminos: [], privacidad: [] } } : {}),
  }) as unknown as Pack;

async function fetchSimulado(input: unknown, init?: RequestInit): Promise<Response> {
  const url = String(input instanceof Request ? input.url : input);
  if (url.startsWith(BASE)) {
    avisos.push({ metodo: String(init?.method ?? "GET"), url, cabeceras: new Headers(init?.headers), crudo: String(init?.body ?? "") });
    return embudo(avisos.length);
  }
  if (url === URL_CANJE) {
    const b64 = (x: unknown) => Buffer.from(JSON.stringify(x)).toString("base64url");
    return new Response(JSON.stringify({ id_token: `${b64({ alg: "RS256" })}.${b64(claims)}.firma-prueba` }), { status: 200, headers: { "Content-Type": "application/json" } });
  }
  return new Response("{}", { status: 404 });
}

/** Deja correr lo que quedó sin esperar (el aviso no frena la respuesta), sin mover ningún temporizador simulado */
async function asentar() {
  for (let i = 0; i < 40; i++) await new Promise((r) => setImmediate(r));
}
/** Espera a que haya al menos `n` llamadas al embudo y deja asentar, para contar también las de más */
async function esperarAvisos(n: number) {
  await vi.waitFor(() => expect(avisos.length, "llamadas al embudo").toBeGreaterThanOrEqual(n));
  await asentar();
}
const cuerpos = () => avisos.map((a) => JSON.parse(a.crudo) as Record<string, unknown>);
const delEvento = (evento: string) => cuerpos().filter((c) => c.evento === evento);

let ips = 0;
async function crearMundo(o: { conTerminos?: boolean } = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "embudo-"));
  dirs.push(dir);
  const store = new MemoryStore();
  const correo = { proveedor: "brevo", enviar: vi.fn(async () => {}) } as unknown as Correo;
  const app = new Capabase({ pack: pack(o.conTerminos ?? true), dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", demo: false, correo } as never);
  await app.whenReady();
  const h: Handlers = createHandlers(app);

  async function llamar(metodo: "GET" | "POST" | "DELETE", ruta: string, init: { cookie?: string; body?: unknown; bearer?: string } = {}): Promise<Response> {
    const [camino, consulta] = ruta.split("?");
    const req = new Request(`http://localhost/api/${camino}${consulta ? `?${consulta}` : ""}`, {
      method: metodo,
      headers: {
        "x-forwarded-for": `198.51.100.${(ips++ % 200) + 1}`,
        ...(init.cookie ? { cookie: init.cookie } : {}),
        ...(init.bearer ? { authorization: `Bearer ${init.bearer}` } : {}),
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    return h[metodo](req, { params: Promise.resolve({ path: camino.split("/") }) });
  }

  /** Crea una cuenta; sin `l` en `datos` no la manda */
  async function registrar(datos: { l?: string; email?: string; orgName?: string } = {}) {
    const res = await llamar("POST", "auth/register", {
      body: { orgName: datos.orgName ?? "Empresa Prueba", name: "Ana", email: datos.email ?? EMAIL, password: "secreta123", aceptaTerminos: true, ...(datos.l !== undefined ? { l: datos.l } : {}) },
    });
    expect(res.status, "alta").toBe(201);
    const j = (await res.json()) as { org: { id: string }; user: { id: string } };
    return { orgId: j.org.id, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0] };
  }

  const sub = async (orgId: string) => (await store.paraEmpresa(orgId).collection<Fila>("suscripciones").find())[0];
  const fijarSub = async (orgId: string, cambios: Record<string, unknown>) => {
    const s = await sub(orgId);
    await store.paraEmpresa(orgId).collection<Fila>("suscripciones").update(s.id, (x) => void Object.assign(x, cambios));
  };
  const empresa = async (orgId: string) => (await store.collection<Fila>("orgs").get(orgId))!;

  /** Un `pago_confirmado` que calza (manual, sin suscripción de pasarela) */
  const pagar = (orgId: string, id: string, extra: Partial<Extract<EventoCobro, { tipo: "pago_confirmado" }>> = {}) =>
    app.cobro.aplicar("manual", [{ tipo: "pago_confirmado", orgId, idExterno: id, monto: "45000", moneda: "CLP", fecha: "2027-01-10", periodo: "2027-01", ...extra }]);

  /** Deja la cuenta con la cancelación pedida y vencida y corre las tareas diarias (`cobros` la cierra) */
  async function cerrarCancelacion(orgId: string) {
    // las diarias corren una vez por día (el arranque ya tomó las de hoy): se corren al día siguiente
    vi.setSystemTime(Date.now() + 86_400_000);
    await fijarSub(orgId, { cancelarAlFinal: true, periodoFin: new Date(Date.now() - 60_000).toISOString() });
    const res = await llamar("POST", "plataforma/tareas", { bearer: CRON });
    expect(res.status, "tareas").toBe(200);
  }

  return { app, store, llamar, registrar, sub, fijarSub, empresa, pagar, cerrarCancelacion };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.parse(T0));
  avisos = [];
  claims = {};
  embudo = () => new Response("{}", { status: 200 });
  vi.stubEnv("EMBUDO_URL", BASE);
  vi.stubEnv("CONVERSION_HMAC_SECRET", SECRETO);
  vi.stubEnv("EMBUDO_SAAS", "escritura");
  vi.stubEnv("CAPABASE_CRON_SECRET", CRON);
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  for (const k of ["CAPABASE_COBRO", "CAPABASE_ALLOW_SIGNUP", "CAPABASE_DIAS_GRACIA", "CAPABASE_DIAS_PRUEBA", "CAPABASE_PLAN_PRUEBA", "CORREO_PROVEEDOR"]) vi.stubEnv(k, "");
  vi.stubGlobal("fetch", vi.fn(fetchSimulado));
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

/** Espía las cuatro salidas del log; `lineas()` = una cadena por llamada con todos sus argumentos */
function espiarLog() {
  const espias = (["log", "info", "warn", "error"] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => {}));
  const texto = (x: unknown) => (x instanceof Error ? `${x.name} ${x.message} ${x.stack ?? ""} ${String(x.cause ?? "")}` : typeof x === "string" ? x : JSON.stringify(x));
  return { error: espias[3], lineas: () => espias.flatMap((e) => e.mock.calls.map((args) => args.map(texto).join(" "))) };
}

/** Deja los reintentos en temporizadores simulados; se llama antes de crear la cuenta */
const simularTemporizadores = () => {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
  vi.setSystemTime(Date.parse(T0));
};
const avanzar = async (ms: number) => {
  await vi.advanceTimersByTimeAsync(ms);
  await asentar();
};

describe("tarea 82 · aviso de conversión al embudo", () => {
  it("C1 · crear cuenta con l avisa cuenta_creada con el token tal cual", async () => {
    const w = await crearMundo();
    const { orgId } = await w.registrar({ l: TOKEN });
    await esperarAvisos(1);

    expect(avisos).toHaveLength(1);
    expect(avisos[0].metodo).toBe("POST");
    expect(avisos[0].url).toBe(AVISO);
    expect(avisos[0].cabeceras.get("content-type")).toBe("application/json");
    expect(cuerpos()[0]).toEqual({ saas: "escritura", evento: "cuenta_creada", idExterno: orgId, email: EMAIL, token: TOKEN, privacidadAceptadaEn: T0 });
  });

  it("C2 · sin l no hay ningún aviso", async () => {
    const w = await crearMundo();
    const { orgId } = await w.registrar();
    await w.pagar(orgId, "pago-1");
    expect((await w.sub(orgId)).estado).toBe("activa");
    await w.cerrarCancelacion(orgId);
    expect(await w.sub(orgId)).toMatchObject({ estado: "suspendida", suspendidaPor: "cancelacion" });
    await asentar();
    expect(avisos).toHaveLength(0);

    // gemelo de presencia: en el mismo mundo, una cuenta con `l` sí avisa
    const otra = await w.registrar({ l: TOKEN, email: "beto@prueba.test", orgName: "Otra Prueba" });
    await esperarAvisos(1);
    expect(cuerpos().map((c) => c.idExterno)).toEqual([otra.orgId]);
  });

  it("C3 · l de más de 2 048 caracteres no se guarda ni avisa", async () => {
    const largo = "x".repeat(2049);
    const justo = `tok.${"y".repeat(2044)}`;
    expect(justo).toHaveLength(2048);
    const w = await crearMundo();
    const a = await w.registrar({ l: largo });
    const b = await w.registrar({ l: justo, email: "beto@prueba.test", orgName: "Otra Prueba" });
    await esperarAvisos(1);

    expect(avisos).toHaveLength(1);
    expect(cuerpos()[0].idExterno).toBe(b.orgId);
    expect(cuerpos()[0].token === justo).toBe(true);
    // la primera empresa no guarda el token (ni recortado); la segunda lo guarda entero
    expect(JSON.stringify(await w.empresa(a.orgId))).not.toContain("x".repeat(100));
    expect(JSON.stringify(await w.empresa(b.orgId))).toContain(justo);
  });

  it("C5 · el alta con Google conserva l", async () => {
    vi.stubEnv("GOOGLE_CLIENT_ID", "cliente-prueba");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "secreto-prueba");

    async function altaConGoogle(consulta: string, email: string) {
      const w = await crearMundo();
      const ini = await w.llamar("GET", `auth/google${consulta}`);
      expect(ini.status).toBe(302);
      const url = new URL(ini.headers.get("location")!);
      claims = { iss: "https://accounts.google.com", aud: "cliente-prueba", exp: Math.floor(Date.now() / 1000) + 3600, nonce: url.searchParams.get("nonce"), email, email_verified: true, sub: "sub-1", name: "Ana Prueba" };
      const cookies = (res: Response) => res.headers.getSetCookie().map((c) => c.split(";")[0]).filter((c) => !c.endsWith("="));
      const vuelta = await w.llamar("GET", `auth/google/vuelta?code=codigo-prueba&state=${encodeURIComponent(url.searchParams.get("state")!)}`, { cookie: cookies(ini)[0] });
      expect(vuelta.headers.get("location"), "la vuelta deja el alta pendiente").toContain("/acceso/google");
      const res = await w.llamar("POST", "auth/google/cuenta", { cookie: cookies(vuelta)[0], body: { orgName: "Empresa Prueba", aceptaTerminos: true } });
      expect(res.status).toBe(201);
      return ((await res.json()) as { org: { id: string } }).org.id;
    }

    await altaConGoogle("", "sin-l@prueba.test");
    await asentar();
    expect(avisos, "sin l no se avisa").toHaveLength(0);

    const orgId = await altaConGoogle(`?l=${TOKEN}`, EMAIL);
    await esperarAvisos(1);
    expect(avisos).toHaveLength(1);
    expect(cuerpos()[0]).toEqual({ saas: "escritura", evento: "cuenta_creada", idExterno: orgId, email: EMAIL, token: TOKEN, privacidadAceptadaEn: T0 });
  });

  it("C6 · firma HMAC de t y cuerpo", async () => {
    const w = await crearMundo();
    await w.registrar({ l: TOKEN });
    await esperarAvisos(1);

    const hex = createHmac("sha256", SECRETO).update(`1799582400.${avisos[0].crudo}`).digest("hex");
    expect(avisos[0].cabeceras.get("X-Iapro-Firma")).toBe(`t=1799582400,v1=${hex}`);
  });

  it("C7 · solo el primer pago que calza avisa plan_contratado", async () => {
    vi.stubEnv("CAPABASE_PLAN_PRUEBA", "estudio");
    const w = await crearMundo();
    const { orgId } = await w.registrar({ l: TOKEN });
    await esperarAvisos(1);
    // en prueba con `estudio` y con `profesional` pedido: el aviso lleva el plan pagado, no el de la prueba
    await w.fijarSub(orgId, { planProximo: "profesional" });

    vi.setSystemTime(Date.parse("2027-01-12T15:00:00.000Z"));
    await w.pagar(orgId, "pago-ajeno", { suscripcionExterna: "sus-ajena" });
    expect((await w.sub(orgId)).estado, "el pago que no calza no cambia la cuenta").toBe("prueba");
    await asentar();
    expect(delEvento("plan_contratado")).toHaveLength(0);

    await w.pagar(orgId, "pago-1");
    await esperarAvisos(2);
    expect(delEvento("plan_contratado")).toEqual([{ saas: "escritura", evento: "plan_contratado", plan: "profesional", idExterno: orgId, email: EMAIL, token: TOKEN, privacidadAceptadaEn: T0 }]);

    vi.setSystemTime(Date.parse("2027-02-12T15:00:00.000Z"));
    await w.pagar(orgId, "pago-2", { fecha: "2027-02-12", periodo: "2027-02" });
    await asentar();
    expect((await w.sub(orgId)).estado).toBe("activa");
    expect(delEvento("plan_contratado")).toHaveLength(1);
    expect(avisos).toHaveLength(2);
  });

  it("C8 · solo el cierre de la cancelación avisa cuenta_cancelada", async () => {
    /** Cuenta con `l`, ya activa, con sus dos avisos (alta y primer pago) enviados */
    async function activa() {
      avisos = [];
      vi.setSystemTime(Date.parse(T0));
      const w = await crearMundo();
      const c = await w.registrar({ l: TOKEN });
      await esperarAvisos(1);
      await w.pagar(c.orgId, "pago-1");
      await esperarAvisos(2);
      return { w, ...c };
    }

    const pedida = await activa();
    expect((await pedida.w.llamar("POST", "account/cancel", { cookie: pedida.cookie })).status).toBe(200);
    await asentar();
    expect(delEvento("cuenta_cancelada")).toHaveLength(0);
    expect(avisos).toHaveLength(2);

    const baja = await activa();
    expect((await baja.w.llamar("DELETE", "org", { cookie: baja.cookie, body: { confirmacion: "Empresa Prueba" } })).status).toBe(200);
    await asentar();
    expect(delEvento("cuenta_cancelada")).toHaveLength(0);
    expect(avisos).toHaveLength(2);

    const vencida = await activa();
    vi.setSystemTime(Date.parse("2027-03-01T12:00:00.000Z"));
    await vencida.w.cerrarCancelacion(vencida.orgId);
    expect(await vencida.w.sub(vencida.orgId)).toMatchObject({ estado: "suspendida", suspendidaPor: "cancelacion" });
    await esperarAvisos(3);
    expect(avisos).toHaveLength(3);
    expect(delEvento("cuenta_cancelada")).toEqual([{ saas: "escritura", evento: "cuenta_cancelada", idExterno: vencida.orgId, email: EMAIL, token: TOKEN, privacidadAceptadaEn: T0 }]);
  });

  it("C9 · sin términos en el pack no se avisa", async () => {
    const w = await crearMundo({ conTerminos: false });
    const { orgId } = await w.registrar({ l: TOKEN });
    await w.pagar(orgId, "pago-1");
    await w.cerrarCancelacion(orgId);
    expect(await w.sub(orgId)).toMatchObject({ estado: "suspendida", suspendidaPor: "cancelacion" });
    await asentar();
    expect(avisos).toHaveLength(0);

    // gemelo de presencia: el mismo recorrido de alta, con términos en el pack, sí avisa
    const conTerminos = await crearMundo();
    await conTerminos.registrar({ l: TOKEN });
    await esperarAvisos(1);
    expect(delEvento("cuenta_creada")).toHaveLength(1);
  });

  it("C10 · 5xx reintenta dos veces y deja log", async () => {
    embudo = () => new Response(`no disponible ${EMAIL} ${TOKEN}`, { status: 503 });
    const log = espiarLog();
    simularTemporizadores();
    const w = await crearMundo();
    await w.registrar({ l: TOKEN });
    await asentar();
    expect(avisos, "primer intento").toHaveLength(1);

    await avanzar(999);
    expect(avisos, "no reintenta antes de 1 000 ms").toHaveLength(1);
    await avanzar(1);
    expect(avisos, "primer reintento").toHaveLength(2);
    await avanzar(60_000);
    await avanzar(60_000);
    expect(avisos, "1 intento + 2 reintentos").toHaveLength(3);

    const lineas = log.lineas();
    expect(lineas.filter((l) => l.includes("503") && l.includes("cuenta_creada"))).toHaveLength(1);
    for (const prohibido of [EMAIL, TOKEN, SECRETO]) expect(lineas.filter((l) => l.includes(prohibido)), prohibido).toEqual([]);
  });

  it("C11 · error de red reintenta", async () => {
    embudo = (n) => {
      if (n === 1) throw new TypeError("fetch failed");
      return new Response("{}", { status: 200 });
    };
    const log = espiarLog();
    simularTemporizadores();
    const w = await crearMundo();
    await w.registrar({ l: TOKEN });
    await asentar();
    await avanzar(60_000);
    await avanzar(60_000);

    expect(avisos).toHaveLength(2);
    expect(log.error).not.toHaveBeenCalled();
  });

  it("C12 · 4xx no reintenta", async () => {
    const log = espiarLog();
    simularTemporizadores();
    for (const status of [400, 401, 422]) {
      avisos = [];
      log.error.mockClear();
      embudo = () => new Response(`rechazado ${EMAIL} ${TOKEN}`, { status });
      const w = await crearMundo();
      await w.registrar({ l: TOKEN });
      await asentar();
      await avanzar(60_000);
      await avanzar(60_000);

      expect(avisos, `llamadas con ${status}`).toHaveLength(1);
      const lineas = log.lineas();
      expect(lineas.filter((l) => new RegExp(`\\b${status}\\b`).test(l)), `log del ${status}`).toHaveLength(1);
      for (const prohibido of [EMAIL, TOKEN, SECRETO]) expect(lineas.filter((l) => l.includes(prohibido)), prohibido).toEqual([]);
    }
  });

  it("C13 · un embudo caído no rompe el alta ni el pago", async () => {
    /** Cada llamada queda pendiente hasta que la prueba la hace fallar */
    const fallar: Array<() => void> = [];
    let caido = false;
    embudo = () =>
      new Promise<Response>((_ok, no) => {
        if (caido) no(new TypeError("fetch failed"));
        else fallar.push(() => no(new TypeError("fetch failed")));
      });
    espiarLog();
    simularTemporizadores();
    const w = await crearMundo();

    // si el alta o el pago esperaran al embudo, estas promesas no resolverían y el caso vencería por tiempo
    const { orgId, cookie } = await w.registrar({ l: TOKEN });
    expect(cookie).toMatch(/=.+/);
    await asentar();
    expect(avisos, "el alta intenta avisar").toHaveLength(1);

    await w.pagar(orgId, "pago-1");
    expect((await w.sub(orgId)).estado).toBe("activa");
    const delPago = (await w.store.paraEmpresa(orgId).collection<Fila>("avisos").find()).filter((a) => a.evento === "pago_recibido");
    expect(delPago.length).toBeGreaterThan(0);
    await asentar();
    expect(delEvento("plan_contratado").length, "el pago intenta avisar").toBeGreaterThan(0);

    caido = true;
    for (const f of fallar) f();
    await asentar();
    for (let i = 0; i < 4; i++) await avanzar(60_000);
  });

  it("C14 · sin variables no se envía nada", async () => {
    async function recorrido() {
      vi.setSystemTime(Date.parse(T0));
      const w = await crearMundo();
      const { orgId } = await w.registrar({ l: TOKEN });
      await asentar();
      await w.pagar(orgId, "pago-1");
      expect((await w.sub(orgId)).estado).toBe("activa");
      await w.cerrarCancelacion(orgId);
      expect(await w.sub(orgId)).toMatchObject({ estado: "suspendida", suspendidaPor: "cancelacion" });
      await asentar();
    }

    for (const [falta, valor] of [["EMBUDO_URL", BASE], ["CONVERSION_HMAC_SECRET", SECRETO], ["EMBUDO_SAAS", "escritura"]]) {
      vi.stubEnv(falta, undefined);
      await recorrido();
      expect(avisos, `sin ${falta}`).toHaveLength(0);
      vi.stubEnv(falta, valor);
    }

    // gemelo de presencia: con las tres, el mismo recorrido manda los tres eventos
    await recorrido();
    await esperarAvisos(3);
    expect(cuerpos().map((c) => c.evento).sort()).toEqual(["cuenta_cancelada", "cuenta_creada", "plan_contratado"]);
  });
});
