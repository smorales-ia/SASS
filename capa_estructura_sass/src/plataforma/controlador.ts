/**
 * Controlador de la consola del operador (RF-41): usa el SDK del núcleo y traduce cada respuesta en un resultado que la
 * pantalla solo muestra. El núcleo decide y valida; aquí se limpian los espacios de lo escrito, se arma el cuerpo de cada
 * ruta, se elige el aviso de éxito y a dónde ir. Un 401 de una lectura o acción con sesión lleva a entrar (respuesta
 * RF-35 · P2); en entrar y en el alta un 401 es un error del formulario.
 */
import {
  ApiError,
  type AccionEmpresaPlataforma,
  type api as sdk,
  type CobroConsola,
  type Contacto,
  type DetalleEmpresa,
  type EnvioAvisoPlataforma,
  type FiltroCobros,
  type FiltroEmpresas,
  type OperadorPlataforma,
  type Plan,
} from "@capabase/core/client";

import { mensajeDeError } from "../comun/use-accion";
import { BASE_PLATAFORMA, HREF_ENTRAR, idDePlan, type AccionEmpresa } from "./secciones";

/** Lo que el controlador necesita del SDK. */
export type SdkPlataforma = Pick<typeof sdk, "pack" | "plataforma">;

type Fallo = { ok: false; error: string; destino?: string };
export type Resultado<T = undefined> = { ok: true; aviso?: string; destino?: string; datos?: T } | Fallo;

/** El texto del 410 del núcleo: también se muestra cuando el enlace de alta llega sin token (S3). */
export const ENLACE_VENCIDO = "Este enlace venció o ya se usó. Pide un enlace nuevo.";

/** Lo que el formulario de un plan entrega: números como texto, tal como se escribieron. */
export interface BorradorPlan {
  id?: string;
  nombre: string;
  descripcion: string;
  precioMensual: string;
  trabajosMes: string;
  miembros: string;
  visible: boolean;
  orden: string;
  /** El id de la variante del plan en Lemon Squeezy, solo dígitos o vacío (RF-44) */
  idsProveedor?: { lemonsqueezy: string };
  /** El precio en dólares, solo para mostrar: punto y dos decimales o vacío (RF-44 · respuesta P3) */
  precioUsd?: string;
}

/** Los datos de una acción sobre una empresa, como los entrega su diálogo. */
export interface DatosAccion {
  motivo: string;
  planId?: string;
  dias?: string | number;
  monto?: string;
  fecha?: string;
  medio?: string;
  periodo?: string;
}

const RUTA: Record<Exclude<AccionEmpresa, "soporte">, { ruta: AccionEmpresaPlataforma; aviso: string }> = {
  suspender: { ruta: "suspend", aviso: "Cuenta suspendida." },
  reactivar: { ruta: "reactivate", aviso: "Cuenta reactivada." },
  cambiar_plan: { ruta: "change-plan", aviso: "Plan cambiado." },
  extender_prueba: { ruta: "extend-trial", aviso: "Prueba extendida." },
  pago_manual: { ruta: "payments", aviso: "Pago registrado." },
  sincronizar: { ruta: "sync", aviso: "Sincronización terminada." },
};

/** El cuerpo de cada ruta: el motivo sin espacios a los lados y solo los campos que esa ruta lee. */
function cuerpoDe(accion: Exclude<AccionEmpresa, "soporte">, d: DatosAccion): Record<string, unknown> & { motivo: string } {
  const motivo = d.motivo.trim();
  switch (accion) {
    case "cambiar_plan":
      return { planId: d.planId ?? "", motivo };
    case "extender_prueba":
      return { dias: typeof d.dias === "number" ? d.dias : Number.parseInt(String(d.dias ?? ""), 10), motivo };
    case "pago_manual":
      return { monto: d.monto ?? "", fecha: d.fecha ?? "", medio: d.medio ?? "", periodo: d.periodo ?? "", motivo };
    default:
      return { motivo };
  }
}

const entero = (texto: string) => Number.parseInt(texto.trim(), 10);

export function crearControlador(api: SdkPlataforma, opciones: { hrefInicio: string }) {
  const p = api.plataforma;

  /** Error de una ruta con sesión: con 401, además, ir a entrar. */
  const fallo = (e: unknown): Fallo =>
    e instanceof ApiError && e.status === 401 ? { ok: false, error: e.message, destino: HREF_ENTRAR } : { ok: false, error: mensajeDeError(e) };
  /** Error de un formulario sin sesión (entrar, alta): se muestra tal cual, sin cambiar de pantalla. */
  const falloFormulario = (e: unknown): Fallo => ({ ok: false, error: mensajeDeError(e) });

  async function leer<T>(lectura: () => Promise<T>): Promise<Resultado<T>> {
    try {
      return { ok: true, datos: await lectura() };
    } catch (e) {
      return fallo(e);
    }
  }

  return {
    // ── entrar y alta (sin sesión) ──
    async entrar(d: { email: string; password: string }): Promise<Resultado<{ challenge: string }>> {
      try {
        const { challenge } = await p.login(d.email.trim(), d.password);
        return { ok: true, datos: { challenge } };
      } catch (e) {
        return falloFormulario(e);
      }
    },
    async verificar(challenge: string, codigo: string): Promise<Resultado> {
      try {
        await p.verifyCode(challenge, codigo.trim());
        return { ok: true, destino: BASE_PLATAFORMA };
      } catch (e) {
        return falloFormulario(e);
      }
    },
    async cargarAlta(token: string): Promise<Resultado<{ email: string; secret: string; otpauth: string }>> {
      if (!token) return { ok: false, error: ENLACE_VENCIDO };
      try {
        return { ok: true, datos: await p.setupInfo(token) };
      } catch (e) {
        return falloFormulario(e);
      }
    },
    async completarAlta(token: string, d: { nombre: string; password: string; codigo: string }): Promise<Resultado<string[]>> {
      try {
        const { backupCodes } = await p.completeSetup(token, { name: d.nombre.trim(), password: d.password, code: d.codigo.trim() });
        return { ok: true, datos: backupCodes };
      } catch (e) {
        return falloFormulario(e);
      }
    },

    // ── lecturas con sesión ──
    cargarOperador: () => leer(() => p.me()),
    cargarProducto: () => leer(async () => (await api.pack()).branding.productName),
    /** La unidad del cupo en plural, la del pack (RF-56); un pack sin ella deja «trabajos». */
    cargarUnidad: () => leer(async () => (await api.pack()).branding.jobNoun?.plural?.trim() || "trabajos"),
    cargarResumen: () => leer(() => p.summary()),
    cargarEmpresas: (filtro: FiltroEmpresas = {}) => leer(() => p.orgs(filtro)),
    cargarEmpresa: (id: string) => leer(() => p.org(id)),
    cargarPlanes: () => leer(() => p.plans()),
    cargarCobros: (filtro: FiltroCobros = {}) => leer(() => p.payments(filtro)),
    cargarAvisos: (filtro: { estado?: string } = {}) => leer(() => p.notifications(filtro)),
    cargarBitacora: () => leer(() => p.audit()),
    cargarOperadores: () => leer(() => p.operators()),
    /** Mensajes de la página de contacto (RF-54), del más nuevo al más viejo */
    cargarContactos: () => leer<Contacto[]>(() => p.contacts()),

    // ── acciones ──
    /** Una acción de RF-16 sobre una empresa; si sale bien, vuelve a leer el detalle. */
    async accionEmpresa(id: string, accion: Exclude<AccionEmpresa, "soporte">, d: DatosAccion): Promise<Resultado<DetalleEmpresa>> {
      const { ruta, aviso } = RUTA[accion];
      try {
        await p.orgAction(id, ruta, cuerpoDe(accion, d));
      } catch (e) {
        return fallo(e);
      }
      const detalle = await leer(() => p.org(id));
      return detalle.ok ? { ok: true, aviso, datos: detalle.datos } : { ok: true, aviso };
    },
    /** #67 RF-80: habilita o deshabilita el trabajo nocturno con motivo; si sale bien, vuelve a leer el detalle. Sin aviso: la Spec no trae su texto. */
    async trabajoNocturno(id: string, habilitado: boolean, motivo: string): Promise<Resultado<DetalleEmpresa>> {
      try {
        await p.nightWork(id, habilitado, motivo.trim());
      } catch (e) {
        return fallo(e);
      }
      const detalle = await leer(() => p.org(id));
      return detalle.ok ? { ok: true, datos: detalle.datos } : { ok: true };
    },
    /** Entrar como soporte (RF-17): la sesión queda como cookie de usuario y se va al inicio del nicho. */
    async entrarComoSoporte(id: string, motivo: string): Promise<Resultado> {
      try {
        await p.impersonate(id, motivo.trim());
        return { ok: true, aviso: "Modo soporte activo por 30 minutos.", destino: opciones.hrefInicio };
      } catch (e) {
        return fallo(e);
      }
    },
    async salir(): Promise<Resultado> {
      try {
        await p.logout();
        return { ok: true, destino: HREF_ENTRAR };
      } catch (e) {
        return falloFormulario(e);
      }
    },
    /** Crea un plan (con el id que sale de su nombre) o edita uno existente; después vuelve a leer los planes. */
    async guardarPlan(b: BorradorPlan): Promise<Resultado<Plan[]>> {
      const campos = {
        nombre: b.nombre.trim(),
        descripcion: b.descripcion.trim(),
        precioMensual: b.precioMensual.trim(),
        limites: { trabajosMes: entero(b.trabajosMes), miembros: entero(b.miembros) },
        visible: b.visible,
        orden: entero(b.orden),
        // la variante y el precio en dólares, si el formulario los trae (RF-44)
        ...(b.idsProveedor ? { idsProveedor: { lemonsqueezy: b.idsProveedor.lemonsqueezy.trim() } } : {}),
        ...(b.precioUsd !== undefined ? { precioUsd: b.precioUsd.trim() } : {}),
      };
      try {
        if (b.id) await p.updatePlan(b.id, campos);
        else await p.createPlan({ id: idDePlan(campos.nombre), ...campos });
      } catch (e) {
        return fallo(e);
      }
      const planes = await leer(() => p.plans());
      return { ok: true, aviso: "Plan guardado.", ...(planes.ok ? { datos: planes.datos } : {}) };
    },
    async registrarFactura(id: string, folio: string, archivo: File, filtro: FiltroCobros = {}): Promise<Resultado<CobroConsola[]>> {
      try {
        await p.uploadInvoice(id, folio.trim(), archivo);
      } catch (e) {
        return fallo(e);
      }
      const cobros = await leer(() => p.payments(filtro));
      return { ok: true, aviso: "Factura registrada.", ...(cobros.ok ? { datos: cobros.datos } : {}) };
    },
    async anularCobro(id: string, motivo: string, filtro: FiltroCobros = {}): Promise<Resultado<CobroConsola[]>> {
      try {
        await p.voidPayment(id, motivo.trim());
      } catch (e) {
        return fallo(e);
      }
      const cobros = await leer(() => p.payments(filtro));
      return { ok: true, aviso: "Cobro anulado.", ...(cobros.ok ? { datos: cobros.datos } : {}) };
    },
    async reintentarAviso(envio: { id: string; empresa: string }, filtro: { estado?: string } = {}): Promise<Resultado<EnvioAvisoPlataforma[]>> {
      try {
        await p.retryNotification(envio.id);
      } catch (e) {
        return fallo(e);
      }
      const avisos = await leer(() => p.notifications(filtro));
      return { ok: true, aviso: `Reintento en cola para ${envio.empresa}.`, ...(avisos.ok ? { datos: avisos.datos } : {}) };
    },
    /** Invita por correo; `datos.enlace` solo si el núcleo lo devuelve (proveedor de correo `consola`). */
    async invitarOperador(email: string): Promise<Resultado<{ operadores?: OperadorPlataforma[]; enlace?: string }>> {
      let enlace: string | undefined;
      try {
        enlace = (await p.inviteOperator(email.trim())).enlace;
      } catch (e) {
        return fallo(e);
      }
      const operadores = await leer(() => p.operators());
      return {
        ok: true,
        aviso: "Invitación enviada.",
        datos: { ...(operadores.ok ? { operadores: operadores.datos } : {}), ...(enlace ? { enlace } : {}) },
      };
    },
    async desactivarOperador(id: string): Promise<Resultado<OperadorPlataforma[]>> {
      try {
        await p.deactivateOperator(id);
      } catch (e) {
        return fallo(e);
      }
      const operadores = await leer(() => p.operators());
      return { ok: true, aviso: "Operador desactivado.", ...(operadores.ok ? { datos: operadores.datos } : {}) };
    },
    /** Marca un mensaje de contacto como respondido (RF-54) y vuelve a leer la lista */
    async marcarContactoRespondido(id: string): Promise<Resultado<Contacto[]>> {
      try {
        await p.markContactAnswered(id);
      } catch (e) {
        return fallo(e);
      }
      const contactos = await leer(() => p.contacts());
      return { ok: true, aviso: "Mensaje marcado como respondido.", ...(contactos.ok ? { datos: contactos.datos } : {}) };
    },
  };
}

export type ControladorPlataforma = ReturnType<typeof crearControlador>;
