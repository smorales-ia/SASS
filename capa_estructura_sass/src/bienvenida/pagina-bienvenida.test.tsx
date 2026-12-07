// @vitest-environment jsdom
/**
 * RF-37 · asistente de bienvenida con el SDK, `next/navigation` y `sonner` simulados (C4 a C18).
 * Sin red. Datos inventados.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { replace, push, toast } = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push, refresh: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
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
      onboarding: vi.fn(),
      updateSettings: vi.fn(),
      invite: vi.fn(),
      skipOnboardingStep: vi.fn(),
      hideOnboarding: vi.fn(),
      createSampleJob: vi.fn(),
    },
  };
});

import { ApiError, api } from "@capabase/core/client";
import { PaginaBienvenida } from "./pagina-bienvenida";

const mock = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const SIN_CONEXION = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const SIN_PERMISO = "Tu rol no permite esta acción";
const SIN_MUESTRAS = "Este producto no tiene documentos de muestra";

type Usuario = ReturnType<typeof userEvent.setup>;

function controlada<T>() {
  let resolver!: (v: T) => void;
  let rechazar!: (e: unknown) => void;
  const promesa = new Promise<T>((ok, no) => {
    resolver = ok;
    rechazar = no;
  });
  return { promesa, resolver, rechazar };
}

const estado = (hechos: Partial<Record<string, boolean>> = {}) => ({
  pasos: [
    { id: "empresa", hecho: hechos.empresa ?? false, omitible: false },
    { id: "equipo", hecho: hechos.equipo ?? false, omitible: true },
    { id: "primer_trabajo", hecho: hechos.primer_trabajo ?? false, omitible: false },
    { id: "listo", hecho: hechos.listo ?? false, omitible: false },
  ],
  oculta: false,
});

function preparar(opciones: { rol?: string; sustantivo?: string; hechos?: Partial<Record<string, boolean>> } = {}) {
  mock.me.mockResolvedValue({
    user: { id: "usr_1", name: "Ana Prueba", email: "ana@ejemplo.cl", role: opciones.rol ?? "admin" },
    org: { id: "org_1", name: "Empresa Prueba" },
  });
  mock.pack.mockResolvedValue({
    id: "generador",
    name: "Generador de Prueba",
    branding: {
      productName: "Generador de Prueba",
      jobNoun: { singular: opciones.sustantivo ?? "documento", plural: "documentos" },
    },
  });
  mock.onboarding.mockResolvedValue(estado(opciones.hechos));
  mock.updateSettings.mockResolvedValue({});
  mock.skipOnboardingStep.mockResolvedValue(estado());
  mock.invite.mockResolvedValue({});
}

function montar() {
  return render(<PaginaBienvenida hrefInicio="/inicio-prueba" hrefNuevoTrabajo="/nuevo-prueba" />);
}

const h1 = (nombre: string) => screen.findByRole("heading", { level: 1, name: nombre });
const boton = (nombre: string | RegExp) => screen.getByRole("button", { name: nombre }) as HTMLButtonElement;

async function pasoEmpresa(u: Usuario, nombre = "Empresa Nueva") {
  await h1("Confirma tu empresa");
  const campo = screen.getByLabelText("Nombre de la empresa");
  await u.clear(campo);
  await u.type(campo, nombre);
  await u.click(boton("Continuar"));
}

async function pasoEquipoOmitir(u: Usuario) {
  await h1("Invita a tu equipo");
  await u.click(boton("Lo haré después"));
}

async function hastaTrabajo(u: Usuario) {
  await pasoEmpresa(u);
  await pasoEquipoOmitir(u);
  await h1("Haz una primera prueba");
}

async function hastaEquipo(u: Usuario) {
  await pasoEmpresa(u);
  await h1("Invita a tu equipo");
}

beforeEach(() => {
  for (const f of Object.values(mock)) f.mockReset();
  replace.mockReset();
  push.mockReset();
  toast.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
  window.localStorage.clear();
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  preparar();
});
afterEach(() => cleanup());

describe("RF-37 · asistente de bienvenida", () => {
  it("C4 · el admin ve el paso Empresa", async () => {
    montar();
    await h1("Confirma tu empresa");
    expect(screen.getAllByText("Generador de Prueba").length).toBeGreaterThan(0);
    for (const etiqueta of ["Empresa", "Equipo", "Tu documento inicial", "Listo"]) {
      expect(screen.getAllByText(etiqueta).length).toBeGreaterThan(0);
    }
    expect(screen.queryByText(/Primer documento/i)).toBeNull();
    expect(screen.getByText("Revisa el nombre con el que vas a trabajar.")).toBeTruthy();
    expect((screen.getByLabelText("Nombre de la empresa") as HTMLInputElement).value).toBe("Empresa Prueba");
    expect(screen.getByText("Así verá tu equipo el nombre de la empresa.")).toBeTruthy();
    expect(window.localStorage.getItem("capabase:bienvenida-vista:usr_1")).toBe("1");
  });

  it("C5 · otro rol vuelve al inicio", async () => {
    preparar({ rol: "editor" });
    montar();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/inicio-prueba"));
    expect(replace).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Confirma tu empresa")).toBeNull();
  });

  it("C6 · carga, error y reintento", async () => {
    const primera = controlada<unknown>();
    const segunda = controlada<unknown>();
    mock.onboarding.mockReset();
    mock.onboarding.mockReturnValueOnce(primera.promesa).mockReturnValueOnce(segunda.promesa);
    const u = userEvent.setup();
    const { container } = montar();
    expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();

    primera.rechazar(new ApiError(0, SIN_CONEXION));
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain(SIN_CONEXION);
    await u.click(boton("Reintentar"));
    const reintentando = boton("Reintentando…");
    expect(reintentando.disabled).toBe(true);
    expect(mock.onboarding).toHaveBeenCalledTimes(2);

    segunda.resolver(estado());
    await h1("Confirma tu empresa");
  });

  it("C7 · guarda el nombre y avanza", async () => {
    const guardar = controlada<unknown>();
    mock.updateSettings.mockReturnValue(guardar.promesa);
    const u = userEvent.setup();
    montar();
    await h1("Confirma tu empresa");
    const campo = screen.getByLabelText("Nombre de la empresa");
    await u.clear(campo);
    await u.type(campo, "Empresa Nueva");
    await u.click(boton("Continuar"));
    expect(mock.updateSettings).toHaveBeenCalledTimes(1);
    expect(mock.updateSettings).toHaveBeenCalledWith({ orgName: "Empresa Nueva" });
    expect(boton("Guardando…").disabled).toBe(true);
    guardar.resolver({});
    await h1("Invita a tu equipo");
  });

  it("C8 · validación del nombre", async () => {
    const u = userEvent.setup();
    montar();
    await h1("Confirma tu empresa");
    const campo = screen.getByLabelText("Nombre de la empresa");
    await u.clear(campo);
    await u.click(boton("Continuar"));
    expect(await screen.findByText("Escribe el nombre de la empresa para continuar.")).toBeTruthy();
    expect(mock.updateSettings).not.toHaveBeenCalled();

    await u.click(campo);
    await u.paste("a".repeat(121));
    await u.click(boton("Continuar"));
    expect(await screen.findByText("El nombre puede tener hasta 120 caracteres. Acórtalo para continuar.")).toBeTruthy();
    expect(mock.updateSettings).toHaveBeenCalledTimes(0);
  });

  it("C9 · error al guardar el nombre", async () => {
    mock.updateSettings.mockRejectedValue(new ApiError(403, SIN_PERMISO));
    const u = userEvent.setup();
    montar();
    await h1("Confirma tu empresa");
    await u.click(boton("Continuar"));
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain(SIN_PERMISO);
    expect(screen.getByRole("heading", { level: 1, name: "Confirma tu empresa" })).toBeTruthy();
    const b = boton("Continuar");
    expect(b.disabled).toBe(false);
  });

  it("C10 · invita y avanza", async () => {
    const envio = controlada<unknown>();
    mock.invite.mockReturnValue(envio.promesa);
    const u = userEvent.setup();
    montar();
    await hastaEquipo(u);
    expect(boton("Continuar").disabled).toBe(true);
    await u.type(screen.getByLabelText("Correo de la persona 1"), "persona.uno@ejemplo.cl");
    await u.click(boton("Enviar invitaciones"));
    expect(mock.invite).toHaveBeenCalledTimes(1);
    expect(mock.invite).toHaveBeenCalledWith({ email: "persona.uno@ejemplo.cl", role: "editor" });
    expect(boton("Enviando…").disabled).toBe(true);
    envio.resolver({});
    await h1("Haz una primera prueba");
    expect(toast.success).toHaveBeenCalledWith("Invitación enviada");
  });

  it("C11 · una invitación falla y la otra sale", async () => {
    mock.invite.mockImplementation(async (datos: { email: string }) => {
      if (datos.email === "persona.dos@ejemplo.cl") throw new ApiError(409, "Ya existe una cuenta con ese correo");
      return {};
    });
    const u = userEvent.setup();
    montar();
    await hastaEquipo(u);
    await u.type(screen.getByLabelText("Correo de la persona 1"), "persona.uno@ejemplo.cl");
    await u.click(boton("Agregar otra"));
    await u.type(screen.getByLabelText("Correo de la persona 2"), "persona.dos@ejemplo.cl");
    await u.click(boton("Enviar invitaciones"));

    expect(await screen.findByText("Ya existe una cuenta con ese correo")).toBeTruthy();
    expect(mock.invite).toHaveBeenCalledTimes(2);
    const filas = screen.getAllByRole("listitem");
    expect(within(filas[0]).getByText("Enviada")).toBeTruthy();
    expect(within(filas[1]).queryByText("Enviada")).toBeNull();
    expect(within(filas[1]).getByText("Ya existe una cuenta con ese correo")).toBeTruthy();
    expect(
      screen.getByText(
        "Enviamos algunas invitaciones, pero otras no salieron. Revisa los correos marcados y vuelve a enviarlos.",
      ),
    ).toBeTruthy();
    expect(boton("Reenviar las que faltan")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "Invita a tu equipo" })).toBeTruthy();
  });

  it("C12 · fallan todas: el mensaje del núcleo", async () => {
    mock.invite.mockRejectedValue(new ApiError(403, "Confirma tu correo para continuar"));
    const u = userEvent.setup();
    montar();
    await hastaEquipo(u);
    await u.type(screen.getByLabelText("Correo de la persona 1"), "persona.uno@ejemplo.cl");
    await u.click(boton("Enviar invitaciones"));
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain("Confirma tu correo para continuar");
    expect(mock.invite).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Enviada")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Invita a tu equipo" })).toBeTruthy();
  });

  it("C13 · validación de correos", async () => {
    const u = userEvent.setup();
    montar();
    await hastaEquipo(u);
    await u.click(boton("Enviar invitaciones"));
    expect(
      await screen.findByText("Escribe al menos un correo para enviar invitaciones, o elige “Lo haré después”."),
    ).toBeTruthy();
    expect(mock.invite).not.toHaveBeenCalled();

    await u.type(screen.getByLabelText("Correo de la persona 1"), "persona@");
    await u.click(boton("Enviar invitaciones"));
    expect(await screen.findByText("Revisa el correo: debe tener la forma nombre@empresa.cl.")).toBeTruthy();
    expect(mock.invite).toHaveBeenCalledTimes(0);
  });

  it("C14 · omitir el equipo", async () => {
    const omision = controlada<unknown>();
    mock.skipOnboardingStep.mockReturnValue(omision.promesa);
    const u = userEvent.setup();
    const vista = montar();
    await hastaEquipo(u);
    await u.click(boton("Lo haré después"));
    expect(mock.skipOnboardingStep).toHaveBeenCalledTimes(1);
    expect(mock.skipOnboardingStep).toHaveBeenCalledWith("equipo");
    expect(boton("Omitiendo…").disabled).toBe(true);
    omision.resolver(estado());
    await h1("Haz una primera prueba");
    vista.unmount();

    mock.skipOnboardingStep.mockReset();
    mock.skipOnboardingStep.mockRejectedValue(new ApiError(403, SIN_PERMISO));
    const u2 = userEvent.setup();
    montar();
    await hastaEquipo(u2);
    await u2.click(boton("Lo haré después"));
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain(SIN_PERMISO);
    expect(screen.getByRole("heading", { level: 1, name: "Invita a tu equipo" })).toBeTruthy();
  });

  it("C15 · trabajo de muestra", async () => {
    const muestra = controlada<{ id: string }>();
    mock.createSampleJob.mockReturnValue(muestra.promesa);
    const u = userEvent.setup();
    montar();
    await hastaTrabajo(u);
    const enlace = screen.getByRole("link", { name: /Crear documento con tus archivos/ });
    expect(enlace.getAttribute("href")).toBe("/nuevo-prueba");
    expect(screen.queryByText(/Crear un documento/)).toBeNull();
    expect(screen.getByText("Revisas todo antes de usarlo: nada sale sin tu aprobación.")).toBeTruthy();

    await u.click(boton(/Probar con un documento de muestra/));
    expect(mock.createSampleJob).toHaveBeenCalledTimes(1);
    const preparando = boton(/Preparando la muestra…/);
    expect(preparando.disabled).toBe(true);
    muestra.resolver({ id: "job_1" });
    await h1("Todo listo");
    expect(screen.getByText("Probaste con un documento de muestra")).toBeTruthy();
  });

  it("C16 · sin muestras lleva a nuevo trabajo", async () => {
    mock.createSampleJob.mockRejectedValue(new ApiError(404, SIN_MUESTRAS));
    const u = userEvent.setup();
    const vista = montar();
    await hastaTrabajo(u);
    await u.click(boton(/Probar con un documento de muestra/));
    await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
    expect(push).toHaveBeenCalledWith("/nuevo-prueba");
    expect(screen.queryByRole("alert")).toBeNull();
    vista.unmount();

    push.mockReset();
    mock.createSampleJob.mockReset();
    mock.createSampleJob.mockRejectedValue(new ApiError(0, SIN_CONEXION));
    const u2 = userEvent.setup();
    montar();
    await hastaTrabajo(u2);
    await u2.click(boton(/Probar con un documento de muestra/));
    const alerta = await screen.findByRole("alert");
    expect(alerta.textContent).toContain(SIN_CONEXION);
    expect(push).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { level: 1, name: "Haz una primera prueba" })).toBeTruthy();
  });

  it("C17 · resumen del paso Listo", async () => {
    const u = userEvent.setup();
    montar();
    await hastaTrabajo(u);
    await u.click(boton("Continuar"));
    await h1("Todo listo");
    expect(screen.getByText("Esto es lo que dejaste configurado.")).toBeTruthy();
    expect(screen.getByText("Empresa confirmada: Empresa Nueva")).toBeTruthy();
    expect(screen.getByText("Dejaste la invitación del equipo para después.")).toBeTruthy();
    expect(screen.getByText("Tu documento quedó pendiente.")).toBeTruthy();
    expect(screen.queryByText(/Tu primer documento/)).toBeNull();
    expect(screen.getByRole("link", { name: "Ir al inicio" }).getAttribute("href")).toBe("/inicio-prueba");
  });

  it("C18 · textos con un sustantivo femenino", async () => {
    const prohibido = /primer operación|un operación/i;
    preparar({ sustantivo: "operación" });
    const u = userEvent.setup();
    const vista = montar();
    await h1("Confirma tu empresa");
    expect(screen.getAllByText("Tu operación inicial").length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(prohibido);
    await pasoEmpresa(u);
    await pasoEquipoOmitir(u);
    await h1("Haz una primera prueba");
    expect(screen.getByRole("link", { name: /Crear operación con tus archivos/ })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(prohibido);
    await u.click(boton("Continuar"));
    await h1("Todo listo");
    expect(screen.getByText("Tu operación quedó pendiente.")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(prohibido);
    vista.unmount();

    preparar({ sustantivo: "operación", hechos: { primer_trabajo: true } });
    const u2 = userEvent.setup();
    montar();
    await pasoEmpresa(u2);
    await pasoEquipoOmitir(u2);
    await h1("Haz una primera prueba");
    await u2.click(boton("Continuar"));
    await h1("Todo listo");
    expect(screen.getByText("Hiciste tu operación inicial")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(prohibido);
  });
});
