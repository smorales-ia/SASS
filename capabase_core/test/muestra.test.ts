/**
 * RF-32 · trabajo de muestra: `POST onboarding/sample-job` crea un trabajo con los archivos de `pack.muestras`. Datos
 * inventados; la base es un MemoryStore, los archivos de muestra son dos textos en una carpeta temporal, el correo un
 * doble de `Correo.enviar` y nunca hay red. C9 (matriz de aislamiento) y C10 (nicho jurídico) se miden aparte
 * (ver 02-pruebas.md).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { RUTAS } from "../src/api/rutas";
import { entrarComoOperador } from "./ayudantes/operador";
import type { Pack } from "../src/types";

const T = Date.parse("2026-12-10T15:00:00.000Z");
const IP = "198.51.100.9";
const TERMINO = '{"error":"Tu sesión terminó. Vuelve a entrar."}';
const SIN_MUESTRAS = '{"error":"Este producto no tiene documentos de muestra"}';
const GENERICO = '{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}';
const SUSPENDIDA = "Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.";
const LIMITE = "Llegaste al límite de 1 documentos de tu plan este mes. Puedes cambiar de plan o esperar al próximo mes.";
const SIN_ROL = "Tu rol no permite esta acción";

const dirs: string[] = [];
type Handlers = ReturnType<typeof createHandlers>;
type Ent = { id: string } & Record<string, any>;

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { "x-forwarded-for": IP, ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

interface Opciones {
  /** false: el pack «sin muestras» */
  conMuestras?: boolean;
  /** rutas extra en `muestras.files` */
  extras?: string[];
  /** tope de `trabajosMes` del plan de prueba (siembra planes propios) */
  trabajosMes?: number;
}

async function mundo(op: Opciones = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "muestra-"));
  dirs.push(dir);
  const uno = path.join(dir, "muestra-uno.txt");
  const dos = path.join(dir, "muestra-dos.txt");
  await fs.writeFile(uno, "Nombre: Cliente Prueba");
  await fs.writeFile(dos, "Documento de muestra 2");
  const base = {
    id: "demo",
    name: "Demo",
    branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
    documentTypes: [],
    fields: [],
    catalogs: [
      { id: "proyectos", name: "Proyectos", singular: "Proyecto", titleField: "nombre", fields: [{ key: "nombre", label: "Nombre", type: "text", required: true }], seed: [{ nombre: "Proyecto semilla" }] },
    ],
    templates: [{ id: "tpl-muestra", name: "Plantilla muestra", description: "", category: "", mode: "dynamic", review: "optional", requires: [{ catalog: "proyectos", label: "Proyecto" }] }],
  };
  const pack = (op.conMuestras === false ? base : { ...base, muestras: { templateId: "tpl-muestra", files: [uno, dos, ...(op.extras ?? [])] } }) as unknown as Pack;
  const store = new MemoryStore();
  if (op.trabajosMes !== undefined) {
    vi.stubEnv("CAPABASE_PLAN_PRUEBA", "profesional");
    const planes = store.collection<Ent>("planes");
    await planes.insert({ id: "inicial", nombre: "Inicial", descripcion: "", precioMensual: "", limites: { trabajosMes: 3, miembros: 10 }, visible: true, orden: 1 } as never);
    await planes.insert({ id: "profesional", nombre: "Profesional", descripcion: "", precioMensual: "", limites: { trabajosMes: op.trabajosMes, miembros: 10 }, visible: true, orden: 2 } as never);
  }
  const correo = { proveedor: "consola" as const, enviar: async () => undefined };
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo } as never);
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
  const total = async (cookie: string) => (await (await llamar(h, "GET", "jobs", { cookie })).json()).total as number;
  const muestra = (cookie?: string) => llamar(h, "POST", "onboarding/sample-job", { cookie, body: {} });
  return { app, h, store, uno, dos, registrar, agregar, total, muestra };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T);
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test");
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-32 · trabajo de muestra", () => {
  it("C1 · la ruta está en RUTAS con sesión de empresa", async () => {
    const r = RUTAS.find((x) => x.metodo === "POST" && x.patron === "onboarding/sample-job");
    expect(r, "la ruta POST onboarding/sample-job está en RUTAS").toBeDefined();
    expect(r!.sesion).toBe(true);
    expect(r!.operador).toBeFalsy();
    const m = await mundo();
    const res = await m.muestra();
    expect(res.status).toBe(401);
    expect(await res.text()).toBe(TERMINO);
  });

  it("C2 · crea un trabajo con los archivos de muestra y devuelve su id", async () => {
    const m = await mundo();
    const A = await m.registrar("Empresa Prueba A", "Ana Prueba", "ana@prueba.test");
    const res = await m.muestra(A.cookie);
    expect(res.status).toBe(201);
    const cuerpo = await res.json();
    expect(Object.keys(cuerpo)).toEqual(["id"]);
    expect(cuerpo.id.startsWith("job_")).toBe(true);
    const j = await (await llamar(m.h, "GET", `jobs/${cuerpo.id}`, { cookie: A.cookie })).json();
    const items = await (await llamar(m.h, "GET", "catalogs/proyectos", { cookie: A.cookie })).json();
    const lista = Array.isArray(items) ? items : items.items;
    expect(j.templateId).toBe("tpl-muestra");
    expect(j.status).toBe("documentos_cargados");
    expect(j.outputs).toEqual([]);
    expect(j.files.map((f: Ent) => f.name)).toEqual(["muestra-uno.txt", "muestra-dos.txt"]);
    expect(j.files.map((f: Ent) => f.size)).toEqual([(await fs.stat(m.uno)).size, (await fs.stat(m.dos)).size]);
    expect(j.selections.proyectos).toBe(lista[0].id);
    const acciones = j.audit.map((e: Ent) => e.action);
    expect(acciones).toContain("creado");
    expect(acciones).toContain("archivos agregados");
    expect(await m.total(A.cookie)).toBe(1);
  });

  it("C3 · sin muestras en el pack responde 404 y no crea nada", async () => {
    const m = await mundo({ conMuestras: false });
    const A = await m.registrar("Empresa Prueba A", "Ana Prueba", "ana@prueba.test");
    const res = await m.muestra(A.cookie);
    expect(res.status).toBe(404);
    expect(await res.text()).toBe(SIN_MUESTRAS);
    expect(await m.total(A.cookie)).toBe(0);
  });

  it("C4 · el lector no crea el trabajo de muestra y el editor sí", async () => {
    const m = await mundo();
    const A = await m.registrar("Empresa Prueba A", "Ana Prueba", "ana@prueba.test");
    const cookieLuis = await m.agregar(A.oid, "usr_lector_a", "luis@prueba.test", "lector");
    const cookieBeto = await m.agregar(A.oid, "usr_editor_a", "beto@prueba.test", "editor");
    const luis = await m.muestra(cookieLuis);
    expect(luis.status).toBe(403);
    expect((await luis.json()).error).toBe(SIN_ROL);
    expect(await m.total(A.cookie)).toBe(0);
    const beto = await m.muestra(cookieBeto);
    expect(beto.status).toBe(201);
    expect(await m.total(A.cookie)).toBe(1);
  });

  it("C5 · con la cuenta suspendida responde 402 sin crear el trabajo", async () => {
    const m = await mundo();
    const A = await m.registrar("Empresa Prueba A", "Ana Prueba", "ana@prueba.test");
    await m.store.paraEmpresa(A.oid).collection<Ent>("suscripciones").update(`sus_${A.oid}`, (s) => {
      s.estado = "suspendida";
      s.suspendidaPor = "operador";
    });
    const res = await m.muestra(A.cookie);
    expect(res.status).toBe(402);
    const cuerpo = await res.json();
    expect(cuerpo.error).toBe(SUSPENDIDA);
    expect(cuerpo.code).toBe("cuenta_suspendida");
    expect(await m.total(A.cookie)).toBe(0);
  });

  it("C6 · con el cupo del mes agotado responde 402 limite_trabajos", async () => {
    const m = await mundo({ trabajosMes: 1 });
    const A = await m.registrar("Empresa Prueba A", "Ana Prueba", "ana@prueba.test");
    const previo = await llamar(m.h, "POST", "jobs", { cookie: A.cookie, body: { templateId: "tpl-muestra", name: "Trabajo Prueba", selections: { proyectos: (await (async () => { const r = await (await llamar(m.h, "GET", "catalogs/proyectos", { cookie: A.cookie })).json(); return (Array.isArray(r) ? r : r.items)[0].id; })()) } } });
    expect(previo.status).toBe(201);
    const res = await m.muestra(A.cookie);
    expect(res.status).toBe(402);
    const cuerpo = await res.json();
    expect(cuerpo.error).toBe(LIMITE);
    expect(cuerpo.code).toBe("limite_trabajos");
    expect(await m.total(A.cookie)).toBe(1);
  });

  it("C7 · si falta un archivo de muestra no queda un trabajo a medias", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const m = await mundo({ extras: [path.join(os.tmpdir(), "muestra-que-no-existe-0000.txt")] });
    const A = await m.registrar("Empresa Prueba A", "Ana Prueba", "ana@prueba.test");
    const res = await m.muestra(A.cookie);
    expect(res.status).toBe(500);
    expect(await res.text()).toBe(GENERICO);
    expect(await m.total(A.cookie)).toBe(0);
  });

  it("C8 · el trabajo de muestra queda en la empresa de la sesión", async () => {
    const m = await mundo();
    const A = await m.registrar("Empresa Prueba A", "Ana Prueba", "ana@prueba.test");
    const B = await m.registrar("Empresa Prueba B", "Bea Prueba", "bea@prueba.test");
    const res = await m.muestra(B.cookie);
    expect(res.status).toBe(201);
    const { id } = await res.json();
    expect((await llamar(m.h, "GET", `jobs/${id}`, { cookie: B.cookie })).status).toBe(200);
    expect((await llamar(m.h, "GET", `jobs/${id}`, { cookie: A.cookie })).status).toBe(404);
    expect(await m.total(A.cookie)).toBe(0);
  });

  it("C11 · la sesión de soporte no crea el trabajo de muestra", async () => {
    const m = await mundo();
    const A = await m.registrar("Empresa Prueba A", "Ana Prueba", "ana@prueba.test");
    const op = await entrarComoOperador(m.app, m.h, { email: "operador@prueba.test", nombre: "Operador Prueba", ip: IP });
    const ent = await llamar(m.h, "POST", `plataforma/orgs/${A.oid}/impersonate`, { cookie: op.cookie, body: { motivo: "Revisión de prueba" } });
    expect(ent.status).toBe(200);
    const cookieSoporte = cookieDe(ent);
    expect(cookieSoporte.startsWith(`${sessionCookieName(m.app.pack.id)}=`)).toBe(true);
    const res = await m.muestra(cookieSoporte);
    expect(res.status).toBe(403);
    expect(await res.text()).toBe(`{"error":"${SIN_ROL}"}`);
    expect(await m.total(A.cookie)).toBe(0);
  });
});
