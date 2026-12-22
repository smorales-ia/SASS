# Spec · tarea 63 · RF-23 · Morosidad: mora falsa, devoluciones, cancelación en la pasarela y suspendidas con pago (bloque 3 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63

## 1. Objetivo
RF-23 ya está construido (tarea #22) y esta tanda corrige cuatro casos en que la cuenta de una empresa queda en un
estado que no calza con lo que pagó: entra en mora por un rechazo antiguo; sigue `activa` después de que se devolvió o
se desconoció el cobro vigente, o después de que el cliente canceló la suscripción dentro de Mercado Pago; o sigue
suspendida por impago aunque ya pagó. Lo notan los admins de la empresa (estado de la cuenta y avisos). No hay pantallas.

## 2. Contexto (fuentes)
- **RF-23** (Spec §1.6, Morosidad): `pago_pendiente` con `morosaDesde`, avisos días 0, 3 y 7, `suspendida (impago)`, «un
  pago confirmado reactiva la cuenta y avisa», «si el proveedor cancela la suscripción … se aplica
  `suscripcion_cancelada` y el admin debe volver a contratar», tarea diaria `cobros` con `sincronizar`. Sin ⚠ en el mapa.
- **RF-18** (Spec §1.6): tres eventos normalizados (`pago_confirmado`, `pago_rechazado`, `suscripcion_cancelada`)
  aplicados en un solo lugar y una sola vez (`eventos_cobro`); «rechazo → `pago_pendiente` y aviso»; batería de contrato
  `capabase_core/src/cobro/contrato.test-kit.ts` que todo adaptador pasa con `fetch` simulado.
- **RF-21** (Spec §1.6): lo que se debe confirmar en el entorno de prueba de Mercado Pago (estados de cada cobro) queda
  en una sola tabla del adaptador (`POR_CONFIRMAR_MP`).
- **RF-24** (Spec §1.6): una cancelación mantiene el acceso hasta el final del período pagado y, al llegar a
  `periodoFin`, la cuenta queda `suspendida (cancelacion)`.
- **RF-30** (Spec §1.7): textos de `pago_fallido`, `cuenta_suspendida` y `cuenta_reactivada` (ya en
  `capabase_core/src/avisos/textos.ts`). **RF-28** (Spec §1.7): `cobros` es tarea diaria.
- **Issue #63** (`issue.md`, cuerpo escrito por smorales-ia): punto 4 (línea 22: devolución o contracargo del cobro
  vigente → `pago_pendiente` con aviso al admin y a los operadores; cancelación hecha por el cliente dentro de Mercado
  Pago → `suscripcion_cancelada`), punto 5 (línea 23: la tarea `cobros` también sincroniza las cuentas suspendidas por
  impago con proveedor externo), punto 6 (línea 24: un rechazo más antiguo que el último pago aprobado no cambia el
  estado) y la nota de la línea 34 (`fetch` simulado, batería de RF-18 ampliada, `POR_CONFIRMAR_MP`, `payment.status`,
  sin dependencias nuevas, solo backend).
- **Respuestas del issue #22 que siguen vigentes** (su sección «Respuestas»): RF-23 · P5 (`suscripcion_cancelada` en mora
  no cambia estado ni motivo), RF-18 · P3 (`cuenta_reactivada` al salir de `impago` o `cancelacion`), RF-24 · P4 (motivo
  «plan cancelado»). **La de RF-23 · P4 («nunca de una suspendida») queda reemplazada** por el punto 5 de este issue,
  solo para `suspendida (impago)`.
- **RO-99** (`docs/brain/reglas/tests.md`): las pruebas viejas que fijan la lista de casos de la batería, el rechazo sin
  `fecha` o «E no se sincroniza» se listan en §4 y se actualizan.
- **ADR-034** (módulo `cobro` de riesgo alto), **ADR-002** (todo en el núcleo).
- Código medido (FA-48), 22-dic-2026:
  - `cobro/aplicar.ts:62` aplica todo `pago_rechazado` por `moraPorRechazo` sin mirar fechas; `suscripcion_cancelada` solo
    se registra (`aplicar.ts:18`).
  - `EventoCobro` (`cobro/proveedor.ts:28-31`): `pago_rechazado` no trae `fecha`, `suscripcion_cancelada` no dice qué
    suscripción externa.
  - `cobro/mercadopago.ts:147-163` solo reconoce `payment.status` `approved` y `rejected`: una cuota devuelta o con
    contracargo no produce evento. `mercadopago.ts:166-170` arma `suscripcion_cancelada` sin el id de la suscripción.
  - `cobro/morosidad.ts:119` (`seSincroniza`) excluye toda `suspendida`.
  - Al cerrar una cancelación vencida, `cerrarCancelacion` de Mercado Pago (`mercadopago.ts:136-140, 217`) busca una
    suscripción no cancelada y lanza si no la hay: una cuenta cuya suscripción ya canceló el cliente no se cerraría nunca.
- Specs hermanas: esta tanda aún no tiene otra `01-spec-*.md` y ninguna spec de tarea deja algo a esta (`→ #63`, Grep sin
  resultados). La spec anterior de esta RF es la `01-spec-RF-23.md` de la tarea #22: sus C1–C17 siguen valiendo salvo lo
  que cambia el SÍ de abajo.
- Adjuntos: ninguno.

## 3. Alcance
**SÍ**
- **Mora falsa** (issue.md:24): `pago_rechazado` trae `fecha?: string` (`AAAA-MM-DD`, día del cobro en America/Santiago).
  Si la empresa tiene algún cobro `pagado` cuyo día (los 10 primeros caracteres de `Cobro.fecha`) es posterior a esa
  `fecha`, el rechazo queda registrado en `eventos_cobro` y no cambia la suscripción ni emite avisos. Sin `fecha`, sin
  cobros pagados, o con una `fecha` del mismo día o posterior al último pago, se aplica como hoy (S1).
- **Rechazo de Mercado Pago con fecha**: el `pago_rechazado` de una cuota lleva `fecha` = el día en America/Santiago de la
  primera fecha válida de la cuota (`debit_date`, si no `date_created`); sin fecha válida, el evento sale sin `fecha`.
- **Devolución o contracargo** (issue.md:22): una cuota cuyo `payment.status` es de devolución o contracargo (`refunded`,
  `charged_back`, en `POR_CONFIRMAR_MP` como valores por confirmar) produce, por notificación y por `sincronizar`,
  `pago_rechazado` con `idExterno` `<id de la cuota>:devuelto`, `motivo` «Mercado Pago rechazó el cobro» (el literal del
  núcleo, `mercadopago.ts:74`) y su `fecha` (S2). Aplicado en el punto único, la regla de la mora falsa deja pasar solo la
  del cobro vigente: la cuenta `activa` entra en mora con su `pago_fallido` del día 0 a los admins (RF-18, RF-23).
- **Batería de contrato** (issue.md:34): un caso más, «devolución produce pago_rechazado», con su notificación en el arnés
  (`notificaciones.devolucion`); Mercado Pago y el adaptador de ensayo de `cobro-contrato.test.ts` lo pasan.
- **Cancelación hecha por el cliente en la pasarela** (issue.md:22): `suscripcion_cancelada` trae `suscripcionExterna?:
  string` (id de la suscripción en el proveedor; Mercado Pago pone el `id` del preapproval). Si la cuenta está `activa`,
  sin `cancelarAlFinal`, y `suscripcionExterna` es la suscripción pagada que guarda la cuenta (el «id externo guardado»
  del punto 3, S4), la cuenta queda `activa` con `cancelarAlFinal: true` y el mismo `periodoFin`; la tarea `cobros` la
  cierra al llegar a `periodoFin` como cualquier cancelación (RF-24): `suspendida (cancelacion)` y `cuenta_suspendida`
  («plan cancelado»). En cualquier otro caso (otra suscripción, un intento abandonado, sin suscripción pagada guardada,
  sin `suscripcionExterna`, cuenta en `prueba`, `pago_pendiente` o `suspendida`, o ya con `cancelarAlFinal`) el evento
  solo queda registrado (S3).
- **Cierre de una cancelación ya cancelada en Mercado Pago**: si al cerrarla la suscripción pagada ya está `cancelled`
  en el proveedor, no se envía ningún `PUT` y la cuenta se cierra igual.
- **Suspendida con pago** (issue.md:23): con el proveedor elegido distinto de `manual`, la tarea `cobros` también llama a
  `sincronizar` de las cuentas `suspendida (impago)` y aplica lo que devuelve; un `pago_confirmado` las reactiva con su
  `cuenta_reactivada` (RF-18 · P3 del issue #22). Las suspendidas por `operador`, `cancelacion` o `fin_prueba` siguen sin
  sincronizarse.

**NO**
- Guardar el id externo de la suscripción pagada y que cambiar, cancelar y reanudar actúen sobre él (→ #63 RF-24, bloque 3
  · Spec §1.6 RF-24 · `issue.md:21`). Aquí solo se lee para decidir si una `suscripcion_cancelada` es la vigente.
- Plan equivocado, pago que no calza con ningún intento y doble cobro al recontratar (→ #63 RF-18 y RF-21, bloque 2 ·
  Spec §1.6 · `issue.md:19-20`).
- Calcular el día en America/Santiago en un solo lugar de `capabase_core/src/util/` (→ #63 RF-28, bloque 1 · Spec §1.7 ·
  `issue.md:26`): esta spec usa ese ayudante si ya existe y no agrega otra copia.
- El aviso a los operadores por una devolución o un contracargo: la Spec no tiene ese evento ni su texto (§8 y P1).
- Marcar como `anulado` el cobro devuelto en el historial (RF-22), recuperar por `sincronizar` una cancelación cuya
  notificación se perdió (P3), los avisos de los días 3 y 7, la gracia, la mora manual y la consola: no cambian.
- Textos o catálogo de avisos, rutas del handler (`capabase_core/src/api/**`), el SDK, pantallas y dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/proveedor.ts` | modificar | `fecha?: string` en `pago_rechazado`; `suscripcionExterna?: string` en `suscripcion_cancelada` |
| `capabase_core/src/cobro/mercadopago.ts` | modificar | `fecha` del rechazo; devolución y contracargo → `pago_rechazado` `:devuelto` (estados en `POR_CONFIRMAR_MP`); `suscripcionExterna` en la cancelación; `cerrarCancelacion` sin `PUT` si la suscripción ya está cancelada |
| `capabase_core/src/cobro/aplicar.ts` | modificar | Pasa la `fecha` del rechazo; efecto de `suscripcion_cancelada` sobre la suscripción pagada de una cuenta `activa` |
| `capabase_core/src/cobro/morosidad.ts` | modificar | Regla de la mora falsa en `moraPorRechazo`; `seSincroniza` suma `suspendida (impago)` |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | Marcar la cancelación del proveedor en un solo `update` que comprueba `activa` y sin `cancelarAlFinal` |
| `capabase_core/src/cobro/contrato.test-kit.ts` | modificar | Caso «devolución produce pago_rechazado» y `notificaciones.devolucion` en `ArnesContrato` |
| `capabase_core/test/cobro-contrato.test.ts` | modificar | `NOMBRES` con el caso nuevo, su notificación en el arnés y su defecto en C24 (RO-99) |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | La prueba de las líneas 591-598 espera la `fecha` del rechazo; el arnés de contrato trae `notificaciones.devolucion` (RO-99) |
| `capabase_core/test/cobro-morosidad.test.ts` | modificar | La prueba «C16 · cobros sincroniza…» espera una llamada con E (`suspendida (impago)`), no cero (RO-99) |
| `capabase_core/test/cobro-morosidad-cierre.test.ts` | crear | C1–C3, C5, C6, C8, C10–C12 (store en memoria, reloj fijo, proveedor simulado `ensayo`, correo `consola`, sin red) |
| `capabase_core/test/cobro-mercadopago-cierre.test.ts` | crear | C4, C9, C13 y C14 (`fetch` simulado) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 63`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/63/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes: empresa A «Empresa Prueba» con una admin (`admin@prueba.test`) y un miembro no admin;
empresa B «Otra Empresa»; plan `inicial` «Inicial» con precio `49000`; `CAPABASE_APP_URL=https://app.prueba.test`; sin
`CAPABASE_DIAS_GRACIA`; reloj fijo en `2026-12-15T12:00:00.000Z` salvo donde se dice. «Aplicar» =
`app.cobro.aplicar("ensayo", [evento])` con un motor cuyo proveedor elegido es un simulado `id: "ensayo"`. «Cobro pagado
de A del día D» = un registro de la colección `cobros` de A (`store.paraEmpresa(A)`) con `estado: "pagado"`,
`proveedor: "ensayo"`, `monto: "49000"`, `fecha: D`. «Avisos de A» = la colección `avisos` de A, contados para la admin.
«Rechazo(id, fecha)» = `{ tipo: "pago_rechazado", orgId: A, idExterno: id, motivo: "Tarjeta rechazada de prueba", fecha }`.

- **C1** · Dado A `activa` sin `morosaDesde` y con un cobro pagado del día `"2026-12-10"` · Cuando se aplica
  Rechazo(`"cuota-1:rechazado"`, `"2026-11-10"`) · Entonces `aplicar` devuelve 1, `eventos_cobro` tiene el registro
  `"ensayo:cuota-1:rechazado"`, A sigue `estado: "activa"` sin `morosaDesde` ni `motivoMora` y los avisos de A no tienen
  `pago_fallido`
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C1 · un rechazo anterior al último pago no abre la mora»
- **C2** · Dado A `activa` con un cobro pagado del día `"2026-12-10"`, en dos casos · Cuando se aplica
  Rechazo(`"cuota-2:rechazado"`, `"2026-12-10"`) en uno y Rechazo(`"cuota-3:rechazado"`, `"2026-12-14"`) en el otro ·
  Entonces en los dos A queda `pago_pendiente` con `morosaDesde: "2026-12-15T12:00:00.000Z"` y `motivoMora` «Tarjeta
  rechazada de prueba», y los avisos de A tienen exactamente 2 `pago_fallido` cuyo cuerpo contiene «No pudimos cobrar el
  plan Inicial de Empresa Prueba: Tarjeta rechazada de prueba.» y «antes del 25 de diciembre de 2026»
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C2 · un rechazo del mismo día o posterior al último pago abre la mora»
- **C3** · Dado dos casos: A `activa` con un cobro pagado del día `"2026-12-10"`; y A en `prueba` con `planProximo:
  "inicial"` y sin cobros · Cuando en el primero se aplica Rechazo(`"cuota-4:rechazado"`) sin `fecha`, y en el segundo
  Rechazo(`"cuota-5:rechazado"`, `"2026-11-10"`) · Entonces en los dos A queda `pago_pendiente` con `morosaDesde:
  "2026-12-15T12:00:00.000Z"` y 2 `pago_fallido`
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C3 · sin fecha o sin pagos el rechazo se aplica como antes»
- **C4** · Dado el adaptador de Mercado Pago con `fetch` simulado y la búsqueda de cobros de `pre-1` (empresa
  `org_prueba`) con tres cuotas `status: "processed"`: `C-7` con `payment.status: "rejected"`, `C-5` con
  `"refunded"` y `C-6` con `"charged_back"`, las tres con `debit_date: "2026-12-10T11:00:00.000-03:00"` · Cuando se llama
  `sincronizar` · Entonces devuelve exactamente, en algún orden, `{ tipo: "pago_rechazado", orgId: "org_prueba",
  idExterno: "C-7:rechazado", motivo: "Mercado Pago rechazó el cobro", fecha: "2026-12-10" }` y los mismos campos con
  `idExterno` `"C-5:devuelto"` y `"C-6:devuelto"`; y `JSON.stringify(POR_CONFIRMAR_MP)` contiene `"refunded"` y
  `"charged_back"`
  · **Verifica:** `capabase_core/test/cobro-mercadopago-cierre.test.ts` › «C4 · rechazo, devolución y contracargo con su fecha»
- **C5** · Dado A `activa` con un cobro pagado del día `"2026-12-10"` (`idExterno: "cuota-9"`) · Cuando se aplica dos veces
  `{ tipo: "pago_rechazado", orgId: A, idExterno: "cuota-9:devuelto", motivo: "Mercado Pago rechazó el cobro", fecha:
  "2026-12-10" }` · Entonces la primera devuelve 1 y la segunda 0; A queda `pago_pendiente` con `motivoMora` «Mercado Pago
  rechazó el cobro» y los avisos de A tienen exactamente 2 `pago_fallido` cuyo cuerpo contiene «No pudimos cobrar el plan
  Inicial de Empresa Prueba: Mercado Pago rechazó el cobro.»; los avisos de B no cambian
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C5 · la devolución del cobro vigente abre la mora y avisa a los admins»
- **C6** · Dado A `activa` con dos cobros pagados, del día `"2026-11-10"` (`idExterno: "cuota-8"`) y del día
  `"2026-12-10"` (`idExterno: "cuota-9"`) · Cuando se aplica `{ tipo: "pago_rechazado", orgId: A, idExterno:
  "cuota-8:devuelto", motivo: "Mercado Pago rechazó el cobro", fecha: "2026-11-10" }` · Entonces A sigue `activa` sin
  `morosaDesde` y sin `pago_fallido`
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C6 · la devolución de un cobro anterior no cambia la cuenta»
- **C7** · Dado la batería de contrato · Cuando se arma con el arnés de `cobro-contrato.test.ts` y con el de Mercado Pago ·
  Entonces la lista de casos termina en «devolución produce pago_rechazado»; los dos adaptadores la pasan; y el adaptador
  de ensayo con el defecto «la devolución devuelve `[]`» hace que ese caso rechace, mientras el mismo caso sin el defecto
  se cumple
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «la batería detecta cada defecto» y `pnpm --filter
  @capabase/core test -- cobro-contrato cobro-mercadopago` sin pruebas fallidas
- **C8** · Dado A `activa`, `proveedor: "ensayo"`, `periodoFin: "2027-01-10T12:00:00.000Z"`, cuya suscripción pagada en
  el proveedor es `"pre-1"` · Cuando se aplica `{ tipo: "suscripcion_cancelada", orgId: A, idExterno: "pre-1:cancelada",
  suscripcionExterna: "pre-1" }` y después se corre la tarea `cobros` con `ahora = 2027-01-10T12:00:00.000Z` · Entonces
  tras el evento A sigue `activa` con `cancelarAlFinal: true`, `periodoFin: "2027-01-10T12:00:00.000Z"` y sin avisos
  nuevos; tras la tarea A queda `suspendida` con `suspendidaPor: "cancelacion"` y los avisos de A tienen exactamente 2
  `cuenta_suspendida` cuyo cuerpo contiene «quedó suspendida (plan cancelado)»
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C8 · la cancelación del cliente en la pasarela corta el plan al fin del período»
- **C9** · Dado el adaptador de Mercado Pago con `fetch` simulado y una notificación con firma válida, tópico
  `subscription_preapproval` y `data.id=pre-1`, cuyo `GET /preapproval/pre-1` responde `{ id: "pre-1", status:
  "cancelled", external_reference: "org_prueba" }` · Cuando se llama `procesarNotificacion` · Entonces devuelve
  `[{ tipo: "suscripcion_cancelada", orgId: "org_prueba", idExterno: "pre-1:cancelada", suscripcionExterna: "pre-1" }]`
  · **Verifica:** `capabase_core/test/cobro-mercadopago-cierre.test.ts` › «C9 · la cancelación dice qué suscripción se canceló»
- **C10** · Dado A `activa`, sin `cancelarAlFinal`, cuya suscripción pagada es `"pre-1"`, en tres casos · Cuando se aplica
  `suscripcion_cancelada` con `suscripcionExterna: "pre-0"` en uno, sin `suscripcionExterna` en otro, y con
  `suscripcionExterna: "pre-1"` sobre una A que no tiene suscripción pagada guardada en el tercero (cada uno con su
  `idExterno` distinto) · Entonces en los tres el evento queda en `eventos_cobro` y la suscripción de A es igual a la de
  antes (sin `cancelarAlFinal`)
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C10 · la cancelación de otra suscripción no toca la cuenta»
- **C11** · Dado cuatro casos de A cuya suscripción pagada es `"pre-1"`: en `prueba` con `planProximo: "inicial"`; en
  `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` y `motivoMora` «Tarjeta rechazada de prueba»;
  `suspendida (cancelacion)`; y `activa` con `cancelarAlFinal: true` · Cuando en cada uno se aplica `suscripcion_cancelada`
  con `suscripcionExterna: "pre-1"` · Entonces en los cuatro la suscripción de A es igual a la de antes y no se agrega
  ningún aviso
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C11 · la cancelación no cambia una cuenta en prueba, en mora, suspendida o ya cancelada»
- **C12** · Dado un motor con `ensayo` y cuatro empresas con `proveedor: "ensayo"`: E `suspendida (impago)` con
  `morosaDesde` (su `sincronizar` devuelve el `pago_confirmado` `{ orgId: E, idExterno: "pago-40", monto: "49000",
  moneda: "CLP", fecha: "2026-12-09", periodo: "2026-12" }`), O `suspendida (operador)`, K `suspendida (cancelacion)` y P
  `suspendida (fin_prueba)`; y en otro caso las mismas con el proveedor elegido `manual` · Cuando se corre la tarea
  `cobros` con `ahora = 2026-12-10T12:00:00.000Z` · Entonces con `ensayo` `sincronizar` se llamó exactamente una vez con
  la suscripción de E y ninguna con la de O, K ni P; E queda `activa` sin `suspendidaPor` ni `morosaDesde` y sus avisos
  tienen exactamente 2 `cuenta_reactivada` con asunto «Tu cuenta está activa»; O, K y P no cambian; con `manual` el espía
  de `sincronizar` no se llamó y E sigue `suspendida (impago)`
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C12 · cobros sincroniza las suspendidas por impago»
- **C13** · Dado el adaptador de Mercado Pago con `fetch` simulado, cuya respuesta para la suscripción `pre-1` de
  `org_prueba` (en `GET /preapproval/pre-1` y en `GET /preapproval/search?external_reference=org_prueba`) trae `status:
  "cancelled"` · Cuando se llama `cerrarCancelacion` con la suscripción de `org_prueba` · Entonces termina sin lanzar y el
  simulador no recibió ninguna petición `PUT`
  · **Verifica:** `capabase_core/test/cobro-mercadopago-cierre.test.ts` › «C13 · cerrar una suscripción ya cancelada no llama a Mercado Pago»
- **C14** · Dado un motor con el adaptador de Mercado Pago (`fetch` simulado como en C13) y A `activa`, `proveedor:
  "mercadopago"`, suscripción pagada `"pre-1"`, `cancelarAlFinal: true` y `periodoFin: "2027-01-10T12:00:00.000Z"` ·
  Cuando se corre la tarea `cobros` con `ahora = 2027-01-10T12:00:00.000Z` · Entonces A queda `suspendida (cancelacion)`,
  los avisos de A tienen exactamente 2 `cuenta_suspendida`, el simulador no recibió ningún `PUT` y el resumen de la tarea
  trae `cerradas: 1` y `errores: 0`
  · **Verifica:** `capabase_core/test/cobro-mercadopago-cierre.test.ts` › «C14 · la tarea cierra la cuenta cuya suscripción ya canceló el cliente»

Comando del bloque: `pnpm --filter @capabase/core test -- cobro-morosidad cobro-mercadopago cobro-contrato` (en la
nube, antes: `test -d node_modules || pnpm install --frozen-lockfile`, FA-138). La suite completa del núcleo sigue en
verde (`pnpm --filter @capabase/core test`), con las tres pruebas viejas de §4 actualizadas y sin otra prueba tocada.
No hay pantalla ni mutación desde la interfaz: la Regla D y los mensajes de error en pantalla no aplican; el camino de
error del proveedor (`sincronizar` que lanza: la tarea sigue con las demás empresas y lo anota en `console.error`) ya lo
fija la prueba «C16 · cobros sincroniza…» de `cobro-morosidad.test.ts` y no cambia.

## 6. Riesgos y supuestos
- **Riesgo de datos:** escrituras en `suscripciones` (mora, `cancelarAlFinal`, reactivación), `eventos_cobro` y avisos por
  correo a los admins, y llamadas a Mercado Pago (`PUT /preapproval`). Un error deja en mora a una empresa que pagó o
  activa a una que no pagó. Mitigación: C1–C3, C6 y C10–C11 fijan los bordes; el cambio de estado va dentro del `update`
  de `plataforma/suscripciones.ts`. Todas las pruebas usan reloj fijo, datos inventados, correo `consola` y `fetch`
  simulado; nunca la base, el correo ni Mercado Pago reales. Nada se borra (RN-02).
- **Riesgo de seguridad:** sin rutas nuevas; la notificación sigue exigiendo firma válida antes de consultar (RF-21). El
  `motivo` del aviso es el literal fijo, nunca un texto del proveedor.
- **Nivel esperado: alto.** Lo sube `capabase_core/src/cobro/**` (`factory.config.json` `riesgo.reglas_proyecto`, línea
  188) y `capabase_core/src/plataforma/**` (ADR-034). Nada de `.claude/`, `.github/` ni `*.check.mjs`. Sin auto-merge.
- **Coordinación en el bloque 3:** RF-24 de esta tanda cambia cómo `mercadopago.ts` ubica la suscripción (id guardado,
  `issue.md:21`); C13 y C14 no fijan esa forma, solo que no haya `PUT` sobre una suscripción ya cancelada.
- **S1** · La comparación de la mora falsa es por día (`AAAA-MM-DD`), estricta: un rechazo del mismo día que el último
  pago cuenta (C2). Fuente: `issue.md:24` («más antiguo»), `Cobro.fecha` (`types.ts:657`) y la `fecha` de
  `pago_confirmado` (`proveedor.ts:29`), que ya es un día.
- **S2** · Una devolución o un contracargo se normaliza como `pago_rechazado` (RF-18 solo tiene tres eventos y «rechazo →
  `pago_pendiente` y aviso» es el efecto que pide `issue.md:22`) con el literal existente «Mercado Pago rechazó el cobro»,
  para no inventar un `{motivo}` nuevo. Ver P2.
- **S3** · La cancelación del cliente en la pasarela sigue el modelo de RF-24: acceso hasta `periodoFin` y después
  `suspendida (cancelacion)` («el admin debe volver a contratar», RF-23). Ver P4.
- **S4** · La suscripción pagada que guarda la cuenta la crea RF-24 de esta tanda (`issue.md:21`, «su id externo
  guardado»); las pruebas la fijan con el campo que esa spec defina. Si al construir el bloque 3 no existe, es un
  hallazgo de integración, no se inventa otro campo aquí.
- **S5** · «Con proveedor externo» (`issue.md:23`) = el proveedor elegido no es `manual`, la misma condición que ya usa la
  tarea `cobros` para sincronizar (`morosidad.ts:199`).
- **S6** · Mercado Pago informa la devolución en `payment.status` de la cuota (`refunded`, `charged_back`): no está
  confirmado en vivo; por eso va en `POR_CONFIRMAR_MP` (RF-21; `issue.md:34`).

## 7. Preguntas abiertas
- P1 · El aviso a los operadores por una devolución o un contracargo (`issue.md:22`) no tiene evento ni texto en la Spec
  (RF-29 y RF-30 solo traen `operador_pago_manual`): ¿se agrega a la tabla «Textos de avisos» una fila nueva (destinatario
  `operadores`, solo correo, no apagable) y con qué asunto y cuerpo? · **Bloquea:** no (se construye sin ese aviso; va en
  §8) · **Se resuelve con:** Spec §1.7 RF-30, decisión de smorales-ia.
- P2 · ¿El `{motivo}` del `pago_fallido` de una devolución es «Mercado Pago rechazó el cobro» (S2) u otro texto que fijes?
  · **Bloquea:** no (S2) · **Se resuelve con:** Spec §1.7 RF-30 (`pago_fallido`), respuesta de smorales-ia.
- P3 · ¿`sincronizar` debe recuperar también una cancelación de la suscripción pagada cuya notificación se perdió? RF-18 solo
  pide recuperar pagos. · **Bloquea:** no (queda fuera) · **Se resuelve con:** Spec §1.6 RF-18, respuesta de smorales-ia.
- P4 · Con la cuenta `activa`, la cancelación del cliente dentro de Mercado Pago, ¿mantiene el acceso hasta `periodoFin`
  (S3) o suspende en el acto? · **Bloquea:** no (S3) · **Se resuelve con:** Spec §1.6 RF-23 y RF-24, respuesta de
  smorales-ia.

## 8. Fuera de la Spec
- El aviso a los operadores por una devolución o un contracargo (`issue.md:22`): la Spec no tiene el evento ni su texto
  (RN-06: los textos son los de RF-30). No entra al alcance hasta que la Spec lo traiga (P1).
- Devolución y contracargo como causa de mora: RF-18 y RF-23 no los nombran; entran al SÍ solo por `issue.md:22`, como
  `pago_rechazado` (S2).
