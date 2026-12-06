/**
 * RF-32 · C10: el nicho jurídico declara sus `muestras` y `POST onboarding/sample-job` crea con ellas el trabajo de la
 * escritura. MemoryStore, LocalStorage en una carpeta temporal y LocalGateway (sin IA ni red); datos inventados.
 * Los dos `typecheck` del criterio se miden con comandos (ver 02-pruebas.md).
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "@capabase/core/server";
import { pack } from "../lib/pack";

const MUESTRAS = path.join(__dirname, "..", "muestras", "Operación de ejemplo");
const dirs: string[] = [];

afterEach(async () => {
  for (const d of dirs.splice(0)) await fs.rm(d, { recursive: true, force: true });
});

async function llamar(h: ReturnType<typeof createHandlers>, metodo: "GET" | "POST", ruta: string, cookie?: string) {
  const req = new Request(`http://localhost/api/${ruta}`, {
    method: metodo,
    headers: { ...(cookie ? { cookie } : {}), ...(metodo === "POST" ? { "Content-Type": "application/json" } : {}) },
    body: metodo === "POST" ? "{}" : undefined,
  });
  return h[metodo](req, { params: Promise.resolve({ path: ruta.split("/") }) });
}

describe("RF-32 · muestras del nicho jurídico", () => {
  it("C10 · el nicho jurídico crea el trabajo de muestra con sus muestras/", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-muestra-"));
    dirs.push(tmp);
    const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x" });
    await app.whenReady();
    const h = createHandlers(app);
    const { token, session } = await app.register({ orgName: "Estudio Prueba", name: "Abogada Prueba", email: "abogada@prueba.test", password: "clave-segura" });
    const cookie = `${sessionCookieName(pack.id)}=${token}`;

    const res = await llamar(h, "POST", "onboarding/sample-job", cookie);
    expect(res.status).toBe(201);
    const { id } = await res.json();
    const job = await app.getJob(session, id);

    const [mutuaria] = await app.listCatalog(session, "mutuarias");
    const [proyecto] = await app.listCatalog(session, "proyectos");
    const esperados = (await fs.readdir(MUESTRAS)).filter((f) => !f.startsWith("Borrador") && !f.startsWith("Inscripciones"));
    expect(esperados).toHaveLength(4);
    expect(job.templateId).toBe("escritura");
    expect(job.status).toBe("documentos_cargados");
    expect(job.selections.mutuarias).toBe(mutuaria.id);
    expect(job.selections.proyectos).toBe(proyecto.id);
    expect(job.files.map((f) => f.name).sort()).toEqual([...esperados].sort());
  }, 60_000);
});
