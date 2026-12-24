// @vitest-environment jsdom
/**
 * RF-58 · panel genérico de matrices (C18–C23), con el SDK simulado. Sin red ni base real. Datos inventados.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return { ...real, api: { listMatrices: vi.fn(), uploadMatrix: vi.fn(), setMatrixStatus: vi.fn(), listCatalog: vi.fn() } };
});

import { ApiError, api } from "@capabase/core/client";
import Matrices from "./matrices";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const VACIO = "Todavía no hay matrices.";
const WORD = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function controlada<T>() {
  let resolver!: (v: T) => void;
  let rechazar!: (e: unknown) => void;
  const promesa = new Promise<T>((ok, mal) => {
    resolver = ok;
    rechazar = mal;
  });
  return { promesa, resolver, rechazar };
}

const item = (id: string, catalogId: string, nombre: string) => ({ id, orgId: "org", catalogId, data: { nombre }, version: 1, createdAt: "", updatedAt: "" });
const matriz = (id: string, version: number, status: string, selections: Record<string, string>) => ({
  id,
  templateId: "doc",
  version,
  status,
  selections,
  uploadedBy: "ana@ejemplo.cl",
  createdAt: "2026-12-06T12:00:00.000Z",
  hash: "a".repeat(64),
});
const DOS = () => [matriz("m2", 2, "vigente", { emisores: "e1", lugares: "l1" }), matriz("m1", 1, "borrador", { emisores: "e1" })];
const TRES = () => [matriz("m1", 1, "borrador", { emisores: "e1" }), matriz("m2", 2, "vigente", { emisores: "e1", lugares: "l1" }), matriz("m3", 3, "retirada", { emisores: "e1" })];

const panel = (isAdmin = true) => (
  <Matrices
    templateId="doc"
    catalogo={{ id: "emisores", label: "Emisor", campoTitulo: "nombre" }}
    catalogoOpcional={{ id: "lugares", label: "Lugar", campoTitulo: "nombre" }}
    isAdmin={isAdmin}
  />
);

/** Elige una opción tanto en un `select` nativo como en el selector de las primitivas propias */
async function elegir(usuario: ReturnType<typeof userEvent.setup>, campo: string, opcion: string) {
  const control = await screen.findByRole("combobox", { name: campo });
  if (control.tagName === "SELECT") {
    await waitFor(() => expect(within(control).getByRole("option", { name: opcion })).toBeTruthy());
    await usuario.selectOptions(control, opcion);
  } else {
    await usuario.click(control);
    await usuario.click(await screen.findByRole("option", { name: opcion }));
  }
}

const tarjeta = async (version: number) => (await screen.findByText(new RegExp(`Versión ${version}\\b`))).closest("li") as HTMLElement;

beforeAll(() => {
  const proto = window.HTMLElement.prototype as unknown as Record<string, unknown>;
  proto.hasPointerCapture ??= () => false;
  proto.releasePointerCapture ??= () => {};
  proto.scrollIntoView ??= () => {};
});
beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  mock.listCatalog.mockImplementation(async (id: string) =>
    id === "emisores" ? [item("e1", "emisores", "Emisor Uno"), item("e2", "emisores", "Emisor Dos")] : [item("l1", "lugares", "Lugar Uno")],
  );
  mock.listMatrices.mockResolvedValue(DOS());
});
afterEach(() => cleanup());

describe("RF-58 · panel de matrices", () => {
  it("C18 · lista en tarjetas con mutuaria, proyecto, versión, estado y autor", async () => {
    const { container } = render(panel());
    await screen.findByText(/Versión 2/);
    await waitFor(() => expect(screen.getAllByRole("listitem")[0].textContent).toContain("Emisor Uno"));
    const tarjetas = screen.getAllByRole("listitem");
    expect(tarjetas).toHaveLength(2);
    for (const t of ["Emisor Uno", "Lugar Uno", "Versión 2", "Vigente", "Subida por ana@ejemplo.cl"]) expect(tarjetas[0].textContent).toContain(t);
    for (const t of ["Sin lugar", "Borrador"]) expect(tarjetas[1].textContent).toContain(t);
    expect(container.querySelector("table")).toBeNull();
    expect(mock.listMatrices).toHaveBeenCalledWith("doc");
  });

  it("C19 · lista vacía y error de carga no se confunden", async () => {
    mock.listMatrices.mockResolvedValue([]);
    render(panel());
    expect(await screen.findByText(VACIO)).toBeTruthy();
    cleanup();
    mock.listMatrices.mockRejectedValue(new ApiError(0, SIN_CONEXION));
    render(panel());
    expect(await screen.findByText(SIN_CONEXION)).toBeTruthy();
    expect(screen.queryByText(VACIO)).toBeNull();
  });

  it("C20 · subir con progreso y etiquetas que faltan y sobran", async () => {
    const envio = controlada<unknown>();
    mock.uploadMatrix.mockImplementation(() => envio.promesa);
    render(panel());
    const usuario = userEvent.setup();
    const boton = (await screen.findByRole("button", { name: "Subir matriz" })) as HTMLButtonElement;
    expect(boton.disabled).toBe(true);
    await elegir(usuario, "Emisor", "Emisor Uno");
    expect(boton.disabled).toBe(true);
    expect(screen.getByRole("combobox", { name: "Lugar" }).textContent).toContain("Sin lugar");
    const archivo = new File(["PK"], "matriz.docx", { type: WORD });
    await usuario.upload(screen.getByLabelText("Archivo Word de la matriz"), archivo);
    expect(boton.disabled).toBe(false);
    const cargas = mock.listMatrices.mock.calls.length;
    await usuario.click(boton);
    await usuario.click(boton);
    expect(mock.uploadMatrix).toHaveBeenCalledTimes(1);
    expect(mock.uploadMatrix).toHaveBeenCalledWith("doc", archivo, { emisores: "e1" });
    expect(boton.disabled).toBe(true);
    expect(boton.textContent).toContain("Subiendo…");
    envio.resolver({ ...matriz("m3", 3, "borrador", { emisores: "e1" }), missingTags: ["rut"], extraTags: ["otro"] });
    await waitFor(() => expect(document.body.textContent).toContain("Faltan estas etiquetas: {rut}"));
    expect(document.body.textContent).toContain("Sobran estas etiquetas: {otro}");
    await waitFor(() => expect(mock.listMatrices.mock.calls.length).toBeGreaterThan(cargas));
    await waitFor(() => expect(boton.textContent).toContain("Subir matriz"));
  });

  it("C21 · error de subida junto al formulario", async () => {
    mock.uploadMatrix.mockRejectedValue(new ApiError(400, "El archivo debe ser un Word (.docx)"));
    render(panel());
    const usuario = userEvent.setup();
    await elegir(usuario, "Emisor", "Emisor Uno");
    await usuario.upload(screen.getByLabelText("Archivo Word de la matriz"), new File(["x"], "matriz.docx", { type: WORD }));
    const boton = screen.getByRole("button", { name: "Subir matriz" }) as HTMLButtonElement;
    const formulario = boton.closest("form") as HTMLFormElement;
    expect(formulario).not.toBeNull();
    await usuario.click(boton);
    await waitFor(() => expect(within(formulario).getByText("El archivo debe ser un Word (.docx)")).toBeTruthy());
    expect(boton.disabled).toBe(false);
    expect(boton.textContent).toContain("Subir matriz");
  });

  it.each([
    { version: 1, id: "m1", accion: "Dejar vigente", enVuelo: "Dejando vigente…", status: "vigente" },
    { version: 2, id: "m2", accion: "Retirar", enVuelo: "Retirando…", status: "retirada" },
  ])("C22 · cambiar el estado con progreso y error en la tarjeta ($accion)", async ({ version, id, accion, enVuelo, status }) => {
    mock.listMatrices.mockResolvedValue(TRES());
    const primero = controlada<unknown>();
    mock.setMatrixStatus.mockImplementationOnce(() => primero.promesa).mockRejectedValueOnce(new ApiError(409, "Mensaje de prueba"));
    render(panel());
    const usuario = userEvent.setup();
    for (const [v, nombre] of [
      [1, "Dejar vigente"],
      [2, "Retirar"],
      [3, "Dejar vigente"],
    ] as const) {
      const botones = within(await tarjeta(v)).getAllByRole("button");
      expect(botones.map((b) => b.textContent?.trim())).toEqual([nombre]);
    }
    const boton = within(await tarjeta(version)).getByRole("button", { name: accion }) as HTMLButtonElement;
    const cargas = mock.listMatrices.mock.calls.length;
    await usuario.click(boton);
    expect(mock.setMatrixStatus).toHaveBeenCalledTimes(1);
    expect(mock.setMatrixStatus).toHaveBeenCalledWith("doc", id, status);
    expect(boton.disabled).toBe(true);
    expect(boton.textContent).toContain(enVuelo);
    primero.resolver({ ok: true });
    await waitFor(() => expect(mock.listMatrices.mock.calls.length).toBeGreaterThan(cargas));

    const otra = await waitFor(async () => {
      const b = within(await tarjeta(version)).getByRole("button", { name: accion }) as HTMLButtonElement;
      expect(b.disabled).toBe(false);
      return b;
    });
    await usuario.click(otra);
    expect(await within(await tarjeta(version)).findByText("Mensaje de prueba")).toBeTruthy();
    expect((within(await tarjeta(version)).getByRole("button", { name: accion }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("C23 · sin rol admin solo se mira", async () => {
    render(panel(false));
    await screen.findByText(/Versión 2/);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    for (const nombre of ["Subir matriz", "Dejar vigente", "Retirar"]) expect(screen.queryByRole("button", { name: nombre })).toBeNull();
    expect(screen.queryByLabelText("Archivo Word de la matriz")).toBeNull();
  });
});
