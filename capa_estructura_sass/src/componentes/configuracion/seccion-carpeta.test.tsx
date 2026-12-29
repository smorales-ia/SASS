// @vitest-environment jsdom
/**
 * Tarea 67 · bloque 2 · RF-77 · sección «Carpeta de entrega» por props (C21 a C24). Sin red. Datos inventados.
 * Props que fija esta prueba: `estado` (la respuesta de `GET carpeta`), `onConectar(proveedor, carpeta)` → `{ url }` y
 * `onDesconectar()` → el estado nuevo. La sección redirige con `window.location.assign(url)`.
 */
import { type ComponentType, useState } from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }), Toaster: () => null }));

import { ApiError } from "@capabase/core/client";
import * as modulo from "./seccion-carpeta";

interface Estado {
  proveedor: "interna" | "onedrive" | "google_drive";
  estado: "conectada" | "vencida" | null;
  carpeta?: string;
  conectadaPor?: string;
  conectadaEn?: string;
  disponibles: Array<"onedrive" | "google_drive">;
}
interface Props {
  estado: Estado;
  onConectar: (proveedor: string, carpeta: string) => Promise<{ url: string }>;
  onDesconectar: () => Promise<unknown>;
}
const SeccionCarpeta = (modulo as unknown as { SeccionCarpeta: ComponentType<Props> }).SeccionCarpeta;

const RED = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const SIN_DETALLE = "Algo no salió bien. Inténtalo de nuevo.";
const INTERNA: Estado = { proveedor: "interna", estado: null, disponibles: ["onedrive", "google_drive"] };
const CONECTADA: Estado = { proveedor: "onedrive", estado: "conectada", carpeta: "Documentos Prueba", conectadaPor: "admin@ejemplo.cl", conectadaEn: "2026-12-20T12:00:00.000Z", disponibles: ["onedrive"] };

const boton = (nombre: string) => screen.getByRole("button", { name: nombre }) as HTMLButtonElement;
const botonSi = (nombre: string) => screen.queryByRole("button", { name: nombre });
const texto = () => document.body.textContent ?? "";

function montar(estado: Estado, props: Partial<Props> = {}) {
  const onConectar = props.onConectar ?? vi.fn(async () => ({ url: "https://proveedor.ejemplo/autorizar" }));
  const onDesconectar = props.onDesconectar ?? vi.fn(async () => undefined);
  const r = render(<SeccionCarpeta estado={estado} onConectar={onConectar} onDesconectar={onDesconectar} />);
  return { ...r, onConectar, onDesconectar };
}

async function escribirNombre(u: ReturnType<typeof userEvent.setup>) {
  await u.type(screen.getByLabelText("Nombre de la carpeta"), "Documentos Prueba");
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("RF-77 · carpeta de entrega", () => {
  it("C21 · estado interna", () => {
    const uno = montar(INTERNA);
    expect(screen.getByText("Carpeta de entrega")).toBeTruthy();
    expect(screen.getByText("Los documentos se guardan en la carpeta interna.")).toBeTruthy();
    expect((screen.getByLabelText("Nombre de la carpeta") as HTMLInputElement).value).toBe("");
    expect(boton("Conectar OneDrive").disabled).toBe(true);
    expect(boton("Conectar Google Drive").disabled).toBe(true);
    uno.unmount();

    const dos = montar({ ...INTERNA, disponibles: ["onedrive"] });
    expect(boton("Conectar OneDrive")).toBeTruthy();
    expect(botonSi("Conectar Google Drive")).toBeNull();
    dos.unmount();

    const tres = montar({ ...INTERNA, disponibles: [] });
    expect(tres.container.innerHTML).toBe("");
  });

  it("C22 · conectar con Regla D", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign, href: "http://localhost/configuracion/empresa" });
    let resolver!: (v: { url: string }) => void;
    const onConectar = vi.fn(() => new Promise<{ url: string }>((ok) => (resolver = ok)));
    const u = userEvent.setup();
    montar(INTERNA, { onConectar });
    await escribirNombre(u);
    await u.click(boton("Conectar OneDrive"));
    expect(onConectar).toHaveBeenCalledTimes(1);
    expect(onConectar).toHaveBeenCalledWith("onedrive", "Documentos Prueba");
    expect(boton("Conectando…").disabled).toBe(true);
    expect(boton("Conectar Google Drive").disabled).toBe(true);
    await u.click(boton("Conectando…"));
    expect(onConectar).toHaveBeenCalledTimes(1);
    resolver({ url: "https://proveedor.ejemplo/autorizar" });
    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://proveedor.ejemplo/autorizar"));
    expect(boton("Conectando…").disabled).toBe(true);
    cleanup();

    const falla = vi.fn(async () => {
      throw new ApiError(0, RED);
    });
    montar(INTERNA, { onConectar: falla });
    await escribirNombre(u);
    await u.click(boton("Conectar OneDrive"));
    expect(await screen.findByText(RED)).toBeTruthy();
    expect(boton("Conectar OneDrive").disabled).toBe(false);
    expect(boton("Conectar Google Drive").disabled).toBe(false);
    expect(assign).toHaveBeenCalledTimes(1);
  });

  it("C23 · desconectar", async () => {
    let resolver!: () => void;
    const onDesconectar = vi.fn();
    function Pantalla() {
      const [estado, setEstado] = useState<Estado>(CONECTADA);
      const desconectar = async () => {
        onDesconectar();
        await new Promise<void>((ok) => (resolver = ok));
        const interna: Estado = { ...INTERNA, disponibles: ["onedrive"] };
        setEstado(interna);
        return interna;
      };
      return <SeccionCarpeta estado={estado} onConectar={async () => ({ url: "" })} onDesconectar={desconectar} />;
    }
    const u = userEvent.setup();
    render(<Pantalla />);
    expect(texto()).toContain("Conectada a OneDrive en la carpeta «Documentos Prueba»");
    expect(texto()).toContain("admin@ejemplo.cl");
    await u.click(boton("Desconectar"));
    expect(boton("Desconectando…").disabled).toBe(true);
    resolver();
    expect(await screen.findByText("Los documentos se guardan en la carpeta interna.")).toBeTruthy();
    expect(screen.getByLabelText("Nombre de la carpeta")).toBeTruthy();
    expect(botonSi("Desconectar")).toBeNull();
    expect(onDesconectar).toHaveBeenCalledTimes(1);
    cleanup();

    const falla = vi.fn(async () => {
      throw new ApiError(500, SIN_DETALLE);
    });
    montar(CONECTADA, { onDesconectar: falla });
    await u.click(boton("Desconectar"));
    expect(await screen.findByText(SIN_DETALLE)).toBeTruthy();
    expect(boton("Desconectar").disabled).toBe(false);
    expect(falla).toHaveBeenCalledTimes(1);
  });

  it("C24 · acceso vencido", async () => {
    const onConectar = vi.fn(() => new Promise<{ url: string }>(() => undefined));
    const u = userEvent.setup();
    montar({ proveedor: "onedrive", estado: "vencida", carpeta: "Documentos Prueba", disponibles: ["onedrive"] }, { onConectar });
    expect(texto()).toContain("El acceso a OneDrive venció. Los documentos se guardan en la carpeta interna hasta que la conectes de nuevo.");
    await u.click(boton("Conectar de nuevo"));
    expect(boton("Conectando…").disabled).toBe(true);
    expect(onConectar).toHaveBeenCalledTimes(1);
    expect(onConectar).toHaveBeenCalledWith("onedrive", "Documentos Prueba");
  });
});
