# Privacidad y tratamiento de datos en el núcleo

Qué datos guarda `capabase_core`, dónde, por cuánto tiempo, cómo se exportan y cómo se borran. Sirve de base técnica
para el anexo de encargo de tratamiento que se firma con cada cliente (Ley 21.719 de protección de datos personales).
Rige para todos los SaaS de la fábrica, porque todos usan el mismo núcleo; si un nicho agrega algo propio, lo anota en
su propio anexo.

## 1. Roles

- **Responsable del tratamiento:** la organización cliente. Decide qué documentos sube, quién tiene acceso y cuánto
  tiempo se conservan.
- **Encargado del tratamiento:** quien opera el SaaS. Trata los datos solo para leer los documentos y generar el
  documento que el cliente pide; no los usa para otro fin, salvo el aviso al sitio de ventas.
- **Aviso al sitio de ventas:** solo si la organización llegó desde el sitio de ventas del operador (guardó el token `l`
  del enlace de entrada) y el pack tiene términos y privacidad, el núcleo le avisa a ese sitio tres eventos: cuenta
  creada, primer plan contratado y cancelación cerrada. Envía el correo de la persona administradora más antigua, la
  fecha en que aceptó la privacidad, el identificador de la organización, el token tal cual y, en el plan contratado, el
  plan; nunca documentos, trabajos ni datos de sus clientes. Lo reciben el sitio de ventas y su sistema de gestión de
  contactos. Sin el token, o sin las variables `EMBUDO_URL`, `CONVERSION_HMAC_SECRET` y `EMBUDO_SAAS`, no se envía nada
  (`src/embudo/conversion.ts`).
- **Subencargados posibles:** el hosting donde corre el servicio y, solo si la lectura con IA está activada, el
  proveedor de IA configurado en el servidor (recibe el texto o la imagen de los documentos de cada trabajo para
  leerlos o redactar; no recibe la base de datos ni las contraseñas). Sin IA activada, todo se procesa en el servidor
  con el lector local y ningún documento sale de él.
- **Tratamiento propio del operador:** los cobros de cada organización (lo que pagó, cuándo, por qué medio y su
  factura) y la bitácora de plataforma (las acciones de los operadores de la consola) no son datos que el operador trate
  por encargo del cliente: los guarda por cuenta propia, por obligación legal (respaldo tributario de lo cobrado) y por
  seguridad (quién de la plataforma hizo qué sobre cada organización). Por eso tienen su propio plazo (§4) y siguen
  tras la baja (§7). Ninguno guarda correos ni nombres de las personas de la organización.

## 2. Qué datos se guardan

Cada organización es un espacio separado: todo registro lleva su `orgId` y el núcleo nunca entrega datos de una
organización a una persona de otra.

| Dato | Contenido | Dónde |
|---|---|---|
| Organización | nombre, ajustes (idioma, formato y nivel por defecto, avisos, días de retención), fecha de alta y, si llegó desde el sitio de ventas, el token `l` de su enlace de entrada (hasta 2 048 caracteres, tal cual) y la marca de que ya se avisó su primer plan (§1, aviso al sitio de ventas) | colección `orgs` |
| Personas | nombre, correo, rol, fecha de alta, último ingreso, los avisos que eligió no recibir por correo, la **huella** de la contraseña (scrypt con sal), el identificador de su cuenta de Google si entró con ella (nunca un token de Google) y, si activó el segundo factor, su secreto **cifrado** (AES-256-GCM) y las **huellas** (SHA-256) de sus códigos de respaldo; de eso solo sale si el segundo factor está activo | colección `users` |
| Mantenedores | registros que la organización carga (por ejemplo proyectos, bancos), con su versión | colección `catalog_items` |
| Matrices | un registro por matriz Word que sube la persona administradora: plantilla, ítems de mantenedor a los que se ata, versión, estado (borrador, vigente o retirada), correo de quien la subió, fecha, huella (SHA-256) y las etiquetas que faltan o sobran; el archivo Word va en la carpeta de la organización | colección `matrices` · `orgs/<id>/matrices/<id de la matriz>.docx` |
| Trabajos | nombre, plantilla, archivos cargados (metadatos), datos leídos con su origen, cita y confianza, correcciones de la revisión humana con su historial, avisos de validación, documentos generados, cotejos, valoración y la bitácora del trabajo | colección `jobs` |
| Bitácora de la organización | eventos que no son de un trabajo (ver §5) | colección `org_audit` |
| Sesiones | un registro por cada ingreso o registro: persona, organización, fechas de inicio, vencimiento, último uso (actualizado como mucho cada 5 minutos) y cierre, dirección IP y dispositivo resumido (navegador y sistema, no el texto completo del navegador); **sin** el token | colección `sesiones` |
| Avisos | un registro por aviso y canal (en la aplicación o por correo): persona destinataria, evento, estado (leído, enviado, pendiente o fallido), intentos de envío, asunto y texto del aviso (con los nombres de personas, de la organización o el monto que el texto lleve), fechas y el último error de envío. Los correos con un enlace de un solo uso (confirmar el correo, crear una contraseña nueva, invitación) se guardan **sin** el enlace, y el de una invitación sin el correo de la persona invitada | colección `avisos` |
| Suscripción | una por organización: plan, estado de la cuenta (en prueba, activa, con pago pendiente o suspendida), fin de la prueba, inicio y fin del período en curso y, si está suspendida, el motivo (fin de la prueba, impago, decisión de un operador o cancelación); **sin** datos de personas | colección `suscripciones` |
| Cobros | un registro por cobro de la organización: monto en pesos como texto exacto, estado (pagado, pendiente, rechazado o anulado), proveedor, fecha, período, medio de pago, el id del operador que lo registró y el folio de su factura | colección `cobros` |
| Facturas | el PDF de la factura de un cobro que sube un operador | `plataforma/facturas/<id del cobro>.pdf` |
| Contactos | un registro por mensaje de la página de contacto: nombre, correo, empresa, teléfono (si lo dejó), mensaje, fecha de llegada y, si un operador lo marcó como respondido, la fecha y el id de ese operador; **sin** la dirección IP (el límite de 5 envíos por hora la guarda solo resumida con SHA-256 en `intentos`). El correo que avisa a los operadores lleva solo el nombre de la empresa y el enlace a la consola | colección `contactos` |
| Bitácora de plataforma | un registro por acción de un operador de la consola: id del operador, acción, id de la organización (si la hay), motivo escrito por el operador, detalle con ids (de la organización, el cobro, el aviso, el plan o el operador) y fecha; **sin** correos ni nombres de personas de la organización ni enlaces | colección `bitacora_plataforma` |
| Archivos originales | cada archivo cargado en un trabajo | `orgs/<orgId>/trabajos/<id>/fuentes/` |
| Texto leído | copia del texto extraído de cada archivo, para no volver a leerlo | `orgs/<orgId>/trabajos/<id>/textos/` |
| Documentos generados | Word o borrador en formato de bloques | `orgs/<orgId>/trabajos/<id>/salidas/` |
| Carpeta de entrega | copia de los insumos y de los documentos generados, ordenada como la carpeta del cliente | `orgs/<orgId>/carpeta/` |
| Plantillas Word propias | matrices que sube un admin | `orgs/<orgId>/plantillas/` |

Las colecciones viven en el `Store` configurado (archivos JSON en `.data/db/` en el adaptador por defecto) y los
archivos en el `FileStorage` configurado (`.data/archivos/` en el adaptador local). Ambos se pueden reemplazar por
una base de datos o un almacenamiento administrado sin cambiar estas reglas (ADR-017).

Datos que guarda el servidor y no son de una organización: el secreto que firma las sesiones (`.data/secret.key`,
salvo que venga en `SESSION_SECRET`) y el conteo de intentos fallidos de ingreso, en la colección `intentos`, para
frenar ataques de fuerza bruta: cada registro se identifica con la huella SHA-256 del correo y la dirección IP (no
guarda ni el correo ni la IP en claro) y lleva solo el número de fallos y sus fechas. 8 fallos en 15 minutos bloquean
esa combinación por 15 minutos; un ingreso correcto borra su registro. La misma colección guarda tres conteos por
dirección IP sola, identificados con la huella SHA-256 de la dirección IP y el tipo de conteo (tampoco guardan la IP
en claro, y no llevan correo): 30 ingresos fallidos en 15 minutos, con cualquier correo, bloquean la IP por 15 minutos
(un ingreso correcto no borra ese conteo); crear cuenta admite 5 por hora y pedir el enlace para recuperar la
contraseña, 10 por hora. La tarea de limpieza borra cada conteo cuando su ventana venció. Los conteos son los mismos
para todos los servidores que usan la misma base.

## 3. Qué NO se guarda

- **Contraseñas en claro:** solo se guarda su huella irreversible. Invitar a una persona y restablecer el acceso de un
  miembro no crean contraseñas: envían enlaces de un solo uso que solo recibe la persona por correo, y de cada enlace
  se guarda solo su SHA-256.
- **Tokens de sesión:** se firman con el secreto del servidor y viajan en una cookie `HttpOnly` (`SameSite=Lax`,
  `Secure` en producción) que vence a los 14 días. El servidor guarda un registro por sesión en la colección
  `sesiones`, sin el token, y un token vale mientras su sesión exista y no esté revocada ni vencida (y su persona siga
  en la organización). Una sesión se revoca al salir, al cerrarla desde la lista de sesiones, al cambiar la contraseña
  (se cierran las demás) o al quitar a la persona del equipo.
- **Contraseñas, huellas ni tokens en la bitácora ni en la exportación.**
- **Datos inventados:** lo que no está en los documentos queda vacío (ADR-010).

## 4. Cuánto tiempo se conservan

| Dato | Plazo |
|---|---|
| Trabajos, con sus archivos originales, texto leído y documentos generados | el plazo de retención que fija el admin (`retentionDays`: un entero de 0 a 3650 días; 0 = indefinido), contado desde la última modificación de cada trabajo. Una empresa nueva parte con el plazo del pack (`defaultRetentionDays`; sin él, 90); las existentes conservan el suyo. Al vencer, según `retentionMode`: **borrar** (por omisión) el trabajo con la limpieza de «Borrar un trabajo» (abajo), o **anonimizar**: se aplica la misma limpieza y el registro queda reducido a sus fechas, los mantenedores que el pack conserva (`anonymizeKeeps`, con su título) y su historia de etapas sin personas, archivado; la purga salta lo ya anonimizado y, si el admin cambia luego a borrar, lo borra. Con plazo indefinido no se purga nada. La purga (`purgeExpired`) corre al iniciar el servicio y como tarea diaria `purga` |
| Bitácora de la organización | 365 días (`ORG_AUDIT_RETENTION_DAYS`), salvo las líneas de acceso a un documento, que viven y mueren con su trabajo |
| Bitácora de un trabajo | lo mismo que el trabajo |
| Personas, mantenedores, ajustes y plantillas Word | mientras la organización exista o hasta que un admin los quite |
| Carpeta de entrega | mientras la organización exista: es la carpeta del cliente. Lo que la app escribió ahí para un trabajo (sus documentos generados y las copias de sus insumos subidos) se borra con el trabajo, por baja o por retención; lo demás no se toca |
| Cobros y sus facturas | mientras dure la obligación tributaria de guardar los respaldos, hasta 6 años; un cobro no se borra por la aplicación, se anula |
| Sesiones | hasta 30 días después de su vencimiento, revocadas o no; después las borra la tarea diaria `limpieza` |
| Enlaces de un solo uso | hasta su vencimiento (usados, anulados o sin usar); después los borra la tarea diaria `limpieza` |
| Intentos fallidos de ingreso | 15 minutos desde el primer fallo de la ventana, o hasta que termine el bloqueo si lo hay; después los borra la tarea diaria `limpieza` |
| Contactos | 12 meses de calendario desde su llegada; después los borra la tarea diaria `limpieza` |
| Bitácora de plataforma | por ahora no se borra: su plazo lo fijará la tarea de limpieza |
| Respaldos de la base | la tarea diaria `respaldo` guarda todas las colecciones en `respaldos/` del almacenamiento privado; quedan los 14 más recientes y el más reciente de cada una de las 8 semanas más recientes con respaldo; los demás los borra la misma tarea después de cada respaldo exitoso |
| Todo lo demás de la organización | se borra completo con la baja (§7) |

Borrar un trabajo elimina su registro y sus archivos (`fuentes`, `textos`, `salidas`) y, con la misma limpieza que usan
la purga y la anonimización: los archivos que la app escribió en la carpeta de entrega (cada documento generado, en
`deliveredTo`, y la copia de cada insumo subido, en `folderCopy`; de un insumo subido antes de registrar su copia, solo
el archivo de la carpeta actual con su nombre y los mismos bytes), cada carpeta que quede vacía, los correos recibidos
asociados al trabajo con su adjunto, sus enlaces de seguimiento y sus líneas de acceso de la bitácora. Lo que no está
asociado a un trabajo (un correo «Por asociar») y lo que la app no escribió no se toca.

## 5. Bitácora

Un admin la consulta en `GET /api/audit?from&to&q=&limit&page` (SDK: `api.audit(q)`) y en Privacidad, con los filtros
Desde, Hasta y Buscar. Une los eventos de la organización y los de cada trabajo (con el nombre del trabajo), del más
reciente al más antiguo y paginados (hasta 500 por página). `from` y `to` aceptan una fecha `AAAA-MM-DD` (día incluido)
o un instante ISO; `q=` busca un texto, sin distinguir mayúsculas, en la persona, la acción, el detalle y el nombre del
trabajo, y se combina con las fechas.

Cada evento guarda `{ id, orgId, at, by, action, detail }`: cuándo, quién (correo de la persona o `sistema`), qué y un
detalle breve sin datos sensibles. Una línea de acceso guarda además `jobId` y `docId` (el insumo o la salida) y sale con
el nombre actual del trabajo.

- **Accesos a documentos:** servir un insumo o un documento generado deja «documento visto» (en línea, como texto o en la
  vista de bloques) o «documento descargado» (como adjunto), con el nombre del archivo, sin tocar el trabajo. Las vistas
  repetidas del mismo documento por la misma persona en menos de 10 minutos dejan una sola línea (`VENTANA_VISTA_MS`);
  las descargas y las exportaciones se registran siempre. Lo que no existe o es de otra empresa responde 404 sin
  registro.

- **De la organización:** organización creada, inicio de sesión, inicio de sesión fallido (cuando el correo existe),
  contraseña cambiada, persona invitada (correo y rol), rol cambiado (de y a), acceso restablecido, persona quitada,
  segundo factor quitado (por un admin, con el correo de la persona), segundo factor desactivado y códigos de respaldo
  nuevos (por la propia persona), ajustes cambiados (valor anterior y nuevo), alta, edición (campos cambiados) y baja de mantenedores, plantilla Word
  subida o restaurada, datos exportados y lista exportada (la exportación a Excel de la lista, con «{n} filas»).
- **De un trabajo:** creación, archivos agregados o quitados, proceso iniciado, datos leídos, revisión (qué campos),
  aprobación, generación, cancelación, cotejo, valoración y errores. El historial de cada dato corregido (valor
  anterior, nuevo, quién y cuándo) queda en el propio trabajo.

El correo de una persona que se retira del equipo sigue en los eventos que protagonizó, porque la bitácora existe
para responder quién hizo qué; se borra con los plazos del §4 o con la baja.

## 6. Exportación (portabilidad y acceso)

Un admin descarga todo con `GET /api/org/export` (SDK: `api.exportOrgUrl()`). La descarga es un `.zip` llamado
`datos <organización> <fecha>.zip` con:

- `organizacion.json`: la organización y sus ajustes, con fecha y autor de la exportación.
- `personas.json`: las personas, **sin** huella de contraseña.
- `mantenedores.json`: los registros de cada mantenedor.
- `trabajos.json`: los trabajos completos (datos, historial, documentos generados, cotejos y bitácora de cada uno).
- `bitacora.json`: la bitácora de la organización.
- `archivos/`: todos los archivos de la organización con su estructura (`trabajos/`, `carpeta/`, `plantillas/`).
- `LEEME.txt`: la explicación del contenido, en español.

Los JSON van en UTF-8, con fechas ISO 8601 en hora UTC y montos como texto con su precisión exacta. Cada exportación
queda en la bitácora con quién la pidió y cuándo. Un editor o un lector no puede exportar.

## 7. Baja de la organización (supresión)

Un admin da de baja la organización con `DELETE /api/org` y el cuerpo `{ "confirmacion": "<nombre exacto>" }`
(SDK: `api.deleteOrg(confirmacion)`). En la aplicación, el admin lo hace desde Configuración → Privacidad, sección
«Tus datos», que también ofrece la descarga del §6. Si quien la pide no es admin, responde 403; si el nombre no
coincide exactamente, responde 400. En los dos casos no se llama a la pasarela de pago ni se borra nada.

Con la confirmación correcta, el núcleo:

1. Cancela el cobro en la pasarela de pago elegida, antes de borrar o cambiar cualquier cosa (`cobro/baja.ts`): la
   suscripción pagada (salvo que el cobro sea manual o que la pasarela ya la haya informado cancelada) y cada intento de
   contratación sin pagar, con `anular` del proveedor o, si no lo trae (Lemon Squeezy), con `cancelar` de la pagada.
   Se cancela también con la cuenta suspendida o con una cancelación pendiente. Sin nada que cancelar, no la llama.
   El período ya pagado no se devuelve.
   - Si la pasarela falla, responde 502 con el texto
     «No pudimos cancelar tu suscripción, así que no dimos de baja la cuenta. Vuelve a intentar en unos minutos.»
     y no borra ni cambia nada; el detalle del error queda solo en el registro técnico del servidor. Nada queda marcado:
     al reintentar se vuelve a pedir la anulación de lo ya anulado, y `anular` la termina sin cambios.
   - Si una suscripción o un intento es de una pasarela que no es la elegida (o el cobro elegido es manual y queda una
     suscripción de pasarela viva), responde 409 con el texto
     «Tu suscripción necesita una revisión antes de la baja. Escríbenos para completarla.»
     antes de llamar a nada, y no borra nada.
2. Cancela los trabajos en curso.
3. Borra las personas, sus sesiones (todos los registros de la colección `sesiones` de la organización) y la
   organización: desde ese momento cualquier sesión anterior responde 401 y nadie puede volver a entrar.
4. Borra los trabajos, los mantenedores, la bitácora y los avisos de la organización (todos los registros de la
   colección `avisos`, de la aplicación y de correo), y su suscripción (el registro de la colección `suscripciones`).
5. Espera hasta 20 segundos a que los procesos en curso se detengan y borra todos los archivos (`orgs/<orgId>`).
6. Borra la cookie de sesión de quien hizo la baja.

Los archivos que quedaron en la carpeta de OneDrive o Google Drive conectada por el cliente no se borran: se borra
solo la conexión con su credencial, sin llamar al proveedor de la carpeta, y esos archivos los administra el cliente.

Lo que queda tras la baja, y por qué: los cobros de la organización (con el PDF de sus facturas) y los registros de la
bitácora de plataforma que la nombran se conservan tal cual, con el id de la organización como único vínculo. Son
tratamiento propio del operador (§1): los cobros, por la obligación tributaria de guardar los respaldos (hasta 6 años,
§4), y la bitácora de plataforma, para responder qué hizo cada operador. Ninguno lleva correos ni nombres de las
personas de la organización, y la consola los muestra sin el nombre de la organización, que ya no existe.

Fuera de eso, no queda ningún dato personal de la organización en el servicio. El servidor solo escribe en su registro técnico una
línea con el identificador interno de la organización y el número de trabajos borrados, sin nombres ni correos, como
constancia de que la baja se ejecutó. Se recomienda exportar antes de dar de baja.

## 8. Límites que el anexo debe mencionar

- **Respaldos:** la baja y la purga borran los datos del servicio en línea, no los respaldos ya hechos. Los respaldos
  del servicio vencen en los plazos del §4 (los 14 más recientes y el más reciente de cada una de las 8 semanas más
  recientes con respaldo), así que, mientras la tarea diaria corra con normalidad, un dato borrado deja de estar en
  ellos en unas 8 semanas; si la tarea deja de correr, los últimos respaldos se conservan hasta que vuelva. El anexo debe fijar el plazo solo de las copias que haga el
  hosting por su cuenta.
- **Proveedor de IA:** si está activada, el anexo debe nombrar al proveedor y sus condiciones de retención.
- **Exportación en memoria:** el `.zip` se arma completo en el servidor; una organización con muchos gigabytes de
  archivos puede necesitar una exportación asistida.
- **Proceso de más de 20 segundos durante la baja:** si un proceso con IA no se detiene a tiempo, el núcleo borra
  igual los archivos; cuando ese proceso termina, comprueba que la organización ya no existe y borra lo que alcanzó a
  escribir. Solo un reinicio del servidor justo en ese intervalo podría dejar archivos sueltos en `orgs/<orgId>`.
