/**
 * Acciones de la consola del operador (Spec RF-16 · RN-04): las 6 acciones sobre una empresa (suspender, reactivar,
 * cambiar plan, extender la prueba, registrar un pago manual y sincronizar), siempre con motivo y con su registro en la
 * bitácora de plataforma y en la de la empresa; y las acciones de la plataforma que dejan registro sin motivo: crear y
 * editar un plan y reintentar un aviso. Aparte, habilitar o deshabilitar el trabajo nocturno (#67 RF-80), también con
 * motivo y las dos bitácoras. El orden es siempre el mismo: motivo (400) → empresa (404) → datos de la acción
 * (400) → regla del estado (409) → cambio → bitácoras → avisos. Nada se escribe si algo falla antes del cambio.
 */
import type { Store } from "../store/store";
import type { Avisos } from "../avisos/avisos";
import type { EventoCobro } from "../cobro/proveedor";
import type { Cobro, Org, Plan, Suscripcion } from "../types";
import { HttpError } from "../util/misc";
import { type BitacoraPlataforma, exigirMotivo } from "./bitacora";
import type { CobrosPlataforma } from "./cobros";
import type { OperadorPublico } from "./operadores";
import { crearPlan, editarPlan, planPorId } from "./planes";
import type { Suscripciones } from "./suscripciones";

export type AccionEmpresa = "suspend" | "reactivate" | "change-plan" | "extend-trial" | "payments" | "sync";
export const ACCIONES_EMPRESA: readonly AccionEmpresa[] = ["suspend", "reactivate", "change-plan", "extend-trial", "payments", "sync"];

/** Pantalla del plan en la app: el `{enlace}` del aviso de cuenta suspendida (y de pago fallido, `cobro/morosidad.ts`) */
export const PANTALLA_PLAN = "/configuracion/plan";

/** `CAPABASE_APP_URL` (sin la barra final) más una ruta de la app; sin la variable, la ruta sola */
export const enlaceApp = (ruta: string) => `${(process.env.CAPABASE_APP_URL ?? "").trim().replace(/\/+$/, "")}${ruta}`;

type Operador = Pick<OperadorPublico, "id" | "nombre">;

export interface OpcionesAcciones {
  store: Store;
  suscripciones: Suscripciones;
  bitacora: BitacoraPlataforma;
  avisos: Pick<Avisos, "emitir" | "reintentarFallido">;
  cobros: CobrosPlataforma;
  /** El punto único que aplica los eventos de pago (`app.cobro.aplicar`, RF-18) */
  aplicarCobro: (proveedorId: string, eventos: EventoCobro[]) => Promise<unknown>;
  /**
   * Sincronizar una empresa con el proveedor elegido: la misma función de la tarea `cobros` (`sincronizarEmpresa` de
   * `cobro/morosidad.ts`, RF-23). `null` con cobro manual; si el proveedor falla, `HttpError(502)` sin cambios
   */
  sincronizarCobro: (sus: Suscripcion) => Promise<{ proveedor: string; nuevos: number } | null>;
  /** Quita las marcas «Para la noche» de las operaciones de la empresa (`noche/noche.ts`, #67 RF-80 · S4) */
  quitarMarcasNoche: (orgId: string) => Promise<void>;
}

export class AccionesConsola {
  constructor(private o: OpcionesAcciones) {}

  private async empresa(orgId: string): Promise<Org> {
    const org = await this.o.store.collection<Org>("orgs").get(orgId);
    if (!org) throw new HttpError(404, "La organización no existe");
    return org;
  }

  /** Una de las 6 acciones sobre una empresa. Devuelve la suscripción tras el cambio, o el cobro creado (`payments`) */
  async sobreEmpresa(op: Operador, orgId: string, accion: AccionEmpresa, input: Record<string, unknown>): Promise<Suscripcion | Cobro> {
    const motivo = exigirMotivo(input.motivo);
    const org = await this.empresa(orgId);
    const s = this.o.suscripciones;
    // `accion` (el nombre de la ruta) en la bitácora de plataforma; `enEmpresa`, el texto que ve el admin en `GET audit`
    const bitacoras = async (enEmpresa: string, detalle = "", detalleEmpresa?: string) => {
      const fila = await this.o.bitacora.anotar(op, { accion, orgId, motivo, detalle });
      await this.o.bitacora.anotarEnEmpresa(orgId, op, enEmpresa, motivo, detalleEmpresa);
      return fila;
    };

    switch (accion) {
      case "suspend": {
        const sus = await s.suspender(orgId, "operador");
        const fila = await bitacoras("cuenta suspendida");
        // el período del aviso es el registro de la acción: suspender otra vez más adelante vuelve a avisar
        await this.o.avisos.emitir("cuenta_suspendida", { orgId, periodo: fila.id, empresa: org.name, motivo, enlace: enlaceApp(PANTALLA_PLAN) });
        return sus;
      }
      case "reactivate": {
        const sus = await s.reactivar(orgId);
        const fila = await bitacoras("cuenta reactivada");
        await this.o.avisos.emitir("cuenta_reactivada", { orgId, periodo: fila.id, empresa: org.name });
        return sus;
      }
      case "change-plan": {
        const planId = typeof input.planId === "string" ? input.planId : "";
        const plan = planId ? await planPorId(this.o.store, planId) : undefined;
        if (!plan) throw new HttpError(400, "El plan no existe");
        const antes = (await s.deEmpresa(orgId)).planId;
        const sus = await s.cambiarPlan(orgId, plan.id);
        await bitacoras("plan cambiado", `plan ${antes} → ${plan.id}`, `${antes} → ${plan.id}`);
        return sus;
      }
      case "extend-trial": {
        const dias = input.dias;
        if (typeof dias !== "number" || !Number.isInteger(dias) || dias < 1) throw new HttpError(400, "Los días son un número entero de 1 o más");
        const sus = await s.extenderPrueba(orgId, dias);
        await bitacoras("prueba extendida", `${dias} días`, `${dias} días`);
        return sus;
      }
      case "payments": {
        const cobro = await this.o.cobros.registrarPago(op, orgId, input);
        await bitacoras("pago registrado", `cobro ${cobro.id}`, `${cobro.monto} CLP, período ${cobro.periodo}`);
        // el pago se aplica como pago confirmado del cobro manual, con el cobro ya creado (RF-20)
        const evento: EventoCobro = { tipo: "pago_confirmado", orgId, idExterno: cobro.id, monto: cobro.monto, moneda: "CLP", fecha: cobro.fecha, periodo: cobro.periodo ?? "" };
        await this.o.aplicarCobro("manual", [evento]);
        return cobro;
      }
      case "sync": {
        // Con cobro manual no hay proveedor que consultar: queda el registro y nada cambia (RN-09). Con una pasarela se
        // aplica lo que informa, con la suscripción en cualquier estado; si falla, 502 antes de las bitácoras (RF-23)
        const r = await this.o.sincronizarCobro(await s.deEmpresa(orgId));
        const detalle = r ? `${r.proveedor}: ${r.nuevos} eventos nuevos` : "cobro manual: sin cambios";
        await bitacoras("sincronización de cobro", detalle, detalle);
        return s.deEmpresa(orgId);
      }
    }
  }

  /**
   * `POST plataforma/orgs/:id/night-work` (#67 RF-80): habilita o deshabilita el trabajo nocturno de la empresa, con motivo y
   * su registro en las dos bitácoras, en el orden de las demás acciones. `habilitado` distinto de `true` deshabilita; al
   * deshabilitar se quitan las marcas «Para la noche» (S4). No cambia el plan ni crea un cobro
   */
  async trabajoNocturno(op: Operador, orgId: string, input: Record<string, unknown>): Promise<{ trabajoNocturno: boolean }> {
    const motivo = exigirMotivo(input.motivo);
    await this.empresa(orgId);
    const habilitado = input.habilitado === true;
    await this.o.store.collection<Org>("orgs").update(orgId, (o) => {
      o.trabajoNocturno = { habilitado, cambiadoEn: new Date().toISOString() };
    });
    if (!habilitado) await this.o.quitarMarcasNoche(orgId);
    const texto = habilitado ? "trabajo nocturno habilitado" : "trabajo nocturno deshabilitado";
    await this.o.bitacora.anotar(op, { accion: "night-work", orgId, motivo, detalle: habilitado ? "habilitado" : "deshabilitado" });
    await this.o.bitacora.anotarEnEmpresa(orgId, op, texto, motivo);
    return { trabajoNocturno: habilitado };
  }

  /** `POST plataforma/plans`, con su registro en la bitácora de plataforma (sin empresa) */
  async crearPlan(op: Operador, input: unknown): Promise<Plan> {
    const plan = await crearPlan(this.o.store, input);
    await this.o.bitacora.anotar(op, { accion: "crear-plan", detalle: `plan ${plan.id}` });
    return plan;
  }

  /** `PATCH plataforma/plans/:id`, con su registro en la bitácora de plataforma (sin empresa) */
  async editarPlan(op: Operador, id: string, input: unknown): Promise<Plan> {
    const plan = await editarPlan(this.o.store, id, input);
    await this.o.bitacora.anotar(op, { accion: "editar-plan", detalle: `plan ${plan.id}` });
    return plan;
  }

  /** `POST plataforma/notifications/:id/retry`, con su registro en la bitácora de plataforma (con la empresa) */
  async reintentarAviso(op: Operador, id: string): Promise<{ ok: true; estado: string }> {
    const r = await this.o.avisos.reintentarFallido(id);
    await this.o.bitacora.anotar(op, { accion: "reintentar-aviso", orgId: r.orgId, detalle: `aviso ${id}` });
    return { ok: true, estado: r.estado };
  }
}
