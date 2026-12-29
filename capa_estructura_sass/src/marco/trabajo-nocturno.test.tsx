// @vitest-environment jsdom
/**
 * Tarea 67 · bloque 4 · RF-80 · «Para la noche» y «Resultado de la noche» (C19 a C22). Se simula `fetch` (no los nombres
 * del SDK): sin red. Datos inventados.
 */
import * as React from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/operaciones",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }), Toaster: () => null }));

import { BotonParaLaNoche, ParaLaNoche, ResultadoNoche } from "./trabajo-nocturno";

type Props = Record<string, unknown>;
const Panel = ParaLaNoche as unknown as React.ComponentType<Props>;
const Boton = BotonParaLaNoche as unknown as React.ComponentType<Props>;
const Resultado = ResultadoNoche as unknown as React.ComponentType<Props>;

const RED = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const A = { jobId: "job_a", nombre: "Operación A" };
const B = { jobId: "job_b", nombre: "Operación B" };
const conCola = { habilitado: true, cola: [{ ...B, orden: 1 }, { ...A, orden: 2 }], ultimaNoche: null };
const APAGADO = { habilitado: false, cola: [], ultimaNoche: null };

const respuesta = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });

interface Llamada {
  metodo: string;
  ruta: string;
  cuerpo: unknown;
}
let llamadas: Llamada[] = [];
let manejar: (l: Llamada) => Response | Promise<Response>;

function controlada() {
  let resolver!: (r: Response) => void;
  let rechazar!: (e: unknown) => void;
  const promesa = new Promise<Response>((ok, no) => {
    resolver = ok;
    rechazar = no;
  });
  return { promesa, resolver, rechazar };
}

beforeEach(() => {
  llamadas = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const l = { metodo: init.method ?? "GET", ruta: String(url), cuerpo: typeof init.body === "string" ? JSON.parse(init.body) : undefined };
    llamadas.push(l);
    return manejar(l);
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const texto = () => document.body.textContent ?? "";
const boton = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const escrituras = () => llamadas.filter((l) => l.metodo !== "GET");

describe("RF-80 · pantallas", () => {
  it("C19 · panel Para la noche", async () => {
    manejar = () => respuesta(APAGADO);
    const apagado = render(<Panel />);
    await waitFor(() => expect(llamadas.map((l) => l.ruta)).toContain("/api/night"));
    await new Promise((r) => setTimeout(r, 20));
    expect(apagado.container.textContent).toBe("");
    cleanup();

    manejar = (l) => (l.metodo === "PUT" ? respuesta({ cola: [{ ...A, orden: 1 }, { ...B, orden: 2 }], rechazadas: [] }) : respuesta(conCola));
    const u = userEvent.setup();
    render(<Panel />);
    await screen.findByText(/Operación B/);
    expect(screen.getByText("Para la noche")).toBeTruthy();
    expect(texto().indexOf("Operación B")).toBeLessThan(texto().indexOf("Operación A"));
    for (const n of ["Subir", "Bajar", "Quitar"]) expect(screen.getAllByRole("button", { name: n }), n).toHaveLength(2);

    await u.click(screen.getAllByRole("button", { name: "Bajar" })[0]);
    await waitFor(() => expect(escrituras()).toHaveLength(1));
    expect(escrituras()[0]).toEqual({ metodo: "PUT", ruta: "/api/night", cuerpo: { jobIds: ["job_a", "job_b"] } });
  });

  it("C20 · Ahora con Regla D y error canónico", async () => {
    const ahora = controlada();
    manejar = (l) => (l.ruta === "/api/night/now" ? ahora.promesa : respuesta(conCola));
    const u = userEvent.setup();
    render(<Panel />);
    await screen.findByText(/Operación B/);

    await u.click(boton("Ahora"));
    expect(boton("Procesando…").disabled).toBe(true);
    expect(escrituras()).toHaveLength(1);
    expect(escrituras()[0]).toMatchObject({ metodo: "POST", ruta: "/api/night/now" });

    ahora.rechazar(new TypeError("Failed to fetch"));
    await waitFor(() => expect(texto()).toContain(RED));
    expect(boton("Ahora").disabled).toBe(false);
    expect(texto()).not.toContain("Failed to fetch");
  });

  it("C21 · botón Para la noche y faltantes", async () => {
    const guardar = controlada();
    manejar = (l) => (l.metodo === "PUT" ? guardar.promesa : respuesta({ habilitado: true, cola: [{ ...A, orden: 1 }], ultimaNoche: null }));
    const u = userEvent.setup();
    render(<Boton jobId="job_c" />);
    await screen.findByRole("button", { name: "Para la noche" });
    await waitFor(() => expect(boton("Para la noche").disabled).toBe(false));

    await u.click(boton("Para la noche"));
    await waitFor(() => expect(escrituras()).toHaveLength(1));
    expect(escrituras()[0]).toEqual({ metodo: "PUT", ruta: "/api/night", cuerpo: { jobIds: ["job_a", "job_c"] } });
    expect(boton("Guardando…").disabled).toBe(true);

    guardar.resolver(respuesta({ cola: [{ ...A, orden: 1 }], rechazadas: [{ jobId: "job_c", nombre: "Cliente Prueba", faltan: ["Hoja resumen", "Certificado"] }] }));
    await waitFor(() => expect(texto()).toContain("Cliente Prueba no entra a la noche. Faltan: Hoja resumen, Certificado."));
    expect(escrituras()).toHaveLength(1);
  });

  it("C22 · resultado de la noche en Inicio", async () => {
    const MOTIVO = "No pudimos leer ninguno de los archivos. Revisa que no estén dañados o protegidos.";
    const ultimaNoche = {
      noche: "2027-03-10",
      listas: [{ jobId: "job_a", nombre: "Operación A" }],
      conAlertas: [{ jobId: "job_g", nombre: "Operación G" }],
      noProcesadas: [{ jobId: "job_j", nombre: "Operación J", motivo: MOTIVO }],
    };
    manejar = () => respuesta({ habilitado: true, cola: [], ultimaNoche });
    render(<Resultado hrefOperacion={(id: string) => "/op/" + id} />);
    await screen.findByText(/Operación J/);
    for (const t of ["Resultado de la noche", "Listas", "Con alertas", "No procesadas"]) expect(screen.getByText(t), t).toBeTruthy();
    for (const n of ["Operación A", "Operación G"]) expect(texto()).toContain(n);
    expect(texto()).toContain(MOTIVO);
    expect(texto().indexOf(MOTIVO)).toBeGreaterThan(texto().indexOf("Operación J"));
    cleanup();

    for (const sinResultado of [{ habilitado: true, cola: [], ultimaNoche: null }, { habilitado: false, cola: [], ultimaNoche }]) {
      llamadas = [];
      manejar = () => respuesta(sinResultado);
      const vista = render(<Resultado />);
      await waitFor(() => expect(llamadas.map((l) => l.ruta)).toContain("/api/night"));
      await new Promise((r) => setTimeout(r, 20));
      expect(vista.container.textContent).toBe("");
      cleanup();
    }

    manejar = () => {
      throw new TypeError("Failed to fetch");
    };
    render(<Resultado />);
    await screen.findByRole("button", { name: "Reintentar" });
    expect(texto()).toContain(RED);
    expect(texto()).not.toMatch(/No hay (?!conexión)|Sin resultados|Estás al día/);
  });
});
