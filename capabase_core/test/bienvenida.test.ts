/**
 * RF-31 · estado de bienvenida: `GET onboarding`, `POST onboarding/skip` y `POST onboarding/hide`, y las funciones
 * `tieneTrabajoGenerado` y `marcarPasosHechos` de `bienvenida/estado.ts`. Datos inventados; la base es un MemoryStore,
 * el correo un doble de `Correo.enviar` y nunca hay red. C17 (matriz de aislamiento) y C19 (suite completa) se miden con
 * comandos (ver 02-pruebas.md).
 *
 * `bienvenida/estado.ts` lo crea esta tarea: se importa al usarlo, así cada caso falla por su propia aserción.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import type { Pack } from "../src/types";

const T = Date.parse("2026-12-01T12:00:00.000Z");
const TERMINO = "Tu sesión terminó. Vuelve a entrar.";
const SIN_ROL = "Tu rol no permite esta acción";
const NO_OMITIBLE = "Este paso no se puede omitir";
const POR_OMISION = "Mi organización";

const CUERPO_C1 = {
  pasos: [
    { id: "empresa", hecho: true, omitible: false },
    { id: "equipo", hecho: false, omitible: true },
    { id: "primer_trabajo", hecho: false, omitible: false },
    { id: "listo", hecho: false, omitible: false },
  ],
  oculta: false,
};

const pack: Pack = {
  id: "demo",
  name: "Demo",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
  documentTypes: [],
  fields: [],
  templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
};

type Handlers = ReturnType<typeof createHandlers>;
type Ent = { id: string } & Record<string, any>;

const RUTA_ESTADO = fileURLToPath(new URL("../src/bienvenida/estado", import.meta.url));
interface ModuloEstado {
  tieneTrabajoGenerado: (store: unknown, orgId: string) => Promise<boolean>;
  marcarPasosHechos: (store: unknown, orgId: string) => Promise<unknown>;
}
const cargarEstado = async () => (await import(/* @vite-ignore */ RUTA_ESTADO)) as ModuloEstado;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const esperaReal = (ms: number) => new Promise((r) => setTimeout(r, ms));

const dirs: string[] = [];

async function mundo() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "bienvenida-"));
  dirs.push(tmp);
  const correo = { proveedor: "consola" as const, enviar: async () => undefined };
  const store = new MemoryStore();
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "f")), gateway: new LocalGateway(), secret: "s", correo } as never);
  await app.whenReady();
  const h = createHandlers(app);

  const registrar = async (orgName: string, name: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name, email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    return { cookie: cookieDe(res), uid: j.user.id as string, oid: j.org.id as string };
  };
  const agregar = async (oid: string, id: string, email: string, role: string) => {
    await store.collection<Ent>("users").insert({ id, orgId: oid, email, name: email.split("@")[0], role, passwordHash: await hashPassword("secreta456"), createdAt: new Date(T).toISOString() } as never);
    const res = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta456" } });
    expect(res.status).toBe(200);
    return cookieDe(res);
  };
  const org = (oid: string) => store.collection<Ent>("orgs").get(oid);
  const fijarOrg = (oid: string, cambios: Record<string, unknown>) => store.collection<Ent>("orgs").update(oid, (o) => void Object.assign(o, cambios));
  const trabajo = (oid: string, id: string, status: string, outputs: unknown[]) =>
    store.paraEmpresa(oid).collection<Ent>("jobs").insert({ id, orgId: oid, createdBy: "u_x", name: "Trabajo Prueba", templateId: "t", status, outputs, files: [], createdAt: new Date(T).toISOString(), updatedAt: new Date(T).toISOString() } as never);
  const get = async (cookie: string) => {
    const res = await llamar(h, "GET", "onboarding", { cookie });
    return { status: res.status, body: await res.json() };
  };
  const post = async (ruta: string, cookie: string | undefined, body?: unknown) => {
    const res = await llamar(h, "POST", ruta, { cookie, body: body ?? {} });
    return { status: res.status, body: await res.json() };
  };
  return { app, h, store, registrar, agregar, org, fijarOrg, trabajo, get, post };
}
type Mundo = Awaited<ReturnType<typeof mundo>>;

/** Ana y su empresa «Empresa Prueba»: la empresa de C1 */
async function empresaC1(m: Mundo) {
  return m.registrar("Empresa Prueba", "Ana Prueba", "ana@prueba.test");
}
const hechos = (cuerpo: { pasos: Array<{ hecho: boolean }> }) => cuerpo.pasos.map((p) => p.hecho);
const paso = (cuerpo: { pasos: Array<{ id: string; hecho: boolean }> }, id: string) => cuerpo.pasos.find((p) => p.id === id)!;

/** Cuenta las escrituras al registro de `orgs` (insert, update, remove) */
function contarEscriturasOrgs(store: MemoryStore) {
  const cuenta = { n: 0 };
  const real = store.collection.bind(store);
  vi.spyOn(store, "collection").mockImplementation(((nombre: string) => {
    const c = real(nombre);
    if (nombre !== "orgs") return c;
    return new Proxy(c as object, {
      get(t, k, r) {
        const v = Reflect.get(t, k, r);
        if (typeof v !== "function") return v;
        if (k === "update" || k === "insert" || k === "remove") {
          return (...a: unknown[]) => {
            cuenta.n += 1;
            return (v as (...x: unknown[]) => unknown).apply(t, a);
          };
        }
        return (v as (...x: unknown[]) => unknown).bind(t);
      },
    });
  }) as never);
  return cuenta;
}

beforeEach(() => {
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T);
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-31 · estado de bienvenida", () => {
  it("C1 · empresa nueva: solo el paso empresa está hecho", async () => {
    const m = await mundo();
    const A = await empresaC1(m);
    const r = await m.get(A.cookie);
    expect(r.status).toBe(200);
    expect(r.body).toEqual(CUERPO_C1);
    expect(Object.hasOwn((await m.org(A.oid))!, "bienvenida")).toBe(false);
  });

  it("C2 · el nombre por omisión no cuenta como definido", async () => {
    const m = await mundo();
    const A = await m.registrar("   ", "Ana Prueba", "ana@prueba.test");
    expect((await m.org(A.oid))!.name).toBe(POR_OMISION);
    const antes = await m.get(A.cookie);
    expect(antes.status).toBe(200);
    expect(paso(antes.body, "empresa").hecho).toBe(false);
    const p = await llamar(m.h, "PATCH", "settings", { cookie: A.cookie, body: { orgName: "Empresa Prueba" } });
    expect(p.status).toBe(200);
    const despues = await m.get(A.cookie);
    expect(paso(despues.body, "empresa").hecho).toBe(true);
  });

  it("C3 · una invitación, aunque se anule, completa el paso equipo", async () => {
    const m = await mundo();
    const A = await empresaC1(m);
    const inv = await llamar(m.h, "POST", "team", { cookie: A.cookie, body: { email: "persona@prueba.test", role: "lector" } });
    expect(inv.status).toBe(201);
    const { id } = await inv.json();
    const g1 = await m.get(A.cookie);
    expect(g1.status).toBe(200);
    expect(paso(g1.body, "equipo").hecho).toBe(true);
    expect(paso(g1.body, "listo").hecho).toBe(false);
    expect((await llamar(m.h, "DELETE", `team/invitations/${id}`, { cookie: A.cookie })).status).toBe(200);
    const g2 = await m.get(A.cookie);
    expect(paso(g2.body, "equipo").hecho).toBe(true);
    expect(paso(g2.body, "listo").hecho).toBe(false);
    expect(Object.hasOwn((await m.org(A.oid))!, "bienvenida")).toBe(false);
  });

  it("C4 · otra persona en la empresa completa el paso equipo", async () => {
    const m = await mundo();
    const A = await empresaC1(m);
    const sola = await m.get(A.cookie);
    expect(sola.status).toBe(200);
    expect(paso(sola.body, "equipo").hecho).toBe(false); // gemelo de presencia: sin la persona, no
    await m.agregar(A.oid, "usr_editor_a", "beto@prueba.test", "editor");
    const r = await m.get(A.cookie);
    expect(r.status).toBe(200);
    expect(paso(r.body, "equipo").hecho).toBe(true);
  });

  it("C5 · un trabajo con documentos, en cualquier estado, es trabajo generado", async () => {
    const m = await mundo();
    const A = await empresaC1(m);
    const { tieneTrabajoGenerado } = await cargarEstado();
    const salida = [{ id: "out_1", templateId: "t" }];
    const casos: Array<[string, string, unknown[], boolean]> = [
      ["a", "borrador", [], false],
      ["b", "error_generacion", [], false],
      ["c", "generada", salida, true],
      ["d", "pendiente_revision", salida, true],
      ["e", "documentos_cargados", salida, true],
    ];
    for (const [letra, status, outputs, esperado] of casos) {
      await m.trabajo(A.oid, `job_${letra}`, status, outputs);
      const r = await m.get(A.cookie);
      expect(r.status, letra).toBe(200);
      expect(paso(r.body, "primer_trabajo").hecho, `GET ${letra}`).toBe(esperado);
      expect(await tieneTrabajoGenerado(m.store, A.oid), `función ${letra}`).toBe(esperado);
      await m.store.paraEmpresa(A.oid).collection<Ent>("jobs").remove(`job_${letra}`);
    }
  });

  it("C6 · las marcas sostienen los pasos sin datos", async () => {
    const m = await mundo();
    const A = await empresaC1(m);
    await m.fijarOrg(A.oid, { bienvenida: { equipoHecho: true, primerTrabajoHecho: true } });
    const { tieneTrabajoGenerado } = await cargarEstado();
    const r = await m.get(A.cookie);
    expect(r.status).toBe(200);
    expect(hechos(r.body)).toEqual([true, true, true, true]);
    expect(r.body.oculta).toBe(false);
    expect(await tieneTrabajoGenerado(m.store, A.oid)).toBe(true);
  });

  it("C7 · la marca se escribe una vez y conserva lo demás", async () => {
    const m = await mundo();
    const A = await empresaC1(m);
    const inv = await llamar(m.h, "POST", "team", { cookie: A.cookie, body: { email: "persona@prueba.test", role: "lector" } });
    expect(inv.status).toBe(201);
    const { id } = await inv.json();
    expect((await llamar(m.h, "DELETE", `team/invitations/${id}`, { cookie: A.cookie })).status).toBe(200);
    await m.trabajo(A.oid, "job_a", "pendiente_revision", [{ id: "out_1", templateId: "t" }]);
    await m.fijarOrg(A.oid, { bienvenida: { oculta: true } });
    const { marcarPasosHechos } = await cargarEstado();
    await marcarPasosHechos(m.store, A.oid);
    expect((await m.org(A.oid))!.bienvenida).toEqual({ oculta: true, equipoHecho: true, primerTrabajoHecho: true });
    const escrituras = contarEscriturasOrgs(m.store);
    await marcarPasosHechos(m.store, A.oid);
    expect((await m.org(A.oid))!.bienvenida).toEqual({ oculta: true, equipoHecho: true, primerTrabajoHecho: true });
    expect(escrituras.n).toBe(0); // la segunda vez no hay nada que marcar: no escribe
  });

  it("C8 · sin datos no se marca y omitir no es una marca", async () => {
    const m = await mundo();
    const A = await empresaC1(m);
    const B = await m.registrar("Empresa Prueba B", "Bea Prueba", "bea@prueba.test");
    await m.trabajo(B.oid, "job_b", "generada", [{ id: "out_1", templateId: "t" }]);
    expect((await m.post("onboarding/skip", B.cookie, { paso: "equipo" })).status).toBe(200);
    const { marcarPasosHechos } = await cargarEstado();
    const escrituras = contarEscriturasOrgs(m.store);
    await marcarPasosHechos(m.store, A.oid);
    expect(escrituras.n).toBe(0);
    await marcarPasosHechos(m.store, B.oid);
    expect(escrituras.n).toBeGreaterThan(0);
    expect(Object.hasOwn((await m.org(A.oid))!, "bienvenida")).toBe(false);
    expect((await m.org(B.oid))!.bienvenida).toEqual({ equipoOmitido: true, primerTrabajoHecho: true });
  });

  it("C9 · listo cuando los otros tres pasos están hechos", async () => {
    const m = await mundo();
    const A = await empresaC1(m);
    const B = await m.registrar("Empresa Prueba B", "Bea Prueba", "bea@prueba.test");
    await m.trabajo(A.oid, "job_a", "generada", [{ id: "out_1", templateId: "t" }]);
    await m.trabajo(B.oid, "job_b", "generada", [{ id: "out_1", templateId: "t" }]);
    expect((await llamar(m.h, "POST", "team", { cookie: A.cookie, body: { email: "persona@prueba.test", role: "lector" } })).status).toBe(201);
    expect((await m.post("onboarding/skip", B.cookie, { paso: "equipo" })).status).toBe(200);
    const ra = await m.get(A.cookie);
    const rb = await m.get(B.cookie);
    expect(ra.status).toBe(200);
    expect(rb.status).toBe(200);
    expect(hechos(ra.body)).toEqual([true, true, true, true]);
    expect(hechos(rb.body)).toEqual([true, true, true, true]);
  });

  it("C10 · el admin omite el paso equipo", async () => {
    const m = await mundo();
    const A = await empresaC1(m);
    const p1 = await m.post("onboarding/skip", A.cookie, { paso: "equipo" });
    const p2 = await m.post("onboarding/skip", A.cookie, { paso: "equipo" });
    const g = await m.get(A.cookie);
    expect(p1.status).toBe(200);
    expect(p2.status).toBe(200);
    expect(p1.body).toEqual(p2.body);
    expect(p1.body).toEqual(g.body);
    expect(paso(g.body, "equipo").hecho).toBe(true);
    expect(g.body.oculta).toBe(false);
    expect((await m.org(A.oid))!.bienvenida).toEqual({ equipoOmitido: true });
  });

  it("C11 · solo el paso equipo se puede omitir", async () => {
    const m = await mundo();
    const A = await empresaC1(m);
    for (const body of [{ paso: "empresa" }, { paso: "primer_trabajo" }, { paso: "listo" }, { paso: "otro" }, { paso: 1 }, {}]) {
      const r = await m.post("onboarding/skip", A.cookie, body);
      expect(r.status, JSON.stringify(body)).toBe(400);
      expect(r.body.error, JSON.stringify(body)).toBe(NO_OMITIBLE);
    }
    expect(Object.hasOwn((await m.org(A.oid))!, "bienvenida")).toBe(false);
  });

  it("C12 · el admin oculta la lista para toda la empresa", async () => {
    const m = await mundo();
    const A = await empresaC1(m);
    const cookieEditora = await m.agregar(A.oid, "usr_editor_a", "edi@prueba.test", "editor");
    const antes = await m.get(A.cookie);
    expect(antes.status).toBe(200);
    expect(antes.body.oculta).toBe(false);
    const p1 = await m.post("onboarding/hide", A.cookie);
    const p2 = await m.post("onboarding/hide", A.cookie);
    expect(p1.status).toBe(200);
    expect(p2.status).toBe(200);
    expect(p1.body.oculta).toBe(true);
    expect(p2.body.oculta).toBe(true);
    // ocultar no cambia ningún `hecho` (con la editora ya en `users`, `equipo` está hecho por personas)
    expect(hechos(p1.body)).toEqual(hechos(antes.body));
    expect(hechos(p2.body)).toEqual(hechos(antes.body));
    const deEditora = await m.get(cookieEditora);
    expect(deEditora.status).toBe(200);
    expect(deEditora.body.oculta).toBe(true);
    expect((await m.org(A.oid))!.bienvenida).toEqual({ oculta: true });
  });

  it("C13 · cualquier rol lee y solo el admin omite u oculta", async () => {
    const m = await mundo();
    const A = await empresaC1(m);
    const cookieEditor = await m.agregar(A.oid, "usr_editor_a", "edi@prueba.test", "editor");
    const cookieLector = await m.agregar(A.oid, "usr_lector_a", "lec@prueba.test", "lector");
    const deAna = await m.get(A.cookie);
    expect(deAna.status).toBe(200);
    for (const cookie of [cookieEditor, cookieLector]) {
      const g = await m.get(cookie);
      expect(g.status).toBe(200);
      expect(g.body).toEqual(deAna.body);
      const s = await m.post("onboarding/skip", cookie, { paso: "equipo" });
      expect(s.status).toBe(403);
      expect(s.body.error).toBe(SIN_ROL);
      const hd = await m.post("onboarding/hide", cookie);
      expect(hd.status).toBe(403);
      expect(hd.body.error).toBe(SIN_ROL);
    }
    expect(Object.hasOwn((await m.org(A.oid))!, "bienvenida")).toBe(false);
  });

  it("C14 · sin sesión responde 401", async () => {
    const m = await mundo();
    await empresaC1(m);
    const g = await llamar(m.h, "GET", "onboarding");
    expect(g.status).toBe(401);
    expect((await g.json()).error).toBe(TERMINO);
    for (const [ruta, body] of [["onboarding/skip", { paso: "equipo" }], ["onboarding/hide", {}]] as const) {
      const r = await m.post(ruta, undefined, body);
      expect(r.status, ruta).toBe(401);
      expect(r.body.error, ruta).toBe(TERMINO);
    }
  });

  it("C15 · con la cuenta suspendida la bienvenida sigue disponible", async () => {
    const m = await mundo();
    const A = await empresaC1(m);
    await m.store.paraEmpresa(A.oid).collection<Ent>("suscripciones").update(`sus_${A.oid}`, (s) => {
      s.estado = "suspendida";
      s.suspendidaPor = "impago";
    });
    const g = await m.get(A.cookie);
    const s = await m.post("onboarding/skip", A.cookie, { paso: "equipo" });
    const hd = await m.post("onboarding/hide", A.cookie);
    expect([g.status, s.status, hd.status]).toEqual([200, 200, 200]);
    expect(paso(hd.body, "equipo").hecho).toBe(true);
    expect(hd.body.oculta).toBe(true);
  });

  it("C16 · los datos de otra empresa no cuentan", async () => {
    const m = await mundo();
    const A = await m.registrar("Empresa Prueba A", "Ana Prueba", "ana@prueba.test");
    const B = await m.registrar("Empresa Prueba B", "Bea Prueba", "bea@prueba.test");
    expect((await llamar(m.h, "POST", "team", { cookie: A.cookie, body: { email: "persona@prueba.test", role: "lector" } })).status).toBe(201);
    await m.trabajo(A.oid, "job_a", "generada", [{ id: "out_1", templateId: "t" }]);
    expect((await m.post("onboarding/skip", A.cookie, { paso: "equipo" })).status).toBe(200);
    expect((await m.post("onboarding/hide", A.cookie)).status).toBe(200);
    const { marcarPasosHechos } = await cargarEstado();
    await marcarPasosHechos(m.store, A.oid);
    const r = await m.get(B.cookie);
    expect(r.status).toBe(200);
    expect(r.body).toEqual(CUERPO_C1);
    expect((await m.org(A.oid))!.bienvenida).toEqual({ equipoOmitido: true, oculta: true, equipoHecho: true, primerTrabajoHecho: true });
    expect(Object.hasOwn((await m.org(B.oid))!, "bienvenida")).toBe(false);
  });

  it("C18 · textos únicos y tokens solo por auth/tokens", async () => {
    const raiz = fileURLToPath(new URL("../src", import.meta.url));
    const archivos: string[] = [];
    const recorrer = async (dir: string) => {
      for (const e of await fs.readdir(dir, { withFileTypes: true })) {
        const ruta = path.join(dir, e.name);
        if (e.isDirectory()) await recorrer(ruta);
        else if (e.name.endsWith(".ts")) archivos.push(ruta);
      }
    };
    await recorrer(raiz);
    const textos = new Map<string, string>();
    for (const f of archivos) textos.set(path.relative(raiz, f).split(path.sep).join("/"), await fs.readFile(f, "utf8"));
    const donde = (literal: string) => [...textos].flatMap(([ruta, t]) => Array(t.split(literal).length - 1).fill(ruta) as string[]);
    expect(donde(POR_OMISION)).toEqual(["bienvenida/estado.ts"]);
    expect(donde(NO_OMITIBLE)).toEqual(["bienvenida/estado.ts"]);
    expect(textos.get("bienvenida/estado.ts"), "existe bienvenida/estado.ts").toBeDefined();
    expect(textos.get("bienvenida/estado.ts")!).not.toContain('"tokens"');
  });
});
