# Spec · tarea 91 · Cobro: ningún pago se pierde y ningún rechazo ajeno deja en mora

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core` y dos etiquetas de `capa_estructura_sass`) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #91

## 1. Objetivo
Seis casos en que el estado de la cuenta no calza con lo que la empresa pagó: un pago que se pierde (cuenta suspendida
por fin de prueba o cancelación, o un evento registrado que no terminó de aplicarse), una mora causada por el rechazo
de otra suscripción, un cobro devuelto que sigue «Pagado», la sincronización de Mercado Pago que lee solo la primera
página y un pago de una empresa inexistente que nadie ve. Lo notan los admins (estado de la cuenta, historial, avisos)
y los operadores (consola y avisos).

## 2. Contexto (fuentes)
- **RF-23** (Spec §1.6, Morosidad): «un pago confirmado reactiva la cuenta y avisa»; «la tarea diaria `cobros` corre
  `sincronizar` de cada suscripción activa». Sin ⚠ en el mapa. El issue lo amplía a propósito (`issue.md:29`, «Esto cambia
  a propósito lo que RF-23 dejaba fuera»): ver §9.
- **RF-18** (Spec §1.6): eventos normalizados aplicados «en un solo lugar y una sola vez» (`eventos_cobro`, clave
  `<proveedor>:<id externo>`); pago confirmado → cobro pagado, `activa`, período nuevo y aviso; rechazo → `pago_pendiente`
  y aviso; batería de contrato `capabase_core/src/cobro/contrato.test-kit.ts` con `fetch` simulado. Sin ⚠.
- **RF-21** (Spec §1.6): `sincronizar` usa `GET /preapproval/search?external_reference=<id de la empresa>`; lo que se
  confirma en el entorno de prueba de Mercado Pago queda en una sola tabla (`POR_CONFIRMAR_MP`).
- **RF-22** (Spec §1.6): `GET account/payments` con el estado de cada cobro. **RF-28** (Spec §1.7): lista de tareas
  diarias `purga`, `prueba`, `cobros`, `morosidad`… (el issue pide `cobros` antes que `prueba`, `issue.md:29`; ver §9).
- **RF-43 · RF-44** (Spec §1.10): Flow y Lemon Squeezy pasan la batería de RF-18.
- **Pedido** (`issue.md`, cuerpo de smorales-ia, responsable según `CLAUDE.md`): «Qué pasa» puntos 1–6 (líneas 20–25),
  «Qué se pide» (líneas 29–34), criterios C1–C7 (líneas 38–44), notas (línea 46: pasarelas simuladas, batería con las
  cuatro, `sumDecimals`/`equalDecimals`, datos sin migración manual; línea 50: supuesto más simple, sin preguntas que
  bloqueen).
- **#41 puntos 5 y 6** (citados en `.fabrica/tareas/63/issue.md:23-24`), ya construidos por #63
  (`.fabrica/tareas/63/01-spec-RF-23.md` §3: `seSincroniza` suma `suspendida (impago)`; un rechazo con `fecha` anterior a
  un pago cobrado no cambia el estado). Esta tarea los completa sin repetirlos: el punto 3 de #91 es un rechazo **de otra
  suscripción**, del mismo día o posterior, que la regla de la fecha no cubre.
- **#63 respuestas vigentes** (`.fabrica/tareas/63/issue.md:41,45,46`): `operador_pago_sin_plan` (asunto «Pago sin plan
  asociado», cuerpo «{empresa} pagó {monto} y el pago no corresponde a ningún plan pedido. Revísalo en la consola:
  {enlace}.»), `operador_pago_devuelto` y el motivo «el pago fue devuelto o desconocido».
- **RO-99** (`docs/brain/reglas/tests.md`): las pruebas que fijan lo que esta spec invierte (orden de `TAREAS`, forma
  exacta del rechazo de Mercado Pago) se listan en §4. **RO-86** (datos inventados). **ADR-010** (dato ausente sale
  `______`). **ADR-002** (todo en el núcleo).
- **Hermanas:** #82 y #90 comparten archivos (`issue.md:50`); no tienen carpeta en `.fabrica/tareas/` de esta rama y no
  se pudo leer su spec. Grep `#91` en las demás specs: nada que otras le dejen a esta.
- **Código medido (FA-48), 29-dic-2026:**
  - `cobro/morosidad.ts:133-134` (`seSincroniza`): sincroniza `activa`, `pago_pendiente`, `prueba` con plan próximo y
    `suspendida (impago)`; nunca `fin_prueba` ni `cancelacion`.
  - `tareas/tareas.ts:34-47`: `prueba` corre antes que `cobros`.
  - `cobro/aplicar.ts:66-73` y `97-107`: el registro en `eventos_cobro` va antes de los efectos y, si ya existe, el evento
    se salta; `:112` busca el cobro por `id` = `idExterno` (no por el campo `idExterno`); `:70` una empresa inexistente
    se salta sin aviso.
  - `cobro/proveedor.ts:54`: `pago_rechazado` no trae la suscripción. `mercadopago.ts:190,195,198`, `flow.ts:206,209,305`
    y `lemonsqueezy.ts:181-186` ya conocen la suscripción de la cuota y no la ponen en el rechazo ni en la devolución.
  - `mercadopago.ts:153-154,303`: las dos búsquedas leen solo `results` de la primera respuesta. Flow (`flow.ts:62-64`,
    100 páginas) y Lemon Squeezy (`lemonsqueezy.ts:84`, 50) ya paginan.
  - `types.ts:1531`: `Cobro.estado` = `pendiente | pagado | rechazado | anulado`; las etiquetas visibles están en
    `capa_estructura_sass/src/componentes/plan/etiquetas.ts:18-30` (historial del cliente) y
    `capa_estructura_sass/src/plataforma/insignias.tsx:50-62` (consola; el filtro de `lista-cobros.tsx:130` sale de esas
    claves).
  - `store/postgres-store.ts:27,78`: cada registro es un `jsonb` entero: un campo nuevo no pide migración.
- Adjuntos: ninguno.

## 3. Alcance
**SÍ**
- **Suspendidas con un intento pendiente** (`issue.md:29`): con el proveedor elegido distinto de `manual`, la tarea
  `cobros` también sincroniza las cuentas `suspendida (fin_prueba)` y `suspendida (cancelacion)` que tienen en `intentos`
  al menos uno sin `pagado` ni `anulado`. Lo que devuelve se aplica como hoy (un `pago_confirmado` las deja `activa`; desde
  `cancelacion` sale además `cuenta_reactivada`, como hoy).
- **Orden de las diarias** (`issue.md:29`): en `TAREAS`, `cobros` pasa a ir justo antes que `prueba`; el resto queda igual.
- **Evento terminado** (`issue.md:30`): un registro nuevo de `eventos_cobro` nace con `terminado: false` y queda
  `terminado: true` cuando sus efectos terminaron (también cuando la empresa no existe). Un registro con `terminado: false`
  se vuelve a aplicar cuando el mismo evento llega otra vez (notificación o sincronización): el cobro se busca por su
  `idExterno` y no se repite; el período se calcula con el instante `recibido` del registro, no con la hora del reintento;
  los avisos usan las mismas claves (no se repiten). Un registro sin el campo `terminado` (guardado antes) cuenta como
  terminado.
- **Rechazo y devolución con su suscripción** (`issue.md:31`): `pago_rechazado` trae `suscripcionExterna?: string`. Mercado
  Pago, Flow y Lemon Squeezy la ponen en todo rechazo, devolución y vencido cuando la conocen (la misma que ponen en su
  `pago_confirmado`). Si el evento la trae, la cuenta tiene una `suscripcionExterna` guardada y no son iguales, el evento
  queda registrado y no cambia la suscripción ni emite `pago_fallido` ni `operador_pago_devuelto`. Sin `suscripcionExterna`
  en el evento o en la cuenta, la regla de hoy (S3).
- **Cobro devuelto** (`issue.md:32`): `Cobro.estado` suma `"devuelto"`. Una devolución (`devuelto: true`) deja en
  `"devuelto"` el cobro de la empresa cuyo `idExterno` es el del evento sin el sufijo `:devuelto` (S4), sea o no de la
  suscripción pagada. El historial del cliente y la consola lo muestran «Devuelto», con el mismo tono que «Rechazado», y el
  filtro de estado de la consola ofrece «Devuelto».
- **Todas las páginas de Mercado Pago** (`issue.md:33`): las búsquedas de suscripciones y de cuotas de `sincronizar` piden
  la página siguiente mientras lo leído sea menor que `paging.total`, la página traiga resultados y no se llegue al tope de
  **50 páginas por búsqueda**; con el tope alcanzado y resultados pendientes, deja una línea `console.warn` que dice «50
  páginas» y sigue con lo leído. La primera página usa la URL de hoy (sin parámetro nuevo); las siguientes agregan
  `&offset=<resultados leídos>`. `offset`, `paging` y `total` van en `POR_CONFIRMAR_MP` (por confirmar en el entorno de
  prueba, RF-21).
- **Pago de una empresa inexistente** (`issue.md:34`): un `pago_confirmado` cuya `orgId` no existe queda registrado
  (`terminado: true`) y emite `operador_pago_sin_plan` a los operadores activos con `{empresa}` vacío (sale `______`,
  ADR-010), `{monto}` con separador de miles y `{enlace}` = la consola; la clave del aviso es el registro del evento (S6).
  Un correo caído no hace fallar la aplicación. La respuesta de la notificación sigue siendo 200.

**NO**
- Cambiar la Spec (`docs/_md/`): RF-23, RF-28 y la tabla de estados de cobro los ajusta una sesión aparte (§9).
- Un evento o texto de aviso nuevo, cambios en `avisos/` (se reusa `operador_pago_sin_plan`, S6).
- La regla de la fecha de #63 (rechazo anterior a un pago cobrado), `cerrarCancelacion`, el cobro manual vencido, la
  gracia y los avisos de los días 3 y 7: no cambian.
- Rutas del handler (`capabase_core/src/api/**`), `store/postgres-store.ts`, `plataforma/suscripciones.ts`, el SDK y la
  batería de contrato (`contrato.test-kit.ts` no se toca: solo debe seguir pasando).
- La paginación de Flow y Lemon Squeezy (ya paginan), las copias de `capa_estructura_sass/v0/` y sus documentos.
- Volver a aplicar un evento a medias de dos llamadas a la vez (§7, riesgo).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/morosidad.ts` | modificar | `seSincroniza` suma `suspendida (fin_prueba \| cancelacion)` con un intento sin `pagado` ni `anulado`; regla de la otra suscripción en el rechazo |
| `capabase_core/src/cobro/aplicar.ts` | modificar | `terminado` en el registro y reaplicación; cobro por `idExterno`; período con `recibido`; cobro `devuelto`; regla de la otra suscripción; aviso de empresa inexistente |
| `capabase_core/src/cobro/proveedor.ts` | modificar | `suscripcionExterna?` en `pago_rechazado` |
| `capabase_core/src/cobro/mercadopago.ts` | modificar | `suscripcionExterna` en rechazo y devolución; paginación con tope; `offset`, `paging`, `total` en `POR_CONFIRMAR_MP` |
| `capabase_core/src/cobro/flow.ts` | modificar | `suscripcionExterna` en rechazo, devolución y vencido |
| `capabase_core/src/cobro/lemonsqueezy.ts` | modificar | `suscripcionExterna` en rechazo y devolución (si la factura la trae) |
| `capabase_core/src/tareas/tareas.ts` | modificar | `cobros` antes que `prueba` en `TAREAS` y en su comentario |
| `capabase_core/src/types.ts` | modificar | `Cobro.estado` suma `"devuelto"` |
| `capa_estructura_sass/src/componentes/plan/etiquetas.ts` | modificar | `devuelto: "Devuelto"` y su clase (la de `rechazado`) |
| `capa_estructura_sass/src/plataforma/insignias.tsx` | modificar | `devuelto: "Devuelto"` y su tono (el de `rechazado`) |
| `capabase_core/test/cobro-pagos-perdidos.test.ts` | crear | C1–C3, C5–C13, C18 (MemoryStore, reloj fijo, proveedor simulado `ensayo`, correo simulado, sin red) |
| `capabase_core/test/cobro-mercadopago-paginas.test.ts` | crear | C14, C16, C17 (`fetch` simulado) |
| `capabase_core/test/cobro-flow.test.ts` | modificar | caso C15 de Flow |
| `capabase_core/test/cobro-lemonsqueezy.test.ts` | modificar | caso C15 de Lemon Squeezy |
| `capa_estructura_sass/src/plataforma/cobro-devuelto.test.tsx` | crear | C19 y C20 |
| `capabase_core/test/tareas-hora.test.ts` | modificar | `NOMBRES` con el orden nuevo (RO-99) |
| `capabase_core/test/tareas.test.ts` | modificar | `LISTA` con el orden nuevo (RO-99; agregada en la vuelta 2 por pedido del aprobador) |
| `capabase_core/test/carpeta-volver-a-guardar.test.ts` | modificar | lista de la línea 211 con el orden nuevo (RO-99) |
| `capabase_core/test/integracion-cierre5.test.ts` | modificar | lista de la línea 871 con el orden nuevo (RO-99) |
| `capabase_core/test/respaldo.test.ts` | modificar | lista de la línea 152 con el orden nuevo (RO-99) |
| `capabase_core/test/cobro-mercadopago.test.ts` | modificar | la línea 614 espera `suscripcionExterna` en el rechazo (RO-99) |
| `capabase_core/test/cobro-mercadopago-cierre.test.ts` | modificar | `rechazado` y `devuelto` de las líneas 74-75 con `suscripcionExterna` (RO-99) |

Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto` §revisor-codigo); gana sobre las pruebas
co-ubicadas de `spec-factory` y se reporta.

## 5. Criterios de aceptación
**Estándar** (los mide `node scripts/fabrica/alcance.mjs verificar 91`; no se repiten): CE1 · CE2 · CE3 · CE4 no aplica.

**Datos comunes** (inventados, RO-86; mismo armado que `cobro-morosidad-cierre.test.ts`): empresa A «Empresa Prueba» con
una admin `admin@prueba.test`; empresa B «Otra Empresa»; operadores `op1@ejemplo.test` activo y `op2@ejemplo.test` con
`activo: false`; plan `inicial` «Inicial» con precio `49000`; `CAPABASE_APP_URL=https://app.prueba.test`; reloj fijo en
`2026-12-15T12:00:00.000Z` salvo donde se dice; proveedor elegido = simulado `id: "ensayo"` con espía en `sincronizar`.
«Aplicar» = `app.cobro.aplicar("ensayo", [evento])`. «Pago(id, s)» = `{ tipo: "pago_confirmado", orgId: A, idExterno: id,
monto: "49000", moneda: "CLP", fecha: "2026-12-15", periodo: "2026-12", suscripcionExterna: s }`. «Intento(s)» = `{
suscripcionExterna: s, planId: "inicial", monto: "49000", proveedor: "ensayo", creado: "2026-12-01T12:00:00.000Z" }`.
«Rechazo(id, s?)» = `{ tipo: "pago_rechazado", orgId: A, idExterno: id, motivo: "Tarjeta rechazada de prueba", fecha:
"2026-12-15", suscripcionExterna: s }` (sin la clave si no se da `s`). «Devolución(id, s)» = lo mismo con `devuelto: true`,
`monto: "49000"`. «Correr cobros» = `cobros(deps del motor, new Date(ahora))` de `cobro/morosidad.ts`.

*Suspendidas con un intento pendiente*
- **C1** · Dado A `suspendida (fin_prueba)`, `proveedor: "ensayo"`, `intentos: [Intento("pre-1")]`, sin
  `suscripcionExterna`, y `sincronizar` que devuelve [Pago(`"pago-70"`, `"pre-1"`)] · Cuando se corre cobros con `ahora =
  2026-12-15T12:00:00.000Z` · Entonces `sincronizar` se llamó 1 vez con la suscripción de A; A queda `estado: "activa"` sin
  `suspendidaPor`, `planId: "inicial"`, `suscripcionExterna: "pre-1"`, `periodoInicio: "2026-12-15T12:00:00.000Z"`,
  `periodoFin: "2027-01-15T12:00:00.000Z"` y su intento con `pagado: true`; los cobros de A son exactamente 1, `estado:
  "pagado"`, `idExterno: "pago-70"`; los avisos de A tienen 2 `pago_recibido` y ningún `cuenta_reactivada`
  · **Pedido:** issue.md C1 (línea 38)
  · **Verifica:** `capabase_core/test/cobro-pagos-perdidos.test.ts` › «C1 · cobros recupera el pago de una cuenta suspendida por fin de prueba»
- **C2** · Dado A `suspendida (cancelacion)`, `proveedor: "ensayo"`, `intentos: [Intento("pre-2")]` y `sincronizar` que
  devuelve [Pago(`"pago-71"`, `"pre-2"`)] · Cuando se corre cobros con el mismo `ahora` · Entonces A queda `activa` sin
  `suspendidaPor`, con 1 cobro `pagado` `idExterno: "pago-71"` y sus avisos tienen exactamente 2 `cuenta_reactivada`
  · **Verifica:** `capabase_core/test/cobro-pagos-perdidos.test.ts› «C2 · cobros recupera el pago de una cuenta suspendida por cancelación»
- **C3** · Dado cinco casos de A con `proveedor: "ensayo"`: (a) `suspendida (fin_prueba)` con `intentos: [{ ...Intento("pre-1"),
  pagado: true }, { ...Intento("pre-2"), anulado: true }]`; (b) `suspendida (fin_prueba)` sin `intentos`; (c) `suspendida
  (cancelacion)` sin `intentos`; (d) `suspendida (operador)` con `intentos: [Intento("pre-3")]`; (e) igual que C1 pero con
  el proveedor elegido `manual` · Cuando se corre cobros · Entonces en los cinco el espía de `sincronizar` no se llamó y la
  suscripción de A es igual (`toEqual`) a la de antes
  · **Verifica:** `capabase_core/test/cobro-pagos-perdidos.test.ts` › «C3 · sin intento pendiente u otra suspensión no se sincroniza»

*Orden de las diarias*
- **C4** · Dado el núcleo construido · Cuando se lee `TAREAS.map((t) => t.nombre)` de `capabase_core/src/tareas/tareas.ts` ·
  Entonces es igual a `["purga", "cobros", "prueba", "morosidad", "cuota", "bienvenida", "avisos", "limpieza", "respaldo",
  "vencimientos", "resumen_mensual", "noche"]`
  · **Verifica:** `capabase_core/test/tareas-hora.test.ts` (su `NOMBRES` con este orden y su caso que compara `tareas.map((t) => t.tarea)` con `NOMBRES`) y `capabase_core/test/integracion-cierre5.test.ts` línea 871
- **C5** · Dado A `prueba` con `pruebaHasta: "2026-12-15T10:00:00.000Z"`, `planProximo: "inicial"`, `proveedor: "ensayo"`,
  `intentos: [Intento("pre-1")]`, y `sincronizar` que devuelve [Pago(`"pago-72"`, `"pre-1"`)] · Cuando se llama
  `app.tareas.correr(new Date("2026-12-15T12:00:00.000Z"), { solo: "diarias" })` · Entonces en el resumen `cobros` aparece
  antes que `prueba`, la entrada de `prueba` trae `detalle: { suspendidas: 0 }`, y A queda `activa` sin `suspendidaPor`,
  con 1 cobro `pagado` `idExterno: "pago-72"`
  · **Pedido:** issue.md C2 (línea 39)
  · **Verifica:** `capabase_core/test/cobro-pagos-perdidos.test.ts` › «C5 · quien paga el último día de prueba no pasa por suspendida»

*Evento terminado*
- **C6** · Dado A `activa` con `suscripcionExterna: "pre-1"` · Cuando se aplica Pago(`"pago-50"`, `"pre-1"`) · Entonces
  `eventos_cobro` tiene el registro `"ensayo:pago-50"` con `terminado: true`
  · **Verifica:** `capabase_core/test/cobro-pagos-perdidos.test.ts` › «C6 · el registro de un evento aplicado queda terminado»
- **C7** · Dado A `prueba` con `planProximo: "inicial"`, `intentos: [Intento("pre-1")]`, y un espía sobre
  `app.suscripciones.pagoConfirmado` que rechaza una sola vez con `new Error("corte de prueba")` · Cuando se aplica
  Pago(`"pago-50"`, `"pre-1"`) (la llamada rechaza), se fija el reloj en `2026-12-16T12:00:00.000Z`, se aplica de nuevo y
  se aplica una tercera vez · Entonces tras la primera el registro `"ensayo:pago-50"` tiene `terminado: false`; la segunda
  devuelve 1 y la tercera 0; al final A está `activa`, `periodoInicio: "2026-12-15T12:00:00.000Z"`, `periodoFin:
  "2027-01-15T12:00:00.000Z"`, los cobros de A con `idExterno: "pago-50"` son exactamente 1, los avisos de A tienen
  exactamente 2 `pago_recibido` y el registro tiene `terminado: true`
  · **Pedido:** issue.md C3 (línea 40)
  · **Verifica:** `capabase_core/test/cobro-pagos-perdidos.test.ts` › «C7 · un evento cortado se termina con el reintento sin duplicar»
- **C8** · Dado lo mismo que C7 tras la primera aplicación (registro con `terminado: false`) y `sincronizar` que devuelve
  [Pago(`"pago-50"`, `"pre-1"`)] · Cuando se corre cobros dos veces con `ahora = 2026-12-16T12:00:00.000Z` · Entonces A
  queda igual que al final de C7 (mismo `periodoInicio` y `periodoFin`, 1 cobro `pago-50`, 2 `pago_recibido`) y el
  registro tiene `terminado: true`
  · **Pedido:** issue.md C3 (línea 40)
  · **Verifica:** `capabase_core/test/cobro-pagos-perdidos.test.ts` › «C8 · la sincronización termina un evento cortado»
- **C9** · Dado A `prueba` con `planProximo: "inicial"`, `intentos: [Intento("pre-1")]` y en `eventos_cobro` un registro
  `{ id: "ensayo:pago-60", proveedor: "ensayo", tipo: "pago_confirmado", orgId: A, recibido: "2026-12-01T12:00:00.000Z" }`
  sin el campo `terminado` · Cuando se aplica Pago(`"pago-60"`, `"pre-1"`) · Entonces devuelve 0, A tiene 0 cobros, sigue
  en `prueba` y sus avisos no tienen `pago_recibido`
  · **Pedido:** `issue.md:30` y línea 46 («abren sin migración manual»)
  · **Verifica:** `capabase_core/test/cobro-pagos-perdidos.test.ts` › «C9 · un registro guardado antes cuenta como terminado»

*Rechazo y devolución de otra suscripción*
- **C10** · Dado A `activa` con `suscripcionExterna: "pre-B"`, sin `morosaDesde`, y un cobro `pagado` del día
  `"2026-12-15"` (`idExterno: "pago-B1"`) · Cuando se aplica Rechazo(`"cuota-A1:rechazado"`, `"pre-A"`) · Entonces devuelve
  1, el registro `"ensayo:cuota-A1:rechazado"` existe con `terminado: true`, la suscripción de A es igual (`toEqual`) a la de
  antes y los avisos de A no tienen `pago_fallido`
  · **Pedido:** issue.md C4 (línea 41)
  · **Verifica:** `capabase_core/test/cobro-pagos-perdidos.test.ts` › «C10 · el rechazo de otra suscripción no deja en mora»
- **C11** · Dado tres casos: (a) A `activa` con `suscripcionExterna: "pre-B"` y Rechazo(`"cuota-B2:rechazado"`, `"pre-B"`);
  (b) A `activa` con `suscripcionExterna: "pre-B"` y Rechazo(`"cuota-B3:rechazado"`) sin suscripción; (c) A `prueba` con
  `planProximo: "inicial"`, sin `suscripcionExterna`, y Rechazo(`"cuota-A4:rechazado"`, `"pre-A"`) · Cuando se aplica cada
  uno · Entonces en los tres A queda `pago_pendiente` con `morosaDesde: "2026-12-15T12:00:00.000Z"` y `motivoMora` «Tarjeta
  rechazada de prueba», y sus avisos tienen exactamente 2 `pago_fallido`
  · **Verifica:** `capabase_core/test/cobro-pagos-perdidos.test.ts` › «C11 · el rechazo de la suscripción pagada o sin suscripción sigue la regla de hoy»
- **C12** · Dado A `activa` con `suscripcionExterna: "pre-B"` y un cobro `pagado` del día `"2026-12-15"` con `idExterno:
  "cuota-9"` · Cuando se aplica Devolución(`"cuota-9:devuelto"`, `"pre-B"`) · Entonces ese cobro queda `estado:
  "devuelto"` (los demás campos iguales); A queda `pago_pendiente` con `motivoMora` «el pago fue devuelto o desconocido»;
  sus avisos tienen exactamente 1 `operador_pago_devuelto` (el de `op1@ejemplo.test`); `GET /api/account/payments` con la
  sesión de la admin de A responde 200 con un ítem de ese cobro con `estado: "devuelto"`; y `GET
  /api/plataforma/payments?estado=devuelto` con la sesión de `op1@ejemplo.test` responde 200 con ese cobro
  · **Pedido:** issue.md C5 (línea 42) y `issue.md:32`
  · **Verifica:** `capabase_core/test/cobro-pagos-perdidos.test.ts` › «C12 · la devolución de la suscripción pagada marca el cobro y abre la mora»
- **C13** · Dado A `activa` con `suscripcionExterna: "pre-B"` y un cobro `pagado` del día `"2026-12-14"` con `idExterno:
  "cuota-A5"` · Cuando se aplica Devolución(`"cuota-A5:devuelto"`, `"pre-A"`) · Entonces ese cobro queda `estado:
  "devuelto"`, la suscripción de A es igual (`toEqual`) a la de antes y los avisos de A no tienen `pago_fallido` ni
  `operador_pago_devuelto`
  · **Verifica:** `capabase_core/test/cobro-pagos-perdidos.test.ts` › «C13 · la devolución de otra suscripción marca el cobro y no cambia la cuenta»

*Pasarelas*
- **C14** · Dado el adaptador de Mercado Pago con `fetch` simulado: la búsqueda de suscripciones de `org_prueba` responde
  `pre-1` (`external_reference: "org_prueba"`), la de cuotas de `pre-1` responde `C-7` (`payment.status: "rejected"`,
  cuota `processed`) y `C-5` (`payment.status: "refunded"`), las dos con `preapproval_id: "pre-1"` y `debit_date:
  "2026-12-10T11:00:00.000-03:00"`, y una notificación firmada de `C-7` (tópico `subscription_authorized_payment`) ·
  Cuando se llama `sincronizar` con la suscripción de `org_prueba` y, aparte, `procesarNotificacion` · Entonces cada
  `pago_rechazado` que devuelven trae `suscripcionExterna: "pre-1"` (los dos de `sincronizar` y el de la notificación)
  · **Verifica:** `capabase_core/test/cobro-mercadopago-paginas.test.ts` › «C14 · el rechazo y la devolución dicen su suscripción»
- **C15** · Dado el adaptador de Flow con `fetch` simulado de `cobro-flow.test.ts` (pago rechazado y anulado de la
  suscripción del caso, y un importe vencido de esa suscripción) y el de Lemon Squeezy de `cobro-lemonsqueezy.test.ts`
  (factura fallida y devuelta con su suscripción) · Cuando se procesan · Entonces cada `pago_rechazado` trae
  `suscripcionExterna` igual a la suscripción del caso
  · **Verifica:** `capabase_core/test/cobro-flow.test.ts` › «#91 · C15 · el rechazo, la devolución y el vencido dicen su suscripción» y `capabase_core/test/cobro-lemonsqueezy.test.ts` › «#91 · C15 · el rechazo y la devolución dicen su suscripción»
- **C16** · Dado el adaptador de Mercado Pago con `fetch` simulado que anota cada URL: `GET
  /preapproval/search?external_reference=org_prueba` responde `{ results: [pre-1], paging: { total: 2, offset: 0, limit: 1
  } }` y la misma URL con `&offset=1` responde `{ results: [pre-2], paging: { total: 2, offset: 1, limit: 1 } }`; las
  cuotas de `pre-1` vienen en dos páginas (`C-1` y, con `&offset=1`, `C-2`, `paging.total: 2`) y las de `pre-2` en una
  (`C-3`, sin `paging`), las tres con `payment.status: "approved"` y `transaction_amount: 49000` · Cuando se llama
  `sincronizar` con la suscripción de `org_prueba` · Entonces devuelve exactamente 3 `pago_confirmado`, con `idExterno`
  `C-1`, `C-2` y `C-3`; la primera llamada a cada búsqueda es la URL de hoy sin `offset`; y `JSON.stringify(POR_CONFIRMAR_MP)`
  contiene `"offset"` y `"paging"`
  · **Pedido:** issue.md C6 (línea 43)
  · **Verifica:** `capabase_core/test/cobro-mercadopago-paginas.test.ts` › «C16 · sincronizar recorre todas las páginas»
- **C17** · Dado la búsqueda de suscripciones de `org_prueba` que en cada página responde 1 suscripción distinta (sin
  cuotas) con `paging.total: 1000`, y un espía sobre `console.warn` · Cuando se llama `sincronizar` · Entonces la búsqueda
  de suscripciones se pidió exactamente 50 veces y `console.warn` se llamó exactamente 1 vez con un texto que contiene «50
  páginas»
  · **Verifica:** `capabase_core/test/cobro-mercadopago-paginas.test.ts` › «C17 · la paginación se corta en 50 páginas y lo avisa en el log»

*Empresa inexistente*
- **C18** · Dado ninguna empresa con id `org_no_existe`, el proveedor simulado cuyo `procesarNotificacion` devuelve [{
  ...Pago(`"pago-80"`, `"pre-9"`), orgId: `"org_no_existe"` }], y en otro caso el mismo evento con el correo simulado que
  rechaza · Cuando se hace `POST /api/cobro/ensayo/notificacion` · Entonces la respuesta es 200 en los dos casos; el
  registro `"ensayo:pago-80"` existe con `terminado: true`; ninguna empresa tiene un cobro `pago-80`; en el primer caso el
  correo simulado recibió exactamente 1 mensaje a `op1@ejemplo.test` con asunto «Pago sin plan asociado» y cuerpo que
  empieza con «______ pagó $49.000 y el pago no corresponde a ningún plan pedido.», y ninguno a `op2@ejemplo.test`; y un
  `pago_rechazado` de `org_no_existe` aplicado aparte no envía ningún correo
  · **Pedido:** issue.md C7 (línea 44)
  · **Verifica:** `capabase_core/test/cobro-pagos-perdidos.test.ts` › «C18 · el pago de una empresa inexistente avisa a los operadores»

*Pantallas*
- **C19** · Dado `HistorialDeCobros` (de `capa_estructura_sass/src/componentes/plan/historial-de-cobros.tsx`) con `cobros:
  [{ id: "cob_1", fecha: "2026-12-10", periodo: "2026-12", monto: "49000", estado: "devuelto" }]` · Cuando se dibuja ·
  Entonces el texto de la página contiene «Devuelto» y `claseEstadoCobro.devuelto` es igual a `claseEstadoCobro.rechazado`
  · **Pedido:** `issue.md:32`
  · **Verifica:** `capa_estructura_sass/src/plataforma/cobro-devuelto.test.tsx` › «C19 · el historial del cliente muestra Devuelto»
- **C20** · Dado `ListaCobros` con un cobro `{ id: "cob_4", orgId: "org_4", empresa: "Cuarta Prueba", estado: "devuelto",
  proveedor: "mercadopago", moneda: "CLP", monto: "49000", fecha: "2026-12-01", periodo: "2026-12" }` y `etiquetaEstadoCobro`
  de `insignias.tsx` · Cuando se dibuja · Entonces la fila de «Cuarta Prueba» contiene «Devuelto» y no tiene botones
  «Registrar factura» ni «Anular»; `Object.keys(etiquetaEstadoCobro)` contiene `"devuelto"` (el filtro de estado lo ofrece)
  · **Pedido:** `issue.md:32`
  · **Verifica:** `capa_estructura_sass/src/plataforma/cobro-devuelto.test.tsx` › «C20 · la consola muestra Devuelto»

*Suite*
- **C21** · Dado el cambio construido (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`, FA-138)
  · Cuando se corren desde la raíz `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck`, `pnpm
  --filter capausuario_nicho_juridico test` y `pnpm --filter @capabase/core exec vitest run test/cobro-contrato.test.ts
  test/cobro-mercadopago.test.ts test/cobro-flow.test.ts test/cobro-lemonsqueezy.test.ts test/cobro-contrato-moneda.test.ts`
  · Entonces los cuatro terminan con código 0 (la batería de contrato pasa con las cuatro pasarelas sin tocar
  `contrato.test-kit.ts`) y las pruebas viejas de §4 solo cambian en lo que §4 dice
  · **Pedido:** `issue.md:46`
  · **Verifica:** esos comandos y su código de salida; para el auditor, `git diff origin/dev...HEAD -- 'capabase_core/test/tareas-hora.test.ts' 'capabase_core/test/carpeta-volver-a-guardar.test.ts' 'capabase_core/test/integracion-cierre5.test.ts' 'capabase_core/test/respaldo.test.ts' 'capabase_core/test/cobro-mercadopago.test.ts' 'capabase_core/test/cobro-mercadopago-cierre.test.ts' ':(exclude).fabrica'`
    y `git diff origin/dev...HEAD --stat -- 'capabase_core/src/cobro/contrato.test-kit.ts' ':(exclude).fabrica'` sin salida

No hay mutación desde una pantalla: la Regla D no aplica (C19 y C20 solo cambian una etiqueta). El camino de error del
proveedor (`sincronizar` que lanza: la tarea sigue con las demás empresas y lo anota en `console.error`; la consola
responde 502 con `PROVEEDOR_CAIDO`) no cambia y ya lo fijan las pruebas de `cobro-morosidad.test.ts`. Un efecto que falla
al reaplicar deja el registro en `terminado: false` y `aplicar` rechaza, como hoy.

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en `suscripciones` (activación, mora), `cobros` (estado `devuelto`), `eventos_cobro`
  (`terminado`) y `avisos`, y envía correos a admins y operadores (un correo enviado no se deshace). Un error activa una
  cuenta que no pagó, deja en mora a una que pagó o cobra un período dos veces. Las pruebas usan reloj fijo, datos
  inventados, correo y `fetch` simulados; nunca la base, el correo ni Mercado Pago reales. Nada se borra. Sin migración:
  `eventos_cobro` y `cobros` son `jsonb` (`postgres-store.ts:78`) y un registro sin `terminado` cuenta como terminado (C9).
- **Riesgo conocido:** dos reaplicaciones simultáneas del mismo evento a medias podrían duplicar el cobro (la búsqueda por
  `idExterno` no es atómica). Exige un corte más dos llamadas a la vez; queda fuera (§3 NO). Los avisos no se duplican
  porque su clave no cambia.
- **Riesgo de seguridad:** sin rutas nuevas; la notificación sigue exigiendo firma antes de consultar. El aviso de la
  empresa inexistente no lleva nombre, correo ni RUT (solo el monto y el enlace a la consola). La línea de `console.warn`
  del tope no lleva token ni cuerpo de la respuesta.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/cobro/**` y `capabase_core/src/tareas/**`
  (`riesgo.reglas_proyecto` de `factory.config.json`, líneas 188 y 194). Nada de `.claude/`, `.github/`, `api/**` ni
  `*.check.mjs`. Sin auto-merge. Con pantalla (C19, C20): carril completo.
- **Coordinación:** #82 y #90 comparten archivos (`issue.md:50`); la reserva de `frenos.mjs` decide el orden. Si llegan
  antes a `dev`, esta tarea se construye sobre lo que dejen.
- **S1** · «Intento sin pagar ni anular» = un elemento de `Suscripcion.intentos` sin `pagado` ni `anulado`
  (`types.ts:1465-1479`), sin mirar su proveedor. Fuente: `issue.md:29`.
- **S2** · El período de un evento reaplicado sale del `recibido` del registro: así un reintento después de que el efecto
  ya corrió no mueve ni suma el período (`issue.md:30`, «sin duplicar … el período»). El proveedor `manual` no tiene
  reintento (no sincroniza ni recibe notificaciones: `morosidad.ts:143`), así que su regla de período no cambia.
- **S3** · Sin `suscripcionExterna` guardada en la cuenta (p. ej. una `prueba` que aún no paga) no hay «suscripción pagada»
  con que comparar: rige la regla de hoy (C11 c), igual que cuando la pasarela no informa la suscripción (`issue.md:31`).
- **S4** · El pago devuelto se ubica por el `idExterno` del evento sin `:devuelto`: es la clave que ya usan las tres
  pasarelas (`mercadopago.ts:198`, `flow.ts:209`, `lemonsqueezy.ts:186`) sobre el mismo id de su `pago_confirmado`. Sin
  cobro con ese `idExterno`, no se marca nada. Se marca aunque sea de otra suscripción: el dinero volvió igual.
- **S5** · Tope de 50 páginas por búsqueda, como Lemon Squeezy (`lemonsqueezy.ts:84`); la primera página conserva la URL de
  hoy, así las pruebas que la comparan exacta (`cobro-mercadopago.test.ts:122`, `integracion-cobro.test.ts:131`,
  `integracion-cobro-seguro.test.ts:132`) no cambian. Fuente: `issue.md:33` («un tope razonable escrito en la spec»).
- **S6** · El aviso de la empresa inexistente reusa `operador_pago_sin_plan` y su texto del núcleo (`avisos/textos.ts:95-98`,
  respuesta RF-18 · P1 de #63) en vez de inventar uno: es verdad que el pago no corresponde a ningún plan pedido, y
  `{empresa}` sale `______` porque no hay nombre (ADR-010). Solo `pago_confirmado` avisa (`issue.md:34`).
- **S7** · Un evento reaplicado cuenta como nuevo en lo que devuelve `aplicar` (C7: 1).
- **S8** · La etiqueta «Devuelto» sale de `issue.md:32` («marcado como devuelto»); su color es el de «Rechazado» en cada
  pantalla, dentro de las variables de tema (skill `stack-app`).

## 7. Preguntas abiertas
- P1 · ¿El aviso de un pago de una empresa inexistente debe tener un texto propio (p. ej. que diga que la empresa no
  existe) en vez de reusar «Pago sin plan asociado»? · **Bloquea:** no (S6) · **Se resuelve con:** respuesta de smorales-ia
  y una fila en la tabla de textos de RF-30.

## 8. Fuera de la Spec
- Sincronizar `suspendida (fin_prueba)` y `suspendida (cancelacion)` (RF-23 dice «cada suscripción activa»), correr
  `cobros` antes que `prueba` (RF-28 las nombra en el otro orden) y el estado de cobro `devuelto` (la Spec no lista estados
  de cobro): los pide el responsable en `issue.md:29,32`; la Spec la ajusta una sesión aparte, como en #63.
- La marca `terminado` de `eventos_cobro`, la suscripción en `pago_rechazado` y la paginación con tope: detalles técnicos
  que la Spec no fija.
- El aviso a operadores por una empresa inexistente: no está en el catálogo de RF-29/RF-30 como causa propia (S6, P1).
