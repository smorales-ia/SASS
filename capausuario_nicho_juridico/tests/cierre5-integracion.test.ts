/**
 * Tarea 67 · bloque 8 · INT-1 (C16 a C18): la tanda en el nicho jurídico con el pack real. Modo local (`LocalGateway`,
 * sin IA ni red), `MemoryStore`, carpeta temporal y correo doble: nunca un envío real. Muestras ficticias de `muestras/`
 * y datos inventados (RN-12).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { existsSync, readFileSync, promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "@capabase/core/server";
import type { Job, Session } from "@capabase/core";
import { pack } from "../lib/pack";

const RAIZ = path.join(__dirname, "..");
const MUESTRAS = path.join(RAIZ, "muestras", "Operación de ejemplo");
const WORD = path.join(RAIZ, "plantillas", "escritura-compraventa-mutuo.docx");
const TEXTO_FIJO = "Estimados:\n\nAdjuntamos la escritura de esta operación para su revisión.\n\nSaludos cordiales.";
/** La revisión de muestra de `flujo-escritura.test.ts`, sin la profesión */
const REVISION = {
  "comprador.nacionalidad": { value: "chilena" },
  "comprador.genero": { value: "Femenino" },
  "comprador.tipoCedula": { value: "Nacional" },
  "resolucion.fecha": { value: "27-06-2025" },
  "resolucion.region": { value: "O'Higgins" },
  "resolucion.numero": { value: "3155" },
  "inmueble.unidad": { value: "Lote número 55" },
  "credito.primerVencimiento": { value: "día diez del mes subsiguiente a la fecha de esta escritura" },
};

type Dato = { value: string | null; origin: string; equivalence?: { from: string }; requiresConfirmation: boolean; confirmed: boolean };
type JobE = Job & { envios?: Array<{ destinoNombre: string }>; noche?: unknown };

const carpetas: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true, maxRetries: 3 });
});

async function mundo() {
  for (const k of ["info", "warn"] as const) vi.spyOn(console, k).mockImplementation(() => undefined);
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-cierre5-"));
  carpetas.push(tmp);
  const store = new MemoryStore();
  const enviar = vi.fn(async (_m: unknown) => undefined);
  const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x", correo: { proveedor: "brevo", enviar }, demo: false });
  await app.whenReady();
  const h = createHandlers(app) as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>;
  const llamar = async <T = Record<string, unknown>>(metodo: string, ruta: string, cookie: string, body?: unknown, status = 200): Promise<T> => {
    const req = new Request(`http://localhost/api/${ruta}`, {
      method: metodo,
      headers: { cookie, origin: "http://localhost", ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const res = await h[metodo]!(req, { params: Promise.resolve({ path: ruta.split("/") }) });
    const texto = await res.text();
    expect(res.status, `${metodo} ${ruta}: ${texto}`).toBe(status);
    return JSON.parse(texto) as T;
  };
  const alta = await app.register({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "clave-segura" });
  const admin = alta.session;
  const oid = admin.org.id;
  const users = store.collection<{ id: string } & Record<string, unknown>>("users");
  const [yo] = await users.find();
  await users.insert({ ...yo, id: "usr_editora", email: "editora@prueba.test", name: "Editora Prueba", role: "editor" });
  // el pack declara términos (RF-55): la editora los acepta al entrar
  const res = await h.POST!(
    new Request("http://localhost/api/auth/login", { method: "POST", headers: { origin: "http://localhost", "Content-Type": "application/json" }, body: JSON.stringify({ email: "editora@prueba.test", password: "clave-segura", aceptaTerminos: true }) }),
    { params: Promise.resolve({ path: ["auth", "login"] }) },
  );
  expect(res.status, await res.clone().text()).toBe(200);
  const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0]!;
  const { session: editora } = await app.login("editora@prueba.test", "clave-segura");
  const [mutuaria] = await app.listCatalog(admin, "mutuarias");
  const [proyecto] = await app.listCatalog(admin, "proyectos");
  return { app, store, enviar, llamar, admin, editora, cookie, oid, mutuaria: mutuaria!, proyecto: proyecto! };
}
type Mundo = Awaited<ReturnType<typeof mundo>>;

async function esperar(app: Capabase, s: Session, id: string, estados: string[]) {
  for (let i = 0; i < 400; i++) {
    const j = await app.getJob(s, id);
    if (estados.includes(j.status)) return j;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`el trabajo no llegó a ${estados.join(" o ")}`);
}

/** Una escritura con las 4 muestras, leída hasta `pendiente_revision` */
async function leida(m: Mundo) {
  const { id } = await m.app.createJob(m.editora, { templateId: "escritura", name: "Camila Rojas Muñoz", selections: { mutuarias: m.mutuaria.id, proyectos: m.proyecto.id } });
  const nombres = (await fs.readdir(MUESTRAS)).filter((f) => !f.startsWith("Borrador") && !f.startsWith("Inscripciones"));
  expect(nombres).toHaveLength(4);
  await m.app.addFiles(m.editora, id, await Promise.all(nombres.map(async (name) => ({ name, data: await fs.readFile(path.join(MUESTRAS, name)) }))));
  await m.app.process(m.editora, id);
  const j = await esperar(m.app, m.editora, id, ["pendiente_revision", "error_extraccion"]);
  expect(j.status, j.error).toBe("pendiente_revision");
  return j;
}

async function aprobada(m: Mundo, id: string, revision: Record<string, { value: string }>) {
  await m.app.reviewFields(m.editora, id, revision);
  const j = await m.app.getJob(m.editora, id);
  const pend = Object.entries(j.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
  if (pend.length) await m.app.reviewFields(m.editora, id, Object.fromEntries(pend.map((k) => [k, { confirmed: true }])));
  await m.app.approve(m.editora, id);
  const g = await esperar(m.app, m.editora, id, ["generada", "error_generacion"]);
  expect(g.status, g.error).toBe("generada");
  return g;
}

const cola = async (m: Mundo) => m.store.collection<{ id: string; jobId: string }>("cola_trabajos").find();

describe("#67 INT-1 · nicho jurídico", { timeout: 120_000 }, () => {
  it("C16 · la profesión corregida tres veces llega a la escritura que se envía a la notaría", async () => {
    const m = await mundo();
    const encolar = vi.spyOn(m.app.cola, "encolar");
    const { id: matrizId } = await m.app.uploadMatrix(m.admin, "escritura", await fs.readFile(WORD), { mutuarias: m.mutuaria.id });
    await m.app.setMatrixStatus(m.admin, "escritura", matrizId, "vigente");

    // (1)
    const ids: string[] = [];
    for (let i = 0; i < 3; i++) {
      const j = await leida(m);
      expect((j.fields["comprador.profesion"] as Dato).value).toBe("CONDUCTOR");
      await aprobada(m, j.id, { ...REVISION, "comprador.profesion": { value: "empleada" } });
      ids.push(j.id);
    }
    for (const id of ids) expect(encolar.mock.calls.map((c) => c[0]).filter((p) => p.jobId === id).map((p) => p.tipo), id).toEqual(["leer", "generar"]);
    for (let i = 0; i < 100 && (await cola(m)).length; i++) await new Promise((r) => setTimeout(r, 20));
    expect(await cola(m)).toEqual([]);

    // (2)
    const { proposals } = await m.llamar<{ proposals: Array<{ id: string; field: string; from: string; to: string }> }>("GET", "equivalences", m.cookie);
    const propuesta = proposals.find((p) => p.field === "comprador.profesion")!;
    expect(propuesta).toMatchObject({ field: "comprador.profesion", from: "CONDUCTOR", to: "empleada" });
    const numericos = new Set(pack.fields.filter((f) => f.type === "number" || f.type === "percent").map((f) => f.key));
    for (const p of proposals) {
      expect(["comprador.nombre", "operacion.numero"], p.field).not.toContain(p.field);
      expect(numericos.has(p.field), p.field).toBe(false);
    }
    const aceptada = await m.llamar<{ status: string }>("POST", `equivalences/${propuesta.id}/accept`, m.cookie);
    expect(aceptada.status).toBe("aceptada");
    expect(JSON.stringify(await m.llamar("GET", "equivalences/accepted", m.cookie))).toContain(propuesta.id);

    // (3)
    const cuarta = await leida(m);
    const profesion = cuarta.fields["comprador.profesion"] as Dato;
    expect([profesion.value, profesion.origin, profesion.equivalence?.from]).toEqual(["empleada", "equivalence", "CONDUCTOR"]);

    // (4)
    const g = await aprobada(m, cuarta.id, REVISION);
    const md = (await m.app.renderOutput(m.editora, g.id, g.outputs[0]!.id, "md")).data as string;
    expect(md).toContain("chilena, soltera, empleada");

    // (5) y (6)
    const notaria = await m.app.createCatalogItem(m.admin, "notarias", { nombre: "Notaría Prueba", correo: "notaria@destino.test" });
    await new Promise((r) => setTimeout(r, 100));
    m.enviar.mockClear();
    const envio = await m.llamar<{ texto: string }>("GET", `jobs/${g.id}/send`, m.cookie);
    await m.llamar("POST", `jobs/${g.id}/send`, m.cookie, { destinoId: notaria.id, texto: envio.texto });
    expect(m.enviar).toHaveBeenCalledTimes(1);
    const msg = m.enviar.mock.calls[0]![0] as { para: string; texto: string; adjuntos?: Array<{ nombre: string }> };
    expect(msg.para).toBe("notaria@destino.test");
    expect(msg.texto).toBe(TEXTO_FIJO);
    expect(msg.adjuntos).toHaveLength(1);
    expect(msg.adjuntos![0]!.nombre.endsWith(".docx")).toBe(true);
    const fin = (await m.app.getJob(m.editora, g.id)) as JobE;
    expect(fin.envios?.map((e) => e.destinoNombre)).toEqual(["Notaría Prueba"]);
    expect(fin.audit.filter((a) => a.action === "documento enviado")).toHaveLength(1);
  });

  it("C17 · sin la ODE no entra a la noche y dice cuál falta", async () => {
    const m = await mundo();
    // el estado que deja la habilitación del operador (la ruta la mide el núcleo)
    await m.store.collection<{ id: string } & Record<string, unknown>>("orgs").update(m.oid, (o) => void (o.trabajoNocturno = { habilitado: true, cambiadoEn: new Date().toISOString() }));
    const { id } = await m.app.createJob(m.editora, { templateId: "escritura", name: "Operación sin insumos", selections: { mutuarias: m.mutuaria.id, proyectos: m.proyecto.id } });
    // `POST jobs` exige elegir la mutuaria: la operación «sin mutuaria» se deja así en el registro guardado
    await m.store.paraEmpresa(m.oid).collection<{ id: string; selections?: Record<string, string>; selectionSnapshots?: unknown }>("jobs").update(id, (j) => {
      delete j.selections?.mutuarias;
      delete (j.selectionSnapshots as Record<string, unknown> | undefined)?.mutuarias;
    });
    const ode = pack.documentTypes.find((d) => d.id === "ode");
    expect(ode, "el pack trae el tipo de insumo «ode»").toBeDefined();

    const r = await m.llamar<{ cola: unknown[]; rechazadas: unknown[] }>("PUT", "night", m.cookie, { jobIds: [id] });

    expect(r.cola).toEqual([]);
    expect(r.rechazadas).toEqual([{ jobId: id, nombre: "Operación sin insumos", faltan: [ode!.name] }]);
    expect(((await m.app.getJob(m.editora, id)) as JobE).noche).toBeUndefined();
  });

  it("C18 · los enlaces de la tanda llevan a pantallas que existen y las compartidas conservan cada bloque", () => {
    const fuente = (rel: string) => {
      const archivo = path.join(RAIZ, rel);
      expect(existsSync(archivo), rel).toBe(true);
      return readFileSync(archivo, "utf8");
    };
    const contiene: Array<[string, string[]]> = [
      ["app/(app)/configuracion/empresa/page.tsx", ["@capabase/estructura/rutas/configuracion-empresa"]],
      ["../capa_estructura_sass/src/contenedores/configuracion/pagina-empresa.tsx", ["SeccionCarpeta", "carpetaVigilada"]],
      ["app/(app)/inicio/page.tsx", ["ResultadoNoche"]],
      ["app/(app)/mantenedores/page.tsx", ["export default"]],
      ["app/(app)/configuracion/plan/page.tsx", ["@capabase/estructura/rutas/configuracion-plan"]],
      ["app/precios/page.tsx", ["@capabase/estructura/rutas/precios"]],
      ["app/(app)/operaciones/page.tsx", ["ParaLaNoche", "BotonParaLaNoche"]],
      ["app/(app)/operaciones/[id]/page.tsx", ["CarpetaPendiente", "enviar-documento"]],
      ["app/(app)/operaciones/[id]/insumos/page.tsx", ["folderCopyError"]],
      ["app/(app)/operaciones/[id]/revision/page.tsx", ["BORRADOR_SIN_REVISAR", "equivalence-proposals"]],
      ["app/(app)/configuracion/documentos/page.tsx", ["equivalencias-guardadas"]],
      ["components/review/field-row.tsx", ['case "equivalence"']],
    ];
    for (const [rel, textos] of contiene) {
      const codigo = fuente(rel);
      for (const t of textos) expect(codigo, `${rel}: ${t}`).toContain(t);
    }
    expect((pack.catalogs ?? []).find((c) => c.id === "notarias")?.name).toBe("Notarías");
  });
});
