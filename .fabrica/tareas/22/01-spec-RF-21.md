# Spec · tarea 22 · RF-21 · Adaptador de cobro Mercado Pago (suscripción con pago pendiente, firma y consulta)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22 · **Tanda:** bloque 2 «Mercado Pago» (RF-21), sobre el bloque base 1 (RF-18, RF-19, RF-20)

## 1. Objetivo
El núcleo gana el adaptador `mercadopago` de la interfaz `ProveedorCobro` (RF-18): contratar crea en Mercado Pago una
suscripción sin plan asociado con pago pendiente y devuelve su enlace de pago; las notificaciones se aceptan solo con
firma válida y se aplican según la consulta al proveedor, nunca según el aviso. Sirve al admin que contrata un plan con
precio y a la plataforma, que cobra sin que un dato de tarjeta pase por el sistema (solo API y motor, sin pantallas).

## 2. Contexto (fuentes)
- Spec §1.6 · **RF-21** (mapa: línea 86, sin ⚠): cuerpo de `POST /preapproval`, respuesta `{ tipo: "redirigir", url }`
  con `init_point`, vuelta que consulta `GET /preapproval/{id}`, tópicos `subscription_preapproval` y
  `subscription_authorized_payment`, firma `x-signature`, consulta del recurso, `sincronizar` con
  `GET /preapproval/search`, `MP_API_URL`, `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, tabla única de lo que se confirma
  en el entorno de prueba, «Pasa la batería de contrato de RF-18».
- Spec §1.6 · **RF-18** (línea 83): interfaz `ProveedorCobro` (`iniciar`, `cambiarPlan`, `cancelar`, `reanudar`,
  `procesarNotificacion`, `sincronizar`), selección por `CAPABASE_COBRO` («sin sus variables se usa `manual`»),
  eventos normalizados `pago_confirmado`, `pago_rechazado`, `suscripcion_cancelada` aplicados una sola vez
  (`eventos_cobro`, clave `<proveedor>:<id externo>`), rutas `cobro/:proveedor/notificacion` y `cobro/:proveedor/vuelta`
  (redirige a `/configuracion/plan?pago=confirmando`) y la batería `capabase_core/src/cobro/contrato.test-kit.ts`.
- Spec §1.6 · **RF-24** (línea 89): las llamadas de Mercado Pago para cambiar (`PUT /preapproval/{id}` con el nuevo
  `auto_recurring.transaction_amount`), cancelar (`status: "paused"`) y reanudar (`status: "authorized"`); las usa
  este adaptador para pasar la batería de RF-18 («cambiar, cancelar y reanudar llaman a lo que corresponde»).
- Spec §1.6 · **RF-19** (línea 84): el correo de facturación que va en `payer_email`. **RF-20** (línea 85): la ruta
  `POST account/subscribe { planId }` (bloque 1).
- Spec §1.1 · **RN-03** (ningún dato de tarjeta pasa por el sistema) · **RN-05** (montos CLP en texto canónico; suma y
  comparación con `sumDecimals`/`equalDecimals`) · **RN-07** (plan sin precio → solo manual) · **RN-09** (sin proveedor
  de pago configurado, el cobro es manual).
- Referencia de la API (no normativa; la nube no llega a Mercado Pago): `capa_estructura_sass/referencias/mercadopago-suscripciones.md`
  §Servicios que usa el adaptador, §Cobros y reintentos, §Notificaciones, §Validar la firma. Diseño de apoyo:
  `capa_estructura_sass/01-diseno-construccion.md` §9.1 (tipos `ProveedorCobro` y `EventoCobro`), §9.3 (tabla de pasos y
  «Qué hay que confirmar en el sandbox»), §14 (rutas), §15 (`CAPABASE_APP_URL`, `MP_*`).
- Issue #22 «Notas»: «todas las pruebas simulan fetch, como las de S3» · «Lo que la referencia marca "confirmar" va en
  una sola tabla del adaptador» · «Módulos nuevos en capabase_core/src/{cobro,…}/» · «Solo backend».
- ADR-034 (capa estructural propia; Mercado Pago primer proveedor) · ADR-002 (el cambio va en `capabase_core`) · RO-86
  (datos inventados en las pruebas).
- Skills de proyecto: `reglas-proyecto` (la prueba del núcleo va en `capabase_core/test/`; **gana** sobre la regla de
  tests co-ubicados de `spec-factory`, se reporta) · `stack-app` §Doppler (un secreto nunca se imprime ni va a un log) y
  §Sentry (un servicio caído se informa como «<servicio> respondió <status>», nunca con el cuerpo).
- Código medido el 05-12 (FA-48): `capabase_core/src/cobro/` **no existe** (lo crea el bloque 1); `CAPABASE_APP_URL` es el
  nombre real de `{APP_URL}` (`capabase_core/src/auth/tokens.ts:190`, `plataforma/acciones.ts:25`); el patrón de adaptador
  con `fetch`, `node:crypto` y error con status sin clave es `capabase_core/src/avisos/correo.ts` (reutilizar la forma,
  FA-125); el doble de `fetch` de las pruebas es el de `capabase_core/test/correo.test.ts` (`vi.stubGlobal("fetch", …)`).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- `capabase_core/src/cobro/mercadopago.ts` implementa `ProveedorCobro` con `id: "mercadopago"`, sin dependencias nuevas
  (`fetch` y `node:crypto`), y exporta `mercadoPagoFromEnv(env, { producto })`: devuelve el adaptador si
  `MP_ACCESS_TOKEN` y `MP_WEBHOOK_SECRET` tienen valor, y `null` si falta alguna (RF-18 «sin sus variables se usa
  `manual`» · RN-09). `MP_API_URL` vacía o ausente → `https://api.mercadopago.com` (RF-21).
- El selector de `CAPABASE_COBRO` del bloque 1 elige este adaptador con `CAPABASE_COBRO=mercadopago` y sus dos
  variables; si `mercadoPagoFromEnv` devuelve `null`, sigue en `manual` con el aviso único de RF-18 (RF-18 · RF-21).
- Toda llamada a Mercado Pago va a `MP_API_URL` con `Authorization: Bearer {MP_ACCESS_TOKEN}` y `Content-Type:
  application/json` (RF-21 · referencia §Credenciales).
- `iniciar(org, plan)`: `POST /preapproval` con exactamente `reason` = «{producto} · plan {nombre del plan}»,
  `external_reference` = id de la empresa, `payer_email` = correo de facturación (RF-19), `auto_recurring { frequency: 1,
  frequency_type: "months", transaction_amount, currency_id: "CLP" }` (`transaction_amount` = `precioMensual` del plan
  como número JSON), `back_url` = `{CAPABASE_APP_URL}/api/cobro/mercadopago/vuelta` y `status: "pending"`; ningún campo
  de tarjeta (RN-03). Devuelve `{ tipo: "redirigir", url }` con el enlace de pago de la respuesta (RF-21).
- Vuelta del navegador: `procesarVuelta(query)` consulta `GET /preapproval/{id}` (el id sale del parámetro de la vuelta
  que fija la tabla de §«por confirmar») y devuelve solo los eventos que salen de esa consulta; un estado `authorized`
  de la suscripción no produce `pago_confirmado`: la vuelta nunca activa por sí sola. La ruta `cobro/:proveedor/vuelta`
  del bloque 1 llama a `procesarVuelta` cuando el proveedor lo tiene, aplica sus eventos con el aplicador de RF-18 y
  redirige igual a `/configuracion/plan?pago=confirmando` (RF-21 · RF-18).
- `procesarNotificacion({ cabeceras, query, cuerpo })` valida la firma antes de todo: `x-signature` separada por `,` y
  luego por `=` en `ts` y `v1`; texto `id:<data.id de la query en minúsculas>;request-id:<cabecera x-request-id>;ts:<ts>;`;
  HMAC-SHA256 hexadecimal con `MP_WEBHOOK_SECRET`; comparación con `v1` en tiempo constante (`timingSafeEqual`); `ts` con
  menos de 10 minutos de antigüedad. Falta la cabecera, falta `x-request-id`, falta `data.id`, la firma no coincide o
  `ts` es viejo → error HTTP 401, sin llamar a `fetch` y sin efectos (RF-21 · referencia §Validar la firma).
- Con firma válida, se consulta el recurso y se aplica lo que dice la consulta, nunca el cuerpo de la notificación:
  tópico `subscription_authorized_payment` → consulta del cobro autorizado y de su suscripción (`GET /preapproval/{id}`,
  de donde sale la empresa por `external_reference`); cobro pagado → `pago_confirmado` (`idExterno` = id del cobro,
  `monto` = su importe como texto canónico CLP, `moneda: "CLP"`, `fecha`, `periodo` = `AAAA-MM` de la fecha en
  America/Santiago); cobro rechazado → `pago_rechazado`; cobro en proceso → ningún evento. Tópico
  `subscription_preapproval` → `GET /preapproval/{data.id}`; estado cancelado → `suscripcion_cancelada`; otro estado →
  ningún evento. Otro tópico → ningún evento y ninguna consulta (RF-21 · RF-18 · referencia §Cobros y reintentos).
- Una notificación repetida se aplica una sola vez y la ruta `POST cobro/mercadopago/notificacion` responde 200 las dos
  veces (RF-21 «la ruta responde 200 y es idempotente» · RF-18 `eventos_cobro`).
- `sincronizar(sus)`: `GET /preapproval/search?external_reference=<id de la empresa>` y, por cada suscripción hallada, sus
  cobros autorizados (búsqueda de la tabla «por confirmar»), devueltos como los mismos eventos que una notificación; así
  recupera un pago cuya notificación se perdió (RF-21 · RF-18 batería).
- `cambiarPlan(sus, plan)`, `cancelar(sus)` y `reanudar(sus)`: ubican la suscripción de la empresa con
  `GET /preapproval/search?external_reference=<id de la empresa>` (la primera cuyo estado no es cancelado) y hacen
  `PUT /preapproval/{id}` con `{ auto_recurring: { transaction_amount, currency_id: "CLP" } }`, `{ status: "paused" }` y
  `{ status: "authorized" }` respectivamente (RF-24 · referencia §Servicios · batería de RF-18).
- Una respuesta no 2xx de Mercado Pago rechaza con un `Error` cuyo mensaje es «Mercado Pago respondió <status>»; ningún
  error, log ni serialización del adaptador contiene `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` ni el cuerpo de la respuesta
  (skill `stack-app` §Doppler y §Sentry).
- Una sola tabla exportada `POR_CONFIRMAR_MP` en `mercadopago.ts` con lo que se confirma en el entorno de prueba: nombre
  del campo del enlace de pago (`init_point`), cómo se registra la URL de notificación, parámetro de la vuelta con el id de
  la suscripción, ruta de consulta y de búsqueda de cobros autorizados, campos del cobro (estado, importe, fecha, id de la
  suscripción), valores de estado de cada cobro (pagado, rechazado, en proceso) y de la suscripción cancelada, y la unidad
  de `ts`. El resto del archivo lee esos valores solo de la tabla (RF-21 · issue «Notas» · diseño §9.3).
- El adaptador pasa la batería `capabase_core/src/cobro/contrato.test-kit.ts` de RF-18 con `fetch` simulado (RF-21).

**NO**
- La interfaz `ProveedorCobro` y sus tipos, el aplicador único de eventos, la colección `eventos_cobro`, el selector de
  `CAPABASE_COBRO` con su aviso único, las rutas `cobro/:proveedor/notificacion` y `cobro/:proveedor/vuelta` y la
  batería de contrato: los crea el bloque base (→ #22 RF-18 · Spec §1.6). Aquí solo se suma el caso `mercadopago` al
  selector y la llamada opcional a `procesarVuelta` en la vuelta.
- `GET/PUT account/billing-profile`, la exigencia de datos de facturación para contratar y la ruta `POST account/subscribe`
  (→ #22 RF-19 y RF-20 · Spec §1.6, bloque 1); un plan sin precio siempre por `manual` lo decide RF-18 (RN-07).
- Las rutas `account/change-plan`, `account/cancel` y `account/resume`, la regla de miembros al bajar de plan y el
  `PUT status: "canceled"` al llegar a `periodoFin` por la tarea (→ #22 RF-24 · Spec §1.6, bloque 3).
- Morosidad (`morosaDesde`, avisos del día 0, 3 y 7, suspensión por impago) y la tarea diaria `cobros` que llama a
  `sincronizar` (→ #22 RF-23 y RF-28 · Spec §1.6 y §1.7, bloques 3 y 4).
- El botón «Sincronizar» de la consola (`POST plataforma/orgs/:id/sync`) conectado al proveedor: no lo pide RF-21.
- Guardar el id de la suscripción de Mercado Pago en `suscripciones` o cambiar `Suscripcion` en `types.ts`: el adaptador
  lo ubica por `external_reference`.
- Adaptadores `flow` y `lemonsqueezy` (RF-43, RF-44 · Spec §1.10: tarea suelta, sin número).
- Pantallas, SDK (`client.ts`), `CONTRATO-UI.md`, `README.md` y `docs/brain/despliegue.md`; dependencias nuevas; tocar
  `plataforma/cobros.ts`, `plataforma/suscripciones.ts` o `datos/cobros-plataforma.ts`; refactor de `avisos/correo.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/mercadopago.ts` | crear | adaptador `mercadopago`, `mercadoPagoFromEnv`, firma, consultas, `procesarVuelta`, tabla `POR_CONFIRMAR_MP` |
| `capabase_core/src/cobro/proveedor.ts` | modificar | (archivo del bloque 1 con `ProveedorCobro` y el selector; ver S1) miembro opcional `procesarVuelta?` y caso `mercadopago` del selector |
| `capabase_core/src/api/handler.ts` | modificar | la ruta `cobro/:proveedor/vuelta` del bloque 1 llama a `procesarVuelta` si existe y aplica sus eventos antes de redirigir |
| `capabase_core/test/cobro-mercadopago.test.ts` | crear | pruebas de C1..C20 con `fetch` simulado y la batería de contrato |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas).

Valores de prueba comunes (inventados, RO-86): `MP_ACCESS_TOKEN=token-falso-de-prueba`,
`MP_WEBHOOK_SECRET=secreto-falso-de-prueba`, `MP_API_URL=https://mp.ejemplo.test`,
`CAPABASE_APP_URL=https://app.ejemplo.test`, producto «Producto Prueba», plan `profesional` «Profesional» con
`precioMensual: "29900"`, correo de facturación `facturas@ejemplo.test`. «Firma válida» = `x-signature:
ts=<ahora en segundos>,v1=<HMAC-SHA256 hex de id:<data.id en minúsculas>;request-id:req-1;ts:<ts>; con el secreto de
prueba>` y `x-request-id: req-1`.

**Del cambio:**
- **C1** · Dado el adaptador de `mercadoPagoFromEnv` con los valores comunes y `fetch` simulado que responde 201
  `{ "id": "pre-1", "init_point": "https://mp.ejemplo.test/pagar/pre-1" }` · Cuando se llama `iniciar(org, plan)` con la
  empresa `org_prueba` y el plan `profesional` · Entonces `fetch` se llama una vez con `POST
  https://mp.ejemplo.test/preapproval`, cabeceras `Authorization: Bearer token-falso-de-prueba` y `Content-Type:
  application/json`, y un cuerpo JSON cuyas claves son exactamente `reason`, `external_reference`, `payer_email`,
  `auto_recurring`, `back_url` y `status`, con `reason` «Producto Prueba · plan Profesional», `external_reference`
  `org_prueba`, `payer_email` `facturas@ejemplo.test`, `auto_recurring` `{ frequency: 1, frequency_type: "months",
  transaction_amount: 29900, currency_id: "CLP" }`, `back_url` `https://app.ejemplo.test/api/cobro/mercadopago/vuelta`
  y `status` `pending`; y devuelve `{ tipo: "redirigir", url: "https://mp.ejemplo.test/pagar/pre-1" }`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C1 · contratar crea la suscripción con pago pendiente»
- **C2** · Dado el motor con `CAPABASE_COBRO=mercadopago` y las variables comunes, un admin con sesión y datos de
  facturación completos y `fetch` simulado como en C1 · Cuando hace `POST /api/account/subscribe { "planId":
  "profesional" }` · Entonces responde 200 con `{ "tipo": "redirigir", "url": "https://mp.ejemplo.test/pagar/pre-1" }`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C2 · subscribe con Mercado Pago redirige al enlace de pago»
- **C3** · Dado el mismo motor de C2 pero sin `MP_WEBHOOK_SECRET` (y, en otro caso, sin `MP_ACCESS_TOKEN`) · Cuando el
  admin hace `POST /api/account/subscribe { "planId": "profesional" }` · Entonces responde 200 con `tipo:
  "instrucciones"`, `fetch` no se llama y `mercadoPagoFromEnv` con esas variables devuelve `null`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C3 · sin sus variables queda el cobro manual»
- **C4** · Dado `mercadoPagoFromEnv` sin `MP_API_URL` (y, en otro caso, con `MP_API_URL=""`) · Cuando se llama `iniciar`
  · Entonces la URL llamada es `https://api.mercadopago.com/preapproval`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C4 · MP_API_URL por omisión»
- **C5** · Dado el motor de C2 con la empresa en `prueba` y `fetch` simulado que a `GET
  https://mp.ejemplo.test/preapproval/pre-1` responde 200 `{ "id": "pre-1", "status": "authorized",
  "external_reference": "<id de la empresa>" }` · Cuando el navegador pide `GET
  /api/cobro/mercadopago/vuelta?preapproval_id=pre-1` · Entonces responde con redirección cuya cabecera `Location`
  termina en `/configuracion/plan?pago=confirmando`, `fetch` se llamó una vez con `GET
  https://mp.ejemplo.test/preapproval/pre-1`, la suscripción sigue en `prueba` y la empresa no tiene cobros
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C5 · la vuelta consulta y nunca activa sola»
- **C6** · Dado el motor de C2 y una notificación `POST
  /api/cobro/mercadopago/notificacion?data.id=PAGO-ABC&type=subscription_authorized_payment` con `x-signature` cuyo `v1`
  es la firma válida con su último carácter cambiado · Cuando llega · Entonces responde 401, `fetch` no se llama y la
  empresa no tiene cobros nuevos ni hay registros nuevos en `eventos_cobro`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C6 · firma inválida: 401 sin efectos»
- **C7** · Dado `procesarNotificacion` del adaptador con `data.id=pago-abc` y cuatro casos: firma válida con `ts` de hace
  11 minutos; sin cabecera `x-signature`; sin cabecera `x-request-id`; sin `data.id` en la query · Cuando se llama en
  cada caso · Entonces rechaza con un error HTTP 401 y `fetch` no se llama
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C7 · ts viejo o datos de firma ausentes: 401»
- **C8** · Dado `data.id=PAGO-ABC` en la query · Cuando la firma se calculó con `id:pago-abc;…` (minúsculas) y, en otro
  caso, con `id:PAGO-ABC;…` · Entonces el primero pasa la firma (se llama a `fetch`) y el segundo rechaza con 401 sin
  llamar a `fetch`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C8 · el id del texto firmado va en minúsculas»
- **C9** · Dado el archivo `capabase_core/src/cobro/mercadopago.ts` · Cuando se busca la comparación de la firma ·
  Entonces usa `timingSafeEqual` de `node:crypto` y no compara `v1` con `===` ni `!==`
  · **Verifica:** `grep -c "timingSafeEqual" capabase_core/src/cobro/mercadopago.ts` imprime 1 o más, y la revisión del
  código confirma que la única comparación de `v1` es esa (no se prueba con vitest: el tiempo constante no se observa
  en una prueba unitaria)
- **C10** · Dado el motor de C2 con la empresa en `prueba`, firma válida y `fetch` simulado que a `GET` del cobro
  autorizado `PAGO-ABC` (ruta de `POR_CONFIRMAR_MP`) responde un cobro pagado por 29900 con fecha `2026-12-05T15:00:00Z`
  de la suscripción `pre-1`, y a `GET /preapproval/pre-1` responde `external_reference` = id de la empresa · Cuando
  llega dos veces la misma notificación `?data.id=PAGO-ABC&type=subscription_authorized_payment` · Entonces las dos
  respuestas son 200, la empresa tiene un solo cobro `pagado` con `monto: "29900"`, `proveedor: "mercadopago"` y
  `periodo: "2026-12"`, y la suscripción queda `activa`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C10 · pago confirmado una sola vez aunque llegue repetido»
- **C11** · Dado C10, pero el cuerpo JSON de la notificación trae `"status": "approved"` y la consulta del cobro
  responde el estado «rechazado» de `POR_CONFIRMAR_MP` · Cuando llega la notificación · Entonces responde 200, la
  empresa no tiene cobros `pagado` y la suscripción queda `pago_pendiente`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C11 · manda la consulta, no el aviso: pago rechazado»
- **C12** · Dado C10, pero la consulta del cobro responde el estado «en proceso» de `POR_CONFIRMAR_MP` · Cuando llega
  la notificación · Entonces responde 200, la suscripción sigue en `prueba` y la empresa no tiene cobros nuevos
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C12 · cobro en proceso: sin efectos»
- **C13** · Dado C10, pero el cuerpo de la notificación trae `external_reference` de otra empresa y la consulta de
  `pre-1` dice la empresa de la prueba · Cuando llega la notificación · Entonces el cobro `pagado` queda en la empresa
  que dijo la consulta y la otra empresa no tiene cobros
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C13 · la empresa sale de la consulta»
- **C14** · Dado `procesarNotificacion` con firma válida y `type=subscription_preapproval`, `data.id=pre-1` · Cuando
  `GET /preapproval/pre-1` responde el estado cancelado de `POR_CONFIRMAR_MP` con `external_reference: "org_prueba"`
  (y, en otro caso, `status: "authorized"`) · Entonces devuelve `[{ tipo: "suscripcion_cancelada", orgId: "org_prueba" }]`
  (y en el otro caso `[]`)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C14 · suscripción cancelada por el proveedor»
- **C15** · Dado `procesarNotificacion` con firma válida y `type=subscription_preapproval_plan` · Cuando se llama ·
  Entonces devuelve `[]` y `fetch` no se llama
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C15 · tópico ajeno: sin consulta ni eventos»
- **C16** · Dado `fetch` simulado que a `GET https://mp.ejemplo.test/preapproval/search?external_reference=org_prueba`
  responde la suscripción `pre-1` y a la búsqueda de cobros autorizados de `pre-1` (de `POR_CONFIRMAR_MP`) responde un
  cobro pagado `PAGO-XYZ` por 29900 · Cuando se llama `sincronizar(sus)` de la empresa `org_prueba` · Entonces devuelve
  un `pago_confirmado` con `orgId: "org_prueba"`, `idExterno: "PAGO-XYZ"`, `monto: "29900"` y `moneda: "CLP"`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C16 · sincronizar recupera un pago sin notificación»
- **C17** · Dado `fetch` simulado que a la búsqueda por `external_reference=org_prueba` responde `pre-1` con
  `status: "authorized"` · Cuando se llama `cambiarPlan(sus, plan)` con un plan de `precioMensual: "49900"`, luego
  `cancelar(sus)` y luego `reanudar(sus)` · Entonces cada uno termina en `PUT https://mp.ejemplo.test/preapproval/pre-1`
  con el cuerpo `{ "auto_recurring": { "transaction_amount": 49900, "currency_id": "CLP" } }`,
  `{ "status": "paused" }` y `{ "status": "authorized" }` respectivamente
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C17 · cambiar, cancelar y reanudar en Mercado Pago»
- **C18** · Dado `fetch` simulado que responde 500 con un cuerpo que contiene «detalle-interno» · Cuando se llama
  `iniciar` (y, en otros casos, `sincronizar` y `procesarNotificacion` con firma válida) · Entonces cada llamada rechaza
  con un `Error` cuyo mensaje es exactamente «Mercado Pago respondió 500», y ni ese mensaje ni lo escrito en
  `console.error`, `console.warn` o `console.info` contiene `token-falso-de-prueba`, `secreto-falso-de-prueba` ni
  «detalle-interno»
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C18 · error con el status, sin secretos ni cuerpo»
- **C19** · Dado el adaptador de `mercadoPagoFromEnv` con los valores comunes · Cuando se serializa con
  `JSON.stringify` y con `util.inspect` · Entonces ninguna de las dos salidas contiene `token-falso-de-prueba` ni
  `secreto-falso-de-prueba`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C19 · el adaptador no muestra sus secretos»
- **C20** · Dado `POR_CONFIRMAR_MP` exportada desde `mercadopago.ts` · Cuando la prueba la importa · Entonces trae el
  campo del enlace de pago con el valor `init_point`, el registro de la URL de notificación, el parámetro de la vuelta,
  la ruta de consulta y la de búsqueda de cobros autorizados, los campos del cobro, los estados pagado, rechazado y en
  proceso del cobro, el estado cancelado de la suscripción y la unidad de `ts`; y en el archivo el texto `"init_point"`
  aparece una sola vez (en la tabla)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C20 · una sola tabla por confirmar» y
  `grep -c '"init_point"' capabase_core/src/cobro/mercadopago.ts` imprime `1` (el archivo aún no existe: el comando se
  corre al construir)
- **C21** · Dado el adaptador de Mercado Pago con `fetch` simulado y los simuladores de notificación firmada que pide la
  batería · Cuando `capabase_core/test/cobro-mercadopago.test.ts` corre `capabase_core/src/cobro/contrato.test-kit.ts`
  con él · Entonces todos los casos de la batería pasan
  · **Verifica:** `pnpm --filter @capabase/core test -- cobro-mercadopago` termina con código 0 y la salida lista los
  casos de la batería bajo «C21 · batería de contrato de RF-18»

## 6. Riesgos y supuestos
- **Riesgo de datos:** con `fetch` real, `iniciar` crea una suscripción en Mercado Pago y `cambiarPlan`, `cancelar` y
  `reanudar` cambian una suscripción que cobra a un cliente: escrituras externas irreversibles. Las pruebas simulan
  `fetch` siempre (la nube no llega a Mercado Pago); la prueba real la hace `smorales-ia` con credenciales de prueba
  después de la tanda (referencia §Pruebas). En la base, el aplicador de RF-18 escribe `cobros`, `suscripciones` y
  `eventos_cobro` por cada evento que este adaptador devuelve: un evento mal clasificado activa o deja morosa una cuenta.
  Contratar dos veces crea dos suscripciones en Mercado Pago (la Spec no lo regula; ver «Fuera de la Spec»).
- **Riesgo de seguridad:** una notificación falsa activaría una cuenta sin pago; lo cubren la firma (C6–C9), la consulta
  al proveedor (C11, C13) y la idempotencia (C10). `MP_ACCESS_TOKEN` y `MP_WEBHOOK_SECRET` viven en Doppler; en pruebas,
  valores inventados obvios (C18, C19).
- **Nivel esperado: alto.** `capabase_core/src/cobro/**` y `capabase_core/src/api/**` son alto en
  `factory.config.json` → `riesgo.reglas_proyecto` y en la skill `reglas-proyecto`; no hay auto-merge. Nada lo baja.
- **S1** · El bloque 1 deja la interfaz `ProveedorCobro` y el selector de `CAPABASE_COBRO` en
  `capabase_core/src/cobro/proveedor.ts`, el aplicador en `cobro/aplicar.ts` (diseño §9.1) y la batería en
  `cobro/contrato.test-kit.ts` (Spec RF-18). Fuente: diseño §2 y §9.1; el nombre `proveedor.ts` no lo fija ninguna
  fuente: si el bloque 1 usó otro archivo, la fila de §4 se corrige a ese antes de construir (P1).
- **S2** · `{APP_URL}` de la Spec es `CAPABASE_APP_URL` (diseño §15; `auth/tokens.ts:190`).
- **S3** · `{plan}` de `reason` es el `nombre` del plan y `{producto}` es `pack.branding.productName` (RF-29; mismo uso de
  «el plan {plan}» en los textos de RF-30).
- **S4** · `transaction_amount` va como número JSON igual al texto canónico de `precioMensual` (la API de Mercado Pago
  pide número; es conversión de formato, no aritmética: RN-05 sigue para sumas y comparaciones). El importe que devuelve
  la consulta vuelve a texto canónico sin decimales.
- **S5** · Los valores de `POR_CONFIRMAR_MP` que la referencia no da (parámetro `preapproval_id` de la vuelta, ruta
  `GET /authorized_payments/{id}` y su búsqueda por `preapproval_id`, nombres de campos del cobro, estados del cobro
  pagado/rechazado/en proceso, estado `canceled` de la suscripción, `ts` en segundos) son provisionales y los confirma
  `smorales-ia` en el entorno de prueba (Spec RF-21 «queda en una sola tabla del adaptador»; referencia marca «confirmar»).
  Con la URL de notificación registrada fuera del cuerpo (valor por omisión de la tabla), el cuerpo de `POST /preapproval`
  es el de la Spec, sin `notification_url`.
- **S6** · `procesarNotificacion` lanza un `HttpError(401)` cuando la firma no vale y la ruta del bloque 1 lo devuelve tal
  cual (patrón de `HttpError` en `util/misc.ts`). Si la consulta a Mercado Pago falla, el adaptador rechaza (C18) y qué
  código devuelve la ruta lo decide RF-18 (P2).

## 7. Preguntas abiertas
- P1 · ¿En qué archivo dejó el bloque 1 la interfaz `ProveedorCobro` y el selector de `CAPABASE_COBRO`? Si no es
  `capabase_core/src/cobro/proveedor.ts`, se corrige la fila de §4 · **Bloquea:** no · **Se resuelve con:**
  `01-spec-RF-18.md` de esta tanda y el código del bloque 1 (lo coteja `01-spec-INT-1.md`).
- P2 · Si la consulta a Mercado Pago falla durante una notificación, ¿la ruta responde un código distinto de 200 para
  que Mercado Pago reintente, o 200 y lo recupera `sincronizar`? · **Bloquea:** no · **Se resuelve con:** Spec RF-18
  (ruta de notificaciones) y referencia §Notificaciones («reintenta cada 15 minutos» si no recibe 200 o 201).
- P3 · Sin `CAPABASE_APP_URL`, ¿Mercado Pago queda elegido con un `back_url` relativo o se cae a `manual`? La Spec solo
  nombra `MP_ACCESS_TOKEN` y `MP_WEBHOOK_SECRET` como sus variables (diseño §15: `CAPABASE_APP_URL` «sí, en producción»)
  · **Bloquea:** no · **Se resuelve con:** Spec RF-18 «sin sus variables» y RF-21.

## 8. Fuera de la Spec
- Evitar una segunda suscripción en Mercado Pago si el admin contrata dos veces antes de pagar: la Spec no lo regula.
- Documentar `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` y `MP_API_URL` en `capabase_core/README.md` y
  `docs/brain/despliegue.md` (lo pide el diseño §15, no RF-21).
- Guardar `idExternoSuscripcion` y `proveedor` en la suscripción (modelo del diseño §3): RF-21 no lo exige; el adaptador
  ubica la suscripción por `external_reference`.
- Tiempo máximo de cada llamada a Mercado Pago (la referencia dice que Mercado Pago espera respuesta en menos de 22 s; la
  Spec no fija un tope del lado del adaptador).
