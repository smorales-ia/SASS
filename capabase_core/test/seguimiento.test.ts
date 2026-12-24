/**
 * Tarea 66 · bloque 5 · RF-73 · seguimiento por enlace en el núcleo (C1 a C11). Pack de prueba sin términos de rubro,
 * `MemoryStore`, `LocalStorage` temporal y `LocalGateway` (sin IA ni red), correo doble. Datos inventados (RN-12).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { entrarComoOperador } from "./ayudantes/operador";
import type { Correo } from "../src/avisos/correo";
import type { Pack } from "../src/types";

const HOY = "2027-01-15T15:00:00.000Z";
const IP = "203.0.113.10";
const APP = "https://app.ejemplo.test";
const COLECCION = "enlaces_seguimiento";
const VENCIDO = { error: "Este enlace de seguimiento venció o fue anulado. Pide uno nuevo a quien te lo envió." };
const NO_ENLACE = { error: "El enlace no existe" };
const NO_DOC = { error: "No encontramos este documento" };
const ROL = { error: "Tu rol no permite esta acción" };
const CREADO = "enlace de seguimiento creado";
const ANULADO = "enlace de seguimiento anulado";

const HISTORIA = [
  { stage: "uno", at: "2027-01-04T15:00:00.000Z", by: "editor@example.com" },
  { stage: "dos", at: "2027-01-10T15:00:00.000Z", by: "sistema" },
];

const packPrueba = (conEtapas = true): Pack =>
  ({
    id: "seguimiento",
    name: "Pack de seguimiento",
    branding: { productName: "Producto Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
    documentTypes: [],
    fields: [
      { key: "cliente.rut", label: "RUT", type: "text", aliases: ["RUT"] },
      { key: "operacion.monto", label: "Monto", type: "text", aliases: ["Monto"] },
    ],
    templates: [{ id: "t", name: "T", description: "", category: "", mode: "dynamic", review: "optional" }],
    ...(conEtapas
      ? {
          stages: [
            { id: "uno", label: "Uno", next: "dos" },
            { id: "dos", label: "Dos", next: "tres", enters: [{ on: "status:pendiente_revision" }] },
            { id: "tres", label: "Tres" },
          ],
        }
      : {}),
  }) as Pack;

type Handlers = ReturnType<typeof createHandlers>;
type Reg = Record<string, any>;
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

const dirs: string[] = [];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(HOY));
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_APP_URL", APP);
});
afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

async function armar(conEtapas = true) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "seguimiento-"));
  dirs.push(dir);
  const store = new MemoryStore();
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  const app = new Capabase({ pack: packPrueba(conEtapas), dataDir: dir, store, storage: new LocalStorage(path.join(dir, "f")), gateway: new LocalGateway(), secret: "s", correo, demo: false });
  await app.whenReady();
  const h = createHandlers(app);

  const registrar = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: "Admin Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const j = await res.json();
    await store.collection<Ent>("users").update(j.user.id, (u) => void (u.correoVerificado = true));
    return { id: j.user.id as string, oid: j.org.id as string, cookie: cookieDe(res) };
  };
  const admin = await registrar("Empresa Prueba", "admin@example.com");
  const otra = await registrar("Otra Empresa", "otra@example.com");

  const alta = async (id: string, email: string, role: string) => {
    await store.collection<Ent>("users").insert({ id, orgId: admin.oid, email, name: "Persona Prueba", role, correoVerificado: true, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString() });
    const res = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta123" } });
    expect(res.status).toBe(200);
    return { id, email, cookie: cookieDe(res) };
  };
  const editor = await alta("usr_editor", "editor@example.com", "editor");
  const lector = await alta("usr_lector", "lector@example.com", "lector");

  const jobs = (oid = admin.oid) => store.paraEmpresa(oid).collection<Ent>("jobs");
  const enlaces = (oid = admin.oid) => store.paraEmpresa(oid).collection<Ent>(COLECCION);
  const leer = async (id: string, oid = admin.oid) => (await jobs(oid).get(id)) as Reg;

  const crearTrabajo = async (cookie = editor.cookie, name = "Compraventa Cliente Prueba") => {
    const res = await llamar(h, "POST", "jobs", { cookie, body: { templateId: "t", name } });
    expect(res.status).toBe(201);
    return ((await res.json()) as { id: string }).id;
  };
  // el trabajo de la spec: campos de RUT y monto, un archivo, etapa, historia de etapas y un plazo
  const jobId = await crearTrabajo();
  const { session: sEditor } = await app.login("editor@example.com", "secreta123");
  await app.addFiles(sEditor, jobId, [{ name: "ode-prueba.txt", data: Buffer.from("Documento inventado") }]);
  await jobs().update(jobId, (j) => {
    j.fields = { "cliente.rut": { value: "11.111.111-1" }, "operacion.monto": { value: "1500.50" } };
    if (conEtapas) {
      j.stage = "dos";
      j.stageHistory = HISTORIA.map((x) => ({ ...x }));
    }
    j.plazos = [{ id: "plz_prueba", nombre: "Plazo Prueba", fecha: "2027-03-10" }];
  });

  const ruta = (id = jobId) => `jobs/${id}/seguimiento`;
  const pedir = (cookie = editor.cookie, id = jobId) => llamar(h, "POST", ruta(id), { cookie, body: {} });
  const crear = async (cookie = editor.cookie, id = jobId) => {
    const res = await pedir(cookie, id);
    expect(res.status, "crear el enlace").toBe(201);
    const enlace = (await res.json()) as { id: string; creado: string; vence: string; url: string };
    return { ...enlace, token: enlace.url.split("/").pop() as string };
  };
  const listar = (cookie = lector.cookie, id = jobId) => llamar(h, "GET", ruta(id), { cookie });
  const anular = (enlaceId: string, cookie = admin.cookie, id = jobId) => llamar(h, "DELETE", `${ruta(id)}/${enlaceId}`, { cookie });
  const ver = (token: string) => llamar(h, "GET", `seguimiento/${token}`);
  const eventos = async (action: string) => ((await leer(jobId)).audit as Reg[]).filter((e) => e.action === action);
  const foto = async () => ({
    jobs: await jobs().find(),
    enlaces: await enlaces().find(),
    jobsOtra: await jobs(otra.oid).find(),
    enlacesOtra: await enlaces(otra.oid).find(),
  });

  return { app, store, h, admin, otra, editor, lector, jobId, jobs, enlaces, leer, crearTrabajo, pedir, crear, listar, anular, ver, eventos, foto };
}

describe("RF-73 · seguimiento por enlace", () => {
  it("C1 · crear un enlace de 32 bytes que vence a los 90 días", async () => {
    const m = await armar();
    const res = await m.pedir();
    expect(res.status).toBe(201);
    const enlace = await res.json();
    expect(Object.keys(enlace).sort()).toEqual(["creado", "id", "url", "vence"]);
    expect(enlace.url.startsWith(`${APP}/seguimiento/`)).toBe(true);
    const token = enlace.url.slice(`${APP}/seguimiento/`.length) as string;
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Date.parse(enlace.vence) - Date.parse(enlace.creado)).toBe(90 * 86_400_000);

    const registros = await m.enlaces().find();
    expect(registros).toHaveLength(1);
    expect(registros[0]).toMatchObject({
      id: enlace.id,
      orgId: m.admin.oid,
      jobId: m.jobId,
      hash: createHash("sha256").update(token).digest("hex"),
      creado: enlace.creado,
      vence: enlace.vence,
      creadoPor: m.editor.id,
    });
    expect(JSON.stringify(registros[0])).not.toContain(token);
    expect((await m.leer(m.jobId)).audit.at(-1)).toMatchObject({ by: "editor@example.com", action: CREADO });

    const segundo = await m.crear();
    expect(segundo.token).not.toBe(token);
    expect(await m.enlaces().find()).toHaveLength(2);
    expect(await m.eventos(CREADO)).toHaveLength(2);
  });

  it("C2 · la vista pública trae etapa, fechas y próximo paso", async () => {
    const m = await armar();
    const enlace = await m.crear();
    const antes = await m.foto();
    const trabajo = await m.leer(m.jobId);
    vi.setSystemTime(Date.parse(HOY) + 60_000);

    const res = await m.ver(enlace.token);
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual({
      empresa: "Empresa Prueba",
      operacion: m.jobId.slice(-8).toUpperCase(),
      etapa: "Dos",
      proximoPaso: "Tres",
      inicio: trabajo.createdAt,
      etapas: [
        { etapa: "Uno", desde: "2027-01-04T15:00:00.000Z" },
        { etapa: "Dos", desde: "2027-01-10T15:00:00.000Z" },
      ],
      vence: enlace.vence,
    });
    expect(await m.foto()).toEqual(antes);
  });

  it("C3 · sin documentos, montos, RUT, contacto ni plazos", async () => {
    const m = await armar();
    const enlace = await m.crear();
    // gemelo de presencia: lo que no debe salir sí está en el trabajo
    const guardado = JSON.stringify(await m.leer(m.jobId));
    const prohibidos = ["Compraventa Cliente Prueba", "11.111.111-1", "1500.50", "ode-prueba", "@", "sistema", m.jobId, "Plazo Prueba", "2027-03-10"];
    for (const p of prohibidos) expect(guardado, `el trabajo tiene «${p}»`).toContain(p);

    const res = await m.ver(enlace.token);
    expect(res.status).toBe(200);
    const texto = await res.text();
    expect(texto).toContain("Empresa Prueba");
    for (const p of prohibidos) expect(texto.includes(p), `la vista pública deja ver «${p}»`).toBe(false);
  });

  it("C4 · operación antigua y pack sin etapas", async () => {
    for (const [conEtapas, esperado] of [
      [true, { etapa: "Dos", proximoPaso: "Tres" }],
      [false, { etapa: null, proximoPaso: null }],
    ] as const) {
      const m = await armar(conEtapas);
      await m.jobs().update(m.jobId, (j) => {
        delete j.stage;
        delete j.stageHistory;
        j.status = "pendiente_revision";
      });
      const enlace = await m.crear();
      const res = await m.ver(enlace.token);
      expect(res.status, `con etapas: ${conEtapas}`).toBe(200);
      expect(await res.json()).toMatchObject({ ...esperado, etapas: [] });
    }
  });

  it("C5 · vencido, anulado, sin operación o inexistente responde 410", async () => {
    const m = await armar();
    const anulado = await m.crear();
    const vencido = await m.crear();
    const huerfanoJob = await m.crearTrabajo(m.editor.cookie, "Operación borrada");
    const huerfano = await m.crear(m.editor.cookie, huerfanoJob);
    // gemelo de presencia: antes del cambio los tres se ven
    for (const e of [anulado, vencido, huerfano]) expect((await m.ver(e.token)).status).toBe(200);

    expect((await m.anular(anulado.id)).status).toBe(200);
    await m.enlaces().update(vencido.id, (x) => void (x.vence = "2027-01-15T14:59:59.000Z"));
    await m.jobs().remove(huerfanoJob);

    const antes = await m.foto();
    for (const [caso, token] of [
      ["anulado", anulado.token],
      ["vencido", vencido.token],
      ["operación borrada", huerfano.token],
      ["inventado", "a".repeat(43)],
    ]) {
      const res = await m.ver(token);
      expect(res.status, caso).toBe(410);
      expect(await res.json(), caso).toEqual(VENCIDO);
      expect(await m.foto(), caso).toEqual(antes);
    }
  });

  it("C6 · la lista trae solo los vigentes, sin token", async () => {
    const m = await armar();
    const viejo = await m.crear();
    vi.setSystemTime(Date.parse(HOY) + 60_000);
    const nuevo = await m.crear();
    vi.setSystemTime(Date.parse(HOY) + 120_000);
    const anulado = await m.crear();
    const vencido = await m.crear();
    expect((await m.anular(anulado.id)).status).toBe(200);
    await m.enlaces().update(vencido.id, (x) => void (x.vence = "2027-01-15T14:59:59.000Z"));

    const res = await m.listar();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      items: [nuevo, viejo].map((e) => ({ id: e.id, creado: e.creado, vence: e.vence })),
    });
  });

  it("C7 · anular un enlace", async () => {
    const m = await armar();
    const enlace = await m.crear();
    const otroTrabajo = await m.crearTrabajo(m.editor.cookie, "Otra operación");

    // el enlace de un trabajo no se anula desde otro
    const cruzado = await m.anular(enlace.id, m.admin.cookie, otroTrabajo);
    expect(cruzado.status).toBe(404);
    expect(await cruzado.json()).toEqual(NO_ENLACE);
    expect((await m.ver(enlace.token)).status).toBe(200);

    const res = await m.anular(enlace.id);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const registros = await m.enlaces().find();
    expect(registros).toHaveLength(1);
    expect(registros[0]).toMatchObject({ id: enlace.id, anulado: true, anuladoEn: new Date().toISOString(), anuladoPor: m.admin.id });
    const publica = await m.ver(enlace.token);
    expect(publica.status).toBe(410);
    expect(await publica.json()).toEqual(VENCIDO);
    expect((await m.leer(m.jobId)).audit.at(-1)).toMatchObject({ by: "admin@example.com", action: ANULADO });

    const antes = await m.foto();
    const repetido = await m.anular(enlace.id);
    expect(repetido.status).toBe(404);
    expect(await repetido.json()).toEqual(NO_ENLACE);
    expect(await m.foto()).toEqual(antes);
    expect(await m.eventos(ANULADO)).toHaveLength(1);
  });

  it("C8 · rol y cuenta suspendida", async () => {
    const m = await armar();
    const enlace = await m.crear();
    const antes = await m.foto();

    // (a) lector: el rol se mira antes de buscar (un id inexistente responde igual)
    for (const destino of [m.jobId, "job_no_existe"]) {
      for (const res of [await m.pedir(m.lector.cookie, destino), await m.anular(enlace.id, m.lector.cookie, destino)]) {
        expect(res.status, destino).toBe(403);
        expect(await res.json()).toEqual(ROL);
      }
    }
    expect((await m.listar(m.lector.cookie)).status).toBe(200);

    // (b) sesión de soporte
    const op = await entrarComoOperador(m.app, m.h, { email: "operador@prueba.test", nombre: "Operador Prueba", ip: IP });
    const entrada = await llamar(m.h, "POST", `plataforma/orgs/${m.admin.oid}/impersonate`, { cookie: op.cookie, body: { motivo: "Revisar una operación con error" } });
    expect(entrada.status).toBe(200);
    const soporte = cookieDe(entrada);
    for (const res of [await m.pedir(soporte), await m.anular(enlace.id, soporte)]) {
      expect(res.status).toBe(403);
      expect(await res.json()).toEqual(ROL);
    }

    // (c) editor de una empresa suspendida
    const subs = m.store.paraEmpresa(m.admin.oid).collection<Ent>("suscripciones");
    const [sub] = await subs.find();
    await subs.update(sub.id, (s) => {
      s.estado = "suspendida";
      s.suspendidaPor = "operador";
    });
    for (const res of [await m.pedir(), await m.anular(enlace.id, m.editor.cookie)]) {
      expect(res.status).toBe(402);
      expect((await res.json()).code).toBe("cuenta_suspendida");
    }

    expect(await m.foto()).toEqual(antes);
    expect(antes.enlaces).toHaveLength(1);
  });

  it("C9 · lo ajeno responde 404", async () => {
    const m = await armar();
    const enlace = await m.crear();
    const propio = await m.crearTrabajo(m.otra.cookie, "Operación de la otra empresa");
    const antes = await m.foto();

    for (const destino of [m.jobId, "job_no_existe"]) {
      for (const [metodo, res] of [
        ["GET", await m.listar(m.otra.cookie, destino)],
        ["POST", await m.pedir(m.otra.cookie, destino)],
        ["DELETE", await m.anular(enlace.id, m.otra.cookie, destino)],
      ] as const) {
        expect(res.status, `${metodo} ${destino}`).toBe(404);
        expect(await res.json(), `${metodo} ${destino}`).toEqual(NO_DOC);
      }
    }
    const res = await m.anular(enlace.id, m.otra.cookie, propio);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual(NO_ENLACE);
    expect(await m.foto()).toEqual(antes);
    expect(antes.enlaces).toHaveLength(1);
  });

  it("C10 · borrar la operación o la empresa borra sus enlaces", async () => {
    const m = await armar();
    await m.crear();
    await m.crear();
    const segundoJob = await m.crearTrabajo(m.editor.cookie, "Otra operación");
    const queQueda = await m.crear(m.editor.cookie, segundoJob);
    const jobOtra = await m.crearTrabajo(m.otra.cookie, "Operación de la otra empresa");
    const deOtra = await m.crear(m.otra.cookie, jobOtra);
    expect(await m.enlaces().find()).toHaveLength(3);

    expect((await llamar(m.h, "DELETE", `jobs/${m.jobId}`, { cookie: m.editor.cookie })).status).toBe(200);
    expect((await m.enlaces().find()).map((x) => x.id)).toEqual([queQueda.id]);

    const baja = await llamar(m.h, "DELETE", "org", { cookie: m.admin.cookie, body: { confirmacion: "Empresa Prueba" } });
    expect(baja.status).toBe(200);
    const todos = await m.store.collection<Ent>(COLECCION).find();
    expect(todos.filter((x) => x.orgId === m.admin.oid)).toEqual([]);
    expect(todos.map((x) => x.id)).toEqual([deOtra.id]);
  });

  it("C11 · sin términos del rubro en lo agregado al núcleo", async () => {
    const src = fileURLToPath(new URL("../src/", import.meta.url));
    const nombres = await fs.readdir(path.join(src, "seguimiento")).catch(() => [] as string[]);
    const archivos = [...new Set([...nombres.map((n) => `seguimiento/${n}`), "seguimiento/enlaces.ts", "datos/enlaces-seguimiento.ts"])];
    for (const a of archivos) {
      const texto = await fs.readFile(path.join(src, a), "utf8").catch(() => null);
      expect(texto, `falta capabase_core/src/${a}`).not.toBeNull();
      expect(texto, a).not.toMatch(/conservador|subsidio|personer|escritura|mutuaria|inmobiliaria|comprador|visto bueno/i);
    }
  });
});
