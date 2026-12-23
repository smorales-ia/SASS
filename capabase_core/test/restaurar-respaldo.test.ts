/**
 * #64 · RF-49 · comando de restauración (C13 a C15). Todo en un directorio temporal, sin `DATABASE_URL` ni bucket y sin
 * red; datos inventados (RO-86).
 *
 * Forma que fija esta prueba: `tareas/restaurar-respaldo.ts` exporta `main(argv, env)` que devuelve (o resuelve) el
 * código de salida, escribe con `console` o `process.stdout`/`stderr` y no corre al importarse.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const ARCHIVO = "respaldo-2026-12-11.json.gz";
const RUTA = "../src/tareas/restaurar-respaldo";
type Main = (argv: string[], env: Record<string, string | undefined>) => number | Promise<number>;
const cargar = async () => ((await import(/* @vite-ignore */ RUTA)) as { main: Main }).main;

const COLECCIONES = {
  orgs: [{ id: "o1", name: "Estudio Prueba" }],
  users: [
    { id: "u1", orgId: "o1", email: "admin@prueba.test" },
    { id: "u2", orgId: "o1", email: "editor@prueba.test" },
  ],
  jobs: [{ id: "j1", orgId: "o1", name: "Trabajo Prueba" }],
};

let dir: string;
const db = () => path.join(dir, "db");
const env = () => ({ CAPABASE_DATA_DIR: dir });
let salida: string[];
let errores: string[];

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), "comando-"));
  await fs.mkdir(db(), { recursive: true });
  await fs.mkdir(path.join(dir, "archivos", "respaldos"), { recursive: true });
  await fs.writeFile(path.join(dir, "archivos", "respaldos", ARCHIVO), gzipSync(JSON.stringify({ version: 1, creado: "2026-12-11T15:00:00.000Z", colecciones: COLECCIONES })));
  salida = [];
  errores = [];
  for (const m of ["log", "info"] as const) vi.spyOn(console, m).mockImplementation((...a: unknown[]) => void salida.push(a.join(" ")));
  for (const m of ["error", "warn"] as const) vi.spyOn(console, m).mockImplementation((...a: unknown[]) => void errores.push(a.join(" ")));
  vi.spyOn(process.stdout, "write").mockImplementation((t: unknown) => (salida.push(String(t)), true));
  vi.spyOn(process.stderr, "write").mockImplementation((t: unknown) => (errores.push(String(t)), true));
});
afterEach(async () => {
  vi.restoreAllMocks();
  await fs.rm(dir, { recursive: true, force: true });
});

describe("#64 RF-49 · comando de restauración", () => {
  it("C13 · el comando restaura en una base vacía", async () => {
    const main = await cargar();
    expect(await main([ARCHIVO], env())).toBe(0);
    expect(salida.join("\n")).toContain(`Restauramos 4 registros de 3 colecciones desde respaldos/${ARCHIVO}.`);
    const users = JSON.parse(await fs.readFile(path.join(db(), "users.json"), "utf8")) as Array<{ id: string }>;
    expect(users.map((u) => u.id).sort()).toEqual(["u1", "u2"]);
  });

  it("C14 · se niega si la base tiene datos", async () => {
    const planes = JSON.stringify([{ id: "plan_prueba", nombre: "Plan Prueba" }]);
    await fs.writeFile(path.join(db(), "planes.json"), planes);
    const main = await cargar();
    expect(await main([ARCHIVO], env())).toBe(1);
    expect(errores.join("\n")).toContain("La base tiene datos: la restauración solo corre sobre una base vacía. No se cambió nada.");
    expect(await fs.readdir(db())).toEqual(["planes.json"]);
    expect(await fs.readFile(path.join(db(), "planes.json"), "utf8")).toBe(planes);
  });

  it("C15 · sin archivo o archivo inexistente", async () => {
    const main = await cargar();
    expect(await main([], env())).toBe(1);
    expect([...salida, ...errores].join("\n")).toContain(`Indica el archivo del respaldo, por ejemplo ${ARCHIVO}.`);
    expect(await main(["respaldo-2020-01-01.json.gz"], env())).toBe(1);
    expect([...salida, ...errores].join("\n")).toContain("No encontramos el respaldo respaldos/respaldo-2020-01-01.json.gz.");
    expect(await fs.readdir(db())).toEqual([]);
    const readme = await fs.readFile(fileURLToPath(new URL("../README.md", import.meta.url)), "utf8");
    expect(readme).toContain("restaurar-respaldo.ts");
  });
});
