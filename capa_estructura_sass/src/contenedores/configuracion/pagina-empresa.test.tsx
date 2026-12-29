// @vitest-environment jsdom
/**
 * RF-38 · Empresa y facturación con el SDK, `next/navigation` y `sonner` simulados (C11 a C14).
 * Sin red. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { toast } = vi.hoisted(() => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/configuracion/empresa",
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("sonner", () => ({ toast, Toaster: () => null }));

vi.mock("@capabase/core/client", async () => {
  const real = await vi.importActual<typeof import("@capabase/core/client")>("@capabase/core/client");
  return {
    ...real,
    api: {
      me: vi.fn(),
      pack: vi.fn(),
      updateSettings: vi.fn(),
      billingProfile: vi.fn(),
      saveBillingProfile: vi.fn(),
      folderConnection: vi.fn(),
      connectFolder: vi.fn(),
      disconnectFolder: vi.fn(),
    },
  };
});

import { ApiError, api } from "@capabase/core/client";
import { PaginaEmpresa } from "./pagina-empresa";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const NOTA = "Solo un administrador puede cambiar esto.";
const VACIO = { razonSocial: "", rut: "", giro: "", direccion: "", comuna: "", correoFacturacion: "" };

function controlada<T>() {
  let resolver!: (v: T) => void;
  const promesa = new Promise<T>((ok) => {
    resolver = ok;
  });
  return { promesa, resolver };
}

function preparar(rol = "admin") {
  mock.me.mockResolvedValue({
    user: { id: "u1", name: "Persona Prueba", email: "persona@ejemplo.cl", role: rol, correoVerificado: true },
    org: { id: "o1", name: "Empresa Prueba" },
  });
  mock.pack.mockResolvedValue({ id: "p1", name: "Producto Prueba", branding: { productName: "Producto Prueba" } });
  mock.updateSettings.mockResolvedValue({});
  mock.billingProfile.mockResolvedValue({ ...VACIO });
  mock.saveBillingProfile.mockResolvedValue({ ...VACIO });
  mock.folderConnection.mockResolvedValue({ proveedor: "interna", estado: null, disponibles: [] });
}

async function avisoSalio(texto: string) {
  await waitFor(() => {
    const comoToast = [...toast.success.mock.calls, ...toast.error.mock.calls].some((c) => c[0] === texto);
    expect(comoToast || (document.body.textContent ?? "").includes(texto), `aviso «${texto}»`).toBe(true);
  });
}

const boton = (nombre: string | RegExp) => screen.getByRole("button", { name: nombre }) as HTMLButtonElement;
const campo = (nombre: string) => screen.getByLabelText(nombre) as HTMLInputElement;

async function montar() {
  render(<PaginaEmpresa />);
  await screen.findByDisplayValue("Empresa Prueba");
}

async function montarAdmin() {
  await montar();
  await waitFor(() => expect(mock.billingProfile).toHaveBeenCalled());
  await screen.findByRole("button", { name: "Guardar datos" });
}

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  toast.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
  preparar();
});
afterEach(() => cleanup());

describe("RF-38 · Empresa", () => {
  it("C11 · nombre de la empresa", async () => {
    const guardar = controlada<unknown>();
    mock.updateSettings.mockReturnValue(guardar.promesa);
    const u = userEvent.setup();
    await montarAdmin();
    const nombre = campo("Nombre de la empresa");
    await u.clear(nombre);
    await u.type(nombre, "Empresa Nueva");
    await u.click(boton("Guardar"));
    expect(mock.updateSettings).toHaveBeenCalledTimes(1);
    expect(mock.updateSettings).toHaveBeenCalledWith({ orgName: "Empresa Nueva" });
    expect(boton("Guardando…").disabled).toBe(true);
    guardar.resolver({});
    await avisoSalio("Nombre de la empresa guardado");
  });

  it("C12 · guardar facturación", async () => {
    const guardar = controlada<unknown>();
    mock.saveBillingProfile.mockReturnValueOnce(guardar.promesa);
    const u = userEvent.setup();
    await montarAdmin();
    await u.type(campo("RUT"), "111111111");
    expect(campo("RUT").value).toBe("11.111.111-1");
    await u.type(campo("Razón social"), " Empresa Prueba SpA ");
    await u.type(campo("Giro"), "Servicios");
    await u.type(campo("Dirección"), "Calle Falsa 123");
    await u.type(campo("Comuna"), "Comuna Prueba");
    await u.type(campo("Correo de facturación"), "facturas@ejemplo.cl");
    await u.click(boton("Guardar datos"));
    expect(mock.saveBillingProfile).toHaveBeenCalledTimes(1);
    expect(mock.saveBillingProfile).toHaveBeenCalledWith({
      razonSocial: "Empresa Prueba SpA",
      rut: "11.111.111-1",
      giro: "Servicios",
      direccion: "Calle Falsa 123",
      comuna: "Comuna Prueba",
      correoFacturacion: "facturas@ejemplo.cl",
    });
    expect(boton("Guardando…").disabled).toBe(true);
    guardar.resolver({});
    await avisoSalio("Datos de facturación guardados");
    cleanup();

    // RF-19: obligatorios para contratar, no para guardar
    mock.saveBillingProfile.mockReset();
    mock.saveBillingProfile.mockResolvedValue({ ...VACIO });
    await montarAdmin();
    await u.click(boton("Guardar datos"));
    await waitFor(() => expect(mock.saveBillingProfile).toHaveBeenCalledTimes(1));
    expect(mock.saveBillingProfile).toHaveBeenCalledWith(VACIO);
  });

  it("C13 · validación y error", async () => {
    const u = userEvent.setup();
    await montarAdmin();
    await u.type(campo("RUT"), "111111112");
    expect(campo("RUT").value).toBe("11.111.111-2");
    await u.click(boton("Guardar datos"));
    expect(
      await screen.findByText("El dígito verificador no coincide. Revisa el RUT en tu documento tributario."),
    ).toBeTruthy();
    expect(mock.saveBillingProfile).not.toHaveBeenCalled();
    cleanup();

    await montarAdmin();
    await u.type(campo("Correo de facturación"), "facturas@ejemplo");
    await u.click(boton("Guardar datos"));
    expect(await screen.findByText("Escribe un correo válido, por ejemplo facturas@empresa.cl.")).toBeTruthy();
    expect(mock.saveBillingProfile).toHaveBeenCalledTimes(0);
    cleanup();

    mock.saveBillingProfile.mockRejectedValue(new ApiError(400, "Revisa el RUT: no parece válido"));
    await montarAdmin();
    await u.click(boton("Guardar datos"));
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("Revisa el RUT: no parece válido");
    expect(mock.saveBillingProfile).toHaveBeenCalledTimes(1);
  });

  it("C14 · rol sin edición", async () => {
    preparar("editor");
    await montar();
    const nombre = campo("Nombre de la empresa");
    expect(nombre.readOnly).toBe(true);
    expect(screen.queryByRole("button", { name: "Guardar" })).toBeNull();
    expect(screen.queryByText("Datos de facturación")).toBeNull();
    expect(mock.billingProfile).not.toHaveBeenCalled();
    expect(screen.getByRole("note").textContent).toContain(NOTA);
    cleanup();

    preparar("admin");
    await montarAdmin();
    expect(screen.queryByRole("note")).toBeNull();
    expect(screen.getByText("Datos de facturación")).toBeTruthy();
  });
});

/** #66 RF-72: sesión con los ajustes de la empresa sin `diasAvisoVencimiento` y, con `conPlazos`, un pack con plazos */
function prepararPlazos(rol: string, conPlazos: boolean) {
  preparar(rol);
  mock.me.mockResolvedValue({
    user: { id: "u1", name: "Persona Prueba", email: "persona@ejemplo.cl", role: rol, correoVerificado: true },
    org: { id: "o1", name: "Empresa Prueba", settings: {} },
  });
  mock.pack.mockResolvedValue({
    id: "p1",
    name: "Producto Prueba",
    branding: { productName: "Producto Prueba" },
    ...(conPlazos ? { plazos: { tipos: [{ id: "tipo-a", nombre: "Tipo A" }], enlace: "/inicio" } } : {}),
  });
}

describe("RF-72 · avisos de vencimiento en Empresa", () => {
  const AYUDA_ERROR = "Escribe de uno a cuatro números entre 1 y 90, separados por coma.";

  async function montarPlazos() {
    prepararPlazos("admin", true);
    await montarAdmin();
    const dias = (await screen.findByLabelText("Días de aviso")) as HTMLInputElement;
    const formulario = dias.closest("form")!;
    const guardar = (nombre = "Guardar") => within(formulario).getByRole("button", { name: nombre }) as HTMLButtonElement;
    return { dias, guardar };
  }

  it("C19 · días de aviso de la empresa", async () => {
    const pendiente = controlada<unknown>();
    mock.updateSettings.mockReset();
    const u = userEvent.setup();
    const uno = await montarPlazos();
    mock.updateSettings.mockReturnValue(pendiente.promesa);
    expect(screen.getByText("Avisos de vencimiento")).toBeTruthy();
    expect(screen.getByText("Cuántos días antes de cada vencimiento avisamos al responsable de la operación.")).toBeTruthy();
    expect(screen.getByText("Separados por coma, por ejemplo 7, 1.")).toBeTruthy();
    expect(uno.dias.value).toBe("7, 1");
    await u.clear(uno.dias);
    await u.type(uno.dias, "10, 3");
    await u.click(uno.guardar());
    expect(uno.guardar("Guardando…").disabled).toBe(true);
    expect(mock.updateSettings).toHaveBeenCalledTimes(1);
    expect(mock.updateSettings).toHaveBeenCalledWith({ diasAvisoVencimiento: [10, 3] });
    pendiente.resolver({});
    await avisoSalio("Días de aviso guardados");
    cleanup();

    const dos = await montarPlazos();
    mock.updateSettings.mockClear();
    await u.clear(dos.dias);
    await u.type(dos.dias, "0");
    await u.click(dos.guardar());
    expect(await screen.findByText(AYUDA_ERROR)).toBeTruthy();
    expect(mock.updateSettings).not.toHaveBeenCalled();
    cleanup();

    const tres = await montarPlazos();
    mock.updateSettings.mockRejectedValue(new ApiError(400, "Días de aviso no válidos"));
    await u.clear(tres.dias);
    await u.type(tres.dias, "5");
    await u.click(tres.guardar());
    expect((await screen.findByRole("alert")).textContent).toContain("Días de aviso no válidos");
    expect(tres.guardar().disabled).toBe(false);
  });

  it("C20 · sin plazos o sin admin no hay bloque", async () => {
    prepararPlazos("admin", false);
    await montarAdmin();
    expect(screen.queryByText("Avisos de vencimiento")).toBeNull();
    expect(screen.getByText("Datos de facturación")).toBeTruthy();
    cleanup();

    prepararPlazos("editor", true);
    await montar();
    expect(screen.queryByText("Avisos de vencimiento")).toBeNull();
    expect(screen.queryByLabelText("Días de aviso")).toBeNull();
  });
});

describe("RF-77 · carpeta de entrega en Empresa", () => {
  const RED = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
  const DISPONIBLE = { proveedor: "interna", estado: null, disponibles: ["onedrive"] };
  afterEach(() => window.history.replaceState(null, "", "/"));

  async function entrar(rol: string, consulta = "") {
    cleanup();
    window.history.replaceState(null, "", `/configuracion/empresa${consulta}`);
    for (const f of Object.values(mock)) f.mockReset();
    preparar(rol);
    mock.folderConnection.mockResolvedValue({ ...DISPONIBLE });
    if (rol === "admin") await montarAdmin();
    else await montar();
  }

  it("C25 · la sección solo para un admin", async () => {
    await entrar("admin");
    expect(await screen.findByText("Carpeta de entrega")).toBeTruthy();
    expect(mock.folderConnection).toHaveBeenCalledTimes(1);

    await entrar("editor");
    expect(mock.folderConnection).not.toHaveBeenCalled();
    expect(screen.queryByText("Carpeta de entrega")).toBeNull();

    await entrar("admin", "?carpeta=conectada");
    await avisoSalio("La carpeta quedó conectada.");
    await entrar("admin", "?carpeta=error");
    await avisoSalio("No se pudo conectar la carpeta. Inténtalo de nuevo.");

    cleanup();
    window.history.replaceState(null, "", "/configuracion/empresa");
    preparar("admin");
    mock.folderConnection.mockRejectedValue(new ApiError(0, RED));
    await montarAdmin();
    expect(await screen.findByText(RED)).toBeTruthy();
    expect(screen.getByDisplayValue("Empresa Prueba")).toBeTruthy();
  });
});

/** #67 RF-78: sesión sin `carpetaVigilada` y, con `conIntake`, un pack con una plantilla que se crea desde un documento */
function prepararVigilada(rol: string, conIntake = true, conexion: Record<string, unknown> = { proveedor: "interna", estado: null, disponibles: [] }) {
  preparar(rol);
  mock.me.mockResolvedValue({
    user: { id: "u1", name: "Persona Prueba", email: "persona@ejemplo.cl", role: rol, correoVerificado: true },
    org: { id: "o1", name: "Empresa Prueba", settings: {} },
  });
  mock.pack.mockResolvedValue({
    id: "p1",
    name: "Producto Prueba",
    branding: { productName: "Producto Prueba" },
    templates: [{ id: "t", name: "Plantilla Prueba", ...(conIntake ? { intake: { titleField: "persona.nombre", groupField: "persona.rut" } } : {}) }],
  });
  mock.folderConnection.mockResolvedValue({ ...conexion });
}

describe("RF-78 · carpeta vigilada en Empresa", () => {
  const RED = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
  const GOOGLE = "La carpeta vigilada todavía no funciona con Google Drive.";
  const INTERRUPTOR = "Revisar la carpeta de entrada";

  async function montarBloque() {
    await montarAdmin();
    const interruptor = (await screen.findByRole("switch", { name: INTERRUPTOR })) as HTMLButtonElement;
    // el bloque: el ancestro más cercano del interruptor que además trae su «Guardar»
    let bloque: HTMLElement = interruptor;
    while (bloque.parentElement && !within(bloque).queryByRole("button", { name: /^Guardar$|^Guardando…$/ })) bloque = bloque.parentElement;
    const guardar = (nombre = "Guardar") => within(bloque).getByRole("button", { name: nombre }) as HTMLButtonElement;
    return { interruptor, bloque, guardar };
  }

  it("C18 · el bloque solo para el admin con intake", async () => {
    prepararVigilada("admin");
    const { interruptor } = await montarBloque();
    expect(screen.getByText("Carpeta vigilada")).toBeTruthy();
    expect(screen.getByText("Cada 15 minutos revisamos la carpeta de entrada y creamos o completamos borradores con los archivos que se pueden asociar. Nada se aprueba solo.")).toBeTruthy();
    expect(interruptor.getAttribute("aria-checked")).toBe("false");
    expect(interruptor.disabled).toBe(false);
    expect(campo("Carpeta de entrada").value).toBe("Entrada");
    expect(screen.getByText("Ruta dentro de la carpeta de la empresa.")).toBeTruthy();
    cleanup();

    prepararVigilada("admin", false);
    await montarAdmin();
    expect(screen.getByText("Datos de facturación")).toBeTruthy();
    expect(screen.queryByText("Carpeta vigilada")).toBeNull();
    cleanup();

    prepararVigilada("editor");
    await montar();
    expect(screen.queryByText("Carpeta vigilada")).toBeNull();
    expect(screen.queryByRole("switch", { name: INTERRUPTOR })).toBeNull();
  });

  it("C19 · guardar con Regla D", async () => {
    prepararVigilada("admin");
    const pendiente = controlada<unknown>();
    mock.updateSettings.mockReturnValue(pendiente.promesa);
    const u = userEvent.setup();
    const { interruptor, guardar } = await montarBloque();
    await u.click(interruptor);
    await u.click(guardar());
    expect(guardar("Guardando…").disabled).toBe(true);
    await u.click(guardar("Guardando…"));
    expect(mock.updateSettings).toHaveBeenCalledTimes(1);
    expect(mock.updateSettings).toHaveBeenCalledWith({ carpetaVigilada: { activa: true, ruta: "Entrada" } });
    pendiente.resolver({});
    await avisoSalio("Carpeta vigilada guardada");
    await waitFor(() => expect(guardar()).toBeTruthy());
  });

  it("C20 · error al guardar", async () => {
    for (const [error, texto] of [
      [new ApiError(0, RED), RED],
      [new ApiError(400, "Ruta no permitida"), "Ruta no permitida"],
    ] as const) {
      prepararVigilada("admin");
      mock.updateSettings.mockRejectedValue(error);
      const u = userEvent.setup();
      const { interruptor, bloque, guardar } = await montarBloque();
      await u.click(interruptor);
      await u.click(guardar());
      expect(await within(bloque).findByText(texto)).toBeTruthy();
      expect(guardar().disabled).toBe(false);
      cleanup();
    }
  });

  it("C26 · con Google Drive el bloque no deja activar", async () => {
    prepararVigilada("admin", true, { proveedor: "google_drive", estado: "conectada", carpeta: "Documentos Prueba", disponibles: ["google_drive"] });
    const u = userEvent.setup();
    const google = await montarBloque();
    expect(await screen.findByText(GOOGLE)).toBeTruthy();
    await u.click(google.interruptor);
    expect(google.interruptor.disabled).toBe(true);
    expect(google.interruptor.getAttribute("aria-checked")).toBe("false");
    expect(mock.updateSettings.mock.calls.filter((c) => c[0]?.carpetaVigilada?.activa === true)).toEqual([]);
    cleanup();

    prepararVigilada("admin", true, { proveedor: "onedrive", estado: "conectada", carpeta: "Documentos Prueba", disponibles: ["onedrive"] });
    const onedrive = await montarBloque();
    await screen.findByRole("button", { name: "Desconectar" });
    expect(screen.queryByText(GOOGLE)).toBeNull();
    expect(onedrive.interruptor.disabled).toBe(false);
  });
});
