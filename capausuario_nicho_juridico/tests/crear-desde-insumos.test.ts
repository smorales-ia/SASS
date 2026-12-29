/**
 * Tarea 65 · RF-66 · crear la escritura desde la ODE (C12 a C14). Solo la muestra ficticia y datos inventados (RN-12);
 * base en memoria, carpeta temporal y modo local (sin IA).
 */
import { afterEach, describe, expect, it } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import ExcelJS from "exceljs";
import { Capabase, LocalGateway, MemoryStore, LocalStorage } from "@capabase/core/server";
import type { Session } from "@capabase/core";
import { pack } from "../lib/pack";

const ODE = "ODE ejemplo - Rojas Muñoz.xlsx";
const RUTA_ODE = path.join(__dirname, "..", "muestras", "Operación de ejemplo", ODE);

type Propuesta = { fileName: string; group: string | null; title: string | null; selections: Record<string, string>; unmatched?: string };
type ConPropuesta = { proposeFromFile?: (s: Session, templateId: string, file: { name: string; data: Buffer }) => Promise<Propuesta> };

const carpetas: string[] = [];
afterEach(async () => {
  for (const c of carpetas.splice(0)) await fs.rm(c, { recursive: true, force: true });
});

async function mundo() {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "juridico-ingreso-"));
  carpetas.push(tmp);
  const app = new Capabase({ pack, dataDir: tmp, store: new MemoryStore(), storage: new LocalStorage(path.join(tmp, "files")), gateway: new LocalGateway(), secret: "x" });
  const { session: s } = await app.register({ orgName: "Empresa Prueba", name: "Admin Prueba", email: "admin@prueba.test", password: "clave-segura" });
  const proponer = (name: string, data: Buffer) => {
    const conPropuesta = app as unknown as ConPropuesta;
    expect(conPropuesta.proposeFromFile, "app.proposeFromFile").toBeTypeOf("function");
    return conPropuesta.proposeFromFile!.call(app, s, "escritura", { name, data });
  };
  return { app, s, proponer };
}

describe("RF-66 · la escritura desde la ODE", () => {
  it("C12 · la escritura se puede crear desde la ODE", () => {
    const intakeDe = (id: string) => {
      const t = pack.templates.find((x) => x.id === id) as { intake?: unknown } | undefined;
      expect(t, id).toBeDefined();
      return t!.intake;
    };
    expect(intakeDe("escritura")).toEqual({ titleField: "comprador.nombre", groupField: "comprador.rut" });
    expect(intakeDe("informe-final")).toBeUndefined();
    expect(intakeDe("informe-final-cierre")).toBeUndefined();
  });

  it("C13 · la ODE de muestra propone el comprador y nada que no traiga", async () => {
    const { proponer } = await mundo();
    const propuesta = await proponer(ODE, await fs.readFile(RUTA_ODE));
    expect(propuesta.group).toBe("15.678.234-3");
    expect(propuesta.title).toBe("CAMILA ANDREA ROJAS MUÑOZ");
    expect(propuesta.selections).toEqual({});
  }, 30_000);

  it("C14 · mutuaria y proyecto que la ODE nombra se proponen", async () => {
    const { app, s, proponer } = await mundo();
    const [mutuaria] = await app.listCatalog(s, "mutuarias");
    const [proyecto] = await app.listCatalog(s, "proyectos");
    const libro = new ExcelJS.Workbook();
    const hoja = libro.addWorksheet("ODE");
    hoja.addRow(["Nombre", "Persona Prueba"]);
    hoja.addRow(["RUT", "12.345.678-5"]);
    hoja.addRow(["Mutuaria", "Administradora de Mutuos Ejemplo S.A."]);
    hoja.addRow(["Proyecto", "Condominio Los Aromos Etapa 1"]);
    const propuesta = await proponer("ODE prueba.xlsx", Buffer.from(await libro.xlsx.writeBuffer()));
    expect(propuesta.selections).toEqual({ mutuarias: mutuaria.id, proyectos: proyecto.id });
    expect(propuesta.title).toBe("Persona Prueba");
    expect(propuesta.group).toBe("12.345.678-5");
  }, 30_000);
});
