/**
 * Bitácoras de las acciones de los operadores (Spec RN-04 · RF-16 · RF-17). Es la única puerta a la colección global
 * `bitacora_plataforma`: cada acción de un operador deja un registro con su id, la acción, la empresa (si la hay), el
 * motivo y un `detalle` con ids, nunca correos ni nombres de personas de una empresa ni enlaces o tokens (respuestas
 * RF-16 · P1 y RF-14 · P3). La baja de una empresa no borra sus registros. Las acciones sobre una empresa anotan además
 * en la bitácora de esa empresa (`org_audit`, solo por `paraEmpresa`), con el nombre del operador como autor y el motivo
 * en el detalle, que es lo que ve su admin en `GET audit`.
 */
import type { Store } from "../store/store";
import type { AuditEvent, EntradaBitacoraPlataforma, OrgAuditEvent } from "../types";
import { HttpError, newId, nowIso } from "../util/misc";
import type { OperadorPublico } from "./operadores";

/** Texto del 400 cuando falta el motivo de una acción de operador (acciones de la consola y entrar como soporte) */
export const MOTIVO_OBLIGATORIO = "Escribe el motivo de la acción";
/** Largo máximo del motivo y del detalle guardados */
const LARGO_MAX = 500;

/** El motivo escrito, sin espacios a los lados; 400 si falta, no es texto o solo tiene espacios (RN-04) */
export function exigirMotivo(motivo: unknown): string {
  const m = typeof motivo === "string" ? motivo.trim() : "";
  if (!m) throw new HttpError(400, MOTIVO_OBLIGATORIO);
  return m.slice(0, LARGO_MAX);
}

/** Un registro de la bitácora de plataforma como lo entrega `GET plataforma/audit`: con el nombre del operador */
export type FilaBitacoraPlataforma = EntradaBitacoraPlataforma & { operador: string };

export interface OpcionesBitacora {
  store: Store;
  /** Los operadores (id y nombre), para poner el nombre en la lista; lo da `plataforma/operadores.ts` */
  operadores: () => Promise<Array<Pick<OperadorPublico, "id" | "nombre">>>;
}

export class BitacoraPlataforma {
  constructor(private o: OpcionesBitacora) {}

  private get col() {
    return this.o.store.collection<EntradaBitacoraPlataforma>("bitacora_plataforma");
  }

  /** Anota una acción de un operador; sin `orgId` es una acción de la plataforma (planes, operadores) */
  async anotar(op: Pick<OperadorPublico, "id">, e: { accion: string; orgId?: string; motivo?: string; detalle?: string }): Promise<EntradaBitacoraPlataforma> {
    const fila: EntradaBitacoraPlataforma = {
      id: newId("bpl_"),
      operadorId: op.id,
      accion: e.accion,
      ...(e.orgId ? { orgId: e.orgId } : {}),
      motivo: (e.motivo ?? "").slice(0, LARGO_MAX),
      detalle: (e.detalle ?? "").slice(0, LARGO_MAX),
      fecha: nowIso(),
    };
    return this.col.insert(fila);
  }

  /** Anota la acción en la bitácora de la empresa: el operador como autor y el motivo en el detalle (RN-04) */
  async anotarEnEmpresa(orgId: string, op: Pick<OperadorPublico, "nombre">, action: string, motivo: string, detalle?: string): Promise<void> {
    const ev: OrgAuditEvent = {
      id: newId("aud_"),
      orgId,
      at: nowIso(),
      by: `${op.nombre} (operador de la plataforma)`,
      action,
      detail: [detalle, `Motivo: ${motivo}`].filter(Boolean).join(". ").slice(0, LARGO_MAX),
    };
    await this.o.store.paraEmpresa(orgId).collection<OrgAuditEvent>("org_audit").insert(ev);
  }

  /** `GET plataforma/audit`: de la más reciente a la más antigua, con el nombre del operador */
  async listar(): Promise<FilaBitacoraPlataforma[]> {
    const nombres = new Map((await this.o.operadores()).map((x) => [x.id, x.nombre]));
    const filas = (await this.col.find()).map((f, i) => ({ f, i }));
    // Orden estable: ante el mismo instante, primero la que se anotó después
    filas.sort((a, b) => b.f.fecha.localeCompare(a.f.fecha) || b.i - a.i);
    return filas.map(({ f }) => ({ ...f, operador: nombres.get(f.operadorId) ?? "" }));
  }

  /** Los eventos de la bitácora de una empresa (`org_audit`), los `limite` más recientes primero */
  async deEmpresa(orgId: string, limite = 100): Promise<AuditEvent[]> {
    const eventos = (await this.o.store.paraEmpresa(orgId).collection<OrgAuditEvent>("org_audit").find()).map((e, i) => ({ e, i }));
    eventos.sort((a, b) => b.e.at.localeCompare(a.e.at) || b.i - a.i);
    return eventos.slice(0, limite).map(({ e }) => ({ at: e.at, by: e.by, action: e.action, ...(e.detail ? { detail: e.detail } : {}) }));
  }
}
