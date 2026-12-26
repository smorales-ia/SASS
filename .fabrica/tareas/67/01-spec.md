# Spec · bloque 6/8 · Flow (tarea 67)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-43 · C1». -->

- **Bloque:** 6/8 · **RF:** RF-43 · **Base:** no

---

<!-- 01-spec-RF-43.md -->
# Spec · tarea 67 · RF-43 Flow (bloque 6 de la tanda)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 · **Bloque:** 6 · Flow
- **Rehecha con las respuestas** de `smorales-ia` (issue.md §Respuestas, RF-43 · P0, P1 y P2). La versión anterior estaba
  `BLOQUEADO` por cómo se reanuda con Flow. P0 eligió la opción C: con Flow, una cancelación no se reanuda.

## 1. Objetivo
Agregar el adaptador de cobro `flow` para empresas chilenas. Se enchufa en la interfaz de RF-18 y queda apagado sin sus
variables. Pasa la batería de contrato, que ahora exime de reanudar a un adaptador que declara que no puede. Para el
admin, en Plan y facturación, un plan pagado con Flow no ofrece «Reanudar plan»: el diálogo de cancelar lo avisa antes de
confirmar y `POST account/resume` responde 409 con el texto que ya existe para una suscripción cancelada en el proveedor.

## 2. Contexto (fuentes)
- **Spec §1.10, RF-43:** el adaptador `flow` y sus servicios:
  - plan con `plans/create` (`interval=3`, `currency=CLP`, `urlCallback`), y `<planId>_v<n>` cuando cambia el precio;
  - cliente con `customer/create` (`externalId` = id de la empresa);
  - registro de tarjeta con `customer/register` (`url_return`) y vuelta con `token` → `customer/getRegisterStatus`;
  - suscripción con `subscription/create` (`external_subscription_id` = id de la empresa, `trial_period_days=0`);
  - pagos por la `urlCallback`, confirmados con `payment/getStatus`, y vencidos con `invoice/getOverDue`;
  - cambio con `subscription/changePlan` (`startDateOfNewPlan` = fin del período);
  - cancelación con `subscription/cancel` (`at_period_end=1`);
  - firma `s`, variables `FLOW_API_URL`, `FLOW_API_KEY`, `FLOW_SECRET_KEY`, y pasa la batería de RF-18.
- **Spec §1.10, preámbulo:** «quedan apagados hasta que el responsable abra la cuenta del proveedor y ponga sus variables».
- **Spec §1.6:**
  - **RF-18:** interfaz `ProveedorCobro`, `CAPABASE_COBRO`, manual sin variables con un aviso en el log, rutas
    `cobro/:proveedor/*`, eventos normalizados, montos RN-05 y batería de contrato.
  - **RF-24:** cancelar y reanudar.
  - **RF-23:** rechazos y devoluciones.
  - **RN-05:** montos CLP en texto canónico. **RF-57** (Spec §1.12): al proveedor se le pide el total con IVA.
- **Spec §1.9, RF-39:** Plan y facturación, con cancelar y reanudar.
- **Respuestas** (issue.md §Respuestas):
  - **RF-43 · P0:** opción C, con el texto del aviso y la exención de la batería.
  - **RF-43 · P1:** se mantiene `external_subscription_id` = id de la empresa, y va a la tabla «por confirmar».
  - **RF-43 · P2:** la suscripción se crea en `iniciar`.
- **Notas del issue** (issue.md:16): respuestas simuladas, la tabla «por confirmar», el adaptador apagado sin sus
  variables, sin dependencias nuevas y el supuesto más simple escrito en la spec.
- **Referencia:** `capa_estructura_sass/referencias/flow-api-suscripciones.md`: firma (:13-20), notificaciones (:22-30),
  paginación (:32-34), servicios (:36-55) y estados del pago (:57-60).
- **ADR:**
  - ADR-034: Flow y Lemon Squeezy preparados.
  - ADR-050: lo externo se confirma al final y todo se prueba con respuestas simuladas.
  - ADR-045: sin términos de un rubro.
- **RO:**
  - RO-99: un agregado no rompe pruebas viejas. La batería conserva sus seis casos y sus nombres.
  - RO-110: cuerpo de internet acotado; el tope de la notificación ya lo pone el handler.
- El mapa no marca ⚠ para RF-43, RF-18 ni RF-24.
- **La Spec todavía no dice lo de P0.** RF-24 dice «`POST account/resume` la deshace antes de que venza» y §1.10 dice «no
  cambia nada más». La respuesta P0 aprueba la propuesta C de la spec anterior («Con Flow, una cancelación no se reanuda…»;
  RF-18: «la batería exime de reanudar a un adaptador que no puede»). Esta spec la construye. El texto de la Spec queda
  para `smorales-ia` (§8).

## 3. Alcance
**SÍ**
- **Adaptador `flow`** en `capabase_core/src/cobro/flow.ts`. Implementa `ProveedorCobro`: `iniciar`, `cambiarPlan`,
  `cancelar`, `reanudar`, `procesarNotificacion`, `sincronizar`, `procesarVuelta` y `anular`, y declara `sinReanudar: true`.
- **`iniciar`** busca o crea el plan de Flow (S3) y crea el cliente, el registro de tarjeta y la suscripción (S1). Redirige
  a `url?token=…` e informa `idExterno` = `subscriptionId`.
- **Cambio de precio:** el plan de Flow `<planId>_v<n>`, con montos comparados con `equalDecimals`.
- **Firma `s`** en cada llamada, según la referencia. En un GET va en la query; en un POST, en un cuerpo
  `application/x-www-form-urlencoded`.
- **Notificación:**
  - sin un `token` válido responde 401 sin consultar;
  - con `token`, la confirma `payment/getStatus` y la une con su empresa (S5);
  - un pago pagado da `pago_confirmado`, uno rechazado da `pago_rechazado`, uno anulado da `pago_rechazado` con
    `devuelto`, y uno pendiente no da nada.
- **Vuelta:** con `token` en la query consulta `customer/getRegisterStatus` y nunca devuelve eventos.
- **Cambiar, cancelar y anular:**
  - cambiar es `subscription/changePlan` sobre la suscripción pagada, con `startDateOfNewPlan` = día de `periodoFin`;
  - cancelar es `subscription/cancel` con `at_period_end=1`;
  - anular es `subscription/cancel` con `at_period_end=0`;
  - sin suscripción pagada, cambiar y cancelar responden 409 sin peticiones.
- **Reanudar del adaptador:** responde 409 con `canceladaHasta(periodoFin)` y no hace ninguna petición.
- **`sincronizar`:** los pagos y la cancelación desde `subscription/get`, y los vencidos desde `invoice/getOverDue`
  paginado (S6).
- **`POR_CONFIRMAR_FLOW`:** una sola tabla exportada con lo que se confirma con la cuenta real (§6).
- **`cobroFromEnv`** elige `flow` con `CAPABASE_COBRO=flow` y sus cuatro variables. Si falta alguna, usa el cobro manual
  con una línea de aviso que nombra solo variables.
- **Llamadas:** tope de 10 s; un error dice solo el status; las claves viven solo en el cierre del adaptador.
- **Interfaz `ProveedorCobro`:** suma la declaración opcional `sinReanudar?: true`.
- **Batería de RF-18:** a un adaptador con `sinReanudar: true` no le exige la petición de reanudar. Sí le exige que
  `reanudar` rechace con status 409 sin peticiones. Los seis casos y sus nombres no cambian.
- **`POST account/resume`** (`cobro/cambios.ts`): si el adaptador de la suscripción declara `sinReanudar`, responde 409
  `canceladaHasta(periodoFin)` sin llamar al proveedor y sin cambiar la suscripción. La regla «sin cancelación pendiente»
  se mira antes, como hoy.
- **`GET account`** (`Cuenta`) suma `sinReanudar: true` cuando el adaptador de la suscripción lo declara. En los demás
  casos, la clave no aparece.
- **Plan y facturación** (admin), con `cuenta.sinReanudar`:
  - la tarjeta del plan con cancelación pendiente no muestra «Reanudar plan» y no invita a reanudar (S10);
  - el diálogo «Cancelar tu plan» muestra «Con este medio de pago no podrás reanudar el plan. Podrás contratar de nuevo
    cuando termine el período pagado.» antes de confirmar.

**NO**
- **Crear otra suscripción para reanudar, o cancelar en Flow recién al cierre** (opciones A y B): las descartó P0. Flow no
  trae `cerrarCancelacion`.
- **Tocar `capabase_core/src/api/handler.ts` o `capabase_core/src/api/rutas.ts`:** las rutas `cobro/:proveedor/*`
  (GET y POST de la vuelta, y la notificación con su tope) ya sirven para `flow` (`handler.ts:279-300`, `:460-487`;
  `rutas.ts:37-39`).
- **Traducir `lastError.code` a palabras** («No pudimos cobrar tu plan: <motivo>», referencia :62-66): RF-43 no lo pide.
- **Cambiar el 409 de cambiar de plan con cancelación pendiente** («Tu plan tiene una cancelación pendiente. Reanúdalo para
  cambiar de plan.», `cambios.ts:35`). Ver §8.
- **Lemon Squeezy, su moneda y sus cambios a la batería y a la tarjeta del plan** (→ #67 RF-44, bloque 7 · Spec §1.10
  RF-44).
- **Editar la Spec** (`docs/_md/`), el diseño (`capa_estructura_sass/01-diseno-construccion.md` §9.4) o la referencia de Flow.
- **Cambiar el adaptador de Mercado Pago:** solo se exporta su texto del 409 (S2).
- **Dependencias nuevas:** sin SDK de Flow, solo con `fetch` y `node:crypto`.
- **Las claves reales, el sandbox y la tabla «por confirmar» contra la API viva:** quedan para la etapa final del
  responsable (plan `capa_estructura_sass/06-plan-cierre-tandas.md`, fila 6, pedido #68). #68 aún no tiene spec, por eso
  va en §8 y no aquí con flecha.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/flow.ts` | crear | adaptador `flow`, `POR_CONFIRMAR_FLOW`, `faltantesFlow` y `flowFromEnv` |
| `capabase_core/src/cobro/proveedor.ts` | modificar | `sinReanudar?: true` en `ProveedorCobro`; `cobroFromEnv` elige `flow` |
| `capabase_core/src/cobro/mercadopago.ts` | modificar | solo exportar `SIN_SUSCRIPCION_PAGADA` (S2) |
| `capabase_core/src/cobro/cambios.ts` | modificar | `reanudarPlan`: 409 `canceladaHasta` con un adaptador `sinReanudar` |
| `capabase_core/src/cobro/contrato.test-kit.ts` | modificar | exención de reanudar para `sinReanudar: true` (exige 409 sin peticiones) |
| `capabase_core/src/plataforma/cuenta.ts` | modificar | `DepsCuenta.cobro` opcional y `cuenta.sinReanudar` |
| `capabase_core/src/types.ts` | modificar | `Cuenta.sinReanudar?: true` |
| `capabase_core/src/engine/capabase.ts` | modificar | `account()` pasa `cobro: this.cobro` a `cuentaDe` (una línea) |
| `capa_estructura_sass/src/componentes/plan/plan-actual.tsx` | modificar | sin «Reanudar plan» y con el texto de S10 cuando `cuenta.sinReanudar` |
| `capa_estructura_sass/src/componentes/plan/dialogo-cancelar.tsx` | modificar | prop para el aviso de P0 antes de confirmar |
| `capa_estructura_sass/src/contenedores/configuracion-plan.tsx` | modificar | pasa `cuenta.sinReanudar` al diálogo de cancelar |
| `capabase_core/test/cobro-flow.test.ts` | crear | arnés de la batería y C1-C14, C16-C18 |
| `capabase_core/test/cobro-contrato.test.ts` | modificar | C15 (exención y su gemelo), sin tocar los casos vigentes |
| `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` | modificar | C19-C20, en un `describe` nuevo «RF-43» |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 67`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/67/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de las pruebas** (inventados, sin red, con `fetch` simulado):
- variables: `FLOW_API_URL=https://flow.prueba.test/api`, `FLOW_API_KEY=clave-api-prueba`,
  `FLOW_SECRET_KEY=secreto-prueba`, `CAPABASE_APP_URL=https://app.prueba.test` y `CAPABASE_COBRO=flow`;
- empresa `org_prueba` con razón social «Cliente Prueba SpA» y correo de facturación `facturacion@prueba.test`;
- plan `profesional` con `precioMensual` «49000» y nombre «Profesional», cuyo total con IVA es «58310»
  (`conIva`, `CAPABASE_IVA` por omisión).

**Del cambio**
- **C1** · Dado el arnés de Flow sobre el simulador (S1-S8) · Cuando corre `probarContrato("RF-43 · Flow", arnes)` ·
  Entonces vitest lista los seis casos de la batería en verde, incluido «cambiar, cancelar y reanudar llaman al
  proveedor», con la exención de reanudar de C15
  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › describe «RF-43 · Flow» (seis `it` de la batería)
- **C2** · Dado `plans/get` de `profesional` que responde 400 (no existe) · Cuando se llama `iniciar(org, plan)` ·
  Entonces se hacen, en este orden:
  1. `GET …/plans/get` con `planId=profesional`;
  2. `POST …/plans/create` con `planId=profesional`, `amount=58310`, `currency=CLP`, `interval=3` y
     `urlCallback=https://app.prueba.test/api/cobro/flow/notificacion`;
  3. `POST …/customer/create` con `name=Cliente Prueba SpA`, `email=facturacion@prueba.test` y `externalId=org_prueba`;
  4. `POST …/customer/register` con el `customerId` devuelto y `url_return=https://app.prueba.test/api/cobro/flow/vuelta`;
  5. `POST …/subscription/create` con `planId=profesional`, ese `customerId`, `external_subscription_id=org_prueba` y
     `trial_period_days=0`.

  Devuelve `{ tipo: "redirigir", url: "<url de register>?token=<token>", idExterno: "<subscriptionId>" }`
  · **Respuesta:** issue.md §Respuestas RF-43 · P1 y P2
  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C2 · contratar crea plan, cliente, registro y suscripción»
- **C3** · Hay dos casos:
  - **(a)** `plans/get` de `profesional` devuelve `amount` 50000, `profesional_v2` no existe (400) e `iniciar` se llama
    con el plan de C2 → `plans/create` lleva `planId=profesional_v2` y `amount=58310`, y `subscription/create` lleva
    `planId=profesional_v2`.
  - **(b)** `profesional_v2` existe con `amount` «58310.0» → no hay `plans/create`, porque `equalDecimals` da igual.

  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C3 · un cambio de precio usa `<planId>_v<n>`»
- **C4** · Dado cualquier llamada del adaptador al simulador · Cuando el simulador la recibe · Entonces:
  - trae `apiKey=clave-api-prueba` y un `s` igual a `createHmac("sha256", "secreto-prueba")` de los demás parámetros
    ordenados por nombre y concatenados `nombre`+`valor` sin separadores, en hexadecimal (referencia :13-20);
  - en un GET van en la query, sin cuerpo;
  - en un POST van en un cuerpo con `Content-Type: application/x-www-form-urlencoded`;
  - cada `init.signal` es un `AbortSignal`.

  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C4 · firma `s` y formato de cada llamada»
- **C5** · Dado una notificación cuyo cuerpo es `token=` (vacío), un cuerpo sin `token` o un `token` de 201 caracteres ·
  Cuando se llama `procesarNotificacion` · Entonces rechaza con un `HttpError` de status 401 y el simulador anotó 0
  peticiones (S4)
  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C5 · notificación sin token válido: 401 sin consultar»
- **C6** · Dado el cuerpo `token=tok_pago_1`, con este simulador:
  - `payment/getStatus` responde `status` 2, `flowOrder` 9001, `commerceOrder` `inv_1`, `amount` 58310 y fecha de pago
    `2027-01-10 12:00:00`;
  - `invoice/get` de `inv_1` responde `subscriptionId` `sus_flow_1`;
  - `subscription/get` responde `external_subscription_id` `org_prueba`.

  Cuando se llama `procesarNotificacion` · Entonces devuelve un solo evento `{ tipo: "pago_confirmado", orgId:
  "org_prueba", idExterno: "9001", monto: "58310", moneda: "CLP", fecha: "2027-01-10", periodo: "2027-01",
  suscripcionExterna: "sus_flow_1" }`, y `payment/getStatus` se pidió con `token=tok_pago_1` (S5)
  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C6 · pago pagado: se confirma consultando y se une a la empresa»
- **C7** · Dado el simulador de C6 con otro `status` · Cuando se llama `procesarNotificacion` · Entonces:
  - con `status` 3 da `pago_rechazado` con `idExterno` «9001:rechazado» y `motivo` «Flow rechazó el cobro»;
  - con `status` 4 da `pago_rechazado` con `idExterno` «9001:devuelto», `devuelto: true`, `motivo` = `MOTIVO_DEVUELTO` de
    `cobro/morosidad.ts` y `monto` «58310»;
  - con `status` 1 da `[]`.

  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C7 · rechazado, anulado y pendiente»
- **C8** · Dado `procesarVuelta` · Cuando se llama con `{ token: "tok_reg_1" }` · Entonces pide `GET
  …/customer/getRegisterStatus` con `token=tok_reg_1` y devuelve `[]`. Con `{}` devuelve `[]` y hace 0 peticiones
  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C8 · la vuelta consulta el registro y nunca devuelve eventos»
- **C9** · Dado una suscripción con `suscripcionExterna` «sus_flow_1» y `periodoFin` «2027-01-10T15:00:00.000Z» · Cuando se
  llama `cambiarPlan(sus, plan)` · Entonces hay un `POST …/subscription/changePlan` con `subscriptionId=sus_flow_1`,
  `newPlanId` = el plan de Flow de S3 y `startDateOfNewPlan=2027-01-10`, y ninguna petición lleva el id de un intento
  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C9 · cambiar de plan desde el fin del período»
- **C10** · Dado la suscripción de C9 · Cuando se llama:
  - `cancelar(sus)` → un `POST …/subscription/cancel` con `subscriptionId=sus_flow_1` y `at_period_end=1`;
  - `anular("sus_flow_viejo")` → un `POST …/subscription/cancel` con `subscriptionId=sus_flow_viejo` y `at_period_end=0`.

  Con una suscripción sin `suscripcionExterna`, `cancelar` y `cambiarPlan` rechazan con status 409 y el mensaje
  `SIN_SUSCRIPCION_PAGADA` importado de `cobro/mercadopago.ts` («No encontramos una suscripción activa para cambiar.
  Vuelve a contratar un plan.»), con 0 peticiones
  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C10 · cancelar al final del período, anular y sin suscripción pagada»
- **C11** · Dado el adaptador `flow` y la suscripción de C9 · Cuando se lee `adaptador.sinReanudar` y se llama
  `reanudar(sus)` · Entonces:
  - `sinReanudar` es `true`;
  - `reanudar` rechaza con status 409 y el mensaje «Tu suscripción fue cancelada en el proveedor de cobro y ya no se puede
    reanudar. Podrás contratar un plan desde el 10 de enero de 2027.» (`canceladaHasta` de `cobro/cambios.ts`);
  - el simulador anotó 0 peticiones.

  · **Respuesta:** issue.md §Respuestas RF-43 · P0
  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C11 · con Flow no se reanuda»
- **C12** · Dado la suscripción `sus_flow_1` de `org_prueba`, con este simulador:
  - `subscription/get` trae un importe con su pago en `status` 2 (`flowOrder` 9002, `amount` 58310) y la suscripción en
    estado cancelada;
  - `invoice/getOverDue` responde en dos páginas: la primera con `hasMore` 1 y la segunda con `hasMore` 0, y un importe
    vencido de `sus_flow_1` con `due_date` «2027-01-12» y otro de `sus_otra`.

  Cuando se llama `sincronizar(sus)` · Entonces:
  - devuelve `pago_confirmado` con `idExterno` «9002» y `suscripcionExterna` «sus_flow_1»;
  - devuelve `suscripcion_cancelada` con `suscripcionExterna` «sus_flow_1»;
  - devuelve un solo `pago_rechazado`, el de `sus_flow_1`, con `fecha` «2027-01-12»;
  - `invoice/getOverDue` se pidió con `start=0&limit=100` y después con `start=100&limit=100`.

  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C12 · sincronizar recupera pagos, cancelación y vencidos»
- **C13** · Dado `cobroFromEnv` · Cuando se llama:
  - **(a)** con las cuatro variables y `CAPABASE_COBRO=flow` → el proveedor tiene `id` «flow» y no hay `console.warn`;
  - **(b)** con `CAPABASE_COBRO=flow` y sin `FLOW_SECRET_KEY` → `id` «manual» y un solo `console.warn` cuyo texto contiene
    «CAPABASE_COBRO», «manual» y «FLOW_SECRET_KEY», y no contiene «clave-api-prueba».

  La prueba vigente `capabase_core/test/cobro-proveedor.test.ts` › «C2 · sin sus variables se usa manual y el log avisa una
  vez» sigue en verde
  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C13 · apagado sin sus variables»
- **C14** · Hay dos casos:
  - **(a)** Dado un simulador que responde 500 con el cuerpo «detalle-interno» a `subscription/cancel` · Cuando se llama
    `cancelar(sus)` · Entonces rechaza con un `Error` cuyo mensaje es «Flow respondió 500» y no contiene
    «detalle-interno», «clave-api-prueba» ni «secreto-prueba».
  - **(b)** `JSON.stringify(adaptador)` no contiene «clave-api-prueba» ni «secreto-prueba».

  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C14 · errores con solo el status y claves fuera del objeto»
- **C15** · Dado `casosContrato` del kit, con dos adaptadores en el arnés de prueba:
  - **(a)** uno con `sinReanudar: true` cuyo `reanudar` rechaza con status 409 sin peticiones;
  - **(b)** el mismo sin `sinReanudar`.

  Cuando corre «cambiar, cancelar y reanudar llaman al proveedor» · Entonces:
  - con **(a)** se cumple;
  - con **(b)** rechaza con un mensaje que contiene «reanudar debe hacer su petición al proveedor»;
  - con `sinReanudar: true` y un `reanudar` que resuelve, rechaza;
  - los nombres de los casos siguen iguales a `NOMBRES` (seis) y las pruebas vigentes del archivo, incluido el arnés de
    Mercado Pago, siguen en verde.

  · **Respuesta:** issue.md §Respuestas RF-43 · P0
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «RF-43 · C15 · la batería exime de reanudar a quien declara que no puede»
- **C16** · Dado un `Capabase` con `cfg.cobro` = el adaptador `flow` sobre el simulador, y la suscripción de la empresa de
  un admin en `activa`, con `proveedor` «flow», `suscripcionExterna` «sus_flow_1», `cancelarAlFinal: true` y `periodoFin`
  «2027-01-10T15:00:00.000Z» (reloj antes de esa fecha) · Cuando el admin hace `POST account/resume` · Entonces:
  - responde 409 con `{ error: "Tu suscripción fue cancelada en el proveedor de cobro y ya no se puede reanudar. Podrás
    contratar un plan desde el 10 de enero de 2027." }`;
  - el simulador anotó 0 peticiones;
  - la suscripción sigue con `cancelarAlFinal: true`.

  Con la misma cuenta sin `cancelarAlFinal`, responde 409 «Tu plan no tiene una cancelación pendiente».

  · **Respuesta:** issue.md §Respuestas RF-43 · P0
  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C16 · reanudar con Flow responde 409 sin tocar nada»
- **C17** · Dado el `Capabase` de C16 con la suscripción `activa` sin `cancelarAlFinal` · Cuando el admin hace `POST
  account/cancel` · Entonces:
  - **(a)** con el simulador en 200: responde 200, se pidió `subscription/cancel` con `at_period_end=1` y la suscripción
    queda con `cancelarAlFinal: true`;
  - **(b)** con el simulador en 500: responde 500 con `{ error: "Algo no salió bien. Inténtalo de nuevo en unos segundos."
    }` y la suscripción sigue sin `cancelarAlFinal`.

  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C17 · cancelar con Flow y su error»
- **C18** · Dado el `Capabase` de C16 · Cuando un usuario de la empresa hace `GET account` · Entonces el cuerpo trae
  `sinReanudar: true`. Con una suscripción de `proveedor` «manual», o con `cfg.cobro` = un adaptador sin `sinReanudar`, la
  clave `sinReanudar` no está en el cuerpo
  · **Respuesta:** issue.md §Respuestas RF-43 · P0
  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «C18 · la cuenta dice cuándo no se puede reanudar»
- **C19** · Dado un admin en `/configuracion/plan`, con `api.account` que devuelve `estado` «activa», `cancelarAlFinal:
  true`, `periodoFin` «2027-01-10T15:00:00.000Z» y `sinReanudar: true` · Cuando la pantalla carga · Entonces:
  - se ve el título «Tu plan termina el 10 de enero de 2027»;
  - se ve el texto «Después de esa fecha tu cuenta queda en solo lectura. Podrás contratar de nuevo cuando termine el
    período pagado.»;
  - no hay botón «Reanudar plan» ni el texto «Reanúdalo para seguir con el mismo plan.».

  Gemelo: la misma cuenta sin `sinReanudar` muestra el botón «Reanudar plan»
  · **Respuesta:** issue.md §Respuestas RF-43 · P0
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` › «RF-43 · C19 · con Flow no se ofrece reanudar»
- **C20** · Dado un admin con `api.account` en `estado` «activa», sin `cancelarAlFinal` y con `sinReanudar: true` · Cuando
  hace clic en «Cancelar plan» · Entonces el diálogo «Cancelar tu plan» muestra «Con este medio de pago no podrás reanudar
  el plan. Podrás contratar de nuevo cuando termine el período pagado.» antes de confirmar. Al confirmar, el botón queda
  deshabilitado con «Cancelando…» mientras `api.cancelPlan` está en vuelo (Regla D, sin cambios). Gemelo: sin
  `sinReanudar`, el diálogo no muestra ese texto
  · **Respuesta:** issue.md §Respuestas RF-43 · P0
  · **Verifica:** `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` › «RF-43 · C20 · el diálogo de cancelar avisa que no se podrá reanudar»
- **C21** · Dado la rama de la tanda · Cuando se corre `git diff origin/dev...HEAD -- package.json
  capabase_core/package.json capa_estructura_sass/package.json pnpm-lock.yaml ':(exclude).fabrica'` · Entonces la salida
  está vacía (issue.md:16, «Sin dependencias nuevas»)
  · **Verifica:** ese comando, con salida vacía

## 6. Riesgos y supuestos
- **Riesgo de datos:**
  - **En el proveedor:** crear plan, cliente y suscripción, cambiar, cancelar y anular son escrituras irreversibles en una
    cuenta real de Flow. Solo se prueban con `fetch` simulado, sin red ni claves (ADR-050). Sin `CAPABASE_COBRO=flow` y
    sus cuatro variables, el adaptador no existe.
  - **En la base:** ninguna colección nueva. `reanudarPlan` con Flow no escribe (409 antes del `update`). `GET account`
    solo lee.
- **Riesgo de seguridad:**
  - `FLOW_API_KEY` y `FLOW_SECRET_KEY` viven solo en el cierre del adaptador, y ningún error ni log las nombra con su valor
    (C13, C14).
  - La notificación de Flow no viene firmada: se confía solo en lo que responde `payment/getStatus` con el `token` (S4).
- **Nivel esperado: alto.** Lo suben:
  - `capabase_core/src/cobro/**` («cobro y notificaciones de pago de todos los SaaS», `factory.config.json:188-189`);
  - `capabase_core/src/engine/capabase.ts` (skill `reglas-proyecto` §Qué mira cada agente: `engine/**` es riesgo alto).

  No toca `capabase_core/src/api/**`, `.claude/`, `.github/` ni archivos del candado.
- **Riesgo de coordinación en la tanda:** RF-44 (bloque 7) también cambia `contrato.test-kit.ts` (la moneda del arnés,
  respuesta RF-44 · P0) y `plan-actual.tsx` (precio en dólares, respuesta RF-44 · P3). Este bloque va antes: RF-44 parte
  de la exención y la prop de aquí, sin quitarlas.
- **Riesgo funcional conocido:** si se quitan las variables de Flow con una suscripción de Flow viva, `proveedorDe`
  (`cambios.ts:61-65`) la trata como manual. Reanudar borraría la marca local aunque Flow ya la tenga cancelada al final
  del período. Es el patrón vigente para toda pasarela y no se cambia aquí.
- **Supuestos** (lo que la Spec no dice, resuelto con lo más simple · issue.md:16):
  - **S1 · La suscripción se crea en `iniciar`** (respuesta P2): plan → `customer/create` → `customer/register` →
    `subscription/create`. Hay dos motivos:
    - el núcleo une el pago con el plan solo por el `idExterno` de `iniciar` (`contratar.ts:66-70`);
    - la vuelta de Flow llega por `POST` con el `token` en el cuerpo, y el handler solo pasa la query
      (`handler.ts:290-294`).

    Se aparta del diseño §9.4 (`01-diseno-construccion.md:369`), que no es normativo.
  - **S2 · `suscripcionExterna` es el `subscriptionId` de Flow.** Sobre ella actúan cambiar, cancelar y `sincronizar`.
    Sin ella, 409 con `SIN_SUSCRIPCION_PAGADA`, que se exporta de `mercadopago.ts:95` y no se copia. Nunca se busca ni se
    toca un intento.
  - **S3 · Plan de Flow = id del plan del catálogo** (Spec RF-43, `<planId>_v<n>`, no el prefijo `cb_<pack>_` del diseño
    :366):
    - `plans/get`: un 400 o 401 significa «no existe»; otro error rechaza;
    - si no existe, `plans/create` con `name` «{producto} · plan {nombre}» (o «Plan {nombre}» sin producto, como
      `mercadopago.ts:240`) y `amount` = total con IVA (RF-57);
    - si existe con otro `amount`, se usa el primer `<planId>_v<n>` desde n = 2 que tenga ese monto o que no exista, y
      se crea si hace falta.
  - **S4 · «Firma inválida» de una notificación:** Flow no firma sus avisos, que traen solo `token` (referencia :23-24).
    Un cuerpo sin un `token` no vacío de hasta 200 caracteres responde 401 sin consultar.
  - **S5 · Del pago a la empresa:**
    - `commerceOrder` = id del importe → `invoice/get` → `subscriptionId` → `subscription/get` →
      `external_subscription_id` = id de la empresa;
    - `idExterno` = `flowOrder`, el rechazo lleva `:rechazado` y la anulación `:devuelto`;
    - la fecha sale de la fecha del pago, en America/Santiago; sin una fecha válida, un pago pagado rechaza (como
      `mercadopago.ts:200`);
    - los estados 1-4 (referencia :57-60) y estos campos viven solo en `POR_CONFIRMAR_FLOW`.
  - **S6 · `sincronizar`:**
    - de `subscription/get`, sus importes con el pago en estado pagado dan `pago_confirmado` con el mismo `idExterno` que
      la notificación, y su estado cancelado da `suscripcion_cancelada`;
    - `invoice/getOverDue` se pagina con `limit=100` mientras `hasMore` sea 1, se filtra por esa suscripción y da
      `pago_rechazado` con la fecha de vencimiento y la clave `<id del importe>:vencido`.
  - **S7 · Apagado:** el adaptador existe solo con `CAPABASE_COBRO=flow`, `FLOW_API_URL`, `FLOW_API_KEY`,
    `FLOW_SECRET_KEY` y `CAPABASE_APP_URL` (las URL de vuelta y de notificación la necesitan, como en Mercado Pago).
    `FLOW_API_URL` no tiene valor por omisión, porque sandbox y producción tienen URL propia (referencia :8).
  - **S8 · Llamadas:** cada una con `AbortSignal.timeout(10_000)`; un error dice «Flow respondió <status>», «Flow no
    respondió a tiempo» o «Flow no respondió (error de red)», como `mercadopago.ts:136-147`.
  - **S9 · Dónde vive el 409 de reanudar:** en el núcleo (`cambios.ts`, para todo adaptador que declare `sinReanudar`) y
    también en el `reanudar` del adaptador, que la batería exige (C15). El texto es `canceladaHasta`, porque `resume` solo
    pasa la regla con una cancelación pendiente antes de `periodoFin`.
  - **S10 · Texto de la tarjeta sin reanudar:** con `sinReanudar`, la alerta «Tu plan termina el …» cambia «Reanúdalo para
    seguir con el mismo plan.» por «Podrás contratar de nuevo cuando termine el período pagado.» (la segunda frase del
    aviso de P0). Así no promete una acción que no existe y no inventa texto (skill `reglas-proyecto` §Mensajes).

**Por confirmar con la cuenta real** (issue.md:16; lo contrasta el responsable en su etapa final, plan
`capa_estructura_sass/06-plan-cierre-tandas.md` fila 6). Cada fila vive en `POR_CONFIRMAR_FLOW` o en esta spec:

| Dato | Supuesto para construir | Si no se cumple |
|---|---|---|
| Flow cobra la primera cuota de una suscripción creada antes de registrar la tarjeta | sí | crearla en la vuelta: el handler pasaría el cuerpo de `POST cobro/:proveedor/vuelta` (cambio de spec) |
| `external_subscription_id` = id de la empresa, repetido al volver a contratar tras una cancelación o anulación (respuesta P1) | Flow lo acepta | volver a contratar falla con 502: cambio de Spec (p. ej. `<id empresa>_<n>`) |
| `customer/create` con un `externalId` repetido | Flow lo acepta | reutilizar el cliente (cambio de spec) |
| `commerceOrder` del pago = id del importe; el importe trae `subscriptionId` y su `payment` con `flowOrder`, `status` y `amount` | sí | se cambia solo `POR_CONFIRMAR_FLOW` |
| Estados del pago 1 pendiente, 2 pagada, 3 rechazada, 4 anulada (4 = devolución) y estado «cancelada» de la suscripción | los de la referencia :57-60 | se cambia solo `POR_CONFIRMAR_FLOW` |
| `plans/get` de un plan inexistente responde 400 o 401 | sí | se cambia solo `POR_CONFIRMAR_FLOW` |
| Nombre del campo con la fecha del pago en `payment/getStatus` | el de la fecha del pago (`paymentData`) | se cambia solo `POR_CONFIRMAR_FLOW` |

## 7. Preguntas abiertas
Ninguna. P0, P1 y P2 quedaron respondidas (issue.md §Respuestas RF-43) y aplicadas en C2, C11, C15, C16 y C18-C20.

## 8. Fuera de la Spec
- **El texto de la Spec que recoge P0** (RF-24: «Con Flow, una cancelación no se reanuda…»; RF-18: «la batería exime de
  reanudar a un adaptador que declara que no puede»). Lo escribe `smorales-ia`: la factory no edita `docs/_md/`. Mientras
  tanto, RF-24 sigue diciendo que `resume` deshace la cancelación con cualquier proveedor.
- **El 409 de cambiar de plan con una cancelación pendiente** dice «Reanúdalo para cambiar de plan.» (`cambios.ts:35`).
  Con Flow, esa salida no existe. Ni la Spec ni la respuesta P0 dan otro texto, así que queda igual.
- **Traducir los códigos `lastError`** a palabras (referencia :62-66).
- **Elegir Flow o Mercado Pago por empresa:** `CAPABASE_COBRO` elige un solo proveedor por despliegue (RF-18).
- **Las claves reales de Flow, el sandbox y la tabla «por confirmar» contra la API viva:** quedan para la etapa final del
  responsable (plan fila 6, pedido #68, todavía sin spec).
