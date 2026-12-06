# Spec · bloque 2/6 · Mercado Pago (tarea 22)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-21 · C1». -->

- **Bloque:** 2/6 · **RF:** RF-21 · **Base:** no

---

<!-- 01-spec-RF-21.md -->
# Spec · tarea 22 · RF-21 · Adaptador de cobro Mercado Pago (suscripción con pago pendiente, firma y consulta)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Tanda:** bloque 2 «Mercado Pago» (RF-21), sobre el bloque base 1 (RF-18, RF-19, RF-20) · spec rehecha con las
  «Respuestas» del issue (`issue.md:19-73`, DF-047).

## 1. Objetivo
El núcleo gana el adaptador `mercadopago` de `ProveedorCobro` (RF-18): contratar crea en Mercado Pago una suscripción sin
plan asociado con pago pendiente y devuelve su enlace de pago; las notificaciones se aceptan solo con firma válida y se
aplican según la consulta al proveedor, nunca según el aviso. Sirve al admin que contrata un plan con precio y a la
plataforma, que cobra sin que un dato de tarjeta pase por el sistema (solo API y motor, sin pantallas).

## 2. Contexto (fuentes)
- Spec §1.6 · **RF-21** (mapa: línea 86, sin ⚠): cuerpo de `POST /preapproval`, respuesta `{ tipo: "redirigir", url }` con
  `init_point`, vuelta que consulta `GET /preapproval/{id}` y nunca activa sola, tópicos `subscription_preapproval` y
  `subscription_authorized_payment`, firma `x-signature`, consulta del recurso, ruta 200 e idempotente, `sincronizar` con
  `GET /preapproval/search`, `MP_API_URL`, `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, tabla única de lo que se confirma en el
  entorno de prueba, «Pasa la batería de contrato de RF-18».
- Spec §1.6 · **RF-18** (línea 83): `ProveedorCobro`, `CAPABASE_COBRO` («sin sus variables se usa `manual` y el log lo avisa
  una vez»; «un plan sin precio usa siempre `manual`»), eventos normalizados aplicados una sola vez (`eventos_cobro`,
  `<proveedor>:<id externo>`), rutas `cobro/:proveedor/notificacion` y `cobro/:proveedor/vuelta`, batería
  `capabase_core/src/cobro/contrato.test-kit.ts`.
- Spec §1.6 · **RF-24** (línea 89): `PUT /preapproval/{id}` con el nuevo `auto_recurring.transaction_amount`, `status:
  "paused"` y `status: "authorized"` (lo que la batería llama «cambiar, cancelar y reanudar»). **RF-19** (línea 84): correo de
  facturación = `payer_email`. **RF-20** (línea 85): `POST account/subscribe { planId }`.
- Spec §1.1 · **RN-03** (ningún dato de tarjeta pasa por el sistema) · **RN-05** (montos CLP en texto canónico) · **RN-07**
  (plan sin precio → solo manual) · **RN-09** (sin proveedor configurado, el cobro es manual).
- **Respuestas** de `smorales-ia` que mandan en esta spec (`issue.md`): RF-21 · P1 (línea 34: archivo `cobro/proveedor.ts`,
  el caso `mercadopago` dentro de `cobroFromEnv`), RF-21 · P2 (línea 35: consulta fallida → 500 genérico sin efectos; corte
  a los 10 s con `AbortSignal.timeout(10_000)`), RF-21 · P3 (línea 36: sin `CAPABASE_APP_URL` → `null` y `manual`), RF-21 · P4
  (línea 37: 409 «Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.»), RF-19 · P5 (línea 30: orden
  fijo de contratar), RF-20 · P1 (línea 31: contratar deja `planProximo`, también con Mercado Pago), RF-18 · P1 (línea 22:
  con Mercado Pago el período empieza al aplicar el pago), INT-1 · P2 (línea 71: «exactamente 1 `PUT`», búsqueda
  `preapproval/search?external_reference=<id>`, no se guarda el id). Las demás preguntas de la spec anterior: «se acepta el
  supuesto» (línea 73).
- Referencia de la API (no normativa; la nube no llega a Mercado Pago):
  `capa_estructura_sass/referencias/mercadopago-suscripciones.md` (línea 28: `init_point` «confirmar»; línea 35: `GET
  /authorized_payments/{id}` «confirmar»; líneas 50-52: registro de la URL de notificación y reintentos). Diseño de apoyo:
  `capa_estructura_sass/01-diseno-construccion.md` §9.1 (línea 291: `iniciar(org: Org, plan: Plan)`), §9.3 (línea 336), §15.
- Issue #22 «Notas» (`issue.md:17`): «todas las pruebas simulan fetch, como las de S3» · «Lo que la referencia marca
  "confirmar" va en una sola tabla del adaptador» · «Módulos nuevos en capabase_core/src/{cobro,…}/» · «Solo backend».
- ADR-034 (capa estructural; Mercado Pago primer proveedor) · ADR-002 (el cambio va al núcleo) · RO-86 (datos inventados).
- Skills de proyecto: `reglas-proyecto` (la prueba del núcleo va en `capabase_core/test/`; **gana** sobre la regla de tests
  co-ubicados de `spec-factory`, se reporta) · `stack-app` §Doppler (un secreto nunca se imprime ni va a un log) y §Sentry
  (un servicio caído se informa como «<servicio> respondió <status>», nunca con el cuerpo).
- Specs hermanas leídas: `01-spec-RF-18.md` (§3 SÍ: `cobroFromEnv`, `app.cobro.{proveedor, proveedorPara, aplicar}`, rutas
  `cobro/:proveedor/*`, 500 genérico ante un error que no es `HttpError`, C12; §3 NO líneas 114-115 deja a esta spec el
  adaptador, su caso en `cobroFromEnv` y `procesarVuelta`), `01-spec-RF-20.md` (§4: `POST account/subscribe` en
  `capabase_core/src/cobro/contratar.ts`; NO línea 63 deja aquí «redirigir» y todo Mercado Pago), `01-spec-RF-19.md` (NO
  línea 68: `payer_email`), `01-spec-RF-23.md` (NO línea 61) y `01-spec-RF-28.md` (NO línea 95): el `sincronizar` de Mercado
  Pago; `01-spec-RF-24.md` (§4 línea 94: modifica `cobro/mercadopago.ts` para el cierre con `status: "canceled"`). Todo lo
  que esas specs dejan a RF-21 está en el SÍ.
- Código medido el 06-12 (FA-48): `capabase_core/src/cobro/` **no existe** (lo crea el bloque 1); `Org` no tiene aún
  `perfilFacturacion` en `types.ts:452-458` (lo suma RF-19 como `Org.perfilFacturacion?` con `correoFacturacion`);
  `Suscripcion` en `types.ts:580-590`; `HttpError(status, message)` en `util/misc.ts:81`; el motor ya pasa
  `this.pack.branding.productName` a otros módulos (`engine/capabase.ts:173`, `:179`); el patrón de adaptador con `fetch`,
  `AbortSignal.timeout`, `node:crypto` y error con status sin clave es `avisos/correo.ts:34-46` y `:82-91` (reutilizar la
  forma, FA-125); `timingSafeEqual` ya se usa en `auth/auth.ts:17`; el doble de `fetch` de las pruebas es el de
  `capabase_core/test/correo.test.ts` (`vi.stubGlobal("fetch", …)`).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- `capabase_core/src/cobro/mercadopago.ts` implementa `ProveedorCobro` con `id: "mercadopago"`, sin dependencias nuevas
  (`fetch` y `node:crypto`), y exporta `mercadoPagoFromEnv(env, { producto })`: devuelve el adaptador si
  `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` y `CAPABASE_APP_URL` tienen valor (sin espacios a los lados), y `null` si falta
  alguna (RF-18 · RN-09 · Respuesta RF-21 · P3). `MP_API_URL` vacía o ausente → `https://api.mercadopago.com`.
- `cobroFromEnv` de `capabase_core/src/cobro/proveedor.ts` (bloque 1) suma el caso `CAPABASE_COBRO=mercadopago`: usa
  `mercadoPagoFromEnv`; si devuelve `null`, sigue en `manual` con el aviso único de RF-18 en el log, que nombra solo variables
  (Respuesta RF-21 · P1 y P3). `cobroFromEnv` recibe además un `{ producto }` opcional, y el motor le pasa
  `pack.branding.productName`.
- Toda llamada a Mercado Pago va a `MP_API_URL` con `Authorization: Bearer {MP_ACCESS_TOKEN}` y `Content-Type:
  application/json`, y lleva `signal: AbortSignal.timeout(10_000)` (RF-21 · Respuesta RF-21 · P2).
- `iniciar(org, plan)`: `POST /preapproval` con exactamente `reason` = «{producto} · plan {nombre del plan}»,
  `external_reference` = id de la empresa, `payer_email` = `org.perfilFacturacion.correoFacturacion` (RF-19),
  `auto_recurring { frequency: 1, frequency_type: "months", transaction_amount, currency_id: "CLP" }` (`transaction_amount`
  = `precioMensual` del plan como número JSON), `back_url` = `CAPABASE_APP_URL` sin barra final +
  `/api/cobro/mercadopago/vuelta` y `status: "pending"`; ningún campo de tarjeta (RN-03). Devuelve `{ tipo: "redirigir",
  url }` con el enlace de pago de la respuesta (RF-21).
- `POST account/subscribe` (ruta de RF-20, `cobro/contratar.ts`) con la suscripción `activa` o `pago_pendiente` responde 409
  «Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar plan.» sin llamar al proveedor ni avisar a nadie, en el
  lugar del orden fijo: rol (403) → correo confirmado (403) → plan (400) → datos de facturación (400) → **plan ya contratado
  (409)** → miembros (409) → proveedor. Desde `prueba` o `suspendida` se contrata (Respuesta RF-21 · P4 y RF-19 · P5).
- Contratar con Mercado Pago deja el plan pedido en `planProximo` sin tocar `planId`, estado ni período y sin crear cobro;
  un plan sin precio va por `manual` aunque Mercado Pago esté elegido (Respuesta RF-20 · P1 · RN-07; ambos los construye el
  bloque 1 y aquí se comprueban con Mercado Pago).
- Vuelta del navegador: `procesarVuelta(query)` (miembro opcional nuevo de `ProveedorCobro`) consulta `GET
  /preapproval/{id}` con el id del parámetro de la vuelta que fija `POR_CONFIRMAR_MP` y devuelve solo los eventos que salen de
  esa consulta; un estado `authorized` no produce `pago_confirmado` (la vuelta nunca activa sola); sin ese parámetro no
  consulta. La ruta `cobro/:proveedor/vuelta` del bloque 1 llama a `procesarVuelta` cuando el proveedor lo tiene, aplica sus
  eventos con `app.cobro.aplicar` y redirige igual a `/configuracion/plan?pago=confirmando` (RF-21 · RF-18).
- `procesarNotificacion({ cabeceras, query, cuerpo })` valida la firma antes de todo: `x-signature` separada por `,` y luego
  por `=` en `ts` y `v1`; texto `id:<data.id de la query en minúsculas>;request-id:<x-request-id>;ts:<ts>;`; HMAC-SHA256
  hexadecimal con `MP_WEBHOOK_SECRET`; comparación con `v1` en tiempo constante (`timingSafeEqual`); `ts` con menos de 10
  minutos de antigüedad. Falta la cabecera, falta `x-request-id`, falta `data.id`, la firma no coincide o `ts` es viejo →
  `HttpError(401, …)`, sin llamar a `fetch` y sin efectos (RF-21).
- Con firma válida se consulta el recurso y se aplica lo que dice la consulta, nunca el cuerpo de la notificación: tópico
  `subscription_authorized_payment` → consulta del cobro autorizado y de su suscripción (`GET /preapproval/{id}`, de donde
  sale la empresa por `external_reference`); cobro pagado → `pago_confirmado` (`idExterno` = id del cobro, `monto` = su
  importe como texto canónico CLP, `moneda: "CLP"`, `fecha`, `periodo` = `AAAA-MM` de la fecha en America/Santiago); cobro
  rechazado → `pago_rechazado`; cobro en proceso → ningún evento. Tópico `subscription_preapproval` → `GET
  /preapproval/{data.id}`; estado cancelado → `suscripcion_cancelada`; otro estado → ningún evento. Otro tópico → ningún
  evento y ninguna consulta (RF-21 · RF-18).
- Una notificación repetida se aplica una sola vez y `POST cobro/mercadopago/notificacion` responde 200 las dos veces (RF-21
  · RF-18 `eventos_cobro`). Si la consulta falla (status no 2xx, error de red o corte a los 10 s), la ruta responde 500
  «Algo no salió bien. Inténtalo de nuevo en unos segundos.» sin efectos, para que Mercado Pago reintente (Respuesta RF-21 ·
  P2; RF-18 C12).
- `sincronizar(sus)`: `GET /preapproval/search?external_reference=<orgId>` y, por cada suscripción hallada, sus cobros
  autorizados (búsqueda de `POR_CONFIRMAR_MP`), devueltos como los mismos eventos que una notificación (RF-21 · RF-18).
- `cambiarPlan(sus, plan)`, `cancelar(sus)` y `reanudar(sus)`: ubican la suscripción con `GET
  /preapproval/search?external_reference=<orgId>` (la primera cuyo estado no es el cancelado) y hacen exactamente un `PUT
  /preapproval/{id}` con `{ auto_recurring: { transaction_amount, currency_id: "CLP" } }`, `{ status: "paused" }` y `{
  status: "authorized" }` respectivamente; el id no se guarda en la suscripción (RF-24 · Respuesta INT-1 · P2).
- Una respuesta no 2xx de Mercado Pago rechaza con un `Error` cuyo mensaje es «Mercado Pago respondió <status>»; un corte
  por tiempo, con «Mercado Pago no respondió a tiempo» (forma de `avisos/correo.ts:87`); ningún error, log ni serialización
  del adaptador contiene `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` ni el cuerpo de la respuesta (skill `stack-app` §Doppler y
  §Sentry).
- Una sola tabla exportada `POR_CONFIRMAR_MP` en `mercadopago.ts` con lo que se confirma en el entorno de prueba: campo del
  enlace de pago (`init_point`), cómo se registra la URL de notificación, parámetro de la vuelta con el id de la suscripción,
  ruta de consulta y de búsqueda de cobros autorizados, campos del cobro (estado, importe, fecha, id de la suscripción),
  estados del cobro (pagado, rechazado, en proceso) y de la suscripción cancelada, y la unidad de `ts`. El resto del archivo
  lee esos valores solo de la tabla (RF-21 · `issue.md:17`).
- El adaptador pasa la batería `capabase_core/src/cobro/contrato.test-kit.ts` de RF-18 con `fetch` simulado (RF-21).

**NO**
- La interfaz `ProveedorCobro` y `EventoCobro`, `app.cobro.aplicar`, la colección `eventos_cobro`, el aviso único del log,
  `proveedorPara` (plan sin precio → `manual`), las rutas `cobro/:proveedor/*` y su 500 genérico, y la batería (→ #22 RF-18 ·
  Spec §1.6, bloque 1; su spec lo tiene en su SÍ). Aquí solo el caso `mercadopago`, el `{ producto }` de `cobroFromEnv` y la
  llamada a `procesarVuelta` en la vuelta.
- `GET/PUT account/billing-profile`, la ruta `POST account/subscribe` con su rol, correo confirmado, plan, datos de
  facturación, miembros, `planProximo` e instrucciones del manual (→ #22 RF-19 y RF-20 · Spec §1.6, bloque 1). Aquí solo el
  409 «plan ya contratado» en su lugar del orden.
- Lo que hace `aplicar` con cada evento (período nuevo, `planProximo` → `planId`, avisos, reactivación) (→ #22 RF-18 y RF-23
  · Spec §1.6, bloques 1 y 3).
- Las rutas `account/change-plan`, `account/cancel` y `account/resume`, sus 409 (incluido el plan a convenir con Mercado
  Pago) y el `PUT` con `status: "canceled"` al cierre (→ #22 RF-24 · Spec §1.6, bloque 3; su §4 modifica `cobro/mercadopago.ts`
  para el cierre).
- La tarea `cobros` que llama a `sincronizar` (→ #22 RF-23 · Spec §1.6 · `issue.md:43`, bloque 3) y `POST
  plataforma/orgs/:id/sync` conectado al proveedor (→ #22 RF-18 · `issue.md:25`: «Se construye en el bloque 3»).
- Guardar el id de la preaprobación o un campo nuevo en `Suscripcion` (`types.ts`): manda la búsqueda por
  `external_reference` (Respuesta INT-1 · P2).
- Adaptadores `flow` y `lemonsqueezy` (RF-43, RF-44 · Spec §1.10; `issue.md:17`: fuera de esta tanda).
- Pantallas, SDK (`client.ts`), `CONTRATO-UI.md`, `README.md`, `docs/brain/despliegue.md`; dependencias nuevas; tocar
  `plataforma/cobros.ts`, `plataforma/suscripciones.ts`, `datos/cobros-plataforma.ts` o `cobro/aplicar.ts`; refactor de
  `avisos/correo.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/mercadopago.ts` | crear | adaptador `mercadopago`, `mercadoPagoFromEnv`, firma, consultas, `procesarVuelta`, corte a 10 s, tabla `POR_CONFIRMAR_MP` |
| `capabase_core/src/cobro/proveedor.ts` | modificar | (del bloque 1) miembro opcional `procesarVuelta?`; caso `mercadopago` y `{ producto }` en `cobroFromEnv` |
| `capabase_core/src/cobro/contratar.ts` | modificar | (del bloque 1, RF-20) 409 «plan ya contratado» entre datos de facturación y miembros |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: pasar `producto: this.pack.branding.productName` a `cobroFromEnv` |
| `capabase_core/src/api/handler.ts` | modificar | la vuelta `cobro/:proveedor/vuelta` llama a `procesarVuelta` si existe y aplica sus eventos antes de redirigir |
| `capabase_core/test/cobro-mercadopago.test.ts` | crear | pruebas de C1..C27 con `fetch` simulado y la batería de contrato |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo); gana sobre la regla de
pruebas co-ubicadas de `spec-factory` y se reporta.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Valores comunes (inventados, RO-86): `MP_ACCESS_TOKEN=token-falso-de-prueba`,
`MP_WEBHOOK_SECRET=secreto-falso-de-prueba`, `MP_API_URL=https://mp.ejemplo.test`,
`CAPABASE_APP_URL=https://app.ejemplo.test`, `CAPABASE_COBRO=mercadopago`; reloj `vi.useFakeTimers({ toFake: ["Date"] })`
en `2026-12-05T15:00:00.000Z`. **Motor MP** = `Capabase` con `MemoryStore`, `Correo` simulado (nunca un envío real), un pack
con `branding.productName` «Producto Prueba» y esas variables; planes `inicial` «Inicial» (`precioMensual: "19900"`),
`profesional` «Profesional» (`"29900"`) y `empresa` «Empresa» (`""`). **Empresa lista** = «Empresa Prueba» con su admin
Ana (`correoVerificado: true`), un editor, perfil de facturación completo (RF-19; `correoFacturacion`
«facturas@ejemplo.test») y suscripción `prueba` con `planId: "inicial"`. «Firma válida» = `x-signature: ts=<ahora en
segundos>,v1=<HMAC-SHA256 hex de id:<data.id en minúsculas>;request-id:req-1;ts:<ts>; con el secreto de prueba>` y
`x-request-id: req-1`. «Notificación de X» = `POST /api/cobro/mercadopago/notificacion?data.id=X&type=subscription_authorized_payment`
sin cookie, con firma válida. «Cobro MP X pagado (rechazado, en proceso) por M el F» = el `fetch` simulado responde a la
consulta del cobro autorizado X (ruta de `POR_CONFIRMAR_MP`) el estado pagado (rechazado, en proceso) de la tabla, importe M,
fecha F y suscripción `pre-1`, y a `GET https://mp.ejemplo.test/preapproval/pre-1` `{ "id": "pre-1", "status": "authorized",
"external_reference": <id de la empresa> }`. Llamadas por `createHandlers(app)` con `Request` estándar.

- **C1** · Dado el adaptador de `mercadoPagoFromEnv(<valores comunes>, { producto: "Producto Prueba" })` y `fetch` simulado
  que responde 201 `{ "id": "pre-1", "init_point": "https://mp.ejemplo.test/pagar/pre-1" }` · Cuando se llama `iniciar(org,
  plan)` con la empresa `org_prueba` (perfil con `correoFacturacion` «facturas@ejemplo.test») y el plan `profesional` ·
  Entonces `fetch` se llama una vez con `POST https://mp.ejemplo.test/preapproval`, cabeceras `Authorization: Bearer
  token-falso-de-prueba` y `Content-Type: application/json`, y un cuerpo JSON cuyas claves son exactamente `reason`,
  `external_reference`, `payer_email`, `auto_recurring`, `back_url` y `status`, con `reason` «Producto Prueba · plan
  Profesional», `external_reference` `org_prueba`, `payer_email` `facturas@ejemplo.test`, `auto_recurring` `{ frequency: 1,
  frequency_type: "months", transaction_amount: 29900, currency_id: "CLP" }`, `back_url`
  `https://app.ejemplo.test/api/cobro/mercadopago/vuelta` y `status` `pending`; y devuelve `{ tipo: "redirigir", url:
  "https://mp.ejemplo.test/pagar/pre-1" }`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C1 · contratar crea la suscripción con pago pendiente»
- **C2** · Dado el motor MP, la empresa lista y `fetch` simulado como en C1 · Cuando Ana hace `POST /api/account/subscribe
  { "planId": "profesional" }` · Entonces responde 200 con `{ "tipo": "redirigir", "url": "https://mp.ejemplo.test/pagar/pre-1" }`;
  el único `fetch` es el `POST https://mp.ejemplo.test/preapproval` con `reason` «Producto Prueba · plan Profesional»; la
  suscripción queda con `planProximo: "profesional"`, `planId: "inicial"` y `estado: "prueba"`, y la empresa no tiene cobros
  · **Respuesta:** issue.md §Respuestas RF-20 · P1
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C2 · subscribe con Mercado Pago redirige al enlace de pago»
- **C3** · Dado `console.warn` espiado y tres entornos con los valores comunes salvo uno: sin `MP_WEBHOOK_SECRET`; sin
  `MP_ACCESS_TOKEN`; sin `CAPABASE_APP_URL` · Cuando se llama `mercadoPagoFromEnv` y `cobroFromEnv` con cada uno, y en un
  motor MP con cada uno Ana hace `POST /api/account/subscribe { "planId": "profesional" }` · Entonces `mercadoPagoFromEnv`
  devuelve `null`; `cobroFromEnv` devuelve `id: "manual"` y deja exactamente una llamada nueva a `console.warn` cuyo texto
  contiene «CAPABASE_COBRO» y «manual» y no contiene `token-falso-de-prueba` ni `secreto-falso-de-prueba`; `subscribe` responde
  200 con `tipo: "instrucciones"` y `fetch` no se llama
  · **Respuesta:** issue.md §Respuestas RF-21 · P3
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C3 · sin sus variables queda el cobro manual»
- **C4** · Dado `mercadoPagoFromEnv` sin `MP_API_URL` (en otro caso con `MP_API_URL=""`, y en otro con
  `CAPABASE_APP_URL=https://app.ejemplo.test/`) · Cuando se llama `iniciar` · Entonces la URL llamada es
  `https://api.mercadopago.com/preapproval` en los dos primeros, y en el tercero `back_url` es
  `https://app.ejemplo.test/api/cobro/mercadopago/vuelta`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C4 · MP_API_URL por omisión y APP_URL sin barra final»
- **C5** · Dado el motor MP y la empresa lista · Cuando Ana hace `POST /api/account/subscribe { "planId": "empresa" }` (plan
  sin precio) · Entonces responde 200 con `tipo: "instrucciones"` y `fetch` no se llama
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C5 · un plan sin precio no va a Mercado Pago»
- **C6** · Dado el motor MP con la empresa lista en `activa` (y en otro caso en `pago_pendiente`), y otro motor igual con
  `CAPABASE_COBRO` vacío y un operador activo · Cuando Ana hace `POST /api/account/subscribe { "planId": "profesional" }` en
  cada uno · Entonces los tres responden 409 con `{"error":"Tu cuenta ya tiene un plan contratado. Para cambiarlo usa Cambiar
  plan."}`; `fetch` no se llama; el `Correo` simulado no recibe llamadas; la suscripción es igual (`toEqual`) a la de antes
  · **Respuesta:** issue.md §Respuestas RF-21 · P4
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C6 · una cuenta con plan contratado no contrata otra vez»
- **C7** · Dado el motor MP con la empresa lista en `activa` · Cuando el editor hace `POST /api/account/subscribe {
  "planId": "profesional" }`; Ana lo hace con `{ "planId": "no_existe" }`; y Ana lo hace con `{ "planId": "profesional" }`
  tras dejar vacío el `rut` del perfil de facturación · Entonces responden, en ese orden, 403 `{"error":"Tu rol no permite
  esta acción"}`, 400 `{"error":"El plan no existe"}` y 400 `{"error":"Completa los datos de facturación de tu empresa"}`
  (no el 409), y `fetch` no se llama
  · **Respuesta:** issue.md §Respuestas RF-19 · P5
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C7 · el 409 va después de rol, plan y datos de facturación»
- **C8** · Dado el motor MP con la empresa lista en `suspendida` con `suspendidaPor: "impago"` y `fetch` como en C1 · Cuando
  Ana hace `POST /api/account/subscribe { "planId": "profesional" }` · Entonces responde 200 con `{ "tipo": "redirigir", "url":
  "https://mp.ejemplo.test/pagar/pre-1" }`
  · **Respuesta:** issue.md §Respuestas RF-21 · P4
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C8 · desde suspendida se vuelve a contratar»
- **C9** · Dado el motor MP con la empresa lista y `fetch` simulado que a `GET https://mp.ejemplo.test/preapproval/pre-1`
  responde 200 `{ "id": "pre-1", "status": "authorized", "external_reference": <id de la empresa> }` · Cuando se pide `GET
  /api/cobro/mercadopago/vuelta?<parámetro de la vuelta de POR_CONFIRMAR_MP>=pre-1` sin cookie, y después `GET
  /api/cobro/mercadopago/vuelta` sin parámetros · Entonces las dos responden 303 con `Location`
  `https://app.ejemplo.test/configuracion/plan?pago=confirmando`; `fetch` se llamó una sola vez, con `GET
  https://mp.ejemplo.test/preapproval/pre-1`; la suscripción sigue en `prueba`, la empresa no tiene cobros y `eventos_cobro`
  está vacía
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C9 · la vuelta consulta y nunca activa sola»
- **C10** · Dado el motor MP con la empresa lista · Cuando llega `POST
  /api/cobro/mercadopago/notificacion?data.id=PAGO-ABC&type=subscription_authorized_payment` con `x-signature` cuyo `v1` es la
  firma válida con su último carácter cambiado · Entonces responde 401, `fetch` no se llama, la empresa no tiene cobros y
  `eventos_cobro` está vacía
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C10 · firma inválida: 401 sin efectos»
- **C11** · Dado `procesarNotificacion` del adaptador con `data.id=pago-abc` y cinco casos: firma válida con `ts` de hace 11
  minutos; sin cabecera `x-signature`; sin cabecera `x-request-id`; sin `data.id` en la query; firma válida con `ts` de hace 9
  minutos y la consulta respondida como cobro en proceso · Cuando se llama en cada caso · Entonces los cuatro primeros
  rechazan con un `HttpError` de `status` 401 y `fetch` no se llama; el quinto devuelve `[]` tras llamar a `fetch`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C11 · ts viejo o datos de firma ausentes: 401»
- **C12** · Dado `data.id=PAGO-ABC` en la query · Cuando la firma se calculó con `id:pago-abc;…` y, en otro caso, con
  `id:PAGO-ABC;…` · Entonces el primero pasa la firma (se llama a `fetch`) y el segundo rechaza con 401 sin llamar a `fetch`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C12 · el id del texto firmado va en minúsculas»
- **C13** · Dado el archivo `capabase_core/src/cobro/mercadopago.ts` · Cuando se busca la comparación de la firma · Entonces
  usa `timingSafeEqual` de `node:crypto` y ninguna línea compara el texto `v1` entero con `===` ni `!==` (comparar largos,
  `v1.length`, sí se permite)
  · **Verifica:** `grep -c "timingSafeEqual" capabase_core/src/cobro/mercadopago.ts` imprime 1 o más y `grep -nE
  "\bv1 (===|!==)|(===|!==) v1([^.[:alnum:]_]|$)" capabase_core/src/cobro/mercadopago.ts` no imprime nada (el tiempo
  constante no se observa en una prueba unitaria; el archivo aún no existe: se corre al construir)
- **C14** · Dado el motor MP con la empresa lista y el cobro MP `PAGO-ABC` pagado por 29900 el `2026-12-05T15:00:00Z` ·
  Cuando llega dos veces la notificación de `PAGO-ABC` · Entonces las dos responden 200; la empresa tiene un solo cobro
  `pagado` con `monto: "29900"`, `proveedor: "mercadopago"`, `idExterno: "PAGO-ABC"` y `periodo: "2026-12"`;
  `eventos_cobro` tiene solo `mercadopago:PAGO-ABC`; la suscripción queda `activa` con `proveedor: "mercadopago"` y
  `periodoInicio: "2026-12-05T15:00:00.000Z"`
  · **Respuesta:** issue.md §Respuestas RF-18 · P1
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C14 · pago confirmado una sola vez aunque llegue repetido»
- **C15** · Dado C14, pero el cuerpo de la notificación trae `{"status":"approved"}` y el cobro MP `PAGO-ABC` está rechazado
  · Cuando llega la notificación · Entonces responde 200, la empresa no tiene cobros `pagado` y la suscripción queda
  `pago_pendiente`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C15 · manda la consulta, no el aviso: pago rechazado»
- **C16** · Dado C14, pero el cobro MP `PAGO-ABC` está en proceso · Cuando llega la notificación · Entonces responde 200, la
  suscripción sigue en `prueba` y la empresa no tiene cobros
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C16 · cobro en proceso: sin efectos»
- **C17** · Dado C14, pero el cuerpo de la notificación trae `external_reference` de otra empresa «Otra Empresa» y la
  consulta de `pre-1` dice la empresa lista · Cuando llega la notificación · Entonces el cobro `pagado` queda en la empresa
  lista y «Otra Empresa» no tiene cobros
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C17 · la empresa sale de la consulta»
- **C18** · Dado `procesarNotificacion` con firma válida, `type=subscription_preapproval` y `data.id=pre-1` · Cuando `GET
  https://mp.ejemplo.test/preapproval/pre-1` responde el estado cancelado de `POR_CONFIRMAR_MP` con `external_reference:
  "org_prueba"` (y, en otro caso, `status: "authorized"`) · Entonces devuelve un solo evento con `tipo:
  "suscripcion_cancelada"` y `orgId: "org_prueba"` (y en el otro caso `[]`)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C18 · suscripción cancelada por el proveedor»
- **C19** · Dado `procesarNotificacion` con firma válida y `type=subscription_preapproval_plan` · Cuando se llama · Entonces
  devuelve `[]` y `fetch` no se llama
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C19 · tópico ajeno: sin consulta ni eventos»
- **C20** · Dado `fetch` simulado que a `GET https://mp.ejemplo.test/preapproval/search?external_reference=org_prueba`
  responde la suscripción `pre-1` y a la búsqueda de cobros autorizados de `pre-1` (de `POR_CONFIRMAR_MP`) un cobro pagado
  `PAGO-XYZ` por 29900 · Cuando se llama `sincronizar(sus)` con `orgId: "org_prueba"` · Entonces devuelve un
  `pago_confirmado` con `orgId: "org_prueba"`, `idExterno: "PAGO-XYZ"`, `monto: "29900"` y `moneda: "CLP"`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C20 · sincronizar recupera un pago sin notificación»
- **C21** · Dado `fetch` simulado que a la búsqueda por `external_reference=org_prueba` responde `pre-1` con `status:
  "authorized"` · Cuando se llama `cambiarPlan(sus, plan)` con un plan de `precioMensual: "49900"`, luego `cancelar(sus)` y
  luego `reanudar(sus)` · Entonces el `fetch` recibe exactamente 3 llamadas `PUT`, todas a
  `https://mp.ejemplo.test/preapproval/pre-1`, con los cuerpos `{ "auto_recurring": { "transaction_amount": 49900,
  "currency_id": "CLP" } }`, `{ "status": "paused" }` y `{ "status": "authorized" }` en ese orden, y cada `PUT` va precedido
  de un `GET` a esa búsqueda
  · **Respuesta:** issue.md §Respuestas INT-1 · P2
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C21 · cambiar, cancelar y reanudar en Mercado Pago»
- **C22** · Dado `fetch` simulado que responde 500 con un cuerpo que contiene «detalle-interno» · Cuando se llama `iniciar`
  (y, en otros casos, `sincronizar` y `procesarNotificacion` con firma válida) · Entonces cada llamada rechaza con un `Error`
  cuyo mensaje es exactamente «Mercado Pago respondió 500», y ni ese mensaje ni lo escrito en `console.error`,
  `console.warn` o `console.info` contiene `token-falso-de-prueba`, `secreto-falso-de-prueba` ni «detalle-interno»
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C22 · error con el status, sin secretos ni cuerpo»
- **C23** · Dado el motor MP con la empresa lista y `fetch` simulado que a la consulta del cobro `PAGO-ABC` responde 503 la
  primera vez y después como cobro MP `PAGO-ABC` pagado por 29900 el `2026-12-05T15:00:00Z` · Cuando llega dos veces la
  notificación de `PAGO-ABC` · Entonces la primera responde 500 con `{"error":"Algo no salió bien. Inténtalo de nuevo en unos
  segundos."}`, sin registros en `eventos_cobro`, sin cobros y con la suscripción igual (`toEqual`) a la de antes; la segunda
  responde 200 y deja exactamente un cobro `pagado`
  · **Respuesta:** issue.md §Respuestas RF-21 · P2
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C23 · consulta fallida: 500 para que Mercado Pago reintente»
- **C24** · Dado `AbortSignal.timeout` espiado (llama al original) y `fetch` simulado que anota el `init` de cada llamada ·
  Cuando se llaman `iniciar`, `procesarNotificacion` con firma válida, `sincronizar` y `cancelar` · Entonces cada llamada a
  `fetch` trae `init.signal` igual a un valor devuelto por `AbortSignal.timeout(10000)` y el espía solo recibió `10000`; y con
  `fetch` que rechaza con `new DOMException("corte", "TimeoutError")`, `iniciar` rechaza con un `Error` de mensaje «Mercado Pago
  no respondió a tiempo», la notificación de `PAGO-ABC` por la ruta responde 500 con el mensaje de C23 sin registros en
  `eventos_cobro`, y `POST /api/account/subscribe { "planId": "profesional" }` de Ana responde 500 con ese mismo mensaje
  · **Respuesta:** issue.md §Respuestas RF-21 · P2
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C24 · cada llamada se corta a los 10 segundos»
- **C25** · Dado el adaptador de `mercadoPagoFromEnv` con los valores comunes · Cuando se serializa con `JSON.stringify` y con
  `util.inspect` · Entonces ninguna de las dos salidas contiene `token-falso-de-prueba` ni `secreto-falso-de-prueba`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C25 · el adaptador no muestra sus secretos»
- **C26** · Dado `POR_CONFIRMAR_MP` exportada desde `mercadopago.ts` · Cuando la prueba la importa · Entonces trae el campo
  del enlace de pago con el valor `init_point`, el registro de la URL de notificación, el parámetro de la vuelta, la ruta de
  consulta y la de búsqueda de cobros autorizados, los campos del cobro, los estados pagado, rechazado y en proceso del cobro,
  el estado cancelado de la suscripción y la unidad de `ts`; y en el archivo el texto `"init_point"` aparece una sola vez
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «C26 · una sola tabla por confirmar» y `grep -c
  '"init_point"' capabase_core/src/cobro/mercadopago.ts` imprime `1` (se corre al construir)
- **C27** · Dado el adaptador de Mercado Pago con `fetch` simulado y las notificaciones firmadas que pide el arnés · Cuando
  `capabase_core/test/cobro-mercadopago.test.ts` llama `probarContrato("mercadopago", arnes)` de
  `capabase_core/src/cobro/contrato.test-kit.ts` · Entonces la salida de vitest lista bajo «mercadopago» los seis casos de
  la batería aprobados
  · **Verifica:** `pnpm --filter @capabase/core exec vitest run cobro-mercadopago` termina con código 0 y lista los seis
  nombres de la batería (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`, FA-138); y
  `pnpm --filter @capabase/core test` y `pnpm --filter @capabase/core typecheck` salen con código 0

Regla D (botón en vuelo, gerundio) y mensajes de pantalla: no aplican, la tanda no trae pantallas (`issue.md:17`).

## 6. Riesgos y supuestos
- **Riesgo de datos:** con `fetch` real, `iniciar` crea una suscripción en Mercado Pago y `cambiarPlan`, `cancelar` y
  `reanudar` cambian una suscripción que cobra a un cliente: escrituras externas irreversibles. Las pruebas simulan `fetch`
  siempre (la nube no llega a Mercado Pago); la prueba real la hace `smorales-ia` con credenciales de prueba después de la
  tanda (referencia línea 6). En la base, `aplicar` escribe `cobros`, `suscripciones`, `eventos_cobro` y `avisos` por cada
  evento que este adaptador devuelve: un evento mal clasificado activa o deja morosa una cuenta. Desde `prueba`, contratar
  dos veces antes de pagar crea dos preaprobaciones (ver «Fuera de la Spec»).
- **Riesgo de seguridad:** una notificación falsa activaría una cuenta sin pago; lo cubren la firma (C10–C13), la consulta al
  proveedor (C15, C17) y la idempotencia (C14). `MP_ACCESS_TOKEN` y `MP_WEBHOOK_SECRET` viven en Doppler; en pruebas, valores
  inventados obvios (C22, C25). El revisor-seguridad mira que la ruta pública de la vuelta no devuelva datos de la empresa.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/cobro/**`, `capabase_core/src/api/**` y
  `capabase_core/src/engine/**` (`factory.config.json` → `riesgo.reglas_proyecto`; skill `reglas-proyecto`
  §revisor-riesgo). Sin auto-merge. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · Los archivos del bloque 1 son `cobro/proveedor.ts` (Respuesta RF-21 · P1), `cobro/contratar.ts` (`01-spec-RF-20.md`
  §4) y la acción de la vuelta en `api/handler.ts` (`01-spec-RF-18.md` §4). Si el bloque 1 ya construyó el 409 «plan ya
  contratado» por el orden de RF-19 · P5, este bloque solo lo comprueba (C6, C7) y `contratar.ts` queda sin cambios.
- **S2** · `{plan}` de `reason` es el `nombre` del plan y `{producto}` es `pack.branding.productName` (RF-29; mismo uso en
  `engine/capabase.ts:173`). `{APP_URL}` es `CAPABASE_APP_URL` (`auth/tokens.ts:190`).
- **S3** · `transaction_amount` va como número JSON igual al texto canónico de `precioMensual` (la API pide número; es
  conversión de formato, no aritmética: RN-05 sigue para sumas y comparaciones). El importe que devuelve la consulta vuelve a
  texto canónico sin decimales.
- **S4** · Los valores de `POR_CONFIRMAR_MP` que la referencia no da (parámetro `preapproval_id` de la vuelta, ruta `GET
  /authorized_payments/{id}` y su búsqueda por `preapproval_id`, campos del cobro, estados pagado/rechazado/en proceso,
  estado `canceled` de la suscripción, `ts` en segundos) son provisionales y los confirma `smorales-ia` en el entorno de
  prueba (Spec RF-21; referencia líneas 28, 35 y 50). Con la URL de notificación registrada fuera del cuerpo, `POST
  /preapproval` lleva exactamente los campos de la Spec, sin `notification_url`.
- **S5** · El texto del 401 de firma inválida lo elige el constructor (Mercado Pago no lo lee y no se muestra a una persona);
  los criterios miden el status.
- **S6** · Si la consulta de `procesarVuelta` falla, la vuelta redirige igual a `/configuracion/plan?pago=confirmando` sin
  aplicar nada: la vuelta nunca activa (RF-21) y la notificación o `sincronizar` recuperan el pago. Ningún criterio lo fija
  (P1).

## 7. Preguntas abiertas
- P1 · Si la consulta de la vuelta a Mercado Pago falla, ¿el navegador vuelve igual a la pantalla del plan (S6) o ve un
  error? · **Bloquea:** no (S6) · **Se resuelve con:** Spec RF-18 («redirige a `/configuracion/plan?pago=confirmando`») y
  RF-21 («nunca activa por sí sola»), respuesta de smorales-ia.

## 8. Fuera de la Spec
- Dos `POST account/subscribe` desde `prueba` antes de pagar crean dos preaprobaciones en Mercado Pago; el 409 de la
  Respuesta RF-21 · P4 solo cubre `activa` y `pago_pendiente`. La Spec no regula anular la preaprobación anterior.
- Documentar `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` y `MP_API_URL` en `capabase_core/README.md` y `docs/brain/despliegue.md`
  (diseño §15; RF-21 no lo pide).
