/**
 * Términos de servicio y política de privacidad del nicho jurídico (RF-55): textos de partida, en borrador. Los aprueba
 * el responsable (con un abogado si quiere) cambiando `preliminar` a `false` y llenando los datos de la empresa, que
 * quedan en `______` (ADR-010). Al cambiar el texto, se sube `version` y se pone la fecha: cada persona acepta la versión
 * nueva la próxima vez que entra.
 *
 * Lo que dicen del tratamiento de datos sale de `capabase_core/docs/PRIVACIDAD.md`; no nombran modelos ni proveedores.
 */
import type { PackLegal } from "@capabase/core";

const SIN_DATO = "______";

/** Los datos de quien presta el servicio: van en los dos textos y quedan en blanco hasta que el responsable los llene */
const DATOS_EMPRESA = [`Razón social: ${SIN_DATO}`, `RUT: ${SIN_DATO}`, `Domicilio: ${SIN_DATO}`, `Correo de contacto: ${SIN_DATO}`];

export const TEXTOS_LEGALES: PackLegal = {
  version: "0.1",
  fecha: "2026-12-22",
  preliminar: true,
  terminos: [
    {
      titulo: "Quién presta el servicio",
      parrafos: ["Escritura en un clic es un servicio prestado por la siguiente empresa:", ...DATOS_EMPRESA],
    },
    {
      titulo: "Qué es el servicio",
      parrafos: [
        "El servicio lee los documentos de cada operación que sube tu estudio, te muestra los datos leídos para que los revises y genera la escritura sobre la matriz de tu estudio, el cotejo del visto bueno y el informe final.",
        "El sistema no redacta la escritura: la plantilla es la de tu estudio y solo se completa con los datos que tú confirmas.",
      ],
    },
    {
      titulo: "Tu revisión y tu aprobación",
      parrafos: [
        "Tu estudio revisa y confirma cada dato antes de generar un documento. Nada se envía ni se entrega sin tu aprobación, y lo que no está en los documentos queda en blanco.",
        "El contenido final de cada escritura es responsabilidad del abogado que la revisa y la aprueba.",
      ],
    },
    {
      titulo: "Cuentas y accesos",
      parrafos: [
        "Cada persona entra con su propio correo. El administrador de tu estudio invita a las personas, define su rol y puede quitarles el acceso.",
        "Cuida tu contraseña y no la compartas. Si crees que alguien más entró a tu cuenta, cámbiala y cierra las demás sesiones desde la configuración.",
      ],
    },
    {
      titulo: "Planes y pagos",
      parrafos: [
        "Los precios de cada plan se muestran en la página de planes, más IVA. Puedes cambiar o cancelar tu plan desde la configuración; la cancelación rige al terminar el período pagado.",
        "Si un pago no se recibe, la cuenta queda en solo lectura: puedes ver y exportar tus datos hasta regularizarlo.",
      ],
    },
    {
      titulo: "Cambios a estos términos",
      parrafos: ["Si cambiamos estos términos, publicamos una versión nueva con su fecha y te pedimos aceptarla la próxima vez que entres."],
    },
  ],
  privacidad: [
    {
      titulo: "Quién trata tus datos",
      parrafos: [
        "Tu estudio decide qué documentos sube, quién tiene acceso y cuánto tiempo se conservan. Quien presta el servicio trata esos datos por encargo de tu estudio:",
        ...DATOS_EMPRESA,
      ],
    },
    {
      titulo: "Qué datos guardamos",
      parrafos: [
        "De las personas de tu estudio: nombre, correo, rol, fecha de alta y último ingreso, y la versión de estos textos que aceptaron. La contraseña se guarda solo como una huella irreversible.",
        "De cada operación: los documentos que se suben, los datos leídos con su origen, las correcciones de la revisión y los documentos generados.",
        "De cada ingreso: la fecha, la dirección IP y un resumen del dispositivo.",
        "De quien escribe desde la página de contacto: nombre, correo, empresa, teléfono si lo deja y el mensaje.",
      ],
    },
    {
      titulo: "Para qué los usamos",
      parrafos: [
        "Solo para leer los documentos y generar los documentos que tu estudio pide, avisarte de lo que pasa en tu cuenta, responder los mensajes de contacto, cobrar tu plan y, si llegaste desde nuestro sitio de ventas, avisarle a ese sitio. No los usamos para otro fin.",
        "Si llegaste desde nuestro sitio de ventas, le avisamos a ese sitio cuando creas la cuenta, contratas un plan o se cierra tu cancelación. Enviamos tu correo, el plan, el identificador de la cuenta y la fecha en que aceptaste la política, para unirlo con el contacto que ya nos habías dejado. No enviamos documentos, operaciones ni datos de tus clientes. Si no llegaste desde ahí, no se envía nada.",
      ],
    },
    {
      titulo: "Quién más los procesa",
      parrafos: [
        "El proveedor de hosting donde corre el servicio y, si la lectura automática de documentos está activada, el proveedor que lee el texto de los documentos de cada operación. También los procesan el proveedor que envía los correos del servicio, el proveedor de pago cuando pagas tu plan y, si entras con Google, Google, que confirma tu identidad. Si llegaste desde nuestro sitio de ventas, también los procesan ese sitio y su sistema de gestión de contactos. Ninguno recibe tu contraseña.",
      ],
    },
    {
      titulo: "Cuánto tiempo los guardamos",
      parrafos: [
        "Las operaciones, con sus documentos, se conservan el plazo que elige el administrador de tu estudio; al vencer, se borran con los archivos que la app guardó en tu carpeta o, si así lo elige, se anonimizan y se conservan solo fechas, mutuaria, proyecto y tiempos de cada etapa. En tu carpeta de OneDrive o Google Drive se borran solo los archivos que la app creó y que nadie cambió, mientras siga conectada; los demás los administras tú.",
        "Los mensajes de contacto se borran a los doce meses. Los cobros y sus facturas se guardan el tiempo que exige la ley tributaria.",
      ],
    },
    {
      titulo: "Tus derechos",
      parrafos: [
        "El administrador de tu estudio puede descargar todos sus datos en un archivo y dar de baja la cuenta, lo que borra las personas, las operaciones y los documentos.",
        "Para cualquier otra solicitud sobre tus datos, escríbenos al correo de contacto indicado arriba.",
      ],
    },
  ],
};
