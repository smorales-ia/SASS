/**
 * Tarea 166 · la guardia de RF-03 (b) descubre sola las colecciones por empresa leyendo el texto de
 * `capabase_core/src/` (RO-119). Los archivos de los casos son inventados; solo C4 y C7 leen el código real.
 */
import { describe, expect, it } from "vitest";
import { COLECCIONES_DE_TRABAJO } from "../../src/engine/retencion";
import {
  EXCLUIDAS,
  NOMBRES_POR_VARIABLE,
  aperturasFueraDeDatos,
  coleccionesPorEmpresa,
  fuentesDelNucleo,
  sinComentarios,
  vigiladas,
} from "./colecciones";

const archivo = (ruta: string, texto: string) => ({ ruta: `capabase_core/src/${ruta}`, texto });

describe("colecciones por empresa descubiertas desde el código", () => {
  it("C1 · descubre literales, constantes y exportadas sin lista a mano", () => {
    const res = coleccionesPorEmpresa([
      archivo("a/uno.ts", 'this.store.paraEmpresa(o).collection<Job>("col_literal")'),
      archivo("a/dos.ts", 'const NOMBRE = "col_constante";\nstore\n  .paraEmpresa(o)\n  .collection(NOMBRE)'),
      archivo("a/tres.ts", 'export const COL_COMPARTIDA = "col_exportada";'),
      archivo("a/cuatro.ts", "store.paraEmpresa(o).collection(COL_COMPARTIDA)"),
      archivo("a/cinco.ts", 'store.paraEmpresa(o).collection<Record<string, unknown>>("col_generico")'),
    ]);
    expect(res.nombres).toEqual(["col_constante", "col_exportada", "col_generico", "col_literal"]);
    expect(res.donde["col_constante"]).toEqual(["capabase_core/src/a/dos.ts:4"]);
    expect(res.sinResolver).toEqual([]);

    // comillas simples y plantilla sin `${` también son texto literal
    const otras = coleccionesPorEmpresa([
      archivo("a/seis.ts", "store.paraEmpresa(o).collection('col_simple')\nstore.paraEmpresa(o).collection(`col_plantilla`)"),
    ]);
    expect(otras.nombres).toEqual(["col_plantilla", "col_simple"]);
    expect(otras.sinResolver).toEqual([]);
  });

  it("C2 · una colección nueva queda vigilada sola", () => {
    const archivos = [
      archivo("x/nueva.ts", 'store.paraEmpresa(o).collection("col_nueva")'),
      archivo("plataforma/otra.ts", 'this.store.collection("col_nueva")'),
    ];
    const { nombres } = coleccionesPorEmpresa(archivos);
    expect(nombres).toEqual(["col_nueva"]);
    expect(aperturasFueraDeDatos(archivos, nombres)).toEqual(["capabase_core/src/plataforma/otra.ts:1"]);
  });

  it("C3 · una apertura sin nombre legible falla con ruta, línea y argumento", () => {
    const uso = archivo("x/y.ts", "store.paraEmpresa(o).collection(nombreNuevo)");
    const a = archivo("x/a.ts", 'export const nombreNuevo = "a";');
    const b = archivo("x/b.ts", 'export const nombreNuevo = "b";');

    const sola = coleccionesPorEmpresa([uso]);
    expect(sola.sinResolver).toEqual(["capabase_core/src/x/y.ts:1 · nombreNuevo"]);
    expect(sola.nombres).toEqual([]);

    const doble = coleccionesPorEmpresa([uso, a, b]);
    expect(doble.sinResolver).toEqual(["capabase_core/src/x/y.ts:1 · nombreNuevo"]);
    expect(doble.nombres).toEqual([]);

    // gemelo de presencia: con una sola declaración exportada sí se lee
    const una = coleccionesPorEmpresa([uso, a]);
    expect(una.sinResolver).toEqual([]);
    expect(una.nombres).toEqual(["a"]);

    // una plantilla con `${` no es un texto literal
    const armada = coleccionesPorEmpresa([archivo("x/z.ts", "store.paraEmpresa(o).collection(`col_${sufijo}`)")]);
    expect(armada.nombres).toEqual([]);
    expect(armada.sinResolver).toHaveLength(1);
    expect(armada.sinResolver[0]).toContain("capabase_core/src/x/z.ts:1 · ");
  });

  it("C4 · el código de hoy: las trece colecciones y ninguna sin resolver", async () => {
    const fuentes = await fuentesDelNucleo();
    const res = coleccionesPorEmpresa(fuentes);
    expect(res.sinResolver).toEqual([]);
    expect(res.nombres).toEqual(
      expect.arrayContaining([
        "jobs",
        "catalog_items",
        "org_audit",
        "suscripciones",
        "cobros",
        "avisos",
        "matrices",
        "correos_entrada",
        "enlaces_seguimiento",
        "conexiones_carpeta",
        "equivalencias",
        "operaciones_borradas",
        "vistos_carpeta",
      ]),
    );
    expect(res.donde["operaciones_borradas"]).toContain("capabase_core/src/plataforma/limites.ts:43");
    expect(res.donde["vistos_carpeta"]).toContain("capabase_core/src/tareas/carpeta-vigilada.ts:130");

    const fila = NOMBRES_POR_VARIABLE.find((f) => f.ruta === "capabase_core/src/engine/capabase.ts" && f.argumento === "coleccion");
    expect(fila?.nombres).toEqual(COLECCIONES_DE_TRABAJO.map((c) => c.coleccion));

    // barrido: ninguna apertura escrita en una sola línea de código se pierde por el camino
    const vistas = new Set(Object.values(res.donde).flat());
    const escritas = fuentes.flatMap(({ ruta, texto }) =>
      texto
        .split("\n")
        .flatMap((linea, i) =>
          /paraEmpresa\([^()]*\)\s*\.collection\b/.test(linea) && !/^\s*(\/\/|\/?\*)/.test(linea) ? [`${ruta}:${i + 1}`] : [],
        ),
    );
    expect(escritas.length).toBeGreaterThan(0);
    expect(escritas.filter((donde) => !vistas.has(donde))).toEqual([]);
  });

  it("C6 · los comentarios no cuentan y la línea es la real", () => {
    const archivos = [
      archivo(
        "x/c.ts",
        '// store.paraEmpresa(o).collection("fantasma")\n/* store.paraEmpresa(o).collection("otra") */\nconst u = "https://ejemplo.cl"; store.paraEmpresa(o).collection("real")',
      ),
      archivo("engine/d.ts", '/*\n\n*/\nthis.store.collection("real")'),
    ];
    const res = coleccionesPorEmpresa(archivos);
    expect(res.nombres).toEqual(["real"]);
    expect(res.donde["real"]).toEqual(["capabase_core/src/x/c.ts:3"]);
    expect(aperturasFueraDeDatos(archivos, ["real"])).toEqual(["capabase_core/src/engine/d.ts:4"]);
    expect(sinComentarios("a // b\nc").split("\n").length).toBe(2);
  });

  it("C7 · una exclusión se declara con su razón", async () => {
    expect(
      vigiladas(
        ["a", "b", "c"],
        [
          { nombre: "b", razon: "cruza empresas por diseño en el respaldo" },
          { nombre: "c", razon: "  " },
        ],
      ),
    ).toEqual({ vigiladas: ["a", "c"], sinRazon: ["c"] });

    const { nombres } = coleccionesPorEmpresa(await fuentesDelNucleo());
    expect(vigiladas(nombres, EXCLUIDAS).sinRazon).toEqual([]);
    expect(NOMBRES_POR_VARIABLE.length).toBeGreaterThan(0);
    for (const fila of NOMBRES_POR_VARIABLE) expect(fila.razon.trim(), `${fila.ruta} · ${fila.argumento}`).not.toBe("");
  });
});
