/**
 * Genera documentos de ejemplo 100% ficticios (ningún dato real de clientes)
 * para demostraciones y pruebas: muestras/Operación de ejemplo/
 *
 *   node scripts/generar-muestras.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";

const DIR = new URL("../muestras/Operación de ejemplo/", import.meta.url);
mkdirSync(DIR, { recursive: true });

function dv(body) {
  let sum = 0, mul = 2;
  for (const d of String(body).split("").reverse()) {
    sum += Number(d) * mul;
    mul = mul === 7 ? 2 : mul + 1;
  }
  const r = 11 - (sum % 11);
  return r === 11 ? "0" : r === 10 ? "K" : String(r);
}
const rut = (body) => `${String(body).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}-${dv(body)}`;

export const MUESTRA = {
  comprador: { nombre: "CAMILA ANDREA ROJAS MUÑOZ", rut: rut(15678234), domicilio: "PASAJE LOS CANELOS 321", comuna: "RANCAGUA", profesion: "CONDUCTOR", estadoCivil: "SOLTERO", nacionalidad: "CHILENA" },
  mandatario: { nombre: "LUIS ALBERTO ROJAS MUÑOZ", rut: rut(16345987), domicilio: "CALLE LAS ACACIAS 45, MACHALÍ" },
  vendedor: { nombre: "INMOBILIARIA LOS AROMOS SPA", rut: rut(77123456) },
};

async function ode() {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("ODE");
  const rows = [
    ["SOLICITUD DE ESCRITURACIÓN — MUTUOS HIPOTECARIOS (EJEMPLO FICTICIO)"],
    ["ANTECEDENTES DE LA SOLICITUD"],
    ["N° Operación", "EJ-2026-0001"],
    ["I. ANTECEDENTES DEL NOTARIO"],
    ["Notario", "NOTARIO DE EJEMPLO"],
    ["II. ANTECEDENTES DEL CLIENTE"],
    ["Nombre", MUESTRA.comprador.nombre],
    ["RUT", MUESTRA.comprador.rut],
    ["Nacionalidad", MUESTRA.comprador.nacionalidad],
    ["Domicilio", MUESTRA.comprador.domicilio],
    ["Comuna", MUESTRA.comprador.comuna],
    ["Profesión o Actividad", MUESTRA.comprador.profesion],
    ["Estado Civil", MUESTRA.comprador.estadoCivil],
    ["Régimen Matrimonial", ""],
    ["III. PROPIEDAD"],
    ["Dirección Propiedad", "PASAJE LOS AROMOS 540"],
    ["Lote", "LOTE 55"],
    ["Tipo de Vivienda", "CASA"],
    ["Comuna Propiedad", "RANCAGUA"],
    ["Rol de Avalúo", "670-55"],
    ["Vendedor", MUESTRA.vendedor.nombre],
    ["RUT Vendedor", MUESTRA.vendedor.rut],
    ["IV. MANDATARIO"],
    ["Nombre Mandatario", MUESTRA.mandatario.nombre],
    ["RUT Mandatario", MUESTRA.mandatario.rut],
    ["Domicilio Mandatario", MUESTRA.mandatario.domicilio],
    ["V. CONDICIONES DE COMPRAVENTA"],
    ["Valor de compra", 2400],
    ["Ahorro", 100],
    ["Prestamo", 1650],
    ["Monto Subsidio", 650],
    ["Subsidio sin bonos", 250],
    ["Bono integración", 250],
    ["Bono captación", 150],
    ["Plazo", 360],
    ["Tasa", 0.063],
    ["CAE", 0.0644],
    ["Costo Total", 3726.06],
    ["Dividendo 1 al 359", 10.025664],
    ["Dividendo final", 10.030548],
    ["Fecha Primer Vencimiento", "MES SUBSIGUIENTE A LA FECHA DE ESCRITURA"],
    ["Programa de Subsidio", "RESOLUCION EXENTA 3155"],
    ["Nº Protocolización tabla", "21746-2025"],
    ["Banco Alzante", "BANCO DE EJEMPLO"],
    ["Monto a Asegurar", 1567.46],
  ];
  rows.forEach((r) => ws.addRow(r));
  ws.getColumn(1).width = 34;
  ws.getColumn(2).width = 48;
  writeFileSync(new URL("ODE ejemplo - Rojas Muñoz.xlsx", DIR), Buffer.from(await wb.xlsx.writeBuffer()));
}

function pdf(name, build) {
  return new Promise((resolve) => {
    const doc = new PDFDocument({ size: "LETTER", margin: 60 });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => {
      writeFileSync(new URL(name, DIR), Buffer.concat(chunks));
      resolve();
    });
    build(doc);
    doc.end();
  });
}

const line = (doc, text, opts = {}) => doc.font(opts.bold ? "Helvetica-Bold" : "Helvetica").fontSize(opts.size ?? 10.5).text(text, { lineGap: 3 });

await ode();
await pdf("Hoja resumen ejemplo - Rojas Muñoz.pdf", (d) => {
  line(d, "HOJA RESUMEN CRÉDITO HIPOTECARIO (DOCUMENTO DE EJEMPLO FICTICIO)", { bold: true, size: 13 });
  d.moveDown();
  line(d, `Titular: ${MUESTRA.comprador.nombre}`);
  line(d, `RUT Titular: ${MUESTRA.comprador.rut}`);
  line(d, "Fecha de emisión: 05-11-2026");
  d.moveDown();
  line(d, "I. PRODUCTO", { bold: true });
  line(d, "Monto Crédito: 1.650,00 UF");
  line(d, "Plazo del Crédito: 360 meses");
  line(d, "Tasa Anual: 6,30%");
  line(d, "CAE: 6,44%");
  line(d, "Costo Total del Crédito: 3.726,06 UF");
  line(d, "Dividendo sin seguros: 10,025664 UF");
  d.moveDown();
  line(d, "II. SEGUROS ASOCIADOS", { bold: true });
  line(d, "Desgravamen: 0,10032 UF mensuales");
  line(d, "Incendio y sismo: 0,25965 UF mensuales");
  d.moveDown();
  line(d, "Documento generado solo para pruebas. No corresponde a ninguna persona ni operación real.", { size: 8 });
});

await pdf("Resolución subsidio ejemplo - Rojas Muñoz.pdf", (d) => {
  line(d, "SERVICIO DE VIVIENDA Y URBANIZACIÓN (EJEMPLO FICTICIO)", { bold: true, size: 12 });
  line(d, "RESOLUCIÓN EXENTA N° 3155");
  line(d, "Fecha Resolución: 27-06-2025");
  line(d, "Región SERVIU: Libertador General Bernardo O'Higgins");
  d.moveDown();
  line(d, `VISTOS Y CONSIDERANDO: la postulación de ${MUESTRA.comprador.nombre}, RUT ${MUESTRA.comprador.rut}, al programa de subsidio habitacional.`);
  line(d, "RESUELVO: otórgase un subsidio de 650 Unidades de Fomento, compuesto por subsidio base de 250 UF, bono de integración social de 250 UF y bono de captación de 150 UF.");
  d.moveDown();
  line(d, "Documento generado solo para pruebas.", { size: 8 });
});

await pdf("Anexo 1 - Productos conexos ejemplo.pdf", (d) => {
  line(d, "ANEXO N° 1 — PRODUCTOS CONEXOS AL MUTUO (EJEMPLO FICTICIO)", { bold: true });
  line(d, `Deudor: ${MUESTRA.comprador.nombre}. Seguro de desgravamen: OBLIGATORIO. Seguro de incendio y sismo: OBLIGATORIO.`);
  line(d, "Este anexo se protocoliza junto al contrato de mutuo hipotecario endosable.");
});

// Borrador que devuelve la notaría, con UNA diferencia deliberada (monto del mutuo 1.605,00 en vez de 1.650,00)
await pdf("Borrador notaría con diferencia - Rojas Muñoz.pdf", (d) => {
  line(d, "BORRADOR DE ESCRITURA — NOTARÍA DE EJEMPLO", { bold: true, size: 12 });
  d.moveDown();
  line(
    d,
    `Comparecen: doña ${MUESTRA.comprador.nombre}, chilena, soltera, empleada, cédula nacional de identidad número ${MUESTRA.comprador.rut}; ${MUESTRA.vendedor.nombre}, rol único tributario número ${MUESTRA.vendedor.rut}. Rol de avalúo número 670-55.`,
  );
  line(d, "El precio de la compraventa es de 2.400,00 Unidades de Fomento, que se paga con 1.605,00 Unidades de Fomento del mutuo, 100,00 Unidades de Fomento de ahorro y 650,00 Unidades de Fomento de subsidio.");
  line(d, "Plazo: 360 meses. Tasa: 6,30 por ciento anual. Dividendo: 10,025664 Unidades de Fomento. Resolución Exenta número 3155.");
});

// Certificado del Conservador para el cierre del informe final: inscripciones inventadas, mismos datos de la operación.
// Formato «Rótulo: valor» con rótulos compuestos, porque un mismo certificado trae las cuatro inscripciones.
export const INSCRIPCIONES_CBR = {
  fechaEscritura: "12-11-2026",
  dominio: { fojas: "4521", numero: "3890", anio: "2026" },
  hipoteca: { fojas: "2210", numero: "1755", anio: "2026" },
  prohibicionAcreedor: { fojas: "1980", numero: "1602", anio: "2026" },
  prohibicionServiu: { fojas: "1981", numero: "1603", anio: "2026" },
};

await pdf("Inscripciones CBR ejemplo - Rojas Muñoz.pdf", (d) => {
  const i = INSCRIPCIONES_CBR;
  line(d, "CONSERVADOR DE BIENES RAÍCES DE RANCAGUA (EJEMPLO FICTICIO)", { bold: true, size: 12 });
  line(d, "CERTIFICADO DE INSCRIPCIONES");
  d.moveDown();
  line(d, `Deudor: ${MUESTRA.comprador.nombre}`);
  line(d, `RUT Deudor: ${MUESTRA.comprador.rut}`);
  line(d, "Acreedor hipotecario: ADMINISTRADORA DE MUTUOS EJEMPLO S.A.");
  line(d, "Rol de Avalúo: 670-55");
  line(d, "Monto de la hipoteca: 1.650,00 UF");
  line(d, `Fecha de la escritura: ${i.fechaEscritura}`);
  line(d, "Notario: NOTARIO DE EJEMPLO");
  d.moveDown();
  line(d, "I. REGISTRO DE PROPIEDAD", { bold: true });
  line(d, `Fojas inscripción de dominio: ${i.dominio.fojas}`);
  line(d, `Número inscripción de dominio: ${i.dominio.numero}`);
  line(d, `Año inscripción de dominio: ${i.dominio.anio}`);
  d.moveDown();
  line(d, "II. REGISTRO DE HIPOTECAS Y GRAVÁMENES", { bold: true });
  line(d, `Fojas inscripción de hipoteca: ${i.hipoteca.fojas}`);
  line(d, `Número inscripción de hipoteca: ${i.hipoteca.numero}`);
  line(d, `Año inscripción de hipoteca: ${i.hipoteca.anio}`);
  d.moveDown();
  line(d, "III. REGISTRO DE INTERDICCIONES Y PROHIBICIONES DE ENAJENAR", { bold: true });
  line(d, `Fojas prohibición acreedor: ${i.prohibicionAcreedor.fojas}`);
  line(d, `Número prohibición acreedor: ${i.prohibicionAcreedor.numero}`);
  line(d, `Año prohibición acreedor: ${i.prohibicionAcreedor.anio}`);
  line(d, `Fojas prohibición SERVIU: ${i.prohibicionServiu.fojas}`);
  line(d, `Número prohibición SERVIU: ${i.prohibicionServiu.numero}`);
  line(d, `Año prohibición SERVIU: ${i.prohibicionServiu.anio}`);
  d.moveDown();
  line(d, "Documento generado solo para pruebas. No corresponde a ninguna persona, inmueble ni inscripción real.", { size: 8 });
});

console.log("Muestras creadas en", DIR.pathname);
