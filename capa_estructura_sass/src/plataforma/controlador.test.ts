/**
 * RF-41 · controlador de la consola del operador (C12 a C18). El SDK va simulado: sin red ni base real.
 * Datos inventados. Supuesto (la spec no fija la forma exacta): `crearControlador` recibe el `api` completo, con
 * `api.pack` y `api.plataforma.*`; `datos` de `completarAlta` lleva los 8 códigos (suelto o dentro de un objeto).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@capabase/core/client";
import { crearControlador } from "./controlador";

const METODOS = [
  "me", "summary", "orgs", "org", "plans", "payments", "notifications", "audit", "operators",
  "setupInfo", "completeSetup", "login", "verifyCode", "logout",
  "orgAction", "impersonate", "createPlan", "updatePlan", "voidPayment", "uploadInvoice", "retryNotification", "inviteOperator", "deactivateOperator",
] as const;

type Mock = ReturnType<typeof vi.fn>;
let plataforma: Record<(typeof METODOS)[number], Mock>;
let pack: Mock;
const HREF_INICIO = "/inicio-prueba";
const nuevo = () => crearControlador({ pack, plataforma } as never, { hrefInicio: HREF_INICIO }) as unknown as Record<string, (...a: unknown[]) => Promise<Record<string, unknown>>>;

const E401 = "Tu sesión terminó. Vuelve a entrar.";
const SIN_RED = "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.";
const OTPAUTH =
  "otpauth://totp/Producto%20Prueba:olga%40prueba.test?secret=JBSWY3DPEHPK3PXP&issuer=Producto%20Prueba&algorithm=SHA1&digits=6&period=30";
const CODIGOS = Array.from({ length: 8 }, (_, i) => `AAAA-BBBB-CCCC-DDD${i + 1}`);

beforeEach(() => {
  plataforma = Object.fromEntries(METODOS.map((m) => [m, vi.fn().mockResolvedValue({})])) as never;
  pack = vi.fn().mockResolvedValue({ branding: { productName: "Producto Prueba" } });
});

describe("RF-41 · controlador de la consola", () => {
  it("C12 · entrar en dos pasos", async () => {
    plataforma.login.mockResolvedValue({ challenge: "ch_1" });
    plataforma.verifyCode.mockResolvedValue({ ok: true });
    const c = nuevo();

    const paso1 = await c.entrar({ email: " olga@prueba.test ", password: "clave-prueba-1" });
    expect(plataforma.login).toHaveBeenCalledTimes(1);
    expect(plataforma.login).toHaveBeenCalledWith("olga@prueba.test", "clave-prueba-1");
    expect(paso1.ok).toBe(true);
    expect((paso1.datos as { challenge: string }).challenge).toBe("ch_1");

    const paso2 = await c.verificar("ch_1", " 123456 ");
    expect(plataforma.verifyCode).toHaveBeenLastCalledWith("ch_1", "123456");
    expect(paso2).toEqual({ ok: true, destino: "/plataforma" });

    await c.verificar("ch_1", "AAAA-BBBB-CCCC-DDD1");
    expect(plataforma.verifyCode).toHaveBeenLastCalledWith("ch_1", "AAAA-BBBB-CCCC-DDD1");
    expect(plataforma.verifyCode).toHaveBeenCalledTimes(2);

    plataforma.login.mockRejectedValue(new ApiError(401, "El correo o la contraseña no coinciden"));
    plataforma.verifyCode.mockRejectedValue(new ApiError(401, "El código no es válido. Revisa tu app de autenticación y vuelve a intentar."));
    expect(await c.entrar({ email: "olga@prueba.test", password: "mala" })).toEqual({ ok: false, error: "El correo o la contraseña no coinciden" });
    expect(await c.verificar("ch_1", "000000")).toEqual({ ok: false, error: "El código no es válido. Revisa tu app de autenticación y vuelve a intentar." });
  });

  it("C13 · alta del operador", async () => {
    const info = { email: "olga@prueba.test", secret: "JBSWY3DPEHPK3PXP", otpauth: OTPAUTH };
    plataforma.setupInfo.mockResolvedValue(info);
    plataforma.completeSetup.mockResolvedValue({ backupCodes: CODIGOS });
    const c = nuevo();

    const alta = await c.cargarAlta("tok_alta");
    expect(plataforma.setupInfo).toHaveBeenCalledWith("tok_alta");
    expect(alta.ok).toBe(true);
    expect(alta.datos).toEqual(info);

    const hecha = await c.completarAlta("tok_alta", { nombre: " Olga Prueba ", password: "clave-prueba-1", codigo: "123456" });
    expect(plataforma.completeSetup).toHaveBeenCalledTimes(1);
    expect(plataforma.completeSetup).toHaveBeenCalledWith("tok_alta", { name: "Olga Prueba", password: "clave-prueba-1", code: "123456" });
    expect(hecha.ok).toBe(true);
    const texto = JSON.stringify(hecha.datos);
    for (const codigo of CODIGOS) expect(texto).toContain(codigo);

    const VENCIDO = "Este enlace venció o ya se usó. Pide un enlace nuevo.";
    plataforma.setupInfo.mockRejectedValue(new ApiError(410, VENCIDO));
    expect(await c.cargarAlta("tok_viejo")).toEqual({ ok: false, error: VENCIDO });

    plataforma.setupInfo.mockClear();
    expect(await c.cargarAlta("")).toEqual({ ok: false, error: VENCIDO });
    expect(plataforma.setupInfo).not.toHaveBeenCalled();
  });

  it("C14 · operador de la sesión y sin sesión vuelve a entrar", async () => {
    plataforma.me.mockResolvedValue({ nombre: "Olga Prueba", email: "olga@prueba.test" });
    const c = nuevo();
    expect(await c.cargarOperador()).toEqual({ ok: true, datos: { nombre: "Olga Prueba", email: "olga@prueba.test" } });
    expect(await c.cargarProducto()).toEqual({ ok: true, datos: "Producto Prueba" });

    const sinSesion = new ApiError(401, E401);
    plataforma.me.mockRejectedValue(sinSesion);
    plataforma.summary.mockRejectedValue(sinSesion);
    plataforma.orgAction.mockRejectedValue(sinSesion);
    const esperado = { ok: false, error: E401, destino: "/plataforma/entrar" };
    expect(await c.cargarOperador()).toEqual(esperado);
    expect(await c.cargarResumen()).toEqual(esperado);
    expect(await c.accionEmpresa("org_1", "suspender", { motivo: "Prueba" })).toEqual(esperado);

    const caida = new ApiError(0, SIN_RED);
    plataforma.me.mockRejectedValue(caida);
    plataforma.summary.mockRejectedValue(caida);
    plataforma.orgAction.mockRejectedValue(caida);
    for (const r of [await c.cargarOperador(), await c.cargarResumen(), await c.accionEmpresa("org_1", "suspender", { motivo: "Prueba" })]) {
      expect(r).toEqual({ ok: false, error: SIN_RED });
      expect(r.destino).toBeUndefined();
    }
  });

  it("C15 · acciones sobre una empresa con motivo", async () => {
    const detalle = { empresa: { id: "org_1", nombre: "Empresa Prueba", alta: "2026-11-01T12:00:00.000Z" } };
    const pago = { monto: "49000", fecha: "2026-12-01", medio: "transferencia", periodo: "2026-12", motivo: "Recibido" };
    const filas: Array<[string, Record<string, unknown>, string, Record<string, unknown>, string]> = [
      ["suspender", { motivo: "  Pidió la baja  " }, "suspend", { motivo: "Pidió la baja" }, "Cuenta suspendida."],
      ["reactivar", { motivo: "Pagó" }, "reactivate", { motivo: "Pagó" }, "Cuenta reactivada."],
      ["cambiar_plan", { planId: "basico", motivo: "Ajuste" }, "change-plan", { planId: "basico", motivo: "Ajuste" }, "Plan cambiado."],
      ["extender_prueba", { dias: "7", motivo: "Demo" }, "extend-trial", { dias: 7, motivo: "Demo" }, "Prueba extendida."],
      ["pago_manual", pago, "payments", pago, "Pago registrado."],
      ["sincronizar", { motivo: "Revisar" }, "sync", { motivo: "Revisar" }, "Sincronización terminada."],
    ];
    const c = nuevo();
    for (const [accion, datos, ruta, cuerpo, aviso] of filas) {
      plataforma.orgAction.mockReset().mockResolvedValue({ ok: true });
      plataforma.org.mockReset().mockResolvedValue(detalle);
      const r = await c.accionEmpresa("org_1", accion, datos);
      expect(plataforma.orgAction, accion).toHaveBeenCalledTimes(1);
      expect(plataforma.orgAction, accion).toHaveBeenCalledWith("org_1", ruta, cuerpo);
      expect(plataforma.org, accion).toHaveBeenCalledTimes(1);
      expect(plataforma.org, accion).toHaveBeenCalledWith("org_1");
      expect(r.ok, accion).toBe(true);
      expect(r.aviso, accion).toBe(aviso);
      expect(r.datos, accion).toEqual(detalle);
    }

    plataforma.orgAction.mockReset().mockRejectedValue(new ApiError(409, "La cuenta ya está suspendida"));
    plataforma.org.mockReset().mockResolvedValue(detalle);
    const r = await c.accionEmpresa("org_1", "suspender", { motivo: "Otra vez" });
    expect(r).toEqual({ ok: false, error: "La cuenta ya está suspendida" });
    expect(plataforma.org).not.toHaveBeenCalled();
  });

  it("C16 · entrar como soporte va al inicio del nicho y salir", async () => {
    const c = nuevo();
    plataforma.impersonate.mockResolvedValue({ ok: true });
    plataforma.logout.mockResolvedValue({ ok: true });

    const soporte = await c.entrarComoSoporte("org_1", " Revisión ");
    expect(plataforma.impersonate).toHaveBeenCalledTimes(1);
    expect(plataforma.impersonate).toHaveBeenCalledWith("org_1", "Revisión");
    expect(soporte).toEqual({ ok: true, aviso: "Modo soporte activo por 30 minutos.", destino: "/inicio-prueba" });

    expect(await c.salir()).toEqual({ ok: true, destino: "/plataforma/entrar" });
    expect(plataforma.logout).toHaveBeenCalledTimes(1);

    plataforma.logout.mockRejectedValue(new ApiError(0, SIN_RED));
    const falla = await c.salir();
    expect(falla).toEqual({ ok: false, error: SIN_RED });
    expect(falla.destino).toBeUndefined();
  });

  it("C17 · crear y editar un plan", async () => {
    const c = nuevo();
    const borrador = { nombre: "Plan Pyme Ñandú", descripcion: "", precioMensual: "", trabajosMes: "40", miembros: "5", visible: true, orden: "4" };

    const creado = await c.guardarPlan(borrador);
    expect(plataforma.createPlan).toHaveBeenCalledTimes(1);
    expect(plataforma.createPlan).toHaveBeenCalledWith({
      id: "plan_pyme_nandu",
      nombre: "Plan Pyme Ñandú",
      descripcion: "",
      precioMensual: "",
      limites: { trabajosMes: 40, miembros: 5 },
      visible: true,
      orden: 4,
    });
    expect(plataforma.updatePlan).not.toHaveBeenCalled();
    expect(plataforma.plans).toHaveBeenCalledTimes(1);
    expect(creado.ok).toBe(true);
    expect(creado.aviso).toBe("Plan guardado.");

    plataforma.plans.mockClear();
    const editado = await c.guardarPlan({ ...borrador, id: "basico", visible: false });
    expect(plataforma.updatePlan).toHaveBeenCalledTimes(1);
    expect(plataforma.updatePlan).toHaveBeenCalledWith("basico", {
      nombre: "Plan Pyme Ñandú",
      descripcion: "",
      precioMensual: "",
      limites: { trabajosMes: 40, miembros: 5 },
      visible: false,
      orden: 4,
    });
    expect(plataforma.createPlan).toHaveBeenCalledTimes(1);
    expect(plataforma.plans).toHaveBeenCalledTimes(1);
    expect(editado.aviso).toBe("Plan guardado.");

    plataforma.createPlan.mockRejectedValue(new ApiError(409, "Ya existe un plan con ese id"));
    expect(await c.guardarPlan(borrador)).toEqual({ ok: false, error: "Ya existe un plan con ese id" });
  });

  it("C18 · cobros, avisos y operadores", async () => {
    const enlace = "http://localhost/plataforma/alta?t=tok_invita";
    plataforma.inviteOperator.mockResolvedValue({ ok: true, email: "nuevo@prueba.test", enlace });
    const c = nuevo();
    const archivo = new File(["%PDF-prueba"], "factura.pdf", { type: "application/pdf" });

    const factura = await c.registrarFactura("cob_1", "100", archivo, { estado: "pagado" });
    expect(plataforma.uploadInvoice).toHaveBeenCalledTimes(1);
    expect(plataforma.uploadInvoice).toHaveBeenCalledWith("cob_1", "100", archivo);
    expect(plataforma.payments).toHaveBeenCalledTimes(1);
    expect(plataforma.payments).toHaveBeenCalledWith({ estado: "pagado" });
    expect(factura.aviso).toBe("Factura registrada.");

    const anulado = await c.anularCobro("cob_1", " Duplicado ", {});
    expect(plataforma.voidPayment).toHaveBeenCalledTimes(1);
    expect(plataforma.voidPayment).toHaveBeenCalledWith("cob_1", "Duplicado");
    expect(anulado.aviso).toBe("Cobro anulado.");

    const reintento = await c.reintentarAviso({ id: "avi_1", empresa: "Empresa Prueba" });
    expect(plataforma.retryNotification).toHaveBeenCalledTimes(1);
    expect(plataforma.retryNotification).toHaveBeenCalledWith("avi_1");
    expect(reintento.aviso).toBe("Reintento en cola para Empresa Prueba.");

    const invitado = await c.invitarOperador(" nuevo@prueba.test ");
    expect(plataforma.inviteOperator).toHaveBeenCalledTimes(1);
    expect(plataforma.inviteOperator).toHaveBeenCalledWith("nuevo@prueba.test");
    expect(plataforma.operators).toHaveBeenCalledTimes(1);
    expect(invitado.aviso).toBe("Invitación enviada.");
    expect((invitado.datos as { enlace?: string }).enlace).toBe(enlace);

    plataforma.inviteOperator.mockResolvedValue({ ok: true, email: "otro@prueba.test" });
    const sinEnlace = await c.invitarOperador("otro@prueba.test");
    expect(sinEnlace.ok).toBe(true);
    expect((sinEnlace.datos as { enlace?: string } | undefined)?.enlace).toBeUndefined();

    plataforma.deactivateOperator.mockRejectedValue(new ApiError(400, "No puedes quitarte a ti mismo"));
    expect(await c.desactivarOperador("opr_2")).toEqual({ ok: false, error: "No puedes quitarte a ti mismo" });
    expect(plataforma.deactivateOperator).toHaveBeenCalledWith("opr_2");
  });
});
