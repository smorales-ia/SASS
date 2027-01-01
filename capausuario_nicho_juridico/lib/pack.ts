/**
 * Pack del nicho jurídico: escrituras de compraventa con mutuo hipotecario
 * endosable y subsidio habitacional (Chile).
 *
 * Reglas de oro del nicho:
 *  - La escritura usa SIEMPRE plantilla fija: la IA solo lee datos, nunca redacta.
 *  - Revisión humana obligatoria; deslindes, superficies, estado civil, fiador y
 *    resolución del subsidio son siempre de confirmación explícita.
 *  - Nada se entrega sin la aprobación del abogado. Lo que falta queda "______".
 */
import path from "node:path";
import type { DocBlock, FieldDef, Issue, Pack, TemplateData } from "@capabase/core";
import { equalDecimals, normalizeText, ordinal, sumDecimals } from "@capabase/core";
import { TEXTOS_LEGALES } from "./legal";
import { enlaceSeguro } from "./informe-final";
import { filaOperacion } from "./lista-operaciones";
import { CAMPO_INSUMOS_EXIGIDOS, estadoInsumos, insumosExigidos } from "./insumos";

const UF = { type: "money" as const, unit: "UF", decimals: 2 };

export const ESTADOS_CIVILES = ["Soltero(a)", "Casado(a)", "Divorciado(a)", "Viudo(a)", "Conviviente civil"];
export const REGIMENES = ["Sociedad conyugal", "Separación total de bienes", "Participación en los gananciales", "Patrimonio reservado (art. 150)"];
/** RF-60: tipo de cédula de cada persona; sin valor por omisión (suponer «Nacional» sería inventar, ADR-010) */
export const TIPOS_CEDULA = ["Nacional", "De extranjería"];
/**
 * Tarea #95: la escritura dice «de nacionalidad {…}», así que el gentilicio va en femenino. Equivalencias fijas de los que
 * nombraba la ayuda (S9); se aplican al leer y al escribir. Toda nacionalidad de una persona de la escritura las lleva,
 * también las que vienen de un mantenedor (#96: mandatario, representantes de la vendedora y del acreedor)
 */
const NACIONALIDAD_FEMENINA: Record<string, string> = { chileno: "chilena", venezolano: "venezolana" };
const HINT_NACIONALIDAD = "Gentilicio en femenino y minúsculas: chilena, venezolana…";
/** Tarea #95: lo que en bodega o estacionamiento significa que no hay (sin mayúsculas, tildes ni espacios de los bordes, S8) */
const SIN_UNIDAD = ["no", "no tiene", "sin", "n/a", "no aplica", "-", "ninguno"];
const hayUnidad = (v: unknown) => !!v && !SIN_UNIDAD.includes(normalizeText(String(v)));

/**
 * #96: datos de la vendedora que guarda el proyecto y llegan a la escritura, en el orden del mantenedor:
 * [clave en la escritura, campo del proyecto, rótulo, tipo]. Todos opcionales
 */
const DEL_PROYECTO: Array<[string, string, string, "text" | "rut" | "longtext"]> = [
  ["vendedor.domicilio", "domicilioVendedor", "Domicilio de la vendedora", "text"],
  ["proyecto.representanteVendedorNacionalidad", "representanteVendedorNacionalidad", "Nacionalidad del representante del vendedor", "text"],
  ["proyecto.representanteVendedorEstadoCivil", "representanteVendedorEstadoCivil", "Estado civil del representante del vendedor", "text"],
  ["proyecto.representanteVendedorProfesion", "representanteVendedorProfesion", "Profesión del representante del vendedor", "text"],
  ["proyecto.representanteVendedor2", "representanteVendedor2", "Segundo representante del vendedor", "text"],
  ["proyecto.representanteVendedor2Rut", "representanteVendedor2Rut", "RUT del segundo representante del vendedor", "rut"],
  ["proyecto.representanteVendedor2Nacionalidad", "representanteVendedor2Nacionalidad", "Nacionalidad del segundo representante del vendedor", "text"],
  ["proyecto.representanteVendedor2EstadoCivil", "representanteVendedor2EstadoCivil", "Estado civil del segundo representante del vendedor", "text"],
  ["proyecto.representanteVendedor2Profesion", "representanteVendedor2Profesion", "Profesión del segundo representante del vendedor", "text"],
  ["proyecto.inscripcionesAlzan", "inscripcionesAlzan", "Inscripciones que se alzan", "longtext"],
  ["proyecto.prestamoEnlace", "prestamoEnlace", "Préstamo de enlace", "longtext"],
  ["proyecto.profesionales", "profesionales", "Profesionales", "longtext"],
  ["proyecto.actaVenta", "actaVenta", "Acta que aprueba la venta", "longtext"],
];

// ── Comprador ──
const comprador: FieldDef[] = [
  { key: "comprador.nombre", label: "Nombre del comprador", type: "text", group: "Comprador", required: true, aliases: ["Nombre", "Nombre Cliente", "Nombre Deudor", "Deudor"], hint: "Nombre completo del deudor/comprador" },
  { key: "comprador.rut", label: "RUT del comprador", type: "rut", group: "Comprador", required: true, aliases: ["RUT", "Rut Cliente", "RUT Deudor"] },
  { key: "comprador.tipoCedula", label: "Tipo de cédula del comprador", type: "enum", options: TIPOS_CEDULA, group: "Comprador", required: true },
  { key: "comprador.genero", label: "Tratamiento", type: "enum", options: ["Femenino", "Masculino"], group: "Comprador", required: true, hint: "Femenino si es 'doña', Masculino si es 'don'. Dedúcelo solo si el documento lo dice expresamente o por el estado civil escrito (casada/casado)." },
  { key: "comprador.nacionalidad", label: "Nacionalidad", type: "text", group: "Comprador", required: true, aliases: ["Nacionalidad"], hint: HINT_NACIONALIDAD, valueMap: NACIONALIDAD_FEMENINA },
  { key: "comprador.estadoCivil", label: "Estado civil", type: "enum", options: ESTADOS_CIVILES, group: "Comprador", required: true, humanReview: true, aliases: ["Estado Civil"] },
  { key: "comprador.regimen", label: "Régimen matrimonial", type: "enum", options: REGIMENES, group: "Comprador", required: true, humanReview: true, aliases: ["Régimen Matrimonial", "Régimen Conyugal", "Régimen"], showIf: { key: "comprador.estadoCivil", equals: "Casado(a)" } },
  { key: "comprador.conyuge", label: "Nombre del cónyuge", type: "text", group: "Comprador", aliases: ["Cónyuge", "Nombre Cónyuge"], showIf: { key: "comprador.estadoCivil", equals: "Casado(a)" } },
  { key: "comprador.conyugeRut", label: "RUT del cónyuge", type: "rut", group: "Comprador", aliases: ["RUT Cónyuge"], showIf: { key: "comprador.estadoCivil", equals: "Casado(a)" } },
  { key: "comprador.conyugeTipoCedula", label: "Tipo de cédula del cónyuge", type: "enum", options: TIPOS_CEDULA, group: "Comprador", showIf: { key: "comprador.estadoCivil", equals: "Casado(a)" } },
  { key: "comprador.profesion", label: "Profesión u oficio", type: "text", group: "Comprador", required: true, aliases: ["Profesión o Actividad", "Profesión", "Actividad"] },
  { key: "comprador.domicilio", label: "Domicilio del comprador", type: "text", group: "Comprador", required: true, aliases: ["Domicilio", "Dirección Cliente"] },
  { key: "comprador.comuna", label: "Comuna del comprador", type: "text", group: "Comprador", aliases: ["Comuna", "Comuna Cliente"] },
];

// ── Segundo comprador (RF-59): los mismos datos y reglas que el primero, sin alias de lectura (con los del primero, el
// lector local le copiaría sus datos) y activos solo con el interruptor encendido ──
const SEGUNDO = "comprador2";
const ETIQUETAS_SEGUNDO: Record<string, string> = {
  nombre: "Nombre del segundo comprador",
  rut: "RUT del segundo comprador",
  tipoCedula: "Tipo de cédula del segundo comprador",
  genero: "Tratamiento del segundo comprador",
  nacionalidad: "Nacionalidad del segundo comprador",
  estadoCivil: "Estado civil del segundo comprador",
  regimen: "Régimen matrimonial del segundo comprador",
  conyuge: "Nombre del cónyuge del segundo comprador",
  conyugeRut: "RUT del cónyuge del segundo comprador",
  conyugeTipoCedula: "Tipo de cédula del cónyuge del segundo comprador",
  profesion: "Profesión u oficio del segundo comprador",
  domicilio: "Domicilio del segundo comprador",
  comuna: "Comuna del segundo comprador",
};
const aSegundo = (key: string) => key.replace(/^comprador\./, `${SEGUNDO}.`);

const segundoComprador: FieldDef[] = [
  { key: `${SEGUNDO}.tiene`, label: "¿Hay segundo comprador?", type: "boolean", group: "Segundo comprador", humanReview: true, defaultValue: "false", hint: "true solo si el documento indica un segundo comprador con nombre" },
  ...comprador.map((f): FieldDef => {
    const sufijo = f.key.slice("comprador.".length);
    return {
      key: aSegundo(f.key),
      label: ETIQUETAS_SEGUNDO[sufijo] ?? `${f.label} (segundo comprador)`,
      type: f.type,
      options: f.options,
      unit: f.unit,
      decimals: f.decimals,
      group: "Segundo comprador",
      required: f.required,
      humanReview: f.humanReview,
      showIf: f.showIf ? { key: aSegundo(f.showIf.key), equals: f.showIf.equals } : { key: `${SEGUNDO}.tiene`, equals: "true" },
      hint: sufijo === "nombre" ? "Nombre completo del segundo comprador, si la operación tiene dos" : f.hint,
      valueMap: f.valueMap,
    };
  }),
];

const fields: FieldDef[] = [
  // ── Operación ──
  { key: "operacion.numero", label: "N° de operación", type: "text", group: "Operación", aliases: ["N° Operación", "Número de operación", "Nro.", "N° Orden"] },
  { key: "notario.nombre", label: "Notario", type: "text", group: "Operación", aliases: ["Notario", "Nombre Notario"] },

  ...comprador,
  ...segundoComprador,

  // ── Fiador solidario ──
  { key: "fiador.tiene", label: "¿Hay fiador solidario?", type: "boolean", group: "Fiador solidario", humanReview: true, defaultValue: "false", aliases: ["Fiador Solidario"], hint: "true solo si el documento indica un fiador o codeudor solidario con nombre" },
  { key: "fiador.nombre", label: "Nombre del fiador", type: "text", group: "Fiador solidario", required: true, aliases: ["Nombre Fiador", "Nombre Codeudor"], showIf: { key: "fiador.tiene", equals: "true" } },
  { key: "fiador.rut", label: "RUT del fiador", type: "rut", group: "Fiador solidario", required: true, aliases: ["RUT Fiador", "RUT Codeudor"], showIf: { key: "fiador.tiene", equals: "true" } },
  { key: "fiador.tipoCedula", label: "Tipo de cédula del fiador", type: "enum", options: TIPOS_CEDULA, group: "Fiador solidario", required: true, showIf: { key: "fiador.tiene", equals: "true" } },
  { key: "fiador.genero", label: "Tratamiento del fiador", type: "enum", options: ["Femenino", "Masculino"], group: "Fiador solidario", required: true, showIf: { key: "fiador.tiene", equals: "true" } },
  { key: "fiador.nacionalidad", label: "Nacionalidad del fiador", type: "text", group: "Fiador solidario", required: true, aliases: ["Nacionalidad Fiador"], showIf: { key: "fiador.tiene", equals: "true" }, hint: HINT_NACIONALIDAD, valueMap: NACIONALIDAD_FEMENINA },
  { key: "fiador.estadoCivil", label: "Estado civil del fiador", type: "enum", options: ESTADOS_CIVILES, group: "Fiador solidario", required: true, humanReview: true, aliases: ["Estado Civil Fiador", "Estado Civil Codeudor"], showIf: { key: "fiador.tiene", equals: "true" } },
  // RF-60: régimen y cónyuge del fiador casado, de confirmación obligatoria como su estado civil
  { key: "fiador.regimen", label: "Régimen matrimonial del fiador", type: "enum", options: REGIMENES, group: "Fiador solidario", required: true, humanReview: true, showIf: { key: "fiador.estadoCivil", equals: "Casado(a)" } },
  { key: "fiador.conyuge", label: "Nombre del cónyuge del fiador", type: "text", group: "Fiador solidario", humanReview: true, showIf: { key: "fiador.estadoCivil", equals: "Casado(a)" } },
  { key: "fiador.conyugeRut", label: "RUT del cónyuge del fiador", type: "rut", group: "Fiador solidario", humanReview: true, showIf: { key: "fiador.estadoCivil", equals: "Casado(a)" } },
  { key: "fiador.profesion", label: "Profesión del fiador", type: "text", group: "Fiador solidario", aliases: ["Profesión Fiador"], showIf: { key: "fiador.tiene", equals: "true" } },
  { key: "fiador.domicilio", label: "Domicilio del fiador", type: "text", group: "Fiador solidario", required: true, aliases: ["Domicilio Fiador", "Domicilio Codeudor"], showIf: { key: "fiador.tiene", equals: "true" } },

  // ── Mandatario ──
  { key: "mandatario.nombre", label: "Nombre del mandatario", type: "text", group: "Mandatario", aliases: ["Mandatario", "Nombre Mandatario"] },
  { key: "mandatario.rut", label: "RUT del mandatario", type: "rut", group: "Mandatario", aliases: ["RUT Mandatario"] },
  { key: "mandatario.tipoCedula", label: "Tipo de cédula del mandatario", type: "enum", options: TIPOS_CEDULA, group: "Mandatario" },
  { key: "mandatario.domicilio", label: "Domicilio del mandatario", type: "text", group: "Mandatario", aliases: ["Domicilio Mandatario"] },
  // #96: datos opcionales del mandatario; vacíos no piden confirmación (`blankOk`) y salen `______`
  { key: "mandatario.genero", label: "Tratamiento del mandatario", type: "enum", options: ["Femenino", "Masculino"], group: "Mandatario", blankOk: true, aliases: ["Tratamiento Mandatario"] },
  { key: "mandatario.nacionalidad", label: "Nacionalidad del mandatario", type: "text", group: "Mandatario", blankOk: true, aliases: ["Nacionalidad Mandatario"], hint: HINT_NACIONALIDAD, valueMap: NACIONALIDAD_FEMENINA },
  { key: "mandatario.estadoCivil", label: "Estado civil del mandatario", type: "enum", options: ESTADOS_CIVILES, group: "Mandatario", blankOk: true, aliases: ["Estado Civil Mandatario"] },
  { key: "mandatario.profesion", label: "Profesión del mandatario", type: "text", group: "Mandatario", blankOk: true, aliases: ["Profesión Mandatario"] },

  // ── Vendedor e inmueble ──
  // RF-61: el proyecto elegido (y su unidad) los propone con origen «mantenedor»; sin el dato, se leen de los insumos
  { key: "vendedor.nombre", label: "Vendedor (razón social)", type: "text", group: "Inmueble", required: true, aliases: ["Vendedor"], fromCatalog: { catalog: "proyectos", field: "vendedor", readIfMissing: true } },
  { key: "vendedor.rut", label: "RUT del vendedor", type: "rut", group: "Inmueble", required: true, aliases: ["RUT Vendedor", "RUT Vendedor del Inmueble"], fromCatalog: { catalog: "proyectos", field: "vendedorRut", readIfMissing: true } },
  { key: "inmueble.tipo", label: "Tipo de inmueble", type: "enum", options: ["Casa", "Departamento"], group: "Inmueble", required: true, aliases: ["Tipo de Vivienda", "Tipo de Inmueble"] },
  { key: "inmueble.unidad", label: "Lote, sitio o departamento", type: "text", group: "Inmueble", required: true, aliases: ["Lote", "Sitio", "Número Inmueble", "Unidad"], fromCatalog: { catalog: "proyectos", field: "unidades.unidad", readIfMissing: true } },
  { key: "inmueble.direccion", label: "Dirección del inmueble", type: "text", group: "Inmueble", required: true, aliases: ["Dirección", "Dirección Propiedad"], fromCatalog: { catalog: "proyectos", field: "unidades.direccion", readIfMissing: true } },
  { key: "inmueble.comuna", label: "Comuna del inmueble", type: "text", group: "Inmueble", required: true, aliases: ["Comuna Propiedad", "Comuna del Inmueble"] },
  { key: "inmueble.rol", label: "Rol de avalúo", type: "text", group: "Inmueble", required: true, aliases: ["Rol", "Rol de Avalúo", "Rol del CBR"], fromCatalog: { catalog: "proyectos", field: "unidades.rol", readIfMissing: true } },
  { key: "inmueble.estacionamiento", label: "Estacionamiento", type: "text", group: "Inmueble", aliases: ["Estacionamiento"] },
  { key: "inmueble.bodega", label: "Bodega", type: "text", group: "Inmueble", aliases: ["Bodega"] },
  // #96: la columna de la unidad elegida y, si falta, el campo del proyecto
  { key: "inmueble.superficieTerreno", label: "Superficie del terreno", type: "number", unit: "m²", decimals: 2, group: "Inmueble", required: true, humanReview: true, fromCatalog: { catalog: "proyectos", field: ["unidades.superficieTerreno", "superficieTerreno"] }, hint: "Exigida por norma: siempre se cita" },
  { key: "inmueble.superficieConstruida", label: "Superficie construida", type: "number", unit: "m²", decimals: 2, group: "Inmueble", required: true, humanReview: true, fromCatalog: { catalog: "proyectos", field: ["unidades.superficieConstruida", "superficieConstruida"] } },
  { key: "inmueble.deslindes", label: "Deslindes", type: "longtext", group: "Inmueble", required: true, humanReview: true, fromCatalog: { catalog: "proyectos", field: ["unidades.deslindes", "deslindes"] } },
  { key: "inmueble.particularidades", label: "Situaciones particulares del inmueble", type: "longtext", group: "Inmueble", humanReview: true, hint: "Servidumbres, observaciones del título u otras particularidades. Vacío si no hay." },
  // #96: precios y datos de la unidad; los de la unidad elegida llegan del proyecto (RF-61) y, si no, se leen
  { key: "inmueble.precioVivienda", label: "Precio de la vivienda", ...UF, group: "Inmueble", blankOk: true, aliases: ["Precio Vivienda"] },
  { key: "inmueble.precioEstacionamiento", label: "Precio del estacionamiento", ...UF, group: "Inmueble", blankOk: true, aliases: ["Precio Estacionamiento"], fromCatalog: { catalog: "proyectos", field: "unidades.precioEstacionamiento", readIfMissing: true } },
  { key: "inmueble.precioBodega", label: "Precio de la bodega", ...UF, group: "Inmueble", blankOk: true, aliases: ["Precio Bodega"], fromCatalog: { catalog: "proyectos", field: "unidades.precioBodega", readIfMissing: true } },
  { key: "inmueble.rolEstacionamiento", label: "Rol del estacionamiento", type: "text", group: "Inmueble", blankOk: true, aliases: ["Rol del Estacionamiento"], fromCatalog: { catalog: "proyectos", field: "unidades.rolEstacionamiento", readIfMissing: true } },
  { key: "inmueble.rolBodega", label: "Rol de la bodega", type: "text", group: "Inmueble", blankOk: true, aliases: ["Rol de la Bodega"], fromCatalog: { catalog: "proyectos", field: "unidades.rolBodega", readIfMissing: true } },
  { key: "inmueble.piso", label: "Piso", type: "text", group: "Inmueble", blankOk: true, aliases: ["Piso"], fromCatalog: { catalog: "proyectos", field: "unidades.piso", readIfMissing: true } },
  { key: "inmueble.torre", label: "Torre", type: "text", group: "Inmueble", blankOk: true, aliases: ["Torre"], fromCatalog: { catalog: "proyectos", field: "unidades.torre", readIfMissing: true } },
  { key: "inmueble.manzana", label: "Manzana", type: "text", group: "Inmueble", blankOk: true, aliases: ["Manzana"], fromCatalog: { catalog: "proyectos", field: "unidades.manzana", readIfMissing: true } },
  { key: "inmueble.tipoCasa", label: "Tipo de casa", type: "text", group: "Inmueble", blankOk: true, aliases: ["Tipo de Casa"], fromCatalog: { catalog: "proyectos", field: "unidades.tipo", readIfMissing: true } },
  { key: "inmueble.lamina", label: "Número de lámina", type: "text", group: "Inmueble", blankOk: true, aliases: ["Lámina"] },

  // ── Precio y crédito ──
  { key: "precio", label: "Precio de compraventa", ...UF, group: "Precio y crédito", required: true, aliases: ["Valor de compra", "Precio Compraventa", "Precio de Venta", "Precio"] },
  { key: "ahorro", label: "Ahorro previo", ...UF, group: "Precio y crédito", required: true, aliases: ["Ahorro", "Monto Ahorro"] },
  { key: "subsidio.total", label: "Subsidio total", ...UF, group: "Precio y crédito", required: true, aliases: ["Monto Subsidio", "Total Subsidio", "Subsidio DS19", "Subsidio"] },
  { key: "subsidio.base", label: "Subsidio base", ...UF, group: "Precio y crédito", aliases: ["Subsidio sin bonos", "Monto Subsidio Base", "Subsidio Base"] },
  { key: "subsidio.integracion", label: "Bono de integración social", ...UF, group: "Precio y crédito", aliases: ["Bono integración", "Monto Bono Integración", "Bono de Integración"] },
  { key: "subsidio.captacion", label: "Bono de captación", ...UF, group: "Precio y crédito", aliases: ["Bono captación", "Monto Bono Captación", "Bono de Captación"] },
  { key: "credito.monto", label: "Monto del mutuo", ...UF, group: "Precio y crédito", required: true, aliases: ["Préstamo", "Prestamo", "Monto Crédito", "Monto del Crédito"] },
  { key: "credito.plazo", label: "Plazo", type: "number", unit: "meses", group: "Precio y crédito", required: true, aliases: ["Plazo", "Plazo del Crédito"] },
  { key: "credito.tasa", label: "Tasa de interés anual", type: "percent", decimals: 2, group: "Precio y crédito", required: true, aliases: ["Tasa", "Tasa Anual", "Tasa de Interés"] },
  { key: "credito.cae", label: "Carga anual equivalente (CAE)", type: "percent", decimals: 2, group: "Precio y crédito", aliases: ["CAE", "Carga Anual Equivalente"] },
  // #96: el rótulo suelto «Costo Total» calza con el costo total de un seguro; ante la duda, el dato queda vacío
  { key: "credito.costoTotal", label: "Costo total del crédito", ...UF, group: "Precio y crédito", aliases: ["Costo Total del Crédito"], hint: "Solo el costo total del crédito; nunca el costo total de un seguro. Si no está claro, déjalo vacío." },
  { key: "credito.dividendo", label: "Dividendo mensual", type: "money", unit: "UF", group: "Precio y crédito", required: true, aliases: ["Dividendo 1 al", "Valor Dividendo n° 1", "Dividendo"], hint: "Con todos sus decimales", keepDecimals: true },
  { key: "credito.ultimoDividendo", label: "Último dividendo", type: "money", unit: "UF", group: "Precio y crédito", aliases: ["Valor Último Dividendo", "Último Dividendo", "Dividendo final"], keepDecimals: true },
  { key: "credito.primerVencimiento", label: "Primer vencimiento", type: "date", group: "Precio y crédito", aliases: ["Fecha Primer Vencimiento", "Fecha 1er Dividendo", "Primer Vencimiento"] },
  { key: "credito.tablaDesarrollo", label: "Tabla de desarrollo (N° de protocolización)", type: "text", group: "Precio y crédito", aliases: ["Nº Protocolización tabla", "Nº Protocolización", "N° Protocolización", "No. Tabla Desarrollo", "Tabla de Desarrollo"] },
  // #96: el banco alzante elegido en la operación lo propone con origen «mantenedor»; sin elegirlo, se lee
  { key: "bancoAlzante", label: "Banco alzante", type: "text", group: "Precio y crédito", blankOk: true, aliases: ["Banco Alzante"], fromCatalog: { catalog: "bancos-alzantes", field: "nombre", readIfMissing: true } },
  { key: "alzante.rut", label: "RUT del banco alzante", type: "rut", group: "Precio y crédito", blankOk: true, fromCatalog: { catalog: "bancos-alzantes", field: "rut" } },
  { key: "alzante.representante", label: "Representante del banco alzante", type: "text", group: "Precio y crédito", blankOk: true, fromCatalog: { catalog: "bancos-alzantes", field: "representante" } },
  { key: "alzante.personeria", label: "Personería del representante del banco alzante", type: "longtext", group: "Precio y crédito", blankOk: true, fromCatalog: { catalog: "bancos-alzantes", field: "personeria" } },
  { key: "seguros.incendioMonto", label: "Monto a asegurar (incendio)", ...UF, group: "Precio y crédito", aliases: ["Monto a Asegurar", "Seguro de Incendio"] },
  // #96: datos opcionales del crédito, de los seguros y del subsidio (primas con todos sus decimales)
  { key: "credito.tablaFecha", label: "Fecha de protocolización de la tabla de desarrollo", type: "date", group: "Precio y crédito", blankOk: true, aliases: ["Fecha Protocolización Tabla"] },
  { key: "credito.tablaNotaria", label: "Notaría de protocolización de la tabla de desarrollo", type: "text", group: "Precio y crédito", blankOk: true, aliases: ["Notaría Protocolización Tabla"] },
  { key: "credito.impuesto", label: "Impuesto al mutuo", ...UF, group: "Precio y crédito", blankOk: true, aliases: ["Impuesto al Mutuo"] },
  { key: "credito.gastosOperacionales", label: "Gastos operacionales", ...UF, group: "Precio y crédito", blankOk: true, aliases: ["Gastos Operacionales"] },
  { key: "seguros.desgravamenPrima", label: "Prima del seguro de desgravamen", type: "money", unit: "UF", group: "Precio y crédito", blankOk: true, aliases: ["Prima Desgravamen"] },
  { key: "seguros.incendioPrima", label: "Prima del seguro de incendio", type: "money", unit: "UF", group: "Precio y crédito", blankOk: true, aliases: ["Prima Incendio"] },
  { key: "seguros.cesantiaPrima", label: "Prima del seguro de cesantía", type: "money", unit: "UF", group: "Precio y crédito", blankOk: true, aliases: ["Prima Cesantía"] },
  { key: "subsidio.cantidad", label: "Cantidad de subsidios de la resolución", type: "number", group: "Precio y crédito", blankOk: true, aliases: ["Cantidad de Subsidios"] },

  // ── Período de gracia (#96) ──
  { key: "gracia.meses", label: "Meses de gracia", type: "number", unit: "meses", group: "Período de gracia", blankOk: true, aliases: ["Meses de Gracia"] },
  { key: "gracia.interes", label: "Interés del período de gracia", ...UF, group: "Período de gracia", blankOk: true, aliases: ["Interés Período de Gracia"] },
  { key: "gracia.montoTotal", label: "Monto total del mutuo", ...UF, group: "Período de gracia", blankOk: true, aliases: ["Monto Total del Mutuo"] },
  { key: "gracia.plazoTotal", label: "Plazo total", type: "number", unit: "meses", group: "Período de gracia", blankOk: true, aliases: ["Plazo Total"] },
  { key: "gracia.primerDividendoMes", label: "Mes del primer dividendo", type: "text", group: "Período de gracia", blankOk: true, aliases: ["Mes Primer Dividendo"] },

  // ── Resolución del subsidio: siempre de confirmación ──
  { key: "resolucion.numero", label: "N° de resolución del subsidio", type: "text", group: "Resolución del subsidio", required: true, humanReview: true, aliases: ["No. Resolución del Subsidio", "N° Resolución", "Resolución Exenta", "Programa de Subsidio"] },
  { key: "resolucion.fecha", label: "Fecha de la resolución", type: "date", group: "Resolución del subsidio", required: true, humanReview: true, aliases: ["Fecha Emisión Resolución Subsidio", "Fecha Resolución", "Fecha de la Resolución"] },
  { key: "resolucion.region", label: "Región SERVIU", type: "text", group: "Resolución del subsidio", required: true, humanReview: true, aliases: ["Región Serviu", "Región SERVIU", "Región"] },

  // ── Desde mantenedores ──
  { key: "mutuaria.nombre", label: "Acreedor (mutuaria)", type: "text", group: "Partes institucionales", required: true, fromCatalog: { catalog: "mutuarias", field: "nombre" } },
  { key: "mutuaria.rut", label: "RUT del acreedor", type: "rut", group: "Partes institucionales", required: true, fromCatalog: { catalog: "mutuarias", field: "rut" } },
  { key: "mutuaria.domicilio", label: "Domicilio del acreedor", type: "text", group: "Partes institucionales", fromCatalog: { catalog: "mutuarias", field: "domicilio" } },
  { key: "mutuaria.representante", label: "Representante del acreedor", type: "text", group: "Partes institucionales", required: true, fromCatalog: { catalog: "mutuarias", field: "representante" } },
  { key: "mutuaria.representanteRut", label: "RUT del representante del acreedor", type: "rut", group: "Partes institucionales", fromCatalog: { catalog: "mutuarias", field: "representanteRut" } },
  // #96: salen de la mutuaria al crear la operación; cambiar el representante no pide otra versión de la matriz
  { key: "mutuaria.representanteGenero", label: "Tratamiento del representante del acreedor", type: "enum", options: ["Femenino", "Masculino"], group: "Partes institucionales", blankOk: true, fromCatalog: { catalog: "mutuarias", field: "representanteGenero" } },
  { key: "mutuaria.representanteNacionalidad", label: "Nacionalidad del representante del acreedor", type: "text", group: "Partes institucionales", blankOk: true, valueMap: NACIONALIDAD_FEMENINA, fromCatalog: { catalog: "mutuarias", field: "representanteNacionalidad" } },
  { key: "mutuaria.representanteEstadoCivil", label: "Estado civil del representante del acreedor", type: "enum", options: ESTADOS_CIVILES, group: "Partes institucionales", blankOk: true, fromCatalog: { catalog: "mutuarias", field: "representanteEstadoCivil" } },
  { key: "mutuaria.representanteProfesion", label: "Profesión del representante del acreedor", type: "text", group: "Partes institucionales", blankOk: true, fromCatalog: { catalog: "mutuarias", field: "representanteProfesion" } },
  { key: "mutuaria.personeria", label: "Personería del representante del acreedor", type: "longtext", group: "Partes institucionales", fromCatalog: { catalog: "mutuarias", field: "personeria" } },
  { key: "proyecto.nombre", label: "Proyecto (conjunto habitacional)", type: "text", group: "Partes institucionales", required: true, fromCatalog: { catalog: "proyectos", field: "nombre" } },
  { key: "proyecto.conservador", label: "Conservador de Bienes Raíces", type: "text", group: "Partes institucionales", required: true, fromCatalog: { catalog: "proyectos", field: "conservador" } },
  { key: "proyecto.antecedentes", label: "Antecedentes del inmueble matriz (títulos y permisos)", type: "longtext", group: "Partes institucionales", required: true, fromCatalog: { catalog: "proyectos", field: "antecedentes" } },
  { key: "proyecto.representanteVendedor", label: "Representante del vendedor", type: "text", group: "Partes institucionales", required: true, fromCatalog: { catalog: "proyectos", field: "representanteVendedor" } },
  { key: "proyecto.representanteVendedorRut", label: "RUT del representante del vendedor", type: "rut", group: "Partes institucionales", fromCatalog: { catalog: "proyectos", field: "representanteVendedorRut" } },
  { key: "proyecto.personeriaVendedor", label: "Personería del representante del vendedor", type: "longtext", group: "Partes institucionales", fromCatalog: { catalog: "proyectos", field: "personeriaVendedor" } },
  // #96: datos de la vendedora que guarda el proyecto (opcionales)
  ...DEL_PROYECTO.map(([key, campo, label, type]): FieldDef => ({ key, label, type, group: "Partes institucionales", blankOk: true, ...(campo.endsWith("Nacionalidad") ? { valueMap: NACIONALIDAD_FEMENINA } : {}), fromCatalog: { catalog: "proyectos", field: campo } })),

  // ── Apoderado (#96): el elegido en la operación ──
  { key: "apoderado.nombre", label: "Nombre del apoderado", type: "text", group: "Apoderado", blankOk: true, fromCatalog: { catalog: "apoderados", field: "nombre" } },
  { key: "apoderado.rut", label: "RUT del apoderado", type: "rut", group: "Apoderado", blankOk: true, fromCatalog: { catalog: "apoderados", field: "rut" } },
  { key: "apoderado.representa", label: "Mutuaria o vendedor que representa el apoderado", type: "text", group: "Apoderado", blankOk: true, fromCatalog: { catalog: "apoderados", field: "representa" } },
  { key: "apoderado.personeria", label: "Personería del apoderado", type: "longtext", group: "Apoderado", blankOk: true, fromCatalog: { catalog: "apoderados", field: "personeria" } },
  { key: "apoderado.vigencia", label: "Vigencia del apoderado", type: "date", group: "Apoderado", blankOk: true, fromCatalog: { catalog: "apoderados", field: "vigencia" } },
];

const ESCRITURA_FIELDS = fields.map((f) => f.key);

// ───────────── Informe final (cierre con el Conservador) ─────────────
// Un certificado del Conservador trae las cuatro inscripciones juntas: por eso cada dato se busca con
// rótulos compuestos («Fojas inscripción de dominio»); un rótulo suelto («Fojas») calzaría con las cuatro.
export const INSCRIPCIONES = [
  { id: "dominio", nombre: "Dominio", texto: "de dominio", rotulos: ["inscripción de dominio", "dominio"] },
  { id: "hipoteca", nombre: "Hipoteca", texto: "de hipoteca", rotulos: ["inscripción de hipoteca", "hipoteca"] },
  { id: "prohibicionAcreedor", nombre: "Prohibición acreedor", texto: "de prohibición a favor del acreedor", rotulos: ["prohibición acreedor", "prohibición del acreedor", "prohibición a favor del acreedor"] },
  { id: "prohibicionServiu", nombre: "Prohibición SERVIU", texto: "de prohibición a favor del SERVIU", rotulos: ["prohibición SERVIU", "prohibición del SERVIU", "prohibición a favor del SERVIU"] },
] as const;

const PARTES_INSCRIPCION = [
  { id: "fojas", label: "Fojas", rotulo: "Fojas" },
  { id: "numero", label: "Número", rotulo: "Número" },
  { id: "anio", label: "Año", rotulo: "Año" },
] as const;

const cbrKey = (inscripcion: string, parte: string) => `cbr.${inscripcion}.${parte}`;

const informeFields: FieldDef[] = [
  { key: "informe.fechaOtorgamiento", label: "Fecha de otorgamiento de la escritura", type: "date", group: "Informe final", required: true, humanReview: true, aliases: ["Fecha de la escritura", "Fecha escritura", "Fecha de otorgamiento", "Fecha otorgamiento", "Fecha de la escritura pública"] },
  // Las inscripciones nunca se completan por suposición: siempre de confirmación explícita
  ...INSCRIPCIONES.flatMap((ins) =>
    PARTES_INSCRIPCION.map(
      (p): FieldDef => ({
        key: cbrKey(ins.id, p.id),
        label: `${p.label} de la inscripción ${ins.texto}`,
        type: "text",
        group: "Inscripciones del Conservador",
        humanReview: true,
        hint: p.id === "anio" ? "Año de la inscripción, con 4 dígitos" : `${p.label} de la inscripción ${ins.texto}, tal como lo indica el Conservador`,
        aliases: ins.rotulos.flatMap((r) => [`${p.rotulo} ${r}`, `${p.rotulo} de ${r}`, `${p.rotulo} ${r.replace(/^inscripción /, "")}`, `${r} - ${p.rotulo}`, `${r} ${p.rotulo}`]).filter((a, i, all) => all.indexOf(a) === i),
      }),
    ),
  ),
  { key: "informe.observaciones", label: "Observaciones del informe", type: "longtext", group: "Informe final", humanReview: true, defaultValue: "La garantía se constituyó conforme a Derecho." },
  { key: "informe.lugar", label: "Lugar de emisión del informe", type: "text", group: "Informe final", hint: "Ciudad donde firma el abogado" },
  { key: "abogado.nombre", label: "Abogado que firma el informe", type: "text", group: "Informe final", required: true },
  // #66 RF-71: la carátula del Conservador y su enlace los anota la persona (sin alias: no se leen de los papeles) y no
  // bloquean la aprobación (`manual`: la lectura no los toca); no salen en el documento del informe
  { key: "conservador.caratula", label: "Número de carátula del Conservador", type: "text", group: "Carátula del Conservador", manual: true },
  { key: "conservador.enlaceSeguimiento", label: "Enlace de seguimiento de la carátula", type: "text", group: "Carátula del Conservador", manual: true },
];

const INFORME_CIERRE_FIELDS = [
  "operacion.numero",
  "comprador.nombre",
  "comprador.rut",
  "comprador2.tiene",
  "comprador2.nombre",
  "comprador2.rut",
  "credito.monto",
  "credito.tasa",
  "credito.plazo",
  "notario.nombre",
  "vendedor.nombre",
  "inmueble.tipo",
  "inmueble.unidad",
  "inmueble.direccion",
  "inmueble.comuna",
  "inmueble.rol",
  "mutuaria.nombre",
  "proyecto.conservador",
  ...informeFields.map((f) => f.key),
];

// ───────────── Envío a la notaría (#67 RF-81) ─────────────
/** Texto fijo del correo a la notaría (RF-81 · S4): la persona lo edita antes de confirmar */
const TEXTO_ENVIO_NOTARIA = "Estimados:\n\nAdjuntamos la escritura de esta operación para su revisión.\n\nSaludos cordiales.";

// ───────────── Correcciones que se repiten (#67 RF-82) ─────────────
/**
 * Campos que nunca se vuelven equivalencia (RF-82 · S3), además de los que el núcleo excluye por tipo (RUT, montos,
 * fechas, números y porcentajes): nombres de personas y entidades, deslindes, superficies e identificadores
 */
const SIN_EQUIVALENCIA = [
  // nombres de personas
  "comprador.nombre",
  "comprador.conyuge",
  `${SEGUNDO}.nombre`,
  `${SEGUNDO}.conyuge`,
  "fiador.nombre",
  "fiador.conyuge",
  "mandatario.nombre",
  "notario.nombre",
  "abogado.nombre",
  "mutuaria.representante",
  "proyecto.representanteVendedor",
  // nombres de entidades
  "vendedor.nombre",
  "mutuaria.nombre",
  "proyecto.nombre",
  "proyecto.conservador",
  "bancoAlzante",
  // deslindes y superficies
  "inmueble.deslindes",
  "inmueble.superficieTerreno",
  "inmueble.superficieConstruida",
  // identificadores (Respuesta RF-82 · P1)
  "operacion.numero",
  "inmueble.rol",
  "inmueble.unidad",
  "inmueble.estacionamiento",
  "inmueble.bodega",
  "credito.tablaDesarrollo",
  "resolucion.numero",
  "conservador.caratula",
  "conservador.enlaceSeguimiento",
  ...INSCRIPCIONES.flatMap((ins) => PARTES_INSCRIPCION.map((p) => cbrKey(ins.id, p.id))),
];

// ───────────── Gramática legal para la plantilla fija ─────────────
function estadoCivilTexto(estado: string | null | undefined, regimen: string | null | undefined, femenino: boolean): string {
  const a = femenino ? "a" : "o";
  switch (estado) {
    case "Soltero(a)":
      return `solter${a}`;
    case "Divorciado(a)":
      return `divorciad${a}`;
    case "Viudo(a)":
      return `viud${a}`;
    case "Conviviente civil":
      return "conviviente civil";
    case "Casado(a)":
      switch (regimen) {
        case "Separación total de bienes":
          return `casad${a} y separad${a} totalmente de bienes`;
        case "Participación en los gananciales":
          return `casad${a} bajo el régimen de participación en los gananciales`;
        case "Patrimonio reservado (art. 150)":
          return femenino ? "casada, actuando dentro de su patrimonio reservado conforme al artículo ciento cincuenta del Código Civil" : "casado";
        case "Sociedad conyugal":
          return `casad${a} y bajo el régimen de sociedad conyugal`;
        default:
          return `casad${a}`;
      }
    default:
      return "______";
  }
}

type Persona = Record<string, unknown>;

/**
 * Las etiquetas que arma `prepareEscritura` y los campos de los que salen (RF-58 · respuesta INT-1 · P1): al subir una
 * matriz, usar la etiqueta derivada da por presente su campo y no aparece como faltante. La numeración `n.*` no se
 * declara (sale del orden de cláusulas). Si `prepareEscritura` suma una etiqueta, va también aquí.
 */
const derivadasDeComprador = (p: string): Record<string, string[]> => ({
  [`${p}.don`]: [`${p}.genero`],
  [`${p}.domiciliado`]: [`${p}.genero`],
  [`${p}.elComprador`]: [`${p}.genero`],
  [`${p}.estadoCivilTexto`]: [`${p}.estadoCivil`, `${p}.regimen`, `${p}.genero`],
  [`${p}.compareceConyuge`]: [`${p}.estadoCivil`, `${p}.regimen`, `${p}.conyuge`],
  [`${p}.cedulaTexto`]: [`${p}.tipoCedula`],
  [`${p}.conyugeCedulaTexto`]: [`${p}.conyugeTipoCedula`],
});

const ESCRITURA_DERIVED_TAGS: Record<string, string[]> = {
  ...derivadasDeComprador("comprador"),
  ...derivadasDeComprador(SEGUNDO),
  "fiador.don": ["fiador.genero"],
  "fiador.domiciliado": ["fiador.genero"],
  "fiador.estadoCivilTexto": ["fiador.estadoCivil", "fiador.regimen", "fiador.genero"],
  "fiador.cedulaTexto": ["fiador.tipoCedula"],
  "mandatario.cedulaTexto": ["mandatario.tipoCedula"],
  // #96: concordancia del mandatario y del representante de la mutuaria con su tratamiento
  "mandatario.don": ["mandatario.genero"],
  "mandatario.elMandatario": ["mandatario.genero"],
  "mandatario.estadoCivilTexto": ["mandatario.estadoCivil", "mandatario.genero"],
  "mutuaria.representanteDon": ["mutuaria.representanteGenero"],
  "mutuaria.representanteEstadoCivilTexto": ["mutuaria.representanteEstadoCivil", "mutuaria.representanteGenero"],
  "inmueble.esDepartamento": ["inmueble.tipo"],
  "inmueble.esCasa": ["inmueble.tipo"],
  "inmueble.tieneEstacionamiento": ["inmueble.estacionamiento"],
  "inmueble.tieneBodega": ["inmueble.bodega"],
  "inmueble.tieneParticularidades": ["inmueble.particularidades"],
  tieneAlzamiento: ["bancoAlzante"],
  tieneMandatario: ["mandatario.nombre"],
  "subsidio.tieneDesglose": ["subsidio.base", "subsidio.integracion", "subsidio.captacion"],
};

/** RF-60 · S1: el texto de la cédula según su tipo; sin dato, `______` (ADR-010) */
function cedulaTexto(tipo: unknown): string {
  if (tipo === "Nacional") return "cédula nacional de identidad";
  if (tipo === "De extranjería") return "cédula de identidad para extranjeros";
  return "______";
}

/** #96: `true` si es femenino, `false` si es masculino y `null` sin tratamiento (no se deduce) */
function tratamiento(genero: unknown): boolean | null {
  if (genero === "Femenino") return true;
  if (genero === "Masculino") return false;
  return null;
}

/** Lo que la escritura deriva de un comprador: el primero y el segundo siguen la misma regla (RF-59) */
function prepararComprador(c: Persona) {
  const fem = c.genero === "Femenino";
  c.don = fem ? "doña" : "don";
  c.domiciliado = fem ? "domiciliada" : "domiciliado";
  c.elComprador = fem ? "la compradora" : "el comprador";
  c.estadoCivilTexto = estadoCivilTexto(c.estadoCivil as string, c.regimen as string, fem);
  // Regla a confirmar con el abogado: con sociedad conyugal el cónyuge comparece para autorizar
  c.compareceConyuge = c.estadoCivil === "Casado(a)" && c.regimen === "Sociedad conyugal" && !!c.conyuge;
  c.cedulaTexto = cedulaTexto(c.tipoCedula);
  c.conyugeCedulaTexto = cedulaTexto(c.conyugeTipoCedula);
}

function prepareEscritura(data: TemplateData): TemplateData {
  const c = (data.comprador ?? {}) as Persona;
  const f = (data.fiador ?? {}) as Persona;
  prepararComprador(c);
  // Sin segundo comprador (o en una operación guardada antes de RF-59) sus datos quedan como llegaron
  const c2 = data[SEGUNDO] as Persona | undefined;
  if (c2?.tiene) prepararComprador(c2);
  if (f.tiene) {
    const ff = f.genero === "Femenino";
    f.don = ff ? "doña" : "don";
    f.domiciliado = ff ? "domiciliada" : "domiciliado";
    f.estadoCivilTexto = estadoCivilTexto(f.estadoCivil as string, f.regimen as string, ff);
    f.cedulaTexto = cedulaTexto(f.tipoCedula);
  }
  const m = (data.mandatario ?? {}) as Persona;
  m.cedulaTexto = cedulaTexto(m.tipoCedula);
  // #96 · S2: sin tratamiento, la frase queda `______` (deducirlo sería inventar, ADR-010)
  const mf = tratamiento(m.genero);
  m.don = mf === null ? "______" : mf ? "doña" : "don";
  m.elMandatario = mf === null ? "______" : mf ? "la mandataria" : "el mandatario";
  m.estadoCivilTexto = mf === null ? "______" : estadoCivilTexto(m.estadoCivil as string, null, mf);
  data.mandatario = m;
  const mu = (data.mutuaria ?? {}) as Persona;
  const rf = tratamiento(mu.representanteGenero);
  mu.representanteDon = rf === null ? "______" : rf ? "doña" : "don";
  mu.representanteEstadoCivilTexto = rf === null ? "______" : estadoCivilTexto(mu.representanteEstadoCivil as string, null, rf);
  data.mutuaria = mu;
  const inm = (data.inmueble ?? {}) as Persona;
  inm.esDepartamento = inm.tipo === "Departamento";
  inm.esCasa = inm.tipo !== "Departamento";
  // tarea #95: «No tiene», «Sin», «N/A»… cuentan como que no hay
  inm.tieneEstacionamiento = hayUnidad(inm.estacionamiento);
  inm.tieneBodega = hayUnidad(inm.bodega);
  inm.tieneParticularidades = !!inm.particularidades;
  data.tieneAlzamiento = !!data.bancoAlzante;
  data.tieneMandatario = !!(data.mandatario as Persona | undefined)?.nombre;
  const sub = (data.subsidio ?? {}) as Persona;
  sub.tieneDesglose = !!(sub.base || sub.integracion || sub.captacion);

  // Numeración continua de cláusulas: si una cláusula no aplica, no queda un hueco
  const clauses = [
    "antecedentes",
    "objeto",
    "compraventa",
    "precio",
    "subsidio",
    "mutuo",
    "condiciones",
    "hipoteca",
    "seguros",
    ...(f.tiene ? ["fiador"] : []),
    ...(data.tieneMandatario ? ["mandatario"] : []),
    ...(data.tieneAlzamiento ? ["alzamiento"] : []),
    "sernac",
    "gastos",
    "domicilio",
  ];
  data.n = Object.fromEntries(clauses.map((k, i) => [k, ordinal(i + 1)]));
  return data;
}

/** El segundo comprador, solo si el interruptor está encendido (RF-59); si no, `null` */
function segundoDe(d: TemplateData): Persona | null {
  const c2 = d[SEGUNDO] as Persona | undefined;
  return c2?.tiene ? c2 : null;
}

/** «{nombre 1}» o, con segundo comprador y su nombre, «{nombre 1} y {nombre 2}» (RF-59 · S4) */
function fileNameComprador(d: TemplateData) {
  const primero = ((d.comprador as Persona | undefined)?.nombre as string) || "comprador";
  const segundo = segundoDe(d)?.nombre as string | undefined;
  return segundo ? `${primero} y ${segundo}` : primero;
}

const blank = (x: unknown) => (x === null || x === undefined || x === "" ? "______" : String(x));

/**
 * Informe final de la operación, determinista (plantilla fija: la IA nunca redacta).
 * borrador = acompañante de la escritura: las inscripciones aún no existen y quedan "______".
 */
function informeFinalBlocks(d: TemplateData, borrador: boolean): DocBlock[] {
  const v = blank;
  const c = (d.comprador ?? {}) as Persona;
  const c2 = segundoDe(d);
  const cr = (d.credito ?? {}) as Persona;
  const inm = (d.inmueble ?? {}) as Persona;
  const inf = (d.informe ?? {}) as Persona;
  const cbr = (d.cbr ?? {}) as Record<string, Persona | undefined>;
  const conservador = ((d.proyecto as Persona | undefined)?.conservador as string) || "Conservador de Bienes Raíces";
  const acreedor = (d.mutuaria as Persona | undefined)?.nombre;
  const numero = (d.operacion as Persona | undefined)?.numero;
  return [
    { type: "heading", level: 1, text: "INFORME FINAL DE OPERACIÓN" },
    ...(borrador ? [{ type: "notice" as const, text: "Borrador: los datos de inscripción del Conservador de Bienes Raíces están pendientes." }] : []),
    ...(acreedor || numero ? [{ type: "paragraph" as const, runs: [{ text: `Acreedor: ${v(acreedor)}. Operación N° ${v(numero)}.` }] }] : []),
    // RF-59 · S5: con segundo comprador, «I. Deudores» y sus dos filas; sin él, igual que antes
    { type: "heading", level: 2, text: c2 ? "I. Deudores" : "I. Deudor" },
    {
      type: "table",
      rows: [
        ["Nombre", v(c.nombre)],
        ["RUT", v(c.rut)],
        ...(c2
          ? [
              ["Nombre del segundo deudor", v(c2.nombre)],
              ["RUT del segundo deudor", v(c2.rut)],
            ]
          : []),
      ],
    },
    { type: "heading", level: 2, text: "II. Título de la operación" },
    {
      type: "table",
      header: ["Monto del mutuo", "Tasa anual", "Plazo"],
      rows: [[`${v(cr.monto)} UF`, `${v(cr.tasa)}%`, `${v(cr.plazo)} meses`]],
    },
    { type: "paragraph", runs: [{ text: `Escritura otorgada en la Notaría de ${v((d.notario as Persona | undefined)?.nombre)}, con fecha ${v(inf.fechaOtorgamiento)}. Vendedora: ${v((d.vendedor as Persona | undefined)?.nombre)}.` }] },
    { type: "heading", level: 2, text: "III. Inmueble" },
    { type: "paragraph", runs: [{ text: `${v(inm.tipo)} ${inm.tipo === "Departamento" ? "ubicado" : "ubicada"} en ${v(inm.direccion)}, ${v(inm.unidad)}, comuna de ${v(inm.comuna)}. Rol de avalúo ${v(inm.rol)}.` }] },
    { type: "heading", level: 2, text: "IV. Inscripciones en el Conservador de Bienes Raíces" },
    {
      type: "table",
      header: ["Inscripción", "Fojas", "Número", "Año"],
      rows: INSCRIPCIONES.map((ins) => [ins.nombre, v(cbr[ins.id]?.fojas), v(cbr[ins.id]?.numero), v(cbr[ins.id]?.anio)]),
    },
    { type: "paragraph", runs: [{ text: `El dominio se inscribe en el Registro de Propiedad; la hipoteca, en el Registro de Hipotecas y Gravámenes, y las prohibiciones, en el Registro de Interdicciones y Prohibiciones de Enajenar, todos del ${conservador}.` }] },
    { type: "heading", level: 2, text: "V. Observaciones" },
    { type: "paragraph", runs: [{ text: v(inf.observaciones) }] },
    { type: "paragraph", runs: [{ text: `${v(inf.lugar)}, ${v(d.hoy)}.` }], align: "right" },
    { type: "paragraph", runs: [{ text: "______________________________" }], align: "center" },
    { type: "paragraph", runs: [{ text: v((d.abogado as Persona | undefined)?.nombre), bold: true }], align: "center" },
    { type: "paragraph", runs: [{ text: "Abogado" }], align: "center" },
  ];
}

export const pack: Pack = {
  id: "juridico",
  name: "Escrituración",
  branding: {
    productName: "Escritura en un clic",
    tagline: "Tus escrituras de compraventa, leídas y revisadas por ti, sobre la matriz de tu estudio",
    jobNoun: { singular: "operación", plural: "operaciones" },
    locale: "es-CL",
    // Portada pública de venta (RF-53): sin cifras, porcentajes ni testimonios; el resguardo solo afirma lo que describe
    // capabase_core/docs/PRIVACIDAD.md. Borrador: lo corrige el responsable en la revisión
    venta: {
      titulo: "Tus escrituras de compraventa, leídas, revisadas por ti y listas para enviar a la notaría",
      bajada:
        "Sube la orden de escrituración y sus anexos. El sistema lee los datos, tú revisas cada uno y la escritura sale de la matriz de tu estudio, con el cotejo del visto bueno y el informe final de la operación.",
      entregables: {
        titulo: "Lo que entrega cada operación",
        items: [
          {
            titulo: "Escritura de compraventa",
            texto: "Se genera sobre la matriz de tu estudio con los datos que confirmaste. Lo que no está en los documentos queda en blanco para que lo completes.",
          },
          {
            titulo: "Cotejo del visto bueno",
            texto: "Compara el borrador que te devuelven con los datos aprobados y te muestra cada diferencia antes de responder.",
          },
          {
            titulo: "Informe final",
            texto: "Reúne las inscripciones del Conservador y los datos de la operación en un informe listo para revisar y entregar.",
          },
        ],
      },
      pasos: {
        titulo: "Cómo funciona",
        items: [
          {
            titulo: "Crea la operación y sube los documentos",
            texto: "La orden de escrituración, la hoja resumen del crédito, la resolución del subsidio y los certificados.",
          },
          { titulo: "Revisa los datos leídos", texto: "Cada dato muestra de dónde salió. Corriges lo que haga falta y lo confirmas." },
          { titulo: "Aprueba y descarga", texto: "Con tu aprobación se genera la escritura sobre tu matriz, lista para descargar en Word." },
        ],
      },
      regla: "La escritura sale de tu matriz; nada se envía sin tu aprobación.",
      resguardo: {
        titulo: "Tus datos, resguardados",
        items: [
          { titulo: "Cada estudio en su espacio", texto: "Los documentos y los datos de tu estudio nunca se muestran a otro estudio." },
          {
            titulo: "Tú decides cuánto se guardan",
            texto: "El administrador elige por cuánto tiempo se conservan las operaciones; al vencer el plazo se borran con los archivos que la app guardó en tu carpeta, o se anonimizan.",
          },
          {
            titulo: "Tus datos siguen siendo tuyos",
            texto:
              "Descargas cada documento cuando quieras y nos pides un archivo con todos los datos de tu estudio. Si te vas, pides la baja y los borramos del servicio; la política de privacidad detalla qué se conserva por un tiempo. Lo que quedó en tu carpeta de OneDrive o Google Drive lo administras tú.",
          },
        ],
      },
      preguntas: [
        {
          pregunta: "¿El sistema redacta la escritura?",
          respuesta: "No. La escritura sale de la matriz de tu estudio: el sistema solo lee los documentos y completa los datos que tú confirmas.",
        },
        { pregunta: "¿Puedo usar la matriz de mi estudio?", respuesta: "Sí. Un administrador sube la matriz en Word y desde ahí salen las escrituras de tu estudio." },
        { pregunta: "¿Qué pasa con un dato que no está en los documentos?", respuesta: "Queda en blanco y a la vista para que lo completes. Nunca se inventa." },
        {
          pregunta: "¿Cómo contrato?",
          respuesta: "Crea la cuenta de tu estudio y elige un plan cuando quieras. Si necesitas otras condiciones, escríbenos desde Contactar.",
        },
      ],
    },
  },
  // Términos de servicio y política de privacidad (RF-55): borrador sin aprobar, con los datos de la empresa en blanco
  legal: TEXTOS_LEGALES,
  extractionInstructions: [
    "Documentos de operaciones de compraventa de vivienda con mutuo hipotecario endosable y subsidio habitacional en Chile.",
    "La Orden de Escrituración (ODE) es el documento principal y prevalece ante diferencias; la hoja resumen confirma condiciones financieras.",
    "Montos en Unidades de Fomento (UF) con todos sus decimales. Las tasas en planillas pueden venir como fracción (0,063 = 6,3%).",
    "La nacionalidad 'OTRO' no es un gentilicio: déjala en null.",
    "Nunca completes deslindes, superficies ni datos de la resolución del subsidio por suposición.",
  ].join(" "),
  documentTypes: [
    { id: "ode", name: "Orden de escrituración (ODE)", keywords: ["ODE", "orden de escrituracion", "solicitud de escrituracion", "OrdenEscrituracion"], required: true },
    { id: "hoja-resumen", name: "Hoja resumen del crédito", keywords: ["hoja resumen", "HojaResumen", "resumen de cotizacion"] },
    { id: "resolucion-subsidio", name: "Resolución del subsidio", keywords: ["resolucion", "subsidio", "serviu"] },
    { id: "certificado", name: "Certificado (estado civil, matrimonio, no deuda)", keywords: ["certificado", "matrimonio", "nacimiento", "deudores de pensiones"] },
    { id: "anexo", name: "Anexo que se protocoliza", keywords: ["anexo"], extract: false },
    { id: "cedula", name: "Cédula de identidad", keywords: ["cedula", "carnet"] },
    {
      id: "inscripcion-cbr",
      name: "Certificado o copia de inscripción del Conservador",
      description: "Inscripciones de dominio, hipoteca y prohibiciones con sus fojas, número y año",
      keywords: ["inscripcion", "inscripciones", "conservador de bienes raices", "CBR", "fojas", "registro de propiedad", "registro de hipotecas", "copia de inscripcion"],
    },
  ],
  fields: [...fields, ...informeFields],
  // RF-62: la búsqueda de la lista también mira estos datos leídos; la lista muestra el segundo comprador (ningún RUT)
  searchFields: [
    "operacion.numero",
    "comprador.nombre",
    "comprador.rut",
    `${SEGUNDO}.nombre`,
    `${SEGUNDO}.rut`,
    "inmueble.rol",
    ...INSCRIPCIONES.map((ins) => cbrKey(ins.id, "fojas")),
  ],
  listFields: [`${SEGUNDO}.tiene`, `${SEGUNDO}.nombre`],
  catalogs: [
    {
      id: "mutuarias",
      name: "Mutuarias",
      singular: "Mutuaria",
      description: "Instituciones acreedoras: su representante y personería se insertan en cada escritura. Cada cambio queda versionado; las escrituras anteriores conservan el dato que tenían.",
      titleField: "nombre",
      fields: [
        { key: "nombre", label: "Razón social", type: "text", required: true },
        { key: "rut", label: "RUT", type: "rut", required: true },
        { key: "domicilio", label: "Domicilio", type: "text" },
        { key: "representante", label: "Representante", type: "text", required: true },
        { key: "representanteRut", label: "RUT del representante", type: "rut" },
        // #96: con el tratamiento, la escritura concuerda «don/doña» y el estado civil del representante
        { key: "representanteGenero", label: "Tratamiento del representante", type: "enum", options: ["Femenino", "Masculino"] },
        { key: "representanteNacionalidad", label: "Nacionalidad del representante", type: "text" },
        { key: "representanteEstadoCivil", label: "Estado civil del representante", type: "enum", options: ESTADOS_CIVILES },
        { key: "representanteProfesion", label: "Profesión del representante", type: "text" },
        { key: "personeria", label: "Personería del representante", type: "longtext", hint: "Escritura pública donde consta la personería" },
        { key: "correoVistoBueno", label: "Correo desde el que piden el visto bueno", type: "email" },
        // #66 RF-68: claves del cotejo «visto-bueno» separadas por coma, solo de su lista; se edita con una casilla por dato
        { key: "datosCotejo", label: "Datos que se cotejan", type: "text", hint: "Si no marcas ninguno, se cotejan todos los de la lista." },
        // RF-63: ids de los tipos de documento separados por coma; se edita con una casilla por tipo (lib/insumos.ts)
        { key: "insumosExigidos", label: "Insumos exigidos", type: "text", hint: "Si no marcas ninguno, se exige la ODE." },
      ],
      seed: [
        {
          nombre: "Administradora de Mutuos Ejemplo S.A.",
          rut: "76.543.210-3",
          domicilio: "Avenida Ejemplo 1234, oficina 501, comuna de Las Condes, Santiago",
          representante: "Representante de Ejemplo",
          representanteRut: "11.111.111-1",
          personeria: "La personería del representante consta en escritura pública de fecha ______, otorgada en la Notaría de ______.",
        },
      ],
    },
    {
      id: "proyectos",
      name: "Proyectos",
      singular: "Proyecto",
      description: "Conjuntos habitacionales: antecedentes del inmueble matriz, deslindes, superficies y representante del vendedor. Las superficies son obligatorias por norma.",
      titleField: "nombre",
      fields: [
        { key: "nombre", label: "Nombre del conjunto habitacional", type: "text", required: true },
        { key: "comuna", label: "Comuna", type: "text", required: true },
        { key: "conservador", label: "Conservador de Bienes Raíces", type: "text", required: true },
        { key: "antecedentes", label: "Antecedentes del inmueble matriz (títulos, loteo, permisos, recepción)", type: "longtext", required: true },
        { key: "deslindes", label: "Deslindes tipo de la unidad", type: "longtext" },
        { key: "superficieTerreno", label: "Superficie del terreno (m²)", type: "number", decimals: 2 },
        { key: "superficieConstruida", label: "Superficie construida (m²)", type: "number", decimals: 2 },
        { key: "representanteVendedor", label: "Representante del vendedor", type: "text", required: true },
        { key: "representanteVendedorRut", label: "RUT del representante del vendedor", type: "rut" },
        { key: "personeriaVendedor", label: "Personería del representante del vendedor", type: "longtext" },
        // RF-61: mutuarias asociadas, vendedor y unidades con su dirección y rol
        { key: "mutuarias", label: "Mutuarias asociadas", type: "refs", ref: { catalog: "mutuarias" } },
        { key: "vendedor", label: "Vendedor (razón social)", type: "text" },
        { key: "vendedorRut", label: "RUT del vendedor", type: "rut" },
        {
          key: "unidades",
          label: "Unidades",
          type: "rows",
          columns: [
            { key: "unidad", label: "Unidad", type: "text", required: true },
            { key: "direccion", label: "Dirección", type: "text" },
            { key: "rol", label: "Rol de avalúo", type: "text" },
            // #96: los datos propios de cada unidad; superficies y deslindes, si faltan, salen del proyecto
            { key: "superficieTerreno", label: "Superficie del terreno (m²)", type: "number" },
            { key: "superficieConstruida", label: "Superficie construida (m²)", type: "number" },
            { key: "deslindes", label: "Deslindes", type: "longtext" },
            { key: "piso", label: "Piso", type: "text" },
            { key: "torre", label: "Torre", type: "text" },
            { key: "manzana", label: "Manzana", type: "text" },
            { key: "tipo", label: "Tipo de casa", type: "text" },
            { key: "rolEstacionamiento", label: "Rol del estacionamiento", type: "text" },
            { key: "precioEstacionamiento", label: "Precio del estacionamiento", type: "money" },
            { key: "rolBodega", label: "Rol de la bodega", type: "text" },
            { key: "precioBodega", label: "Precio de la bodega", type: "money" },
          ],
        },
        // #96: datos de la vendedora y sus representantes, y los bancos alzantes que se proponen en la operación
        ...DEL_PROYECTO.map(([, key, label, type]) => ({ key, label, type })),
        { key: "bancosAlzantes", label: "Bancos alzantes asociados", type: "refs", ref: { catalog: "bancos-alzantes" } },
      ],
      seed: [
        {
          nombre: "Condominio Los Aromos Etapa 1",
          comuna: "Rancagua",
          conservador: "Conservador de Bienes Raíces de Rancagua",
          antecedentes:
            "La sociedad vendedora es dueña del inmueble matriz de mayor extensión inscrito a fojas ______ número ______ del Registro de Propiedad del año ______ del Conservador de Bienes Raíces de Rancagua. Por resolución de la Dirección de Obras Municipales se aprobó el loteo y se otorgó el permiso de edificación y la recepción definitiva de las obras.",
          deslindes: "NORTE: en ______ metros con ______; SUR: en ______ metros con ______; ORIENTE: en ______ metros con ______; PONIENTE: en ______ metros con ______.",
          superficieTerreno: "113.3",
          superficieConstruida: "67.02",
          representanteVendedor: "Representante Vendedor de Ejemplo",
          representanteVendedorRut: "22.222.222-2",
          personeriaVendedor: "La personería del representante de la vendedora consta en escritura pública de fecha ______.",
        },
      ],
    },
    // RF-61 · #96: la escritura los elige como opcionales y toma de ellos los datos del banco alzante y del apoderado
    {
      id: "bancos-alzantes",
      name: "Bancos alzantes",
      singular: "Banco alzante",
      titleField: "nombre",
      fields: [
        { key: "nombre", label: "Razón social", type: "text", required: true },
        { key: "rut", label: "RUT", type: "rut", required: true },
        { key: "representante", label: "Representante", type: "text", required: true },
        { key: "personeria", label: "Personería del representante", type: "longtext" },
      ],
    },
    {
      id: "apoderados",
      name: "Apoderados",
      singular: "Apoderado",
      titleField: "nombre",
      fields: [
        { key: "nombre", label: "Nombre", type: "text", required: true },
        { key: "rut", label: "RUT", type: "rut", required: true },
        { key: "representa", label: "Mutuaria o vendedor que representa", type: "text", required: true },
        { key: "personeria", label: "Personería", type: "longtext" },
        { key: "vigencia", label: "Vigencia", type: "date" },
      ],
    },
    // #67 RF-81: a quién se envía la escritura aprobada y generada; solo nombre y correo (Respuesta RF-81 · P1), sin semilla
    {
      id: "notarias",
      name: "Notarías",
      singular: "Notaría",
      titleField: "nombre",
      fields: [
        { key: "nombre", label: "Notaría", type: "text", required: true },
        { key: "correo", label: "Correo de la notaría", type: "email", required: true },
      ],
    },
  ],
  templates: [
    {
      id: "escritura",
      name: "Compraventa y mutuo hipotecario endosable",
      description: "Escritura de compraventa con mutuo hipotecario endosable, subsidio habitacional, hipoteca, prohibiciones y alzamiento. Plantilla fija: la IA solo lee los datos.",
      category: "Escrituras",
      icon: "Scale",
      inputHint: "ODE, hoja resumen, resolución del subsidio, certificados",
      outputHint: "Escritura en Word lista para notaría",
      mode: "fixed",
      review: "required",
      documentTypes: ["ode", "hoja-resumen", "resolucion-subsidio", "certificado", "anexo", "cedula"],
      fields: ESCRITURA_FIELDS,
      requires: [
        { catalog: "mutuarias", label: "Mutuaria" },
        { catalog: "proyectos", label: "Proyecto" },
        // #96: opcionales; sus datos salen `______` si no se eligen
        { catalog: "bancos-alzantes", label: "Banco alzante", required: false },
        { catalog: "apoderados", label: "Apoderado", required: false },
      ],
      // RF-58 · RN-10: se genera desde la matriz vigente de la mutuaria (y del proyecto, si la hay); el modelo del repo
      // queda solo para la operación de muestra
      matrixBy: { catalog: "mutuarias", optionalCatalog: "proyectos" },
      derivedTags: ESCRITURA_DERIVED_TAGS,
      // #93: una persona de la operación que la matriz vigente no trae avisa en la revisión, impide aprobar y no genera
      requiredPeople: [
        { field: "fiador.nombre", message: "La operación tiene fiador, pero la matriz no lo incluye. Sube una matriz con su cláusula o quita al fiador." },
        { field: "comprador2.nombre", message: "La operación tiene segundo comprador, pero la matriz no lo incluye. Sube una matriz con su cláusula o quita al segundo comprador." },
        { field: "mandatario.nombre", message: "La operación tiene mandatario, pero la matriz no lo incluye. Sube una matriz con su cláusula o quita al mandatario." },
      ],
      // RF-66: se crea soltando la ODE; el nombre de la operación es el del comprador y el lote agrupa por su RUT
      intake: { titleField: "comprador.nombre", groupField: "comprador.rut" },
      docxPath: path.join(process.cwd(), "plantillas", "escritura-compraventa-mutuo.docx"),
      prepare: prepareEscritura,
      fileName: (d) => `Compraventa ${fileNameComprador(d)}`,
      deliveryPath: (_d, ctx) => [ctx.catalogs.mutuarias?.nombre ?? "Mutuaria", ctx.catalogs.proyectos?.nombre ?? "Proyecto", "Operaciones individuales", ctx.job.name].join("/"),
      // #67 RF-81: la escritura aprobada y generada se envía en Word a una notaría del mantenedor, con este texto editable
      send: { catalog: "notarias", emailField: "correo", text: TEXTO_ENVIO_NOTARIA },
      companions: ["informe-final"],
      // #66 RF-71: el informe final se cierra en la misma operación con los papeles del Conservador; reemplaza al borrador
      // en la carpeta y coteja cada papel con la escritura
      closing: { templateId: "informe-final-cierre", replaces: "informe-final", compare: "inscripciones-cbr" },
    },
    {
      id: "informe-final",
      name: "Borrador del informe final",
      description: "Informe final de la operación con los datos ya conocidos; las inscripciones del Conservador quedan pendientes.",
      category: "Informes",
      icon: "FileCheck",
      mode: "fixed",
      review: "none",
      hidden: true,
      fileName: (d) => `Informe final (borrador) ${fileNameComprador(d)}`,
      deliveryPath: (_d, ctx) => [ctx.catalogs.mutuarias?.nombre ?? "Mutuaria", ctx.catalogs.proyectos?.nombre ?? "Proyecto", "Operaciones individuales", ctx.job.name].join("/"),
      renderBlocks: (d) => informeFinalBlocks(d, true),
    },
    {
      id: "informe-final-cierre",
      name: "Informe final de la operación",
      description: "Informe final completo con las inscripciones del Conservador de Bienes Raíces (dominio, hipoteca y prohibiciones). Se cierra en la misma operación de la escritura, con sus datos ya aprobados y los papeles del Conservador. Plantilla fija: la IA solo lee los datos.",
      category: "Informes",
      icon: "FileCheck",
      inputHint: "ODE u hoja resumen y certificado o copia de inscripción del Conservador",
      outputHint: "Informe final en Word listo para firmar",
      mode: "fixed",
      review: "required",
      // #66 RF-71: ya no se crea aparte desde la galería; las operaciones aparte ya creadas siguen abriendo y generando
      hidden: true,
      documentTypes: ["ode", "hoja-resumen", "inscripcion-cbr", "certificado"],
      fields: INFORME_CIERRE_FIELDS,
      requires: [
        { catalog: "mutuarias", label: "Mutuaria" },
        { catalog: "proyectos", label: "Proyecto" },
      ],
      renderBlocks: (d) => informeFinalBlocks(d, false),
      fileName: (d) => `Informe final ${fileNameComprador(d)}`,
      deliveryPath: (_d, ctx) => [ctx.catalogs.mutuarias?.nombre ?? "Mutuaria", ctx.catalogs.proyectos?.nombre ?? "Proyecto", "Operaciones individuales", ctx.job.name].join("/"),
    },
  ],
  validations: [
    {
      id: "suma-precio",
      description: "Crédito + ahorro + subsidio = precio",
      templates: ["escritura"],
      // tarea #95: lo que la regla necesita sigue obligatorio aunque la matriz no lo use
      fields: ["precio", "credito.monto", "ahorro", "subsidio.total"],
      check: (v) => {
        if (!v["precio"] || !v["credito.monto"] || !v["ahorro"] || !v["subsidio.total"]) return [];
        const suma = sumDecimals([v["credito.monto"], v["ahorro"], v["subsidio.total"]]);
        return equalDecimals(suma, v["precio"])
          ? []
          : [{ level: "error", field: "precio", code: "suma-precio", message: `El crédito, el ahorro y el subsidio suman ${suma.replace(".", ",")} UF y el precio es ${v["precio"].replace(".", ",")} UF` }];
      },
    },
    {
      id: "desglose-subsidio",
      description: "Subsidio base + bonos = subsidio total",
      templates: ["escritura"],
      fields: ["subsidio.total"],
      check: (v) => {
        const parts = [v["subsidio.base"], v["subsidio.integracion"], v["subsidio.captacion"]].filter(Boolean) as string[];
        if (!parts.length || !v["subsidio.total"]) return [];
        const suma = sumDecimals(parts);
        return equalDecimals(suma, v["subsidio.total"]) ? [] : [{ level: "error", field: "subsidio.total", code: "desglose", message: `El desglose del subsidio suma ${suma.replace(".", ",")} UF y el total es ${v["subsidio.total"].replace(".", ",")} UF` }];
      },
    },
    // #96 · S8: sumas que se avisan (no impiden aprobar)
    {
      id: "precio-por-unidad",
      description: "Vivienda + estacionamiento + bodega = precio",
      templates: ["escritura"],
      check: (v) => {
        if (!v["precio"] || !v["inmueble.precioVivienda"]) return [];
        const suma = sumDecimals([v["inmueble.precioVivienda"], v["inmueble.precioEstacionamiento"], v["inmueble.precioBodega"]].filter(Boolean) as string[]);
        return equalDecimals(suma, v["precio"])
          ? []
          : [{ level: "warning", field: "precio", code: "precio-por-unidad", message: `La vivienda, el estacionamiento y la bodega suman ${suma.replace(".", ",")} UF y el precio es ${v["precio"].replace(".", ",")} UF` }];
      },
    },
    {
      id: "monto-total-mutuo",
      description: "Monto del mutuo + interés del período de gracia = monto total del mutuo",
      templates: ["escritura"],
      check: (v) => {
        if (!v["credito.monto"] || !v["gracia.interes"] || !v["gracia.montoTotal"]) return [];
        const suma = sumDecimals([v["credito.monto"], v["gracia.interes"]]);
        return equalDecimals(suma, v["gracia.montoTotal"])
          ? []
          : [{ level: "warning", field: "gracia.montoTotal", code: "monto-total-mutuo", message: `El monto del mutuo y el interés del período de gracia suman ${suma.replace(".", ",")} UF y el monto total del mutuo es ${v["gracia.montoTotal"].replace(".", ",")} UF` }];
      },
    },
    {
      id: "rut-distintos",
      description: "Comprador y vendedor distintos",
      fields: ["comprador.rut", "vendedor.rut"],
      check: (v) => (v["comprador.rut"] && v["comprador.rut"] === v["vendedor.rut"] ? [{ level: "error", field: "vendedor.rut", message: "El RUT del vendedor es igual al del comprador" }] : []),
    },
    {
      id: "rangos",
      description: "Tasa y plazo razonables",
      fields: ["credito.tasa", "credito.plazo"],
      check: (v) => {
        const out = [];
        const tasa = Number(v["credito.tasa"]);
        if (v["credito.tasa"] && (tasa <= 0 || tasa > 20)) out.push({ level: "warning" as const, field: "credito.tasa", message: `La tasa ${v["credito.tasa"]}% parece fuera de rango` });
        const plazo = Number(v["credito.plazo"]);
        if (v["credito.plazo"] && (plazo < 12 || plazo > 480)) out.push({ level: "warning" as const, field: "credito.plazo", message: `El plazo de ${plazo} meses parece fuera de rango` });
        return out;
      },
    },
    {
      id: "inscripciones-cbr",
      description: "Las cuatro inscripciones del Conservador, con fojas, número y año de 4 dígitos",
      templates: ["informe-final-cierre"],
      check: (v) => {
        const out: Issue[] = [];
        for (const ins of INSCRIPCIONES) {
          const faltan = PARTES_INSCRIPCION.filter((p) => !v[cbrKey(ins.id, p.id)]?.trim());
          if (faltan.length) {
            out.push({
              level: "error",
              field: cbrKey(ins.id, faltan[0].id),
              code: "inscripcion-faltante",
              message: `Falta la inscripción ${ins.texto} del Conservador (${faltan.map((p) => p.label.toLowerCase()).join(", ")}). Complétala desde el certificado del Conservador: no puede quedar en blanco`,
            });
          }
          const anio = v[cbrKey(ins.id, "anio")]?.trim();
          if (anio && !/^\d{4}$/.test(anio)) {
            out.push({ level: "error", field: cbrKey(ins.id, "anio"), code: "inscripcion-anio", message: `Inscripción ${ins.texto}: el año "${anio}" no es válido; debe ser un número de 4 dígitos` });
          }
        }
        return out;
      },
    },
    {
      id: "enlace-seguimiento",
      description: "El enlace de seguimiento de la carátula empieza con http:// o https://",
      templates: ["informe-final-cierre"],
      check: (v) => {
        const enlace = v["conservador.enlaceSeguimiento"]?.trim();
        return enlace && !enlaceSeguro(enlace)
          ? [{ level: "error", field: "conservador.enlaceSeguimiento", code: "enlace-seguimiento", message: "El enlace de seguimiento debe empezar con https:// o http://" }]
          : [];
      },
    },
  ],
  // #66 RF-67: etapas de la operación, en orden; avanzan solas por estos hechos y una persona siempre puede corregirlas
  // (Respuesta INT-1 · P1). Los hechos del correo cotejado y de la respuesta enviada los registra el bloque del correo
  stages: [
    { id: "en_preparacion", label: "En preparación", next: "por_revisar" },
    { id: "por_revisar", label: "Por revisar", next: "escritura_lista", enters: [{ on: "status:pendiente_revision" }] },
    { id: "escritura_lista", label: "Escritura lista", next: "en_visto_bueno", enters: [{ on: "status:generada", templates: ["escritura"] }] },
    { id: "en_visto_bueno", label: "En visto bueno", next: "visto_bueno_dado", enters: [{ on: "compare-inbound:visto-bueno", from: ["con_reparos"] }] },
    { id: "con_reparos", label: "Con reparos", next: "en_visto_bueno", enters: [{ on: "reply-objected:visto-bueno" }] },
    { id: "visto_bueno_dado", label: "Visto bueno dado", next: "en_conservador", enters: [{ on: "reply-approved:visto-bueno" }] },
    { id: "en_conservador", label: "En el Conservador", next: "informe_final_listo", enters: [{ on: "field:conservador.caratula" }] },
    {
      id: "informe_final_listo",
      label: "Informe final listo",
      // el informe final aparte ya creado (`informe-final-cierre`) también llega aquí al generarse
      enters: [{ on: "closing:generada" }, { on: "status:generada", templates: ["informe-final-cierre"] }],
    },
  ],
  // #66 RF-69: el borrador de notaría que se reenvía a la dirección de la empresa se coteja solo en su operación de escritura;
  // remitentes autorizados: el correo de visto bueno de cada mutuaria (o un editor o admin de la empresa que reenvía)
  inbound: {
    compareId: "visto-bueno",
    templates: ["escritura"],
    senderCatalog: "mutuarias",
    senderField: "correoVistoBueno",
    matchFields: ["comprador.rut", "comprador.nombre"],
    reviewPath: "/operaciones/{id}/visto-bueno",
  },
  // #66 RF-72: las fechas con vencimiento que RF-72 nombra; las escribe el abogado (ningún campo las lee de los documentos)
  // y el aviso al responsable lleva a Inicio, donde están los próximos 14 días
  plazos: {
    tipos: [
      { id: "certificados-conservador", nombre: "Certificados del Conservador" },
      { id: "resolucion-subsidio", nombre: "Resolución del subsidio" },
      { id: "personerias", nombre: "Personerías" },
    ],
    enlace: "/inicio",
  },
  // #66 RF-74: el Excel de Operaciones trae los mismos datos que la lista (`filaOperacion`) y la vista mensual agrupa por
  // mutuaria; el resumen del día 1 lleva a `/reportes`
  reports: {
    groupBy: "mutuarias",
    path: "/reportes",
    columns: [
      { header: "Identificador", value: (j) => filaOperacion(j).identificador },
      { header: "Comprador", value: (j) => filaOperacion(j).comprador },
      { header: "Mutuaria", value: (j) => filaOperacion(j).mutuaria },
      { header: "Proyecto", value: (j) => filaOperacion(j).proyecto },
    ],
  },
  // #66 RF-75: 24 meses para las empresas nuevas (las existentes conservan su plazo) y, al anonimizar, se conservan la
  // mutuaria y el proyecto de cada operación
  defaultRetentionDays: 730,
  anonymizeKeeps: ["mutuarias", "proyectos"],
  // #67 RF-82: la misma corrección repetida tres veces se propone como equivalencia de la empresa, salvo en estos campos
  equivalences: { exclude: SIN_EQUIVALENCIA },
  // #67 RF-80: una operación entra a «Para la noche» solo con los insumos que exige su mutuaria (RF-63; sin mutuaria o sin
  // marcar ninguno, la ODE); los tipos son los de su plantilla, como en la pantalla de insumos
  missingInputs: (job, catalogos) => {
    const t = pack.templates.find((x) => x.id === job.templateId);
    const tipos = pack.documentTypes.filter((d) => !t?.documentTypes?.length || t.documentTypes.includes(d.id));
    return estadoInsumos(job.files, tipos, insumosExigidos(catalogos.mutuarias?.[CAMPO_INSUMOS_EXIGIDOS], tipos)).faltantes.map((d) => d.name);
  },
  // Trabajo de muestra (RF-32): la escritura con los documentos ficticios de `muestras/`; el borrador de notaría (cotejo)
  // y las inscripciones del Conservador (informe final) quedan fuera
  muestras: {
    templateId: "escritura",
    files: [
      "ODE ejemplo - Rojas Muñoz.xlsx",
      "Hoja resumen ejemplo - Rojas Muñoz.pdf",
      "Resolución subsidio ejemplo - Rojas Muñoz.pdf",
      "Anexo 1 - Productos conexos ejemplo.pdf",
    ].map((nombre) => path.join(process.cwd(), "muestras", "Operación de ejemplo", nombre)),
  },
  // RF-64: datos que se comparan entre ODE, hoja resumen y resolución; el estado civil, también contra el certificado.
  // El segundo comprador se cruza solo en los documentos que su RUT identifica (sin alias de lectura, RF-59)
  crossCheck: {
    fields: [
      ...["comprador.rut", "comprador.nombre", "precio", "credito.monto", "ahorro", "subsidio.total", "credito.plazo", "credito.tasa", "resolucion.numero", "resolucion.fecha"].map((key) => ({
        key,
        documentTypes: ["ode", "hoja-resumen", "resolucion-subsidio"],
      })),
      { key: "comprador.estadoCivil", documentTypes: ["ode", "hoja-resumen", "certificado"] },
    ],
    identityField: "comprador.rut",
    people: [
      {
        identityField: "comprador2.rut",
        fields: { "comprador.rut": "comprador2.rut", "comprador.nombre": "comprador2.nombre", "comprador.estadoCivil": "comprador2.estadoCivil" },
      },
    ],
  },
  compare: [
    {
      id: "visto-bueno",
      name: "Visto bueno del borrador de notaría",
      description: "Coteja el borrador que devuelve la notaría contra los datos aprobados de la operación.",
      // #66 RF-68: la lista por omisión (Respuesta RF-68 · P2); cada mutuaria elige dentro de ella en `datosCotejo`
      fields: [
        ...["comprador.nombre", "comprador.rut", "comprador.estadoCivil", "comprador2.nombre", "comprador2.rut", "comprador2.estadoCivil", "vendedor.rut", "inmueble.rol", "precio", "ahorro", "subsidio.total", "credito.monto", "credito.plazo", "credito.tasa", "credito.dividendo", "resolucion.numero"],
        ...["credito.cae", "comprador.regimen", "comprador2.regimen", "fiador.nombre", "fiador.rut", "fiador.estadoCivil", "fiador.regimen", "resolucion.fecha", "resolucion.region"],
      ],
      fieldsBy: { catalog: "mutuarias", field: "datosCotejo" },
      // #66 RF-70: sin correo de origen, o reenviado por un miembro, la respuesta va al correo de la mutuaria de la operación
      destinatario: "mutuarias.correoVistoBueno",
      approvalText: "Estimados:\n\nRevisado el borrador de escritura, se da visto bueno.\n\nSaludos cordiales.",
      observationsPrompt: "Redacta la respuesta del abogado a la mutuaria, en la misma cadena de correo, indicando que no se puede dar visto bueno todavía y enumerando las observaciones para que la notaría las corrija.",
    },
    {
      id: "inscripciones-cbr",
      name: "Cotejo del certificado del Conservador",
      description: "Coteja el certificado o copia de inscripción del Conservador contra los datos aprobados de la escritura: comprador, RUT, rol del inmueble y monto de la hipoteca.",
      fields: ["comprador.nombre", "comprador.rut", "comprador2.nombre", "comprador2.rut", "inmueble.rol", "credito.monto"],
      approvalText: "Revisado el certificado del Conservador de Bienes Raíces, el deudor, su RUT, el rol del inmueble y el monto de la hipoteca coinciden con la escritura.",
      observationsPrompt: "Redacta una nota breve del abogado que enumere las diferencias entre el certificado del Conservador y los datos de la escritura, para pedir su corrección antes de cerrar el informe final.",
    },
  ],
};
