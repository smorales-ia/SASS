/**
 * Tarea 82 · C15: la política de privacidad dice el aviso al sitio de ventas (texto de la Respuesta P1).
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { TEXTOS_LEGALES } from "./legal";

const AVISO =
  "Si llegaste desde nuestro sitio de ventas, le avisamos a ese sitio cuando creas la cuenta, contratas un plan o se cierra tu cancelación. Enviamos tu correo, el plan, el identificador de la cuenta y la fecha en que aceptaste la política, para unirlo con el contacto que ya nos habías dejado. No enviamos documentos, operaciones ni datos de tus clientes. Si no llegaste desde ahí, no se envía nada.";
const PROCESAN = "Si llegaste desde nuestro sitio de ventas, también los procesan ese sitio y su sistema de gestión de contactos.";

const parrafosDe = (parte: string) => {
  const secciones = TEXTOS_LEGALES.privacidad.filter((s) => s.titulo.includes(parte));
  expect(secciones, `secciones con «${parte}»`).toHaveLength(1);
  return secciones[0].parrafos;
};

describe("tarea 82 · política de privacidad y embudo", () => {
  it("C15 · la política dice el aviso al sitio de ventas", () => {
    expect(parrafosDe("Para qué")).toContain(AVISO);
    expect(parrafosDe("Quién más").some((p) => p.includes(PROCESAN))).toBe(true);

    const todos = TEXTOS_LEGALES.privacidad.flatMap((s) => s.parrafos);
    for (const p of todos.filter((x) => x.includes("otro fin"))) expect(p).toContain("sitio de ventas");
    for (const p of todos) {
      expect(p).not.toContain("HubSpot");
      expect(p).not.toContain("Supabase");
    }
    expect(TEXTOS_LEGALES.preliminar).toBe(true);
  });
});

type Documento = "terminos" | "privacidad";

/** Los párrafos de la única sección con ese título exacto */
const seccion = (documento: Documento, titulo: string) => {
  const halladas = TEXTOS_LEGALES[documento].filter((s) => s.titulo === titulo);
  expect(halladas, `secciones «${titulo}» en ${documento}`).toHaveLength(1);
  return halladas[0].parrafos;
};

const todos = (documento: Documento) => TEXTOS_LEGALES[documento].flatMap((s) => s.parrafos);

const sinFrase = (documentos: Documento[], frase: string) => {
  for (const documento of documentos) {
    for (const p of todos(documento)) expect(p, `${documento}: «${frase}»`).not.toContain(frase);
  }
};

const BAJA =
  "Cancelar el plan no borra los datos. El administrador da de baja la cuenta desde Configuración → Privacidad. La baja es inmediata, cancela el cobro en la pasarela y no se puede deshacer; descarga antes lo que necesites.";
const BAJA_BORRA =
  "La baja borra del servicio las personas, las operaciones, los documentos, las matrices y los ajustes de tu estudio. No borra los archivos que quedaron en tu propia carpeta de OneDrive o Google Drive: esos los administras tú. Lo que se conserva por un tiempo después de la baja está en la política de privacidad.";
const DESCARGA =
  "El administrador descarga todos los datos desde Configuración → Privacidad en cualquier momento. Si no puede, lo pide al correo de contacto y se entrega en 10 días hábiles.";
const NO_DISPONIBLE =
  "Devolvemos también los cobros duplicados o hechos por error y la parte del período en que el servicio no estuvo disponible por más de 24 horas seguidas por una causa nuestra. Fuera de esos casos y de los que fija la ley, un período ya iniciado no se devuelve.";
const PROVEEDORES =
  "Tu estudio nos autoriza a encargar parte del tratamiento a las categorías de proveedores que indica la política de privacidad, solo para prestar el servicio, y seguimos respondiendo ante ti por ellos. Puedes pedir la lista vigente al correo de contacto. Si vamos a sumar o cambiar un proveedor que trate tus documentos, te avisamos con al menos 15 días de anticipación, salvo urgencia de seguridad o continuidad, en cuyo caso avisamos apenas se haga. Puedes oponerte, lo que equivale a cancelar tu plan con devolución de la parte no usada del período pagado.";
const TOPE =
  "Nuestra responsabilidad total se limita a lo que tu estudio pagó en los 12 meses anteriores al hecho o, si es mayor o estaba en prueba, a ______ UF. Este límite no se aplica en caso de dolo o culpa grave, ni a los derechos que la ley no permite limitar.";
const PRECIOS =
  "Los planes, con su precio mensual neto y su total con IVA, o «A convenir», y sus límites de operaciones y personas, se muestran en la página de planes. Antes de contratar ves el neto, el IVA y el total que se va a cobrar.";
const RECLAMO =
  "Si no respondemos o no estás de acuerdo con la respuesta, puedes reclamar ante la Agencia de Protección de Datos Personales o ante los tribunales.";

describe("tarea 151 · términos y privacidad alineados con la app", () => {
  it("C1 · la baja se hace desde Privacidad y es inmediata", () => {
    expect(seccion("terminos", "Baja de la cuenta")).toEqual([BAJA, BAJA_BORRA]);
    sinFrase(["terminos"], "ejecutamos dentro de 10 días hábiles");
    sinFrase(["terminos"], "cancélalo antes de pedir la baja");
  });

  it("C2 · la descarga de todos los datos se hace desde Privacidad", () => {
    expect(seccion("terminos", "Tus datos y tus documentos son tuyos")).toEqual([
      "Los documentos, las matrices y los datos que tu estudio sube o genera son de tu estudio o de sus clientes. Nos autorizas a tratarlos solo para prestar el servicio.",
      DESCARGA,
      "La aplicación, su diseño y su código son nuestros o de quienes nos los licencian. Tu plan te da derecho a usarlos mientras esté vigente.",
    ]);
    const derechos = seccion("privacidad", "Tus derechos");
    expect(derechos).toHaveLength(4);
    expect(derechos.slice(0, 3)).toEqual([
      "Puedes pedir, sin costo, saber qué datos tuyos tenemos, corregirlos, eliminarlos, bloquearlos o recibir una copia, y oponerte a un uso, en los casos y con los límites que fija la ley. Escribe al correo de contacto; podemos pedirte acreditar tu identidad y respondemos dentro del plazo legal.",
      "Si tus datos aparecen en los documentos de un estudio, dirígete a ese estudio, que es el responsable. Si nos escribes a nosotros, le enviamos tu solicitud y lo ayudamos a responderla.",
      DESCARGA,
    ]);
    sinFrase(["terminos", "privacidad"], "Lo entregamos dentro de 10 días hábiles");
    sinFrase(["terminos", "privacidad"], "un archivo con todos los datos del estudio o la baja de la cuenta");
  });

  it("C3 · no disponible son más de 24 horas seguidas", () => {
    expect(seccion("terminos", "Devoluciones")[1]).toBe(NO_DISPONIBLE);
  });

  it("C4 · proveedor nuevo con excepción de urgencia", () => {
    expect(seccion("terminos", "Encargo de tratamiento de datos personales")[4]).toBe(PROVEEDORES);
  });

  it("C5 · piso del tope en UF sin monto", () => {
    expect(seccion("terminos", "Disponibilidad y responsabilidad")[2]).toBe(TOPE);
    sinFrase(["terminos"], "un mes del plan");
  });

  it("C6 · precio neto y total con IVA o A convenir, sin dólares", () => {
    expect(seccion("terminos", "Planes, precios y pagos")[0]).toBe(PRECIOS);
    for (const p of [...todos("terminos"), ...todos("privacidad")]) expect(p).not.toMatch(/usd|us\$|dólar/i);
  });

  it("C7 · reclamo ante la Agencia sin condición", () => {
    expect(seccion("privacidad", "Tus derechos")[3]).toBe(RECLAMO);
    sinFrase(["privacidad"], "cuando entre en funciones");
  });

  it("C8 · la baja y la descarga existen en Configuración → Privacidad", () => {
    const raiz = path.join(__dirname, "..", "..");
    const comun = path.join(raiz, "capa_estructura_sass", "src", "componentes", "configuracion");
    const datos = readFileSync(path.join(comun, "seccion-tus-datos.tsx"), "utf8");
    expect(datos).toContain("Descargar todos los datos");
    expect(datos).toContain("Dar de baja la cuenta");
    expect(readFileSync(path.join(comun, "configuracion-marco.tsx"), "utf8")).toContain(
      'etiqueta: "Privacidad", href: "/configuracion/privacidad"',
    );
    expect(existsSync(path.join(__dirname, "..", "app", "(app)", "configuracion", "privacidad", "page.tsx"))).toBe(true);
  });

  it("C9 · versión, borrador y plazos que no cambian", () => {
    expect(TEXTOS_LEGALES.version).toBe("0.2");
    expect(TEXTOS_LEGALES.fecha).toBe("2026-12-29");
    expect(TEXTOS_LEGALES.preliminar).toBe(true);
    const plazos: [Documento, string, string][] = [
      ["terminos", "Devoluciones", "dentro de los 10 días siguientes al pago"],
      ["terminos", "Devoluciones", "a más tardar dentro de 45 días"],
      ["terminos", "Planes, precios y pagos", "al menos 30 días de anticipación"],
      ["terminos", "Suspensión y término por nuestra parte", "al menos 60 días de anticipación"],
      ["terminos", "Período de prueba", "14 días de prueba gratuita"],
      ["terminos", "Atraso en el pago", "Durante 10 días"],
      ["privacidad", "Cuánto tiempo los guardamos", "24 meses si no lo cambia"],
      ["privacidad", "Cuánto tiempo los guardamos", "en unas 8 semanas"],
    ];
    for (const [documento, titulo, plazo] of plazos) {
      expect(seccion(documento, titulo).join("\n"), `${titulo}: ${plazo}`).toContain(plazo);
    }
    for (const documento of ["terminos", "privacidad"] as const) {
      expect(todos(documento)).toContain("Razón social: ______");
      expect(todos(documento)).toContain("Correo de contacto: ______");
    }
  });
});
