/**
 * RF-58 en el nicho jurídico (C24, C26, C27). Datos inventados, `MemoryStore` y modo local (sin IA); sin red.
 */
import { describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs, readFileSync } from "node:fs";
import { Capabase, LocalGateway, LocalStorage, MemoryStore, createHandlers, sessionCookieName } from "@capabase/core/server";
import { pack } from "../lib/pack";

const plantilla = (id: string) => pack.templates.find((t) => t.id === id)!;

describe("RF-58 · nicho jurídico", () => {
  it("C24 · la escritura se genera desde matrices por mutuaria y proyecto y declara sus etiquetas derivadas", () => {
    const escritura = plantilla("escritura");
    expect(escritura.matrixBy).toEqual({ catalog: "mutuarias", optionalCatalog: "proyectos" });
    const derivadas: Record<string, string[]> = escritura.derivedTags ?? {};
    const contiene: Array<[string, string[]]> = [
      ["comprador.don", ["comprador.genero"]],
      ["comprador.estadoCivilTexto", ["comprador.estadoCivil", "comprador.regimen"]],
      ["fiador.estadoCivilTexto", ["fiador.estadoCivil"]],
      ["inmueble.esDepartamento", ["inmueble.tipo"]],
      ["inmueble.esCasa", ["inmueble.tipo"]],
      ["subsidio.tieneDesglose", ["subsidio.base"]],
    ];
    for (const [etiqueta, claves] of contiene) expect(derivadas[etiqueta], etiqueta).toEqual(expect.arrayContaining(claves));
    const campos = new Set(escritura.fields);
    expect(Object.values(derivadas).flat().filter((k) => !campos.has(k))).toEqual([]);
    for (const id of ["informe-final", "informe-final-cierre"]) {
      expect(plantilla(id).matrixBy, id).toBeUndefined();
      expect(plantilla(id).derivedTags, id).toBeUndefined();
    }
  });

  it("C26 · Plantillas monta el panel de matrices", () => {
    const fuente = readFileSync(path.join(__dirname, "..", "app", "(app)", "plantillas", "page.tsx"), "utf8");
    expect(fuente).toContain("@capabase/estructura/rutas/matrices");
    expect(fuente).toContain("matrixBy");
    expect(fuente).toMatch(/isAdmin=\{/);
    expect(fuente).toContain("templateDocxUrl(");
  });

  it("C27 · la plantilla de ejemplo no da faltantes por sus etiquetas derivadas", async () => {
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-matrices-"));
    const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x" });
    const { session: s, token } = await app.register({ orgName: "Estudio", name: "Abogada", email: "a@example.com", password: "clave-segura" });
    const [mutuaria] = await app.listCatalog(s, "mutuarias");

    const form = new FormData();
    const bytes = await fs.readFile(path.join(__dirname, "..", "plantillas", "escritura-compraventa-mutuo.docx"));
    form.append("file", new File([new Uint8Array(bytes)], "matriz.docx"));
    form.append("mutuarias", mutuaria.id);
    const req = new Request("http://localhost/api/templates/escritura/matrices", {
      method: "POST",
      headers: { origin: "http://localhost", cookie: `${sessionCookieName(pack.id)}=${encodeURIComponent(token)}` },
      body: form,
    });
    const res = await createHandlers(app).POST(req, { params: Promise.resolve({ path: ["templates", "escritura", "matrices"] }) });
    expect(res.status, await res.clone().text()).toBe(201);
    const { missingTags } = (await res.json()) as { missingTags: string[] };
    expect(Array.isArray(missingTags)).toBe(true);
    for (const k of ["comprador.genero", "comprador.estadoCivil", "comprador.regimen", "fiador.genero", "fiador.estadoCivil", "inmueble.tipo"]) expect(missingTags).not.toContain(k);
    await fs.rm(tmp, { recursive: true, force: true });
  });
});
