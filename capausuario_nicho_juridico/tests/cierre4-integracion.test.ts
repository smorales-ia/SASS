/**
 * Tarea 66 · bloque 7 · INT-1 (C3 a C15): la tanda de punta a punta en el nicho jurídico, con el pack real. Modo local
 * (`LocalGateway`, sin IA ni red), `MemoryStore`, carpeta temporal, `fetch` doble y correo doble: nunca un envío real.
 * Muestras ficticias de `muestras/` y datos inventados (RN-12).
 *
 * C3 a C9 comparten la operación M: cada caso parte de como la deja el anterior.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { existsSync, readFileSync, promises as fs } from "node:fs";
import ExcelJS from "exceljs";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "@capabase/core/server";
import { santiagoDay } from "@capabase/core/chile";
import type { Job, JobSummary } from "@capabase/core";
import { pack } from "../lib/pack";
import { gruposInicio, opcionesEtapa } from "../lib/etapas";
import { consultaOperaciones, filaOperacion, type FiltrosOperaciones } from "../lib/lista-operaciones";
import { consultaExportacion, mesInicial } from "../lib/reportes";
import { config, middleware } from "../middleware";

const RAIZ = path.join(__dirname, "..");
const MUESTRAS = path.join(RAIZ, "muestras", "Operación de ejemplo");
const BORRADOR = "Borrador notaría con diferencia - Rojas Muñoz.pdf";
const CBR = "Inscripciones CBR ejemplo - Rojas Muñoz.pdf";
const WORD = path.join(RAIZ, "plantillas", "escritura-compraventa-mutuo.docx");
const SECRETO = "s".repeat(40);
const MUTUARIA = "Administradora de Mutuos Ejemplo S.A.";
const COMPRADORA = "CAMILA ANDREA ROJAS MUÑOZ";
const CARATULA = "123456";
const ENLACE = "https://conservador.example/caratula/123456";
const ASUNTO_REVISION = "Un documento espera tu revisión";
const ASUNTO_VENCE = "Una fecha de vencimiento se acerca";
const VB = "Visto bueno del borrador de notaría";
const ROL = { error: "Tu rol no permite esta acción" };
const CLAVE_PERSONA = "secreta123";
const COTEJADOS = [
  ...["comprador.nombre", "comprador.rut", "comprador.estadoCivil", "comprador2.nombre", "comprador2.rut", "comprador2.estadoCivil", "vendedor.rut", "inmueble.rol", "precio", "ahorro", "subsidio.total", "credito.monto", "credito.plazo", "credito.tasa", "credito.dividendo", "resolucion.numero"],
  ...["credito.cae", "comprador.regimen", "comprador2.regimen", "fiador.nombre", "fiador.rut", "fiador.estadoCivil", "fiador.regimen", "resolucion.fecha", "resolucion.region"],
];

type JobE = Job & {
  stage?: string;
  stageHistory?: Array<{ stage: string; by: string; at: string }>;
  assignee?: string;
  plazos?: unknown;
  closing?: { status: string; error?: string };
  anonymizedAt?: string;
};
type CotejoE = { id: string; configId: string; fileName: string; reply: string; mailId?: string; correo?: Record<string, unknown>; items: Array<{ key: string; status: string }> };
type Envio = { para: string; asunto: string; texto: string; cc?: string; cabeceras?: Record<string, string> };
type Registro = { id: string; jobId?: string; attachmentPath?: string };
type LineaBitacora = { id: string; at: string; by: string; action: string; detail?: string; jobId?: string; jobName?: string };
type Llamada = { cookie?: string; body?: unknown; form?: FormData };

const carpetas: string[] = [];
async function limpiar() {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
}

/** Cada token de adjunto responde con sus bytes */
const adjuntos = new Map<string, Buffer>();
function entorno() {
  vi.stubEnv("CORREO_ENTRADA_DOMINIO", "entrada.prueba");
  vi.stubEnv("CORREO_ENTRADA_SECRETO", SECRETO);
  vi.stubEnv("BREVO_API_KEY", "k".repeat(20));
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: unknown) => {
      const a = adjuntos.get(String(url).split("/").pop() ?? "");
      return a ? new Response(new Uint8Array(a), { status: 200 }) : new Response("", { status: 404 });
    }),
  );
  vi.spyOn(console, "info").mockImplementation(() => undefined);
}
function sinEntorno() {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
}

async function muestras() {
  const nombres = (await fs.readdir(MUESTRAS)).filter((f) => !f.startsWith("Borrador") && !f.startsWith("Inscripciones"));
  expect(nombres).toHaveLength(4);
  return Promise.all(nombres.map(async (name) => ({ name, data: await fs.readFile(path.join(MUESTRAS, name)) })));
}

const formulario = (campo: string, nombre: string, data: Buffer, extra: Record<string, string> = {}) => {
  const f = new FormData();
  f.append(campo, new File([new Uint8Array(data)], nombre));
  for (const [k, v] of Object.entries(extra)) f.append(k, v);
  return f;
};

async function hasta<T>(leer: () => Promise<T>, listo: (x: T) => boolean): Promise<T> {
  let x = await leer();
  // vueltas y no reloj: C10 simula `Date`
  for (let i = 0; i < 600 && !listo(x); i++) {
    await new Promise((r) => setTimeout(r, 50));
    x = await leer();
  }
  expect(listo(x), "la tarea en segundo plano no terminó").toBe(true);
  return x;
}

/** La empresa A con admin, editora y lector, la empresa B, la mutuaria con su correo y la matriz vigente */
async function armar() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-cierre4-"));
  carpetas.push(tmp);
  const store = new MemoryStore();
  const storage = new LocalStorage(path.join(tmp, "files"));
  const enviar = vi.fn(async (_m: Envio) => undefined);
  const correo = { proveedor: "brevo" as const, enviar };
  const app = new Capabase({ pack, dataDir: tmp, store, storage, gateway: new LocalGateway(), secret: "x", correo, demo: false });
  await app.whenReady();
  const h = createHandlers(app);

  const llamar = async (metodo: string, ruta: string, init: Llamada = {}) => {
    const body = init.form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined);
    const req = new Request(`http://localhost/api/${ruta}`, {
      method: metodo,
      headers: {
        origin: "http://localhost",
        ...(init.cookie ? { cookie: init.cookie } : {}),
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body,
    });
    return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("?")[0].split("/") }) });
  };
  const ok = async <T = Record<string, unknown>>(metodo: string, ruta: string, init: Llamada = {}, estado = 200): Promise<T> => {
    const res = await llamar(metodo, ruta, init);
    const texto = await res.text();
    expect(res.status, `${metodo} ${ruta}: ${texto.slice(0, 300)}`).toBe(estado);
    return JSON.parse(texto) as T;
  };
  const cookieDe = (token: string) => `${sessionCookieName(pack.id)}=${encodeURIComponent(token)}`;
  const entrar = async (email: string) => {
    const res = await llamar("POST", "auth/login", { body: { email, password: CLAVE_PERSONA } });
    expect(res.status).toBe(200);
    return (res.headers.get("set-cookie") ?? "").split(";")[0];
  };

  const { session: s, token } = await app.register({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: CLAVE_PERSONA, aceptaTerminos: pack.legal?.version });
  const oid = s.org.id;
  const adminId = s.user.id;
  const admin = cookieDe(token);
  await store.collection<{ id: string; correoVerificado?: boolean }>("users").update(adminId, (u) => void (u.correoVerificado = true));
  s.user.correoVerificado = true;

  const invitar = async (email: string, name: string, role: "editor" | "lector") => {
    await ok("POST", "team", { cookie: admin, body: { email, name, role } }, 201);
    const enlace = enviar.mock.calls.map((c) => c[0]).filter((m) => m.para === email).at(-1);
    const t = /\/acceso\/invitacion\?t=([A-Za-z0-9_-]{43})/.exec(enlace?.texto ?? "")?.[1];
    expect(t, `invitación de ${email}`).toBeDefined();
    const persona = await ok<{ user: { id: string } }>("POST", `auth/invitation/${t}/accept`, { body: { name, password: CLAVE_PERSONA, aceptaTerminos: true } }, 201);
    return persona.user.id;
  };
  const editoraId = await invitar("editora@prueba.test", "Editora Prueba", "editor");
  const lectorId = await invitar("lector@prueba.test", "Lector Prueba", "lector");
  const editora = await entrar("editora@prueba.test");
  const lector = await entrar("lector@prueba.test");

  const b = await app.register({ orgName: "Otra Prueba", name: "Admin B", email: "admin-b@prueba.test", password: CLAVE_PERSONA, aceptaTerminos: pack.legal?.version });
  const adminB = cookieDe(b.token);

  const [mutuaria] = await app.listCatalog(s, "mutuarias");
  const [proyecto] = await app.listCatalog(s, "proyectos");
  expect(mutuaria.data.nombre).toBe(MUTUARIA);
  await app.updateCatalogItem(s, "mutuarias", mutuaria.id, { correoVistoBueno: "vb@mutuaria.prueba" });
  const matriz = await ok<{ id: string }>("POST", "templates/escritura/matrices", { cookie: admin, form: formulario("file", "matriz.docx", await fs.readFile(WORD), { mutuarias: mutuaria.id }) }, 201);
  await ok("PATCH", `templates/escritura/matrices/${matriz.id}`, { cookie: admin, body: { status: "vigente" } });

  const leer = async (id: string) => (await ok<JobE>("GET", `jobs/${id}`, { cookie: editora }));
  const confirmarPendientes = async (id: string) => {
    const j = await leer(id);
    const pend = Object.entries(j.fields).filter(([, f]) => f.requiresConfirmation && !f.confirmed).map(([k]) => k);
    if (pend.length) await ok("PATCH", `jobs/${id}/fields`, { cookie: editora, body: { changes: Object.fromEntries(pend.map((k) => [k, { confirmed: true }])) } });
  };
  const campos = (id: string, valores: Record<string, string>) => ok("PATCH", `jobs/${id}/fields`, { cookie: editora, body: { changes: Object.fromEntries(Object.entries(valores).map(([k, value]) => [k, { value }])) } });

  /** C3 (1): la crea el admin y se asigna a la editora */
  const crear = async () => {
    const creado = await ok<JobE>("POST", "jobs", { cookie: admin, body: { templateId: "escritura", name: "Camila Rojas Muñoz", selections: { mutuarias: mutuaria.id, proyectos: proyecto.id } } }, 201);
    await ok("PATCH", `jobs/${creado.id}`, { cookie: admin, body: { assignee: editoraId } });
    return creado.id;
  };
  /** C3 (2): la editora agrega las muestras y la procesa */
  const procesar = async (id: string) => {
    await app.addFiles((await app.login("editora@prueba.test", CLAVE_PERSONA)).session, id, await muestras());
    await ok("POST", `jobs/${id}/process`, { cookie: editora });
    const j = await hasta(() => leer(id), (x) => ["pendiente_revision", "error_extraccion"].includes(x.status));
    expect(j.status, j.error).toBe("pendiente_revision");
  };
  /** C3 (3): revisión de muestra y aprobación */
  const generar = async (id: string) => {
    await campos(id, {
      "comprador.profesion": "empleada",
      "comprador.nacionalidad": "chilena",
      "comprador.genero": "Femenino",
      "comprador.tipoCedula": "Nacional",
      "resolucion.fecha": "27-06-2025",
      "resolucion.region": "O'Higgins",
      "resolucion.numero": "3155",
      "inmueble.unidad": "Lote número 55",
      "credito.primerVencimiento": "día diez del mes subsiguiente a la fecha de esta escritura",
    });
    await confirmarPendientes(id);
    await ok("POST", `jobs/${id}/approve`, { cookie: editora });
    const j = await hasta(() => leer(id), (x) => ["generada", "error_generacion"].includes(x.status));
    expect(j.status, j.error).toBe("generada");
  };
  const operacion = async () => {
    const id = await crear();
    await procesar(id);
    await generar(id);
    return id;
  };

  const direccion = (await ok<{ address: string }>("GET", "inbox", { cookie: editora })).address;
  const aviso = async (o: { messageId: string; asunto: string; de?: string; nombre?: string; data: Buffer }) => {
    const tokenAdjunto = `tok-${o.messageId.replace(/[^a-z0-9]/gi, "")}`;
    adjuntos.set(tokenAdjunto, o.data);
    const nombre = o.nombre ?? "borrador.pdf";
    await ok("POST", `entrada/correo/${SECRETO}`, {
      body: {
        items: [
          {
            MessageId: o.messageId,
            From: { Address: o.de ?? "vb@mutuaria.prueba" },
            Recipients: [direccion],
            Subject: o.asunto,
            RawTextBody: "Adjunto el borrador",
            Attachments: [{ Name: nombre, ContentType: nombre.endsWith(".pdf") ? "application/pdf" : "text/plain", ContentLength: o.data.length, DownloadToken: tokenAdjunto }],
          },
        ],
      },
    });
  };
  const avisoBorrador = async (messageId: string, asunto: string, de?: string) => aviso({ messageId, asunto, de, data: await fs.readFile(path.join(MUESTRAS, BORRADOR)) });

  const cotejos = async (id: string) => (await leer(id)).comparisons as unknown as CotejoE[];
  const lineas = () => store.paraEmpresa(oid).collection<LineaBitacora>("org_audit").find();
  const correos = () => store.paraEmpresa(oid).collection<Registro>("correos_entrada").find();
  const avisosDe = async (uid: string, evento: string) => (await app.avisos.listar(oid, uid)).items.filter((a) => a.evento === evento);
  const enviados = () => enviar.mock.calls.map((c) => c[0]);
  /** Envíos de respuesta: los que no son un aviso del catálogo de los que estos caminos emiten */
  const respuestas = () => enviados().filter((m) => m.asunto !== ASUNTO_REVISION && m.asunto !== ASUNTO_VENCE);
  // registro e invitaciones ya pasaron por el doble: se mide desde aquí
  enviar.mockClear();
  const selections = { mutuarias: mutuaria.id, proyectos: proyecto.id };
  return { app, store, storage, selections, oid, adminId, editoraId, lectorId, admin, editora, lector, adminB, llamar, ok, leer, campos, confirmarPendientes, crear, procesar, generar, operacion, aviso, avisoBorrador, cotejos, lineas, correos, avisosDe, enviar, enviados, respuestas, entrar };
}
type Mundo = Awaited<ReturnType<typeof armar>>;

const destinoDeAviso = (cuerpo: string) => new URL(/https:\/\/app\.prueba\S+?(?=\.?(\s|$))/.exec(cuerpo)![0]);

describe("INT-1 · cierre 4 · la operación M de punta a punta", () => {
  let m: Mundo;
  let M = "";
  let tokenSeguimiento = "";
  const enlaces: { revision?: URL; vencimiento?: URL } = {};

  beforeAll(async () => {
    entorno();
    m = await armar();
  }, 60_000);
  afterAll(async () => {
    sinEntorno();
    await limpiar();
  });

  it("C3 · el visto bueno por correo, sus respuestas y el reenvío de la abogada llevan la operación a Visto bueno dado", async () => {
    M = await m.crear();
    let j = await m.leer(M);
    expect(j.stage).toBe("en_preparacion");
    expect(j.assignee).toBe(m.editoraId);
    await m.procesar(M);
    expect((await m.leer(M)).stage).toBe("por_revisar");
    await m.generar(M);
    expect((await m.leer(M)).stage).toBe("escritura_lista");
    const carpeta = await m.ok("GET", `jobs/${M}/folder`, { cookie: m.editora });

    // (4) el correo de la mutuaria
    await m.avisoBorrador("<m1@mutuaria.prueba>", "Borrador Rojas");
    j = await m.leer(M);
    expect(j.stage).toBe("en_visto_bueno");
    let cs = await m.cotejos(M);
    expect(cs).toHaveLength(1);
    expect(cs[0].configId).toBe("visto-bueno");
    expect(typeof cs[0].mailId).toBe("string");
    expect(cs[0].correo).toMatchObject({ messageId: "<m1@mutuaria.prueba>", asunto: "Borrador Rojas", de: "vb@mutuaria.prueba" });
    expect(cs[0].correo).not.toHaveProperty("deMiembro");
    for (const item of cs[0].items) expect(COTEJADOS, item.key).toContain(item.key);
    expect(cs[0].items.find((i) => i.key === "credito.monto")?.status).toBeDefined();
    expect(cs[0].items.find((i) => i.key === "credito.monto")?.status).not.toBe("match");
    const stats = await m.ok<{ byStage: Record<string, number> }>("GET", "stats", { cookie: m.editora });
    expect(stats.byStage.en_visto_bueno).toBe(1);
    expect(gruposInicio(stats.byStage).find((g) => g.rotulo === "Vistos buenos pendientes")?.total).toBe(1);

    // (5) la respuesta con observaciones
    const ruta1 = `jobs/${M}/compare/${cs[0].id}/reply`;
    expect(await m.ok("GET", ruta1, { cookie: m.editora })).toMatchObject({ para: "vb@mutuaria.prueba", tipo: "observaciones", asunto: "Re: Borrador Rojas", enCadena: true });
    await m.ok("POST", ruta1, { cookie: m.editora, body: { texto: cs[0].reply, tipo: "observaciones" } });
    expect((await m.leer(M)).stage).toBe("con_reparos");
    expect(m.respuestas()).toHaveLength(1);
    expect(m.respuestas()[0].cabeceras?.["In-Reply-To"]).toBe("<m1@mutuaria.prueba>");
    expect(m.respuestas()[0].cc).toBe("editora@prueba.test");

    // (6) el reenvío de la editora
    await m.avisoBorrador("<m2@prueba.test>", "RV: Borrador Rojas", "editora@prueba.test");
    expect((await m.leer(M)).stage).toBe("en_visto_bueno");
    cs = await m.cotejos(M);
    expect(cs).toHaveLength(2);
    expect(cs[1].correo?.deMiembro).toBe(true);
    expect(cs[1].items.find((i) => i.key === "credito.monto")?.status).not.toBe("match");
    const ruta2 = `jobs/${M}/compare/${cs[1].id}/reply`;
    const asunto = `${VB} · Camila Rojas Muñoz`;
    const preparada = await m.ok<{ asuntos: Record<string, string> }>("GET", ruta2, { cookie: m.editora });
    expect(preparada).toMatchObject({ para: "vb@mutuaria.prueba", enCadena: false });
    expect(preparada.asuntos.conforme).toBe(asunto);

    // (7) conforme
    await m.ok("POST", ruta2, { cookie: m.editora, body: { texto: cs[1].reply, tipo: "conforme" } });
    j = await m.leer(M);
    expect(j.stage).toBe("visto_bueno_dado");
    expect(m.respuestas()).toHaveLength(2);
    expect(m.respuestas()[1]).toMatchObject({ para: "vb@mutuaria.prueba", asunto });
    expect(m.respuestas()[1].cabeceras).toBeUndefined();

    await vi.waitFor(async () => expect(await m.avisosDe(m.editoraId, "trabajo_listo")).toHaveLength(2));
    const listos = await m.avisosDe(m.editoraId, "trabajo_listo");
    for (const a of listos) expect(a.cuerpo.endsWith(`/operaciones/${M}/visto-bueno.`), a.cuerpo).toBe(true);
    enlaces.revision = destinoDeAviso(listos[0].cuerpo);
    expect(await m.avisosDe(m.adminId, "trabajo_listo")).toEqual([]);

    const bitacora = j.audit.filter((a) => a.action === "cotejo" || a.action === "respuesta enviada");
    expect(bitacora.map((a) => a.action)).toEqual(["cotejo", "respuesta enviada", "cotejo", "respuesta enviada"]);
    expect(bitacora[0].by).toBe("correo de entrada");
    expect(bitacora[1]).toMatchObject({ by: "editora@prueba.test", detail: `${VB} · con observaciones` });
    expect(bitacora[2].by).toBe("correo de entrada");
    expect(bitacora[3].detail).toBe(`${VB} · conforme`);

    expect(await m.ok("GET", `jobs/${M}/folder`, { cookie: m.editora })).toEqual(carpeta);
  }, 120_000);

  it("C4 · la carátula y el informe definitivo llevan la operación a Informe final listo", async () => {
    const informesPorCerrar = async () => {
      const st = await m.ok<{ byStage: Record<string, number> }>("GET", "stats", { cookie: m.editora });
      return gruposInicio(st.byStage).find((g) => g.rotulo === "Informes por cerrar")?.total;
    };
    // (8) la carátula
    await m.campos(M, { "conservador.caratula": CARATULA, "conservador.enlaceSeguimiento": ENLACE });
    let j = await m.leer(M);
    expect(j.stage).toBe("en_conservador");
    expect(j.status).toBe("generada");
    expect(await informesPorCerrar()).toBe(1);

    // (9) los papeles del Conservador
    await m.ok("POST", `jobs/${M}/closing/files`, { cookie: m.editora, form: formulario("files", CBR, await fs.readFile(path.join(MUESTRAS, CBR))) });
    await m.ok("POST", `jobs/${M}/closing/process`, { cookie: m.editora });
    j = await hasta(() => m.leer(M), (x) => ["pendiente_revision", "error_extraccion"].includes(x.closing?.status ?? ""));
    expect(j.closing?.status, j.closing?.error).toBe("pendiente_revision");
    expect(j.stage).toBe("en_conservador");
    const cotejo = (j.comparisons as unknown as CotejoE[]).at(-1)!;
    expect(cotejo).toMatchObject({ configId: "inscripciones-cbr", fileName: CBR });
    for (const key of ["comprador.nombre", "comprador.rut", "inmueble.rol"]) expect(cotejo.items.find((i) => i.key === key)?.status, key).toBe("match");

    // (10) el informe definitivo
    await m.campos(M, { "informe.fechaOtorgamiento": "12-11-2026", "informe.lugar": "Rancagua", "abogado.nombre": "Abogada de Ejemplo" });
    await m.confirmarPendientes(M);
    await m.ok("POST", `jobs/${M}/closing/approve`, { cookie: m.editora });
    j = await hasta(() => m.leer(M), (x) => ["generada", "error_generacion"].includes(x.closing?.status ?? ""));
    expect(j.closing?.status, j.closing?.error).toBe("generada");
    expect(j.stage).toBe("informe_final_listo");
    expect(j.status).toBe("generada");

    const historia = ["en_preparacion", "por_revisar", "escritura_lista", "en_visto_bueno", "con_reparos", "en_visto_bueno", "visto_bueno_dado", "en_conservador", "informe_final_listo"];
    expect(j.stageHistory!.map((e) => e.stage)).toEqual(historia);
    expect(j.stageHistory!.map((e) => e.by)).toEqual(["admin@prueba.test", ...Array(8).fill("sistema")]);
    const deEtapa = j.audit.filter((a) => a.action === "etapa");
    expect(deEtapa.map((a) => a.detail)).toEqual([
      "En preparación → Por revisar",
      "Por revisar → Escritura lista",
      "Escritura lista → En visto bueno",
      "En visto bueno → Con reparos",
      "Con reparos → En visto bueno",
      "En visto bueno → Visto bueno dado",
      "Visto bueno dado → En el Conservador",
      "En el Conservador → Informe final listo",
    ]);
    expect(deEtapa.map((a) => a.by)).toEqual(Array(8).fill("sistema"));
    expect(j.audit.some((a) => a.detail?.includes(`Informe final ${COMPRADORA} (v1)`))).toBe(true);

    const lista = await m.ok<{ total: number; items: JobSummary[] }>("GET", "jobs?stage=informe_final_listo", { cookie: m.editora });
    expect(lista.total).toBe(1);
    expect(lista.items[0].id).toBe(M);
    expect(filaOperacion(lista.items[0], pack.stages).etapa).toBe("Informe final listo");
    const stats = await m.ok<{ byStage: Record<string, number> }>("GET", "stats", { cookie: m.editora });
    expect(stats.byStage.informe_final_listo).toBe(1);
    for (const etapa of ["en_visto_bueno", "con_reparos", "en_conservador"]) expect(stats.byStage[etapa] ?? 0, etapa).toBe(0);
  }, 120_000);

  it("C5 · ver y descargar el informe final quedan en la bitácora", async () => {
    const antes = await m.leer(M);
    const salida = (plantilla: string) => antes.outputs.find((o) => o.templateId === plantilla)!.id;
    const definitivo = salida("informe-final-cierre");
    const borrador = salida("informe-final");
    const previas = new Set((await m.lineas()).map((l) => l.id));
    const rutas = [`jobs/${M}/outputs/${definitivo}?format=docx`, `jobs/${M}/outputs/${borrador}?format=blocks`, `jobs/${M}/outputs/${borrador}?format=blocks`, `jobs/${M}/outputs/${definitivo}?format=docx`];
    for (const r of rutas) expect((await m.llamar("GET", r, { cookie: m.editora })).status, r).toBe(200);

    const nuevas = (await m.lineas()).filter((l) => !previas.has(l.id) && l.jobId === M);
    expect(nuevas.map((l) => l.action)).toEqual(["documento descargado", "documento visto", "documento descargado"]);
    const bajada = { by: "editora@prueba.test", detail: `Informe final ${COMPRADORA}.docx` };
    expect(nuevas[0]).toMatchObject(bajada);
    expect(nuevas[2]).toMatchObject(bajada);
    expect(nuevas[1].detail?.startsWith(`Informe final (borrador) ${COMPRADORA}`), nuevas[1].detail).toBe(true);

    const audit = await m.ok<{ items: LineaBitacora[] }>("GET", "audit?q=descargado", { cookie: m.admin });
    expect(audit.items).toHaveLength(2);
    for (const l of audit.items) expect(l).toMatchObject({ action: "documento descargado", jobName: "Camila Rojas Muñoz" });
    const despues = await m.leer(M);
    expect(despues.updatedAt).toBe(antes.updatedAt);
    expect(despues.audit).toHaveLength(antes.audit.length);
  });

  it("C6 · el Excel filtrado por etapa trae la fecha de cada etapa y deja una línea", async () => {
    const otra = await m.ok<JobE>("POST", "jobs", { cookie: m.editora, body: { templateId: "escritura", name: "Segunda Operación Prueba", selections: m.selections } }, 201);
    await m.ok("PATCH", `jobs/${otra.id}`, { cookie: m.editora, body: { stage: "escritura_lista" } });
    const lista = await m.ok<{ items: JobSummary[] }>("GET", "jobs?stage=informe_final_listo", { cookie: m.editora });
    const code = lista.items[0].code;
    const previas = new Set((await m.lineas()).map((l) => l.id));

    const res = await m.llamar("GET", "jobs/export?stage=informe_final_listo", { cookie: m.editora });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-disposition")).toContain(".xlsx");
    const libro = new ExcelJS.Workbook();
    await libro.xlsx.load((await res.arrayBuffer()) as never);
    const filas: string[][] = [];
    libro.worksheets[0].eachRow((fila) => filas.push((fila.values as unknown[]).slice(1).map((v) => String(v ?? ""))));
    const etapas = ["En preparación", "Por revisar", "Escritura lista", "En visto bueno", "Con reparos", "Visto bueno dado", "En el Conservador", "Informe final listo"];
    expect(filas[0]).toEqual(["Identificador", "Comprador", "Mutuaria", "Proyecto", "Etapa", "Creada", ...etapas]);
    expect(filas).toHaveLength(2);
    const fila = Object.fromEntries(filas[0].map((columna, i) => [columna, filas[1][i]]));
    // «Comprador» es el dato de la lista (`filaOperacion`, RF-62 y RF-74 · C18): el nombre escrito al crear M en C3, no el
    // nombre leído de los documentos
    expect(fila).toMatchObject({ Identificador: code, Comprador: "Camila Rojas Muñoz", Mutuaria: MUTUARIA, Etapa: "Informe final listo" });
    for (const etapa of etapas) expect(fila[etapa], etapa).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    const nuevas = (await m.lineas()).filter((l) => !previas.has(l.id));
    expect(nuevas).toHaveLength(1);
    expect(nuevas[0]).toMatchObject({ action: "lista exportada", by: "editora@prueba.test", detail: "1 fila" });
    expect(nuevas[0].jobId).toBeUndefined();
    expect((await m.lineas()).filter((l) => l.action === "reporte exportado")).toEqual([]);
  });

  it("C7 · el vencimiento avisa al responsable asignado", async () => {
    const hoy = santiagoDay(new Date())!;
    const ahora = new Date(`${hoy}T15:00:00.000Z`);
    const fecha = new Date(ahora.getTime() + 7 * 86_400_000).toISOString().slice(0, 10);
    const tipo = pack.plazos!.tipos.find((t) => t.nombre === "Certificados del Conservador")!;
    await m.ok("PUT", `jobs/${M}/plazos`, { cookie: m.editora, body: { plazos: [{ tipo: tipo.id, fecha }] } });
    m.enviar.mockClear();
    // el arranque del motor ya tomó el candado de hoy: la spec pide la tarea pendiente
    await m.store.collection<{ id: string }>("tareas_corridas").remove(`vencimientos:${hoy}`);

    const corrida = await m.app.tareas.correr(ahora);
    expect(corrida.tareas.find((t) => t.tarea === "vencimientos")?.estado).toBe("corrida");

    type Aviso = { id: string; evento: string; uid: string; canal: string; cuerpo: string };
    const registros = (await m.store.paraEmpresa(m.oid).collection<Aviso>("avisos").find()).filter((a) => a.evento === "vencimiento_proximo");
    expect(registros).toHaveLength(2);
    expect(registros.map((r) => r.canal).sort()).toEqual(["app", "correo"]);
    expect(registros.map((r) => r.uid)).toEqual([m.editoraId, m.editoraId]);
    const correos = m.enviados().filter((e) => e.asunto === ASUNTO_VENCE);
    expect(correos).toHaveLength(1);
    expect(correos[0].para).toBe("editora@prueba.test");
    for (const texto of [tipo.nombre, "Camila Rojas Muñoz", "en 7 días", "https://app.prueba/inicio"]) expect(correos[0].texto).toContain(texto);
    enlaces.vencimiento = destinoDeAviso(registros[0].cuerpo);

    const proximos = await m.ok<{ items: Array<{ jobId: string; dias: number; fecha: string }> }>("GET", "plazos/proximos", { cookie: m.lector });
    expect(proximos.items).toContainEqual(expect.objectContaining({ jobId: M, fecha, dias: 7 }));
  }, 60_000);

  it("C8 · el seguimiento público muestra la etapa real sin datos personales ni plazos", async () => {
    const creado = await m.ok<{ url: string }>("POST", `jobs/${M}/seguimiento`, { cookie: m.editora }, 201);
    tokenSeguimiento = creado.url.split("/seguimiento/")[1];
    expect(tokenSeguimiento).toBeTruthy();
    const res = await m.llamar("GET", `seguimiento/${tokenSeguimiento}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow");
    expect(res.headers.get("cache-control")).toBe("no-store");
    const texto = await res.text();
    const vista = JSON.parse(texto) as { etapa: string; proximoPaso: string | null; operacion: string; etapas: Array<{ etapa: string }> };
    const lista = await m.ok<{ items: JobSummary[] }>("GET", "jobs?stage=informe_final_listo", { cookie: m.editora });
    expect(vista.etapa).toBe("Informe final listo");
    expect(vista.proximoPaso).toBeNull();
    expect(vista.operacion).toBe(lista.items[0].code);
    expect(vista.etapas[0].etapa).toBe("En preparación");
    expect(vista.etapas.at(-1)?.etapa).toBe("Informe final listo");
    expect(vista.etapas.map((e) => e.etapa)).toContain("Con reparos");
    // las fechas ISO salen de la búsqueda: sus segundos y milisegundos pueden formar «1.650»
    const sinFechas = texto.replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, "");
    for (const prohibido of ["Camila", "CAMILA", "Rojas", "ROJAS", "15.678.234-3", "15678234", "1.650", "@", CARATULA, "conservador.example", "Certificados del Conservador", M]) {
      expect(sinFechas, prohibido).not.toContain(prohibido);
    }
  });

  it("C9 · borrar la operación se lleva sus correos, enlaces, plazos, archivos y accesos", async () => {
    await m.aviso({ messageId: "<m9@mutuaria.prueba>", asunto: "Sin operación", nombre: "otro.txt", data: Buffer.from("RUT 99.999.999-9") });
    const registros = await m.correos();
    const deM = registros.filter((r) => r.jobId === M);
    const porAsociar = registros.filter((r) => !r.jobId);
    expect(deM).toHaveLength(2);
    expect(porAsociar).toHaveLength(1);
    for (const r of [...deM, ...porAsociar]) expect(await m.storage.exists(r.attachmentPath!), r.id).toBe(true);
    const j = await m.leer(M);
    const carpetaEmpresa = `orgs/${m.oid}/carpeta`;
    const archivos = [
      ...j.outputs.map((o) => o.deliveredTo),
      ...j.files.map((f) => (f as { folderCopy?: string }).folderCopy),
    ]
      .filter((x): x is string => !!x)
      .map((x) => `${carpetaEmpresa}/${x}`);
    const presentes = [];
    for (const a of archivos) if (await m.storage.exists(a)) presentes.push(a);
    expect(presentes.length).toBeGreaterThan(1);
    expect(await m.storage.exists(`orgs/${m.oid}/trabajos/${M}`)).toBe(true);
    expect((await m.lineas()).some((l) => l.jobId === M)).toBe(true);

    await m.ok("DELETE", `jobs/${M}`, { cookie: m.editora });
    expect((await m.llamar("GET", `jobs/${M}`, { cookie: m.editora })).status).toBe(404);
    const publica = await m.llamar("GET", `seguimiento/${tokenSeguimiento}`);
    expect(publica.status).toBe(410);
    expect(await publica.json()).toEqual({ error: "Este enlace de seguimiento venció o fue anulado. Pide uno nuevo a quien te lo envió." });
    expect((await m.correos()).map((r) => r.id)).toEqual([porAsociar[0].id]);
    for (const r of deM) expect(await m.storage.exists(r.attachmentPath!), r.id).toBe(false);
    const bandeja = await m.ok<{ items: Array<{ id: string }> }>("GET", "inbox", { cookie: m.editora });
    expect(bandeja.items.map((i) => i.id)).toEqual([porAsociar[0].id]);
    expect(await m.storage.exists(porAsociar[0].attachmentPath!)).toBe(true);
    expect(await m.storage.exists(`orgs/${m.oid}/trabajos/${M}`)).toBe(false);
    for (const a of archivos) expect(await m.storage.exists(a), a).toBe(false);
    const proximos = await m.ok<{ items: Array<{ jobId: string }> }>("GET", "plazos/proximos", { cookie: m.editora });
    expect(proximos.items.filter((i) => i.jobId === M)).toEqual([]);
    expect((await m.lineas()).filter((l) => l.jobId === M)).toEqual([]);
  });

  it("C13 · de Inicio a la lista por etapa y de cada aviso a su pantalla", () => {
    const valores = opcionesEtapa(pack.stages!).map((o) => o.value);
    const grupos = gruposInicio({ en_visto_bueno: 2, en_conservador: 1 });
    expect(grupos.map((g) => g.total)).toEqual([2, 1]);
    for (const g of grupos) {
      const etapa = new URL(g.href, "https://app.prueba").searchParams.get("etapa")!;
      expect(valores, g.href).toContain(etapa);
      const filtros: FiltrosOperaciones = { q: "", status: "todos", template: "todas", mutuaria: "todas", proyecto: "todos", from: "", to: "", page: 3, ver: "activas", etapa };
      expect(consultaOperaciones(filtros).stage).toBe(etapa);
      const exportacion = consultaExportacion(filtros);
      expect(exportacion.stage).toBe(etapa);
      expect(exportacion).not.toHaveProperty("page");
      expect(exportacion).not.toHaveProperty("pageSize");
    }
    const resumen = new URL("https://app.ejemplo.test/reportes?mes=2027-02");
    expect(resumen.pathname).toBe(pack.reports!.path);
    expect(mesInicial(resumen.searchParams.get("mes"), new Date("2027-05-01T12:00:00Z"))).toBe("2027-02");
    expect(enlaces.revision?.pathname).toBe(pack.inbound!.reviewPath.replace("{id}", M));
    expect(enlaces.vencimiento?.pathname).toBe(pack.plazos!.enlace);
  });
});

describe("INT-1 · cierre 4 · anonimización y permisos", () => {
  afterEach(async () => {
    sinEntorno();
    await limpiar();
  });

  it("C10 · la operación anonimizada sigue en el reporte mensual sin datos personales", async () => {
    entorno();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-02-10T15:00:00Z"));
    const m = await armar();
    const N = await m.operacion();
    await m.avisoBorrador("<n1@mutuaria.prueba>", "Borrador Rojas");
    expect((await m.leer(N)).stage).toBe("en_visto_bueno");
    await m.ok("PUT", `jobs/${N}/plazos`, { cookie: m.editora, body: { plazos: [{ nombre: `Póliza ${COMPRADORA}`, fecha: "2027-04-01" }] } });
    const enlace = await m.ok<{ url: string }>("POST", `jobs/${N}/seguimiento`, { cookie: m.editora }, 201);
    const token = enlace.url.split("/seguimiento/")[1];
    await m.ok("PATCH", "settings", { cookie: m.admin, body: { retentionMode: "anonimizar", retentionDays: 30 } });

    type Reporte = { total: number; byGroup: unknown[]; stageTimes: Array<{ stage: string; jobs: number }>; corrections: Array<{ field: string; jobs: number }> };
    const antes = await m.ok<Reporte>("GET", "reports/monthly?month=2027-02", { cookie: m.lector });
    expect(antes.corrections).toContainEqual(expect.objectContaining({ field: "comprador.profesion", jobs: 1 }));
    expect(JSON.stringify(await m.leer(N))).toContain("CAMILA");

    vi.setSystemTime(new Date("2027-03-15T12:00:00Z"));
    await m.app.purgeExpired();
    // las sesiones de febrero ya vencieron: se entra de nuevo
    const lector = await m.entrar("lector@prueba.test");

    const j = await m.ok<JobE>("GET", `jobs/${N}`, { cookie: lector });
    expect(j.name).toBe(N.slice(-8).toUpperCase());
    expect(j.stage).toBe("en_visto_bueno");
    expect(j.stageHistory).toHaveLength(4);
    expect(j.stageHistory!.map((e) => e.by)).toEqual(["", "", "", ""]);
    expect(j.anonymizedAt).toBeTruthy();
    expect(j.archivedAt).toBeTruthy();
    expect(j.assignee).toBeUndefined();
    for (const dato of ["CAMILA", "15.678.234-3", "admin@prueba.test", "Póliza"]) expect(JSON.stringify(j), dato).not.toContain(dato);
    expect((await m.correos()).filter((r) => r.jobId === N)).toEqual([]);
    expect((await m.llamar("GET", `seguimiento/${token}`)).status).toBe(410);

    const despues = await m.ok<Reporte>("GET", "reports/monthly?month=2027-02", { cookie: lector });
    expect(despues.total).toBe(1);
    const cuentas = Object.fromEntries(pack.stages!.map((s) => [s.id, s.id === "en_visto_bueno" ? 1 : 0]));
    expect(despues.byGroup).toEqual([{ group: MUTUARIA, total: 1, counts: cuentas }]);
    expect(despues.stageTimes.find((t) => t.stage === "en_visto_bueno")?.jobs).toBe(1);
    expect(despues.corrections).toEqual([]);
  }, 120_000);

  it("C11 · roles y empresa en las rutas de la tanda", async () => {
    entorno();
    const m = await armar();
    const M = await m.operacion();
    await m.ok("POST", `jobs/${M}/compare`, { cookie: m.editora, form: formulario("file", "borrador.pdf", await fs.readFile(path.join(MUESTRAS, BORRADOR)), { configId: "visto-bueno" }) });
    const c = (await m.cotejos(M)).at(-1)!.id;
    await m.aviso({ messageId: "<i1@mutuaria.prueba>", asunto: "Sin operación", nombre: "otro.txt", data: Buffer.from("RUT 99.999.999-9") });
    const bandeja = await m.ok<{ items: Array<{ id: string }> }>("GET", "inbox", { cookie: m.editora });
    expect(bandeja.items).toHaveLength(1);
    const i = bandeja.items[0].id;
    await m.ok("POST", `jobs/${M}/seguimiento`, { cookie: m.editora }, 201);
    const e = (await m.ok<{ items: Array<{ id: string }> }>("GET", `jobs/${M}/seguimiento`, { cookie: m.editora })).items[0].id;
    await m.confirmarPendientes(M);
    m.enviar.mockClear();

    const antes = await m.leer(M);
    const lineasAntes = new Set((await m.lineas()).map((l) => l.id));
    const ajustes = { diasAvisoVencimiento: [3], retentionMode: "anonimizar", retentionDays: 730 };
    type Fila = { metodo: string; ruta: string; body?: unknown; lector: number; ajeno?: number; editora?: number };
    const rechazos: Fila[] = [
      { metodo: "PATCH", ruta: `jobs/${M}`, body: { stage: "en_visto_bueno" }, lector: 403, ajeno: 404 },
      { metodo: "PATCH", ruta: `jobs/${M}`, body: { assignee: m.lectorId }, lector: 403, ajeno: 404 },
      { metodo: "POST", ruta: `jobs/${M}/closing/process`, lector: 403, ajeno: 404 },
      { metodo: "POST", ruta: `inbox/${i}/associate`, body: { jobId: M }, lector: 403, ajeno: 404 },
      { metodo: "DELETE", ruta: `inbox/${i}`, lector: 403, ajeno: 404 },
      { metodo: "POST", ruta: `jobs/${M}/compare/${c}/reply`, body: { texto: "x", tipo: "conforme" }, lector: 403, ajeno: 404 },
      { metodo: "PUT", ruta: `jobs/${M}/plazos`, body: { plazos: [] }, lector: 403, ajeno: 404 },
      { metodo: "POST", ruta: `jobs/${M}/seguimiento`, lector: 403, ajeno: 404 },
      { metodo: "DELETE", ruta: `jobs/${M}/seguimiento/${e}`, lector: 403, ajeno: 404 },
      { metodo: "GET", ruta: "jobs/export", lector: 403 },
      { metodo: "GET", ruta: "audit", lector: 403, editora: 403 },
      { metodo: "PATCH", ruta: "settings", body: ajustes, lector: 403, editora: 403 },
    ];
    for (const f of rechazos) {
      const quienes: Array<[string, string | undefined, number]> = [
        ["lector", m.lector, f.lector],
        ["sin cookie", undefined, 401],
        ...(f.ajeno ? [["admin de B", m.adminB, f.ajeno] as [string, string, number]] : []),
        ...(f.editora ? [["editora", m.editora, f.editora] as [string, string, number]] : []),
      ];
      for (const [quien, cookie, estado] of quienes) {
        const clave = `${f.metodo} ${f.ruta} · ${quien}`;
        const res = await m.llamar(f.metodo, f.ruta, { cookie, body: f.body });
        expect(res.status, clave).toBe(estado);
        const cuerpo = await res.json();
        if (estado === 403) expect(cuerpo, clave).toEqual(ROL);
        if (estado === 401) expect(cuerpo, clave).toEqual({ error: "Tu sesión terminó. Vuelve a entrar." });
      }
    }

    // el admin de B pide lo suyo: 200 y nada de A
    const exportado = await m.llamar("GET", "jobs/export", { cookie: m.adminB });
    expect(exportado.status).toBe(200);
    const libro = new ExcelJS.Workbook();
    await libro.xlsx.load((await exportado.arrayBuffer()) as never);
    expect(libro.worksheets[0].actualRowCount).toBe(1);
    const auditB = await m.ok<{ items: LineaBitacora[] }>("GET", "audit", { cookie: m.adminB });
    expect(auditB.items.filter((l) => l.jobId === M || l.by.endsWith("editora@prueba.test"))).toEqual([]);

    const igual = await m.leer(M);
    expect(igual.updatedAt).toBe(antes.updatedAt);
    expect(igual.stage).toBe("escritura_lista");
    expect(igual.assignee).toBe(m.editoraId);
    expect(igual.plazos).toEqual(antes.plazos);
    expect(igual.audit).toHaveLength(antes.audit.length);
    expect((await m.ok<{ items: Array<{ id: string }> }>("GET", "inbox", { cookie: m.editora })).items.map((x) => x.id)).toEqual([i]);
    expect((await m.ok<{ items: Array<{ id: string }> }>("GET", `jobs/${M}/seguimiento`, { cookie: m.editora })).items.map((x) => x.id)).toEqual([e]);
    expect(m.respuestas()).toEqual([]);
    const nuevas = (await m.lineas()).filter((l) => !lineasAntes.has(l.id));
    expect(nuevas.filter((l) => l.action === "lista exportada" || l.action === "ajustes cambiados")).toEqual([]);

    for (const ruta of ["jobs?stage=escritura_lista", "stats", "inbox", `jobs/${M}/compare/${c}/reply`, `jobs/${M}/plazos`, "plazos/proximos", `jobs/${M}/seguimiento`, "reports/monthly"]) {
      expect((await m.llamar("GET", ruta, { cookie: m.lector })).status, ruta).toBe(200);
    }

    await m.ok("PATCH", `jobs/${M}`, { cookie: m.editora, body: { stage: "en_visto_bueno" } });
    await m.ok("PATCH", `jobs/${M}`, { cookie: m.admin, body: { assignee: m.lectorId } });
    await m.ok("PUT", `jobs/${M}/plazos`, { cookie: m.editora, body: { plazos: [] } });
    await m.ok("POST", `jobs/${M}/seguimiento`, { cookie: m.editora }, 201);
    expect((await m.llamar("GET", "jobs/export", { cookie: m.editora })).status).toBe(200);
    expect((await m.llamar("GET", "audit", { cookie: m.admin })).status).toBe(200);
    await m.ok("PATCH", "settings", { cookie: m.admin, body: ajustes });
  }, 120_000);
});

describe("INT-1 · cierre 4 · pantallas y declaraciones", () => {
  it("C12 · solo el seguimiento es público", () => {
    const url = (ruta: string) => `http://localhost${ruta}`;
    expect(unstable_doesMiddlewareMatch({ config, url: url("/seguimiento/abc") })).toBe(false);
    for (const r of ["/operaciones/por-asociar", "/operaciones/abc/informe-final", "/operaciones/abc/visto-bueno", "/reportes", "/inicio", "/configuracion"]) {
      expect(unstable_doesMiddlewareMatch({ config, url: url(r) }), r).toBe(true);
    }
    const destino = new URL(middleware(new NextRequest(url("/reportes"))).headers.get("location") ?? "");
    expect(destino.pathname).toBe("/entrar");
    expect(destino.searchParams.get("volver")).toBe("/reportes");
  });

  it("C14 · los enlaces de la tanda llevan a pantallas que existen y las pantallas compartidas conservan cada bloque", () => {
    const contiene = (rel: string, textos: string[]) => {
      expect(existsSync(path.join(RAIZ, rel)), rel).toBe(true);
      const fuente = readFileSync(path.join(RAIZ, rel), "utf8");
      for (const x of textos) expect(fuente, `${rel} · ${x}`).toContain(x);
      return fuente;
    };
    contiene("app/(app)/operaciones/[id]/visto-bueno/page.tsx", ["Revísalo tú", "Enviar respuesta", "Tipo de respuesta", "Con reparos", "decides cuándo sale"]);
    contiene("app/(app)/operaciones/por-asociar/page.tsx", ["/visto-bueno"]);
    contiene("components/app/operation-header.tsx", ["/informe-final", "canEdit", "Responsable"]);
    contiene("app/(app)/operaciones/[id]/informe-final/page.tsx", []);
    contiene("app/(app)/operaciones/[id]/page.tsx", ["Tiempo en cada etapa", "Ir al informe final", "PlazosOperacion", "SeguimientoEnlaces"]);
    const inicio = contiene("app/(app)/inicio/page.tsx", ["ProximosVencimientos"]);
    expect(inicio.includes("gruposInicio") || inicio.includes("Vistos buenos pendientes"), "grupos de Inicio").toBe(true);
    expect(inicio.split("No pudimos cargar el resumen")).toHaveLength(2);
    contiene("app/(app)/operaciones/page.tsx", ["etapa", "consultaExportacion", "exportJobs"]);
    contiene("components/app/app-sidebar.tsx", ["/operaciones/por-asociar", 'href: "/reportes", label: "Reportes"']);
    contiene("app/(app)/reportes/page.tsx", ["mesInicial"]);
    contiene("components/app/privacidad.tsx", ["BitacoraPrivacidad", "isAdmin"]);
    contiene("app/seguimiento/[token]/page.tsx", []);
  });

  it("C15 · el pack final trae lo de cada bloque y sus referencias existen", () => {
    const etapas = pack.stages!;
    const ids = etapas.map((s) => s.id);
    expect(ids).toEqual(["en_preparacion", "por_revisar", "escritura_lista", "en_visto_bueno", "con_reparos", "visto_bueno_dado", "en_conservador", "informe_final_listo"]);
    const campos = new Set(pack.fields.map((f) => f.key));
    const plantillas = new Set(pack.templates.map((t) => t.id));
    const mantenedores = new Map(pack.catalogs!.map((c) => [c.id, c.fields.map((f) => f.key)]));
    const inbound = pack.inbound!;
    expect(inbound.compareId).toBe("visto-bueno");
    let hechos = 0;
    for (const etapa of etapas) {
      if (etapa.next) expect(ids, etapa.id).toContain(etapa.next);
      for (const { on, templates } of etapa.enters ?? []) {
        hechos++;
        const [tipo, argumento] = on.split(":");
        if (["compare-inbound", "reply-approved", "reply-objected"].includes(tipo)) expect(argumento, on).toBe(inbound.compareId);
        if (tipo === "field") expect(campos.has(argumento), on).toBe(true);
        for (const t of templates ?? []) expect(plantillas.has(t), `${on} → ${t}`).toBe(true);
      }
    }
    expect(hechos).toBeGreaterThanOrEqual(8);

    const vb = pack.compare!.find((c) => c.id === "visto-bueno")!;
    expect(vb.fields).toEqual(COTEJADOS);
    expect(vb.fieldsBy).toEqual({ catalog: "mutuarias", field: "datosCotejo" });
    expect(vb.destinatario).toBe("mutuarias.correoVistoBueno");
    // RO-99: el orden de las 9 claves, sin fijar la lista entera
    const clavesMutuaria = ["nombre", "rut", "domicilio", "representante", "representanteRut", "personeria", "correoVistoBueno", "datosCotejo", "insumosExigidos"];
    expect(mantenedores.get("mutuarias")!.filter((k) => clavesMutuaria.includes(k))).toEqual(clavesMutuaria);
    expect(inbound).toMatchObject({ senderCatalog: "mutuarias", senderField: "correoVistoBueno", matchFields: ["comprador.rut", "comprador.nombre"], reviewPath: "/operaciones/{id}/visto-bueno" });
    expect(mantenedores.has(inbound.senderCatalog)).toBe(true);
    expect(inbound.templates).toEqual(["escritura"]);
    for (const t of inbound.templates!) expect(plantillas.has(t), t).toBe(true);

    const cierre = pack.templates.find((t) => t.id === "escritura")!.closing!;
    expect(cierre).toEqual({ templateId: "informe-final-cierre", replaces: "informe-final", compare: "inscripciones-cbr" });
    expect(plantillas.has(cierre.templateId)).toBe(true);
    expect(plantillas.has(cierre.replaces!)).toBe(true);
    expect(pack.compare!.some((c) => c.id === cierre.compare)).toBe(true);

    expect(pack.plazos).toEqual({
      tipos: [
        { id: "certificados-conservador", nombre: "Certificados del Conservador" },
        { id: "resolucion-subsidio", nombre: "Resolución del subsidio" },
        { id: "personerias", nombre: "Personerías" },
      ],
      enlace: "/inicio",
    });
    expect(pack.reports).toMatchObject({ groupBy: "mutuarias", path: "/reportes" });
    expect(pack.reports!.columns!.map((c) => c.header)).toEqual(["Identificador", "Comprador", "Mutuaria", "Proyecto"]);
    expect(mantenedores.has(pack.reports!.groupBy!)).toBe(true);
    expect(pack.defaultRetentionDays).toBe(730);
    expect(pack.anonymizeKeeps).toEqual(["mutuarias", "proyectos"]);
  });
});
