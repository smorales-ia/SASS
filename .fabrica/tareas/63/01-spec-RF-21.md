# Spec · tarea 63 · RF-21 · Mercado Pago sin doble cobro: intento por suscripción y tope de la notificación

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63
- **Tanda:** bloque 2 «aplicar pagos, contratar y tope de notificación» (RF-18, RF-21), sobre el bloque base 1 (RF-28).
  Esta spec es la parte de RF-21; la de RF-18 se compone con ella en `01-spec.md` del bloque.

## 1. Objetivo
Cuando un admin vuelve a contratar con Mercado Pago (cuenta en `prueba` o `suspendida`), la suscripción anterior que
quedó sin pagar se anula en Mercado Pago antes de crear otra, para que nadie quede con dos cobros vivos. Cada suscripción
creada queda anotada como intento de cobro (id externo, plan y monto), y el pago que Mercado Pago confirma trae el id de su
suscripción, para que el punto único de aplicación (RF-18) active el plan de la suscripción pagada. La notificación pública
de Mercado Pago rechaza con 413 un cuerpo mayor al tope sin leerlo entero y antes de mirar la firma.

## 2. Contexto (fuentes)
- Spec §1.6 · **RF-21** (mapa: línea 86, sin ⚠): `POST account/subscribe { planId }` crea `POST /preapproval` con
  `status: "pending"` y «responde `{ tipo: "redirigir", url }`»; las notificaciones se aceptan solo con firma válida, «si no,
  401 sin efectos»; «Lo que se debe confirmar en el entorno de prueba (…) queda en una sola tabla del adaptador»; «Pasa la
  batería de contrato de RF-18».
- Spec §1.6 · **RF-18** (línea 83): eventos normalizados «se aplican en un solo lugar y una sola vez»; ruta
  `POST cobro/:proveedor/notificacion`. **RF-20** (línea 85): `POST account/subscribe` (contratar deja `planProximo`).
  **RF-24** (línea 89): el estado que se envía a Mercado Pago para terminar una suscripción es `status: "canceled"`.
- Spec §1.1 · **RN-05** (montos CLP en texto canónico; comparar con `equalDecimals`).
- Pedido (issue #63, cuerpo literal): punto 1 «se activa el plan que corresponde a la suscripción pagada. Un pago que no
  calza con ningún intento se registra, no activa nada y avisa a los operadores» (`issue.md:19`); punto 2 «volver a
  contratar en prueba o suspendida (`cobro/contratar.ts`) deja anulada la suscripción anterior sin pagar antes de crear
  otra» (`issue.md:20`); punto 3 «su id externo guardado» (`issue.md:21`); topes: «rechaza con 413 un cuerpo mayor al tope
  sin leerlo entero, también la notificación pública de cobro antes de validar la firma» (`issue.md:28`); «pruebas con
  `fetch` simulado (…) Lo que dependa de confirmar un campo de su API queda en la tabla `POR_CONFIRMAR_MP` (…) Sin
  dependencias nuevas. Solo backend» (`issue.md:34`). Sin «Respuestas» (`issue.md:36-37`, vacía). Sin adjuntos.
- **Choque con una respuesta anterior:** la Respuesta INT-1 · P2 de #22 fijó «no se guarda el id» de la preaprobación
  (`.fabrica/tareas/22/01-spec-RF-21.md` §3 NO, «Guardar el id de la preaprobación»). El pedido #63, del mismo responsable
  y posterior, pide lo contrario (`issue.md:21`); la Spec no dice nada sobre guardarlo (RF-21, RF-24). Manda el pedido
  nuevo; queda anotado en §6 (S1).
- RO-110 (todo cuerpo de internet se acota antes de leerlo; hoy el tope de la notificación corta solo por
  `content-length`, `docs/brain/reglas/capa-servidor.md:13-19`) · RO-99 (una prueba vieja que fija el objeto entero se lista
  en §4, `docs/brain/reglas/tests.md:5-10`) · RO-86 (datos inventados) · ADR-034 (`cobro`, `plataforma` y `api` de riesgo
  alto) · ADR-002 (el cambio va al núcleo).
- Skills de proyecto: `reglas-proyecto` (prueba del núcleo en `capabase_core/test/`: **gana** sobre la regla de pruebas
  co-ubicadas de `spec-factory`, se reporta; error sin detalle = texto canónico del núcleo) · `stack-app` §Doppler y §Sentry
  (un error de Mercado Pago dice solo el status, nunca el token ni el cuerpo).
- Código medido el 22-12-2026 (FA-48): la premisa del punto 2 es cierta: `contratar` (`capabase_core/src/cobro/contratar.ts:46-48`)
  llama `proveedor.iniciar` y `fijarPlanProximo` sin mirar suscripciones anteriores; `iniciar` de Mercado Pago
  (`capabase_core/src/cobro/mercadopago.ts:196-211`) devuelve solo `{ tipo, url }` y descarta el `id` de la respuesta;
  `eventosDeCobro` (`mercadopago.ts:147-163`) no pone en el `pago_confirmado` la suscripción de la cuota, aunque la lee
  (`campoCobro.suscripcion`); `Suscripcion` (`capabase_core/src/types.ts:596-616`) no guarda ningún id externo;
  `aplicar` (`capabase_core/src/cobro/aplicar.ts:85`) pasa `planProximo` a `planId` sin mirar qué se pagó. El tope de la
  notificación (`capabase_core/src/api/handler.ts:74-75`, `:184-185`) responde **400** «La notificación es demasiado
  grande» y solo si viene `content-length`; sin la cabecera, `req.text()` (`handler.ts:188`) lee el cuerpo entero.
  Pruebas viejas que fijan el objeto entero y cambian con este pedido: `capabase_core/test/cobro-mercadopago.test.ts:293`
  (`iniciar` → `toEqual({ tipo, url })`) y `:572` (`pago_confirmado` → `toEqual`). Las que miden la respuesta HTTP de
  `subscribe` (`cobro-mercadopago.test.ts:302`, `:406`; `integracion-cobro.test.ts:300`) no cambian: la respuesta sigue
  siendo `{ tipo, url }`.
- Specs hermanas: ninguna de la tanda escrita aún (`.fabrica/tareas/63/01-*` vacío al redactar); `Grep "→ #63"` en
  `.fabrica/tareas/` sin resultados. Leída la de #22 RF-21 (bloque «Mercado Pago» ya construido).

## 3. Alcance
**SÍ**
- `iniciar(org, plan)` de Mercado Pago devuelve además el id de la suscripción creada (`id` de la respuesta de
  `POST /preapproval`) en un campo `idExterno` de `InicioCobro` (`{ tipo: "redirigir", url, idExterno }`); si la respuesta
  no trae `id`, rechaza con un `Error` y `contratar` no deja efectos (`issue.md:19-20`).
- `POST account/subscribe` sigue respondiendo exactamente `{ tipo: "redirigir", url }`: el `idExterno` no sale en la
  respuesta (Spec RF-21).
- Contratar con un proveedor cuyo `iniciar` devuelve `idExterno` anota un **intento de cobro** en la suscripción de la
  empresa: `Suscripcion.intentosCobro` (lista) recibe `{ proveedor, idExterno, planId, monto, creado }` con `monto` =
  `precioMensual` del plan (texto canónico, RN-05) y `creado` = instante ISO. El intento se anota solo después de que
  `iniciar` responde, junto con `planProximo` (que sigue igual, RF-20) (`issue.md:19`).
- Antes de llamar a `iniciar`, `contratar` anula cada intento anterior **sin pagar** del mismo proveedor: un intento sin
  `pagado` ni `anulado`. Para Mercado Pago, «anular» es `GET /preapproval/{id}`; si su estado es el cancelado de
  `POR_CONFIRMAR_MP`, no hace `PUT`; si no, `PUT /preapproval/{id}` con `{ "status": "canceled" }` (valor de Spec RF-24).
  Cada intento anulado queda con `anulado: true` (no se borra: RF-18 lo necesita para el punto 1). Va después de todas
  las comprobaciones de hoy (rol, correo, plan, datos de facturación, 409 «plan ya contratado», miembros) y antes de
  `iniciar` (`issue.md:20`).
- Si anular falla (status no 2xx, red o corte a los 10 s), `POST account/subscribe` responde 500 con el texto genérico del
  núcleo y **no** crea otra suscripción: sin `POST /preapproval`, sin intento nuevo, sin cambiar `planProximo`; los intentos
  ya anulados en esa llamada quedan marcados (`issue.md:20`: anular antes de crear).
- `ProveedorCobro` (`cobro/proveedor.ts`) gana el miembro opcional `anular?(idExterno)`; `manual` no lo tiene y no anota
  intentos (su `iniciar` no devuelve `idExterno`).
- El `pago_confirmado` que arma Mercado Pago (notificación y `sincronizar`) trae `suscripcionExterna` = el id de la
  suscripción de la cuota (`preapproval_id` en la notificación; el id de la suscripción recorrida en `sincronizar`). Campo
  opcional nuevo de `EventoCobro` (`issue.md:19`, `:21`).
- Los tipos que unen esta spec con RF-18 y RF-24 de la tanda quedan en `capabase_core/src/types.ts`: `IntentoCobro`
  (`proveedor`, `idExterno`, `planId`, `monto`, `creado`, `pagado?: true`, `anulado?: true`), `Suscripcion.intentosCobro?`
  y `Suscripcion.suscripcionExterna?` (id externo de la suscripción pagada). Aquí solo se declaran; quién escribe
  `pagado` y `suscripcionExterna` está en el NO.
- `POR_CONFIRMAR_MP` anota que anular una suscripción pendiente con `PUT { status: "canceled" }` está por confirmar en el
  entorno de prueba (una entrada nueva de la tabla; el archivo lee el valor de ahí) (`issue.md:34`).
- `POST cobro/mercadopago/notificacion` con un cuerpo de más de `TOPE_NOTIFICACION` (64 KiB, 65 536 bytes;
  `handler.ts:75`) responde **413** sin leerlo entero, con o sin `content-length`, y antes de validar la firma: sin
  `fetch`, sin registros en `eventos_cobro`. Un cuerpo de hasta 65 536 bytes sigue el camino de hoy (`issue.md:28`, RO-110).
- El adaptador sigue pasando la batería `capabase_core/src/cobro/contrato.test-kit.ts` y las pruebas viejas de RF-21; las
  dos que fijan el objeto entero (`cobro-mercadopago.test.ts:293` y `:572`) se ajustan solo para sumar el campo nuevo
  (RO-99).

**NO**
- Usar el intento al aplicar un pago: activar el plan de la suscripción pagada (no `planProximo`), comparar el monto con
  `equalDecimals`, marcar el intento `pagado: true`, guardar `Suscripcion.suscripcionExterna`, y el pago que no calza con
  ningún intento (se registra, no activa nada y avisa a los operadores) (→ RF-18 de esta tanda, bloque 2 · Spec §1.6
  RF-18 «se aplican en un solo lugar» · `issue.md:19`; vive en `cobro/aplicar.ts`).
- El 413 de la misma ruta para los demás proveedores y los topes de las demás rutas que reciben archivos o avisos (→ RF-22
  de esta tanda, bloque 4 · `issue.md:28`; la recepción lo reparte así en `00-recepcion.md` «Dudas» 2). Aquí solo
  `cobro/mercadopago/notificacion`; si el constructor lo resuelve en la ruta común `cobro/:proveedor/notificacion`, vale
  para los dos.
- Cambiar, cancelar y reanudar sobre la suscripción pagada (`suscripcionExterna`) y no sobre la primera que devuelve la
  búsqueda (→ RF-24 de esta tanda, bloque 3 · `issue.md:21`).
- Devolución o contracargo → `pago_pendiente`; cancelación hecha por el cliente dentro de Mercado Pago →
  `suscripcion_cancelada` aplicada; mora falsa por un rechazo antiguo; tarea `cobros` con las cuentas suspendidas (→ RF-23
  de esta tanda, bloque 3 · `issue.md:22-24`).
- Unificar el día en America/Santiago (`diaEnSantiago` de `mercadopago.ts` incluido) (→ RF-28 de esta tanda, bloque 1 ·
  `issue.md:26`).
- Ampliar la batería `contrato.test-kit.ts` con los casos del pedido (→ RF-18 de esta tanda · Spec RF-18 «Batería de
  contrato» · `issue.md:34`).
- Anular una suscripción **pagada** (`pagado: true`) al volver a contratar, o una creada antes de este cambio sin intento
  anotado (ver §6 S3 y §7 P1).
- Cambiar el texto de la respuesta 413 o del 401 de firma; pantallas, SDK (`client.ts`), `README.md`, dependencias nuevas;
  tocar `cobro/aplicar.ts`, `cobro/cambios.ts`, `cobro/morosidad.ts`, `plataforma/cobros.ts` o `api/rutas.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/mercadopago.ts` | modificar | `iniciar` devuelve `idExterno`; `anular` (GET y, si no está cancelada, PUT `canceled`); `suscripcionExterna` en `pago_confirmado`; entrada nueva de `POR_CONFIRMAR_MP` |
| `capabase_core/src/cobro/proveedor.ts` | modificar | `idExterno?` en `InicioCobro` de redirigir, `suscripcionExterna?` en `pago_confirmado`, miembro opcional `anular?` |
| `capabase_core/src/cobro/contratar.ts` | modificar | anular los intentos sin pagar antes de `iniciar`; anotar el intento; responder sin `idExterno` |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | escribir `intentosCobro` (anotar intento, marcar `anulado`) dentro de un solo `update`, como los demás métodos |
| `capabase_core/src/types.ts` | modificar | `IntentoCobro`, `Suscripcion.intentosCobro?`, `Suscripcion.suscripcionExterna?` |
| `capabase_core/src/api/handler.ts` | modificar | `POST cobro/:proveedor/notificacion`: 413 por `content-length` y por lectura acotada del cuerpo sin la cabecera, antes de `procesarNotificacion` |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | pruebas C1..C12; ajustar `:293` y `:572` al campo nuevo (RO-99) |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo); gana sobre la regla de
pruebas co-ubicadas de `spec-factory` y se reporta. `capabase_core/src/engine/capabase.ts` no cambia: ya pasa
`this.suscripciones` a `contratar` (`capabase.ts:474`); si el constructor necesita tocarlo, lo avisa antes (FA-128).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 63`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio.** Se usan los ayudantes que ya tiene `capabase_core/test/cobro-mercadopago.test.ts` (líneas 67-269):
«Motor MP» y «Empresa lista» = `mundo()` (planes `inicial` 19900, `profesional` 29900, `empresa` sin precio; Ana admin con
correo confirmado y perfil de facturación; suscripción `prueba` con `planId: "inicial"`), `simular()` como doble de
`fetch` con base `https://mp.ejemplo.test`, `firmar()`, `subscribe()`, `notificar()`, `subDe()`, `eventosCobro()`; reloj en
`2026-12-05T15:00:00.000Z`; valores inventados (RO-86). «Intento X de P» = `{ proveedor: "mercadopago", idExterno: X,
planId: P, monto: <precio de P>, creado: "2026-12-01T12:00:00.000Z" }` escrito directo en la suscripción de la empresa
antes de medir. Cada nombre de prueba empieza con «#63 RF-21 · Cn ·» para no chocar con los C1..C27 de #22.

- **C1** · Dado `simular` que a `POST https://mp.ejemplo.test/preapproval` responde 201 `{ "id": "pre-1", "init_point":
  "https://mp.ejemplo.test/pagar/pre-1" }` · Cuando se llama `iniciar(ORG, PROFESIONAL)` del adaptador · Entonces devuelve
  `{ tipo: "redirigir", url: "https://mp.ejemplo.test/pagar/pre-1", idExterno: "pre-1" }`; y con la respuesta 201 `{
  "init_point": "https://mp.ejemplo.test/pagar/pre-1" }` (sin `id`) rechaza con un `Error` cuyo mensaje no contiene
  `token-falso-de-prueba` ni `secreto-falso-de-prueba`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C1 · iniciar devuelve el id de la suscripción»
- **C2** · Dado el Motor MP con la Empresa lista en `prueba` sin intentos y `simular` como en C1 · Cuando Ana hace `POST
  /api/account/subscribe { "planId": "profesional" }` · Entonces responde 200 con cuerpo igual (`toEqual`) a `{ "tipo":
  "redirigir", "url": "https://mp.ejemplo.test/pagar/pre-1" }` (sin `idExterno`); `fetch` recibió una sola llamada, el
  `POST /preapproval`; y la suscripción queda con `planProximo: "profesional"`, `planId: "inicial"` e `intentosCobro` igual a
  `[{ proveedor: "mercadopago", idExterno: "pre-1", planId: "profesional", monto: "29900", creado:
  "2026-12-05T15:00:00.000Z" }]`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C2 · contratar anota el intento y no lo muestra»
- **C3** · Dado el Motor MP con la Empresa lista en `prueba` con el intento `pre-A` de `inicial`, y `simular` que a `GET
  https://mp.ejemplo.test/preapproval/pre-A` responde `{ "id": "pre-A", "status": "pending", "external_reference": <id de la
  empresa> }`, a `PUT https://mp.ejemplo.test/preapproval/pre-A` 200 `{}` y a `POST https://mp.ejemplo.test/preapproval` 201 `{
  "id": "pre-B", "init_point": "https://mp.ejemplo.test/pagar/pre-B" }` · Cuando Ana hace `POST /api/account/subscribe {
  "planId": "profesional" }` · Entonces responde 200 con `{ "tipo": "redirigir", "url": "https://mp.ejemplo.test/pagar/pre-B"
  }`; las llamadas a `fetch` son, en este orden, `GET …/preapproval/pre-A`, `PUT …/preapproval/pre-A` con cuerpo `{ "status":
  "canceled" }` y `POST …/preapproval`; y `intentosCobro` queda con `pre-A` con `anulado: true` y `pre-B` de `profesional` sin
  `anulado` · **Pedido:** `issue.md:20`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C3 · volver a contratar en prueba anula el intento sin pagar»
- **C4** · Dado C3, pero la suscripción está en `suspendida` con `suspendidaPor: "fin_prueba"` (y en otro caso
  `suspendidaPor: "impago"`) · Cuando Ana hace `POST /api/account/subscribe { "planId": "profesional" }` · Entonces en los dos
  casos responde 200 y el `PUT …/preapproval/pre-A` con `{ "status": "canceled" }` va antes del `POST …/preapproval`
  · **Pedido:** `issue.md:20`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C4 · volver a contratar en suspendida anula el intento sin pagar»
- **C5** · Dado C3, pero el `PUT …/preapproval/pre-A` responde 500 (y en otro caso `fetch` rechaza con `new
  DOMException("corte", "TimeoutError")` en ese `PUT`) · Cuando Ana hace `POST /api/account/subscribe { "planId":
  "profesional" }` · Entonces responde 500 con `{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}`; no
  hay ninguna llamada `POST …/preapproval`; `intentosCobro` es igual (`toEqual`) al de antes (un solo intento, `pre-A`, sin
  `anulado`); y `planProximo` es el de antes
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C5 · si no se puede anular, no se crea otra»
- **C6** · Dado C3, pero `GET …/preapproval/pre-A` responde el estado cancelado de `POR_CONFIRMAR_MP`
  (`estadoSuscripcionCancelada`) · Cuando Ana hace `POST /api/account/subscribe { "planId": "profesional" }` · Entonces
  responde 200; no hay ninguna llamada `PUT`; hay una llamada `POST …/preapproval`; y `pre-A` queda con `anulado: true`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C6 · una suscripción ya cancelada se marca sin PUT»
- **C7** · Dado el Motor MP con la Empresa lista en `suspendida` (`suspendidaPor: "impago"`) con el intento `pre-A` de
  `inicial` marcado `pagado: true`, el intento `pre-B` de `profesional` marcado `anulado: true`, y `simular` como en C3 para
  el `POST` (id `pre-C`) · Cuando Ana hace `POST /api/account/subscribe { "planId": "profesional" }` · Entonces responde 200;
  la única llamada a `fetch` es el `POST …/preapproval` (ninguna a `…/preapproval/pre-A` ni a `…/preapproval/pre-B`); y
  `intentosCobro` tiene tres intentos: `pre-A` con `pagado: true`, `pre-B` con `anulado: true` y `pre-C` sin marcas
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C7 · no se anula lo pagado ni lo ya anulado»
- **C8** · Dado el Motor MP con la Empresa lista en `prueba` con el intento `pre-A` de `inicial` y `simular` que a `POST
  …/preapproval` responde 201 `{ "init_point": "https://mp.ejemplo.test/pagar/pre-B" }` (sin `id`) y a `GET` y `PUT` de `pre-A`
  como en C3 · Cuando Ana hace `POST /api/account/subscribe { "planId": "profesional" }` · Entonces responde 500 con
  `{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}`; `planProximo` es el de antes; `intentosCobro` no
  tiene un intento nuevo (solo `pre-A`, con `anulado: true`)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C8 · sin id de la suscripción no se anota nada»
- **C9** · Dado el Motor MP con un operador activo y `CAPABASE_COBRO` vacío (cobro manual) y la Empresa lista en `prueba` ·
  Cuando Ana hace `POST /api/account/subscribe { "planId": "profesional" }` · Entonces responde 200 con `tipo:
  "instrucciones"`, `fetch` no se llama y la suscripción no tiene `intentosCobro` (o lo tiene vacío)
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C9 · el cobro manual no anota intentos»
- **C10** · Dado el adaptador con `simular` que responde la cuota `PAGO-ABC` pagada por 29900 con `preapproval_id: "pre-1"`
  (forma de `cuotaMP`, `cobro-mercadopago.test.ts:132-147`) y `GET …/preapproval/pre-1` con `external_reference:
  "org_prueba"` · Cuando se llama `procesarNotificacion` con firma válida, `type=subscription_authorized_payment` y
  `data.id=PAGO-ABC`, y por separado `sincronizar(SUS)` con la búsqueda de `org_prueba` respondiendo `pre-1` y sus cuotas
  `[PAGO-XYZ pagada]` · Entonces el `pago_confirmado` de la notificación trae `idExterno: "PAGO-ABC"` y `suscripcionExterna:
  "pre-1"`, y el de `sincronizar` trae `idExterno: "PAGO-XYZ"` y `suscripcionExterna: "pre-1"` · **Pedido:** `issue.md:19`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C10 · el pago trae la suscripción que se pagó»
- **C11** · Dado el Motor MP con la Empresa lista · Cuando llega `POST /api/cobro/mercadopago/notificacion?data.id=PAGO-ABC&type=subscription_authorized_payment`
  con un cuerpo de 65 537 bytes y la cabecera `content-length: 65537` puesta a mano en la petición de prueba (un `Request`
  con cuerpo de texto no la trae sola), con una firma **inválida** (`sinFirmaValida(firmar("PAGO-ABC"))`); y después la
  misma con un cuerpo de 65 536 bytes, `content-length: 65536`, firma válida y la cuota `PAGO-ABC` en proceso · Entonces la
  primera responde 413 (no 401), `fetch` no se llama y `eventos_cobro` está vacía; la segunda responde 200 tras consultar a
  Mercado Pago · **Pedido:** `issue.md:28`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C11 · 413 antes de la firma con content-length»
- **C12** · Dado el Motor MP con la Empresa lista y una petición `POST /api/cobro/mercadopago/notificacion?data.id=PAGO-ABC&type=subscription_authorized_payment`
  con firma válida, **sin** `content-length`, cuyo cuerpo es un `ReadableStream` (`duplex: "half"`) que entrega 64 trozos
  de 16 384 bytes (1 MiB) y cuenta los trozos que se le piden · Cuando el handler la recibe · Entonces responde 413,
  `fetch` no se llama, `eventos_cobro` está vacía y el flujo entregó como máximo 16 trozos (256 KiB); y la misma petición con
  un flujo de 2 trozos (32 KiB) y la cuota `PAGO-ABC` en proceso responde 200 · **Pedido:** `issue.md:28`
  · **Verifica:** `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C12 · 413 sin leer el cuerpo entero aunque no venga content-length»
- **C13** · Dado el cambio construido · Cuando se corren la batería y las pruebas viejas · Entonces
  `pnpm --filter @capabase/core exec vitest run cobro-mercadopago integracion-cobro cobro-contrato` termina con código 0 (la
  batería «mercadopago» con sus casos aprobados y los C1..C27 de #22 en verde; en `:293` y `:572` solo se sumó
  `idExterno: "pre-1"` y `suscripcionExterna: "pre-1"`), y `pnpm --filter @capabase/core test` y
  `pnpm --filter @capabase/core typecheck` salen con código 0
  · **Verifica:** los tres comandos (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`, FA-138);
  y `git diff origin/dev...HEAD -- capabase_core/test/cobro-mercadopago.test.ts ':(exclude).fabrica'` no muestra líneas
  quitadas dentro de los `it` de #22 salvo las de `:293` y `:572`

Regla D (botón en vuelo, gerundio) y mensajes de pantalla: no aplican, el pedido es «Solo backend y scripts; ninguna
pantalla» (`issue.md:34`). El 500 usa el texto genérico que ya tiene el núcleo (`handler.ts:484`).

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible, fuera del repo):** con `fetch` real, anular hace `PUT /preapproval/{id}` `{ status:
  "canceled" }`, que en Mercado Pago no se deshace (RF-24 lo usa para cerrar). Si un intento pagado no queda marcado
  `pagado: true` (lo marca RF-18 al aplicar el pago), volver a contratar cancelaría la suscripción que el cliente sí paga.
  Lo cubre C7 desde esta spec y lo debe unir INT-1 (pago aplicado → intento `pagado` → contratar no lo toca). Las pruebas
  simulan `fetch` siempre (la nube no llega a Mercado Pago, `issue.md:34`); la prueba real la hace `smorales-ia` con
  credenciales de prueba.
- **Riesgo de datos (base):** `contratar` escribe ahora `intentosCobro` en `suscripciones` (colección por empresa, la
  borra la baja de la empresa con `borrarDeEmpresa`). Un intento por cada contratación: la lista crece sin tope (sin
  purga en esta tanda).
- **Riesgo de seguridad:** el id de la suscripción de Mercado Pago no sale en la respuesta de `subscribe` (C2). El 413
  corta antes de la firma (C11, C12): una notificación enorme sin firma no gasta memoria ni consulta. Ningún secreto en
  errores ni logs (patrón de `mercadopago.ts:107-129`, ya probado por #22 C22).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/cobro/**`, `capabase_core/src/plataforma/**` y
  `capabase_core/src/api/**` (`factory.config.json` → `riesgo.reglas_proyecto`; skill `reglas-proyecto` §revisor-riesgo).
  Sin auto-merge. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · Se guarda el id externo de cada suscripción creada (intento) y el de la pagada, contra la Respuesta INT-1 · P2
  de #22 («no se guarda el id»), porque el pedido #63 lo pide (`issue.md:19`, `:21`) y la Spec no lo prohíbe (RF-21, RF-24).
- **S2** · «Sin pagar» = intento sin `pagado` ni `anulado`. Quién pone `pagado: true` y `suscripcionExterna` es RF-18 de
  esta tanda (al aplicar el `pago_confirmado` con su `suscripcionExterna`); los nombres de campo de §3 son el contrato entre
  las dos specs del bloque 2. Si la spec de RF-18 fija otros nombres, el constructor del bloque usa uno solo y lo
  informa en `03-construccion.md`.
- **S3** · Una suscripción de Mercado Pago creada antes de este cambio no tiene intento anotado y no se anula al volver a
  contratar (no hay id guardado de dónde sacarla; buscar por `external_reference` y cancelar «la que no está pagada» es
  justo lo que el punto 3 descarta, `issue.md:21`).
- **S4** · Que `PUT /preapproval/{id}` con `status: "canceled"` acepte una suscripción en `pending` se confirma en el entorno
  de prueba; por eso va a `POR_CONFIRMAR_MP` (`issue.md:34`, Spec RF-21 «una sola tabla»).
- **S5** · El tope es el de hoy, 65 536 bytes (`handler.ts:75`), y el texto de la respuesta 413 sigue siendo «La
  notificación es demasiado grande» (único texto del núcleo para ese caso; Mercado Pago no lo muestra a una persona). Los
  criterios miden el status, no el texto.
- **S6** · El tiempo máximo de 10 s de cada llamada (Respuesta RF-21 · P2 de #22) vale también para el `GET` y el `PUT` de
  anular; un corte cuenta como falla (C5).

## 7. Preguntas abiertas
- P1 · Al volver a contratar desde `suspendida (impago)`, la suscripción anterior **pagada** (`pagado: true`) sigue viva en
  Mercado Pago y puede seguir reintentando su cuota; ¿se anula también para que no haya dos cobros? · **Bloquea:** no
  (esta spec anula solo lo «sin pagar», literal de `issue.md:20`; C7) · **Se resuelve con:** respuesta de `smorales-ia`;
  Spec RF-23 («el admin debe volver a contratar» solo tras la cancelación del proveedor).

## 8. Fuera de la Spec
- El intento de cobro y su marca `anulado` no están en la Spec (RF-18, RF-20, RF-21): salen del pedido #63 (`issue.md:19-20`)
  como corrección de un doble cobro. Si se quiere que la Spec lo diga, va en RF-21 por un PR a la Spec (no lo hace esta
  tanda).
- Purgar intentos viejos de `intentosCobro`.
