/**
 * Tarea 66 · bloque 3 · RF-70 · responder el visto bueno (C1 a C16 y C30). Pack de prueba sin términos de rubro salvo los
 * ids de la spec, `MemoryStore`, `LocalStorage` temporal, `LocalGateway` y un correo doble inyectado: nunca un envío real.
 * El `correo` de origen y los datos del trabajo se escriben a mano en el almacén. Datos inventados (RN-12).
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers } from "../src/server";
import { htmlCorreo } from "../src/avisos/correo";
import { hashPassword } from "../src/auth/auth";
import type { Job, Pack } from "../src/types";
import { correoCon, correosCon } from "./ayudantes/correos";

const TEXTO = "Estimados:\n\nTexto editado de prueba.\n";
const SIN_ENVIO = "No se puede enviar desde la app: copia la respuesta o ábrela en tu programa de correo.";
const ORIGEN = { messageId: "<vb-1@mutuaria.test>", asunto: "Borrador operación 1", de: "mesa@mutuaria.test", responderA: "respuestas@mutuaria.test", referencias: ["<hilo-0@mutuaria.test>"] };
const REENVIO = { messageId: "<fw-1@prueba.test>", asunto: "RV: Borrador operación 1", de: "admin@prueba.test", responderA: "otro@prueba.test", deMiembro: true };

type Envio = { por: string; en: string; para: string; cc: string; asunto: string; texto: string; tipo: string };
type Cotejo = { id: string; reply: string; allMatch: boolean; envios?: Envio[]; correo?: unknown };
type JobE = Job & { stage?: string; stageHistory?: Array<{ stage: string; by: string }> };

function packPrueba(conEtapas: boolean): Pack {
  return {
    id: "respuesta",
    name: "Pack de respuesta",
    branding: { productName: "Prueba", jobNoun: { singular: "operación", plural: "operaciones" } },
    documentTypes: [],
    fields: [{ key: "cliente.nombre", label: "Nombre del cliente", type: "text", aliases: ["Nombre"] }],
    catalogs: [],
    templates: [{ id: "doc", name: "Documento", description: "Plantilla de prueba", category: "Pruebas", mode: "dynamic", review: "optional", fields: ["cliente.nombre"] }],
    compare: [
      { id: "vb", name: "Visto bueno", fields: ["cliente.nombre"], approvalText: "Se da visto bueno.", destinatario: "mutuarias.correoVistoBueno" },
      { id: "cbr", name: "Inscripciones", fields: ["cliente.nombre"], approvalText: "Todo conforme." },
    ],
    ...(conEtapas
      ? {
          stages: [
            { id: "a", label: "A" },
            { id: "b", label: "B", enters: [{ on: "reply-objected:vb" }] },
            { id: "c", label: "C", enters: [{ on: "reply-approved:vb" }] },
          ],
        }
      : {}),
  } as Pack;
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

const carpetas: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

interface Opciones {
  proveedor?: "brevo" | "consola";
  conEtapas?: boolean;
  falla?: Error;
}
async function armar(o: Opciones = {}) {
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "respuesta-"));
  carpetas.push(tmp);
  const enviar = vi.fn(async (_m: unknown) => {
    if (o.falla) throw o.falla;
  });
  const store = new MemoryStore();
  const app = new Capabase({
    pack: packPrueba(o.conEtapas ?? true),
    dataDir: tmp,
    store,
    storage: new LocalStorage(path.join(tmp, "files")),
    gateway: new LocalGateway(),
    secret: "secreto-de-prueba",
    correo: { proveedor: o.proveedor ?? "brevo", enviar },
  });
  await app.whenReady();
  const h = createHandlers(app);
  const reg = await llamar(h, "POST", "auth/register", { body: { orgName: "Estudio Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "secreta123" } });
  expect(reg.status).toBe(201);
  const oid = ((await reg.json()) as { org: { id: string } }).org.id;
  const alta = async (id: string, email: string, role: string) => {
    await store.collection<{ id: string }>("users").insert({ id, orgId: oid, email, name: id, role, passwordHash: await hashPassword("secreta123"), createdAt: new Date().toISOString() } as never);
    const res = await llamar(h, "POST", "auth/login", { body: { email, password: "secreta123" } });
    expect(res.status).toBe(200);
    return (res.headers.get("set-cookie") ?? "").split(";")[0];
  };
  const editora = await alta("usr_editora", "editora@prueba.test", "editor");
  const lector = await alta("usr_lector", "lector@prueba.test", "lector");
  const { session } = await app.login("editora@prueba.test", "secreta123");
  // auth/register manda la verificación y la bienvenida por este mismo espía: se mide solo la respuesta (RO-99)
  enviar.mockClear();
  const jobs = store.paraEmpresa(oid).collection<JobE>("jobs");

  /** Trabajo con un cotejo ya hecho; `correo` = datos de origen puestos a mano */
  const cotejo = async (c: { configId?: string; calza?: boolean; correo?: unknown; snapshots?: boolean } = {}) => {
    const creado = await app.createJob(session, { templateId: "doc", name: "Operación Prueba" });
    await jobs.update(creado.id, (j) => {
      j.fields = { "cliente.nombre": { value: "Persona Inventada", confirmed: true } } as never;
      if (c.snapshots ?? true) j.selectionSnapshots = { mutuarias: { correoVistoBueno: "mesa@mutuaria.test" } };
    });
    const texto = (c.calza ?? true) ? "Comparece Persona Inventada." : "Comparece otra persona distinta.";
    const r = await app.compare(session, creado.id, c.configId ?? "vb", { name: "borrador.txt", data: Buffer.from(texto) });
    expect(r.allMatch).toBe(c.calza ?? true);
    if (c.correo) {
      await jobs.update(creado.id, (j) => {
        (j.comparisons[0] as unknown as Cotejo).correo = c.correo;
      });
    }
    return { jobId: creado.id, cmp: r.id, ruta: `jobs/${creado.id}/compare/${r.id}/reply` };
  };
  const leer = async (id: string) => (await jobs.get(id))!;
  const preparar = (ruta: string, cookie = editora) => llamar(h, "GET", ruta, { cookie });
  const mandar = (ruta: string, body: unknown = { texto: TEXTO, tipo: "conforme" }, cookie = editora) => llamar(h, "POST", ruta, { cookie, body });
  const envios = async (id: string) => (await leer(id)).comparisons[0] as unknown as Cotejo;
  return { app, store, h, enviar, editora, lector, cotejo, leer, preparar, mandar, envios };
}

const PREPARADA = {
  enviable: true,
  motivo: null,
  para: "mesa@mutuaria.test",
  cc: "editora@prueba.test",
  responderA: "editora@prueba.test",
  remitente: "Estudio Prueba",
  tipo: "conforme",
  asunto: "Visto bueno · Operación Prueba",
  asuntos: { conforme: "Visto bueno · Operación Prueba", observaciones: "Observaciones · Operación Prueba" },
  enCadena: false,
};

async function cuerpoDe(res: Response, estado = 200) {
  const texto = await res.text();
  expect(res.status, texto).toBe(estado);
  return JSON.parse(texto) as Record<string, any>;
}

type Enviado = { para: string; asunto: string; [campo: string]: unknown };
/** Los correos enviados: cada caso busca el suyo por asunto y destinatario con `correoCon`, no por posición (RO-99) */
const enviados = (m: Awaited<ReturnType<typeof armar>>) => m.enviar.mock.calls.map((c) => c[0] as Enviado);
const VISTO_BUENO_A_MESA = { asunto: "Visto bueno · Operación Prueba", para: "mesa@mutuaria.test" };
const EN_CADENA = { asunto: "Re: Borrador operación 1", para: "respuestas@mutuaria.test" };

describe("RF-70 · respuesta preparada", () => {
  it("C1 · respuesta preparada sin correo de origen", async () => {
    const m = await armar();
    const calza = await m.cotejo();
    expect(await cuerpoDe(await m.preparar(calza.ruta))).toStrictEqual(PREPARADA);
    const con = await m.cotejo({ calza: false });
    expect(await cuerpoDe(await m.preparar(con.ruta))).toStrictEqual({ ...PREPARADA, tipo: "observaciones", asunto: "Observaciones · Operación Prueba" });
    expect(m.enviar).not.toHaveBeenCalled();
  });

  it("C2 · respuesta preparada en la cadena del correo de la mutuaria", async () => {
    const m = await armar();
    const uno = await m.cotejo({ correo: ORIGEN });
    const esperado = {
      ...PREPARADA,
      para: "respuestas@mutuaria.test",
      asunto: "Re: Borrador operación 1",
      asuntos: { conforme: "Re: Borrador operación 1", observaciones: "Re: Borrador operación 1" },
      enCadena: true,
    };
    expect(await cuerpoDe(await m.preparar(uno.ruta))).toStrictEqual(esperado);
    const { responderA: _r, ...sinResponder } = ORIGEN;
    const dos = await m.cotejo({ correo: { ...sinResponder, asunto: "RE: Borrador operación 1" } });
    const cuerpo = await cuerpoDe(await m.preparar(dos.ruta));
    expect(cuerpo.para).toBe("mesa@mutuaria.test");
    expect(cuerpo.asunto).toBe("RE: Borrador operación 1");
    expect(cuerpo.enCadena).toBe(true);
  });

  it("C3 · reenviado por un miembro: responde a la mutuaria de la operación", async () => {
    const m = await armar();
    const r = await m.cotejo({ correo: REENVIO });
    const cuerpo = await cuerpoDe(await m.preparar(r.ruta));
    expect(cuerpo).toStrictEqual(PREPARADA);
    expect(JSON.stringify(cuerpo)).not.toContain("admin@prueba.test");
    expect(JSON.stringify(cuerpo)).not.toContain("otro@prueba.test");
  });

  it("C4 · sin destinatario no se puede enviar", async () => {
    const m = await armar();
    const casos = [
      await m.cotejo({ configId: "cbr" }),
      await m.cotejo({ snapshots: false }),
      await m.cotejo({ snapshots: false, correo: REENVIO }),
    ];
    for (const c of casos) {
      const cuerpo = await cuerpoDe(await m.preparar(c.ruta));
      expect(cuerpo).toMatchObject({ enviable: false, motivo: "sin_destinatario", para: null });
    }
  });

  it("C5 · sin correo configurado no se puede enviar", async () => {
    const m = await armar({ proveedor: "consola" });
    const r = await m.cotejo();
    for (const cookie of [m.editora, m.lector]) {
      const cuerpo = await cuerpoDe(await m.preparar(r.ruta, cookie));
      expect(cuerpo).toMatchObject({ enviable: false, motivo: "sin_correo", para: "mesa@mutuaria.test" });
    }
  });
});

describe("RF-70 · envío", () => {
  it("C6 · enviar con confirmación registra quién, cuándo, el texto y el tipo", async () => {
    const m = await armar();
    const r = await m.cotejo();
    const reply = (await m.envios(r.jobId)).reply;
    const antes = (await m.leer(r.jobId)).audit.length;
    await cuerpoDe(await m.mandar(r.ruta));

    expect(m.enviar).toHaveBeenCalledTimes(1);
    const enviado = correoCon(enviados(m), VISTO_BUENO_A_MESA);
    expect(enviado).toMatchObject({
      para: "mesa@mutuaria.test",
      cc: "editora@prueba.test",
      responderA: "editora@prueba.test",
      nombreRemitente: "Estudio Prueba",
      asunto: "Visto bueno · Operación Prueba",
    });
    expect(enviado.texto).toBe(TEXTO);
    expect(enviado.html).toBe(htmlCorreo("Visto bueno · Operación Prueba", TEXTO));
    expect(enviado.cabeceras).toBeUndefined();

    const cotejo = await m.envios(r.jobId);
    expect(cotejo.envios).toEqual([
      { por: "editora@prueba.test", en: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/), para: "mesa@mutuaria.test", cc: "editora@prueba.test", asunto: "Visto bueno · Operación Prueba", texto: TEXTO, tipo: "conforme" },
    ]);
    expect(cotejo.reply).toBe(reply);
    const nuevos = (await m.leer(r.jobId)).audit.slice(antes).filter((a) => a.action === "respuesta enviada");
    expect(nuevos).toEqual([expect.objectContaining({ action: "respuesta enviada", by: "editora@prueba.test", detail: "Visto bueno · conforme" })]);

    const otro = await m.cotejo();
    await cuerpoDe(await m.mandar(otro.ruta, { texto: TEXTO, tipo: "observaciones" }));
    expect(correoCon(enviados(m), { asunto: "Observaciones · Operación Prueba", para: "mesa@mutuaria.test" }).asunto).toBe("Observaciones · Operación Prueba");
    expect((await m.leer(otro.jobId)).audit.find((a) => a.action === "respuesta enviada")?.detail).toBe("Visto bueno · con observaciones");
    expect((await m.envios(otro.jobId)).envios?.[0]?.tipo).toBe("observaciones");
  });

  it("C7 · la respuesta sale en la misma cadena", async () => {
    const m = await armar();
    const uno = await m.cotejo({ correo: ORIGEN });
    await cuerpoDe(await m.mandar(uno.ruta));
    const primera = correoCon(enviados(m), EN_CADENA);
    expect(primera).toMatchObject({ para: "respuestas@mutuaria.test", asunto: "Re: Borrador operación 1" });
    expect(primera.cabeceras).toEqual({ "In-Reply-To": "<vb-1@mutuaria.test>", References: "<hilo-0@mutuaria.test> <vb-1@mutuaria.test>" });
    const { referencias: _r, ...sinReferencias } = ORIGEN;
    const dos = await m.cotejo({ correo: sinReferencias });
    await cuerpoDe(await m.mandar(dos.ruta));
    // las dos respuestas van con el mismo asunto y destinatario: la segunda es la del cotejo sin referencias
    expect(correosCon(enviados(m), EN_CADENA)[1]?.cabeceras).toEqual({ "In-Reply-To": "<vb-1@mutuaria.test>", References: "<vb-1@mutuaria.test>" });
  });

  it("C8 · reenviado por un miembro: nunca se responde a quien reenvió", async () => {
    const m = await armar();
    const r = await m.cotejo({ correo: REENVIO });
    await cuerpoDe(await m.mandar(r.ruta));
    expect(m.enviar).toHaveBeenCalledTimes(1);
    const enviado = correoCon(enviados(m), VISTO_BUENO_A_MESA);
    expect(enviado).toMatchObject({ para: "mesa@mutuaria.test", cc: "editora@prueba.test", responderA: "editora@prueba.test", asunto: "Visto bueno · Operación Prueba" });
    expect(enviado.cabeceras).toBeUndefined();
    const guardado = (await m.envios(r.jobId)).envios;
    expect(guardado).toHaveLength(1);
    for (const texto of [JSON.stringify(enviado), JSON.stringify(guardado)]) {
      expect(texto).not.toContain("admin@prueba.test");
      expect(texto).not.toContain("otro@prueba.test");
    }
  });

  it("C9 · cada envío confirmado queda registrado", async () => {
    const m = await armar();
    const r = await m.cotejo();
    await cuerpoDe(await m.mandar(r.ruta));
    await cuerpoDe(await m.mandar(r.ruta, { texto: "Segundo texto.", tipo: "observaciones" }));
    expect((await m.envios(r.jobId)).envios?.map((e) => [e.texto, e.tipo])).toEqual([
      [TEXTO, "conforme"],
      ["Segundo texto.", "observaciones"],
    ]);
  });
});

describe("RF-70 · etapa", () => {
  it("C10 · el tipo confirmado es el hecho que mueve la etapa", async () => {
    const m = await armar();
    const r = await m.cotejo();
    expect((await m.leer(r.jobId)).stage).toBe("a");
    const etapas = async () => (await m.leer(r.jobId)).audit.filter((a) => a.action === "etapa").map(({ by, detail }) => ({ by, detail }));

    await cuerpoDe(await m.mandar(r.ruta, { texto: TEXTO, tipo: "observaciones" }));
    const primero = await m.leer(r.jobId);
    expect(primero.stage).toBe("b");
    expect(primero.stageHistory?.at(-1)).toMatchObject({ stage: "b", by: "sistema" });
    expect(await etapas()).toEqual([{ by: "sistema", detail: "A → B" }]);
    expect(primero.audit.filter((a) => a.action === "respuesta enviada")).toHaveLength(1);

    await cuerpoDe(await m.mandar(r.ruta, { texto: TEXTO, tipo: "conforme" }));
    expect((await m.leer(r.jobId)).stage).toBe("c");
    expect((await etapas()).at(-1)).toEqual({ by: "sistema", detail: "B → C" });

    await cuerpoDe(await m.mandar(r.ruta, { texto: TEXTO, tipo: "observaciones" }));
    expect((await m.leer(r.jobId)).stage).toBe("c");
    expect(await etapas()).toHaveLength(2);
  });

  it("C11 · sin disparador declarado el envío no mueve la etapa", async () => {
    const m = await armar();
    const r = await m.cotejo({ configId: "cbr", correo: ORIGEN });
    await cuerpoDe(await m.mandar(r.ruta));
    expect(m.enviar).toHaveBeenCalledTimes(1);
    const j = await m.leer(r.jobId);
    expect(j.stage).toBe("a");
    expect(j.audit.filter((a) => a.action === "etapa")).toEqual([]);

    const sin = await armar({ conEtapas: false });
    const s = await sin.cotejo();
    await cuerpoDe(await sin.mandar(s.ruta));
    expect(sin.enviar).toHaveBeenCalledTimes(1);
    const js = await sin.leer(s.jobId);
    expect(js.stage).toBeUndefined();
    expect(js.stageHistory).toBeUndefined();
  });
});

describe("RF-70 · errores", () => {
  it("C12 · el rol lector no envía", async () => {
    const m = await armar();
    const r = await m.cotejo();
    const antes = await m.leer(r.jobId);
    const res = await m.mandar(r.ruta, { texto: TEXTO, tipo: "conforme" }, m.lector);
    expect(await cuerpoDe(res, 403)).toMatchObject({ error: "Tu rol no permite esta acción" });
    expect(m.enviar).not.toHaveBeenCalled();
    expect(await m.leer(r.jobId)).toEqual(antes);
  });

  it("C13 · un cotejo que no existe responde 404", async () => {
    const m = await armar();
    const r = await m.cotejo();
    const ruta = `jobs/${r.jobId}/compare/cmp_inventado/reply`;
    expect(await cuerpoDe(await m.mandar(ruta), 404)).toMatchObject({ error: "El cotejo no existe" });
    expect(await cuerpoDe(await m.preparar(ruta), 404)).toMatchObject({ error: "El cotejo no existe" });
    expect(m.enviar).not.toHaveBeenCalled();
  });

  it("C14 · sin texto o sin tipo no se envía", async () => {
    const m = await armar();
    const r = await m.cotejo();
    const antes = await m.leer(r.jobId);
    const casos: Array<[unknown, string]> = [
      [{ texto: "   ", tipo: "conforme" }, "Escribe el texto de la respuesta."],
      [{ tipo: "conforme" }, "Escribe el texto de la respuesta."],
      [{ texto: "Texto." }, "Elige el tipo de respuesta."],
      [{ texto: "Texto.", tipo: "otro" }, "Elige el tipo de respuesta."],
    ];
    for (const [body, error] of casos) expect(await cuerpoDe(await m.mandar(r.ruta, body), 400)).toMatchObject({ error });
    expect(m.enviar).not.toHaveBeenCalled();
    expect(await m.leer(r.jobId)).toEqual(antes);
  });

  it("C15 · sin correo o sin destinatario responde 409", async () => {
    const consola = await armar({ proveedor: "consola" });
    const brevo = await armar();
    for (const [m, configId] of [[consola, "vb"], [brevo, "cbr"]] as const) {
      const r = await m.cotejo({ configId });
      const antes = await m.leer(r.jobId);
      expect(await cuerpoDe(await m.mandar(r.ruta), 409)).toMatchObject({ error: SIN_ENVIO });
      expect(m.enviar).not.toHaveBeenCalled();
      expect(await m.leer(r.jobId)).toEqual(antes);
    }
  });

  it("C16 · si el proveedor falla no queda registro ni cambia la etapa", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const m = await armar({ falla: new Error("Brevo respondió 500") });
    const r = await m.cotejo();
    const res = await m.mandar(r.ruta);
    const cuerpo = await cuerpoDe(res, 502);
    expect(cuerpo).toMatchObject({ error: "No pudimos enviar la respuesta. Vuelve a intentar en unos minutos." });
    expect(JSON.stringify(cuerpo)).not.toContain("Brevo respondió 500");
    expect(m.enviar).toHaveBeenCalledTimes(1);
    const j = await m.leer(r.jobId);
    expect((j.comparisons[0] as unknown as Cotejo).envios ?? []).toEqual([]);
    expect(j.audit.filter((a) => a.action === "respuesta enviada")).toEqual([]);
    expect(j.stage).toBe("a");
  });
});

describe("RF-70 · rubro", () => {
  it("C30 · sin términos del rubro en lo común", async () => {
    const archivo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "engine", "respuesta.ts");
    const fuente = await fs.readFile(archivo, "utf8").catch(() => null);
    expect(fuente, "falta capabase_core/src/engine/respuesta.ts").not.toBeNull();
    expect(fuente).not.toMatch(/mutuari|visto bueno|reparos|abogad|notar|conservador|escritura/i);
  });
});
