/**
 * INT-1 · integración de la tanda B, bloques 4 y 5 juntos (bienvenida, trabajo de muestra, recordatorio del día 3, marcas de
 * la tarea `bienvenida`, fin de la prueba por las tareas y al arrancar). Todo inventado (RO-86): la base es un
 * `MemoryStore`, el correo es un doble de `Correo.enviar` y nunca hay red ni envío real. Cobro manual (sin `MP_*`).
 *
 * Una sesión dura 14 días y el reloj de estos casos llega a los 15: `sesion()` entra otra vez con el mismo correo y la misma
 * clave cuando la cookie guardada tiene más de 5 días de reloj simulado.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";
import { correoCon } from "./ayudantes/correos";

const T0 = Date.parse("2026-12-01T12:00:00.000Z");
const DIA = 86_400_000;
const IP = "198.51.100.9";
const APP = "https://app.prueba.test";
const CRON = "cron-prueba-0000-0000";
const HREF_BIENVENIDA = `href="${APP}/bienvenida"`;

type Handlers = ReturnType<typeof createHandlers>;
type Ent = { id: string } & Record<string, any>;
interface Msg {
  para: string;
  asunto: string;
  texto: string;
  html: string;
}
interface Entrada {
  tarea: string;
  frecuencia: string;
  estado: string;
  detalle?: any;
}
interface Motor {
  app: Capabase;
  h: Handlers;
}
interface Cuenta {
  oid: string;
  uid: string;
  cookie: string;
}

const dirs: string[] = [];
let correos: Msg[] = [];
const sesiones = new Map<string, { cookie: string; en: number }>();

async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown; bearer?: string } = {}) {
  const conCuerpo = init.body !== undefined && metodo !== "GET";
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: {
      "x-forwarded-for": IP,
      ...(init.cookie ? { cookie: init.cookie } : {}),
      ...(init.bearer ? { authorization: `Bearer ${init.bearer}` } : {}),
      ...(conCuerpo ? { "Content-Type": "application/json" } : {}),
    },
    body: conCuerpo ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}
const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const json = async (res: Response) => (await res.json()) as any;

function entorno() {
  vi.stubEnv("CAPABASE_APP_URL", APP);
  vi.stubEnv("CAPABASE_COBRO", "");
  for (const k of ["MP_ACCESS_TOKEN", "MP_WEBHOOK_SECRET", "MP_API_URL", "CAPABASE_DIAS_GRACIA", "CAPABASE_DIAS_PRUEBA", "CAPABASE_PLAN_PRUEBA", "CAPABASE_COBRO_INSTRUCCIONES", "CAPABASE_OPERADOR_IPS"]) vi.stubEnv(k, "");
  vi.stubEnv("CAPABASE_CRON_SECRET", CRON);
  // la red nunca se usa: cualquier `fetch` es un fallo de la prueba
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new Error("la prueba no debe usar la red");
    }),
  );
}

async function nuevoMotor(store: MemoryStore, dir: string): Promise<Motor> {
  const uno = path.join(dir, "muestra-uno.txt");
  const dos = path.join(dir, "muestra-dos.txt");
  await fs.writeFile(uno, "Nombre: Cliente Prueba");
  await fs.writeFile(dos, "Documento de muestra 2");
  const pack = {
    id: "demo",
    name: "Demo",
    branding: { productName: "Producto Prueba", jobNoun: { singular: "documento", plural: "documentos" } },
    documentTypes: [],
    fields: [],
    catalogs: [{ id: "proyectos", name: "Proyectos", singular: "Proyecto", titleField: "nombre", fields: [{ key: "nombre", label: "Nombre", type: "text", required: true }], seed: [{ nombre: "Proyecto semilla" }] }],
    templates: [{ id: "tpl-muestra", name: "Plantilla muestra", description: "", category: "", mode: "dynamic", review: "optional", requires: [{ catalog: "proyectos", label: "Proyecto" }] }],
    muestras: { templateId: "tpl-muestra", files: [uno, dos] },
  } as unknown as Pack;
  const correo = { proveedor: "brevo", enviar: vi.fn(async (m: Msg) => void correos.push({ para: m.para, asunto: m.asunto, texto: m.texto, html: m.html })) } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo } as never);
  await app.whenReady();
  return { app, h: createHandlers(app) };
}

async function motorNuevo(): Promise<{ m: Motor; store: MemoryStore; dir: string }> {
  entorno();
  correos = [];
  sesiones.clear();
  vi.setSystemTime(T0);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "int-bienvenida-"));
  dirs.push(dir);
  const store = new MemoryStore();
  return { m: await nuevoMotor(store, dir), store, dir };
}

async function registrar(m: Motor, store: MemoryStore, orgName: string, name: string, email: string, password: string): Promise<Cuenta> {
  const res = await llamar(m.h, "POST", "auth/register", { body: { orgName, name, email, password } });
  expect(res.status).toBe(201);
  const j = await res.json();
  await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
  sesiones.set(email, { cookie: cookieDe(res), en: Date.now() });
  return { oid: j.org.id as string, uid: j.user.id as string, cookie: cookieDe(res) };
}

const CLAVES: Record<string, string> = { "ana@prueba.test": "secreta123", "carla@prueba.test": "secreta456", "dora@prueba.test": "secreta789" };
async function sesion(m: Motor, email: string): Promise<string> {
  const c = sesiones.get(email);
  if (c && Math.abs(Date.now() - c.en) < 5 * DIA) return c.cookie;
  const res = await llamar(m.h, "POST", "auth/login", { body: { email, password: CLAVES[email] } });
  expect(res.status).toBe(200);
  const cookie = cookieDe(res);
  sesiones.set(email, { cookie, en: Date.now() });
  return cookie;
}

/** «Tareas en t»: reloj en t y `POST plataforma/tareas` con el Bearer del secreto; el reloj queda en t */
async function tareas(m: Motor, iso: string): Promise<Entrada[]> {
  vi.setSystemTime(Date.parse(iso));
  const res = await llamar(m.h, "POST", "plataforma/tareas", { bearer: CRON });
  expect(res.status).toBe(200);
  return ((await res.json()) as { tareas: Entrada[] }).tareas;
}
const entradaDe = (r: Entrada[], nombre: string) => r.find((e) => e.tarea === nombre)!;
const avisosDe = async (store: MemoryStore, oid: string, evento: string) => (await store.paraEmpresa(oid).collection<Ent>("avisos").find()).filter((a) => a.evento === evento);
const orgDe = (store: MemoryStore, oid: string) => store.collection<Ent>("orgs").get(oid);
const paso = (j: any, id: string) => j.pasos.find((p: any) => p.id === id);
const suscripcionDe = async (store: MemoryStore, oid: string) => (await store.paraEmpresa(oid).collection<Ent>("suscripciones").find())[0];

/** Empresas A y C de los datos comunes de C11 y C12 */
async function empresasAyC() {
  const { m, store, dir } = await motorNuevo();
  const A = await registrar(m, store, "Empresa Prueba", "Ana", "ana@prueba.test", "secreta123");
  await store.collection<Ent>("users").insert({ id: "u_beto", orgId: A.oid, email: "beto@prueba.test", name: "Beto", role: "editor", passwordHash: "x", createdAt: new Date(T0).toISOString(), correoVerificado: true } as never);
  const C = await registrar(m, store, "Empresa Ejemplo", "Carla", "carla@prueba.test", "secreta456");
  await store.paraEmpresa(C.oid).collection<Ent>("jobs").insert({
    id: "job_carla",
    orgId: C.oid,
    createdBy: C.uid,
    name: "Trabajo de Carla",
    templateId: "tpl-muestra",
    status: "pendiente_revision",
    params: {},
    selections: {},
    files: [],
    fields: {},
    issues: [],
    outputs: [{ id: "out_1", name: "Salida.docx", format: "docx", createdAt: new Date(T0).toISOString() }],
    comparisons: [],
    steps: [],
    progress: 100,
    audit: [],
    createdAt: new Date(T0).toISOString(),
    updatedAt: new Date(T0).toISOString(),
  } as never);
  return { m, store, dir, A, C };
}

/** Estado final de C11 */
async function hastaC11() {
  const w = await empresasAyC();
  const { m, store, A, C } = w;
  const onb1 = await json(await llamar(m.h, "GET", "onboarding", { cookie: A.cookie }));
  const muestra = await llamar(m.h, "POST", "onboarding/sample-job", { cookie: A.cookie });
  const onb2 = await json(await llamar(m.h, "GET", "onboarding", { cookie: A.cookie }));
  const onbC = await json(await llamar(m.h, "GET", "onboarding", { cookie: C.cookie }));
  const corrida = await tareas(m, "2026-12-04T12:00:00.000Z");
  return { ...w, onb1, onb2, onbC, muestra, corrida, store };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(T0);
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("INT-1 · integración de la bienvenida (bloques 4 y 5)", () => {
  it("C11 · la muestra no cuenta como trabajo generado y el recordatorio lleva a la bienvenida", async () => {
    const { store, A, C, onb1, onb2, onbC, muestra, corrida } = await hastaC11();
    // cada correo de Ana por su asunto y destinatario, no por su posición (RO-99)
    expect(correoCon(correos, { asunto: "Confirma tu correo", para: "ana@prueba.test" }).asunto).toBe("Confirma tu correo");
    const bienvenida = correoCon(correos, { asunto: "Tu cuenta en Producto Prueba está lista", para: "ana@prueba.test" });
    expect(bienvenida.html).toContain(HREF_BIENVENIDA);

    for (const onb of [onb1, onb2]) {
      expect(paso(onb, "empresa").hecho).toBe(true);
      expect(paso(onb, "equipo").hecho).toBe(true);
      expect(paso(onb, "primer_trabajo").hecho).toBe(false);
      expect(paso(onb, "listo").hecho).toBe(false);
      expect(onb.oculta).toBe(false);
    }
    expect(muestra.status).toBe(201);
    expect(paso(onbC, "primer_trabajo").hecho).toBe(true);
    expect(entradaDe(corrida, "bienvenida").estado).toBe("corrida");
    const orgA = await orgDe(store, A.oid);
    expect(orgA!.bienvenida.equipoHecho).toBe(true);
    expect(orgA!.bienvenida.primerTrabajoHecho).toBeUndefined();
    expect((await orgDe(store, C.oid))!.bienvenida.primerTrabajoHecho).toBe(true);

    const recordatorios = await avisosDe(store, A.oid, "bienvenida_recordatorio");
    expect(recordatorios).toHaveLength(2);
    for (const a of recordatorios) expect(a.uid).toBe(A.uid);
    const correoRecordatorio = correos.filter((c) => c.asunto === "Tu primer documento en Producto Prueba");
    expect(correoRecordatorio).toHaveLength(1);
    expect(correoRecordatorio[0].para).toBe("ana@prueba.test");
    expect(correoRecordatorio[0].texto.startsWith("Hola Ana.")).toBe(true);
    expect(correoRecordatorio[0].html).toContain(HREF_BIENVENIDA);
    expect(await avisosDe(store, C.oid, "bienvenida_recordatorio")).toHaveLength(0);
  });

  it("C12 · el fin de la prueba por las tareas suspende y avisa una sola vez", async () => {
    const { m, store, A, C } = await hastaC11();
    const primera = await tareas(m, "2026-12-12T12:00:00.000Z");
    expect(entradaDe(primera, "prueba").estado).toBe("corrida");
    const previos = await avisosDe(store, A.oid, "prueba_por_terminar");
    expect(previos).toHaveLength(2);
    for (const a of previos) {
      expect(a.uid).toBe(A.uid);
      expect(a.cuerpo).toContain("termina el 15 de diciembre de 2026");
      expect(a.cuerpo).toContain(`${APP}/configuracion/plan`);
    }
    const segunda = await tareas(m, "2026-12-12T12:00:00.000Z");
    expect(segunda).toHaveLength(primera.length); // #64 RF-49: se suma `respaldo` (RO-99)
    for (const e of segunda) expect(e.estado, e.tarea).toBe("saltada");
    expect(await avisosDe(store, A.oid, "prueba_por_terminar")).toHaveLength(2);

    const tercera = await tareas(m, "2026-12-15T12:00:00.000Z");
    expect(entradaDe(tercera, "prueba")).toMatchObject({ estado: "corrida", detalle: { suspendidas: 2 } });
    expect(await suscripcionDe(store, A.oid)).toMatchObject({ estado: "suspendida", suspendidaPor: "fin_prueba" });
    expect(await suscripcionDe(store, C.oid)).toMatchObject({ estado: "suspendida", suspendidaPor: "fin_prueba" });
    const terminadas = await avisosDe(store, A.oid, "prueba_terminada");
    expect(terminadas).toHaveLength(2);
    for (const a of terminadas) expect(a.uid).toBe(A.uid);
    expect(await avisosDe(store, A.oid, "cuenta_suspendida")).toHaveLength(0);
    expect(await store.paraEmpresa(A.oid).collection<Ent>("jobs").find()).toHaveLength(1);

    const ana = await sesion(m, "ana@prueba.test");
    const cuenta = await json(await llamar(m.h, "GET", "account", { cookie: ana }));
    expect(cuenta.motivoSuspension).toBe("fin_prueba");
    expect((await llamar(m.h, "GET", "onboarding", { cookie: ana })).status).toBe(200);
    const muestra = await llamar(m.h, "POST", "onboarding/sample-job", { cookie: ana });
    expect(muestra.status).toBe(402);
    expect((await json(muestra)).code).toBe("cuenta_suspendida");

    const cuarta = await tareas(m, "2026-12-16T12:00:00.000Z");
    expect(entradaDe(cuarta, "prueba")).toMatchObject({ estado: "corrida", detalle: { suspendidas: 0 } });
    expect(await avisosDe(store, A.oid, "prueba_terminada")).toHaveLength(2);
  });

  it("C13 · al arrancar se cierra la prueba vencida una sola vez", async () => {
    const { m, store, dir } = await motorNuevo();
    const A = await registrar(m, store, "Empresa Prueba", "Ana", "ana@prueba.test", "secreta123");
    vi.setSystemTime(Date.parse("2026-12-16T12:00:00.000Z"));
    await nuevoMotor(store, dir);
    expect(await suscripcionDe(store, A.oid)).toMatchObject({ estado: "suspendida", suspendidaPor: "fin_prueba" });
    expect(await avisosDe(store, A.oid, "prueba_terminada")).toHaveLength(2);
    expect(await avisosDe(store, A.oid, "prueba_por_terminar")).toHaveLength(0);
    expect(await avisosDe(store, A.oid, "cuenta_suspendida")).toHaveLength(0);
    const ids = (await store.collection<Ent>("tareas_corridas").find()).map((c) => c.id);
    expect(ids).toContain("prueba:2026-12-16");
    expect(ids).toContain("bienvenida:2026-12-16");
    await nuevoMotor(store, dir);
    expect(await avisosDe(store, A.oid, "prueba_terminada")).toHaveLength(2);
  });

  it("C14 · la limpieza borra la invitación anulada y el paso equipo sigue hecho", async () => {
    const { m, store } = await motorNuevo();
    const D = await registrar(m, store, "Empresa Equipo", "Dora", "dora@prueba.test", "secreta789");
    const invitar = await llamar(m.h, "POST", "team", { cookie: D.cookie, body: { email: "persona@prueba.test", role: "lector" } });
    expect(invitar.status).toBe(201);
    const invitacion = (await json(invitar)).id as string;
    const anular = await llamar(m.h, "DELETE", `team/invitations/${invitacion}`, { cookie: D.cookie });
    expect(anular.status).toBe(200);

    await tareas(m, "2026-12-02T12:00:00.000Z");
    expect((await orgDe(store, D.oid))!.bienvenida.equipoHecho).toBe(true);
    // la invitación anulada sigue guardada hasta que la limpieza la borre (gemelo de presencia)
    expect((await store.collection<Ent>("tokens").find()).map((t) => t.id)).toContain(invitacion);

    const limpieza = entradaDe(await tareas(m, "2026-12-09T12:00:00.000Z"), "limpieza");
    expect(limpieza.estado).toBe("corrida");
    expect(limpieza.detalle.tokens).toBeGreaterThanOrEqual(1);
    expect((await store.collection<Ent>("tokens").find()).map((t) => t.id)).not.toContain(invitacion);

    const onb = await llamar(m.h, "GET", "onboarding", { cookie: await sesion(m, "dora@prueba.test") });
    expect(onb.status).toBe(200);
    expect(paso(await json(onb), "equipo").hecho).toBe(true);
    expect((await orgDe(store, D.oid))!.bienvenida.equipoHecho).toBe(true);
  });
});
