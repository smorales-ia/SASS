/**
 * Tarea 67 · bloque 5 · RF-82 · correcciones que se repiten (C1 a C10, C13, C14 y C22 a C25). Pack de prueba sin términos
 * del rubro en lo que mide el núcleo, `MemoryStore`, `LocalStorage` temporal y el lector local (`LocalGateway`, sin IA ni
 * red). Datos inventados (RN-12).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { existsSync, promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import type { Job, Pack, Session } from "../src/types";

const LEIDO = "ING COMERCIAL";
const NUEVO = "Ingeniero comercial";
const OTRO = "Ingeniera comercial";
const CAMPO = "cliente.profesion";
const NO_ENCONTRADO = { error: "No encontramos lo que buscas" };
const SIN_ROL = { error: "Tu rol no permite esta acción" };
const YA_RESPONDIDA = { error: "Esta propuesta ya se respondió." };

const LINEAS: Record<string, string> = {
  "Profesión": "ING COMERCIAL",
  Nombre: "Persona Inventada",
  Folio: "F-100",
  RUT: "11.111.111-1",
  Precio: "2400",
  Fecha: "01-02-2026",
  Plazo: "240",
  Tasa: "4.5",
};
const ficha = (cambios: Record<string, string | null> = {}) =>
  Object.entries({ ...LINEAS, ...cambios })
    .filter(([, v]) => v !== null)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");

type Registro = {
  id: string;
  orgId: string;
  userId: string;
  field: string;
  from: string;
  to: string;
  jobIds: string[];
  status: "contando" | "propuesta" | "aceptada" | "descartada";
  createdAt: string;
  updatedAt: string;
  decidedBy?: string;
  decidedAt?: string;
};
type Dato = { value: string | null; origin: string; equivalence?: { id: string; from: string }; sourceFileId?: string; quote?: string; requiresConfirmation: boolean; confirmed: boolean; history: Array<{ from: string | null; to: string | null }> };
type Fila = { id: string; at: string; by: string; action: string; detail?: string };

function packPrueba(conEquivalencias = true): Pack {
  const campo = (key: string, label: string, type: string) => ({ key, label, type: type as never, aliases: [label] });
  const fields = [
    campo(CAMPO, "Profesión", "text"),
    campo("cliente.nombre", "Nombre", "text"),
    campo("cliente.folio", "Folio", "text"),
    campo("cliente.rut", "RUT", "rut"),
    campo("precio", "Precio", "money"),
    campo("fecha", "Fecha", "date"),
    campo("plazo", "Plazo", "number"),
    campo("tasa", "Tasa", "percent"),
  ];
  return {
    id: "equivalencias",
    name: "Pack de equivalencias",
    branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
    documentTypes: [],
    fields,
    catalogs: [],
    templates: [{ id: "doc", name: "Documento", description: "Plantilla de prueba", category: "Pruebas", mode: "fixed", review: "required", fields: fields.map((f) => f.key) }],
    ...(conEquivalencias ? { equivalences: { exclude: ["cliente.nombre", "cliente.folio"] } } : {}),
  };
}

type Handlers = ReturnType<typeof createHandlers>;
async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie, origin: "http://localhost" } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

async function cuerpoDe(res: Response, estado = 200) {
  const texto = await res.text();
  expect(res.status, texto).toBe(estado);
  return JSON.parse(texto) as Record<string, any>;
}

const carpetas: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function armar(o: { sinEquivalencias?: boolean } = {}) {
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "equivalencias-"));
  carpetas.push(tmp);
  const store = new MemoryStore();
  const app = new Capabase({
    pack: packPrueba(!o.sinEquivalencias),
    dataDir: tmp,
    store,
    storage: new LocalStorage(path.join(tmp, "files")),
    gateway: new LocalGateway(),
    secret: "secreto-de-prueba",
    correo: { proveedor: "consola", enviar: async () => undefined },
  });
  await app.whenReady();
  const h = createHandlers(app);

  const empresa = async (orgName: string, email: string) => {
    const res = await llamar(h, "POST", "auth/register", { body: { orgName, name: orgName, email, password: "secreta123" } });
    expect(res.status).toBe(201);
    const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0];
    const oid = ((await res.json()) as { org: { id: string } }).org.id;
    const { session } = await app.login(email, "secreta123");
    return { cookie, oid, session };
  };
  const base = await empresa("Estudio Prueba", "admin@prueba.test");
  const persona = async (id: string, email: string, role: string) => {
    await store.collection<{ id: string }>("users").insert({ id, orgId: base.oid, email, name: id, role, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString() } as never);
    const res = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta123" } });
    expect(res.status).toBe(200);
    const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0];
    const { session } = await app.login(email, "secreta123");
    return { id, cookie, session };
  };
  const editora = await persona("usr_editora", "editora@prueba.test", "editor");
  const editor2 = await persona("usr_editor2", "editor2@prueba.test", "editor");
  const lector = await persona("usr_lector", "lector@prueba.test", "lector");
  const admin = { cookie: base.cookie, session: base.session };

  const registros = () => store.paraEmpresa(base.oid).collection<Registro>("equivalencias").find();
  const bitacora = () => store.paraEmpresa(base.oid).collection<Fila>("org_audit").find();

  const esperarRevision = async (id: string, desde: number) => {
    for (let i = 0; i < 400; i++) {
      const j = await app.getJob(admin.session, id);
      if (j.status === "pendiente_revision" && j.audit.filter((a) => a.action === "datos leídos").length > desde) return j;
      if (j.status.startsWith("error")) break;
      await new Promise((r) => setTimeout(r, 20));
    }
    throw new Error(`el trabajo ${id} no quedó en revisión`);
  };
  /** «Un trabajo leído» de la spec */
  const leer = async (contenido = ficha()) => {
    const creado = await app.createJob(editora.session, { templateId: "doc", name: "Operación Prueba" });
    await app.addFiles(editora.session, creado.id, [{ name: "ficha.txt", data: Buffer.from(contenido) }]);
    await app.process(editora.session, creado.id);
    return esperarRevision(creado.id, 0);
  };
  const releer = async (id: string) => {
    const antes = (await app.getJob(admin.session, id)).audit.filter((a) => a.action === "datos leídos").length;
    await app.process(editora.session, id);
    return esperarRevision(id, antes);
  };
  const leerVarios = async (n: number, contenido = ficha()) => {
    const out: Job[] = [];
    for (let i = 0; i < n; i++) out.push(await leer(contenido));
    return out;
  };
  const dato = async (id: string, campo = CAMPO) => (await app.getJob(admin.session, id)).fields[campo] as unknown as Dato;
  const corregir = (quien: { session: Session }, id: string, value = NUEVO, campo = CAMPO) => app.reviewFields(quien.session, id, { [campo]: { value } });

  const propuestas = async (quien: { cookie: string }) => (await cuerpoDe(await llamar(h, "GET", "equivalences", { cookie: quien.cookie }))).proposals as Array<{ id: string; field: string; from: string; to: string }>;
  const guardadas = async (quien: { cookie: string }) => cuerpoDe(await llamar(h, "GET", "equivalences/accepted", { cookie: quien.cookie }));
  const aceptar = (quien: { cookie: string }, id: string) => llamar(h, "POST", `equivalences/${id}/accept`, { cookie: quien.cookie });
  const descartar = (quien: { cookie: string }, id: string) => llamar(h, "POST", `equivalences/${id}/dismiss`, { cookie: quien.cookie });
  const quitar = (quien: { cookie: string }, id: string) => llamar(h, "DELETE", `equivalences/${id}`, { cookie: quien.cookie });

  /** Tres trabajos leídos y corregidos por la misma persona; devuelve la propuesta que le queda */
  const proponer = async (quien: { cookie: string; session: Session } = editora, value = NUEVO, jobs?: Job[]) => {
    const tres = jobs ?? (await leerVarios(3));
    for (const j of tres) await corregir(quien, j.id, value);
    const lista = await propuestas(quien);
    expect(lista, "la propuesta de la persona").toHaveLength(1);
    return { id: lista[0]!.id, jobs: tres };
  };
  /** La equivalencia aceptada de C4 */
  const aceptada = async () => {
    const p = await proponer();
    await cuerpoDe(await aceptar(editora, p.id));
    return p;
  };

  return { app, store, h, oid: base.oid, empresa, admin, editora, editor2, lector, registros, bitacora, leer, releer, leerVarios, dato, corregir, propuestas, guardadas, aceptar, descartar, quitar, proponer, aceptada };
}

describe("RF-82 · conteo y propuesta", () => {
  it("C1 · tres correcciones iguales proponen la equivalencia", async () => {
    const m = await armar();
    const jobs = await m.leerVarios(3);
    expect(await m.dato(jobs[0]!.id)).toMatchObject({ value: LEIDO, origin: "heuristic" });
    await m.corregir(m.editora, jobs[0]!.id);
    expect(await m.propuestas(m.editora)).toEqual([]);
    await m.corregir(m.editora, jobs[1]!.id);
    expect(await m.propuestas(m.editora)).toEqual([]);
    await m.corregir(m.editora, jobs[2]!.id);
    const lista = await m.propuestas(m.editora);
    const registros = await m.registros();
    expect(registros).toHaveLength(1);
    expect(registros[0]).toMatchObject({ status: "propuesta", userId: "usr_editora", field: CAMPO, from: LEIDO, to: NUEVO });
    expect(registros[0]!.jobIds).toEqual(jobs.map((j) => j.id));
    expect(lista).toStrictEqual([{ id: registros[0]!.id, field: CAMPO, label: "Profesión", from: LEIDO, to: NUEVO }]);
  }, 60_000);

  it("C2 · solo cuenta la misma persona, desde el valor leído y hacia el mismo valor nuevo", async () => {
    const variantes: Record<string, (m: Awaited<ReturnType<typeof armar>>) => Promise<void>> = {
      "a · otra persona corrige el tercero": async (m) => {
        const [a, b, c] = await m.leerVarios(3);
        await m.corregir(m.editora, a!.id);
        await m.corregir(m.editora, b!.id);
        await m.corregir(m.editor2, c!.id);
      },
      "b · el tercer valor es otro": async (m) => {
        const [a, b, c] = await m.leerVarios(3);
        await m.corregir(m.editora, a!.id);
        await m.corregir(m.editora, b!.id);
        await m.corregir(m.editora, c!.id, "Ing. comercial");
      },
      "c · en el tercero se corrige dos veces": async (m) => {
        const [a, b, c] = await m.leerVarios(3);
        await m.corregir(m.editora, a!.id);
        await m.corregir(m.editora, b!.id);
        await m.corregir(m.editora, c!.id, "Contador");
        await m.corregir(m.editora, c!.id);
      },
      "d · el tercero no traía el valor": async (m) => {
        const [a, b] = await m.leerVarios(2);
        const c = await m.leer(ficha({ "Profesión": null }));
        expect((await m.dato(c.id))?.value ?? null).toBeNull();
        await m.corregir(m.editora, a!.id);
        await m.corregir(m.editora, b!.id);
        await m.corregir(m.editora, c.id);
      },
    };
    for (const [nombre, hacer] of Object.entries(variantes)) {
      const m = await armar();
      await hacer(m);
      expect(await m.propuestas(m.editora), nombre).toEqual([]);
      expect(await m.propuestas(m.editor2), nombre).toEqual([]);
      const registros = await m.registros();
      expect(registros.filter((r) => r.status === "propuesta"), nombre).toEqual([]);
      // gemelo de presencia: las dos primeras correcciones sí contaron
      expect(registros.find((r) => r.userId === "usr_editora" && r.from === LEIDO && r.to === NUEVO)?.jobIds, nombre).toHaveLength(2);
    }
  }, 120_000);

  it("C3 · RUT, montos, fechas, números, porcentajes y campos excluidos nunca cuentan", async () => {
    const excluidos: Record<string, string> = {
      "cliente.rut": "22.222.222-2",
      precio: "2500",
      fecha: "2026-03-01",
      plazo: "300",
      tasa: "5.1",
      "cliente.nombre": "Otra Persona",
      "cliente.folio": "F-200",
    };
    const m = await armar();
    const jobs = await m.leerVarios(3);
    for (const j of jobs) {
      for (const campo of Object.keys(excluidos)) {
        const d = await m.dato(j.id, campo);
        expect(d.value, campo).not.toBeNull();
        expect(d.origin, campo).toBe("heuristic");
      }
      for (const [campo, value] of Object.entries(excluidos)) await m.corregir(m.editora, j.id, value, campo);
    }
    expect(await m.propuestas(m.editora)).toEqual([]);
    // gemelo de presencia: en los mismos trabajos el campo elegible sí cuenta, y es el único
    for (const j of jobs) await m.corregir(m.editora, j.id);
    expect((await m.registros()).map((r) => r.field)).toEqual([CAMPO]);

    const sin = await armar({ sinEquivalencias: true });
    for (const j of await sin.leerVarios(3)) await sin.corregir(sin.editora, j.id);
    expect(await sin.registros()).toEqual([]);
  }, 90_000);
});

describe("RF-82 · aceptar y aplicar", () => {
  it("C4 · aceptar guarda la equivalencia de la empresa", async () => {
    const m = await armar();
    const { id } = await m.proponer();
    expect(await cuerpoDe(await m.aceptar(m.editora, id))).toStrictEqual({ id, status: "aceptada" });
    const [registro] = await m.registros();
    expect(registro).toMatchObject({ id, status: "aceptada", decidedBy: "editora@prueba.test" });
    expect(registro!.decidedAt).toMatch(/^\d{4}-\d{2}-\d{2}T.*Z$/);
    const filas = (await m.bitacora()).filter((e) => e.action === "equivalencia guardada");
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({ by: "editora@prueba.test", detail: "Profesión" });
    expect(JSON.stringify(filas)).not.toContain(LEIDO);
    expect(JSON.stringify(filas)).not.toContain(NUEVO);
    expect(await m.propuestas(m.editora)).toEqual([]);
  }, 60_000);

  it("C5 · las lecturas futuras aplican la equivalencia con su origen", async () => {
    const m = await armar();
    const previo = await m.leer();
    const propio = await m.leer();
    const { id } = await m.aceptada();
    await m.corregir(m.editora, propio.id, "Contadora");

    const nuevo = await m.leer();
    const d = await m.dato(nuevo.id);
    expect(d).toMatchObject({ value: NUEVO, origin: "equivalence", equivalence: { id, from: LEIDO } });
    expect(d.sourceFileId).toBe(nuevo.files[0]!.id);
    expect(d.quote).toContain(LEIDO);

    const otro = await m.leer(ficha({ "Profesión": "CONTADOR" }));
    expect(await m.dato(otro.id)).toMatchObject({ value: "CONTADOR", origin: "heuristic" });

    expect(await m.dato(previo.id)).toMatchObject({ value: LEIDO, origin: "heuristic" });
    await m.releer(previo.id);
    expect(await m.dato(previo.id)).toMatchObject({ value: NUEVO, origin: "equivalence" });
    await m.releer(propio.id);
    expect(await m.dato(propio.id)).toMatchObject({ value: "Contadora", origin: "user" });
  }, 90_000);

  it("C6 · el dato con equivalencia se corrige como cualquier otro", async () => {
    const m = await armar();
    await m.aceptada();
    const job = await m.leer();
    expect(await m.dato(job.id)).toMatchObject({ value: NUEVO, origin: "equivalence" });
    const antes = await m.registros();
    await m.corregir(m.editora, job.id, OTRO);
    const d = await m.dato(job.id);
    expect(d).toMatchObject({ value: OTRO, origin: "user" });
    expect(d.history.at(-1)).toMatchObject({ from: NUEVO, to: OTRO });
    expect(await m.registros()).toEqual(antes);
  }, 60_000);

  it("C7 · la equivalencia no confirma el dato", async () => {
    // el rótulo en una línea y el valor en la siguiente se lee con confianza 0,5: dudoso según la regla de hoy
    const dudoso = ficha().replace(`Profesión: ${LEIDO}`, `Profesión:\n${LEIDO}`);
    const m = await armar();
    const antes = await m.leer(dudoso);
    expect(await m.dato(antes.id)).toMatchObject({ value: LEIDO, origin: "heuristic", requiresConfirmation: true, confirmed: false });
    await m.aceptada();
    const job = await m.leer(dudoso);
    expect(await m.dato(job.id)).toMatchObject({ value: NUEVO, origin: "equivalence", requiresConfirmation: true, confirmed: false });
  }, 60_000);
});

describe("RF-82 · descartar y reemplazar", () => {
  it("C8 · una propuesta descartada no vuelve", async () => {
    const m = await armar();
    const { id } = await m.proponer();
    expect(await cuerpoDe(await m.descartar(m.editora, id))).toStrictEqual({ id, status: "descartada" });
    const filas = (await m.bitacora()).filter((e) => e.action === "equivalencia descartada");
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({ detail: "Profesión" });
    expect(await m.propuestas(m.editora)).toEqual([]);
    const despues = await m.leer();
    expect(await m.dato(despues.id)).toMatchObject({ value: LEIDO, origin: "heuristic" });
    for (const j of await m.leerVarios(3)) await m.corregir(m.editora, j.id);
    expect(await m.propuestas(m.editora)).toEqual([]);
    expect((await m.registros()).map((r) => [r.id, r.status])).toEqual([[id, "descartada"]]);
  }, 90_000);

  it("C9 · una sola equivalencia aceptada por campo y valor leído", async () => {
    const m = await armar();
    // todos leídos antes de aceptar: después, la lectura ya no da el valor leído
    const deEditora = await m.leerVarios(3);
    const deOtro = await m.leerVarios(3);
    const una = await m.proponer(m.editora, NUEVO, deEditora);
    const dos = await m.proponer(m.editor2, OTRO, deOtro);
    await cuerpoDe(await m.aceptar(m.editora, una.id));
    await cuerpoDe(await m.aceptar(m.editor2, dos.id));
    const estados = Object.fromEntries((await m.registros()).map((r) => [r.id, r.status]));
    expect(estados).toEqual({ [una.id]: "descartada", [dos.id]: "aceptada" });
    const job = await m.leer();
    expect(await m.dato(job.id)).toMatchObject({ value: OTRO, origin: "equivalence" });

    const n = await armar();
    const a = await n.leerVarios(3);
    const b = await n.leerVarios(3);
    const de = await n.proponer(n.editora, NUEVO, a);
    await n.proponer(n.editor2, NUEVO, b); // gemelo de presencia: antes de aceptar, editor2 la ve
    await cuerpoDe(await n.aceptar(n.editora, de.id));
    expect(await n.propuestas(n.editor2)).toEqual([]);
  }, 120_000);
});

describe("RF-82 · errores de propuestas: nada se escribe", () => {
  it("C10 · rol, propuesta ajena, inexistente o ya respondida", async () => {
    const m = await armar();
    const { id } = await m.proponer();
    const otra = await m.leerVarios(3, ficha({ "Profesión": "CONTADOR" }));
    for (const j of otra) await m.corregir(m.editora, j.id, "Contadora");
    const segunda = (await m.propuestas(m.editora)).find((p) => p.id !== id);
    expect(segunda, "la segunda propuesta").toBeDefined();
    await cuerpoDe(await m.descartar(m.editora, segunda!.id));

    const foto = async () => ({ registros: await m.registros(), bitacora: await m.bitacora() });
    const antes = await foto();
    for (const accion of [m.aceptar, m.descartar]) {
      expect(await cuerpoDe(await accion(m.lector, id), 403)).toEqual(SIN_ROL);
      // el rol se mira antes de buscar (RO-118)
      expect(await cuerpoDe(await accion(m.lector, "eqv_inventada"), 403)).toEqual(SIN_ROL);
      expect(await cuerpoDe(await accion(m.editor2, id), 404)).toEqual(NO_ENCONTRADO);
      expect(await cuerpoDe(await accion(m.editora, "eqv_inventada"), 404)).toEqual(NO_ENCONTRADO);
      expect(await cuerpoDe(await accion(m.editora, segunda!.id), 409)).toEqual(YA_RESPONDIDA);
    }
    expect(await foto()).toEqual(antes);
    expect(await m.propuestas(m.lector)).toEqual([]);

    await cuerpoDe(await m.aceptar(m.editora, id));
    const aceptada = await foto();
    expect(await cuerpoDe(await m.aceptar(m.editora, id), 409)).toEqual(YA_RESPONDIDA);
    expect(await cuerpoDe(await m.descartar(m.editora, id), 409)).toEqual(YA_RESPONDIDA);
    expect(await foto()).toEqual(aceptada);
  }, 90_000);
});

/** Un registro puesto directo en la colección de empresa */
async function sembrar(store: MemoryStore, oid: string, id: string, status: Registro["status"], diasAtras = 0) {
  const fecha = new Date(Date.now() - diasAtras * 86_400_000).toISOString();
  await store
    .paraEmpresa(oid)
    .collection<Registro>("equivalencias")
    .insert({ id, orgId: oid, userId: "usr_editora", field: CAMPO, from: `LEIDO ${id}`, to: `NUEVO ${id}`, jobIds: [], status, createdAt: fecha, updatedAt: fecha });
}
const ids = async (store: MemoryStore, oid: string) => (await store.paraEmpresa(oid).collection<Registro>("equivalencias").find()).map((r) => r.id).sort();

describe("RF-82 · baja, rubro, guardadas y retención", () => {
  it("C13 · la baja de la empresa borra sus equivalencias", async () => {
    const m = await armar();
    const segunda = await m.empresa("Otra Prueba", "otra@prueba.test");
    for (const [oid, p] of [[m.oid, "uno"], [segunda.oid, "dos"]] as const) {
      await sembrar(m.store, oid, `eqv_${p}_aceptada`, "aceptada");
      await sembrar(m.store, oid, `eqv_${p}_propuesta`, "propuesta");
    }
    await m.app.deleteOrg(m.admin.session, "Estudio Prueba");
    expect(await ids(m.store, m.oid)).toEqual([]);
    expect(await ids(m.store, segunda.oid)).toEqual(["eqv_dos_aceptada", "eqv_dos_propuesta"]);
  });

  it("C14 · sin términos del rubro en lo común", async () => {
    const ruta = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "engine", "equivalencias.ts");
    expect(existsSync(ruta), "capabase_core/src/engine/equivalencias.ts existe").toBe(true);
    expect(await fs.readFile(ruta, "utf8")).not.toMatch(/notar|escritura|mutuari|conservador|abogad|comprador|deslinde|superficie|profesi|avalu|avalú/i);
  });

  it("C22 · la empresa ve sus equivalencias guardadas", async () => {
    const m = await armar();
    expect(await m.guardadas(m.editora)).toStrictEqual({ equivalences: [] });
    const deEditora = await m.leerVarios(3);
    const deOtro = await m.leerVarios(3);
    const { id } = await m.proponer(m.editora, NUEVO, deEditora);
    await m.proponer(m.editor2, OTRO, deOtro);
    await cuerpoDe(await m.aceptar(m.editora, id));
    const esperado = { equivalences: [{ id, field: CAMPO, label: "Profesión", from: LEIDO, to: NUEVO }] };
    for (const quien of [m.admin, m.editora, m.editor2, m.lector]) expect(await m.guardadas(quien)).toStrictEqual(esperado);
  }, 90_000);

  it("C23 · quitar una equivalencia la deja de aplicar sin tocar lo leído", async () => {
    const m = await armar();
    const { id } = await m.aceptada();
    const t = await m.leer();
    const antes = await m.dato(t.id);
    expect(antes).toMatchObject({ value: NUEVO, origin: "equivalence", equivalence: { id, from: LEIDO } });
    expect(await cuerpoDe(await m.quitar(m.editor2, id))).toStrictEqual({ ok: true });
    expect(await m.registros()).toEqual([]);
    const filas = (await m.bitacora()).filter((e) => e.action === "equivalencia quitada");
    expect(filas).toHaveLength(1);
    expect(filas[0]).toMatchObject({ by: "editor2@prueba.test", detail: "Profesión" });
    expect(JSON.stringify(filas)).not.toContain(LEIDO);
    expect(JSON.stringify(filas)).not.toContain(NUEVO);
    expect(await m.guardadas(m.editora)).toStrictEqual({ equivalences: [] });
    expect(await m.dato(t.id)).toEqual(antes);
    const despues = await m.leer();
    expect(await m.dato(despues.id)).toMatchObject({ value: LEIDO, origin: "heuristic" });
  }, 90_000);

  it("C24 · quitar pide rol de edición y una equivalencia aceptada de la empresa", async () => {
    const m = await armar();
    const deEditora = await m.leerVarios(3);
    const deOtro = await m.leerVarios(3);
    const { id } = await m.proponer(m.editora, NUEVO, deEditora);
    const suya = await m.proponer(m.editor2, OTRO, deOtro);
    await cuerpoDe(await m.aceptar(m.editora, id));
    const foto = async () => ({ registros: await m.registros(), bitacora: await m.bitacora() });
    const antes = await foto();
    expect(await cuerpoDe(await m.quitar(m.lector, id), 403)).toEqual(SIN_ROL);
    expect(await cuerpoDe(await m.quitar(m.editora, "eqv_inventada"), 404)).toEqual(NO_ENCONTRADO);
    expect(await cuerpoDe(await m.quitar(m.editor2, suya.id), 404)).toEqual(NO_ENCONTRADO);
    expect(await foto()).toEqual(antes);
    await cuerpoDe(await m.quitar(m.editora, id));
    const quitada = await foto();
    expect(await cuerpoDe(await m.quitar(m.editora, id), 404)).toEqual(NO_ENCONTRADO);
    expect(await foto()).toEqual(quitada);
  }, 90_000);

  it("C25 · la retención borra lo no aceptado y conserva las aceptadas", async () => {
    const TODOS = ["eqv_aceptada_vieja", "eqv_contando_vieja", "eqv_descartada_vieja", "eqv_propuesta_nueva", "eqv_propuesta_vieja"];
    const casos = [
      { nombre: "borrar", settings: { retentionDays: 30 }, quedan: ["eqv_aceptada_vieja", "eqv_propuesta_nueva"] },
      { nombre: "anonimizar", settings: { retentionDays: 30, retentionMode: "anonimizar" }, quedan: ["eqv_aceptada_vieja", "eqv_propuesta_nueva"] },
      { nombre: "indefinida", settings: { retentionDays: 0 }, quedan: TODOS },
    ];
    for (const c of casos) {
      const m = await armar();
      await m.store.collection<{ id: string; settings: Record<string, unknown> }>("orgs").update(m.oid, (o) => void Object.assign(o.settings, c.settings));
      await sembrar(m.store, m.oid, "eqv_contando_vieja", "contando", 31);
      await sembrar(m.store, m.oid, "eqv_propuesta_vieja", "propuesta", 31);
      await sembrar(m.store, m.oid, "eqv_descartada_vieja", "descartada", 31);
      await sembrar(m.store, m.oid, "eqv_aceptada_vieja", "aceptada", 31);
      await sembrar(m.store, m.oid, "eqv_propuesta_nueva", "propuesta", 29);
      expect(await ids(m.store, m.oid)).toEqual(TODOS);
      await m.app.purgeExpired();
      expect(await ids(m.store, m.oid), c.nombre).toEqual(c.quedan);
    }
  });
});
