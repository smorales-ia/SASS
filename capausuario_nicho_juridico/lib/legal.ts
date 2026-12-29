/**
 * Términos de servicio y política de privacidad del nicho jurídico (RF-55): propuesta completa, aún sin aprobar. Los
 * aprueba el responsable (con un abogado si quiere) cambiando `preliminar` a `false` y llenando los datos de la empresa,
 * que quedan en `______` (ADR-010). Al cambiar el texto, se sube `version` y se pone la fecha: cada persona acepta la
 * versión nueva la próxima vez que entra.
 *
 * Lo que dicen del tratamiento de datos sale de `capabase_core/docs/PRIVACIDAD.md` y del código; no nombran modelos ni
 * proveedores, salvo los que la persona elige conectar. Los precios y los límites no van aquí: viven en la consola.
 */
import type { PackLegal } from "@capabase/core";

const SIN_DATO = "______";

/** Los datos de quien presta el servicio: van en los dos textos y quedan en blanco hasta que el responsable los llene */
const DATOS_EMPRESA = [
  `Razón social: ${SIN_DATO}`,
  `RUT: ${SIN_DATO}`,
  `Domicilio: ${SIN_DATO}`,
  `Representante legal: ${SIN_DATO}`,
  `Correo de contacto: ${SIN_DATO}`,
];

export const TEXTOS_LEGALES: PackLegal = {
  version: "0.2",
  fecha: "2026-12-29",
  preliminar: true,
  terminos: [
    {
      titulo: "Quién presta el servicio",
      parrafos: [
        "Escritura en un clic es un servicio prestado por la siguiente empresa:",
        ...DATOS_EMPRESA,
        "En estos términos, «nosotros» es esa empresa y «tu estudio» es el estudio, la empresa o el abogado que contrata. Quien crea la cuenta declara que puede aceptar estos términos en nombre de su estudio.",
      ],
    },
    {
      titulo: "Qué es el servicio",
      parrafos: [
        "El servicio lee los documentos de cada operación que entrega tu estudio, te muestra los datos leídos para que los revises y, con tu aprobación, genera la escritura sobre la matriz de tu estudio. También compara el borrador que te devuelven con los datos aprobados y prepara el informe final de la operación.",
        "La lectura puede usar inteligencia artificial. Esa lectura solo propone datos: no redacta la escritura ni decide por ti. El texto sale de la matriz de tu estudio y se completa con los datos que tú confirmas.",
      ],
    },
    {
      titulo: "Qué no hace el servicio",
      parrafos: [
        "El servicio no presta asesoría legal, no estudia títulos, no reemplaza el criterio del abogado y no actúa ante notarías, conservadores ni otros organismos en nombre de tu estudio.",
        "La lectura automática puede equivocarse u omitir datos, sobre todo en documentos escaneados, incompletos o manuscritos. Por eso cada dato muestra de dónde salió y queda sujeto a tu revisión.",
      ],
    },
    {
      titulo: "Tu revisión y tu aprobación",
      parrafos: [
        "Tu estudio revisa y confirma los datos antes de generar un documento. Ningún documento se envía a un tercero sin que una persona de tu estudio lo confirme, y lo que no está en los documentos queda en blanco.",
        "El contenido final de cada escritura, y la decisión de usarla, firmarla o enviarla, corresponden al abogado que la revisa y la aprueba.",
      ],
    },
    {
      titulo: "Cuentas y accesos",
      parrafos: [
        "Cada persona entra con su propio correo, con contraseña o con su cuenta de Google. El administrador de tu estudio invita a las personas, define su rol y puede quitarles el acceso.",
        "Cuida tus datos de acceso y no los compartas. Puedes activar un segundo factor. Si crees que alguien más entró a tu cuenta, cambia la contraseña, cierra las demás sesiones desde la configuración y avísanos.",
      ],
    },
    {
      titulo: "Uso permitido",
      parrafos: [
        "Tu estudio se compromete a subir solo documentos que tiene derecho a usar y a respetar la ley, el secreto profesional y los derechos de las personas que aparecen en ellos.",
        "No está permitido intentar entrar a los datos de otro estudio, probar la seguridad sin nuestra autorización escrita, revender el acceso ni usar el servicio para fines ilícitos.",
      ],
    },
    {
      titulo: "Período de prueba",
      parrafos: [
        "Una cuenta nueva parte con 14 días de prueba gratuita. No pedimos tarjeta y la prueba no se convierte sola en un plan pagado.",
        "Al terminar la prueba, la cuenta queda en solo lectura: puedes ver y descargar tus operaciones y documentos, pero no crear ni generar otros hasta que elijas un plan. No borramos nada por el término de la prueba; sigue corriendo el plazo de conservación que eligió tu estudio.",
      ],
    },
    {
      titulo: "Planes, precios y pagos",
      parrafos: [
        "Los planes, con su precio mensual neto, su total con IVA y sus límites de operaciones y personas, se muestran en la página de planes. Antes de contratar ves el neto, el IVA y el total que se va a cobrar.",
        "El plan se paga por mes adelantado y se renueva cada mes hasta que lo canceles. El pago con tarjeta se hace en la página del procesador de pagos: no recibimos ni guardamos los datos de tu tarjeta. Si prefieres pagar por transferencia, escríbenos para coordinarlo. Cada pago tiene su factura.",
        "El límite de operaciones cuenta las que tu estudio crea en cada mes calendario; una operación ya procesada cuenta aunque después la borres. Al llegar al límite no cobramos de más: puedes esperar al mes siguiente o cambiar de plan. Algunas funciones, como el trabajo nocturno, no están incluidas en los planes ni en la prueba y se acuerdan aparte.",
        "Si cambiamos el precio de tu plan, te avisamos por correo con al menos 30 días de anticipación. El precio nuevo rige desde el período siguiente a ese aviso y puedes cancelar antes sin costo.",
      ],
    },
    {
      titulo: "Cambiar o cancelar tu plan",
      parrafos: [
        "Puedes cambiar o cancelar tu plan desde la configuración, sin multa ni explicación. El cambio de plan rige desde el próximo período y no se cobran diferencias. Para pasar a un plan con menos personas, primero quita las que sobran.",
        "La cancelación rige al terminar el período pagado: hasta ese día usas el servicio con normalidad y después la cuenta queda en solo lectura.",
      ],
    },
    {
      titulo: "Atraso en el pago",
      parrafos: [
        "Si no recibimos un pago, avisamos por correo a los administradores ese mismo día, a los 3 días y a los 7 días. Durante 10 días la cuenta sigue funcionando con normalidad.",
        "Si pasan esos 10 días sin pago, la cuenta queda suspendida en solo lectura: puedes ver y descargar tus operaciones y documentos, pero no crear ni generar otros. Se reactiva al recibir el pago. No borramos nada por falta de pago; sigue corriendo el plazo de conservación que eligió tu estudio.",
      ],
    },
    {
      titulo: "Devoluciones",
      parrafos: [
        "Si contrataste un plan por primera vez y te arrepientes, puedes pedir la devolución completa dentro de los 10 días siguientes al pago, siempre que tu estudio no haya creado operaciones desde ese pago.",
        "Devolvemos también los cobros duplicados o hechos por error y la parte del período en que el servicio no estuvo disponible por una causa nuestra. Fuera de esos casos y de los que fija la ley, un período ya iniciado no se devuelve.",
        "Pide la devolución al correo de contacto. La hacemos por el mismo medio de pago cuando es posible, a más tardar dentro de 45 días.",
      ],
    },
    {
      titulo: "Suspensión y término por nuestra parte",
      parrafos: [
        "Podemos suspender una cuenta por falta de pago, según lo indicado arriba, o por un uso que infrinja estos términos y ponga en riesgo a otras personas o al servicio. En ese segundo caso explicamos el motivo por correo, damos un plazo para corregirlo cuando la urgencia lo permite y levantamos la suspensión cuando se resuelve.",
        "Si dejamos de ofrecer el servicio, avisamos con al menos 60 días de anticipación para que descargues tus datos y devolvemos la parte no usada del período pagado.",
      ],
    },
    {
      titulo: "Baja de la cuenta",
      parrafos: [
        "Cancelar el plan no borra los datos. Para borrarlos, un administrador de tu estudio pide la baja al correo de contacto; confirmamos la solicitud con esa persona y la ejecutamos dentro de 10 días hábiles. Descarga antes lo que necesites: la baja no se puede deshacer.",
        "Si tienes un plan contratado, cancélalo antes de pedir la baja, para que no se genere otro cobro.",
        "La baja borra del servicio las personas, las operaciones, los documentos, las matrices y los ajustes de tu estudio. No borra los archivos que quedaron en tu propia carpeta de OneDrive o Google Drive: esos los administras tú. Lo que se conserva por un tiempo después de la baja está en la política de privacidad.",
      ],
    },
    {
      titulo: "Tus datos y tus documentos son tuyos",
      parrafos: [
        "Los documentos, las matrices y los datos que tu estudio sube o genera son de tu estudio o de sus clientes. Nos autorizas a tratarlos solo para prestar el servicio.",
        "Puedes descargar cada documento desde la aplicación y pedir al correo de contacto un archivo con todos los datos de tu estudio, sin costo. Lo entregamos dentro de 10 días hábiles a un administrador de la cuenta.",
        "La aplicación, su diseño y su código son nuestros o de quienes nos los licencian. Tu plan te da derecho a usarlos mientras esté vigente.",
      ],
    },
    {
      titulo: "Encargo de tratamiento de datos personales",
      parrafos: [
        "Tu estudio es el responsable de los datos personales que hay en sus documentos y nos encarga tratarlos. Esta sección es ese encargo por escrito.",
        "El objeto es prestar el servicio: guardar los documentos, leer sus datos, generar y comparar documentos, enviarlos cuando tú lo confirmas y dar soporte. Dura mientras exista la cuenta y hasta que se completen los borrados que describe la política de privacidad.",
        "Los datos son los que traen los documentos de una compraventa con financiamiento: identificación, contacto, estado civil y régimen matrimonial, situación económica y crédito, subsidio, y datos del inmueble. Corresponden a compradores, vendedores, sus cónyuges, representantes y otras personas que aparecen en esos documentos.",
        "Nos obligamos a tratarlos solo según tus instrucciones y para ese objeto, a guardar secreto sobre ellos incluso después de terminado el servicio, a aplicar las medidas de seguridad de la política de privacidad, a avisarte sin demora si una vulneración los afecta, a ayudarte a responder las solicitudes de las personas y a borrarlos o devolverlos al terminar.",
        "Tu estudio nos autoriza a encargar parte del tratamiento a las categorías de proveedores que indica la política de privacidad, solo para prestar el servicio, y seguimos respondiendo ante ti por ellos. Puedes pedir la lista vigente al correo de contacto. Si vamos a sumar o cambiar un proveedor que trate tus documentos, te avisamos con al menos 15 días de anticipación y puedes oponerte o cancelar.",
      ],
    },
    {
      titulo: "Confidencialidad y secreto profesional",
      parrafos: [
        "Sabemos que los documentos de tu estudio pueden estar protegidos por el secreto profesional. No los revelamos a terceros ni los revisamos por iniciativa propia; entramos solo si hace falta para darte soporte o si una autoridad competente lo ordena. En ese último caso te avisamos antes, salvo que la ley lo prohíba.",
        "Tu estudio decide qué documentos sube y, cuando corresponde, informa a sus clientes o les pide su autorización.",
      ],
    },
    {
      titulo: "Disponibilidad y responsabilidad",
      parrafos: [
        "Trabajamos para que el servicio esté disponible y resguardado, pero puede tener interrupciones por mantenciones, fallas o causas de terceros. Conserva en tu estudio los documentos originales y una copia de los que generes.",
        "Respondemos por los daños directos que cause nuestro incumplimiento. No respondemos por el contenido de un documento que tu estudio aprobó, por datos equivocados en los documentos que subió ni por fallas de servicios de terceros que tu estudio eligió conectar.",
        "Nuestra responsabilidad total se limita a lo que tu estudio pagó en los 12 meses anteriores al hecho o, si es mayor o estaba en prueba, a un mes del plan que tenía asignado. Este límite no se aplica en caso de dolo o culpa grave, ni a los derechos que la ley no permite limitar.",
      ],
    },
    {
      titulo: "Cambios a estos términos",
      parrafos: [
        "Si cambiamos estos términos o la política de privacidad, publicamos una versión nueva con su fecha y te pedimos aceptarla la próxima vez que entres. Si no estás de acuerdo, puedes cancelar tu plan y pedir tus datos y la baja.",
      ],
    },
    {
      titulo: "Ley aplicable y contacto",
      parrafos: [
        "Estos términos se rigen por la ley chilena. Nada de lo que dicen limita los derechos irrenunciables de tu estudio, incluidos los que la ley da a las micro y pequeñas empresas cuando contratan un servicio.",
        "Si hay un problema, escríbenos primero al correo de contacto para resolverlo. Si no llegamos a acuerdo, conocen los tribunales ordinarios de nuestro domicilio, salvo que la ley te permita elegir otro.",
      ],
    },
  ],
  privacidad: [
    {
      titulo: "Quién trata tus datos",
      parrafos: [
        "Tu estudio decide qué documentos sube, quién tiene acceso y cuánto tiempo se conservan: es el responsable de los datos personales que hay en ellos. Quien presta el servicio los trata por encargo de tu estudio:",
        ...DATOS_EMPRESA,
        "Esa misma empresa es responsable de los datos que usa por cuenta propia: los de las cuentas y accesos, los de facturación y los mensajes de contacto.",
      ],
    },
    {
      titulo: "Qué datos guardamos",
      parrafos: [
        "De las personas de tu estudio: nombre, correo, rol, fecha de alta y último ingreso, sus preferencias de avisos y la versión de estos textos que aceptaron. La contraseña se guarda solo como una huella irreversible. Si entran con Google, guardamos el identificador de esa cuenta; si activan el segundo factor, su clave cifrada.",
        "De cada operación: los documentos que se suben o que la app toma de la carpeta que tu estudio conecta, el texto y los datos leídos con su origen, las correcciones de la revisión, los documentos generados y el registro de quién hizo qué, incluidos los accesos a cada documento.",
        "Esos documentos pueden tener datos de compradores, vendedores, sus cónyuges y representantes: identificación, contacto, estado civil, situación económica, crédito, subsidio y datos del inmueble. Los recibimos de tu estudio o de quien tu estudio autoriza a enviarlos.",
        "De los correos que tu estudio reenvía a su dirección de entrada: el remitente, el asunto, la fecha y el archivo adjunto. No guardamos el texto del correo y nunca entramos a tu casilla.",
        "De cada ingreso: la fecha, la dirección IP y un resumen del dispositivo.",
        "De la facturación: razón social, RUT, giro, dirección y correo de facturación, tu plan, los pagos y sus facturas. Nunca los datos de tu tarjeta.",
        "De quien escribe desde la página de contacto: nombre, correo, empresa, teléfono si lo deja y el mensaje.",
      ],
    },
    {
      titulo: "Para qué los usamos",
      parrafos: [
        "Los documentos y sus datos, solo para prestar el servicio que tu estudio contrató: leerlos, generar y comparar documentos, enviarlos cuando tú lo confirmas y dar soporte. No los vendemos, no los usamos para publicidad ni para entrenar sistemas de inteligencia artificial.",
        "Los datos de cuentas, ingresos y facturación, para dar acceso, avisarte de lo que pasa en tu cuenta, cobrar tu plan, cumplir la ley y cuidar la seguridad del servicio. Los mensajes de contacto, para responderlos.",
        "Si llegaste desde nuestro sitio de ventas, le avisamos a ese sitio cuando creas la cuenta, contratas un plan o se cierra tu cancelación. Enviamos tu correo, el plan, el identificador de la cuenta y la fecha en que aceptaste la política, para unirlo con el contacto que ya nos habías dejado. No enviamos documentos, operaciones ni datos de tus clientes. Si no llegaste desde ahí, no se envía nada.",
        "Tratamos los documentos por el encargo de tu estudio; los datos de cuentas, ingresos y facturación, para cumplir el contrato y nuestras obligaciones legales; y los mensajes de contacto, porque quien escribe nos pide una respuesta. La aplicación no toma decisiones automáticas sobre las personas.",
      ],
    },
    {
      titulo: "Quién más los procesa",
      parrafos: [
        "Usamos proveedores que tratan datos por nuestra cuenta y solo para prestar el servicio: el alojamiento de la aplicación, su base de datos y sus archivos; la lectura automática, que recibe el texto o la imagen de los documentos de cada operación cuando está activada; el envío y la recepción de correos; el procesador de pagos, cuando pagas tu plan; y el registro de errores, que recibe datos técnicos de la falla, sin el contenido de tus documentos.",
        "También intervienen los servicios que tú eliges: Google, si entras con esa cuenta, y OneDrive o Google Drive, si tu estudio conecta su carpeta. Ahí rigen las condiciones que tienes con ellos. Ninguno recibe tu contraseña.",
        "Si llegaste desde nuestro sitio de ventas, también los procesan ese sitio y su sistema de gestión de contactos.",
        "Fuera de eso, un tercero recibe un documento solo si una persona de tu estudio confirma el envío. Quien tiene un enlace de seguimiento ve el nombre de tu estudio, el código de la operación, su etapa y sus fechas, no los documentos; el enlace vence a los 90 días y puedes anularlo antes.",
      ],
    },
    {
      titulo: "Datos fuera de Chile",
      parrafos: [
        "El servicio y sus archivos se alojan en Estados Unidos, y algunos de los proveedores indicados pueden tratar datos en otros países. Esos países pueden tener reglas de protección de datos distintas de las chilenas.",
        "Al usar el servicio, tu estudio nos instruye a tratar los datos en esos lugares para prestarlo. Puedes pedir al correo de contacto la lista vigente de proveedores, con su país y sus condiciones de resguardo.",
      ],
    },
    {
      titulo: "Cómo los protegemos",
      parrafos: [
        "Los datos de cada estudio están separados de los demás. La conexión con la aplicación va cifrada, el acceso depende del rol de cada persona, los intentos de ingreso repetidos se bloquean y cada persona puede activar un segundo factor. La bitácora registra las acciones de tu estudio y los accesos a los documentos.",
        "Si nuestro soporte necesita entrar a la cuenta de tu estudio, lo hace en solo lectura, en sesiones de hasta 30 minutos y con un motivo escrito, que queda en tu bitácora y se avisa a los administradores.",
        "Hacemos un respaldo diario de la base de datos. Ese respaldo no incluye los archivos, así que conserva los originales en tu estudio.",
        "Ningún sistema es infalible. Si una vulneración afecta tus datos, avisamos sin demora a los administradores de tu estudio qué pasó, qué datos alcanzó y qué medidas tomamos.",
      ],
    },
    {
      titulo: "Cuánto tiempo los guardamos",
      parrafos: [
        "Las operaciones, con sus documentos, se conservan el plazo que elige el administrador de tu estudio: 24 meses si no lo cambia, contados desde la última modificación de cada operación. Al vencer, se borran con los archivos que la app guardó en tu carpeta o, si así lo elige, se anonimizan y se conservan solo fechas, mutuaria, proyecto y tiempos de cada etapa. También puede elegir conservarlas sin plazo.",
        "En tu carpeta de OneDrive o Google Drive, al vencer el plazo o al borrar una operación, se borran solo los archivos que la app creó y que nadie cambió, mientras siga conectada; los demás los administras tú.",
        "La bitácora de tu estudio se guarda un año, y los accesos a un documento, mientras exista su operación. Los ingresos, hasta 30 días después de que vence la sesión. Los correos recibidos que nadie asocia a una operación, 30 días. Los mensajes de contacto, doce meses. Los cobros y sus facturas, el tiempo que exige la ley tributaria.",
        "Los respaldos de la base de datos se reemplazan de forma escalonada: un dato borrado deja de estar en ellos en unas 8 semanas.",
      ],
    },
    {
      titulo: "Qué pasa si das de baja la cuenta",
      parrafos: [
        "La baja borra del servicio las personas, las operaciones, los documentos, los correos recibidos, las matrices, la bitácora y los ajustes de tu estudio.",
        "Quedan por un tiempo los respaldos, hasta que se reemplazan; los cobros y sus facturas, por obligación tributaria; y el registro de las acciones de nuestro equipo sobre la cuenta, que no lleva nombres ni correos de las personas de tu estudio.",
        "La baja no borra los archivos que la app dejó en tu carpeta de OneDrive o Google Drive: quedan ahí y los administras tú. Si quieres que se borren, elimina las operaciones antes de pedir la baja, con la cuenta activa y la carpeta conectada. Para quitar el permiso de acceso, hazlo también en la configuración de esa cuenta.",
      ],
    },
    {
      titulo: "Tus derechos",
      parrafos: [
        "Puedes pedir, sin costo, saber qué datos tuyos tenemos, corregirlos, eliminarlos, bloquearlos o recibir una copia, y oponerte a un uso, en los casos y con los límites que fija la ley. Escribe al correo de contacto; podemos pedirte acreditar tu identidad y respondemos dentro del plazo legal.",
        "Si tus datos aparecen en los documentos de un estudio, dirígete a ese estudio, que es el responsable. Si nos escribes a nosotros, le enviamos tu solicitud y lo ayudamos a responderla.",
        "El administrador de tu estudio puede descargar los documentos desde la aplicación y pedir al correo de contacto un archivo con todos los datos del estudio o la baja de la cuenta.",
        "Si no respondemos o no estás de acuerdo con la respuesta, puedes reclamar ante los tribunales y, cuando entre en funciones, ante la Agencia de Protección de Datos Personales.",
      ],
    },
    {
      titulo: "Cookies",
      parrafos: ["Usamos solo las cookies necesarias para mantener tu sesión abierta y completar tu ingreso. No usamos cookies de publicidad ni de seguimiento."],
    },
    {
      titulo: "Cambios a esta política",
      parrafos: [
        "Si cambiamos esta política, publicamos una versión nueva con su fecha y te pedimos aceptarla la próxima vez que entres.",
      ],
    },
  ],
};
