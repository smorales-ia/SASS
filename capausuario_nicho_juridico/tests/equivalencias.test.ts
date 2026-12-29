/**
 * Tarea 67 · bloque 5 · RF-82 en el nicho jurídico (C15 y C16). Pack real, insumos inventados (RN-12), modo local
 * (`LocalGateway`, sin IA ni red), `MemoryStore` y almacenamiento temporal.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "@capabase/core/server";
import type { Session } from "@capabase/core";
import { pack } from "../lib/pack";

const INSCRIPCIONES = ["dominio", "hipoteca", "prohibicionAcreedor", "prohibicionServiu"];
/** S3 de la spec */
const EXCLUIDOS = [
  "comprador.nombre", "comprador.conyuge", "comprador2.nombre", "comprador2.conyuge", "fiador.nombre", "fiador.conyuge",
  "mandatario.nombre", "notario.nombre", "abogado.nombre", "mutuaria.representante", "proyecto.representanteVendedor",
  "vendedor.nombre", "mutuaria.nombre", "proyecto.nombre", "proyecto.conservador", "bancoAlzante",
  "inmueble.deslindes",
  "inmueble.superficieTerreno", "inmueble.superficieConstruida",
  "operacion.numero", "inmueble.rol", "inmueble.unidad", "inmueble.estacionamiento", "inmueble.bodega",
  "credito.tablaDesarrollo", "resolucion.numero", "conservador.caratula", "conservador.enlaceSeguimiento",
  ...INSCRIPCIONES.flatMap((i) => ["fojas", "numero", "anio"].map((p) => `cbr.${i}.${p}`)),
];
const excluye = () => (pack as unknown as { equivalences?: { exclude: string[] } }).equivalences?.exclude;

const carpetas: string[] = [];
afterEach(async () => {
  vi.restoreAllMocks();
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

describe("RF-82 · nicho jurídico", () => {
  it("C15 · nombres, deslindes, superficies e identificadores excluidos", () => {
    const lista = excluye();
    expect([...(lista ?? [])].sort()).toEqual([...EXCLUIDOS].sort());
    const tipo = new Map(pack.fields.map((f) => [f.key, f.type]));
    for (const k of lista!) expect(tipo.has(k), k).toBe(true);
    for (const k of ["comprador.profesion", "comprador2.profesion", "fiador.profesion"]) {
      expect(lista, k).not.toContain(k);
      expect(tipo.get(k), k).toBeDefined();
      expect(["rut", "money", "date", "number", "percent"], k).not.toContain(tipo.get(k));
    }
    expect(tipo.get("credito.plazo")).toBe("number");
    expect(tipo.get("credito.tasa")).toBe("percent");
    expect(tipo.get("credito.cae")).toBe("percent");
  });

  it("C16 · la profesión corregida tres veces se vuelve equivalencia", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-equiv-"));
    carpetas.push(tmp);
    const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x", correo: { proveedor: "consola", enviar: async () => undefined } });
    const h = createHandlers(app) as unknown as Record<string, (r: Request, c: { params: Promise<{ path: string[] }> }) => Promise<Response>>;
    const llamar = async (metodo: string, ruta: string, cookie?: string, body?: unknown) => {
      const req = new Request(`http://localhost/api/${ruta}`, {
        method: metodo,
        headers: { ...(cookie ? { cookie, origin: "http://localhost" } : {}), ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      return h[metodo]!(req, { params: Promise.resolve({ path: ruta.split("/") }) });
    };

    // el pack declara términos (RF-55): la cookie sale del token del alta, no de `POST auth/login`
    const { token, session: s } = await app.register({ orgName: "Estudio", name: "Abogada", email: "a@example.com", password: "clave-segura" });
    const cookie = `${sessionCookieName(pack.id)}=${encodeURIComponent(token)}`;
    const [mutuaria] = await app.listCatalog(s, "mutuarias");
    const [proyecto] = await app.listCatalog(s, "proyectos");

    const operacion = async (session: Session) => {
      const { id } = await app.createJob(session, { templateId: "escritura", name: "Operación de prueba", selections: { mutuarias: mutuaria!.id, proyectos: proyecto!.id } });
      await app.addFiles(session, id, [{ name: "orden.txt", data: Buffer.from("Profesión: ING. COMERCIAL\nNombre: Persona Inventada\nN° Operación: OP-1") }]);
      await app.process(session, id);
      for (let i = 0; i < 400; i++) {
        const j = await app.getJob(session, id);
        if (j.status === "pendiente_revision") return j;
        if (j.status.startsWith("error")) break;
        await new Promise((r) => setTimeout(r, 25));
      }
      throw new Error("la operación no quedó en revisión");
    };

    for (let i = 0; i < 3; i++) {
      const job = await operacion(s);
      expect(job.fields["comprador.profesion"]).toMatchObject({ value: "ING. COMERCIAL", origin: "heuristic" });
      expect(job.fields["comprador.nombre"]).toMatchObject({ value: "Persona Inventada", origin: "heuristic" });
      expect(job.fields["operacion.numero"]).toMatchObject({ value: "OP-1", origin: "heuristic" });
      await app.reviewFields(s, job.id, {
        "comprador.profesion": { value: "ingeniero comercial" },
        "comprador.nombre": { value: "Persona Corregida" },
        "operacion.numero": { value: "OP-2" },
      });
    }

    const res = await llamar("GET", "equivalences", cookie);
    expect(res.status).toBe(200);
    const { proposals } = (await res.json()) as { proposals: Array<{ id: string; field: string; label: string }> };
    expect(proposals.map((p) => [p.field, p.label])).toEqual([["comprador.profesion", "Profesión u oficio"]]);
    expect((await llamar("POST", `equivalences/${proposals[0]!.id}/accept`, cookie)).status).toBe(200);

    const cuarta = await operacion(s);
    expect(cuarta.fields["comprador.profesion"]).toMatchObject({ value: "ingeniero comercial", origin: "equivalence" });
    expect(cuarta.fields["comprador.nombre"]).toMatchObject({ value: "Persona Inventada", origin: "heuristic" });
    expect(cuarta.fields["operacion.numero"]).toMatchObject({ value: "OP-1", origin: "heuristic" });
  }, 90_000);
});
