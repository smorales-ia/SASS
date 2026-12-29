/**
 * Tarea 66 · bloque 3 · correo de visto bueno en el nicho jurídico (RF-69 · C25 a C27; RF-70 · C23). Modo local (sin IA),
 * `MemoryStore`, carpeta temporal y `fetch` doble: ninguna llamada a la red. Datos inventados (RN-12).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "@capabase/core/server";
import type { Job } from "@capabase/core";
import { pack } from "../lib/pack";

const SECRETO = "s".repeat(40);
const ADJUNTO = "Comprador Persona Prueba, RUT 11.111.111-1";

type JobE = Job & { stage?: string };
type Cotejo = { configId: string; mailId?: string; correo?: Record<string, unknown> };
type PackE = typeof pack & { inbound?: Record<string, unknown> };

describe("RF-69 y RF-70 · declaraciones del pack jurídico", () => {
  it("C25 · el pack declara el correo de entrada", () => {
    const inbound = (pack as PackE).inbound;
    expect(inbound).toEqual({
      compareId: "visto-bueno",
      templates: ["escritura"],
      senderCatalog: "mutuarias",
      senderField: "correoVistoBueno",
      matchFields: ["comprador.rut", "comprador.nombre"],
      reviewPath: "/operaciones/{id}/visto-bueno",
    });
    const etapa = pack.stages?.find((s) => s.id === "en_visto_bueno");
    expect(etapa?.enters?.map((t) => t.on)).toContain(`compare-inbound:${inbound?.compareId}`);
  });

  it("C23 · el cotejo visto-bueno declara el destinatario", () => {
    const con = (pack.compare ?? []).filter((c) => "destinatario" in c);
    expect(con.map((c) => [c.id, (c as { destinatario?: string }).destinatario])).toEqual([["visto-bueno", "mutuarias.correoVistoBueno"]]);
    const hechos = (pack.stages ?? []).flatMap((s) => s.enters ?? []).map((t) => t.on);
    expect(hechos).toEqual(expect.arrayContaining(["reply-approved:visto-bueno", "reply-objected:visto-bueno"]));
  });
});

describe("RF-69 · un visto bueno recibido por correo", () => {
  let tmp = "";
  beforeEach(async () => {
    tmp = await fs.mkdtemp(path.join(os.tmpdir(), "correo-juridico-"));
    vi.stubEnv("CORREO_ENTRADA_DOMINIO", "entrada.prueba");
    vi.stubEnv("CORREO_ENTRADA_SECRETO", SECRETO);
    vi.stubEnv("BREVO_API_KEY", "k".repeat(20));
    vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba");
    vi.stubGlobal("fetch", vi.fn(async () => new Response(ADJUNTO, { status: 200 })));
    vi.spyOn(console, "info").mockImplementation(() => undefined);
  });
  afterEach(async () => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    await fs.rm(tmp, { recursive: true, force: true });
  });

  async function armar() {
    const store = new MemoryStore();
    const app = new Capabase({ pack, dataDir: tmp, store, storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x" });
    const { token, session: s } = await app.register({ orgName: "Estudio Prueba", name: "Abogada Prueba", email: "admin@prueba.test", password: "clave-segura", aceptaTerminos: pack.legal?.version });
    await store.collection<{ id: string }>("users").insert({ id: "usr_editora", orgId: s.org.id, email: "editora@prueba.test", name: "Editora Prueba", role: "editor", passwordHash: "x", correoVerificado: true, createdAt: new Date().toISOString() } as never);
    const h = createHandlers(app);
    async function llamar(metodo: string, ruta: string, init: { cookie?: string; body?: unknown } = {}) {
      const req = new Request(`http://localhost/api/${ruta}`, {
        method: metodo,
        headers: { ...(init.cookie ? { cookie: init.cookie, origin: "http://localhost" } : {}), ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
        body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      });
      return (h as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>)[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
    }
    const cookie = `${sessionCookieName(pack.id)}=${token}`;

    const [mutuaria] = await app.listCatalog(s, "mutuarias");
    const [proyecto] = await app.listCatalog(s, "proyectos");
    await app.updateCatalogItem(s, "mutuarias", mutuaria.id, { correoVistoBueno: "vb@mutuaria.prueba" });
    const creado = await app.createJob(s, { templateId: "escritura", name: "Operación Prueba", selections: { mutuarias: mutuaria.id, proyectos: proyecto.id } });
    const jobs = store.paraEmpresa(s.org.id).collection<JobE>("jobs");
    await jobs.update(creado.id, (j) => {
      j.fields = {
        "comprador.nombre": { value: "Persona Prueba", confirmed: true },
        "comprador.rut": { value: "11111111-1", confirmed: true },
      } as never;
      j.status = "generada";
      j.stage = "escritura_lista";
      j.assignee = "usr_editora";
    });
    const leer = async () => (await jobs.get(creado.id))!;
    const bandeja = await llamar("GET", "inbox", { cookie });
    expect(bandeja.status).toBe(200);
    const { address } = (await bandeja.json()) as { address: string };
    const enviar = async (messageId: string, de: string) => {
      const res = await llamar("POST", `entrada/correo/${SECRETO}`, {
        body: {
          items: [
            {
              MessageId: messageId,
              From: { Address: de },
              Recipients: [address],
              Subject: "Borrador",
              RawTextBody: "Adjunto borrador",
              Attachments: [{ Name: "borrador.txt", ContentType: "text/plain", ContentLength: 80, DownloadToken: "tok-1" }],
            },
          ],
        },
      });
      expect(res.status).toBe(200);
    };
    const carpeta = async () => {
      const res = await llamar("GET", `jobs/${creado.id}/folder`, { cookie });
      expect(res.status).toBe(200);
      return res.json();
    };
    return { app, orgId: s.org.id, cookie, jobId: creado.id, llamar, leer, enviar, carpeta };
  }

  const cotejos = (j: JobE) => j.comparisons as unknown as Cotejo[];

  it("C26 · un visto bueno de la mutuaria se coteja en su operación", async () => {
    const m = await armar();
    const antes = await m.carpeta();
    await m.enviar("<m1@mutuaria.prueba>", "vb@mutuaria.prueba");
    const j = await m.leer();
    expect(cotejos(j)).toHaveLength(1);
    expect(cotejos(j)[0].configId).toBe("visto-bueno");
    expect(typeof cotejos(j)[0].mailId).toBe("string");
    expect(cotejos(j)[0].correo).toBeDefined();
    expect(cotejos(j)[0].correo).not.toHaveProperty("deMiembro");
    expect(j.stage).toBe("en_visto_bueno");
    const avisos = (await m.app.avisos.listar(m.orgId, "usr_editora")).items.filter((a) => a.evento === "trabajo_listo");
    expect(avisos).toHaveLength(1);
    expect(avisos[0].cuerpo).toContain(`/operaciones/${m.jobId}/visto-bueno.`);
    expect(await m.carpeta()).toEqual(antes);
  }, 60_000);

  it("C27 · el reenvío de la editora vuelve a En visto bueno", async () => {
    const m = await armar();
    const res = await m.llamar("PATCH", `jobs/${m.jobId}`, { cookie: m.cookie, body: { stage: "con_reparos" } });
    expect(res.status).toBe(200);
    // el admin recién registrado sigue con el correo sin verificar: no es remitente autorizado
    await m.enviar("<a@prueba.test>", "admin@prueba.test");
    const sin = await m.leer();
    expect(cotejos(sin)).toEqual([]);
    expect(sin.stage).toBe("con_reparos");
    await m.enviar("<b@prueba.test>", "editora@prueba.test");
    const con = await m.leer();
    expect(cotejos(con)).toHaveLength(1);
    expect(cotejos(con)[0].correo?.deMiembro).toBe(true);
    expect(con.stage).toBe("en_visto_bueno");
  }, 60_000);
});
