/**
 * Libro Excel de una lista (#66 RF-74): una hoja con una fila de encabezados y una fila por registro, todo como texto.
 * Protegido contra fórmulas: ninguna celda se escribe como fórmula y un texto que empieza con `=`, `+`, `-`, `@`,
 * tabulación o retorno de carro lleva un apóstrofo delante, también en los encabezados. Sin términos de un rubro: las
 * columnas las pone quien llama (el pack).
 */

/** Tipo de un `.xlsx` */
export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** Los caracteres con que una planilla interpreta un texto como fórmula */
const INICIO_FORMULA = /^[=+\-@\t\r]/;

/** El texto de una celda sin que se pueda interpretar como fórmula */
export function sinFormula(texto: string): string {
  return INICIO_FORMULA.test(texto) ? `'${texto}` : texto;
}

/** Nombre de hoja válido para Excel: sin `[]:*?/\` y de hasta 31 caracteres; vacío, «Hoja» */
function nombreHoja(nombre: string): string {
  const limpio = nombre.replace(/[[\]:*?/\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 31);
  return limpio || "Hoja";
}

/** El `.xlsx` con la hoja `hoja`, los encabezados y las filas; una celda vacía queda sin valor */
export async function libroExcel(hoja: string, encabezados: string[], filas: string[][]): Promise<Buffer> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(nombreHoja(hoja));
  for (const fila of [encabezados, ...filas]) {
    ws.addRow(fila.map((v) => (v === "" ? null : sinFormula(String(v)))));
  }
  ws.getRow(1).font = { bold: true };
  return Buffer.from(await wb.xlsx.writeBuffer());
}
