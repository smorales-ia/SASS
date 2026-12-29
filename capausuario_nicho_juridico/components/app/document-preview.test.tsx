/**
 * Tarea 67 · bloque 4 · RF-80 · `DocumentPreview` con `marca` en cada página (C24). El nicho no tiene configuración de
 * vitest y su `tsconfig` deja el JSX sin transformar: el componente se transpila aquí con `typescript` y sus `import` se
 * resuelven a mano (sin dependencias nuevas).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { createElement, type ComponentType } from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import * as utils from "../../lib/utils";

const MARCA = "Borrador sin revisar";

function cargar(): ComponentType<Record<string, unknown>> {
  const fuente = readFileSync(path.join(__dirname, "document-preview.tsx"), "utf8");
  const { outputText } = ts.transpileModule(fuente, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const modulos: Record<string, unknown> = { "react/jsx-runtime": jsxRuntime, "@/lib/utils": utils };
  const exportado: Record<string, unknown> = {};
  const requerir = (id: string) => {
    if (id in modulos) return modulos[id];
    throw new Error(`document-preview.test: falta resolver el import «${id}»`);
  };
  new Function("require", "exports", outputText)(requerir, exportado);
  return exportado.DocumentPreview as ComponentType<Record<string, unknown>>;
}

const hoja = (n: number) => ({ type: "paragraph", runs: [{ text: `Hoja ${n}` }] });
const bloques = [hoja(1), { type: "pagebreak" }, hoja(2), { type: "pagebreak" }, hoja(3)];
const veces = (html: string) => html.split(MARCA).length - 1;

describe("RF-80 · vista previa", () => {
  it("C24 · marca en cada página", () => {
    const Vista = cargar();
    const sin = renderToStaticMarkup(createElement(Vista, { blocks: bloques, label: "Documento" }));
    expect(sin).toContain("Página 3 de 3");
    expect(veces(sin)).toBe(0);

    const con = renderToStaticMarkup(createElement(Vista, { blocks: bloques, label: "Documento", marca: MARCA }));
    expect(con).toContain("Página 3 de 3");
    expect(veces(con)).toBe(3);
  });
});
