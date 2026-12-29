/**
 * RF-36 · destino tras entrar y módulos de ruta del paquete (C11, C32 y C33). Sin red. Datos inventados.
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  useRouter: () => ({ replace: vi.fn() }),
}));

import { destinoTrasEntrar } from "./destino";
import { PaginaCrearCuenta, PaginaEntrar, PaginaInvitacion, PaginaOlvide, PaginaRestablecer, PaginaVerificar } from "./paginas";
import Acceso from "../rutas/acceso";
import CrearCuenta from "../rutas/crear-cuenta";
import Entrar from "../rutas/entrar";

const nicho = { productName: "Producto Prueba", hrefInicio: "/inicio-prueba" };
// Los módulos de ruta se llaman con los valores del nicho; el tipo de sus props lo fija la spec.
const acceso = Acceso as unknown as (p: Record<string, unknown>) => Promise<{ type: unknown; props: Record<string, unknown> }>;
const entrar = Entrar as unknown as (p: Record<string, unknown>) => Promise<{ type: unknown; props: Record<string, unknown> }>;
const crear = CrearCuenta as unknown as (p: Record<string, unknown>) => Promise<{ type: unknown; props: Record<string, unknown> }>;

describe("RF-36 · rutas de acceso", () => {
  it("C11 · destino tras entrar", () => {
    const inicio = "/inicio-prueba";
    expect(destinoTrasEntrar("/configuracion/plan?pago=confirmando", inicio)).toBe("/configuracion/plan?pago=confirmando");
    expect(destinoTrasEntrar("/bienvenida", inicio)).toBe("/bienvenida");
    for (const v of [undefined, "", "configuracion/plan", "https://otro.test/x", "//otro.test/x", "/\\otro.test", "javascript:alert(1)"]) {
      expect(destinoTrasEntrar(v as never, inicio), String(v)).toBe(inicio);
    }
  });

  it("C32 · /acceso/* elige su pantalla", async () => {
    const llamar = (ruta: string[], sp: Record<string, string> = { t: "tok-ok" }) =>
      acceso({ ...nicho, params: Promise.resolve({ ruta }), searchParams: Promise.resolve(sp) });

    const v = await llamar(["verificar"]);
    expect(v.type).toBe(PaginaVerificar);
    expect(v.props.token).toBe("tok-ok");
    expect(v.props.productName).toBe("Producto Prueba");
    expect(v.props.hrefInicio).toBe("/inicio-prueba");
    expect((await llamar(["olvide"])).type).toBe(PaginaOlvide);
    const r = await llamar(["restablecer"]);
    expect(r.type).toBe(PaginaRestablecer);
    expect(r.props.token).toBe("tok-ok");
    const i = await llamar(["invitacion"]);
    expect(i.type).toBe(PaginaInvitacion);
    expect(i.props.token).toBe("tok-ok");
    expect((await llamar(["verificar"], {})).props.token).toBe("");
    await expect(llamar(["otra"])).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(llamar(["verificar", "x"])).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("C33 · entrar y crear cuenta reciben los valores del nicho", async () => {
    const marca = { ...nicho, lineasAcceso: ["Línea uno"], correoSoporte: "soporte@prueba.test" };
    const a = await entrar({ ...marca, searchParams: Promise.resolve({ volver: "/bienvenida" }) });
    expect(a.type).toBe(PaginaEntrar);
    expect(a.props.volver).toBe("/bienvenida");
    expect(a.props.productName).toBe("Producto Prueba");
    expect(a.props.hrefInicio).toBe("/inicio-prueba");
    expect(a.props.lineasAcceso).toEqual(["Línea uno"]);
    expect(a.props.correoSoporte).toBe("soporte@prueba.test");

    const b = await entrar({ ...marca, searchParams: Promise.resolve({ volver: ["/a", "/b"] }) });
    expect(b.type).toBe(PaginaEntrar);
    expect(b.props.volver).toBeUndefined();

    const c = await crear({ ...marca, searchParams: Promise.resolve({}) });
    expect(c.type).toBe(PaginaCrearCuenta);
    expect(c.props.productName).toBe("Producto Prueba");
    expect(c.props.hrefInicio).toBe("/inicio-prueba");
    expect(c.props.lineasAcceso).toEqual(["Línea uno"]);
    expect(c.props.correoSoporte).toBe("soporte@prueba.test");
  });
});

describe("RF-52 · cierre por inactividad", () => {
  it("C12 · entrar recibe el motivo", async () => {
    const a = await entrar({ ...nicho, searchParams: Promise.resolve({ volver: "/operaciones/abc", motivo: "inactividad" }) });
    expect(a.type).toBe(PaginaEntrar);
    expect(a.props.motivo).toBe("inactividad");
    expect(a.props.volver).toBe("/operaciones/abc");

    const b = await entrar({ ...nicho, searchParams: Promise.resolve({ motivo: ["a", "b"] }) });
    expect(b.type).toBe(PaginaEntrar);
    expect(b.props.motivo).toBeUndefined();
  });
});
