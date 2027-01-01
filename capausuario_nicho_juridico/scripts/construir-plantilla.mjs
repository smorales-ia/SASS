/**
 * Construye la plantilla Word de ejemplo de la escritura de compraventa y mutuo
 * hipotecario endosable: plantillas/escritura-compraventa-mutuo.docx
 *
 * Es un modelo base. Cada estudio reemplaza esta plantilla por su propia matriz
 * desde la pantalla Plantillas (subiendo su Word con las mismas etiquetas).
 * Etiquetas: {campo}, condicionales {#condicion}…{/condicion} y {^condicion}…{/condicion}.
 *
 *   node scripts/construir-plantilla.mjs
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { Document, Packer, Paragraph, TextRun, AlignmentType } from "docx";

const FONT = "Times New Roman";
const SIZE = 24; // 12 pt

const p = (...runs) =>
  new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 200, line: 360 },
    children: runs.map((r) => (typeof r === "string" ? new TextRun({ text: r, font: FONT, size: SIZE }) : new TextRun({ font: FONT, size: SIZE, ...r }))),
  });
const b = (text) => ({ text, bold: true });
const center = (text) =>
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text, bold: true, font: FONT, size: SIZE })] });
const clause = (key, title, ...body) => p(b(`{n.${key}}: ${title}. `), ...body);
// Apertura o cierre de una condición sola en su párrafo: docxtemplater (paragraphLoop) borra ese párrafo al generar
const solo = (tag) => new Paragraph({ children: [new TextRun({ text: tag, font: FONT, size: SIZE })] });
// RF-59: lo del segundo comprador va siempre dentro de {#comprador2.tiene}…{/comprador2.tiene}; `dos(x)` lo deja en línea
const dos = (text) => `{#comprador2.tiene}${text}{/comprador2.tiene}`;

const children = [
  center("COMPRAVENTA, MUTUO HIPOTECARIO ENDOSABLE E HIPOTECA"),
  center("{vendedor.nombre}"),
  center("A"),
  center(`{comprador.nombre}${dos(" Y {comprador2.nombre}")}`),
  center("Y"),
  center("{mutuaria.nombre}"),
  p({ text: "{#tieneAlzamiento}ALZAMIENTO {bancoAlzante}{/tieneAlzamiento}", bold: true }),

  p(
    "En la comuna de ______, a ______, ante mí, {notario.nombre}, Notario Público, comparecen: ",
    b("{comprador.don} {comprador.nombre}"),
    ", de nacionalidad {comprador.nacionalidad}, {comprador.estadoCivilTexto}, {comprador.profesion}, {comprador.cedulaTexto} número {comprador.rut}, {comprador.domiciliado} en {comprador.domicilio}{#comprador.comuna}, comuna de {comprador.comuna}{/comprador.comuna}",
    "{#comprador2.tiene}; y ",
    b("{comprador2.don} {comprador2.nombre}"),
    ", de nacionalidad {comprador2.nacionalidad}, {comprador2.estadoCivilTexto}, {comprador2.profesion}, {comprador2.cedulaTexto} número {comprador2.rut}, {comprador2.domiciliado} en {comprador2.domicilio}{#comprador2.comuna}, comuna de {comprador2.comuna}{/comprador2.comuna}{/comprador2.tiene}",
    ", en adelante también “la parte compradora” o “la deudora”; ",
    b("{vendedor.nombre}"),
    ", rol único tributario número {vendedor.rut}, representada por don(ña) {proyecto.representanteVendedor}, cédula nacional de identidad número {proyecto.representanteVendedorRut}, en adelante “la parte vendedora”; y ",
    b("{mutuaria.nombre}"),
    ", rol único tributario número {mutuaria.rut}, representada por don(ña) {mutuaria.representante}, cédula nacional de identidad número {mutuaria.representanteRut}, todos con domicilio para estos efectos en {mutuaria.domicilio}, en adelante “el acreedor”; los comparecientes mayores de edad, quienes acreditan su identidad con las cédulas citadas y exponen:",
  ),
  p("{#comprador.compareceConyuge}Comparece además don(ña) {comprador.conyuge}, {comprador.conyugeCedulaTexto} número {comprador.conyugeRut}, cónyuge de {comprador.elComprador}, quien autoriza expresamente la presente compraventa, mutuo e hipoteca en los términos de la ley.{/comprador.compareceConyuge}"),
  solo("{#comprador2.tiene}"),
  solo("{#comprador2.compareceConyuge}"),
  p("Comparece además don(ña) {comprador2.conyuge}, {comprador2.conyugeCedulaTexto} número {comprador2.conyugeRut}, cónyuge de {comprador2.elComprador}, quien autoriza expresamente la presente compraventa, mutuo e hipoteca en los términos de la ley."),
  solo("{/comprador2.compareceConyuge}"),
  solo("{/comprador2.tiene}"),
  p("{#fiador.tiene}Comparece también, en calidad de fiador y codeudor solidario, {fiador.don} {fiador.nombre}, de nacionalidad {fiador.nacionalidad}, {fiador.estadoCivilTexto}, {fiador.profesion}, {fiador.cedulaTexto} número {fiador.rut}, {fiador.domiciliado} en {fiador.domicilio}.{/fiador.tiene}"),

  clause("antecedentes", "ANTECEDENTES DEL INMUEBLE", "{proyecto.antecedentes} El proyecto se denomina {proyecto.nombre} y se emplaza en la comuna de {inmueble.comuna}."),
  clause(
    "objeto",
    "OBJETO",
    "Forma parte del inmueble singularizado en la cláusula anterior {#inmueble.esCasa}la casa{/inmueble.esCasa}{#inmueble.esDepartamento}el departamento{/inmueble.esDepartamento} ubicad{#inmueble.esCasa}a{/inmueble.esCasa}{#inmueble.esDepartamento}o{/inmueble.esDepartamento} en {inmueble.direccion}, correspondiente al {inmueble.unidad}, de una superficie de terreno de {inmueble.superficieTerreno} metros cuadrados ({inmueble.superficieTerreno_palabras} metros cuadrados) y una superficie construida aproximada de {inmueble.superficieConstruida} metros cuadrados ({inmueble.superficieConstruida_palabras} metros cuadrados), que deslinda: {inmueble.deslindes} Rol de avalúo número {inmueble.rol} de la comuna de {inmueble.comuna}.{#inmueble.tieneEstacionamiento} Se incluye el estacionamiento {inmueble.estacionamiento}.{/inmueble.tieneEstacionamiento}{#inmueble.tieneBodega} Se incluye la bodega {inmueble.bodega}.{/inmueble.tieneBodega}",
  ),
  p("{#inmueble.tieneParticularidades}{inmueble.particularidades}{/inmueble.tieneParticularidades}"),
  clause("compraventa", "COMPRAVENTA", `Por el presente instrumento, {vendedor.nombre}, debidamente representada, vende, cede y transfiere a {comprador.don} {comprador.nombre}${dos(" y a {comprador2.don} {comprador2.nombre}")}, quien${dos("es")} compra${dos("n")}, acepta${dos("n")} y adquiere${dos("n")} para sí, el inmueble singularizado en la cláusula precedente. La venta se hace como especie o cuerpo cierto, en el estado en que actualmente se encuentra, con todos sus usos, costumbres, derechos y servidumbres, libre de todo gravamen, prohibición, embargo y litigio, salvo los que se alzan en este mismo acto.`),
  clause(
    "precio",
    "PRECIO Y FORMA DE PAGO",
    "El precio de la compraventa es la cantidad equivalente en pesos, moneda nacional, de {precio} Unidades de Fomento ({precio_palabras} Unidades de Fomento), que se paga de la siguiente forma: a) con el equivalente en pesos de {credito.monto} Unidades de Fomento, con el producto del mutuo que se otorga en este mismo acto; b) con el equivalente en pesos de {ahorro} Unidades de Fomento, correspondiente al ahorro previo de la parte compradora; y c) con el equivalente en pesos de {subsidio.total} Unidades de Fomento, correspondiente al subsidio habitacional que se indica en la cláusula siguiente. Todas las cantidades se pagan por su valor a la fecha del pago efectivo.",
  ),
  clause(
    "subsidio",
    "SUBSIDIO HABITACIONAL",
    "La parte compradora es beneficiaria de un subsidio habitacional otorgado por Resolución número {resolucion.numero}, de fecha {resolucion.fecha}, del Servicio de Vivienda y Urbanización de la Región de {resolucion.region}.{#subsidio.tieneDesglose} El monto total de subsidio comprende: (i) {subsidio.base} Unidades de Fomento por subsidio base; (ii) {subsidio.integracion} Unidades de Fomento por bono de integración social; y (iii) {subsidio.captacion} Unidades de Fomento por bono de captación.{/subsidio.tieneDesglose} La parte compradora confiere mandato irrevocable para el cobro y percepción del subsidio y su pago a la parte vendedora.",
  ),
  clause("mutuo", "MUTUO HIPOTECARIO ENDOSABLE", `{mutuaria.nombre} da en préstamo a {comprador.don} {comprador.nombre}${dos(" y a {comprador2.don} {comprador2.nombre}")} la cantidad equivalente en pesos de {credito.monto} Unidades de Fomento ({credito.monto_palabras} Unidades de Fomento), quien${dos("es")} declara${dos("n")} recibirla a su entera satisfacción mediante su entrega a la parte vendedora en pago del saldo de precio. El presente mutuo es endosable conforme a la ley.`),
  clause(
    "condiciones",
    "CONDICIONES DEL CRÉDITO",
    "El mutuo se pagará en el plazo de {credito.plazo} meses, mediante dividendos mensuales, vencidos y sucesivos, que comprenden amortización e intereses, a la tasa de interés real, anual y vencida de {credito.tasa} por ciento. El valor de cada dividendo es de {credito.dividendo} Unidades de Fomento{#credito.ultimoDividendo}, salvo el último, que asciende a {credito.ultimoDividendo} Unidades de Fomento{/credito.ultimoDividendo}. El primer dividendo vence el {credito.primerVencimiento}. La tabla de desarrollo se protocoliza bajo el número {credito.tablaDesarrollo} y se entiende formar parte integrante de esta escritura.",
  ),
  clause("hipoteca", "HIPOTECA Y PROHIBICIONES", "Para garantizar el cumplimiento exacto, íntegro y oportuno de todas las obligaciones del mutuo, la parte compradora constituye primera hipoteca a favor de {mutuaria.nombre} sobre el inmueble singularizado en la cláusula {n.objeto}, y se obliga a no gravarlo ni enajenarlo sin consentimiento del acreedor, prohibición que se inscribirá en el Conservador de Bienes Raíces respectivo. Se deja constancia de las prohibiciones que establece la normativa del subsidio habitacional a favor del Servicio de Vivienda y Urbanización."),
  clause("seguros", "SEGUROS", "La parte deudora contratará y mantendrá vigentes, mientras subsista la deuda, los seguros de desgravamen y de incendio y sismo exigidos por la ley y el acreedor. El monto a asegurar del seguro de incendio será de {seguros.incendioMonto} Unidades de Fomento, según el informe de tasación."),
  p("{#fiador.tiene}", b("{n.fiador}: FIANZA Y CODEUDA SOLIDARIA. "), "{fiador.don} {fiador.nombre} se constituye en fiador y codeudor solidario de todas y cada una de las obligaciones que la parte deudora contrae por el presente instrumento a favor de {mutuaria.nombre} o de su endosatario, aceptando desde ya las prórrogas y renovaciones que se acuerden.{/fiador.tiene}"),
  p("{#tieneMandatario}", b("{n.mandatario}: MANDATARIO. "), "La parte deudora designa como mandatario para recibir notificaciones y practicar las gestiones que se indican a don(ña) {mandatario.nombre}, {mandatario.cedulaTexto} número {mandatario.rut}, domiciliado(a) en {mandatario.domicilio}, quien acepta.{/tieneMandatario}"),
  p("{#tieneAlzamiento}", b("{n.alzamiento}: ALZAMIENTO. "), "Presente en este acto don(ña) ______, en representación de {bancoAlzante}, según se acreditará, alza y cancela la hipoteca y prohibición que afectan al inmueble objeto del presente contrato, solo en cuanto recaen sobre éste, y autoriza al Conservador de Bienes Raíces para practicar las cancelaciones y anotaciones que procedan.{/tieneAlzamiento}"),
  clause("sernac", "CONSTANCIAS DE INFORMACIÓN AL CONSUMIDOR", "Se deja constancia de que la carga anual equivalente del crédito es de {credito.cae} por ciento y su costo total es de {credito.costoTotal} Unidades de Fomento, según la hoja resumen entregada a la parte deudora, quien declara conocerla y aceptarla."),
  clause("gastos", "GASTOS", "Los gastos notariales, de inscripción e impuestos que se originen por el presente instrumento serán de cargo de la parte compradora."),
  clause("domicilio", "DOMICILIO", "Para todos los efectos del presente contrato, las partes fijan domicilio en la comuna y ciudad de Santiago y se someten a la competencia de sus tribunales."),

  p(b("PERSONERÍAS. "), "{mutuaria.personeria} {proyecto.personeriaVendedor}"),
  p(b("INSERTAR: "), "certificado de estado civil de la parte compradora{#fiador.tiene} y del fiador{/fiador.tiene}; certificado del Registro Nacional de Deudores de Pensiones de Alimentos; y demás documentos que la notaría estime pertinentes."),
  p("En comprobante y previa lectura, firman los comparecientes. Se da copia. Doy fe."),
  new Paragraph({ spacing: { before: 600 }, children: [new TextRun({ text: "{comprador.nombre}", font: FONT, size: SIZE })] }),
  solo("{#comprador2.tiene}"),
  new Paragraph({ children: [new TextRun({ text: "{comprador2.nombre}", font: FONT, size: SIZE })] }),
  solo("{/comprador2.tiene}"),
  new Paragraph({ children: [new TextRun({ text: "p.p. {vendedor.nombre}", font: FONT, size: SIZE })] }),
  new Paragraph({ children: [new TextRun({ text: "p.p. {mutuaria.nombre}", font: FONT, size: SIZE })] }),
  new Paragraph({ children: [new TextRun({ text: "{#fiador.tiene}{fiador.nombre}{/fiador.tiene}", font: FONT, size: SIZE })] }),
];

const doc = new Document({
  creator: "Escritura en un clic",
  title: "Plantilla — Compraventa y mutuo hipotecario endosable",
  styles: { default: { document: { run: { font: FONT, size: SIZE } } } },
  sections: [{ properties: { page: { margin: { top: 1701, bottom: 1418, left: 2268, right: 1418 } } }, children }],
});

mkdirSync(new URL("../plantillas/", import.meta.url), { recursive: true });
const out = new URL("../plantillas/escritura-compraventa-mutuo.docx", import.meta.url);
writeFileSync(out, await Packer.toBuffer(doc));
console.log("Plantilla creada:", out.pathname);
