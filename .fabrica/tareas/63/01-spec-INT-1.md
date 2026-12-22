# Spec · tarea 63 · INT-1 · Integración de la tanda «cierre 1 · cobro seguro y robustez del núcleo» (bloque 6)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core` y `scripts/nuevo-nicho.mjs`, solo backend) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63 (tanda, `· solo INT-1`)

## 1. Objetivo
Probar juntas, sobre un mismo motor con Mercado Pago simulado, las correcciones que los bloques 1 a 5 hacen por separado:
el pago activa el plan de la suscripción pagada, volver a contratar anula solo lo que no se pagó, cambiar/cancelar/reanudar
van a la suscripción pagada, la mora y la reactivación siguen al pago real y la revisión horaria del propio proceso corre
la tarea `cobros` sin que nadie llame. No agrega comportamiento: une criterios ya escritos y los mide de punta a punta.

## 2. Contexto (fuentes)
- Specs de la tanda (todas `Estado: LISTA`, leídas completas): `01-spec-RF-28.md` (bloque 1), `01-spec-RF-18.md` y
  `01-spec-RF-21.md` (bloque 2), `01-spec-RF-23.md` y `01-spec-RF-24.md` (bloque 3), `01-spec-RF-22.md` (bloque 4),
  `01-spec-RF-14.md` y `01-spec-RF-35.md` (bloque 5). Cada criterio de abajo cita los que une («RF-xx · Cn»).
- Spec §1.6 (RF-18 eventos aplicados en un solo lugar con `eventos_cobro`; RF-21 Mercado Pago, firma y 401; RF-22; RF-23
  mora, gracia de 10 días, reactivación y `suscripcion_cancelada`; RF-24 `paused`/`authorized`/`canceled`) · Spec §1.7
  (RF-28 tareas y candado `tareas_corridas`; RF-30 tabla «Textos de avisos»: `pago_recibido`, `pago_fallido`,
  `cuenta_suspendida`, `cuenta_reactivada`) · Spec §1.5 RF-14 · Spec §1.9 RF-35. Sin ⚠ en el mapa para estos IDs.
- Pedido (`issue.md`, cuerpo literal): puntos 1–6 de cobro (líneas 19–24), tareas y salud (26), topes (28), nicho nuevo
  (30), alta de operador (32) y notas (34: `fetch` simulado, sin dependencias nuevas, «Solo backend y scripts; ninguna
  pantalla»). Sin «Respuestas» (línea 36 vacía). Sin adjuntos.
- Lo que las specs hermanas dejan a esta: `01-spec-RF-21.md` §6 («lo debe unir INT-1: pago aplicado → intento `pagado` →
  contratar no lo toca»); `01-spec-RF-18.md` P3 (el punto 2 lo toma RF-21: comprobado, está en su SÍ); `01-spec-RF-24.md`
  P1 (la cancelación hecha en Mercado Pago la toma RF-23: comprobado, está en su SÍ); `01-spec-RF-22.md` S3 (el 413 de la
  notificación lo deja el bloque 2: se comprueba aquí). Grep `→ #63` en las specs de otras tareas: sin resultados.
- Código medido (FA-48), 22-dic-2026, antes de construir: `api/handler.ts:83` y `:185` responden 400 por tamaño (Grep:
  2 líneas); `grep -rlE "Intl\.DateTimeFormat|timeZone" capabase_core/src` da 7 archivos; `types.ts` no declara
  `intentos?`, `intentosCobro?` ni `suscripcionExterna?` (Grep: 0); `fijarPlanProximo` borra `planProximo` cuando el
  plan pedido es el de la prueba (`plataforma/suscripciones.ts:208`; plan de prueba por omisión `profesional`, `:20`);
  subir/cambiar/cancelar/reanudar exigen admin con 403 «Tu rol no permite esta acción» (`engine/capabase.ts:472-498`,
  `:438`); `POST plataforma/tareas` sin Bearer responde 401 «No autorizado» (`tareas/tareas.ts:35`); firma inválida de
  Mercado Pago, 401 «La notificación no trae una firma válida» (`cobro/mercadopago.ts:75`).
- Arnés de referencia: `capabase_core/test/integracion-cobro.test.ts` (INT-1 de la tanda anterior: `llamar`, Mercado Pago
  simulado, `firma`, `notificar`, `sesion`, `avisosDe`, `subDe`, `tareas`). Se copia el patrón, no se edita ese archivo.
- Skills: `reglas-proyecto` (pruebas del núcleo en `capabase_core/test/`: **gana** sobre las pruebas co-ubicadas de
  `spec-factory`, se reporta; textos literales del núcleo; la prueba del jurídico sigue en verde) · `stack-app` §Doppler
  (sin `.env*`) · `plataforma-datos` está vacía para este proyecto: el rastro de cada paso es `eventos_cobro` (Spec RF-18),
  `tareas_corridas` (RF-28) y `avisos` (RF-25), no una tabla de auditoría (se reporta).
- ADR-034 (`cobro`, `tareas`, `plataforma`, `api` de riesgo alto) · ADR-002 · RO-99 · RO-110 · RO-118 · RO-86.

## 3. Alcance
**SÍ**
- Un archivo de prueba de integración que recorre, con un solo motor por caso, `MemoryStore`, Mercado Pago simulado por
  `fetch` y un doble de `Correo`, el camino de la suscripción de una empresa por las acciones de los bloques 1–4.
- Estados: contratar dos veces con anulación del intento sin pagar → pago de la suscripción nueva → la cancelación que
  Mercado Pago informa del intento anulado no toca la cuenta (C1); cancelar, reanudar y devolución → mora (C2); un rechazo
  antiguo que trae la revisión horaria no abre mora (C3); mora → `suspendida (impago)` → pago recuperado por la revisión
  horaria → `activa` (C4); volver a contratar desde impago no anula la suscripción pagada (C5); pagar el primer enlace tras
  la anulación activa su plan (C6); la cancelación hecha por el cliente en Mercado Pago cierra la cuenta al fin del
  período sin `PUT` (C7).
- Documentos: los correos de cobro que dispara el recorrido llevan el plan pagado, con los textos de Spec RF-30 (C8).
- Permisos: solo un admin contrata, cambia o cancela, y la anulación no corre para otro rol (C9); las rutas sin sesión o de
  máquina de la tanda responden lo de cada bloque, y la notificación corta por tamaño antes de la firma (C10).
- Coherencia del código entre bloques: topes 413 en el mismo `handler.ts` (C11), día de Santiago en un solo lugar tras los
  bloques 2–3 (C12), un solo nombre para los intentos y para la suscripción pagada (C13), suites completas (C14).
- Lo mínimo para unir, **solo si** un Cn queda en rojo con los bloques construidos: marcar como pagado el intento cuyo id es
  la suscripción pagada, o que `contratar` no anule el intento igual a `Suscripcion.suscripcionExterna` (C5); quedarse con un
  solo nombre de campo (C13).

**NO**
- Rehacer un bloque o volver a probar sus criterios uno por uno: cada bloque los cumple en su propio archivo de prueba.
- El aviso a los operadores de un pago que no calza o de una devolución (`issue.md:19`, `:22`): no está en la Spec
  (`01-spec-RF-18.md` P1, `01-spec-RF-23.md` P1). Ningún criterio de aquí mide avisos a operadores.
- Anular también la suscripción pagada al volver a contratar desde impago (`01-spec-RF-21.md` P1, abierta): C5 mide lo
  que hoy dice el pedido («sin pagar», `issue.md:20`).
- El alta de operador con correo real y el nicho nuevo sin `.env*`: no comparten datos con el cobro; quedan medidos por
  `01-spec-RF-14.md` C1–C5 y `01-spec-RF-35.md` C1–C4, y aquí solo corren en la suite de C14.
- Editar `capabase_core/test/integracion-cobro.test.ts` u otra prueba de un bloque; pantallas, el SDK, textos o catálogo de
  avisos, la Spec (`docs/_md/`), `package.json`, `.github/` y dependencias nuevas (`issue.md:34`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/integracion-cobro-seguro.test.ts` | crear | pruebas de C1–C10 (un motor por caso, `MemoryStore`, carpeta temporal, `fetch` y `Correo` simulados, sin red) |
| `capabase_core/src/cobro/contratar.ts` | modificar | **solo si** C5 queda en rojo: no anular el intento que es la suscripción pagada |
| `capabase_core/src/cobro/aplicar.ts` | modificar | **solo si** C5 queda en rojo: marcar pagado el intento de la suscripción que se pagó |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | **solo si** C5 queda en rojo: la marca anterior dentro del mismo `update` de `pagoConfirmado` |
| `capabase_core/src/types.ts` | modificar | **solo si** C13 queda en rojo: un solo nombre de campo para los intentos |

C11–C14 se miden con comandos. Si otro archivo hace falta para unir, el constructor lo avisa antes (FA-128): un criterio
de bloque que no se cumple es de ese bloque, no de este.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 63`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (los de toda la tanda) y de la carpeta de la tarea · CE2 ninguna línea agregada con
un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes, todos inventados (RO-86), con el patrón de `integracion-cobro.test.ts`:
- Variables (`vi.stubEnv`): `CAPABASE_APP_URL=https://app.prueba.test`, `CAPABASE_COBRO=mercadopago`,
  `MP_API_URL=https://mp.prueba.test` («MP»), `MP_ACCESS_TOKEN=token-falso-de-prueba`,
  `MP_WEBHOOK_SECRET=secreto-falso-de-prueba`, `CAPABASE_CRON_SECRET=cron-prueba-0000-0000`; vacías
  `CAPABASE_DIAS_GRACIA`, `CAPABASE_DIAS_PRUEBA`, `CAPABASE_PLAN_PRUEBA` (prueba en `profesional`) y `CAPABASE_OPERADOR_IPS`.
- Motor: pack `demo` «Producto Prueba», `MemoryStore`, `LocalStorage` en carpeta temporal, `LocalGateway`, `secret: "s"` y
  `correo` = doble `{ proveedor: "brevo", enviar }` que anota `{ para, asunto, texto, html }`. Planes `inicial` «Inicial»
  `precioMensual: "19900"` y `profesional` «Profesional» `"29900"`.
- Empresa A «Empresa Prueba» creada por `POST auth/register` a las `T0 = 2026-12-01T12:00:00.000Z` (queda en `prueba`):
  Ana admin (`ana@prueba.test`, correo confirmado, datos de facturación completos), Beto `editor` y Lía `lector`.
- Mercado Pago simulado: `POST MP/preapproval` responde 201 `{ id: "pre-N", init_point: "MP/pagar/pre-N" }` con N = 1, 2, 3…
  en orden de llamada; `GET MP/preapproval/pre-N` responde `{ id, status, external_reference: <A> }` con `status` `pending`
  al crearse, `cancelled` tras un `PUT` con `{ status: "canceled" }` o cuando el caso lo fija, y `authorized` tras aplicarse un
  pago suyo; `GET MP/preapproval/search?external_reference=<A>` lista todas las `pre-N` con su `status`; la consulta y la
  búsqueda de cuotas (`POR_CONFIRMAR_MP.consultaCobro` y `.busquedaCobros`) responden las cuotas registradas con la forma
  de `/authorized_payments` (`status: "processed"`, `preapproval_id`, `transaction_amount`, `debit_date`,
  `payment.status`). «Cuota X de pre-N por M, E, D» = cuota `X` de esa suscripción, importe `M`, `payment.status` `E` y
  `debit_date` `D`. Todo `PUT` responde 200 `{}`; cada llamada a `fetch` queda anotada (método, URL, cuerpo).
- «Notificación de X» = `POST /api/cobro/mercadopago/notificacion?data.id=X&type=subscription_authorized_payment` sin cookie,
  con firma válida calculada con el reloj del momento; «notificación de suscripción de pre-N» = lo mismo con
  `type=subscription_preapproval` y `data.id=pre-N`.
- **Base** (lo comparten C1–C9): reloj en `T0`; Ana `POST account/subscribe { "planId": "inicial" }`; Ana `POST
  account/subscribe { "planId": "profesional" }`; reloj en `T1 = 2026-12-05T15:00:00.000Z`; cuota `PAGO-2` de `pre-2` por
  29900, `approved`, `2026-12-05T15:00:00Z`; notificación de `PAGO-2`.
- Reloj: `vi.useFakeTimers({ toFake: ["Date"] })` salvo en C3 y C4, que simulan además `setTimeout`, `clearTimeout`,
  `setInterval` y `clearInterval` **antes** de crear el motor (patrón de `01-spec-RF-28.md` C5). «Revisión en t» =
  `vi.setSystemTime(t)` y después `await vi.advanceTimersByTimeAsync(3_600_000)`; ningún caso de C3 y C4 llama
  `POST plataforma/tareas`. «Avisos de A» = la colección `avisos` de A (2 registros por evento para Ana: `app` y `correo`).

*Estados (el servidor decide; rastro en `eventos_cobro`, `tareas_corridas` y `avisos`)*
- **C1** · Dado el motor y la empresa A en `prueba` · Cuando se corre la Base y después la notificación de suscripción de
  `pre-1` · Entonces los dos `subscribe` responden 200 con cuerpo igual (`toEqual`) a `{ tipo: "redirigir", url:
  "https://mp.prueba.test/pagar/pre-1" }` y `{ tipo: "redirigir", url: "https://mp.prueba.test/pagar/pre-2" }`; las llamadas
  a `fetch` antes de la notificación de `PAGO-2` son, en orden, `POST MP/preapproval`, `GET MP/preapproval/pre-1`,
  `PUT MP/preapproval/pre-1` con cuerpo `{ "status": "canceled" }` y `POST MP/preapproval`; tras la notificación de `PAGO-2`
  la suscripción de A queda `activa`, `planId: "profesional"`, sin `planProximo`, `suscripcionExterna: "pre-2"`,
  `periodoInicio: "2026-12-05T15:00:00.000Z"` y `periodoFin: "2027-01-05T15:00:00.000Z"`, y A tiene un solo cobro (`pagado`,
  `monto: "29900"`, `idExterno: "PAGO-2"`); tras la notificación de suscripción de `pre-1` (que ya está `cancelled`) responde
  200, la suscripción de A es igual (`toEqual`) a la de antes de esa notificación (sin `cancelarAlFinal`), los avisos de A no
  cambian y los ids de `eventos_cobro` ordenados son `["mercadopago:PAGO-2", "mercadopago:pre-1:cancelada"]`
  · **Integración:** estados — une RF-21 · C2 y C3 con RF-18 · C1 y C3, RF-21 · C10, RF-24 · C7 y RF-23 · C10
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C1 · contratar dos veces, pagar la suscripción nueva y la anulada no corta la cuenta»
- **C2** · Dado la Base y el registro de `fetch` vaciado, con el reloj en `2026-12-05T16:00:00.000Z` · Cuando Ana hace
  `POST account/cancel`, después `POST account/resume`, y con el reloj en `2026-12-10T12:00:00.000Z` la cuota `PAGO-2`
  pasa a `payment.status: "refunded"` y llega la notificación de `PAGO-2` · Entonces `cancel` y `resume` responden 200
  con `{"ok":true}`; antes de la notificación hay exactamente 2 llamadas a `fetch`, `PUT MP/preapproval/pre-2` con
  `{ "status": "paused" }` y `PUT MP/preapproval/pre-2` con `{ "status": "authorized" }` (ninguna a `/preapproval/search` ni a
  `pre-1`); tras la notificación A queda `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` y `motivoMora`
  «Mercado Pago rechazó el cobro», sin `cancelarAlFinal`; `eventos_cobro` tiene `mercadopago:PAGO-2:devuelto`; y los avisos
  de A tienen exactamente 2 `pago_fallido`
  · **Integración:** estados — une RF-24 · C1 y C5 con RF-23 · C4 y C5 y RF-18 · C3
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C2 · cancelar y reanudar van a la suscripción pagada y su devolución abre la mora»
- **C3** · Dado el motor creado con los temporizadores simulados, la Base y, en la búsqueda de cuotas de `pre-2`, además de
  `PAGO-2`, la cuota `PAGO-0` de `pre-2` por 29900, `rejected`, `2026-12-02T15:00:00Z` · Cuando se hace la revisión en
  `2026-12-06T16:00:00.000Z` · Entonces `tareas_corridas` tiene `cobros:2026-12-06`; `eventos_cobro` tiene
  `mercadopago:PAGO-0:rechazado`; A sigue `activa`, sin `morosaDesde` ni `motivoMora`; y los avisos de A no tienen
  `pago_fallido`
  · **Integración:** estados — une RF-28 · C5 y C6 con RF-23 · C1 y C4
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C3 · la revisión horaria trae un rechazo antiguo y no abre la mora»
- **C4** · Dado el motor creado con los temporizadores simulados, la Base y, con el reloj en `2027-01-05T16:00:00.000Z`,
  la cuota `PAGO-3` de `pre-2` por 29900, `rejected`, `2027-01-05T16:00:00Z` y su notificación (A queda `pago_pendiente`) ·
  Cuando se hace la revisión en `2027-01-15T16:00:00.000Z`, después se registra la cuota `PAGO-4` de `pre-2` por 29900,
  `approved`, `2027-01-16T10:00:00Z` **sin** notificación, y se hace la revisión en `2027-01-16T16:00:00.000Z` · Entonces
  tras la primera revisión A queda `suspendida` con `suspendidaPor: "impago"` y los avisos de A tienen exactamente 2
  `cuenta_suspendida` cuyo cuerpo contiene «quedó suspendida (falta de pago)»; tras la segunda, `tareas_corridas` tiene
  `cobros:2027-01-16`, `eventos_cobro` tiene `mercadopago:PAGO-4`, A queda `activa` con `planId: "profesional"`, sin
  `suspendidaPor` ni `morosaDesde` y con `suscripcionExterna: "pre-2"`, y los avisos de A tienen exactamente 2
  `cuenta_reactivada` con asunto «Tu cuenta está activa»
  · **Integración:** estados — une RF-28 · C6 con RF-23 · C12, RF-18 · C6 y RF-24 · C5
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C4 · suspendida por impago se reactiva con el pago que trae la revisión horaria»
- **C5** · Dado la Base, la suscripción de A cambiada en el almacén a `estado: "suspendida"`, `suspendidaPor: "impago"` y
  `morosaDesde: "2027-01-05T16:00:00.000Z"`, y el registro de `fetch` vaciado · Cuando Ana hace `POST account/subscribe {
  "planId": "inicial" }` · Entonces responde 200 con cuerpo igual (`toEqual`) a `{ tipo: "redirigir", url:
  "https://mp.prueba.test/pagar/pre-3" }` y la única llamada a `fetch` es `POST MP/preapproval` (ninguna URL contiene
  `/preapproval/pre-1` ni `/preapproval/pre-2`) · **Pedido:** `issue.md:20` («sin pagar»)
  · **Integración:** estados — une RF-18 · C3 (la suscripción pagada queda guardada) con RF-21 · C3 y C7 (solo se anula lo
  que no se pagó)
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C5 · volver a contratar desde impago no anula la suscripción pagada»
- **C6** · Dado la Base hasta el segundo `subscribe` (sin la cuota `PAGO-2`) y el reloj en `T1` · Cuando se registra la
  cuota `PAGO-1` de `pre-1` por 19900, `approved`, `2026-12-05T15:00:00Z` y llega su notificación · Entonces responde 200;
  A queda `activa` con `planId: "inicial"`, sin `planProximo` y con `suscripcionExterna: "pre-1"`; y los avisos de A tienen
  exactamente 2 `pago_recibido`, los dos con cuerpo «Recibimos el pago de $19.900 por el plan Inicial de Empresa Prueba,
  período diciembre de 2026. Gracias.» · **Pedido:** `issue.md:19` (ejemplo del plan barato y el caro)
  · **Integración:** estados — une RF-18 · C2 (con su S1: un intento anulado sigue contando) con RF-21 · C3
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C6 · pagar el primer enlace tras anularlo activa el plan barato»
- **C7** · Dado la Base, el reloj en `2026-12-20T12:00:00.000Z` y `pre-2` en `status: "cancelled"` · Cuando llega la
  notificación de suscripción de `pre-2` y, con el reloj en `2027-01-05T15:00:00.000Z`, se hace `POST
  /api/plataforma/tareas` con `Authorization: Bearer cron-prueba-0000-0000` · Entonces la notificación responde 200 y A
  queda `activa` con `cancelarAlFinal: true` y `periodoFin: "2027-01-05T15:00:00.000Z"`; la tarea responde 200 con la
  entrada `cobros` en `estado: "corrida"`; A queda `suspendida` con `suspendidaPor: "cancelacion"`; desde la notificación
  no hubo ningún `PUT` a `fetch`; y los avisos de A tienen exactamente 2 `cuenta_suspendida` cuyo cuerpo contiene «quedó
  suspendida (plan cancelado)»
  · **Integración:** estados — une RF-23 · C8, C9 y C14 con RF-24 · C9 y RF-28 · C8
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C7 · la cancelación del cliente en Mercado Pago cierra la cuenta al fin del período»

*Documentos*
- **C8** · Dado la Base y C2 corridos sobre el mismo motor · Cuando se leen los mensajes del doble de `Correo` · Entonces
  entre los mensajes a `ana@prueba.test` hay exactamente 1 con asunto «Recibimos tu pago» y texto que contiene «Recibimos
  el pago de $29.900 por el plan Profesional de Empresa Prueba, período diciembre de 2026. Gracias.», y exactamente 1 con
  asunto «No pudimos cobrar tu plan» y texto que contiene «No pudimos cobrar el plan Profesional de Empresa Prueba: Mercado
  Pago rechazó el cobro.»; ningún mensaje contiene «plan Inicial»; ningún mensaje va a `beto@prueba.test` ni a
  `lia@prueba.test`; y toda URL anotada en `fetch` empieza con `https://mp.prueba.test/` (ningún envío real)
  · **Integración:** documentos — une RF-18 · C3 y C2 de esta spec con los textos de Spec RF-30 (`pago_recibido`,
  `pago_fallido`)
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C8 · los correos de cobro nombran el plan pagado»

*Permisos*
- **C9** · Dado la Base hasta el primer `subscribe` (intento `pre-1` sin pagar), la suscripción de A guardada y el registro
  de `fetch` vaciado · Cuando Beto y, aparte, Lía, cada uno con su sesión, hacen `POST account/subscribe { "planId":
  "profesional" }`, `POST account/change-plan { "planId": "profesional" }` y `POST account/cancel`, y las mismas tres
  peticiones llegan sin cookie · Entonces las seis de Beto y Lía responden 403 con `error` «Tu rol no permite esta acción»;
  las tres sin cookie responden 401 con `error` «Tu sesión terminó. Vuelve a entrar.»; `fetch` no recibió ninguna llamada
  (ni `GET` ni `PUT` a `pre-1`); y la suscripción de A es igual (`toEqual`) a la guardada
  · **Integración:** permisos — une RF-21 · C3 (la anulación va después de la comprobación del rol, `01-spec-RF-21.md` §3)
  con RF-24 · C10 y la regla de admin de `engine/capabase.ts:472-498`
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C9 · solo un admin contrata, cambia o cancela, y la anulación no corre para otro rol»
- **C10** · Dado la Base · Cuando llegan, sin cookie: (a) `GET /api/health`; (b) `POST /api/plataforma/tareas` sin
  `Authorization`; (c) `POST /api/cobro/mercadopago/notificacion?data.id=PAGO-2&type=subscription_authorized_payment` con
  `x-signature: ts=1,v1=00`, `x-request-id: req-1` y cuerpo `{}`; (d) la misma (c) con un cuerpo `ReadableStream`
  (`duplex: "half"`) sin `content-length` de 5 trozos de 14 000 bytes; (e) `POST /api/jobs/job-x/files` con un cuerpo
  `ReadableStream` sin `content-length` de 64 trozos de 65 536 bytes, con el registro de `fetch` vaciado antes de (c) ·
  Entonces (a) responde 200 con `ok: true`; (b) 401 con `{"error":"No autorizado"}`; (c) 401 con `error` «La notificación no
  trae una firma válida»; (d) 413 con `error` «La notificación es demasiado grande»; (e) 401 con `error` «Tu sesión terminó.
  Vuelve a entrar.» y `req.bodyUsed` es `false`; `fetch` no recibió ninguna llamada desde (c); y `eventos_cobro` sigue con
  solo `mercadopago:PAGO-2`
  · **Integración:** permisos — une RF-28 · C8 y C11 con RF-21 (401 de la firma), RF-18 · C17 y RF-21 · C12 (tope antes
  de la firma) y RF-22 · C5 (sesión antes del tope)
  · **Verifica:** `capabase_core/test/integracion-cobro-seguro.test.ts` › «C10 · rutas sin sesión: salud, tareas, notificación y archivos»

*Coherencia entre bloques (comandos; no son vitest porque miden el código o corren varias suites juntas)*
- **C11** · Dado los bloques 2 y 4 construidos sobre el mismo `capabase_core/src/api/handler.ts` · Cuando se busca la
  respuesta 400 por tamaño y se corren juntas sus pruebas de tope · Entonces
  `grep -nE 'HttpError\(400, (textoTope|"La notificación es demasiado grande")' capabase_core/src/api/handler.ts` no imprime
  nada (hoy 2 líneas, `:83` y `:185`) y `pnpm --filter @capabase/core exec vitest run test/cobro-notificacion-tope.test.ts
  test/topes-cuerpo.test.ts test/cobro-mercadopago.test.ts test/consola-catalogo.test.ts` termina con código 0
  · **Integración:** permisos — une RF-18 · C14–C17 y RF-21 · C11–C12 con RF-22 · C1–C5
  · **Verifica:** los dos comandos de arriba
- **C12** · Dado los bloques 1, 2 y 3 construidos (los tres tocan `capabase_core/src/cobro/mercadopago.ts` y el 3 agrega
  la `fecha` del rechazo) · Cuando se buscan formateadores de zona horaria · Entonces
  `grep -rlE "Intl\.DateTimeFormat|timeZone" capabase_core/src` imprime exactamente una línea,
  `capabase_core/src/util/chile.ts` (hoy 7 archivos), y `grep -rnE "function (diaEnSantiago|enSantiago)\b" capabase_core/src`
  no imprime nada
  · **Integración:** estados — une RF-28 · C3 con RF-23 · C4 y RF-21 · C10
  · **Verifica:** los dos `grep` de arriba
- **C13** · Dado los bloques 2 y 3 construidos · Cuando se buscan en `capabase_core/src/types.ts` las declaraciones de los
  intentos y de la suscripción pagada · Entonces `grep -cE "^\s+(intentos|intentosCobro)\?:" capabase_core/src/types.ts`
  imprime `1` y `grep -cE "^\s+suscripcionExterna\?:" capabase_core/src/types.ts` imprime `1` (hoy los dos `0`)
  · **Integración:** estados — une RF-18 §3 (`intentos`, `suscripcionExterna`) con RF-21 §3 y S2 (`intentosCobro`, «usa uno
  solo»), RF-24 S1 y RF-23 S4
  · **Verifica:** los dos `grep` de arriba
- **C14** · Dado la tanda construida (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`, FA-138) ·
  Cuando se corren desde la raíz `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck`,
  `pnpm --filter capausuario_nicho_juridico test` y `node --test scripts/nuevo-nicho.test.mjs` · Entonces los cuatro
  terminan con código 0 (incluidos `integracion-cobro.test.ts`, `tareas.test.ts`, `operadores-correo-real.test.ts` y,
  en el último, `# fail 0`), y después
  `git status --porcelain --untracked-files=all -- capausuario_nicho_generico capausuario_nicho_pruebasinenv` no imprime nada
  · **Integración:** documentos — une RF-14 · C1–C5 (correo de alta) y RF-35 · C1–C3 con las suites de los bloques 1–4
  · **Verifica:** los cuatro comandos y su código de salida; diff de la integración para el auditor:
  `git diff origin/dev...HEAD -- 'capabase_core/test/integracion-cobro-seguro.test.ts' 'capabase_core/src/cobro/contratar.ts' 'capabase_core/src/cobro/aplicar.ts' 'capabase_core/src/plataforma/suscripciones.ts' 'capabase_core/src/types.ts' ':(exclude).fabrica'`

No aplica: navegación — la tanda no tiene pantallas ni enlaces entre pantallas: «Solo backend y scripts; ninguna
pantalla» · `issue.md:34`. Por lo mismo no aplican la Regla D ni textos de pantalla.

Comando de la integración: `pnpm --filter @capabase/core exec vitest run test/integracion-cobro-seguro.test.ts`.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura real. Con código real, lo que estos casos protegen es irreversible: un `PUT`
  `canceled` a la suscripción que el cliente paga (C5) o un plan activado que no se pagó (C6, C8). Las pruebas usan
  `MemoryStore`, carpeta temporal, `fetch` simulado (solo `https://mp.prueba.test`), un doble de `Correo` y datos
  inventados; nunca la base, Mercado Pago ni el correo reales.
- **Riesgo de seguridad:** C9–C10 fijan que la anulación no corre para un rol distinto de admin y que la notificación
  pública corta por tamaño antes de la firma. Sin rutas nuevas.
- **Nivel esperado: alto** para la tanda (`capabase_core/src/{api,engine,cobro,plataforma,tareas}/**`, `riesgo.reglas_proyecto`
  de `factory.config.json`, ADR-034, skill `reglas-proyecto` §revisor-riesgo). Este bloque solo con la prueba sería bajo;
  lo sube a alto tocar cualquiera de los cuatro archivos de `src` de §4. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **Choques entre specs hermanas que el constructor de cada bloque resuelve (técnicos, no de producto):**
  - Bloque 2: `01-spec-RF-18.md` nombra `InicioCobro.suscripcionExterna` y `Suscripcion.intentos` (C1 y C10 con `toEqual`)
    y `01-spec-RF-21.md` nombra `InicioCobro.idExterno` y `Suscripcion.intentosCobro` con `creado`, `pagado` y `anulado`
    (C1 y C2 con `toEqual`): no pueden pasar los dos tal como están. RF-21 S2 manda usar uno solo; C13 lo mide.
  - Bloque 2: `01-spec-RF-18.md` C1 espera `planProximo: "profesional"` tras contratar `profesional` en `prueba`, pero con
    el plan de prueba por omisión (`profesional`) `fijarPlanProximo` lo borra (`plataforma/suscripciones.ts:208`): esa
    prueba necesita `CAPABASE_PLAN_PRUEBA` distinto de `profesional`. Aquí ningún criterio mide `planProximo` tras contratar.
  - Bloque 2: `01-spec-RF-21.md` deja «marcar el intento `pagado: true`» a RF-18 y `01-spec-RF-18.md` no lo trae en su SÍ;
    C5 lo mide por su efecto y §4 abre lo mínimo para unirlo.
  - Bloque 3: `01-spec-RF-24.md` C2 exige que `cerrarCancelacion` con el id guardado haga exactamente 1 llamada (el `PUT`)
    y `01-spec-RF-23.md` C13 exige no hacer `PUT` si la suscripción ya está `cancelled`, lo que pide consultarla antes.
    C7 mide el efecto (sin `PUT` sobre la ya cancelada); el bloque 3 tiene que ajustar uno de los dos conteos.
- **S1** · La Base con el plan de prueba `profesional` hace que pagar `pre-1` (C6) solo active `inicial` si se usa el
  intento: sin el arreglo del punto 1 la cuenta quedaría en `profesional`. Fuente: `issue.md:19` y
  `plataforma/suscripciones.ts:140-143,208`.
- **S2** · «Cuota devuelta» = `payment.status: "refunded"` (valor por confirmar en `POR_CONFIRMAR_MP`, `01-spec-RF-23.md`
  S6); su `fecha` es la del cobro pagado, así que la regla de la mora falsa la deja pasar (mismo día, `01-spec-RF-23.md` S1).
- **S3** · El rastro de auditoría de cada paso son `eventos_cobro`, `tareas_corridas` y `avisos`: la skill
  `plataforma-datos` no define otro para este proyecto.

## 7. Preguntas abiertas
- P1 · Si `smorales-ia` responde «sí» a `01-spec-RF-21.md` P1 (anular también la suscripción pagada al volver a contratar
  desde impago), C5 cambia a «`PUT MP/preapproval/pre-2` con `canceled` antes del `POST`» · **Bloquea:** no (C5 sigue el
  literal «sin pagar» de `issue.md:20`) · **Se resuelve con:** la respuesta a esa pregunta en el issue.

## 8. Fuera de la Spec
- El intento de cobro, su anulación y `suscripcionExterna` no están en la Spec (RF-18, RF-21, RF-24): salen de
  `issue.md:19-21`; la devolución como causa de mora, de `issue.md:22`; el 413, de `issue.md:28` y RO-110. Las specs de los
  bloques ya lo anotan; esta tarea no toca `docs/_md/`.
- Los avisos a operadores de un pago que no calza o de una devolución (`issue.md:19`, `:22`): la Spec no tiene el evento
  ni su texto (`01-spec-RF-18.md` P1, `01-spec-RF-23.md` P1).
