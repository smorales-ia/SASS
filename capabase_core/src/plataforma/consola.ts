/**
 * Consola del operador: lecturas de las empresas (Spec RF-15 · RN-01 · RN-05). El resumen de la plataforma, la lista de
 * empresas con búsqueda y filtros, y el detalle de una empresa. Solo lee: no escribe en ninguna colección, salvo la
 * suscripción que `plataforma/suscripciones.ts` le crea a una empresa que no la tenía (la misma regla que `GET account`).
 *
 * - Montos como texto canónico, sumados con `sumDecimals` (nunca convertidos a número).
 * - Ingreso mensual recurrente = precio mensual del plan de cada empresa `activa` cuyo plan tiene precio.
 * - Cobros del mes = cobros `pagado` con fecha en el mes en curso de America/Santiago, de todos los cobros guardados
 *   (también los de una empresa dada de baja: la baja los conserva). Una fecha `AAAA-MM-DD` cuenta en ese día; un instante
 *   ISO, en su día de Santiago.
 * - Cada moneda se suma aparte, nunca entre ellas (RF-44 · respuesta P0): una empresa que paga con Lemon Squeezy suma el
 *   `precioUsd` de su plan en `ingresoMensualUsd` y los cobros `USD` van a `cobrosMesUsd`. Sin ninguna de las dos cosas,
 *   el resumen no trae esas claves.
 * - El detalle entrega el perfil de facturación tal como se guardó, con país y nombre legal si los tiene (RF-44 · P2), y
 *   si la pasarela sigue cobrando sola (`cobroAutomatico`, #92 · S8).
 * - Cada dato de una empresa se lee por su módulo (`suscripciones`, `limites`, `avisos`, `cobros`, `bitacora`), todos
 *   por `paraEmpresa`; los cobros de todas las empresas, por el lector de `datos/cobros-plataforma.ts`.
 */
import type { Store } from "../store/store";
import type { Avisos } from "../avisos/avisos";
import type { DetalleEmpresa, EmpresaResumen, EstadoCuenta, EstadoRespaldo, Org, PerfilFacturacion, ResumenPlataforma, User } from "../types";
import { cobrosDeTodas } from "../datos/cobros-plataforma";
import { cobraEnUsd } from "../cobro/lemonsqueezy";
import { santiagoMonth, sumDecimals } from "../util/chile";
import { HttpError, normalizeText } from "../util/misc";
import type { BitacoraPlataforma } from "./bitacora";
import type { CobrosPlataforma } from "./cobros";
import { miembrosDe, trabajosDelMes } from "./limites";
import { conPrecioTotal, planPorId } from "./planes";
import { cobroAutomaticoActivo, type Suscripciones } from "./suscripciones";

const DIA_MS = 86_400_000;
const ALTAS_DIAS = 30;
const LIMITE_DETALLE = 100;
const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** Mes `AAAA-MM` de la fecha de un cobro: una fecha sin hora es ese día; un instante, su día en Santiago */
const mesDeCobro = (fecha: string) => (SOLO_FECHA.test(fecha) ? fecha.slice(0, 7) : santiagoMonth(fecha));

export interface OpcionesConsola {
  store: Store;
  suscripciones: Pick<Suscripciones, "deEmpresa">;
  avisos: Pick<Avisos, "paraConsola">;
  cobros: Pick<CobrosPlataforma, "deEmpresa">;
  bitacora: Pick<BitacoraPlataforma, "deEmpresa">;
  /** El estado del respaldo diario (RF-49, `tareas/respaldo.ts`); sin él, el resumen no trae `respaldo` */
  respaldo?: (ahora: Date) => Promise<EstadoRespaldo>;
}

export class Consola {
  constructor(private o: OpcionesConsola) {}

  private orgs(): Promise<Org[]> {
    return this.o.store.collection<Org>("orgs").find();
  }

  private personas(orgId: string): Promise<User[]> {
    return this.o.store.collection<User>("users").find({ orgId });
  }

  /** `GET plataforma/summary` */
  async resumen(ahora: Date = new Date()): Promise<ResumenPlataforma> {
    const porEstado: Record<EstadoCuenta, number> = { prueba: 0, activa: 0, pago_pendiente: 0, suspendida: 0 };
    const desde = ahora.getTime() - ALTAS_DIAS * DIA_MS;
    let altas30 = 0;
    const precios: string[] = [];
    const preciosUsd: string[] = [];
    let conUsd = false;
    for (const org of await this.orgs()) {
      const sus = await this.o.suscripciones.deEmpresa(org.id);
      porEstado[sus.estado] += 1;
      if (Date.parse(org.createdAt) >= desde) altas30 += 1;
      if (sus.estado === "activa") {
        const plan = await planPorId(this.o.store, sus.planId);
        // una empresa que paga en dólares suma su precio en dólares, aparte (RF-44 · respuesta P0)
        if (cobraEnUsd(sus.proveedor)) {
          conUsd = true;
          if (plan?.precioUsd) preciosUsd.push(plan.precioUsd);
        } else if (plan?.precioMensual) precios.push(plan.precioMensual);
      }
    }
    const mes = santiagoMonth(ahora);
    const delMes = (await cobrosDeTodas(this.o.store)).filter((c) => c.estado === "pagado" && mesDeCobro(c.fecha) === mes);
    const cobrados = delMes.filter((c) => c.moneda !== "USD").map((c) => c.monto);
    const cobradosUsd = delMes.filter((c) => c.moneda === "USD").map((c) => c.monto);
    const resumen: ResumenPlataforma = { porEstado, altas30, ingresoMensual: sumDecimals(precios), cobrosMes: sumDecimals(cobrados) };
    // sin empresas ni cobros en dólares, el resumen sale como antes
    if (conUsd || cobradosUsd.length) {
      resumen.ingresoMensualUsd = sumDecimals(preciosUsd);
      resumen.cobrosMesUsd = sumDecimals(cobradosUsd);
    }
    if (this.o.respaldo) {
      // un almacenamiento caído no tumba el resumen: sin `respaldo`, la pantalla no dibuja la fila (nunca «Sin respaldos» falso)
      try {
        resumen.respaldo = await this.o.respaldo(ahora);
      } catch (e) {
        console.error(`[capabase] resumen: no se pudo leer el estado del respaldo: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    return resumen;
  }

  /** `GET plataforma/orgs`: búsqueda en el nombre (sin mayúsculas ni tildes) y filtros por estado y plan, de la más nueva a la más vieja */
  async empresas(filtro: { q?: string; estado?: string; plan?: string } = {}): Promise<EmpresaResumen[]> {
    const q = filtro.q ? normalizeText(filtro.q) : "";
    const items: EmpresaResumen[] = [];
    for (const org of await this.orgs()) {
      if (q && !normalizeText(org.name).includes(q)) continue;
      const sus = await this.o.suscripciones.deEmpresa(org.id);
      if (filtro.estado && sus.estado !== filtro.estado) continue;
      if (filtro.plan && sus.planId !== filtro.plan) continue;
      const plan = await planPorId(this.o.store, sus.planId);
      const ultimo = ultimoIngreso(await this.personas(org.id));
      items.push({
        id: org.id,
        nombre: org.name,
        plan: plan?.nombre ?? sus.planId,
        estado: sus.estado,
        trabajosMes: await trabajosDelMes(this.o.store, org.id),
        limiteTrabajos: plan?.limites.trabajosMes ?? null,
        miembros: await miembrosDe(this.o.store, org.id),
        ...(ultimo ? { ultimoIngreso: ultimo } : {}),
        alta: org.createdAt,
      });
    }
    return items.sort((a, b) => b.alta.localeCompare(a.alta));
  }

  /** `GET plataforma/orgs/:id`; una empresa que no existe (o dada de baja) → 404 */
  async detalle(orgId: string): Promise<DetalleEmpresa> {
    const org = await this.o.store.collection<Org>("orgs").get(orgId);
    if (!org) throw new HttpError(404, "La organización no existe");
    const sus = await this.o.suscripciones.deEmpresa(org.id);
    const vigente = await planPorId(this.o.store, sus.planId);
    // con el IVA y el total de su precio (RF-57 · respuesta P2): la consola propone el total al registrar un pago manual
    const plan = vigente ? conPrecioTotal(vigente) : null;
    const personas = (await this.personas(org.id)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const perfil = (org as Org & { perfilFacturacion?: PerfilFacturacion }).perfilFacturacion;
    return {
      empresa: { id: org.id, nombre: org.name, alta: org.createdAt },
      suscripcion: sus,
      plan,
      perfilFacturacion: perfil ?? null,
      uso: { trabajosMes: await trabajosDelMes(this.o.store, org.id), miembros: await miembrosDe(this.o.store, org.id) },
      limites: plan?.limites ?? null,
      // sin datos sensibles: nunca la huella de la contraseña ni otro campo de la persona
      miembros: personas.map((u) => ({ id: u.id, nombre: u.name, email: u.email, rol: u.role, ...(u.lastLoginAt ? { ultimoIngreso: u.lastLoginAt } : {}) })),
      cobros: await this.o.cobros.deEmpresa(org.id),
      avisos: await this.o.avisos.paraConsola(org.id, LIMITE_DETALLE),
      bitacora: await this.o.bitacora.deEmpresa(org.id, LIMITE_DETALLE),
      // #67 RF-80: lo cambia solo el operador, con motivo
      trabajoNocturno: org.trabajoNocturno?.habilitado === true,
      // #92 · S8: la regla es del núcleo; la pantalla solo avisa
      cobroAutomatico: cobroAutomaticoActivo(sus),
    };
  }
}

/** El último ingreso más reciente de las personas de una empresa; `undefined` si nadie entró */
function ultimoIngreso(personas: User[]): string | undefined {
  let ultimo: string | undefined;
  for (const u of personas) if (u.lastLoginAt && (!ultimo || u.lastLoginAt > ultimo)) ultimo = u.lastLoginAt;
  return ultimo;
}
