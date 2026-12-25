/**
 * Tarea 66 · RF-68 · cotejo por mutuaria en el nicho jurídico (C10, C11 y C14), con los documentos de muestra
 * (ficticios). Corre en modo local (sin IA), con MemoryStore y una carpeta temporal.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { Capabase, LocalGateway, MemoryStore, LocalStorage } from "@capabase/core/server";
import { formatRut } from "@capabase/core/chile";
import { compareFieldsFor } from "@capabase/core/client";
import type { Job, Session } from "@capabase/core";
import { pack } from "../lib/pack";

const MUESTRAS = path.join(__dirname, "..", "muestras", "Operación de ejemplo");

const POR_OMISION = [
  "comprador.nombre",
  "comprador.rut",
  "comprador.estadoCivil",
  "comprador2.nombre",
  "comprador2.rut",
  "comprador2.estadoCivil",
  "vendedor.rut",
  "inmueble.rol",
  "precio",
  "ahorro",
  "subsidio.total",
  "credito.monto",
  "credito.plazo",
  "credito.tasa",
  "credito.dividendo",
  "resolucion.numero",
  "credito.cae",
  "comprador.regimen",
  "comprador2.regimen",
  "fiador.nombre",
  "fiador.rut",
  "fiador.estadoCivil",
  "fiador.regimen",
  "resolucion.fecha",
  "resolucion.region",
];

describe("RF-68 · lista del nicho jurídico", () => {
  it("C10 · lista por omisión y campo de la mutuaria", () => {
    const vb = pack.compare?.find((c) => c.id === "visto-bueno");
    expect(vb?.fields).toEqual(POR_OMISION);
    const existentes = new Set(pack.fields.map((f) => f.key));
    expect(POR_OMISION.filter((k) => !existentes.has(k))).toEqual([]);
    expect(vb?.fieldsBy).toEqual({ catalog: "mutuarias", field: "datosCotejo" });

    const cbr = pack.compare?.find((c) => c.id === "inscripciones-cbr");
    expect(cbr?.fields).toHaveLength(6);
    expect(cbr?.fieldsBy).toBeUndefined();

    const campos = pack.catalogs?.find((c) => c.id === "mutuarias")?.fields ?? [];
    const i = campos.findIndex((f) => f.key === "datosCotejo");
    expect(campos[i]).toEqual({ key: "datosCotejo", label: "Datos que se cotejan", type: "text", hint: "Si no marcas ninguno, se cotejan todos los de la lista." });
    expect(campos[i + 1]?.key).toBe("insumosExigidos");
  });
});

describe("RF-68 · cotejo de una operación de muestra", () => {
  let tmp = "";
  let app: Capabase;
  let s: Session;
  let job: Job;
  let mutuariaId = "";

  beforeAll(async () => {
    tmp = await fs.mkdtemp(path.join(os.tmpdir(), "cotejo-juridico-"));
    app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x" });
    ({ session: s } = await app.register({ orgName: "Estudio", name: "Abogada", email: "a@example.com", password: "clave-segura" }));
    const [mutuaria] = await app.listCatalog(s, "mutuarias");
    const [proyecto] = await app.listCatalog(s, "proyectos");
    mutuariaId = mutuaria.id;
    const creado = await app.createJob(s, { templateId: "escritura", name: "Camila Rojas Muñoz", selections: { mutuarias: mutuaria.id, proyectos: proyecto.id } });
    const files = (await fs.readdir(MUESTRAS)).filter((f) => !f.startsWith("Borrador") && !f.startsWith("Inscripciones"));
    await app.addFiles(s, creado.id, await Promise.all(files.map(async (f) => ({ name: f, data: await fs.readFile(path.join(MUESTRAS, f)) }))));
    await app.process(s, creado.id);
    for (let i = 0; i < 400; i++) {
      job = await app.getJob(s, creado.id);
      if (job.status === "pendiente_revision" || job.status === "error_extraccion") break;
      await new Promise((r) => setTimeout(r, 50));
    }
    expect(job.status).toBe("pendiente_revision");
  }, 60_000);

  afterAll(async () => {
    await fs.rm(tmp, { recursive: true, force: true });
  });

  const elegir = (datosCotejo: string) => app.updateCatalogItem(s, "mutuarias", mutuariaId, { datosCotejo });
  const cotejar = async () =>
    app.compare(s, job.id, "visto-bueno", { name: "borrador.pdf", data: await fs.readFile(path.join(MUESTRAS, "Borrador notaría con diferencia - Rojas Muñoz.pdf")) });

  it("C11 · la mutuaria de la operación elige los datos", async () => {
    await elegir("comprador.rut,precio");
    const dos = await cotejar();
    expect(dos.items.map((i) => [i.key, i.status])).toEqual([
      ["comprador.rut", "match"],
      ["precio", "match"],
    ]);

    expect(pack.fields.some((f) => f.key === "comprador.profesion")).toBe(true);
    await elegir("comprador.rut,comprador.profesion");
    expect((await cotejar()).items.map((i) => i.key)).toEqual(["comprador.rut"]);

    await elegir("");
    const todos = (await cotejar()).items.map((i) => i.key);
    expect(todos).toEqual(expect.arrayContaining(["comprador.nombre", "credito.monto"]));
    expect(todos.filter((k) => !POR_OMISION.includes(k))).toEqual([]);
  }, 60_000);

  it("C16 · la elección de las 25 claves se guarda entera", async () => {
    const todas = POR_OMISION.join(",");
    expect(todas).toHaveLength(383);
    await elegir(todas);
    const guardado = (await app.listCatalog(s, "mutuarias")).find((m) => m.id === mutuariaId)?.data.datosCotejo;
    expect(guardado).toBe(todas);
    const vb = pack.compare!.find((c) => c.id === "visto-bueno")!;
    expect(compareFieldsFor(vb, guardado)).toEqual(POR_OMISION);

    // una clave fuera de la lista sigue sin agregarse
    await elegir("comprador.rut,comprador.profesion");
    expect((await cotejar()).items.map((i) => i.key)).toEqual(["comprador.rut"]);
  }, 60_000);

  it("C14 · una coincidencia parcial ya no calza", async () => {
    await elegir("");
    const nombre = job.fields["comprador.nombre"]!.value!;
    const rut = formatRut(job.fields["comprador.rut"]!.value!);
    const borrador = (quien: string, cedula: string) =>
      app.compare(s, job.id, "visto-bueno", { name: "borrador.txt", data: Buffer.from(`Comparece doña ${quien}, chilena, cédula número ${cedula}.`) });
    const estados = (r: Awaited<ReturnType<typeof borrador>>) => Object.fromEntries(r.items.map((i) => [i.key, i.status]));

    // gemelo de presencia: con el nombre y el RUT completos sí calzan
    const completo = estados(await borrador(nombre, rut));
    expect(completo["comprador.nombre"]).toBe("match");
    expect(completo["comprador.rut"]).toBe("match");

    const parcial = await borrador(nombre.split(" ").slice(0, -1).join(" "), `9${rut}`);
    expect(Object.keys(estados(parcial))).toEqual(expect.arrayContaining(["comprador.nombre", "comprador.rut"]));
    expect(estados(parcial)["comprador.nombre"]).not.toBe("match");
    expect(estados(parcial)["comprador.rut"]).not.toBe("match");
    expect(parcial.allMatch).toBe(false);
  }, 60_000);
});
