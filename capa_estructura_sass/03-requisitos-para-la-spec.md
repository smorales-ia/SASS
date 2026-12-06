# Requisitos de la capa estructural · texto para la Spec

> **Estado (05-dic-2026):** ya insertado en la Spec v0.2.0 (§1.1–§1.10) por el paso 0. Desde ahora **la fuente es la
> Spec**: un cambio de requisito se hace allí (y se regenera el mapa); este archivo queda como registro de lo insertado.

> **Para qué existe:** la fábrica solo construye requisitos que estén en la Spec (`docs/_md/…Especificacion_v*.md`) y
> en su mapa (DF-049). Hoy la Spec del repo está vacía. Este archivo trae el capítulo listo para insertarlo: lo hace
> el **paso 0** del plan ([02-plan-construccion-tandas.md](02-plan-construccion-tandas.md)), una sesión con el merge
> del responsable, que después regenera el mapa (`pnpm spec:mapa`).
> **Cómo se inserta:** todo lo que está entre las líneas «— inicio del texto para la Spec —» y «— fin del texto para
> la Spec —» va debajo de `# 1. App` en la Spec, reemplazando la frase «Aún sin requisitos.». La versión del cuerpo sube a **v0.2.0** con
> una fila en el historial.
> **Diseño que lo explica:** [01-diseno-construccion.md](01-diseno-construccion.md). Si algo choca, manda la Spec.

— inicio del texto para la Spec —

## 1.1 Alcance de la capa estructural

La capa estructural es lo que todo SaaS de la fábrica necesita para venderse a empresas, construido una vez en
`capabase_core` (lógica y API) y en el paquete `@capabase/estructura` (`capa_estructura_sass/`, pantallas comunes), y
montado por cada nicho. Diseño y razones: `capa_estructura_sass/01-diseno-construccion.md`. Fuente visual de las
pantallas: `capa_estructura_sass/v0/`. Referencias de los proveedores de pago: `capa_estructura_sass/referencias/` (Mercado Pago, Flow, Lemon Squeezy).

### Reglas de negocio

| ID | Regla |
|---|---|
| RN-01 | Un dato de una empresa nunca se entrega, modifica ni borra desde la sesión de otra empresa: se responde como si no existiera (404). |
| RN-02 | Nada se borra por falta de pago ni por fin de la prueba: la cuenta queda suspendida en solo lectura y puede ver, descargar y exportar todo. |
| RN-03 | Ningún dato de tarjeta pasa por el sistema: la tarjeta se registra en la página del proveedor de cobro. |
| RN-04 | Toda acción de un operador sobre una empresa exige motivo y queda en la bitácora de plataforma y en la bitácora de esa empresa. |
| RN-05 | Los montos son CLP en texto canónico sin decimales; se suman con `sumDecimals` y se comparan con `equalDecimals`. |
| RN-06 | Avisos, correos y pantallas usan textos fijos en español sobrio, sin signos de exclamación y sin nombres de modelos ni proveedores de IA. |
| RN-07 | Planes, precios, límites y días de prueba son datos (consola o variable de entorno), no constantes del código. Un plan sin precio se muestra «A convenir» y se contrata solo con cobro manual. |
| RN-08 | Un correo pertenece a una sola cuenta por SaaS (una persona, una empresa por despliegue). |
| RN-09 | Sin proveedor de correo configurado, los avisos quedan en la app y el sistema funciona igual; sin proveedor de pago configurado, el cobro es manual. |

## 1.2 Aislamiento entre empresas

| ID | Requisito |
|---|---|
| RF-01 | **Acceso filtrado por empresa.** Las colecciones con `orgId` (trabajos, archivos, salidas, mantenedores, plantillas, bitácora, suscripciones, cobros, avisos) se usan solo a través de `store.paraEmpresa(orgId)`, que pone `orgId` al insertar, lo agrega al buscar y, en `get`/`update`/`remove` de un registro de otra empresa, responde 404 «no existe» (RN-01). |
| RF-02 | **Filtro en la base.** `Collection.find`/`findOne` aceptan un filtro de igualdad (`{ orgId, email, … }`). En Postgres se resuelve con `where` sobre `data->>'campo'` e índices de expresión para `orgId` y `email` creados de forma idempotente en `ensureSchema()`; en el archivo JSON, el mismo resultado en memoria. Las búsquedas por empresa o por correo ya no cargan la colección completa. |
| RF-03 | **Pruebas de aislamiento.** (a) Matriz: con dos empresas A y B con datos en cada colección, la sesión de B llama a cada endpoint con sesión usando ids de A y recibe 404 en toda lectura, modificación o borrado, y ningún listado de B contiene datos de A; la lista de endpoints sale del enrutador, de modo que un endpoint sin caso hace fallar la prueba. (b) Ninguna colección por empresa se abre con `store.collection` fuera de `capabase_core/src/datos/` (lista blanca explícita). Ambas corren con `FileStore` y con `PostgresStore` (PGlite). |

## 1.3 Sesiones y autenticación

| ID | Requisito |
|---|---|
| RF-04 | **Sesiones en servidor.** Entrar crea un registro en `sesiones` (`uid`, `oid`, creada, expira, último uso cada 5 min como mucho, IP, dispositivo resumido); el token firmado lleva `sid` y solo vale si la sesión existe, no está revocada ni vencida y el usuario sigue en esa empresa. Usuarios: 14 días. Endpoints: `GET auth/sessions`, `DELETE auth/sessions/:id`, `POST auth/sessions/close-others`, `POST auth/password { current, next }`. Cambiar o restablecer la contraseña y quitar a una persona revocan sus demás sesiones. Los tokens sin `sid` dejan de valer. |
| RF-05 | **Límite de intentos compartido.** Los intentos fallidos se guardan en la colección `intentos` (clave SHA-256 de correo + IP): 8 fallos en 15 minutos bloquean 15 minutos, con el mensaje actual «Demasiados intentos. Espera unos minutos y vuelve a intentar.». Vale con varios servidores. |
| RF-06 | **Verificación de correo.** Crear cuenta envía un enlace de verificación (24 h) y deja entrar; sin verificar, la persona usa la prueba pero no puede invitar ni contratar un plan (403 «Confirma tu correo para continuar»). `POST auth/verify { token }`; `POST auth/verify/resend` (1 cada 60 s). Las personas que aceptan una invitación quedan verificadas. |
| RF-07 | **Recuperar contraseña.** `POST auth/forgot { email }` responde siempre «Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva.» y envía un enlace de 1 h solo si existe (máximo 3 por correo por hora). `POST auth/reset { token, password }` exige 8 caracteres o más, cierra todas las sesiones y avisa por correo. |
| RF-08 | **Invitaciones por enlace.** `POST team { email, name?, role }` crea una invitación (7 días) y envía el enlace; ya no devuelve contraseña temporal. `GET team` lista miembros e invitaciones pendientes. `POST team/invitations/:id/resend`, `DELETE team/invitations/:id`. `GET auth/invitation/:token` muestra empresa, quién invita, rol y correo; `POST auth/invitation/:token/accept { name, password }` crea el usuario verificado y abre su sesión. `POST team/:id/reset-link` reemplaza a `reset-password`: envía al miembro un enlace de restablecimiento. Solo admins, como hoy. Un correo con cuenta en esta base responde 409 «Ya existe una cuenta con ese correo» (RN-08). |
| RF-09 | **Tokens de un solo uso.** Verificación, recuperación, invitación y alta de operador usan 32 bytes aleatorios en base64url; se guarda solo su SHA-256; se consumen una vez dentro de un `update` atómico; un token vencido o usado responde 410 con un mensaje que ofrece pedir otro. Los enlaces se arman con `CAPABASE_APP_URL`. |

## 1.4 Planes, límites y estado de cuenta

| ID | Requisito |
|---|---|
| RF-10 | **Catálogo de planes.** Colección `planes` (`id`, `nombre`, `descripcion`, `precioMensual` texto CLP o vacío, `limites { trabajosMes, miembros }`, `visible`, `orden`), según RN-07. Si está vacía al arrancar se siembra con: `inicial` «Inicial» (30 trabajos/mes, 3 miembros), `profesional` «Profesional» (150, 10) y `empresa` «Empresa» (1.000, 50), los tres con precio vacío y visibles. `GET plans` (pública) entrega los visibles ordenados. |
| RF-11 | **Suscripción y estados.** Cada empresa tiene una suscripción con estado `prueba`, `activa`, `pago_pendiente` o `suspendida` (motivo `fin_prueba`, `impago`, `operador` o `cancelacion`). Crear cuenta deja `prueba` por `CAPABASE_DIAS_PRUEBA` días (14 por omisión) con los límites del plan `CAPABASE_PLAN_PRUEBA` (`profesional` por omisión). `GET account` entrega estado, plan, período, días de prueba restantes, uso, límites y las franjas que corresponde mostrar. |
| RF-12 | **Límites del plan.** Crear un trabajo por sobre `trabajosMes` (trabajos creados en el mes calendario de America/Santiago) responde 402 `limite_trabajos` «Llegaste al límite de {n} trabajos de tu plan este mes. Puedes cambiar de plan o esperar al próximo mes.». Invitar por sobre `miembros` (personas + invitaciones pendientes) responde 402 `limite_miembros` «Tu plan permite {n} personas. Cambia de plan o quita a alguien para invitar.». |
| RF-13 | **Solo lectura en cuenta suspendida.** Con la cuenta `suspendida`, toda mutación de trabajos, mantenedores, plantillas y equipo (salvo quitar miembros) responde 402 `cuenta_suspendida` «Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.»; ver, descargar, exportar, ajustes, perfil de facturación y plan siguen disponibles (RN-02). La regla se aplica en un solo lugar del motor. |

## 1.5 Administración de la plataforma

| ID | Requisito |
|---|---|
| RF-14 | **Operadores y acceso.** Los operadores viven en `operadores`, separados de los usuarios; entran por `/plataforma` con su propia cookie (`sameSite=strict`) y sesión de 8 h. Si no hay operadores y existe `CAPABASE_OPERADOR_EMAIL`, al arrancar se envía un enlace de alta (sin correo, sale una vez en el log). El alta fija nombre, contraseña e inscribe un TOTP obligatorio (RFC 6238: SHA-1, 6 dígitos, 30 s, ventana ±1, secreto de 20 bytes cifrado con AES-256-GCM y llave derivada de `SESSION_SECRET` por HKDF, código ya usado rechazado) y entrega 8 códigos de respaldo de un solo uso. Entrar es en dos pasos (`POST plataforma/auth/login`, `POST plataforma/auth/totp`). Con `CAPABASE_OPERADOR_IPS`, solo esas IP. Un operador puede invitar y desactivar a otros. Las pruebas usan los vectores de prueba del RFC 6238. |
| RF-15 | **Consola: empresas.** `GET plataforma/summary` (empresas por estado, altas de 30 días, ingreso mensual recurrente con suma exacta, cobros del mes; montos según RN-05). `GET plataforma/orgs` con búsqueda y filtros por estado y plan (nombre, plan, estado, uso del mes, miembros, último ingreso, alta). `GET plataforma/orgs/:id` con suscripción, perfil de facturación, uso, miembros sin datos sensibles, cobros, avisos y bitácora. |
| RF-16 | **Consola: acciones.** `POST plataforma/orgs/:id/{suspend, reactivate, change-plan, extend-trial, payments, sync}`, todas con `motivo` obligatorio (RN-04). `payments` registra un pago manual (monto, fecha, medio, período). Catálogo de planes: `GET/POST plataforma/plans`, `PATCH plataforma/plans/:id` (ocultar, nunca borrar un plan con suscripciones). Cobros: `GET plataforma/payments`, `PATCH plataforma/payments/:id`, `PUT plataforma/payments/:id/invoice` (folio y PDF). Avisos: `GET plataforma/notifications`, `POST plataforma/notifications/:id/retry`. `GET plataforma/audit`. `GET/POST plataforma/operators`, `DELETE plataforma/operators/:id`. |
| RF-17 | **Entrar como soporte.** `POST plataforma/orgs/:id/impersonate { motivo }` crea una sesión de 30 minutos, no renovable, de solo lectura (rol efectivo lector) marcada como soporte; la app muestra «Sesión de soporte de {operador} · solo lectura · termina a las {hora}»; queda en la bitácora de plataforma y en la de la empresa. |

## 1.6 Cobro

| ID | Requisito |
|---|---|
| RF-18 | **Proveedor de cobro.** Interfaz `ProveedorCobro` (`iniciar`, `cambiarPlan`, `cancelar`, `reanudar`, `procesarNotificacion`, `sincronizar`) con implementaciones `manual` y `mercadopago` (`flow` y `lemonsqueezy` quedan para RF-43 y RF-44). `CAPABASE_COBRO` elige el proveedor; sin sus variables se usa `manual` y el log lo avisa una vez; un plan sin precio usa siempre `manual` (RN-07, RN-09). Notificaciones en `POST cobro/:proveedor/notificacion` y regreso del navegador en `cobro/:proveedor/vuelta` (redirige a `/configuracion/plan?pago=confirmando`). Los montos siguen RN-05. Los eventos normalizados (`pago_confirmado`, `pago_rechazado`, `suscripcion_cancelada`) se aplican en un solo lugar y una sola vez (colección `eventos_cobro`, clave `<proveedor>:<id externo>`): pago confirmado → cobro pagado, estado `activa`, período nuevo y aviso; rechazo → `pago_pendiente` y aviso. **Batería de contrato** reutilizable (`capabase_core/src/cobro/contrato.test-kit.ts`) que todo adaptador debe pasar con `fetch` simulado: contratar redirige; notificación con firma inválida se rechaza sin efectos; notificación válida se confirma consultando al proveedor y se aplica una sola vez aunque llegue repetida; un rechazo produce `pago_rechazado`; cambiar, cancelar y reanudar llaman a lo que corresponde; `sincronizar` recupera un pago cuya notificación se perdió. |
| RF-19 | **Datos de facturación.** `GET/PUT account/billing-profile` con razón social, RUT (validado con las utilidades chilenas del núcleo), giro, dirección, comuna y correo de facturación; obligatorios para contratar (`POST account/subscribe` responde 400 «Completa los datos de facturación de tu empresa» si faltan). Solo admins. |
| RF-20 | **Cobro manual.** `POST account/subscribe { planId }` con proveedor manual responde `{ tipo: "instrucciones", texto }` (`CAPABASE_COBRO_INSTRUCCIONES` o «Te contactaremos para coordinar el pago.») y avisa a los operadores; el pago lo registra un operador (RF-16) y se aplica como `pago_confirmado`. |
| RF-21 | **Mercado Pago.** Con proveedor `mercadopago`, `POST account/subscribe { planId }` crea una suscripción sin plan asociado y con pago pendiente (`POST /preapproval` con `reason` «{producto} · plan {plan}», `external_reference` = id de la empresa, `payer_email` = correo de facturación, `auto_recurring { frequency: 1, frequency_type: "months", transaction_amount, currency_id: "CLP" }`, `back_url` = `{APP_URL}/api/cobro/mercadopago/vuelta`, `status: "pending"`) y responde `{ tipo: "redirigir", url }` con su enlace de pago (`init_point`). La vuelta del navegador nunca activa por sí sola: consulta `GET /preapproval/{id}`. Las notificaciones (`subscription_preapproval`, `subscription_authorized_payment`) se aceptan solo con firma válida: cabecera `x-signature` (`ts`, `v1`), texto `id:<data.id en minúsculas>;request-id:<x-request-id>;ts:<ts>;`, HMAC-SHA256 hexadecimal con `MP_WEBHOOK_SECRET`, comparación en tiempo constante y `ts` de menos de 10 minutos; si no, 401 sin efectos. Después se consulta el recurso (`GET /preapproval/{id}` o el cobro autorizado) y se aplica lo que diga la consulta; la ruta responde 200 y es idempotente. `sincronizar` usa `GET /preapproval/search?external_reference=<id de la empresa>`. Llamadas a `MP_API_URL` (por omisión `https://api.mercadopago.com`) con `Authorization: Bearer {MP_ACCESS_TOKEN}`. Ningún dato de tarjeta pasa por el sistema (RN-03). Lo que se debe confirmar en el entorno de prueba (nombre del enlace de pago, registro de la URL de notificación, estados de cada cobro) queda en una sola tabla del adaptador. Referencia: `capa_estructura_sass/referencias/mercadopago-suscripciones.md`. Pasa la batería de contrato de RF-18. |
| RF-22 | **Historial y facturas.** `GET account/payments` (fecha, período, monto, estado, folio) y `GET account/payments/:id/invoice` (PDF que subió el operador). Interfaz `EmisorDte` con implementación `manual` (el folio y el PDF los registra el operador). |
| RF-23 | **Morosidad.** `pago_pendiente` guarda `morosaDesde`; se avisa a los admins el día 0, 3 y 7; al día `CAPABASE_DIAS_GRACIA` (10 por omisión) sin pago pasa a `suspendida (impago)`. Un pago confirmado reactiva la cuenta y avisa. Si el proveedor cancela la suscripción por cobros rechazados (Mercado Pago lo hace tras 3 cuotas rechazadas), se aplica `suscripcion_cancelada` y el admin debe volver a contratar. Con cobro manual, un período vencido sin pago pasa a `pago_pendiente`. La tarea diaria `cobros` corre `sincronizar` de cada suscripción activa. |
| RF-24 | **Cambiar, cancelar y reanudar.** `POST account/change-plan { planId }` rige desde el próximo período, sin prorrateo (Mercado Pago: `PUT /preapproval/{id}` con el nuevo `auto_recurring.transaction_amount`); no se permite bajar a un plan con menos miembros que los actuales («Quita personas antes de cambiar a este plan»). `POST account/cancel` deja de cobrar y mantiene el acceso hasta el final del período pagado (Mercado Pago: `status: "paused"`; al llegar a `periodoFin` la tarea pone `status: "canceled"` y la cuenta queda `suspendida (cancelacion)`); `POST account/resume` la deshace antes de que venza (Mercado Pago: `status: "authorized"`). |

## 1.7 Avisos automatizados

| ID | Requisito |
|---|---|
| RF-25 | **Avisos.** `avisos.emitir(evento, datos)` crea un registro por destinatario y canal (app, correo) con clave de idempotencia (evento + empresa + usuario + período). Canal app: `GET notifications` (con contador de no leídos), `POST notifications/:id/read`, `POST notifications/read-all`. Reintentos de correo fallido en la tarea horaria hasta 5 veces (1, 2, 4, 8 y 16 h); después, `fallido` visible en la consola. |
| RF-26 | **Adaptador de correo.** `Correo.enviar({ para, asunto, texto, html })` con `CORREO_PROVEEDOR`: `consola` (por omisión: no envía, guarda y deja una línea en el log sin el token ni el correo completo), `brevo` (`POST https://api.brevo.com/v3/smtp/email`, cabecera `api-key` = `BREVO_API_KEY`, remitente `CORREO_REMITENTE`) y `webhook` (`POST` JSON a `CORREO_WEBHOOK_URL` con cabecera `X-Capabase-Firma` = HMAC-SHA256 del cuerpo con `CORREO_WEBHOOK_SECRETO`). HTML mínimo: nombre del producto, párrafos y un botón con el enlace; sin imágenes remotas ni seguimiento. Sin proveedor configurado el sistema funciona igual (RN-09). Pruebas con `fetch` simulado. |
| RF-27 | **Preferencias.** `GET/PUT notifications/preferences`: cada persona elige qué eventos recibe por correo. Los de seguridad (verificar correo, recuperar contraseña, contraseña cambiada, invitación) y los de cobro no se pueden apagar. |
| RF-28 | **Tareas programadas.** `POST plataforma/tareas` con `Authorization: Bearer {CAPABASE_CRON_SECRET}` (comparación en tiempo constante; sin la variable, 404) corre: `purga` (diaria, la purga de retención actual), `prueba` (diaria), `cobros` (diaria), `morosidad` (diaria), `cuota` (diaria), `bienvenida` (diaria), `avisos` (horaria) y `limpieza` (diaria: tokens vencidos, intentos viejos, sesiones vencidas hace más de 30 días). Cada tarea toma un candado en `tareas_corridas` (`<tarea>:<fecha America/Santiago>` o por hora) y se salta si ya corrió; responde un resumen por tarea. Al arrancar el servidor corren las diarias pendientes. |
| RF-29 | **Catálogo de eventos y textos.** Cada evento del catálogo tiene destinatarios, canales, si se puede apagar y el texto fijo de RF-30 (RN-06), con `{producto}` = `pack.branding.productName`. |
| RF-30 | **Textos de los avisos** (asunto · cuerpo; los enlaces llevan a la pantalla indicada). Ver la tabla «Textos de avisos» de esta sección. |

**Textos de avisos (RF-30)**

| Evento | A quién | Asunto | Cuerpo |
|---|---|---|---|
| `bienvenida` | quien crea la cuenta | Tu cuenta en {producto} está lista | Hola {nombre}. Creaste la cuenta de {empresa}. Tienes {dias} días de prueba con todas las funciones. Te dejamos los primeros pasos en {enlace}. |
| `verificar_correo` | quien crea la cuenta | Confirma tu correo | Hola {nombre}. Para confirmar tu correo en {producto}, usa este enlace: {enlace}. Vence en 24 horas. |
| `invitacion` | invitado | {invitador} te invitó a {empresa} | {invitador} te invitó a trabajar en {empresa} en {producto} con el rol {rol}. Acepta la invitación en {enlace}. Vence en 7 días. |
| `recuperar_contrasena` | quien lo pide | Crea una contraseña nueva | Recibimos un pedido para crear una contraseña nueva en {producto}. Usa este enlace: {enlace}. Vence en 1 hora. Si no lo pediste, ignora este correo. |
| `contrasena_cambiada` | la persona | Tu contraseña cambió | La contraseña de tu cuenta en {producto} cambió el {fecha}. Cerramos tus demás sesiones. Si no fuiste tú, escríbenos respondiendo este correo. |
| `bienvenida_recordatorio` | admins (día 3 sin trabajo generado) | Tu primer documento en {producto} | Hola {nombre}. Aún no generas tu primer documento. Puedes probar con un documento de muestra en {enlace}. |
| `prueba_por_terminar` | admins (3 días antes) | Tu prueba termina en {dias} días | La prueba de {empresa} en {producto} termina el {fecha}. Para seguir generando documentos, elige un plan en {enlace}. Tus datos se conservan. |
| `prueba_terminada` | admins | Tu prueba terminó | La prueba de {empresa} terminó. Tu cuenta quedó en solo lectura: puedes ver y exportar tus datos. Para seguir, elige un plan en {enlace}. |
| `pago_recibido` | admins | Recibimos tu pago | Recibimos el pago de {monto} por el plan {plan} de {empresa}, período {periodo}. Gracias. |
| `pago_fallido` | admins (día 0, 3 y 7) | No pudimos cobrar tu plan | No pudimos cobrar el plan {plan} de {empresa}: {motivo}. Actualiza el medio de pago en {enlace} antes del {fecha} para evitar la suspensión. |
| `cuenta_suspendida` | admins | Tu cuenta quedó suspendida | La cuenta de {empresa} en {producto} quedó suspendida ({motivo}). Puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan en {enlace}. |
| `cuenta_reactivada` | admins | Tu cuenta está activa | La cuenta de {empresa} en {producto} está activa otra vez. |
| `cuota_80` · `cuota_100` | admins | Usaste el {porcentaje} % de tu plan este mes | {empresa} usó {usados} de {limite} trabajos del plan {plan} este mes. Puedes cambiar de plan en {enlace}. |
| `trabajo_listo` | quien creó el trabajo (si la empresa tiene `notifyByEmail`) | Un documento espera tu revisión | El trabajo «{trabajo}» está listo para revisar en {enlace}. |
| `soporte_ingreso` | admins | Ingreso de soporte en tu cuenta | {operador} ingresó a {empresa} en modo solo lectura el {fecha} por este motivo: {motivo}. |
| `operador_pago_manual` | operadores | Pedido de plan con pago manual | {empresa} pidió el plan {plan}. Coordina el pago y regístralo en la consola: {enlace}. |

## 1.8 Bienvenida automatizada

| ID | Requisito |
|---|---|
| RF-31 | **Estado de bienvenida.** `GET onboarding` devuelve los pasos `empresa`, `equipo` (se puede omitir), `primer_trabajo` y `listo`, calculados de los datos (nombre de la empresa definido, al menos una persona invitada u omitido, al menos un trabajo generado); `POST onboarding/skip { paso }` (solo `equipo`) y `POST onboarding/hide`. |
| RF-32 | **Trabajo de muestra.** Si el pack declara `muestras` (archivos ficticios del repo), `POST onboarding/sample-job` crea un trabajo con ellos y devuelve su id; si no, responde 404 y la interfaz lleva a «Nuevo trabajo». El nicho jurídico declara sus `muestras/`. |
| RF-33 | **Secuencia de correos de bienvenida.** Eventos `bienvenida` (al crear la cuenta), `bienvenida_recordatorio` (día 3 sin trabajo generado), `prueba_por_terminar` (3 días antes) y `prueba_terminada`, emitidos por la tarea `bienvenida` y la tarea `prueba`. |

## 1.9 Interfaces comunes

| ID | Requisito |
|---|---|
| RF-34 | **Paquete de pantallas comunes.** `capa_estructura_sass/` es el paquete `@capabase/estructura` (Next.js 15.5, React 19.1, Tailwind 4, `radix-ui` estilo `radix-nova`, `lucide-react`, `sonner`); primitivas propias en `src/ui/` que usan solo las variables CSS de tema (`--background`, `--foreground`, `--primary`, `--muted`, `--card`, `--border`, `--destructive`, `--warning`, `--success`, `--radius`); componentes por props y contenedores que usan el SDK; la fuente visual es `capa_estructura_sass/v0/` (se adapta, nunca se copia lo simulado). Móvil a 375 px sin desborde. Textos según RN-06. |
| RF-35 | **Montaje en los nichos.** `capausuario_nicho_generico` y `capausuario_nicho_juridico` re-exportan las rutas comunes (`/entrar`, `/crear-cuenta`, `/acceso/*`, `/precios`, `/bienvenida`, `/configuracion/{perfil,empresa,equipo,seguridad,avisos,plan,privacidad}`, `/avisos`, `/plataforma/**`), suman el paquete a `transpilePackages` y a la fuente de Tailwind, agregan las rutas con sesión al `matcher` y ponen `<CampanaAvisos/>` y `<FranjaCuenta/>` en su marco y `<ListaBienvenida/>` en su inicio, conservando su navegación y su paleta. `scripts/nuevo-nicho.mjs` crea nichos con todo montado. |
| RF-36 | **Pantallas de acceso.** Entrar, crear cuenta (empresa, nombre, correo, contraseña), confirmar correo, olvidé mi contraseña, crear contraseña nueva, aceptar invitación y aviso de enlace vencido, según `v0/acceso`. |
| RF-37 | **Bienvenida.** Asistente a pantalla completa la primera vez que entra el admin y lista de pasos plegable en el inicio, según `v0/bienvenida`. |
| RF-38 | **Configuración.** Perfil (nombre, correo, cambiar contraseña), Empresa (nombre y datos de facturación), Equipo (miembros, invitaciones pendientes, invitar, reenviar, anular, cambiar rol, quitar, enviar enlace de restablecimiento), Seguridad (sesiones activas, cerrar una, cerrar las demás), Avisos (preferencias), Plan (RF-39) y Privacidad (la actual, movida aquí), según `v0/configuracion`. |
| RF-39 | **Plan y facturación.** Plan actual, estado, uso contra límites, elegir o cambiar plan, cancelar y reanudar, contratar con redirección a la página de pago del proveedor o instrucciones de pago manual, historial de cobros con descarga de factura, según `v0/plan`. |
| RF-40 | **Avisos y franjas.** Campana con contador y lista breve, página de avisos con marcar leído y marcar todo, y franjas de cuenta (prueba, pago pendiente, suspendida, correo sin verificar, sesión de soporte, cuota ≥ 80 %), según `v0/avisos`. |
| RF-41 | **Consola del operador.** `/plataforma`: entrar en dos pasos, alta con inscripción del TOTP y códigos de respaldo, resumen, empresas, detalle de empresa con acciones y motivo, planes, cobros con factura, avisos, bitácora y operadores, según `v0/plataforma`. |
| RF-42 | **Página de precios.** `/precios` pública con los planes visibles (precio o «A convenir», límites, botón «Crear cuenta» o «Contactar»), según `v0/publico`. |

## 1.10 Proveedores de pago preparados

Estos requisitos **no** se piden en las tandas A, B ni C: se construyen con una tarea suelta cuando el responsable
abra la cuenta del proveedor. Cada adaptador se enchufa en la interfaz de RF-18, pasa su batería de contrato y no
cambia nada más.

| ID | Requisito |
|---|---|
| RF-43 | **Flow.** Adaptador `flow` para empresas chilenas: plan en Flow la primera vez (`plans/create`, `interval=3`, `currency=CLP`, `urlCallback` = `{APP_URL}/api/cobro/flow/notificacion`; un cambio de precio crea `<planId>_v<n>`), cliente (`customer/create` con `externalId` = id de la empresa), registro de tarjeta (`customer/register` con `url_return` = `{APP_URL}/api/cobro/flow/vuelta`, vuelta con `token` → `customer/getRegisterStatus`), suscripción (`subscription/create` con `external_subscription_id` = id de la empresa y `trial_period_days=0`), pagos por la `urlCallback` confirmados siempre con `payment/getStatus`, vencidos con `invoice/getOverDue`, cambio con `subscription/changePlan` (`startDateOfNewPlan` = fin del período) y cancelación con `subscription/cancel` (`at_period_end=1`). Firma `s` según `capa_estructura_sass/referencias/flow-api-suscripciones.md`. Variables `FLOW_API_URL`, `FLOW_API_KEY`, `FLOW_SECRET_KEY`. Pasa la batería de contrato de RF-18. |
| RF-44 | **Lemon Squeezy.** Adaptador `lemonsqueezy` para clientes fuera de Chile que pagan en dólares: el plan guarda el id de su variante y `precioUsd` (solo para mostrar); contratar crea un checkout con el id de la empresa en `checkout_data.custom` y redirige a su URL; las notificaciones se aceptan solo si la cabecera `X-Signature` es igual al HMAC-SHA256 hexadecimal del cuerpo crudo con `LEMONSQUEEZY_WEBHOOK_SECRET` (tiempo constante), y se confirman con `GET /v1/subscriptions/{id}`; cambiar plan con «Update a subscription», cancelar con «Cancel a subscription» (vence al final del período) y reanudar antes de que venza. Para estos clientes el perfil de facturación pide país y nombre legal en vez de RUT. Variables `LEMONSQUEEZY_API_KEY`, `LEMONSQUEEZY_STORE_ID`, `LEMONSQUEEZY_WEBHOOK_SECRET`. Referencia: `capa_estructura_sass/referencias/lemonsqueezy-suscripciones.md`. Pasa la batería de contrato de RF-18. |

— fin del texto para la Spec —

## Cómo se reparten en las tandas

Las RN no se piden en el issue: cada RF las cita y el redactor las lee por el mapa. RF-43 (Flow) y RF-44 (Lemon
Squeezy) quedan fuera de las tandas: cada uno es una tarea suelta cuando exista la cuenta (plan, §9).

| Tanda | Requisitos | Bloques sugeridos (orden) |
|---|---|---|
| **A** · Base de cuentas y plataforma | RF-01…RF-17, RF-25…RF-27, RF-29, RF-30 | 1 aislamiento (RF-01–03, **base**) · 2 sesiones (RF-04–05) · 3 avisos y correo (RF-25–27, RF-29–30) · 4 verificación, recuperación e invitaciones (RF-06–09) · 5 planes, límites y estado (RF-10–13) · 6 operadores y acceso (RF-14) · 7 consola y soporte (RF-15–17) · INT-1 |
| **B** · Cobro, tareas y bienvenida | RF-18…RF-24, RF-28, RF-31…RF-33 | 1 proveedor, batería de contrato, datos de facturación y cobro manual (RF-18–20, **base**) · 2 Mercado Pago (RF-21) · 3 historial, morosidad, cambiar y cancelar (RF-22–24) · 4 tareas programadas (RF-28) · 5 bienvenida (RF-31–33) · INT-1 |
| **C** · Interfaces comunes | RF-34…RF-42 | 1 paquete y montaje (RF-34–35, **base**) · 2 acceso (RF-36) · 3 bienvenida (RF-37) · 4 configuración (RF-38) · 5 plan y facturación (RF-39) · 6 avisos y franjas (RF-40) · 7 consola (RF-41) · 8 precios (RF-42) · INT-1 |
