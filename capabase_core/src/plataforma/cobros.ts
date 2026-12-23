/**
 * Cobros desde la consola del operador (Spec RF-16 · RN-05 · RN-09). Registra un pago manual en los `cobros` de una
 * empresa, lista los de todas (también los de una empresa dada de baja, con `empresa: ""`), anula un cobro manual y guarda
 * el PDF y el folio de su factura. Los cobros de una empresa se abren solo por `paraEmpresa`; la lectura entre empresas
 * es la de `datos/cobros-plataforma.ts`. Un cobro nunca se borra por una ruta: se anula. Montos como texto canónico,
 * comparados como texto, nunca convertidos a número.
 */
import { netoEIva } from "../cobro/iva";
import type { Store } from "../store/store";
import { type FileStorage, joinRel } from "../storage/storage";
import type { Cobro, Org } from "../types";
import { HttpError, newId, textoTope } from "../util/misc";
import { cobroPorId, cobrosDeTodas } from "../datos/cobros-plataforma";
import { type BitacoraPlataforma, exigirMotivo } from "./bitacora";
import type { OperadorPublico } from "./operadores";

/** CLP en texto canónico sin decimales ni separadores (RN-05) */
const MONTO_CLP = /^[1-9][0-9]*$/;
const FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;
const PERIODO = /^\d{4}-(0[1-9]|1[0-2])$/;
const COBRO_NO_EXISTE = "El cobro no existe";

/** `true` si `AAAA-MM-DD` es un día que existe en el calendario */
function fechaValida(t: string): boolean {
  const m = FECHA.exec(t);
  if (!m) return false;
  const d = new Date(`${t}T00:00:00.000Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === t;
}

const texto = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** Un ítem de `GET plataforma/payments`: el cobro con el nombre de su empresa (`""` si ya no existe) */
export type CobroConsola = Cobro & { empresa: string };

export interface OpcionesCobros {
  store: Store;
  storage: FileStorage;
  bitacora: BitacoraPlataforma;
  /** Tope de un archivo, el mismo del motor para las fuentes de un trabajo */
  maxFileBytes: number;
}

export class CobrosPlataforma {
  constructor(private o: OpcionesCobros) {}

  /** Una factura de más de `maxFileBytes` → 400 con el texto del motor; la ruta lo mira con el tamaño antes de leer el archivo */
  exigirTamanoFactura(bytes: number): void {
    const max = this.o.maxFileBytes;
    if (bytes > max) throw new HttpError(400, textoTope(max));
  }

  private col(orgId: string) {
    return this.o.store.paraEmpresa(orgId).collection<Cobro>("cobros");
  }

  /** Los cobros de una empresa, de `fecha` más nueva a más vieja */
  async deEmpresa(orgId: string): Promise<Cobro[]> {
    return (await this.col(orgId).find()).sort((a, b) => b.fecha.localeCompare(a.fecha));
  }

  /**
   * Pago manual `{ monto, fecha, medio, periodo }` de una empresa que ya se comprobó: un cobro `pagado` de proveedor
   * `manual`, registrado por el operador. Un campo inválido → 400 sin escribir. La suscripción la cambia después la acción
   * de la consola, que aplica este cobro como pago confirmado (`cobro/aplicar.ts`, RF-20).
   */
  async registrarPago(op: Pick<OperadorPublico, "id">, orgId: string, input: Record<string, unknown>): Promise<Cobro> {
    const monto = typeof input.monto === "string" ? input.monto : "";
    if (!MONTO_CLP.test(monto)) throw new HttpError(400, "El monto es un número entero de pesos, sin puntos ni decimales");
    const fecha = typeof input.fecha === "string" ? input.fecha : "";
    if (!fechaValida(fecha)) throw new HttpError(400, "La fecha va como AAAA-MM-DD");
    const periodo = typeof input.periodo === "string" ? input.periodo : "";
    if (!PERIODO.test(periodo)) throw new HttpError(400, "El período va como AAAA-MM");
    const medio = texto(input.medio).slice(0, 120);
    if (!medio) throw new HttpError(400, "Indica el medio de pago");
    // neto e IVA desglosados del total pagado con la tasa vigente (RF-57 · respuesta P1)
    const cobro: Cobro = { id: newId("cob_"), orgId, monto, ...netoEIva(monto), moneda: "CLP", estado: "pagado", proveedor: "manual", fecha, periodo, medio, registradoPor: op.id };
    return this.col(orgId).insert(cobro);
  }

  /** `GET plataforma/payments`: los cobros de todas las empresas, con filtros `estado` y `periodo`, del más nuevo al más viejo */
  async listar(filtro: { estado?: string; periodo?: string } = {}): Promise<CobroConsola[]> {
    const nombres = new Map((await this.o.store.collection<Org>("orgs").find()).map((o) => [o.id, o.name]));
    return (await cobrosDeTodas(this.o.store))
      .filter((c) => (!filtro.estado || c.estado === filtro.estado) && (!filtro.periodo || c.periodo === filtro.periodo))
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
      .map((c) => ({ ...c, empresa: nombres.get(c.orgId) ?? "" }));
  }

  /**
   * `PATCH plataforma/payments/:id { estado: "anulado", motivo }`: anula un cobro manual y deja las dos bitácoras. Sin
   * motivo u otro `estado` → 400; inexistente → 404; de otro proveedor o ya anulado → 409.
   */
  async anular(op: Pick<OperadorPublico, "id" | "nombre">, id: string, input: Record<string, unknown>): Promise<Cobro> {
    const motivo = exigirMotivo(input.motivo);
    if (input.estado !== "anulado") throw new HttpError(400, "Un cobro solo se puede anular");
    const cobro = await cobroPorId(this.o.store, id);
    if (!cobro) throw new HttpError(404, COBRO_NO_EXISTE);
    const anulado = await this.col(cobro.orgId).update(cobro.id, (x) => {
      if (x.proveedor !== "manual") throw new HttpError(409, "Solo se anula un cobro registrado a mano");
      if (x.estado === "anulado") throw new HttpError(409, "El cobro ya está anulado");
      x.estado = "anulado";
    });
    await this.o.bitacora.anotar(op, { accion: "anular-cobro", orgId: cobro.orgId, motivo, detalle: `cobro ${cobro.id}` });
    await this.o.bitacora.anotarEnEmpresa(cobro.orgId, op, "cobro anulado", motivo, `${cobro.monto} CLP, período ${cobro.periodo ?? "______"}`);
    return anulado;
  }

  /**
   * `PUT plataforma/payments/:id/invoice`: guarda el PDF de la factura en el almacenamiento (fuera de la carpeta de la
   * empresa: el cobro sobrevive a la baja) y `factura { folio, archivo }` en el cobro. Sin folio, más grande que el tope o
   * no PDF → 400, sin guardar nada.
   */
  async guardarFactura(op: Pick<OperadorPublico, "id">, id: string, folioIn: unknown, data: Buffer | null): Promise<Cobro> {
    const folio = texto(folioIn).slice(0, 60);
    if (!folio) throw new HttpError(400, "Indica el folio de la factura");
    if (data) this.exigirTamanoFactura(data.length);
    if (!data || data.subarray(0, 5).toString("latin1") !== "%PDF-") throw new HttpError(400, "La factura debe ser un PDF");
    const cobro = await cobroPorId(this.o.store, id);
    if (!cobro) throw new HttpError(404, COBRO_NO_EXISTE);
    const archivo = joinRel("plataforma", "facturas", `${cobro.id}.pdf`);
    await this.o.storage.put(archivo, data);
    const guardado = await this.col(cobro.orgId).update(cobro.id, (x) => void (x.factura = { folio, archivo }));
    await this.o.bitacora.anotar(op, { accion: "factura", orgId: cobro.orgId, detalle: `cobro ${cobro.id}` });
    return guardado;
  }
}
