/**
 * Precio neto e IVA (Spec RF-57 · RN-05 · respuesta RF-57 · P1). `precioMensual` de un plan es un precio neto; al
 * proveedor de cobro se le pide el total (neto + `CAPABASE_IVA` %, 19 por omisión) redondeado al peso, y cada cobro guarda
 * su neto y su IVA, desglosados desde el total pagado con la tasa vigente. Es el único lugar que calcula el IVA: el
 * adaptador de la pasarela, `contratar`, el aplicador de pagos, el pago manual y la API usan estas funciones.
 *
 * Montos CLP en texto canónico (enteros de pesos, sin separadores). La aritmética es entera con `bigint`: ningún monto
 * pasa por punto flotante. Redondeo al peso: medio peso o más sube.
 */

/** La tasa cuando `CAPABASE_IVA` falta o no es válida */
const TASA_POR_OMISION = "19";
/** Una tasa válida: número canónico ≥ 0 con punto decimal («19», «10.5», «0») */
const TASA = /^(0|[1-9][0-9]*)(\.[0-9]+)?$/;
/** CLP en texto canónico: entero de pesos sin separadores */
const MONTO = /^[0-9]+$/;

/** Un monto con su neto, su IVA y su total, en texto canónico */
export interface MontoConIva {
  neto: string;
  iva: string;
  total: string;
}

/** La tasa vigente, leída de `CAPABASE_IVA` en cada llamada; vacía o inválida → «19», sin aviso */
export function tasaIva(): string {
  const v = (process.env.CAPABASE_IVA ?? "").trim();
  return TASA.test(v) ? v : TASA_POR_OMISION;
}

/** La tasa como fracción exacta `[numerador, denominador]` («10.5» → 105 / 10) */
function fraccionTasa(): [bigint, bigint] {
  const [entera, decimales = ""] = tasaIva().split(".");
  return [BigInt(entera + decimales), 10n ** BigInt(decimales.length)];
}

/** `a / b` redondeado al entero; medio o más sube (a ≥ 0, b > 0) */
const redondear = (a: bigint, b: bigint): bigint => (2n * a + b) / (2n * b);

function pesos(monto: string): bigint {
  if (!MONTO.test(monto ?? "")) throw new Error("El monto no es un entero de pesos en texto canónico");
  return BigInt(monto);
}

/** IVA y total desde un neto: IVA = neto × tasa / 100 redondeado al peso; total = neto + IVA */
export function conIva(neto: string): MontoConIva {
  const n = pesos(neto);
  const [num, den] = fraccionTasa();
  const iva = redondear(n * num, 100n * den);
  return { neto: n.toString(), iva: iva.toString(), total: (n + iva).toString() };
}

/** Neto e IVA desde un total: neto = total × 100 / (100 + tasa) redondeado al peso; IVA = total − neto */
export function desgloseDeTotal(total: string): MontoConIva {
  const t = pesos(total);
  const [num, den] = fraccionTasa();
  const neto = redondear(t * 100n * den, 100n * den + num);
  return { neto: neto.toString(), iva: (t - neto).toString(), total: t.toString() };
}

/**
 * IVA y total de un precio de plan para las respuestas de la API (no se guardan): `""` en los dos si el plan no tiene
 * precio o el precio no es un monto canónico
 */
export function precioConIva(precioMensual: string): { precioIva: string; precioTotal: string } {
  if (!MONTO.test(precioMensual ?? "")) return { precioIva: "", precioTotal: "" };
  const { iva, total } = conIva(precioMensual);
  return { precioIva: iva, precioTotal: total };
}

/** `neto` e `iva` de un cobro desde su total pagado; vacío si el monto no es un entero canónico (no se inventa) */
export function netoEIva(total: string): { neto?: string; iva?: string } {
  if (!MONTO.test(total ?? "")) return {};
  const { neto, iva } = desgloseDeTotal(total);
  return { neto, iva };
}
