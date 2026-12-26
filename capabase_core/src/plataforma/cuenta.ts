/**
 * `GET account` (Spec RF-11): el estado de la cuenta de la empresa de la sesión, para cualquier rol. Entrega el estado
 * (y su motivo si está suspendida), el plan, el período, los días de prueba restantes, el uso del mes y de miembros
 * (contados como RF-12, `plataforma/limites.ts`), los límites del plan, la cancelación pendiente y el plan próximo
 * (RF-24 · respuesta RF-24 · P5), si puede volver a contratar tras la cancelación de la pasarela (#65 RF-23) y las franjas que la interfaz muestra (la de cuota desde el 80 %, RF-40; con una
 * sesión de soporte, además la franja `soporte` de RF-17, `plataforma/soporte.ts`). Solo lee:
 * no cambia el estado de la suscripción (una prueba vencida sigue en prueba con 0 días hasta que otra tarea la cierre).
 */
import { proveedorDe } from "../cobro/cambios";
import type { ProveedorCobro } from "../cobro/proveedor";
import type { Store } from "../store/store";
import type { Cuenta, Franja, Session } from "../types";
import { formatMonthLong, formatNumber, santiagoMonth } from "../util/chile";
import { miembrosDe, trabajosDelMes } from "./limites";
import { planParaEmpresa, planPorId } from "./planes";
import { CUENTA_SUSPENDIDA } from "./solo-lectura";
import { franjaSoporte } from "./soporte";
import { puedeVolverAContratar, type Suscripciones } from "./suscripciones";

const DIA_MS = 86_400_000;
const PANTALLA_PLAN = "/configuracion/plan";

export interface DepsCuenta {
  store: Store;
  suscripciones: Pick<Suscripciones, "deEmpresa">;
  /** La unidad del cupo en plural (`unidadCupo(pack)`, RF-56); sin ella, «trabajos» */
  unidad?: string;
  /**
   * El cobro del motor: con él, la cuenta dice si su adaptador no deja reanudar (`sinReanudar`, RF-43 · P0) y, con una
   * pasarela en dólares elegida, el precio en dólares de los planes (RF-44)
   */
  cobro?: { readonly proveedor: ProveedorCobro };
}

export async function cuentaDe(deps: DepsCuenta, s: Pick<Session, "org" | "user" | "soporte">): Promise<Cuenta> {
  const orgId = s.org.id;
  const sus = await deps.suscripciones.deEmpresa(orgId);
  // sin el id de la variante; el precio en dólares solo con una pasarela en dólares elegida (RF-44 · respuesta P3)
  const usd = deps.cobro?.proveedor.moneda === "USD";
  const delCatalogo = await planPorId(deps.store, sus.planId);
  const plan = delCatalogo ? planParaEmpresa(delCatalogo, usd) : null;
  const cuenta: Cuenta = {
    estado: sus.estado,
    plan,
    periodoInicio: sus.periodoInicio,
    periodoFin: sus.periodoFin,
    uso: { trabajosMes: await trabajosDelMes(deps.store, orgId), miembros: await miembrosDe(deps.store, orgId) },
    limites: plan?.limites ?? null,
    franjas: [],
    cancelarAlFinal: !!sus.cancelarAlFinal,
  };
  const proximo = sus.planProximo ? await planPorId(deps.store, sus.planProximo) : undefined;
  if (proximo) cuenta.planProximo = planParaEmpresa(proximo, usd);
  if (sus.estado === "suspendida" && sus.suspendidaPor) cuenta.motivoSuspension = sus.suspendidaPor;
  // la misma regla con que `subscribe` deja volver a contratar tras la cancelación de la pasarela (#65 RF-23)
  if (puedeVolverAContratar(sus, new Date())) cuenta.volverAContratar = true;
  // el mismo adaptador al que `resume` llamaría: si declara que no reanuda, la pantalla no lo ofrece (RF-43 · P0)
  if (deps.cobro && proveedorDe(deps.cobro, sus)?.sinReanudar) cuenta.sinReanudar = true;
  if (sus.estado === "prueba") cuenta.pruebaDiasRestantes = Math.max(0, Math.ceil((Date.parse(sus.pruebaHasta) - Date.now()) / DIA_MS));

  const franjas: Franja[] = [];
  if (sus.estado === "prueba") franjas.push({ tipo: "prueba", texto: `Te quedan ${cuenta.pruebaDiasRestantes} días de prueba`, accion: { etiqueta: "Elegir plan", href: PANTALLA_PLAN } });
  if (sus.estado === "pago_pendiente") franjas.push({ tipo: "pago_pendiente", texto: "No pudimos cobrar tu plan", accion: { etiqueta: "Actualizar medio de pago", href: PANTALLA_PLAN } });
  if (sus.estado === "suspendida") franjas.push({ tipo: "suspendida", texto: CUENTA_SUSPENDIDA });
  const cuota = sus.estado === "suspendida" ? null : franjaCuota(cuenta.uso.trabajosMes, cuenta.limites, deps.unidad || "trabajos");
  if (cuota) franjas.push(cuota);
  if (s.user.correoVerificado === false) franjas.push({ tipo: "correo_sin_verificar", texto: "Confirma tu correo" });
  if (s.soporte) franjas.push(franjaSoporte(s.soporte));
  cuenta.franjas = franjas;
  return cuenta;
}

/**
 * Franja `cuota` (RF-40 · respuesta RF-40 · P1 · RF-56): desde el 80 % del límite de operaciones del mes avisa cuánto
 * lleva y, en el límite o sobre él (el mismo borde en que crear responde 402, `limites.ts`), que no podrá iniciar más
 * hasta el 1 del mes siguiente de Santiago. La unidad es la del pack, sin adjetivo con género («más {unidad}»). Sin
 * límites (plan fuera del catálogo) no hay franja. Números con punto de miles.
 */
function franjaCuota(usados: number, limites: Cuenta["limites"], unidad: string, ahora: Date = new Date()): Franja | null {
  if (!limites) return null;
  const limite = limites.trabajosMes;
  if (usados * 100 < limite * 80) return null;
  const mes = mesSiguiente(ahora);
  const texto =
    usados >= limite
      ? `Llegaste al límite de ${formatNumber(limite)} ${unidad} de este mes. Podrás iniciar más ${unidad} el 1 de ${mes} o al cambiar de plan.`
      : `Usaste ${formatNumber(usados)} de ${formatNumber(limite)} ${unidad} de este mes. Al llegar al límite no podrás iniciar más ${unidad} hasta el 1 de ${mes}.`;
  return { tipo: "cuota", texto, accion: { etiqueta: "Ver planes", href: PANTALLA_PLAN } };
}

/** Nombre en minúscula del mes que sigue al mes calendario de Santiago en curso («enero» en diciembre) */
function mesSiguiente(ahora: Date): string {
  const [anio, mes] = (santiagoMonth(ahora) ?? "").split("-").map(Number);
  const siguiente = mes === 12 ? `${anio + 1}-01` : `${anio}-${String(mes + 1).padStart(2, "0")}`;
  return formatMonthLong(siguiente).replace(/ de \d{4}$/, "");
}
