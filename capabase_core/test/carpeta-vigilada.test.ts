/**
 * Tarea 67 · bloque 3 · RF-78 · carpeta vigilada (C1 a C17 y C23 a C25). Datos inventados (RN-12): la base es MemoryStore,
 * FileStore o PGlite, el almacenamiento una carpeta temporal, el correo un doble y OneDrive y Google Drive el simulador de
 * `carpeta-contrato.test.ts` (sin red).
 *
 * La prueba no fija nombres internos de la ronda: la dispara avanzando 15 minutos el reloj simulado y espera a que la
 * base deje de cambiar.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import { setTimeout as esperaReal } from "node:timers/promises";
import { PGlite } from "@electric-sql/pglite";
import { Capabase, FileStore, LocalGateway, LocalStorage, MemoryStore, PostgresStore, type Store, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { catalogoAvisos } from "../src/avisos/catalogo";
import type { Correo } from "../src/avisos/correo";
import type { Pack, Session } from "../src/types";
import { APP_URL, CARPETA, type Sim, simuladorCarpeta, variablesCarpeta } from "./carpeta-contrato.test";

const X = "2026-11-20T15:10:00.000Z"; // 12:10 en Santiago
const CUARTO = 15 * 60_000;
const EVENTO = "carpeta_vigilada";
const SIN_ASOCIAR = "archivo de la carpeta sin asociar";
const TOMADOS = "archivos tomados de la carpeta";

const ficha = (rut = "11.111.111-1") => `Nombre: Cliente Prueba\nRUT: ${rut}\nGrupo Prueba`;

/** RUT válido (inventado) a partir de su número, con puntos y guion */
function rutDe(n: number): string {
  let suma = 0;
  let factor = 2;
  for (const c of [...String(n)].reverse()) {
    suma += Number(c) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const r = 11 - (suma % 11);
  const dv = r === 11 ? "0" : r === 10 ? "K" : String(r);
  return `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}-${dv}`;
}

const pack = {
  id: "vigilada",
  name: "Pack de prueba",
  branding: { productName: "Producto Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
  documentTypes: [],
  fields: [
    { key: "persona.nombre", label: "Nombre", type: "text", aliases: ["Nombre"] },
    { key: "persona.rut", label: "RUT", type: "rut", aliases: ["RUT"] },
  ],
  catalogs: [{ id: "grupos", name: "Grupos", singular: "Grupo", titleField: "nombre", fields: [{ key: "nombre", label: "Nombre", type: "text" }], seed: [{ nombre: "Grupo Prueba" }] }],
  templates: [
    {
      id: "t-intake",
      name: "Plantilla Prueba",
      description: "Plantilla fija de prueba",
      category: "Pruebas",
      mode: "fixed",
      review: "required",
      fields: ["persona.nombre", "persona.rut"],
      requires: [{ catalog: "grupos", label: "Grupos" }],
      intake: { titleField: "persona.nombre", groupField: "persona.rut" },
      renderBlocks: () => [{ type: "paragraph", runs: [{ text: "Documento de prueba" }] }],
      fileName: () => "Documento",
    },
  ],
} as unknown as Pack;

type Reg = Record<string, any>;
type Ent = { id: string } & Reg;

const temporales: string[] = [];
async function temporal() {
  const d = await fs.mkdtemp(path.join(os.tmpdir(), "vigilada-"));
  temporales.push(d);
  return d;
}

interface Opciones {
  store?: Store;
  dir?: string;
  reportarError?: ReturnType<typeof vi.fn>;
}

interface Pedido {
  cookie?: string;
  body?: unknown;
}

async function motor(store: Store, dir: string, reportarError?: ReturnType<typeof vi.fn>) {
  const storage = new LocalStorage(path.join(dir, "files"));
  const correo = { proveedor: "consola", enviar: async () => undefined } as unknown as Correo;
  const app = new Capabase({ pack, dataDir: dir, store, storage, gateway: new LocalGateway(), secret: "secreto-de-prueba", correo, demo: false, ...(reportarError ? { reportarError } : {}) } as never);
  await app.whenReady();
  return { app, storage };
}

/** Un motor con la empresa E («Empresa Prueba»), su admin y su editor */
async function mundo(opciones: Opciones = {}) {
  const store = opciones.store ?? new MemoryStore();
  const dir = opciones.dir ?? (await temporal());
  const { app, storage } = await motor(store, dir, opciones.reportarError);
  const h = createHandlers(app) as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>;

  const llamar = async (metodo: string, ruta: string, init: Pedido = {}) => {
    const req = new Request(`http://localhost/api/${ruta}`, {
      method: metodo,
      headers: { ...(init.cookie ? { cookie: init.cookie } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    return h[metodo](req, { params: Promise.resolve({ path: ruta.split("?")[0].split("/") }) });
  };
  const cookieDe = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];

  /** Una empresa nueva por la ruta de registro */
  const empresa = async (orgName: string, email: string) => {
    const res = await llamar("POST", "auth/register", { body: { orgName, name: "Admin Prueba", email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const alta = (await res.json()) as { org: { id: string }; user: { id: string } };
    await store.collection<Ent>("users").update(alta.user.id, (u) => void (u.correoVerificado = true));
    const oid = alta.org.id;
    const admin = cookieDe(res);
    const col = (nombre: string) => store.paraEmpresa(oid).collection<Ent>(nombre);
    const entrada = `orgs/${oid}/carpeta/Entrada`;
    return {
      oid,
      admin,
      adminId: alta.user.id,
      entrada,
      col,
      jobs: () => col("jobs").find(),
      vistos: () => col("vistos_carpeta").find(),
      bitacora: () => col("org_audit").find(),
      avisos: async (evento = EVENTO) => (await col("avisos").find()).filter((a) => a.evento === evento),
      sinAsociar: async () => (await col("org_audit").find()).filter((e) => e.action === SIN_ASOCIAR),
      ajustes: async () => (await store.collection<Ent>("orgs").get(oid))!.settings as Reg,
      /** Un archivo en la carpeta interna de entrada */
      dejar: (nombre: string, contenido = ficha()) => storage.put(`${entrada}/${nombre}`, Buffer.from(contenido)),
      ajustar: (carpetaVigilada: unknown, cookie = admin) => llamar("PATCH", "settings", { cookie, body: { carpetaVigilada } }),
      activar: async () => {
        const r = await llamar("PATCH", "settings", { cookie: admin, body: { carpetaVigilada: { activa: true, ruta: "Entrada" } } });
        expect(r.status, "activar la carpeta vigilada").toBe(200);
      },
    };
  };
  const e = await empresa("Empresa Prueba", "admin@prueba.test");

  const persona = async (email: string, role: "admin" | "editor") => {
    await store.collection<Ent>("users").insert({ id: `usr_${email}`, orgId: e.oid, email, name: `Persona ${role}`, role, correoVerificado: true, passwordHash: await hashPassword("secreta456"), createdAt: new Date().toISOString() });
    const r = await llamar("POST", "auth/login", { body: { email, password: "secreta456" } });
    expect(r.status).toBe(200);
    return cookieDe(r);
  };
  const editor = await persona("editor@prueba.test", "editor");

  const corridas = async () => (await store.collection<Ent>("tareas_corridas").find()).map((r) => r.id).filter((i) => i.startsWith(`${EVENTO}:`)).sort();

  return { ...e, app, store, storage, dir, llamar, cookieDe, empresa, persona, editor, corridas };
}
type Mundo = Awaited<ReturnType<typeof mundo>>;

/** Espera (con el reloj real) a que la base deje de cambiar durante unos 300 ms */
async function reposo(store: Store) {
  const foto = async () => {
    const partes: unknown[] = [await store.collection<Ent>("tareas_corridas").find(), await store.collection<Ent>("orgs").find()];
    for (const o of await store.collection<Ent>("orgs").find()) {
      for (const c of ["jobs", "vistos_carpeta", "org_audit", "avisos", "conexiones_carpeta"]) partes.push(await store.paraEmpresa(o.id).collection<Ent>(c).find());
    }
    return JSON.stringify(partes);
  };
  let previa = await foto();
  let quietas = 0;
  for (let i = 0; i < 400 && quietas < 6; i++) {
    await esperaReal(50);
    const actual = await foto();
    quietas = actual === previa ? quietas + 1 : 0;
    previa = actual;
  }
}

/** Una ronda: avanza el reloj 15 minutos y espera a que termine lo que disparó */
async function ronda(m: { store: Store }) {
  await vi.advanceTimersByTimeAsync(CUARTO);
  await reposo(m.store);
}

/** Conecta la carpeta externa por las dos rutas, como lo hace una persona */
async function conectar(m: Mundo, proveedor: "onedrive" | "google_drive") {
  const inicio = await m.llamar("POST", "carpeta/conectar", { cookie: m.admin, body: { proveedor, carpeta: CARPETA } });
  expect(inicio.status).toBe(200);
  const url = new URL(((await inicio.json()) as { url: string }).url);
  const vuelta = await m.llamar("GET", `carpeta/vuelta?code=cod-prueba&state=${encodeURIComponent(url.searchParams.get("state") ?? "")}`, { cookie: [m.admin, m.cookieDe(inicio)].join("; ") });
  expect(vuelta.headers.get("Location")).toMatch(/carpeta=conectada$/);
}

/** Variables de prueba y simulador puesto como `fetch` */
function simulado(proveedor: "onedrive" | "google_drive"): Sim {
  variablesCarpeta([proveedor]);
  const sim = simuladorCarpeta();
  vi.stubGlobal("fetch", sim.fetch);
  return sim;
}

/** Los `list` y `put` bajo la carpeta interna de entrada de una empresa */
function espiarEntrada(m: Mundo) {
  const list = vi.spyOn(m.storage, "list");
  const put = vi.spyOn(m.storage, "put");
  return {
    listados: (entrada: string) => list.mock.calls.filter((c) => String(c[0]).startsWith(entrada)),
    escrituras: (entrada: string) => put.mock.calls.filter((c) => String(c[0]).startsWith(entrada)),
  };
}

const nombres = (j: Ent) => (j.files as Reg[]).map((f) => f.name).sort();

let dbDos: PGlite;
let dbTres: PGlite;
beforeAll(async () => {
  dbDos = await PGlite.create();
  dbTres = await PGlite.create();
}, 120_000);
afterAll(async () => {
  await dbDos.close();
  await dbTres.close();
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
  vi.setSystemTime(new Date(X));
  vi.stubEnv("CAPABASE_APP_URL", APP_URL);
  vi.stubEnv("CAPABASE_OPERADOR_IPS", "");
  vi.stubEnv("CAPABASE_OPERADOR_EMAIL", "");
  vi.stubEnv("CAPABASE_COBRO", "");
});
afterEach(async () => {
  await esperaReal(20);
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  for (const d of temporales.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

describe("RF-78 · carpeta vigilada", { timeout: 60_000 }, () => {
  it("C1 · el admin activa la carpeta vigilada", async () => {
    const m = await mundo();
    expect(await m.ajustes()).not.toHaveProperty("carpetaVigilada");

    const res = await m.ajustar({ activa: true, ruta: " Entrada/ODE ", activadaPor: "usr_otro" });

    expect(res.status).toBe(200);
    expect((await m.ajustes()).carpetaVigilada).toEqual({ activa: true, ruta: "Entrada/ODE", activadaPor: m.adminId });
    const filas = (await m.bitacora()).filter((e) => e.action === "ajustes cambiados");
    expect(filas).toHaveLength(1);
    expect(filas[0].detail).toContain("carpeta vigilada");
    expect(filas[0].detail).not.toContain("[object Object]");
  });

  it("C2 · rol y ruta del ajuste", async () => {
    const m = await mundo();
    expect((await m.ajustar({ activa: true, ruta: "Entrada" }, m.editor)).status).toBe(403);
    expect(await m.ajustes()).not.toHaveProperty("carpetaVigilada");

    const antes = JSON.stringify(await m.ajustes());
    const mala = await m.ajustar({ activa: true, ruta: "../otra" });
    expect(mala.status).toBe(400);
    expect(await mala.json()).toEqual({ error: "Ruta no permitida" });
    expect(JSON.stringify(await m.ajustes())).toBe(antes);

    expect((await m.ajustar({ activa: true, ruta: "" })).status).toBe(200);
    expect((await m.ajustes()).carpetaVigilada.ruta).toBe("Entrada");
    expect((await m.ajustar({ activa: true, ruta: "Otra" })).status).toBe(200);
    expect((await m.ajustar({ activa: true })).status).toBe(200);
    expect((await m.ajustes()).carpetaVigilada.ruta).toBe("Entrada");
  });

  it("C3 · apagada por omisión no escribe nada", async () => {
    const m = await mundo();
    await m.dejar("ode-a.txt");

    await vi.advanceTimersByTimeAsync(4 * CUARTO);
    await reposo(m.store);

    expect(await m.corridas()).toEqual([]);
    expect(await m.jobs()).toEqual([]);
    expect(await m.vistos()).toEqual([]);

    // gemelo de presencia: el mismo mundo, activado, sí corre
    await m.activar();
    await ronda(m);
    expect(await m.corridas()).toHaveLength(1);
    expect(await m.jobs()).toHaveLength(1);
  });

  it("C4 · una ronda cada 15 minutos", async () => {
    const m = await mundo();
    await m.activar();

    await ronda(m);
    expect(await m.corridas()).toEqual([`${EVENTO}:2026-11-20T12:15`]);
    await ronda(m);
    expect(await m.corridas()).toEqual([`${EVENTO}:2026-11-20T12:15`, `${EVENTO}:2026-11-20T12:30`]);
  });

  it("C5 · dos servidores no repiten la ronda", async () => {
    const m = await mundo({ store: new PostgresStore(dbDos) });
    await m.activar();
    await m.dejar("ode-a.txt");
    await motor(new PostgresStore(dbDos), m.dir);

    await ronda(m);

    expect(await m.jobs()).toHaveLength(1);
    const avisos = await m.avisos();
    expect(avisos.map((a) => a.canal).sort()).toEqual(["app", "correo"]);
    expect(avisos.map((a) => a.uid)).toEqual([m.adminId, m.adminId]);
  });

  it("C6 · crea una operación en borrador", async () => {
    const m = await mundo();
    await m.activar();
    await m.dejar("ode-a.txt");
    const [item] = await m.col("catalog_items").find();
    // los datos de la prueba dan la propuesta de RF-66 que espera la ronda
    const { session } = (await m.app.login("admin@prueba.test", "secreta123")) as unknown as { session: Session };
    expect(await m.app.proposeFromFile(session, "t-intake", { name: "ode-a.txt", data: Buffer.from(ficha()) })).toMatchObject({ group: "11.111.111-1", title: "Cliente Prueba", selections: { grupos: item.id } });

    await ronda(m);

    const jobs = await m.jobs();
    expect(jobs).toHaveLength(1);
    const j = jobs[0];
    expect(j).toMatchObject({ templateId: "t-intake", name: "Cliente Prueba", selections: { grupos: item.id }, createdBy: m.adminId, outputs: [] });
    expect(["borrador", "documentos_cargados"]).toContain(j.status);
    expect(j.startedAt).toBeUndefined();
    expect(j.files).toHaveLength(1);
    expect(j.files[0]).toMatchObject({ name: "ode-a.txt", via: "folder" });
    expect((j.audit as Reg[]).filter((a) => a.action === TOMADOS)).toEqual([expect.objectContaining({ by: "carpeta vigilada" })]);
  });

  it("C7 · agrupa por RUT", async () => {
    const m = await mundo();
    await m.activar();
    await m.dejar("ode-a.txt");
    await m.dejar("anexo-a.txt");

    await ronda(m);

    const jobs = await m.jobs();
    expect(jobs).toHaveLength(1);
    expect(nombres(jobs[0])).toEqual(["anexo-a.txt", "ode-a.txt"]);
  });

  it("C8 · completa la operación sin procesar", async () => {
    for (const caso of ["sin procesar", "procesada", "dada de baja"] as const) {
      // el motor del caso anterior no sigue corriendo
      vi.clearAllTimers();
      const m = await mundo();
      await m.activar();
      await m.dejar("ode-a.txt");
      await ronda(m);
      const [primera] = await m.jobs();
      expect(primera, caso).toBeDefined();
      if (caso === "procesada") await m.col("jobs").update(primera.id, (j) => void (j.startedAt = new Date().toISOString()));
      if (caso === "dada de baja") expect((await m.llamar("DELETE", `jobs/${primera.id}`, { cookie: m.admin })).status).toBe(200);

      await m.dejar("anexo-b.txt");
      await ronda(m);

      const jobs = await m.jobs();
      if (caso === "sin procesar") {
        expect(jobs.map((j) => j.id), caso).toEqual([primera.id]);
        expect(nombres(jobs[0]), caso).toEqual(["anexo-b.txt", "ode-a.txt"]);
        continue;
      }
      const nuevas = jobs.filter((j) => j.id !== primera.id);
      expect(nuevas, caso).toHaveLength(1);
      expect(jobs, caso).toHaveLength(caso === "procesada" ? 2 : 1);
      expect(nombres(nuevas[0]), caso).toEqual(["anexo-b.txt"]);
      expect(nuevas[0].name, caso).toBe("Cliente Prueba");
      expect(Object.keys(nuevas[0].selections), caso).toEqual(["grupos"]);
    }
  });

  it("C9 · no procesa el mismo archivo dos veces", async () => {
    const almacenes: Array<[string, () => Promise<Store>]> = [
      ["MemoryStore", async () => new MemoryStore()],
      ["FileStore", async () => new FileStore(path.join(await temporal(), "db"))],
      ["PostgresStore", async () => new PostgresStore(dbTres)],
    ];
    for (const [nombre, crear] of almacenes) {
      const m = await mundo({ store: await crear() });
      await m.activar();
      await m.dejar("ode-a.txt");
      await m.dejar("anexo-a.txt");
      await ronda(m);
      const antes = await m.jobs();
      expect(antes, nombre).toHaveLength(1);
      expect(await m.vistos(), nombre).toHaveLength(2);
      const avisos = (await m.avisos()).length;
      expect(avisos, nombre).toBe(2);

      await ronda(m);

      expect(await m.corridas(), nombre).toHaveLength(2);
      const despues = await m.jobs();
      expect(despues.map((j) => [j.id, nombres(j)]), nombre).toEqual(antes.map((j) => [j.id, nombres(j)]));
      expect(await m.vistos(), nombre).toHaveLength(2);
      expect((await m.avisos()).length, nombre).toBe(avisos);
      // el motor de este almacén no sigue corriendo en el siguiente
      vi.clearAllTimers();
    }
  });

  it("C10 · lo que no se asocia queda a la vista", async () => {
    const m = await mundo();
    await m.activar();
    const archivos: Array<[string, string, string]> = [
      ["sin-rut.txt", "Nombre: Cliente Prueba\nGrupo Prueba", "No encontramos el RUT."],
      ["dos-rut.txt", "Nombre: Cliente Prueba\nRUT: 11.111.111-1\nRUT: 22.222.222-2\nGrupo Prueba", "Trae más de un RUT y no sabemos a cuál corresponde."],
      ["comprimido.zip", "PK contenido de prueba", "Este formato no está soportado. Usa PDF, Word, Excel, imágenes o texto."],
      ["sin-grupo.txt", "Nombre: Cliente Prueba\nRUT: 33.333.333-3", "Falta completar a mano: Grupos."],
    ];
    for (const [n, contenido] of archivos) await m.dejar(n, contenido);

    await ronda(m);

    expect(await m.jobs()).toEqual([]);
    const filas = await m.sinAsociar();
    expect(filas).toHaveLength(4);
    for (const [n, , motivo] of archivos) {
      const fila = filas.filter((f) => String(f.detail).startsWith(n));
      expect(fila, n).toHaveLength(1);
      expect(fila[0].detail, n).toContain(motivo);
    }
    for (const f of filas) {
      expect(f.detail).not.toContain("22.222.222-2");
      expect(f.detail).not.toContain("33.333.333-3");
    }
    // solo sin asociar también avisa (una vez)
    const app = (await m.avisos()).filter((a) => a.canal === "app");
    expect(app).toHaveLength(1);
    expect(app[0].cuerpo).toContain("Archivos asociados: 0. Archivos sin asociar: 4.");

    await ronda(m);
    expect(await m.corridas()).toHaveLength(2);
    expect(await m.sinAsociar()).toHaveLength(4);
  });

  it("C11 · no procesa ni aprueba ni toca el archivo", async () => {
    const m = await mundo();
    await m.activar();
    await m.dejar("ode-a.txt");

    await ronda(m);

    const jobs = await m.jobs();
    expect(jobs).toHaveLength(1);
    for (const j of jobs) {
      expect(["pendiente_revision", "aprobada", "generando", "generada"]).not.toContain(j.status);
      expect((j.steps as Reg[]).map((s) => s.status)).toEqual((j.steps as Reg[]).map(() => "pendiente"));
    }
    expect((await m.storage.get(`${m.entrada}/ode-a.txt`)).equals(Buffer.from(ficha()))).toBe(true);
  });

  it("C12 · avisa a los admins una vez por ronda", async () => {
    const m = await mundo();
    await m.persona("segundo@prueba.test", "admin");
    await m.activar();
    await m.dejar("ode-a.txt");

    await ronda(m);

    const [candado] = await m.corridas();
    expect(candado).toBe(`${EVENTO}:2026-11-20T12:15`);
    const avisos = await m.avisos();
    const admins = [m.adminId, "usr_segundo@prueba.test"];
    expect(avisos.map((a) => `${a.uid} ${a.canal}`).sort()).toEqual(admins.flatMap((u) => [`${u} app`, `${u} correo`]).sort());
    for (const a of avisos) {
      // el período del aviso (dentro de su clave) es el id del candado de la ronda
      expect(a.clave).toBe(createHash("sha256").update(`${EVENTO}|${m.oid}|${a.uid}|${candado}`).digest("hex"));
      expect(a.asunto).toBe("Llegaron archivos a la carpeta de entrada");
      expect(a.cuerpo).toBe(`Revisamos la carpeta de entrada de Empresa Prueba. Archivos asociados: 1. Archivos sin asociar: 0. Nada se aprobó: revisa los borradores en ${APP_URL}/inicio.`);
    }
    expect((catalogoAvisos as unknown as Record<string, Reg>)[EVENTO]).toMatchObject({ destinatarios: "admins", canales: ["app", "correo"], apagable: true });

    await ronda(m);
    expect(await m.corridas()).toHaveLength(2);
    expect(await m.avisos()).toHaveLength(4);
  });

  it("C13 · cuenta suspendida y cupo agotado", async () => {
    const m = await mundo();
    await m.activar();
    await m.dejar("ode-a.txt");
    // gemela activa: prueba que la ronda corrió
    const otra = await m.empresa("Empresa Dos", "admin2@prueba.test");
    await otra.activar();
    await otra.dejar("ode-a.txt");
    const cuenta = (await (await m.llamar("GET", "account", { cookie: m.admin })).json()) as { limites: { trabajosMes: number } };
    const sus = m.col("suscripciones");
    const [s] = await sus.find();
    await sus.update(s.id, (x) => {
      x.estado = "suspendida";
      x.suspendidaPor = "operador";
    });
    const espia = espiarEntrada(m);
    const auditoria = (await m.bitacora()).length;

    await ronda(m);

    expect(await otra.jobs()).toHaveLength(1);
    expect(espia.listados(`orgs/${m.oid}/carpeta`)).toEqual([]);
    expect(await m.jobs()).toEqual([]);
    expect(await m.vistos()).toEqual([]);
    expect(await m.avisos()).toEqual([]);
    expect(await m.bitacora()).toHaveLength(auditoria);

    // activa otra vez, con el cupo del mes agotado
    await sus.update(s.id, (x) => {
      x.estado = "prueba";
      delete x.suspendidaPor;
    });
    const marcas = m.col("operaciones_borradas");
    for (let i = 0; i < cuenta.limites.trabajosMes; i++) await marcas.insert({ id: `job_borrada_${i}`, createdAt: new Date().toISOString() });

    await ronda(m);

    expect(await m.jobs()).toEqual([]);
    expect(await m.vistos()).toEqual([]);

    // con cupo, la ronda siguiente lo vuelve a intentar
    for (const x of await marcas.find()) await marcas.remove(x.id);
    await ronda(m);
    expect(await m.jobs()).toHaveLength(1);
    expect(await m.vistos()).toHaveLength(1);
  });

  it("C14 · hasta 30 operaciones por ronda", async () => {
    const m = await mundo();
    for (const p of await m.store.collection<Ent>("planes").find()) await m.store.collection<Ent>("planes").update(p.id, (x) => void (x.limites.trabajosMes = 400));
    await m.activar();
    for (let i = 0; i < 31; i++) await m.dejar(`ode-${String(i).padStart(2, "0")}.txt`, ficha(rutDe(10_000_000 + i)));

    await ronda(m);

    expect(await m.jobs()).toHaveLength(30);
    expect(await m.vistos()).toHaveLength(30);

    await ronda(m);

    expect(await m.jobs()).toHaveLength(31);
    expect(await m.vistos()).toHaveLength(31);
  });

  it("C15 · un conector que falla no frena a las demás", async () => {
    const reportarError = vi.fn();
    const m = await mundo({ reportarError });
    await m.activar();
    await m.dejar("ode-a.txt");
    const otra = await m.empresa("Empresa Dos", "admin2@prueba.test");
    await otra.activar();
    await otra.dejar("ode-a.txt");
    const original = m.storage.list.bind(m.storage);
    vi.spyOn(m.storage, "list").mockImplementation(async (rel: string) => {
      if (rel.startsWith(m.entrada)) throw new Error("conector caído 321");
      return original(rel);
    });
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);

    await ronda(m);

    expect(await otra.jobs()).toHaveLength(1);
    expect(await m.vistos()).toEqual([]);
    expect(await m.jobs()).toEqual([]);
    expect(error.mock.calls.map((c) => c.map(String).join(" ")).filter((l) => l.includes(EVENTO)).length).toBeGreaterThan(0);
    expect(reportarError).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ origen: "tarea", ruta: `tarea ${EVENTO}` }));
    const todos = [...(await m.col("avisos").find()), ...(await otra.col("avisos").find())];
    expect(todos.length).toBeGreaterThan(0);
    expect(JSON.stringify(todos)).not.toContain("conector caído 321");
  });

  it("C16 · una creación que falla se reintenta", async () => {
    const store = new MemoryStore();
    const m = await mundo({ store });
    await m.activar();
    await m.dejar("ode-a.txt");
    await m.dejar("anexo-a.txt");
    const original = store.collection.bind(store);
    let fallas = 1;
    vi.spyOn(store, "collection").mockImplementation(((nombre: string) => {
      const col = original(nombre) as unknown as Record<string, any>;
      if (nombre !== "jobs") return col;
      return new Proxy(col, {
        get(t, p) {
          const v = Reflect.get(t, p);
          if (p === "insert")
            return async (x: unknown) => {
              if (fallas-- > 0) throw new Error("no se pudo crear (prueba)");
              return (v as (y: unknown) => unknown).call(t, x);
            };
          return typeof v === "function" ? v.bind(t) : v;
        },
      });
    }) as never);
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    await ronda(m);

    expect(fallas, "la creación se intentó y falló").toBeLessThanOrEqual(0);
    expect(await m.jobs()).toEqual([]);
    expect(await m.vistos()).toEqual([]);

    await ronda(m);

    const jobs = await m.jobs();
    expect(jobs).toHaveLength(1);
    expect(nombres(jobs[0])).toEqual(["anexo-a.txt", "ode-a.txt"]);
    expect(await m.vistos()).toHaveLength(2);
  });

  it("C17 · registro sin datos en claro y borrado en la baja", async () => {
    const m = await mundo();
    await m.activar();
    await m.dejar("ode-a.txt");
    await ronda(m);
    const filas = await m.vistos();
    expect(filas).toHaveLength(1);
    const texto = JSON.stringify(filas);
    for (const dato of ["ode-a.txt", "Entrada", "11.111.111-1", "111111111"]) expect(texto).not.toContain(dato);

    const baja = await m.llamar("DELETE", "org", { cookie: m.admin, body: { confirmacion: "Empresa Prueba" } });

    expect(baja.status).toBe(200);
    expect(await m.vistos()).toEqual([]);
  });

  it("C23 · con OneDrive lee la carpeta de entrada sin escribir en ella", async () => {
    const sim = simulado("onedrive");
    const m = await mundo();
    await conectar(m, "onedrive");
    await m.activar();
    sim.estado.siguienteId = "od-entrada-1";
    sim.poner(`${CARPETA}/Entrada/ode-a.txt`, ficha());
    const otro = sim.poner(`${CARPETA}/Entrada/Sub/otro.txt`, ficha("22.222.222-2"));
    sim.peticiones.length = 0;
    const espia = espiarEntrada(m);
    const contenidos = () => sim.peticiones.filter((p) => p.url.includes("/od-entrada-1/content")).length;

    await ronda(m);

    const jobs = await m.jobs();
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({ templateId: "t-intake", name: "Cliente Prueba", createdBy: m.adminId, outputs: [] });
    expect(jobs[0].files).toHaveLength(1);
    expect(jobs[0].files[0]).toMatchObject({ name: "ode-a.txt", via: "folder" });
    const alProveedor = sim.peticiones.filter((p) => p.url.includes("graph.microsoft.com") || p.url.includes("descarga.ejemplo"));
    expect(alProveedor.length).toBeGreaterThan(0);
    expect(alProveedor.filter((p) => p.metodo !== "GET")).toEqual([]);
    expect(sim.peticiones.filter((p) => p.url.includes(`/${otro.id}`))).toEqual([]);
    expect(espia.listados(m.entrada)).toEqual([]);
    expect(espia.escrituras(m.entrada)).toEqual([]);
    const pedidos = contenidos();
    expect(pedidos).toBe(1);
    const avisos = (await m.avisos()).length;
    expect(avisos).toBe(2);

    await ronda(m);

    expect(await m.corridas()).toHaveLength(2);
    expect((await m.jobs()).map((j) => [j.id, nombres(j)])).toEqual([[jobs[0].id, ["ode-a.txt"]]]);
    expect((await m.avisos()).length).toBe(avisos);
    expect(contenidos()).toBe(pedidos);
  });

  it("C24 · el acceso vencido al listar avisa como RF-77", async () => {
    const sim = simulado("onedrive");
    const reportarError = vi.fn();
    const m = await mundo({ reportarError });
    await conectar(m, "onedrive");
    await m.activar();
    sim.poner(`${CARPETA}/Entrada/ode-a.txt`, ficha());
    sim.estado.invalidGrant = true;

    await ronda(m);

    const [conexion] = await m.col("conexiones_carpeta").find();
    expect(conexion.estado).toBe("vencida");
    expect((await m.avisos("carpeta_vencida")).map((a) => `${a.uid} ${a.canal}`).sort()).toEqual([`${m.adminId} app`, `${m.adminId} correo`]);
    expect(await m.avisos()).toEqual([]);
    expect(await m.vistos()).toEqual([]);
    expect(await m.jobs()).toEqual([]);
    expect(reportarError).not.toHaveBeenCalled();

    sim.peticiones.length = 0;
    await ronda(m);
    expect(await m.corridas()).toHaveLength(2);
    expect(sim.peticiones).toEqual([]);
  });

  it("C25 · con Google Drive no se activa y con acceso vencido no se lee", async () => {
    // (a) conectada a Google Drive: no se activa; apagar sí se puede
    simulado("google_drive");
    const a = await mundo();
    await conectar(a, "google_drive");
    const no = await a.ajustar({ activa: true });
    expect(no.status).toBe(400);
    expect(await no.json()).toEqual({ error: "La carpeta vigilada todavía no funciona con Google Drive." });
    expect(await a.ajustes()).not.toHaveProperty("carpetaVigilada");
    expect((await a.ajustar({ activa: false })).status).toBe(200);
    vi.clearAllTimers();

    // (b) activa desde antes y después conectada a Google Drive; (c) activa con OneDrive vencida
    for (const caso of ["google_drive", "onedrive vencida"] as const) {
      const proveedor = caso === "google_drive" ? "google_drive" : "onedrive";
      const sim = simulado(proveedor);
      const m = await mundo();
      await m.activar();
      await conectar(m, proveedor);
      if (proveedor === "onedrive") {
        const col = m.col("conexiones_carpeta");
        const [c] = await col.find();
        await col.update(c.id, (x) => void (x.estado = "vencida"));
      }
      await m.dejar("ode-a.txt");
      // gemela sin carpeta externa: prueba que la ronda corrió
      const otra = await m.empresa("Empresa Dos", "admin2@prueba.test");
      await otra.activar();
      await otra.dejar("ode-a.txt");
      sim.peticiones.length = 0;
      const espia = espiarEntrada(m);
      const antes = { bitacora: (await m.bitacora()).length, avisos: (await m.col("avisos").find()).length };

      await ronda(m);

      expect(await otra.jobs(), caso).toHaveLength(1);
      expect(sim.peticiones, caso).toEqual([]);
      expect(espia.listados(m.entrada), caso).toEqual([]);
      expect(await m.jobs(), caso).toEqual([]);
      expect(await m.vistos(), caso).toEqual([]);
      expect(await m.bitacora(), caso).toHaveLength(antes.bitacora);
      expect(await m.col("avisos").find(), caso).toHaveLength(antes.avisos);
      vi.clearAllTimers();
    }
  });
});
