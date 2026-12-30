import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { cobroManual } from "../src/cobro/manual";
import { lemonSqueezyFromEnv } from "../src/cobro/lemonsqueezy";
import type { ProveedorCobro } from "../src/cobro/proveedor";
import type { IntentoCobro, Pack, Suscripcion } from "../src/types";
import { hashPassword } from "../src/auth/auth";

/** #90 · La baja de la empresa cancela primero en la pasarela (RF-24). Sin red; datos inventados */

const TEXTO_502 = "No pudimos cancelar tu suscripción, así que no dimos de baja la cuenta. Vuelve a intentar en unos minutos.";
const TEXTO_409 = "Tu suscripción necesita una revisión antes de la baja. Escríbenos para completarla.";
const NOMBRE = "Empresa Prueba";
const CREADO = "2026-12-01T12:00:00.000Z";

const pack: Pack = {
  id: "baja",
  name: "Pack de baja",
  branding: { productName: "Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  catalogs: [],
  templates: [
    {
      id: "resumen",
      name: "Resumen",
      description: "Resumen de prueba",
      category: "Resúmenes",
      mode: "dynamic",
      review: "optional",
      sections: ["Contexto"],
      deliveryPath: (_d, ctx) => `Entregas/${ctx.job.name}`,
    },
  ],
};

/** «Pasarela doble»: un `ProveedorCobro` con las tres llamadas espiadas */
function pasarelaDoble() {
  return {
    id: "mercadopago",
    iniciar: vi.fn<ProveedorCobro["iniciar"]>(async () => ({ tipo: "instrucciones", texto: "Instrucciones de prueba" })),
    cambiarPlan: vi.fn<ProveedorCobro["cambiarPlan"]>(async () => undefined),
    cancelar: vi.fn<ProveedorCobro["cancelar"]>(async () => undefined),
    reanudar: vi.fn<ProveedorCobro["reanudar"]>(async () => undefined),
    procesarNotificacion: vi.fn<ProveedorCobro["procesarNotificacion"]>(async () => []),
    sincronizar: vi.fn<ProveedorCobro["sincronizar"]>(async () => []),
    anular: vi.fn<NonNullable<ProveedorCobro["anular"]>>(async () => undefined),
  };
}

const carpetas: string[] = [];

afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

/** La empresa E: admin, editora, un trabajo creado y un archivo bajo `orgs/<E>/`, y la suscripción que pida el caso */
async function armarE(cobro: ProveedorCobro, sus: Partial<Suscripcion>) {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "baja-"));
  carpetas.push(tmp);
  const store = new MemoryStore();
  const storage = new LocalStorage(path.join(tmp, "files"));
  const correo = { proveedor: "consola" as const, enviar: async () => undefined };
  const app = new Capabase({ pack, dataDir: tmp, store, storage, gateway: new LocalGateway(), secret: "s-baja", correo, cobro, demo: false });
  await app.whenReady();
  const h = createHandlers(app);

  const llamar = (metodo: "GET" | "POST" | "DELETE", ruta: string, o: { cookie?: string; body?: unknown } = {}) => {
    const headers: Record<string, string> = {};
    if (o.cookie) headers.cookie = o.cookie;
    if (o.body !== undefined) headers["Content-Type"] = "application/json";
    const req = new Request(`http://localhost/api/${ruta}`, { method: metodo, headers, body: o.body !== undefined ? JSON.stringify(o.body) : undefined });
    return h[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
  };
  const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

  const reg = await llamar("POST", "auth/register", { body: { orgName: NOMBRE, name: "Admin Prueba", email: "admin@prueba.test", password: "secreta123" } });
  expect(reg.status).toBe(201);
  const oid = (await reg.json()).org.id as string;
  const cookie = cookieDe(reg);
  await store.collection<any>("users").insert({ id: "usr_editora", orgId: oid, email: "editora@prueba.test", name: "Editora Prueba", role: "editor", passwordHash: await hashPassword("secreta456"), createdAt: CREADO } as never);
  const entrada = await llamar("POST", "auth/login", { body: { email: "editora@prueba.test", password: "secreta456" } });
  expect(entrada.status).toBe(200);
  const cookieEditora = cookieDe(entrada);

  const { session } = await app.login("admin@prueba.test", "secreta123");
  const job = await app.createJob(session, { templateId: "resumen", name: "Trabajo de E" });
  const archivo = `orgs/${oid}/nota-prueba.txt`;
  await storage.put(archivo, Buffer.from("Texto inventado."));

  const subs = store.paraEmpresa(oid).collection<any>("suscripciones");
  const lista = await subs.find();
  expect(lista, "la suscripción de la empresa").toHaveLength(1);
  await subs.update(lista[0].id, (x) => {
    Object.assign(x, sus);
  });

  const jobs = () => store.paraEmpresa(oid).collection<any>("jobs").find();
  const org = () => store.collection<any>("orgs").get(oid);
  const personas = () => store.collection<any>("users").find({ orgId: oid });
  const suscripcion = async () => JSON.stringify(await subs.find());
  const antes = { suscripcion: await suscripcion(), jobStatus: (await jobs()).find((j) => j.id === job.id)?.status };
  expect(antes.jobStatus).toBeTruthy();

  const baja = (o: { cookie?: string; confirmacion?: string } = {}) =>
    llamar("DELETE", "org", { cookie: o.cookie ?? cookie, body: { confirmacion: o.confirmacion ?? NOMBRE } });

  const eIntacta = async (res: Response) => {
    expect(await org(), "orgs tiene E").toBeTruthy();
    expect(await personas(), "users tiene sus dos personas").toHaveLength(2);
    expect((await llamar("GET", "auth/me", { cookie })).status).toBe(200);
    expect((await jobs()).find((j) => j.id === job.id)?.status).toBe(antes.jobStatus);
    expect(await storage.exists(archivo)).toBe(true);
    expect(await suscripcion()).toBe(antes.suscripcion);
    expect(res.headers.get("set-cookie")).toBeNull();
  };

  return { app, store, storage, oid, jobId: job.id, subs, cookie, cookieEditora, llamar, baja, org, personas, jobs, eIntacta };
}

const intento = (id: string, proveedor = "mercadopago", marcas: Partial<IntentoCobro> = {}): IntentoCobro => ({
  suscripcionExterna: id,
  planId: "profesional",
  monto: "49000",
  proveedor,
  creado: CREADO,
  ...marcas,
});

const pagada: Partial<Suscripcion> = { estado: "activa", proveedor: "mercadopago", suscripcionExterna: "pre_pagada_1" };

const conIntentos = (): Partial<Suscripcion> => ({
  ...pagada,
  intentos: [
    intento("pre_int_a"),
    intento("pre_int_b"),
    intento("pre_int_c", "mercadopago", { anulado: true }),
    intento("pre_pagada_1", "mercadopago", { pagado: true }),
  ],
});

const anuladas = (doble: ReturnType<typeof pasarelaDoble>) => doble.anular.mock.calls.map((c) => c[0]).sort();

describe("#90 · la baja cancela en la pasarela", () => {
  it("C1 · la baja anula la suscripción pagada antes del primer borrado", async () => {
    const doble = pasarelaDoble();
    const m = await armarE(doble, pagada);
    let foto: { org: boolean; personas: number; job: boolean } | undefined;
    doble.anular.mockImplementation(async () => {
      foto = { org: !!(await m.org()), personas: (await m.personas()).length, job: (await m.jobs()).some((j) => j.id === m.jobId) };
    });

    const res = await m.baja();

    expect(doble.anular.mock.calls).toEqual([["pre_pagada_1"]]);
    expect(foto).toEqual({ org: true, personas: 2, job: true });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(await m.org()).toBeFalsy();
    expect(await m.subs.find()).toEqual([]);
  });

  it("C2 · la baja anula cada intento sin pagar", async () => {
    const doble = pasarelaDoble();
    const m = await armarE(doble, conIntentos());

    const res = await m.baja();

    expect(anuladas(doble)).toEqual(["pre_int_a", "pre_int_b", "pre_pagada_1"]);
    expect(anuladas(doble)).not.toContain("pre_int_c");
    expect(res.status).toBe(200);
  });

  it("C3 · si la pasarela falla no se borra nada y el reintento termina", async () => {
    const consola = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const doble = pasarelaDoble();
    const m = await armarE(doble, conIntentos());
    doble.anular.mockImplementation(async (id) => {
      if (id === "pre_int_a") throw new Error("ECONNRESET pasarela-prueba");
    });

    const primera = await m.baja();

    expect(primera.status).toBe(502);
    const cuerpo = await primera.text();
    expect(JSON.parse(cuerpo).error).toBe(TEXTO_502);
    expect(cuerpo).not.toContain("ECONNRESET");
    expect(consola).toHaveBeenCalled();
    await m.eIntacta(primera);
    const [sus] = await m.subs.find();
    expect(sus.intentos.filter((i: IntentoCobro) => i.anulado).map((i: IntentoCobro) => i.suscripcionExterna)).toEqual(["pre_int_c"]);

    doble.anular.mockImplementation(async () => undefined);
    const segunda = await m.baja();
    expect(segunda.status).toBe(200);
    expect(await m.org()).toBeFalsy();
  });

  it("C4 · sin nada que cancelar no se llama a la pasarela", async () => {
    const casos: Array<[string, Partial<Suscripcion>]> = [
      ["(a) prueba sin suscripción externa ni intentos", { estado: "prueba" }],
      ["(b) cobro manual", { estado: "activa", proveedor: "manual" }],
      ["(c) ya cancelada en la pasarela", { ...pagada, suscripcionExternaCancelada: "pre_pagada_1" }],
    ];
    for (const [caso, sus] of casos) {
      const doble = pasarelaDoble();
      const m = await armarE(doble, sus);
      const res = await m.baja();
      expect(doble.anular, caso).not.toHaveBeenCalled();
      expect(doble.cancelar, caso).not.toHaveBeenCalled();
      expect(doble.iniciar, caso).not.toHaveBeenCalled();
      expect(res.status, caso).toBe(200);
      expect(await m.org(), caso).toBeFalsy();
    }
    // gemelo de presencia: el mismo armado con una suscripción viva sí llama a la pasarela
    const doble = pasarelaDoble();
    const m = await armarE(doble, pagada);
    await m.baja();
    expect(doble.anular.mock.calls).toEqual([["pre_pagada_1"]]);
  });

  it("C5 · con cancelación pendiente o cuenta suspendida también se anula", async () => {
    const casos: Array<[string, Partial<Suscripcion>]> = [
      ["(a) activa con cancelarAlFinal", { ...pagada, cancelarAlFinal: true }],
      ["(b) suspendida por impago", { ...pagada, estado: "suspendida", suspendidaPor: "impago" }],
      ["(c) suspendida por el operador", { ...pagada, estado: "suspendida", suspendidaPor: "operador" }],
    ];
    for (const [caso, sus] of casos) {
      const doble = pasarelaDoble();
      const m = await armarE(doble, sus);
      const res = await m.baja();
      expect(doble.anular.mock.calls, caso).toEqual([["pre_pagada_1"]]);
      expect(res.status, caso).toBe(200);
    }
  });

  it("C6 · sin anular, Lemon Squeezy cancela la suscripción pagada", async () => {
    vi.stubEnv("LEMONSQUEEZY_API_KEY", "ls_clave_prueba");
    vi.stubEnv("LEMONSQUEEZY_STORE_ID", "1234");
    vi.stubEnv("LEMONSQUEEZY_WEBHOOK_SECRET", "secreto_prueba");
    vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
    const peticiones: Array<{ metodo: string; url: string }> = [];
    vi.stubGlobal("fetch", async (url: string | URL, init?: RequestInit) => {
      peticiones.push({ metodo: init?.method ?? "GET", url: String(url) });
      return new Response("{}", { status: 200 });
    });
    const ls = lemonSqueezyFromEnv(process.env);
    expect(ls).not.toBeNull();
    const m = await armarE(ls!, {
      estado: "activa",
      proveedor: "lemonsqueezy",
      suscripcionExterna: "sub_1",
      intentos: [{ ...intento("lsi_prueba_1", "lemonsqueezy"), planId: "estudio", monto: "49.00" }],
    });
    peticiones.length = 0;

    const res = await m.baja();

    expect(peticiones).toHaveLength(1);
    expect(peticiones[0].metodo).toBe("DELETE");
    expect(peticiones[0].url.endsWith("/v1/subscriptions/sub_1")).toBe(true);
    expect(res.status).toBe(200);
    expect(await m.org()).toBeFalsy();
  });

  it("C7 · una suscripción de una pasarela que no está configurada responde 409", async () => {
    const dobleA = pasarelaDoble();
    const dobleB = pasarelaDoble();
    const casos: Array<[string, ProveedorCobro, Partial<Suscripcion>, ReturnType<typeof pasarelaDoble> | null]> = [
      ["(a) pagada de otra pasarela", dobleA, { estado: "activa", proveedor: "flow", suscripcionExterna: "sus_flow_1" }, dobleA],
      ["(b) intento pendiente de otra pasarela", dobleB, { estado: "prueba", intentos: [intento("sus_flow_2", "flow")] }, dobleB],
      ["(c) elegida manual con suscripción de pasarela", cobroManual({}), pagada, null],
    ];
    for (const [caso, cobro, sus, doble] of casos) {
      const m = await armarE(cobro, sus);
      const res = await m.baja();
      expect(res.status, caso).toBe(409);
      expect((await res.json()).error, caso).toBe(TEXTO_409);
      if (doble) {
        expect(doble.anular, caso).not.toHaveBeenCalled();
        expect(doble.cancelar, caso).not.toHaveBeenCalled();
        expect(doble.iniciar, caso).not.toHaveBeenCalled();
      }
      await m.eIntacta(res);
    }
  });

  it("C8 · nombre equivocado o rol sin permiso no llaman a la pasarela", async () => {
    const doble = pasarelaDoble();
    const m = await armarE(doble, pagada);

    const mal = await m.baja({ confirmacion: "empresa prueba" });
    expect(mal.status).toBe(400);
    expect((await mal.json()).code).toBe("confirmacion_incorrecta");
    expect(doble.anular).not.toHaveBeenCalled();
    await m.eIntacta(mal);

    const editora = await m.baja({ cookie: m.cookieEditora });
    expect(editora.status).toBe(403);
    expect(await editora.json()).toEqual({ error: "Tu rol no permite esta acción" });
    expect(doble.anular).not.toHaveBeenCalled();
    await m.eIntacta(editora);

    // gemelo de presencia: con el admin y el nombre exacto, la pasarela sí recibe la anulación
    expect((await m.baja()).status).toBe(200);
    expect(doble.anular.mock.calls).toEqual([["pre_pagada_1"]]);
  });
});
