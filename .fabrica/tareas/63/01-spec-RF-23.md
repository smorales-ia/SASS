# Spec · tarea 63 · RF-23 · Morosidad: mora falsa, devoluciones, cancelación en la pasarela y suspendidas con pago (bloque 3 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63 (tanda, `· solo RF-23`, rehecha con las respuestas de `issue.md`)

## 1. Objetivo
RF-23 ya está construido (tarea #22). Esta tanda corrige cuatro casos en que el estado de la cuenta no calza con lo que
la empresa pagó: entra en mora por un rechazo antiguo; sigue `activa` después de que le devolvieron o le desconocieron el
cobro vigente, o después de que el cliente canceló la suscripción dentro de Mercado Pago; o sigue suspendida por impago
aunque ya pagó. Lo notan los admins de la empresa (estado de la cuenta y avisos) y los operadores (aviso de la
devolución). No hay pantallas.

## 2. Contexto (fuentes)
- **RF-23** (Spec §1.6, Morosidad): `pago_pendiente` con `morosaDesde`, avisos días 0, 3 y 7, `suspendida (impago)`, «un
  pago confirmado reactiva la cuenta y avisa», «si el proveedor cancela la suscripción … se aplica
  `suscripcion_cancelada` y el admin debe volver a contratar», tarea diaria `cobros` con `sincronizar`. Sin ⚠ en el mapa.
- **RF-18** (Spec §1.6): tres eventos normalizados (`pago_confirmado`, `pago_rechazado`, `suscripcion_cancelada`)
  aplicados en un solo lugar y una sola vez (`eventos_cobro`, clave `<proveedor>:<id externo>`); «rechazo →
  `pago_pendiente` y aviso»; batería de contrato `capabase_core/src/cobro/contrato.test-kit.ts`, con `fetch` simulado.
- **RF-21** (Spec §1.6): lo que se confirma en el entorno de prueba de Mercado Pago queda en una sola tabla
  (`POR_CONFIRMAR_MP`). **RF-24** (Spec §1.6): una cancelación mantiene el acceso hasta `periodoFin` y entonces la cuenta
  queda `suspendida (cancelacion)`.
- **RF-29 y RF-30** (Spec §1.7): catálogo de eventos (destinatarios, canales, si se apaga, texto fijo) y la tabla «Textos
  de avisos» (`pago_fallido`: «No pudimos cobrar el plan {plan} de {empresa}: {motivo}. …»; `operador_pago_manual` es el
  único evento a `operadores`). **RF-27**: los de cobro no se apagan. **RF-28** (§1.7): `cobros` es diaria.
- **Pedido** (`issue.md`, cuerpo de smorales-ia): punto 4 (línea 22: devolución o contracargo del cobro vigente →
  `pago_pendiente` con aviso al admin y a los operadores; la cancelación hecha por el cliente dentro de Mercado Pago se
  aplica como `suscripcion_cancelada`), punto 5 (línea 23: `cobros` también sincroniza las suspendidas por impago con
  proveedor externo), punto 6 (línea 24: un rechazo más antiguo que el último pago aprobado no cambia el estado) y la nota
  de la línea 34 (`fetch` simulado, batería de RF-18 ampliada, `POR_CONFIRMAR_MP`, `payment.status`, sin dependencias
  nuevas, solo backend).
- **Respuestas** (`issue.md` §Respuestas, 22-dic-2026, aprobadas al quitar `revision-responsable` del PR #69):
  - RF-23 · P1 (línea 45): evento `operador_pago_devuelto` a operadores, solo correo, no apagable; asunto «Pago
    devuelto»; cuerpo «El pago de {monto} de {empresa} fue devuelto o desconocido. La cuenta quedó con el pago
    pendiente. Revísala en la consola: {enlace}.». Como en RF-18 · P1 (línea 41), va a la tabla de textos del código; la
    fila de la Spec la agrega después una sesión aparte.
  - RF-23 · P2 (línea 46): `{motivo}` = «el pago fue devuelto o desconocido».
  - RF-23 · P3 (línea 47): `sincronizar` recupera la cancelación de la suscripción pagada si basta leer el estado que ya
    consulta; se aplica una sola vez como `suscripcion_cancelada`.
  - RF-23 · P4 (línea 48): se acepta el S3 anterior: acceso hasta `periodoFin`, igual que cancelar en la app (RF-24).
  - RF-24 · P1 (línea 49): la cancelación del cliente en la pasarela y la de un intento abandonado quedan en esta spec;
    la de un intento abandonado se registra y no cambia la cuenta.
- **Respuestas del issue #22 que siguen vigentes:** RF-23 · P5 (`suscripcion_cancelada` en mora no cambia estado ni
  motivo), RF-18 · P3 (`cuenta_reactivada` al salir de `impago` o `cancelacion`), RF-24 · P4 (motivo «plan cancelado»). La
  de RF-23 · P4 («nunca de una suspendida») queda reemplazada por el punto 5, solo para `suspendida (impago)`.
- **RO-99** (`docs/brain/reglas/tests.md`): las pruebas viejas que fijan la lista de eventos de aviso, el rechazo sin
  `fecha` o «E no se sincroniza» se listan en §4 y se actualizan. **RO-86** (datos inventados). **ADR-034** (`cobro`,
  `plataforma` y `avisos` de riesgo alto) · **ADR-002** (todo en el núcleo) · **ADR-010** (dato ausente sale `______`).
- **Specs hermanas leídas** (de la fase specs, antes de rehacerlas con las respuestas): `01-spec-RF-18.md` crea
  `Suscripcion.suscripcionExterna` (la suscripción pagada) y `suscripcionExterna` en `pago_confirmado`;
  `01-spec-RF-24.md` deja a esta (NO, líneas 71-74, y su P1) los puntos 4, 5 y 6; `01-spec-RF-28.md` crea
  `santiagoDay(at)` en `capabase_core/src/util/chile.ts`; `01-spec-INT-1.md` §6 marca el choque entre RF-24 · C2
  (`cerrarCancelacion` con el id guardado hace 1 sola llamada) y la C13 anterior de esta spec (consultar antes del `PUT`):
  esta versión lo resuelve sin llamar al proveedor (S5). Grep `→ #63` en las demás specs: nada más que deban a esta.
- **Código medido (FA-48), 22-dic-2026:**
  - `cobro/aplicar.ts:62` aplica todo `pago_rechazado` con `moraPorRechazo` sin mirar fechas; `suscripcion_cancelada` solo
    se registra (`aplicar.ts:18`).
  - `cobro/proveedor.ts:28-31`: `pago_rechazado` no trae `fecha` ni `monto`; `suscripcion_cancelada` no dice qué
    suscripción.
  - `cobro/mercadopago.ts:147-163` solo reconoce `payment.status` `approved` y `rejected`; `:166-170` arma
    `suscripcion_cancelada` sin el id; `sincronizar` (`:234-243`) ya recibe el `status` de cada preaprobación en la
    búsqueda y no lo usa.
  - `cobro/morosidad.ts:119` (`seSincroniza`) excluye toda `suspendida`.
  - `cobro/cambios.ts:111-114`: `cerrarCancelacionVencida` llama siempre a `proveedor.cerrarCancelacion` (Mercado Pago:
    `PUT status canceled`) y, si lanza, la cuenta no se cierra: una suscripción ya cancelada por el cliente dejaría la
    cuenta sin cerrar.
  - `avisos/catalogo.ts:57` y `avisos/textos.ts:85`: 17 eventos, `operador_pago_manual` el único a `operadores`;
    `avisos/preferencias.ts:20` ya deja fuera de las preferencias a los de `operadores`. Las pruebas
    `avisos-catalogo.test.ts:19-39,68`, `avisos-textos.test.ts:35-53,59-122`, `avisos-preferencias.test.ts:223` e
    `integracion-cuentas.test.ts:428,436` fijan la lista y los conteos.
- Adjuntos: ninguno.

## 3. Alcance
**SÍ**
- **Mora falsa** (`issue.md:24`): `pago_rechazado` trae `fecha?: string` (`AAAA-MM-DD`, día del cobro en America/Santiago).
  Si la empresa tiene algún cobro `pagado` cuyo día (los 10 primeros caracteres de `Cobro.fecha`) es posterior a esa
  `fecha`, el rechazo queda en `eventos_cobro` y no cambia la suscripción ni emite avisos. Sin `fecha`, sin cobros
  pagados, o con una `fecha` del mismo día o posterior al último pago, se aplica como hoy (S1).
- **Rechazo de Mercado Pago con fecha:** el `pago_rechazado` de una cuota lleva `fecha` = el día en America/Santiago
  (`santiagoDay` de `util/chile.ts`, bloque 1) de su primera fecha válida (`debit_date`, si no `date_created`); sin fecha
  válida, sale sin `fecha`.
- **Devolución o contracargo** (`issue.md:22`): una cuota cuyo `payment.status` es `refunded` o `charged_back` (los dos en
  `POR_CONFIRMAR_MP`, por confirmar) produce, por notificación y por `sincronizar`, `pago_rechazado` con `idExterno`
  `<id de la cuota>:devuelto`, `devuelto: true`, `motivo` «el pago fue devuelto o desconocido», su `fecha` y `monto` (su
  `transaction_amount` en texto canónico; si no se puede leer, sin `monto`). Ese literal vive en un solo archivo de
  `capabase_core/src`.
- **Efecto de la devolución** (punto único): la regla de la mora falsa deja pasar solo la del cobro vigente; la cuenta
  entra en mora con `motivoMora` y `{motivo}` del `pago_fallido` del día 0 = «el pago fue devuelto o desconocido»
  (aunque el evento traiga otro `motivo`) y, solo si la cuenta entró en mora por ese evento, sale
  `operador_pago_devuelto` a los operadores activos con `{monto}` = «$» + el monto con separador de miles (como
  `pago_recibido`; sin `monto`, `______`), `{empresa}` y `{enlace}` = `CAPABASE_APP_URL` + `/plataforma` (S2).
- **Evento `operador_pago_devuelto`** en `TEXTOS_AVISOS` y `catalogoAvisos`: `operadores`, solo correo, `apagable: false`,
  con el asunto y el cuerpo de la respuesta RF-23 · P1. No sale en las preferencias de nadie (`preferencias.ts:20`, igual).
- **Batería de contrato** (`issue.md:34`): el caso «rechazo produce pago_rechazado» exige además que la notificación de
  una devolución (`notificaciones.devolucion` del arnés) produzca un `pago_rechazado` con `devuelto: true`. Mismos seis
  casos, mismos nombres (RF-18 · C12 y RF-24 · C8 cuentan seis). Mercado Pago y el ensayo de `cobro-contrato.test.ts` lo
  pasan.
- **Cancelación hecha por el cliente en la pasarela** (`issue.md:22`): `suscripcion_cancelada` trae `suscripcionExterna?:
  string` (Mercado Pago: el `id` de la preaprobación). Si coincide con `Suscripcion.suscripcionExterna` (la pagada,
  `01-spec-RF-18.md`), en un solo `update` queda `suscripcionExternaCancelada` = ese id, en cualquier estado; y si la
  cuenta está `activa` sin `cancelarAlFinal`, además `cancelarAlFinal: true` con el mismo `periodoFin`. Nada más cambia
  (estado, plan, período, mora y motivo: RF-23 · P5 de #22) y no salen avisos. Si no coincide (otra suscripción, un intento
  abandonado), si la cuenta no tiene suscripción pagada guardada o si el evento no trae `suscripcionExterna`, solo queda en
  `eventos_cobro` (S3).
- **Cierre de una cancelación ya cancelada en el proveedor:** la tarea `cobros` no llama a `cerrarCancelacion` del
  proveedor si `suscripcionExternaCancelada` es igual a `suscripcionExterna`; la cuenta se cierra igual
  (`suspendida (cancelacion)` y `cuenta_suspendida` «plan cancelado»). Si no son iguales, como hoy.
- **`sincronizar` recupera la cancelación** (respuesta P3): el `sincronizar` de Mercado Pago devuelve
  `suscripcion_cancelada` (`idExterno` `<id>:cancelada`, `suscripcionExterna`) para la preaprobación de la búsqueda cuyo
  `id` es `sus.suscripcionExterna` y cuyo `status` es `cancelled`; ninguna para otra preaprobación, ni sin
  `suscripcionExterna`. Con la misma clave que la notificación, se aplica una sola vez.
- **Suspendida con pago** (`issue.md:23`): con el proveedor elegido distinto de `manual`, la tarea `cobros` también llama a
  `sincronizar` de las cuentas `suspendida (impago)` y aplica lo que devuelve; un `pago_confirmado` las reactiva con su
  `cuenta_reactivada`. Las suspendidas por `operador`, `cancelacion` o `fin_prueba` siguen sin sincronizarse.

**NO**
- Guardar `Suscripcion.suscripcionExterna` al aplicar un pago y el plan que activa (→ #63 RF-18, bloque 2 · Spec §1.6
  RF-18 · `issue.md:19`); que cambiar, cancelar y reanudar actúen sobre ese id (→ #63 RF-24, bloque 3 · Spec §1.6 RF-24
  · `issue.md:21`). Aquí solo se lee para decidir si una cancelación es la de la suscripción pagada.
- Anular la suscripción anterior al volver a contratar (→ #63 RF-21, bloque 2 · Spec §1.6 RF-21 · `issue.md:20` y
  respuesta RF-21 · P1). Ver §6, coordinación.
- Crear `santiagoDay` en `util/chile.ts` (→ #63 RF-28, bloque 1 · Spec §1.7 · `issue.md:26`): aquí se usa.
- El evento `operador_pago_sin_plan` (→ #63 RF-18, bloque 2 · respuesta RF-18 · P1).
- Agregar la fila de `operador_pago_devuelto` a la tabla de la Spec (`docs/_md/`): la agrega una sesión aparte (respuesta
  RF-18 · P1, línea 41).
- Marcar como `anulado` el cobro devuelto en el historial (RF-22), los avisos de los días 3 y 7, la gracia, la mora
  manual, `POST account/resume` sobre una suscripción ya cancelada en el proveedor (P1) y la consola: no cambian.
- Rutas del handler (`capabase_core/src/api/**`), el SDK, las etiquetas de avisos de `capa_estructura_sass/` (los de
  `operadores` no salen en preferencias), pantallas y dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/proveedor.ts` | modificar | `pago_rechazado` con `fecha?`, `devuelto?: true` y `monto?`; `suscripcion_cancelada` con `suscripcionExterna?` |
| `capabase_core/src/cobro/mercadopago.ts` | modificar | `fecha` del rechazo; `refunded` y `charged_back` → devolución (en `POR_CONFIRMAR_MP`); `suscripcionExterna` en la cancelación; `sincronizar` con la cancelación de la suscripción pagada |
| `capabase_core/src/cobro/aplicar.ts` | modificar | pasa `fecha` y `devuelto`; motivo y `operador_pago_devuelto` de la devolución; efecto de `suscripcion_cancelada` |
| `capabase_core/src/cobro/morosidad.ts` | modificar | regla de la mora falsa en `moraPorRechazo`; `seSincroniza` suma `suspendida (impago)` |
| `capabase_core/src/cobro/cambios.ts` | modificar | `cerrarCancelacionVencida` sin llamar al proveedor si la suscripción pagada ya está cancelada en él |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | método que marca la cancelación del proveedor en un solo `update` (reglas de §3) |
| `capabase_core/src/types.ts` | modificar | `Suscripcion.suscripcionExternaCancelada?: string` |
| `capabase_core/src/avisos/textos.ts` | modificar | `operador_pago_devuelto` (asunto y cuerpo de la respuesta RF-23 · P1) |
| `capabase_core/src/avisos/catalogo.ts` | modificar | `operador_pago_devuelto`: `operadores`, solo correo, `apagable: false` |
| `capabase_core/src/cobro/contrato.test-kit.ts` | modificar | `notificaciones.devolucion` en `ArnesContrato`; el caso «rechazo produce pago_rechazado» la exige |
| `capabase_core/test/cobro-contrato.test.ts` | modificar | arnés de ensayo con `notificaciones.devolucion`; variante con el defecto de C9 (RO-99) |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | la prueba de las líneas 591-598 espera la `fecha` del rechazo; el arnés de contrato trae `notificaciones.devolucion` (RO-99) |
| `capabase_core/test/cobro-morosidad.test.ts` | modificar | «C16 · cobros sincroniza…» espera una llamada con E (`suspendida (impago)`), no cero (RO-99) |
| `capabase_core/test/avisos-catalogo.test.ts` | modificar | `EVENTOS`, `SOLO_CORREO` y el destinatario `operadores` con `operador_pago_devuelto`; C8 de esta spec (RO-99) |
| `capabase_core/test/avisos-textos.test.ts` | modificar | `EVENTOS` y `ESPERADO` con `operador_pago_devuelto` (RO-99) |
| `capabase_core/test/avisos-preferencias.test.ts` | modificar | el conteo de la línea 223 suma `operador_pago_devuelto` (RO-99) |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | los conteos de las líneas 428 y 436 suman `operador_pago_devuelto` (RO-99) |
| `capabase_core/test/cobro-morosidad-cierre.test.ts` | crear | C1–C3, C5–C7, C11–C14, C17, C18 (store en memoria, reloj fijo, proveedor simulado `ensayo`, correo simulado, sin red) |
| `capabase_core/test/cobro-mercadopago-cierre.test.ts` | crear | C4, C10, C15 y C16 (`fetch` simulado) |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo); gana sobre las pruebas
co-ubicadas de `spec-factory` y se reporta.

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 63`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes (inventados, RO-86): empresa A «Empresa Prueba» con una admin (`admin@prueba.test`) y un
miembro no admin; empresa B «Otra Empresa»; dos operadores creados con `entrarComoOperador`
(`capabase_core/test/ayudantes/operador.ts`): `op1@ejemplo.test` activo y `op2@ejemplo.test` con `activo: false`; plan
`inicial` «Inicial» con precio `49000`; `CAPABASE_APP_URL=https://app.prueba.test`; sin `CAPABASE_DIAS_GRACIA`; reloj fijo
en `2026-12-15T12:00:00.000Z` salvo donde se dice. «Aplicar» = `app.cobro.aplicar("ensayo", [evento])` con un motor cuyo
proveedor elegido es un simulado `id: "ensayo"` con espías en `sincronizar` y `cerrarCancelacion`. «Cobro pagado de A del
día D» = un registro de `cobros` de A (`store.paraEmpresa(A)`) con `estado: "pagado"`, `proveedor: "ensayo"`, `monto:
"49000"`, `fecha: D`. «Avisos de A» = la colección `avisos` de A. «Rechazo(id, fecha)» = `{ tipo: "pago_rechazado", orgId:
A, idExterno: id, motivo: "Tarjeta rechazada de prueba", fecha }`. «Devolución(id, fecha)» = `{ tipo: "pago_rechazado",
orgId: A, idExterno: id, motivo: "Mercado Pago rechazó el cobro", fecha, devuelto: true, monto: "49000" }`.
«Cancelación(s)» = `{ tipo: "suscripcion_cancelada", orgId: A, idExterno: "<s>:cancelada", suscripcionExterna: s }`.

*Mora falsa*
- **C1** · Dado A `activa` sin `morosaDesde` y con un cobro pagado del día `"2026-12-10"` · Cuando se aplica
  Rechazo(`"cuota-1:rechazado"`, `"2026-11-10"`) · Entonces `aplicar` devuelve 1, `eventos_cobro` tiene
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

*Devoluciones*
- **C4** · Dado el adaptador de Mercado Pago con `fetch` simulado, `GET /preapproval/pre-1` que responde `{ id: "pre-1",
  status: "authorized", external_reference: "org_prueba" }` y la búsqueda de cobros de `pre-1` con tres cuotas
  (`preapproval_id: "pre-1"`, `status: "processed"`, `transaction_amount: 49000`, `debit_date:
  "2026-12-10T11:00:00.000-03:00"`): `C-7` con `payment.status: "rejected"`, `C-5` con `"refunded"` y `C-6` con
  `"charged_back"` · Cuando se llama `sincronizar` y, aparte, `procesarNotificacion` con una notificación firmada de `C-5`
  (tópico `subscription_authorized_payment`) · Entonces `sincronizar` devuelve exactamente, en algún orden, `{ tipo:
  "pago_rechazado", orgId: "org_prueba", idExterno: "C-7:rechazado", motivo: "Mercado Pago rechazó el cobro", fecha:
  "2026-12-10" }`, `{ tipo: "pago_rechazado", orgId: "org_prueba", idExterno: "C-5:devuelto", motivo: "el pago fue devuelto o
  desconocido", fecha: "2026-12-10", devuelto: true, monto: "49000" }` y el mismo con `"C-6:devuelto"`; la notificación
  devuelve una lista igual (`toEqual`) a la que contiene solo el de `C-5`; y `JSON.stringify(POR_CONFIRMAR_MP)` contiene
  `"refunded"` y `"charged_back"`
  · **Respuesta:** issue.md §Respuestas RF-23 · P2
  · **Verifica:** `capabase_core/test/cobro-mercadopago-cierre.test.ts` › «C4 · rechazo, devolución y contracargo con su fecha»
- **C5** · Dado A `activa` con un cobro pagado del día `"2026-12-10"` (`idExterno: "cuota-9"`) · Cuando se aplica dos veces
  Devolución(`"cuota-9:devuelto"`, `"2026-12-10"`) · Entonces la primera devuelve 1 y la segunda 0; A queda
  `pago_pendiente` con `morosaDesde: "2026-12-15T12:00:00.000Z"` y `motivoMora` «el pago fue devuelto o desconocido»; los
  avisos de A tienen exactamente 2 `pago_fallido` cuyo cuerpo contiene «No pudimos cobrar el plan Inicial de Empresa
  Prueba: el pago fue devuelto o desconocido.»; los avisos de B no cambian
  · **Respuesta:** issue.md §Respuestas RF-23 · P2
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C5 · la devolución del cobro vigente abre la mora con su motivo»
- **C6** · Dado lo mismo que C5 y, en otro caso, lo mismo con la Devolución sin `monto` · Cuando se aplica dos veces la
  Devolución(`"cuota-9:devuelto"`, `"2026-12-10"`) · Entonces en el primer caso los avisos de A tienen exactamente 1
  `operador_pago_devuelto`, con `canal: "correo"`, el `operadorId` de `op1@ejemplo.test`, asunto «Pago devuelto» y cuerpo
  igual a «El pago de $49.000 de Empresa Prueba fue devuelto o desconocido. La cuenta quedó con el pago pendiente. Revísala
  en la consola: https://app.prueba.test/plataforma.»; ninguno lleva el `operadorId` de `op2@ejemplo.test`; el correo
  simulado recibió exactamente 1 mensaje a `op1@ejemplo.test` con asunto «Pago devuelto» y ninguno a `op2@ejemplo.test`; en
  el segundo caso el cuerpo empieza con «El pago de ______ de Empresa Prueba fue devuelto o desconocido.»
  · **Respuesta:** issue.md §Respuestas RF-23 · P1
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C6 · la devolución que abre la mora avisa a los operadores activos»
- **C7** · Dado tres casos: A `activa` con dos cobros pagados, del día `"2026-11-10"` (`idExterno: "cuota-8"`) y del día
  `"2026-12-10"` (`idExterno: "cuota-9"`); A `activa` con un cobro pagado del día `"2026-12-10"`; y A `pago_pendiente`
  con `morosaDesde: "2026-12-12T12:00:00.000Z"` y `motivoMora` «Tarjeta rechazada de prueba» · Cuando se aplica
  Devolución(`"cuota-8:devuelto"`, `"2026-11-10"`) en el primero, Rechazo(`"cuota-10:rechazado"`, `"2026-12-14"`) en el
  segundo y Devolución(`"cuota-9:devuelto"`, `"2026-12-10"`) en el tercero · Entonces en el primero A sigue `activa` sin
  `morosaDesde`; en el tercero A sigue con `morosaDesde: "2026-12-12T12:00:00.000Z"` y `motivoMora` «Tarjeta rechazada de
  prueba»; en el primero y el tercero no se agrega ningún `pago_fallido`; y en los tres los avisos de A no tienen ningún
  `operador_pago_devuelto`
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C7 · sin entrar en mora por una devolución no se avisa a los operadores»
- **C8** · Dado el catálogo del núcleo · Cuando se leen `catalogoAvisos.operador_pago_devuelto` y
  `TEXTOS_AVISOS.operador_pago_devuelto`, y la admin de A hace `GET /api/notifications/preferences` · Entonces el primero
  es igual (`toEqual`) a `{ destinatarios: "operadores", canales: ["correo"], apagable: false, asunto: "Pago devuelto",
  cuerpo: "El pago de {monto} de {empresa} fue devuelto o desconocido. La cuenta quedó con el pago pendiente. Revísala en
  la consola: {enlace}." }`, el segundo trae ese mismo asunto y cuerpo, y la respuesta es 200 sin ningún `items[].evento`
  igual a `operador_pago_devuelto`
  · **Respuesta:** issue.md §Respuestas RF-23 · P1
  · **Verifica:** `capabase_core/test/avisos-catalogo.test.ts` › «RF-23 · C8 · operador_pago_devuelto va a operadores, solo por correo y no se apaga»
- **C9** · Dado la batería de contrato · Cuando se arma con el arnés de `cobro-contrato.test.ts` y con el de Mercado Pago,
  y con una variante del adaptador de ensayo cuya notificación de devolución devuelve `[]` · Entonces `casosContrato`
  devuelve seis casos con los nombres de hoy; los dos adaptadores los pasan; y la variante hace rechazar solo «rechazo
  produce pago_rechazado», con un mensaje que contiene «devolución»
  · **Verifica:** `capabase_core/test/cobro-contrato.test.ts` › «RF-23 · C9 · la batería exige la devolución» y
  `pnpm --filter @capabase/core exec vitest run test/cobro-contrato.test.ts test/cobro-mercadopago.test.ts` termina con código 0

*Cancelación en la pasarela*
- **C10** · Dado el adaptador de Mercado Pago con `fetch` simulado y una notificación con firma válida, tópico
  `subscription_preapproval` y `data.id=pre-1`, cuyo `GET /preapproval/pre-1` responde `{ id: "pre-1", status:
  "cancelled", external_reference: "org_prueba" }` · Cuando se llama `procesarNotificacion` · Entonces devuelve
  `[{ tipo: "suscripcion_cancelada", orgId: "org_prueba", idExterno: "pre-1:cancelada", suscripcionExterna: "pre-1" }]`
  · **Verifica:** `capabase_core/test/cobro-mercadopago-cierre.test.ts` › «C10 · la cancelación dice qué suscripción se canceló»
- **C11** · Dado A `activa`, `proveedor: "ensayo"`, `suscripcionExterna: "pre-1"`, sin `cancelarAlFinal` y `periodoFin:
  "2027-01-10T12:00:00.000Z"` · Cuando se aplica Cancelación(`"pre-1"`) y después se corre la tarea `cobros` con `ahora =
  2027-01-10T12:00:00.000Z` · Entonces tras el evento A sigue `activa` con `cancelarAlFinal: true`,
  `suscripcionExternaCancelada: "pre-1"`, `periodoFin: "2027-01-10T12:00:00.000Z"` y sin avisos nuevos; tras la tarea A
  queda `suspendida` con `suspendidaPor: "cancelacion"`, los avisos de A tienen exactamente 2 `cuenta_suspendida` cuyo
  cuerpo contiene «quedó suspendida (plan cancelado)» y el espía `cerrarCancelacion` no se llamó
  · **Respuesta:** issue.md §Respuestas RF-23 · P4
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C11 · la cancelación del cliente en la pasarela corta el plan al fin del período»
- **C12** · Dado A `activa`, sin `cancelarAlFinal`, en cuatro casos: con `suscripcionExterna: "pre-1"` (tres casos) y sin
  `suscripcionExterna` (el cuarto) · Cuando se aplica Cancelación(`"pre-abandonada"`) (un intento que A pidió y no pagó)
  en el primero, Cancelación(`"pre-0"`) en el segundo, `{ tipo: "suscripcion_cancelada", orgId: A, idExterno:
  "pre-9:cancelada" }` (sin `suscripcionExterna`) en el tercero y Cancelación(`"pre-1"`) en el cuarto · Entonces en los
  cuatro `aplicar` devuelve 1, el evento queda en `eventos_cobro`, la suscripción de A es igual (`toEqual`) a la de antes
  y no se agrega ningún aviso
  · **Respuesta:** issue.md §Respuestas RF-24 · P1
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C12 · la cancelación de un intento abandonado u otra suscripción no toca la cuenta»
- **C13** · Dado cinco casos de A con `suscripcionExterna: "pre-1"`: (a) `prueba` con `planProximo: "inicial"`; (b)
  `suspendida (cancelacion)`; (c) `suspendida (impago)`; (d) `pago_pendiente` con `morosaDesde:
  "2026-12-10T12:00:00.000Z"` y `motivoMora` «Tarjeta rechazada de prueba»; (e) `activa` con `cancelarAlFinal: true` ·
  Cuando en cada uno se aplica Cancelación(`"pre-1"`) · Entonces en los cinco la suscripción de A es igual (`toEqual`) a la
  de antes más `suscripcionExternaCancelada: "pre-1"` (mismo `estado`, `suspendidaPor`, `morosaDesde`, `motivoMora`,
  `cancelarAlFinal` y `periodoFin`) y no se agrega ningún aviso
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C13 · la cancelación no cambia el estado de una cuenta en prueba, suspendida, en mora o ya cancelada»
- **C14** · Dado A `activa`, `proveedor: "ensayo"`, `suscripcionExterna: "pre-1"`, `cancelarAlFinal: true` y `periodoFin:
  "2027-01-10T12:00:00.000Z"`, en tres casos: sin `suscripcionExternaCancelada`; con `suscripcionExternaCancelada:
  "pre-0"`; y con `suscripcionExternaCancelada: "pre-1"` · Cuando se corre la tarea `cobros` con `ahora =
  2027-01-10T12:00:00.000Z` · Entonces en los tres A queda `suspendida (cancelacion)` con 2 `cuenta_suspendida`; el espía
  `cerrarCancelacion` se llamó exactamente 1 vez en el primero, 1 en el segundo y 0 en el tercero
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C14 · el cierre no llama al proveedor si la suscripción pagada ya está cancelada»
- **C15** · Dado un motor con el adaptador de Mercado Pago (`fetch` simulado que anota cada llamada) y A `activa`,
  `proveedor: "mercadopago"`, `suscripcionExterna: "pre-1"`, `suscripcionExternaCancelada: "pre-1"`, `cancelarAlFinal:
  true` y `periodoFin: "2027-01-10T12:00:00.000Z"` · Cuando se corre la tarea `cobros` con `ahora =
  2027-01-10T12:00:00.000Z` · Entonces A queda `suspendida (cancelacion)`, los avisos de A tienen exactamente 2
  `cuenta_suspendida`, el `fetch` simulado no recibió ninguna llamada y el resumen trae `cerradas: 1` y `errores: 0`
  · **Verifica:** `capabase_core/test/cobro-mercadopago-cierre.test.ts` › «C15 · la tarea cierra la cuenta cuya suscripción ya canceló el cliente»
- **C16** · Dado el adaptador de Mercado Pago con `fetch` simulado cuya búsqueda `GET
  /preapproval/search?external_reference=org_prueba` responde `pre-1` y `pre-abandonada`, las dos con `status:
  "cancelled"` y `external_reference: "org_prueba"`, y búsquedas de cobros vacías · Cuando se llama `sincronizar` con la
  suscripción de `org_prueba` con `suscripcionExterna: "pre-1"`; con la misma búsqueda pero `pre-1` en `status:
  "authorized"`; y con la primera búsqueda y una suscripción sin `suscripcionExterna` · Entonces el primero devuelve
  exactamente `[{ tipo: "suscripcion_cancelada", orgId: "org_prueba", idExterno: "pre-1:cancelada", suscripcionExterna:
  "pre-1" }]` y los otros dos devuelven `[]`
  · **Respuesta:** issue.md §Respuestas RF-23 · P3
  · **Verifica:** `capabase_core/test/cobro-mercadopago-cierre.test.ts` › «C16 · sincronizar recupera la cancelación de la suscripción pagada»
- **C17** · Dado A `activa`, `proveedor: "ensayo"`, `suscripcionExterna: "pre-1"`, sin `cancelarAlFinal`, `periodoFin:
  "2027-01-10T12:00:00.000Z"`, y el `sincronizar` simulado que devuelve Cancelación(`"pre-1"`) · Cuando se aplica
  Cancelación(`"pre-1"`) y después se corre dos veces la tarea `cobros` con `ahora = 2026-12-16T12:00:00.000Z` ·
  Entonces `sincronizar` se llamó 2 veces, `eventos_cobro` tiene exactamente un registro `"ensayo:pre-1:cancelada"`, la
  suscripción de A tras las dos corridas es igual (`toEqual`) a la de después del evento y no hay avisos nuevos
  · **Respuesta:** issue.md §Respuestas RF-23 · P3
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C17 · la cancelación se aplica una sola vez aunque la traigan la notificación y la tarea»

*Suspendida con pago*
- **C18** · Dado un motor con `ensayo` y cuatro empresas con `proveedor: "ensayo"`: E `suspendida (impago)` con
  `morosaDesde` (su `sincronizar` devuelve el `pago_confirmado` `{ orgId: E, idExterno: "pago-40", monto: "49000",
  moneda: "CLP", fecha: "2026-12-09", periodo: "2026-12" }`), O `suspendida (operador)`, K `suspendida (cancelacion)` y P
  `suspendida (fin_prueba)`; y en otro caso las mismas con el proveedor elegido `manual` · Cuando se corre la tarea
  `cobros` con `ahora = 2026-12-10T12:00:00.000Z` · Entonces con `ensayo` `sincronizar` se llamó exactamente una vez con la
  suscripción de E y ninguna con la de O, K ni P; E queda `activa` sin `suspendidaPor` ni `morosaDesde` y sus avisos
  tienen exactamente 2 `cuenta_reactivada` con asunto «Tu cuenta está activa»; O, K y P no cambian; con `manual` el espía
  de `sincronizar` no se llamó y E sigue `suspendida (impago)`
  · **Verifica:** `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C18 · cobros sincroniza las suspendidas por impago»

*Suite*
- **C19** · Dado el bloque 3 construido (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`,
  FA-138) · Cuando se corren desde la raíz `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck`
  y `pnpm --filter capausuario_nicho_juridico test`, y `grep -rl "el pago fue devuelto o desconocido" capabase_core/src` ·
  Entonces los tres comandos terminan con código 0 (con las pruebas viejas de §4 actualizadas y ninguna otra tocada) y el
  `grep` imprime exactamente una línea
  · **Verifica:** esos comandos, su código de salida y la salida del `grep`; diff de las pruebas viejas para el auditor:
  `git diff origin/dev...HEAD -- 'capabase_core/test/avisos-*.test.ts' 'capabase_core/test/integracion-cuentas.test.ts' 'capabase_core/test/cobro-morosidad.test.ts' ':(exclude).fabrica'`

Comando del bloque: `pnpm --filter @capabase/core exec vitest run test/cobro-morosidad-cierre.test.ts
test/cobro-mercadopago-cierre.test.ts test/cobro-contrato.test.ts test/cobro-mercadopago.test.ts test/cobro-morosidad.test.ts
test/avisos-catalogo.test.ts test/avisos-textos.test.ts test/avisos-preferencias.test.ts test/integracion-cuentas.test.ts`.

No hay pantalla ni mutación desde la interfaz (`issue.md:34`): la Regla D y los mensajes de pantalla no aplican. El camino
de error del proveedor (`sincronizar` que lanza: la tarea sigue con las demás empresas y lo anota en `console.error`) ya lo
fija «C16 · cobros sincroniza…» de `cobro-morosidad.test.ts` y no cambia; el de `cerrarCancelacion` que lanza (la cuenta
queda igual, sin aviso) lo fijan las pruebas de #22 en `cobro-cambios.test.ts` y no cambia.

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en `suscripciones` (mora, `cancelarAlFinal`, `suscripcionExternaCancelada`, reactivación),
  `eventos_cobro` y `avisos`, y envía correos a admins y operadores (un correo enviado no se deshace). Un error deja en mora
  a una empresa que pagó, activa a una que no pagó, o deja de llamar a Mercado Pago al cerrar (C14 fija que solo se omite
  con la cancelación del proveedor registrada para esa misma suscripción; un `PUT canceled` que no se hace deja a Mercado
  Pago cobrando). Cada cambio de estado va en un `update` de `plataforma/suscripciones.ts`. Las pruebas usan reloj fijo,
  datos inventados, correo simulado y `fetch` simulado; nunca la base, el correo ni Mercado Pago reales. Nada se borra
  (RN-02).
- **Riesgo de seguridad:** sin rutas nuevas; la notificación sigue exigiendo firma válida antes de consultar (RF-21). El
  `motivo` y los textos de los avisos son literales fijos, nunca un texto del proveedor. El aviso a operadores guarda su
  id, no su correo (`avisos.ts:216`).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/cobro/**`, `capabase_core/src/plataforma/**` y
  `capabase_core/src/avisos/**` (`riesgo.reglas_proyecto` de `factory.config.json`, líneas 182, 188 y 206; ADR-034). Nada de
  `.claude/`, `.github/` ni `*.check.mjs`. Sin auto-merge.
- **Coordinación con las hermanas (técnica):** (1) `01-spec-INT-1.md` C2 y C8 esperan hoy `motivoMora` y el `pago_fallido`
  de una devolución con «Mercado Pago rechazó el cobro»: con la respuesta RF-23 · P2 pasan a «el pago fue devuelto o
  desconocido» al rehacerse INT-1. (2) RF-21, con su respuesta P1, anula la suscripción pagada al volver a contratar desde
  `suspendida (impago)`: si esa suscripción ya está cancelada en el proveedor (`suscripcionExternaCancelada` igual a
  `suscripcionExterna`, que esta spec deja en cualquier estado, C13 (c)), un `PUT canceled` puede fallar; el campo queda
  para que RF-21 o INT-1 lo usen. (3) RF-18 y RF-24 tocan los mismos `types.ts`, `proveedor.ts`, `aplicar.ts`,
  `mercadopago.ts`, `suscripciones.ts` y la batería, y RF-18 agrega `operador_pago_sin_plan` a los mismos `textos.ts`,
  `catalogo.ts` y pruebas de avisos: el bloque 3 se construye sobre lo que deja el bloque 2 (los conteos suben en 1 sobre
  lo que él deje).
- **S1** · La comparación de la mora falsa es por día (`AAAA-MM-DD`), estricta: un rechazo del mismo día que el último
  pago cuenta (C2). Fuente: `issue.md:24` («más antiguo»), `Cobro.fecha` (`types.ts`) y la `fecha` de `pago_confirmado`
  (`proveedor.ts:29`), que ya es un día.
- **S2** · El aviso a los operadores sale solo cuando la devolución deja la cuenta en `pago_pendiente`: su cuerpo dice
  «La cuenta quedó con el pago pendiente» (respuesta RF-23 · P1) y `issue.md:22` lo ata a ese paso. `{enlace}` = la
  consola, como `operador_pago_manual` (`cobro/contratar.ts:52`, `enlaceApp("/plataforma")`); su clave de aviso es el
  registro del evento, así sale una vez por devolución.
- **S3** · La devolución se normaliza como `pago_rechazado` con `devuelto: true` (RF-18 solo tiene tres eventos; «rechazo →
  `pago_pendiente` y aviso» es el efecto que pide `issue.md:22`).
- **S4** · `suscripcionExterna` (la suscripción pagada) la crea y la guarda `01-spec-RF-18.md` (bloque 2); si al construir el
  bloque 3 tiene otro nombre, se usa ese y los criterios se leen con él (como `01-spec-RF-24.md` S1).
- **S5** · `suscripcionExternaCancelada` es un dato técnico del núcleo para cerrar sin llamar al proveedor (C14, C15): la
  Spec no nombra dónde se guarda; sin él, el cierre de RF-24 sobre una suscripción ya cancelada falla cada día
  (`cambios.ts:111-114`). Resuelve el choque de `01-spec-INT-1.md` §6 sin cambiar el conteo de RF-24 · C2.
- **S6** · Mercado Pago informa la devolución en `payment.status` de la cuota (`refunded`, `charged_back`): no está
  confirmado en vivo; por eso va en `POR_CONFIRMAR_MP` (RF-21; `issue.md:34`).
- **S7** · «Con proveedor externo» (`issue.md:23`) = el proveedor elegido no es `manual`, la condición que ya usa la tarea
  `cobros` (`morosidad.ts:199`).

## 7. Preguntas abiertas
- P1 · Con la cuenta `activa` y `cancelarAlFinal` puesto por una cancelación hecha en Mercado Pago, `POST account/resume`
  llama hoy a `reanudar` del proveedor (`PUT status authorized`) sobre una suscripción cancelada: ¿se rechaza antes con un
  409 propio («vuelve a contratar», RF-23) o queda como hoy (si Mercado Pago lo rechaza, 500 genérico sin cambios)? ·
  **Bloquea:** no (queda como hoy; `cobro/cambios.ts:99-103` no se toca) · **Se resuelve con:** Spec §1.6 RF-23 y RF-24,
  respuesta de smorales-ia.

## 8. Fuera de la Spec
- El evento `operador_pago_devuelto` y su texto: la Spec (RF-29, RF-30) no lo tiene; entra por la respuesta RF-23 · P1, que
  manda agregarlo al código y dejar la fila de la Spec a una sesión aparte. Hasta entonces el código tiene un evento más
  que la tabla de RF-30.
- Devolución y contracargo como causa de mora: RF-18 y RF-23 no los nombran; entran por `issue.md:22` y las respuestas
  RF-23 · P1 y P2, como `pago_rechazado` con `devuelto: true` (S3).
- `suscripcionExternaCancelada` (S5) y `sincronizar` trayendo la cancelación (respuesta P3): datos y lecturas técnicas que
  la Spec no detalla.
