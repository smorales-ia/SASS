/**
 * Tarea 66 · bloque 7 · INT-1 (C1, C2 y C17): los caminos de la tanda juntos en el núcleo, con un pack de prueba sin
 * términos de un rubro. `MemoryStore`, carpeta temporal, `LocalGateway`, `fetch` doble y correo doble: nunca red ni un
 * envío real. Datos inventados (RN-12).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { hashPassword } from "../src/auth/auth";
import { RUTAS } from "../src/api/rutas";
import { TAREAS } from "../src/tareas/tareas";
import { catalogoAvisos } from "../src/avisos/catalogo";
import { TEXTOS_AVISOS } from "../src/avisos/textos";
import type { Correo, MensajeCorreo } from "../src/avisos/correo";
import type { Job, Pack, Session } from "../src/types";

const SECRETO = "s".repeat(40);
const TEXTO_ADJUNTO = "Comprador Persona Prueba Uno, RUT 12.345.678-5";
const SIN_ENVIO = "No se puede enviar desde la app: copia la respuesta o ábrela en tu programa de correo.";

type JobE = Job & { stage?: string; stageHistory?: Array<{ stage: string; by: string }>; assignee?: string };
type Cotejo = { id: string; configId: string; correo?: Record<string, unknown>; envios?: Array<{ tipo: string }> };

/** El pack de `01-spec-RF-69.md` §5 con dos disparadores más (`con_obs` y `cerrado`) */
function packPrueba(): Pack {
  return {
    id: "cierre4",
    name: "Pack de integración",
    branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
    documentTypes: [],
    fields: [
      { key: "cliente.nombre", label: "Nombre del cliente", type: "text", aliases: ["Nombre"] },
      { key: "cliente.rut", label: "RUT del cliente", type: "rut", aliases: ["RUT"] },
    ],
    catalogs: [
      {
        id: "emisores",
        name: "Emisores",
        singular: "Emisor",
        titleField: "nombre",
        fields: [
          { key: "nombre", label: "Nombre", type: "text", required: true },
          { key: "correo", label: "Correo", type: "email" },
        ],
      },
    ],
    templates: [
      {
        id: "doc",
        name: "Plantilla doc",
        description: "Plantilla fija de prueba",
        category: "Pruebas",
        mode: "fixed",
        review: "required",
        fields: ["cliente.nombre", "cliente.rut"],
        renderBlocks: () => [{ type: "paragraph", runs: [{ text: "Documento de prueba" }] }],
        fileName: () => "Documento doc",
      },
    ],
    compare: [{ id: "rev", name: "Revisión", fields: ["cliente.nombre", "cliente.rut"], approvalText: "Se aprueba." }],
    stages: [
      { id: "inicio", label: "Inicio" },
      { id: "en_rev", label: "En revisión", enters: [{ on: "compare-inbound:rev", from: ["con_obs"] }] },
      { id: "con_obs", label: "Con observaciones", enters: [{ on: "reply-objected:rev" }] },
      { id: "cerrado", label: "Cerrado", enters: [{ on: "reply-approved:rev" }] },
    ],
    inbound: {
      compareId: "rev",
      templates: ["doc"],
      senderCatalog: "emisores",
      senderField: "correo",
      matchFields: ["cliente.rut", "cliente.nombre"],
      reviewPath: "/x/{id}/rev",
    },
  } as Pack;
}

const ASUNTOS_DE_AVISOS = Object.values(TEXTOS_AVISOS as Record<string, { asunto: string }>).map(
  (t) => new RegExp(`^${t.asunto.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{[a-zA-Z_]+\}/g, ".*")}$`),
);

type Handlers = ReturnType<typeof createHandlers>;
async function llamar(h: Handlers, metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(init.cookie ? { cookie: init.cookie, origin: "http://localhost" } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

const carpetas: string[] = [];
beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(TEXTO_ADJUNTO, { status: 200 })));
  vi.stubEnv("CORREO_ENTRADA_DOMINIO", "entrada.prueba");
  vi.stubEnv("CORREO_ENTRADA_SECRETO", SECRETO);
  vi.stubEnv("BREVO_API_KEY", "k".repeat(20));
  vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba");
  vi.spyOn(console, "info").mockImplementation(() => undefined);
});
afterEach(async () => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function esperar(app: Capabase, s: Session, id: string, estados: string[]) {
  const t0 = Date.now();
  for (;;) {
    const j = await app.getJob(s, id);
    if (estados.includes(j.status)) return j;
    if (Date.now() - t0 > 20_000) throw new Error(`timeout esperando ${estados} (estado ${j.status}, error ${j.error})`);
    await new Promise((r) => setTimeout(r, 30));
  }
}

/** Empresa con admin, editor y lector, un emisor y «Operación Prueba» aprobada del editor, en `inicio` */
async function armar() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "integracion-cierre4-"));
  carpetas.push(tmp);
  const store = new MemoryStore();
  const enviar = vi.fn(async (_m: MensajeCorreo) => undefined);
  const correo = { proveedor: "brevo", enviar } as unknown as Correo;
  const app = new Capabase({ pack: packPrueba(), dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "secreto-de-prueba", correo, demo: false });
  await app.whenReady();
  const h = createHandlers(app);
  const cuerpos: string[] = [];
  const pedir = async (metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) => {
    const res = await llamar(h, metodo, ruta, init);
    const texto = await res.text();
    cuerpos.push(texto);
    return { status: res.status, body: JSON.parse(texto) as Record<string, any> };
  };

  const reg = await llamar(h, "POST", "auth/register", { body: { orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "secreta123" } });
  expect(reg.status).toBe(201);
  const cuenta = (await reg.json()) as { org: { id: string }; user: { id: string } };
  const oid = cuenta.org.id;
  const alta = async (id: string, email: string, role: string) => {
    await store.collection<{ id: string }>("users").insert({ id, orgId: oid, email, name: id, role, correoVerificado: true, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString() } as never);
    const res = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta123" } });
    expect(res.status).toBe(200);
    return (res.headers.get("set-cookie") ?? "").split(";")[0];
  };
  const editor = await alta("usr_editor", "editor@prueba.test", "editor");
  await alta("usr_lector", "lector@prueba.test", "lector");
  const { session: sAdmin } = await app.login("admin@prueba.test", "secreta123");
  const { session: sEditor } = await app.login("editor@prueba.test", "secreta123");
  await app.createCatalogItem(sAdmin, "emisores", { nombre: "Emisor Uno", correo: "vb@emisor.prueba" });

  let job = await app.createJob(sEditor, { templateId: "doc", name: "Operación Prueba" });
  ({ job } = await app.addFiles(sEditor, job.id, [{ name: "ficha.txt", data: Buffer.from("Ficha inventada") }]));
  await app.process(sEditor, job.id);
  await esperar(app, sEditor, job.id, ["pendiente_revision"]);
  await app.reviewFields(sEditor, job.id, {
    "cliente.nombre": { value: "Persona Prueba Uno", confirmed: true },
    "cliente.rut": { value: "12.345.678-5", confirmed: true },
  });
  await app.approve(sEditor, job.id);
  expect((await esperar(app, sEditor, job.id, ["generada", "error_generacion"])).status).toBe("generada");
  const jobId = job.id;

  const leer = async () => (await app.getJob(sEditor, jobId)) as JobE;
  const cotejos = async () => (await leer()).comparisons as unknown as Cotejo[];
  const bandeja = await pedir("GET", "inbox", { cookie: editor });
  expect(bandeja.status).toBe(200);
  const direccion = bandeja.body.address as string;
  const aviso = async (extra: Record<string, unknown> = {}) => {
    const res = await pedir("POST", `entrada/correo/${SECRETO}`, {
      body: {
        items: [
          {
            MessageId: "<m1@emisor.prueba>",
            From: { Address: "vb@emisor.prueba", Name: "Emisor Uno" },
            Recipients: [direccion],
            Subject: "Borrador",
            RawTextBody: "Adjunto borrador",
            Attachments: [{ Name: "borrador.txt", ContentType: "text/plain", ContentLength: 80, DownloadToken: "tok-1" }],
            ...extra,
          },
        ],
      },
    });
    expect(res.status).toBe(200);
  };
  const ruta = (cotejo: string) => `jobs/${jobId}/compare/${cotejo}/reply`;
  const responder = (cotejo: string, tipo: "conforme" | "observaciones") => pedir("POST", ruta(cotejo), { cookie: editor, body: { texto: "Texto de prueba.", tipo } });
  /** Envíos de respuesta: llamadas cuyo asunto no es el de un aviso del catálogo */
  const respuestas = () => enviar.mock.calls.map((c) => c[0]).filter((m) => !ASUNTOS_DE_AVISOS.some((r) => r.test(m.asunto)));
  // registro, alta y aprobación ya mandaron avisos por el doble: se mide desde aquí
  enviar.mockClear();
  return { app, oid, adminId: cuenta.user.id, editor, jobId, enviar, pedir, cuerpos, leer, cotejos, aviso, ruta, responder, respuestas };
}

describe("INT-1 · cierre 4 · núcleo", () => {
  it("C1 · el visto bueno recibido se responde en su cadena y un reenvío nunca vuelve a quien reenvió", async () => {
    const m = await armar();
    await m.aviso({ ReplyTo: { Address: "respuestas@emisor.prueba" }, Headers: { References: "<hilo-0@emisor.prueba>" } });
    await m.aviso({
      MessageId: "<m2@emisor.prueba>",
      Subject: "RV: Borrador",
      From: { Address: "editor@prueba.test" },
      ReplyTo: { Address: "editor@prueba.test" },
    });
    const cs = await m.cotejos();
    expect(cs).toHaveLength(2);
    const [a, b] = cs;

    const getA = await m.pedir("GET", m.ruta(a.id), { cookie: m.editor });
    expect(getA.status).toBe(200);
    expect(getA.body).toMatchObject({ enviable: true, para: "respuestas@emisor.prueba", asunto: "Re: Borrador", enCadena: true, remitente: "Empresa Prueba" });
    expect((await m.responder(a.id, "conforme")).status).toBe(200);
    expect(m.respuestas()).toHaveLength(1);
    expect(m.respuestas()[0]).toMatchObject({
      para: "respuestas@emisor.prueba",
      asunto: "Re: Borrador",
      cc: "editor@prueba.test",
      responderA: "editor@prueba.test",
      nombreRemitente: "Empresa Prueba",
    });
    expect(m.respuestas()[0].cabeceras).toEqual({ "In-Reply-To": "<m1@emisor.prueba>", References: "<hilo-0@emisor.prueba> <m1@emisor.prueba>" });

    expect(b.correo?.deMiembro).toBe(true);
    expect(b.correo).not.toHaveProperty("responderA");
    const getB = await m.pedir("GET", m.ruta(b.id), { cookie: m.editor });
    expect(getB.status).toBe(200);
    expect(getB.body).toMatchObject({ enviable: false, motivo: "sin_destinatario", para: null });
    const postB = await m.responder(b.id, "conforme");
    expect(postB.status).toBe(409);
    expect(postB.body).toEqual({ error: SIN_ENVIO });

    expect(m.respuestas()).toHaveLength(1);
    // lo único que llega a la editora como destinataria es su aviso del correo recibido (INT-1 · P3), nunca una respuesta
    const aEditor = m.enviar.mock.calls.map((c) => c[0]).filter((x) => x.para === "editor@prueba.test");
    expect(aEditor.map((x) => x.asunto)).toEqual(aEditor.map(() => TEXTOS_AVISOS.trabajo_listo.asunto));
    expect(m.respuestas().map((x) => x.para)).not.toContain("editor@prueba.test");
    expect(m.cuerpos.length).toBeGreaterThan(5);
    for (const c of m.cuerpos) expect(c).not.toContain(SECRETO);
  }, 60_000);

  it("C2 · correo y respuesta llevan la etapa y vuelve desde observaciones", async () => {
    const m = await armar();
    const inicial = await m.leer();
    expect(inicial.stage).toBe("inicio");
    expect(inicial.assignee).toBe("usr_editor");
    const etapas: Array<string | undefined> = [];
    const anotar = async () => etapas.push((await m.leer()).stage);

    await m.aviso();
    await anotar();
    expect((await m.responder((await m.cotejos())[0].id, "observaciones")).status).toBe(200);
    await anotar();
    await m.aviso({ MessageId: "<m3@emisor.prueba>" });
    await anotar();
    expect((await m.responder((await m.cotejos())[1].id, "conforme")).status).toBe(200);
    await anotar();
    await m.aviso({ MessageId: "<m4@emisor.prueba>" });
    await anotar();
    const patch = await m.pedir("PATCH", `jobs/${m.jobId}`, { cookie: m.editor, body: { stage: "inicio" } });
    expect(patch.status).toBe(200);
    await anotar();
    expect(etapas).toEqual(["en_rev", "con_obs", "en_rev", "cerrado", "cerrado", "inicio"]);

    const j = await m.leer();
    expect(j.stageHistory!.map((e) => e.stage)).toEqual(["inicio", "en_rev", "con_obs", "en_rev", "cerrado", "inicio"]);
    expect(j.stageHistory!.map((e) => e.by)).toEqual(["editor@prueba.test", "sistema", "sistema", "sistema", "sistema", "editor@prueba.test"]);
    expect(j.audit.filter((e) => e.action === "etapa").map((e) => e.detail)).toEqual([
      "Inicio → En revisión",
      "En revisión → Con observaciones",
      "Con observaciones → En revisión",
      "En revisión → Cerrado",
      "Cerrado → Inicio",
    ]);
    const cs = await m.cotejos();
    expect(cs.map((c) => c.configId)).toEqual(["rev", "rev", "rev"]);
    expect(cs.map((c) => (c.envios ?? []).map((e) => e.tipo))).toEqual([["observaciones"], ["conforme"], []]);
    const listos = async (uid: string) => (await m.app.avisos.listar(m.oid, uid)).items.filter((a) => a.evento === "trabajo_listo");
    await vi.waitFor(async () => expect(await listos("usr_editor")).toHaveLength(3));
    expect(await listos(m.adminId)).toEqual([]);
  }, 60_000);

  it("C17 · rutas, tareas y avisos finales de la tanda", () => {
    const clave = (r: { metodo: string; patron: string }) => `${r.metodo} ${r.patron}`;
    const mutaciones = RUTAS.filter((r) => r.sesion && !r.operador && r.metodo !== "GET").map(clave);
    expect(mutaciones).toEqual(
      expect.arrayContaining([
        "POST jobs/:id/closing/files",
        "POST jobs/:id/closing/process",
        "POST jobs/:id/closing/approve",
        "POST inbox/:id/associate",
        "DELETE inbox/:id",
        "POST jobs/:id/compare/:cotejo/reply",
        "PUT jobs/:id/plazos",
        "POST jobs/:id/seguimiento",
        "DELETE jobs/:id/seguimiento/:enlace",
      ]),
    );
    // Las rutas sin sesión de antes de la tanda (origin/dev) más las dos que suma
    const antes = [
      "GET health",
      "GET pack",
      "POST auth/login",
      "POST auth/register",
      "POST auth/logout",
      "POST auth/verify",
      "POST auth/forgot",
      "POST auth/reset",
      "GET auth/invitation/:token",
      "POST auth/invitation/:token/accept",
      "GET plans",
      "POST cobro/:proveedor/notificacion",
      "GET cobro/:proveedor/vuelta",
      "POST cobro/:proveedor/vuelta",
      "POST auth/login/totp",
      "GET auth/google",
      "GET auth/google/vuelta",
      "POST auth/google/cuenta",
      "POST contacto",
    ];
    const publicas = RUTAS.filter((r) => !r.sesion && !r.operador).map(clave);
    expect(publicas.sort()).toEqual([...antes, "POST entrada/correo/:secreto", "GET seguimiento/:token"].sort());

    const nombres = TAREAS.map((t) => t.nombre as string);
    expect(nombres).toContain("respaldo");
    expect(nombres.indexOf("vencimientos")).toBeGreaterThan(nombres.indexOf("respaldo"));
    expect(TAREAS.at(-1)).toEqual({ nombre: "resumen_mensual", frecuencia: "diaria" });
    expect(Object.keys(catalogoAvisos)).toEqual(expect.arrayContaining(["vencimiento_proximo", "resumen_mensual"]));
  });
});
