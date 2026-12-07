// @vitest-environment jsdom
/**
 * RF-41 · QR del alta del operador (C19 y C20). El SVG se genera en el navegador: sin red. Datos inventados.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";

import { CodigoQr, LIBRERIA_QR } from "./codigo-qr";

const OTPAUTH =
  "otpauth://totp/Producto%20Prueba:olga%40prueba.test?secret=JBSWY3DPEHPK3PXP&issuer=Producto%20Prueba&algorithm=SHA1&digits=6&period=30";
const RAIZ = path.resolve(__dirname, "../..");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("RF-41 · código QR del alta", () => {
  it("C19 · el QR se dibuja sin red", () => {
    const fetchSimulado = vi.fn();
    vi.stubGlobal("fetch", fetchSimulado);

    const primero = render(<CodigoQr valor={OTPAUTH} />);
    const svg1 = primero.container.querySelector("svg");
    expect(svg1).not.toBeNull();
    expect(svg1!.querySelectorAll("path, rect").length).toBeGreaterThan(0);
    const html1 = primero.container.innerHTML;
    cleanup();

    const segundo = render(<CodigoQr valor="otpauth://totp/Otro" />);
    const svg2 = segundo.container.querySelector("svg");
    expect(svg2).not.toBeNull();
    expect(svg2!.querySelectorAll("path, rect").length).toBeGreaterThan(0);
    const html2 = segundo.container.innerHTML;

    expect(html1).not.toBe(html2);
    expect(fetchSimulado).not.toHaveBeenCalled();
  });

  it("C20 · una dependencia de QR MIT o ISC, sin dependencias y con versión exacta", () => {
    expect(typeof LIBRERIA_QR).toBe("string");
    expect(LIBRERIA_QR.length).toBeGreaterThan(0);

    const paquete = JSON.parse(readFileSync(path.join(RAIZ, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
    expect(paquete.dependencies?.[LIBRERIA_QR], `dependencies["${LIBRERIA_QR}"]`).toBeDefined();
    expect(paquete.dependencies![LIBRERIA_QR]).toMatch(/^\d+\.\d+\.\d+$/);

    const fuente = readFileSync(path.join(__dirname, "codigo-qr.tsx"), "utf8");
    expect(fuente).toContain(`from "${LIBRERIA_QR}"`);

    const instalada = JSON.parse(readFileSync(path.join(RAIZ, "node_modules", LIBRERIA_QR, "package.json"), "utf8")) as {
      license?: string;
      dependencies?: Record<string, string>;
    };
    expect(["MIT", "ISC"]).toContain(instalada.license);
    expect(Object.keys(instalada.dependencies ?? {})).toEqual([]);
  });
});
