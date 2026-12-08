# Spec · tarea 22 · RF-23 · Morosidad (bloque 3 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Versión:** rehecha con las «Respuestas» de smorales-ia (`issue.md` §Respuestas, 06-12): RF-23 · P1–P5, RF-18 · P3 y
  P4, INT-1 · P3. Las cinco preguntas que traía esta spec quedan respondidas y salen de §7.

## 1. Objetivo
Cuando un cobro falla, la cuenta de la empresa entra en mora: guarda desde cuándo (`morosaDesde`) y por qué, avisa a los
admins los días 0, 3 y 7 y, al cumplirse los días de gracia sin pago, queda suspendida por impago con su aviso
`cuenta_suspendida`. Un pago confirmado la saca de la mora. La tarea diaria `cobros` abre la mora de un período manual
vencido y sincroniza con el proveedor; el operador puede sincronizar una empresa desde la consola con la misma función.
Es lógica del núcleo; la notan los admins de la empresa (avisos y estado de cuenta) y el operador (consola).

## 2. Contexto (fuentes)
- **RF-23** (Spec §1.6, Morosidad): el requisito de esta spec. Sin ⚠ en el mapa.
- **Respuestas** (`issue.md` §Respuestas): regla común («impago, cancelación y operador emiten `cuenta_suspendida` a los
  admins»); **RF-23 · P1** (`cuenta_suspendida` al suspender por impago, `{motivo}` «falta de pago», período =
  `morosaDesde`); **RF-23 · P2** (motivo manual «no recibimos el pago del período», guardado y repetido los días 3 y 7);
  **RF-23 · P3** (`cobro/aplicar.ts` es el punto único); **RF-23 · P4** (qué sincroniza la tarea `cobros`); **RF-23 · P5**
  (`suscripcion_cancelada` en mora no cambia estado ni motivo); **RF-18 · P3** (un rechazo nunca saca de `suspendida`; la
  suspensión del operador manda; `cuenta_reactivada` al salir de `impago` o `cancelacion`); **RF-18 · P4**
  (`POST plataforma/orgs/:id/sync` con la misma función por empresa que la tarea `cobros`, «se construye en el bloque 3»);
  **INT-1 · P3** (`{plan}` de `pago_fallido` = el plan próximo mientras exista).
- **RF-11** (Spec §1.4): estados `prueba`, `activa`, `pago_pendiente`, `suspendida` y el motivo `impago`.
- **RF-13** (Spec §1.4) y **RN-02** (Spec §1.1): suspendida = solo lectura; nada se borra por falta de pago.
- **RF-14 · RF-16** (Spec §1.5): acción `sync` de la consola, con sesión de operador, motivo obligatorio (RN-04) y
  registro en las dos bitácoras.
- **RF-18** (Spec §1.6): eventos normalizados aplicados en un solo lugar y una sola vez; `sincronizar` es método de
  `ProveedorCobro`; «un plan sin precio usa siempre `manual`». Lo construye el bloque 1 (`01-spec-RF-18.md` §3 SÍ:
  `app.cobro.proveedor`, `app.cobro.aplicar(proveedorId, eventos)`, `Suscripcion.proveedor?`, `manual` si falta).
- **RF-25 · RF-29 · RF-30** (Spec §1.7): `avisos.emitir` con clave evento + empresa + usuario + período; textos de
  `pago_fallido` («admins (día 0, 3 y 7)»), `cuenta_suspendida` y `cuenta_reactivada`. Ya están en
  `capabase_core/src/avisos/catalogo.ts:49-51` y `avisos/textos.ts:63-74` (medido).
- **RF-28** (Spec §1.7): las tareas diarias `cobros` y `morosidad` existen; su endpoint y su candado son de RF-28.
- **RN-09** (Spec §1.1): sin proveedor de pago configurado el cobro es manual. **RN-07**: plan sin precio → manual.
- **ADR-034** (capa estructural propia), **ADR-002** (todo en el núcleo), **ADR-010** (dato ausente sale `______`).
- Diseño de referencia, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §7.2, §9.1, §9.2,
  §9.7 y §12 (filas `cobros` y `morosidad`).
- Código medido (FA-48), 06-dic-2026: no existe `capabase_core/src/cobro/` (Glob: lo crea el bloque 1); `Suscripcion`
  (`capabase_core/src/types.ts:580-590`) no tiene `morosaDesde`; `CAPABASE_DIAS_GRACIA` no aparece en el código (Grep);
  `Suscripciones` cambia el estado en un solo `update` (`plataforma/suscripciones.ts:107-110`); la acción `sync` de la
  consola hoy solo anota «cobro manual: sin cambios» (`plataforma/acciones.ts:93-98`); `AccionesConsola` se instancia en
  `engine/capabase.ts:182` sin el cobro; el aviso `cuenta_suspendida` del operador usa `CAPABASE_APP_URL` +
  `/configuracion/plan` (`plataforma/acciones.ts:21-25, 63`); `emitir(evento, { orgId, periodo, … })`
  (`avisos/avisos.ts:116-132`); `GET account` entrega `motivoSuspension` (`plataforma/cuenta.ts:37`); el detalle de la
  bitácora de la empresa es `<detalle>. Motivo: <motivo>` (`plataforma/bitacora.ts:64`).
- Specs hermanas leídas: `01-spec-RF-18.md` (NO, líneas 116-119: le deja a esta la mora, `cuenta_reactivada`, el efecto de
  `suscripcion_cancelada` y la tarea `cobros`), `01-spec-RF-24.md` (§3 SÍ y §4: suma a `cobro/morosidad.ts` el cierre de
  las cancelaciones vencidas), `01-spec-RF-28.md` (NO, líneas 88-89: llama a las dos funciones de esta).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Entrar en mora: cuando la suscripción pasa de `activa` o `prueba` a `pago_pendiente` (por un `pago_rechazado` aplicado o
  por un período manual vencido) guarda `morosaDesde` (instante ISO en UTC) y `motivoMora` (el `motivo` del rechazo, o
  «no recibimos el pago del período» con cobro manual) y emite `pago_fallido` a los admins: el aviso del día 0.
  · Respuesta RF-23 · P2.
- `{plan}` de cada `pago_fallido` (días 0, 3 y 7) = nombre de `planProximo` si la suscripción lo tiene; si no, de `planId`.
  `{motivo}` = `motivoMora`; `{enlace}` = `CAPABASE_APP_URL` + `/configuracion/plan`; `{fecha}` = día de `morosaDesde` +
  `CAPABASE_DIAS_GRACIA` en America/Santiago, en letras (S3). · Respuesta INT-1 · P3.
- Un `pago_rechazado` con la cuenta ya en `pago_pendiente` no cambia `morosaDesde` ni `motivoMora` ni emite otro
  `pago_fallido`.
- Un `pago_rechazado` con la cuenta `suspendida` (cualquier `suspendidaPor`) no cambia la suscripción ni emite
  `pago_fallido`. · Respuesta RF-18 · P3.
- Tarea `morosidad` (función del núcleo, sin ruta; solo mira suscripciones `pago_pendiente`): emite `pago_fallido` el día 3
  y el día 7 contados desde `morosaDesde`, una sola vez cada uno aunque la tarea corra varias veces.
- Tarea `morosidad`: al cumplirse `CAPABASE_DIAS_GRACIA` días (10 si falta o no es un entero positivo) desde `morosaDesde`
  sin pago, la suscripción pasa a `suspendida` con `suspendidaPor: "impago"` y emite `cuenta_suspendida` a los admins con
  `{motivo}` «falta de pago», `{enlace}` como arriba y período = `morosaDesde`: no se repite en otra corrida y una mora
  nueva vuelve a avisar. · Respuesta RF-23 · P1.
- Salir de la mora con `pago_confirmado`: desde `pago_pendiente` o `suspendida (impago)` la cuenta queda `activa`, sin
  `morosaDesde`, `motivoMora` ni `suspendidaPor`. Desde `suspendida (impago)` o `suspendida (cancelacion)` emite además
  `cuenta_reactivada` a los admins; desde `pago_pendiente` o `suspendida (fin_prueba)`, no. Con `suspendida (operador)` la
  cuenta sigue `suspendida` con `suspendidaPor: "operador"` y no se emite `cuenta_reactivada`. · Respuesta RF-18 · P3.
- `suscripcion_cancelada` con la cuenta en mora (`pago_pendiente`): queda registrada sin cambiar estado, `morosaDesde` ni
  `motivoMora`; la mora sigue hasta `suspendida (impago)` con su `cuenta_suspendida` («falta de pago»).
  · Respuesta RF-23 · P5.
- Tarea `cobros` (función del núcleo, sin ruta):
  - si el proveedor elegido (`app.cobro.proveedor`) no es `manual`, llama a `sincronizar` de cada suscripción `activa`,
    `pago_pendiente` o `prueba` con `planProximo`, nunca de una `suspendida` ni de una `prueba` sin `planProximo`, y aplica
    lo que devuelve por `app.cobro.aplicar`. · Respuesta RF-23 · P4.
  - con cobro manual (el `proveedor` de la suscripción es `manual` o falta, S5), una suscripción `activa` cuyo
    `periodoFin` ya pasó entra en mora con el motivo manual.
  - un error al sincronizar una empresa no detiene a las demás y deja una línea en `console.error`.
- Sincronizar una empresa es una sola función, que usan la tarea `cobros` y la acción de consola
  `POST plataforma/orgs/:id/sync` · Respuesta RF-18 · P4:
  - con proveedor elegido distinto de `manual`, la consola llama a su `sincronizar` con la suscripción de la empresa en
    cualquier estado y aplica lo que devuelve con `app.cobro.aplicar`; las dos bitácoras guardan «<proveedor>: <n> eventos
    nuevos» (n = eventos que no estaban en `eventos_cobro`).
  - con `manual`, queda como hoy: «cobro manual: sin cambios».
  - si `sincronizar` lanza: 502 «No pudimos consultar al proveedor de cobro. Vuelve a intentar en unos minutos.», sin
    bitácora ni cambios.
- `morosaDesde?: string` y `motivoMora?: string` en el tipo `Suscripcion`.

**NO**
- El endpoint `POST plataforma/tareas`, el candado en `tareas_corridas`, la lista de tareas, el resumen por tarea y la
  corrida al arrancar el servidor (→ #22 RF-28, bloque 4 · Spec §1.7 · `01-spec-RF-28.md` §3 SÍ). Aquí quedan las dos
  funciones listas para que RF-28 las llame.
- La interfaz `ProveedorCobro`, la colección `eventos_cobro`, el cobro pagado, el período nuevo, el campo `proveedor` y el
  aviso `pago_recibido` de un `pago_confirmado` (→ #22 RF-18, bloque 1 · Spec §1.6 · `01-spec-RF-18.md` §3 SÍ). Aquí solo
  se agrega lo de la mora al punto único que deja RF-18; no se crea otro.
- `Suscripcion.planProximo?` y su paso a `planId` en `aplicar` (→ #22 RF-20, bloque 1 · Spec §1.6 · `issue.md:31`
  RF-20 · P1: «nacen en el bloque 1 y RF-24 los reutiliza»). Aquí solo se lee `planProximo`.
- El `sincronizar` de Mercado Pago (`GET /preapproval/search`) (→ #22 RF-21, bloque 2 · Spec §1.6 · `01-spec-RF-21.md`).
- Cancelar al final del período, `suspendida (cancelacion)`, cerrar la cancelación en la tarea `cobros` y su
  `cuenta_suspendida` («plan cancelado») (→ #22 RF-24, bloque 3 · Spec §1.6 · `01-spec-RF-24.md` §3 SÍ y §4;
  `issue.md:48` RF-24 · P4).
- Los avisos y la suspensión de la prueba (`prueba_por_terminar`, `prueba_terminada`, `fin_prueba`) (→ #22 RF-28 tarea
  `prueba` y RF-33 · Spec §1.7–§1.8 · `01-spec-RF-28.md` y `01-spec-RF-33.md`).
- Pantallas, franjas y textos visibles: la franja `pago_pendiente` de `GET account` ya existe (`plataforma/cuenta.ts:42`)
  y no cambia; `GET account` no entrega `morosaDesde` ni `motivoMora` (`issue.md:17` «Solo backend»).
- Las otras acciones del operador (`suspend`, `reactivate`, `change-plan`, `extend-trial`, `payments`), los textos o el
  catálogo de avisos, `plataforma/cobros.ts`, `datos/cobros-plataforma.ts`, el SDK y `capabase_core/README.md`.
- Rutas nuevas en `capabase_core/src/api/**`: RF-23 no tiene ruta propia y `POST plataforma/orgs/:id/sync` ya existe.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/morosidad.ts` | crear | Entrar en mora; tarea `morosidad` (avisos día 3 y 7, suspensión por impago y su `cuenta_suspendida`); tarea `cobros` (manual vencido, `sincronizar` por estado); la función que sincroniza una empresa; días de gracia de `CAPABASE_DIAS_GRACIA` |
| `capabase_core/src/cobro/aplicar.ts` | modificar | (creado por RF-18) `pago_rechazado` entra en mora por `morosidad.ts` y no toca una `suspendida`; `pago_confirmado` sale de la mora y emite `cuenta_reactivada` según el motivo; `suscripcion_cancelada` no cambia una cuenta en mora; devuelve cuántos eventos fueron nuevos |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | Cambios de estado de la mora en un solo `update` cada uno (pasar a `pago_pendiente` con `morosaDesde` y `motivoMora`, suspender por impago solo si sigue en `pago_pendiente`, salir de la mora) |
| `capabase_core/src/plataforma/acciones.ts` | modificar | Acción `sync`: la función por empresa de `morosidad.ts`, su texto de bitácora y el 502 |
| `capabase_core/src/types.ts` | modificar | `morosaDesde?: string` y `motivoMora?: string` en `Suscripcion` |
| `capabase_core/src/engine/capabase.ts` | modificar | Pasar a `AccionesConsola` y a `morosidad.ts` el cobro y los avisos que ya instancia el motor; nada más |
| `capabase_core/test/cobro-morosidad.test.ts` | crear | Pruebas de C1..C17 (store en archivo o en memoria en carpeta temporal, reloj fijo, proveedor de cobro simulado `ensayo`, correo `consola`, sin red) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/22/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes de prueba: empresa A «Empresa Prueba» con una admin (`admin@prueba.test`) y un miembro no
admin (`miembro@prueba.test`); empresa B «Otra Empresa» con su admin; planes del catálogo `inicial` «Inicial» y
`profesional` «Profesional»; `CAPABASE_APP_URL=https://app.prueba.test`; sin `CAPABASE_DIAS_GRACIA` salvo donde se dice;
proveedor elegido `manual` salvo donde se dice «motor con `ensayo`» (`CapabaseConfig.cobro` = un proveedor simulado con
`id: "ensayo"` y `sincronizar` espía). «Aplicar» = `app.cobro.aplicar(<proveedor>, [evento])`. «Avisos de A» = la colección
`avisos` de A (`store.paraEmpresa(A)`); cada conteo es del admin, ninguno del miembro. «El `pago_confirmado` de C9» =
`{ tipo: "pago_confirmado", orgId: A, idExterno: <el que se diga>, monto: "49000", moneda: "CLP", fecha: "2026-12-21",
periodo: "2026-12" }`.

- **C1** · Dado A `activa`, plan `inicial`, sin `morosaDesde`, y el reloj en `2026-12-10T12:00:00.000Z` · Cuando se
  aplica `{ tipo: "pago_rechazado", orgId: A, idExterno: "pago-1", motivo: "Tarjeta rechazada de prueba" }` · Entonces la
  suscripción de A queda `estado: "pago_pendiente"`, `morosaDesde: "2026-12-10T12:00:00.000Z"` y `motivoMora: "Tarjeta
  rechazada de prueba"`; los avisos de A tienen exactamente 2 `pago_fallido` (canal `app` y `correo`) con asunto «No
  pudimos cobrar tu plan» y un cuerpo que contiene «No pudimos cobrar el plan Inicial de Empresa Prueba: Tarjeta rechazada
  de prueba.» y «https://app.prueba.test/configuracion/plan antes del 20 de diciembre de 2026»; los avisos de B no cambian
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C1 · un rechazo abre la mora y avisa el día 0»
- **C2** · Dado A como queda en C1 y el reloj en `2026-12-12T12:00:00.000Z` · Cuando se aplica `pago_rechazado` con
  `idExterno: "pago-2"` y `motivo: "Otro motivo de prueba"` · Entonces `morosaDesde` sigue `"2026-12-10T12:00:00.000Z"`,
  `motivoMora` sigue «Tarjeta rechazada de prueba», el estado sigue `pago_pendiente` y los `pago_fallido` de A siguen 2
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C2 · un segundo rechazo no reinicia la mora»
- **C3** · Dado A como queda en C1 · Cuando se corre la tarea `morosidad` con `ahora = 2026-12-13T12:00:00.000Z` ·
  Entonces se agregan 2 `pago_fallido` (total 4) cuyo cuerpo contiene «Tarjeta rechazada de prueba» y «antes del 20 de
  diciembre de 2026», y el estado sigue `pago_pendiente`
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C3 · aviso del día 3»
- **C4** · Dado A como queda en C3 · Cuando se corre la tarea `morosidad` otra vez con `ahora = 2026-12-13T12:00:00.000Z`
  y después con `ahora = 2026-12-15T12:00:00.000Z` · Entonces los `pago_fallido` de A siguen 4
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C4 · la tarea repetida no duplica avisos»
- **C5** · Dado A como queda en C4 · Cuando se corre la tarea `morosidad` con `ahora = 2026-12-17T12:00:00.000Z` y después
  con `ahora = 2026-12-18T12:00:00.000Z` · Entonces los `pago_fallido` de A son 6 (3 por canal) y el estado sigue
  `pago_pendiente`
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C5 · aviso del día 7»
- **C6** · Dado A en `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"`, `motivoMora` «Tarjeta rechazada de
  prueba» y sin `CAPABASE_DIAS_GRACIA` · Cuando se corre la tarea `morosidad` con `ahora = 2026-12-19T12:00:00.000Z`,
  después con `2026-12-20T12:00:00.000Z` y después con `2026-12-21T12:00:00.000Z` · Entonces tras la primera el estado es
  `pago_pendiente` y no hay `cuenta_suspendida`; tras la segunda es `suspendida` con `suspendidaPor: "impago"` y los avisos
  de A tienen exactamente 2 `cuenta_suspendida` (app y correo) con asunto «Tu cuenta quedó suspendida» y un cuerpo que
  contiene «quedó suspendida (falta de pago)» y «activa un plan en https://app.prueba.test/configuracion/plan»; tras la
  tercera siguen 2; `GET account` con la sesión de la admin de A responde 200 con `estado: "suspendida"` y
  `motivoSuspension: "impago"`; los avisos de B no cambian · **Respuesta:** issue.md §Respuestas RF-23 · P1
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C6 · día 10 sin pago suspende por impago y avisa»
- **C7** · Dado A en `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` · Cuando se corre la tarea `morosidad`
  con `CAPABASE_DIAS_GRACIA=5` y `ahora = 2026-12-14T12:00:00.000Z`, y luego con `ahora = 2026-12-15T12:00:00.000Z`; y en
  otro caso con `CAPABASE_DIAS_GRACIA=abc` y `ahora = 2026-12-19T12:00:00.000Z` · Entonces con 5 la cuenta sigue
  `pago_pendiente` el 14 y queda `suspendida (impago)` el 15; con `abc` sigue `pago_pendiente` el 19 (vale 10)
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C7 · días de gracia por variable»
- **C8** · Dado cuatro casos de A `suspendida` con `suspendidaPor` `"impago"`, `"operador"`, `"cancelacion"` y
  `"fin_prueba"` · Cuando en cada uno se aplica `pago_rechazado` con `idExterno: "pago-9-<motivo>"` · Entonces en los cuatro
  la suscripción de A queda igual a la de antes (mismo `estado`, `suspendidaPor` y `morosaDesde`) y no se agrega ningún
  `pago_fallido` · **Respuesta:** issue.md §Respuestas RF-18 · P3
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C8 · un rechazo no saca de ninguna suspensión»
- **C9** · Dado dos casos de A `suspendida`, uno con `suspendidaPor: "impago"`, `morosaDesde` y `motivoMora`, y otro con
  `suspendidaPor: "cancelacion"` · Cuando en cada uno se aplica el `pago_confirmado` de C9 con `idExterno:
  "pago-10-<motivo>"` · Entonces en los dos A queda `activa`, sin `suspendidaPor`, `morosaDesde` ni `motivoMora`, y los
  avisos de A tienen 2 `cuenta_reactivada` (app y correo) con asunto «Tu cuenta está activa»
  · **Respuesta:** issue.md §Respuestas RF-18 · P3
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C9 · un pago reactiva la cuenta suspendida por impago o cancelación y avisa»
- **C10** · Dado dos casos de A `suspendida`, uno con `suspendidaPor: "operador"` y otro con `suspendidaPor:
  "fin_prueba"` · Cuando en cada uno se aplica el `pago_confirmado` de C9 con `idExterno: "pago-11-<motivo>"` · Entonces
  con `operador` A sigue `suspendida` con `suspendidaPor: "operador"`; con `fin_prueba` queda `activa` sin
  `suspendidaPor`; en ninguno de los dos hay `cuenta_reactivada` en los avisos de A
  · **Respuesta:** issue.md §Respuestas RF-18 · P3
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C10 · la suspensión del operador manda y el fin de prueba no avisa reactivación»
- **C11** · Dado A en `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` · Cuando se aplica el
  `pago_confirmado` de C9 con `idExterno: "pago-12"` y después se corre la tarea `morosidad` con `ahora =
  2026-12-20T12:00:00.000Z` · Entonces A queda `activa` sin `morosaDesde` ni `motivoMora`, la tarea no la suspende y los
  avisos de A no tienen `pago_fallido`, `cuenta_suspendida` ni `cuenta_reactivada` nuevos
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C11 · un pago cierra la mora»
- **C12** · Dado A en `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` y `motivoMora` «Tarjeta rechazada de
  prueba» · Cuando se aplica `{ tipo: "suscripcion_cancelada", orgId: A }` y después se corre la tarea `morosidad` con
  `ahora = 2026-12-20T12:00:00.000Z` · Entonces tras el evento A sigue `pago_pendiente` con el mismo `morosaDesde` y
  `motivoMora`; tras la tarea queda `suspendida` con `suspendidaPor: "impago"` y hay 2 `cuenta_suspendida` cuyo cuerpo
  contiene «quedó suspendida (falta de pago)» · **Respuesta:** issue.md §Respuestas RF-23 · P5
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C12 · la cancelación del proveedor no corta la mora»
- **C13** · Dado A como queda tras la segunda corrida de C6 (`suspendida (impago)`, 2 `cuenta_suspendida`) · Cuando se
  aplica el `pago_confirmado` de C9 con `idExterno: "pago-13"`, el reloj pasa a `2027-01-05T12:00:00.000Z`, se aplica
  `pago_rechazado` (`idExterno: "pago-14"`, `motivo: "Fondos insuficientes de prueba"`) y se corre la tarea `morosidad`
  con `ahora = 2027-01-15T12:00:00.000Z` · Entonces tras el rechazo `morosaDesde` es `"2027-01-05T12:00:00.000Z"`; tras la
  tarea A queda `suspendida (impago)` y los avisos de A tienen 4 `cuenta_suspendida`
  · **Respuesta:** issue.md §Respuestas RF-23 · P1 («una mora nueva vuelve a avisar»)
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C13 · una mora nueva vuelve a avisar la suspensión»
- **C14** · Dado A `activa`, `planId: "profesional"` y `planProximo: "inicial"`, y el reloj en
  `2026-12-10T12:00:00.000Z` · Cuando se aplica `pago_rechazado` (`idExterno: "pago-15"`, `motivo: "Tarjeta rechazada de
  prueba"`) y se corre la tarea `morosidad` con `ahora = 2026-12-13T12:00:00.000Z` · Entonces hay 4 `pago_fallido` y el
  cuerpo de los 4 contiene «No pudimos cobrar el plan Inicial de Empresa Prueba:» y ninguno contiene «Profesional»
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C14 · el aviso de mora nombra el plan próximo»
- **C15** · Dado proveedor elegido `manual` y tres empresas sin `proveedor` en la suscripción: A `activa` con `periodoFin:
  "2026-12-01T12:00:00.000Z"`, B `activa` con `periodoFin: "2027-01-01T12:00:00.000Z"` y C en `prueba` con `periodoFin:
  "2026-12-01T12:00:00.000Z"` · Cuando se corre la tarea `cobros` con `ahora = 2026-12-02T12:00:00.000Z` dos veces y
  después la tarea `morosidad` con `ahora = 2026-12-05T12:00:00.000Z` · Entonces A queda `pago_pendiente` con `morosaDesde:
  "2026-12-02T12:00:00.000Z"` y `motivoMora: "no recibimos el pago del período"`; tras `cobros` A tiene exactamente 2
  `pago_fallido` cuyo cuerpo contiene «No pudimos cobrar el plan Inicial de Empresa Prueba: no recibimos el pago del
  período.» y «antes del 12 de diciembre de 2026»; tras `morosidad` tiene 4 y los 2 nuevos contienen el mismo texto; B y C
  no cambian de estado ni reciben avisos · **Respuesta:** issue.md §Respuestas RF-23 · P2
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C15 · manual: período vencido sin pago abre la mora con su motivo»
- **C16** · Dado un motor con `ensayo` y siete empresas, todas con `proveedor: "ensayo"` y `periodoFin:
  "2027-01-01T12:00:00.000Z"`: A `activa` (su `sincronizar` devuelve `[{ tipo: "pago_rechazado", orgId: A, idExterno:
  "pago-20", motivo: "Fondos insuficientes de prueba" }]`), B `activa` (su `sincronizar` lanza `new Error("Proveedor
  respondió 503")`), D `activa` (devuelve `[]`), E `suspendida (impago)`, F en `pago_pendiente` con `morosaDesde:
  "2026-12-05T12:00:00.000Z"` (devuelve el `pago_confirmado` de C9 con `orgId: F` e `idExterno: "pago-21"`), G en
  `prueba` con `planProximo: "inicial"` (devuelve `[]`) y H en `prueba` sin `planProximo` · Cuando se corre la tarea
  `cobros` con `ahora = 2026-12-10T12:00:00.000Z` · Entonces `sincronizar` se llamó exactamente una vez con la suscripción
  de cada una de A, B, D, F y G y ninguna con la de E ni la de H; la tarea termina sin lanzar y `console.error` se llamó al
  menos una vez; A queda `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` y 2 `pago_fallido` cuyo cuerpo
  contiene «Fondos insuficientes de prueba»; F queda `activa` sin `morosaDesde`; B, D, E, G y H no cambian de estado
  · **Respuesta:** issue.md §Respuestas RF-23 · P4
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C16 · cobros sincroniza activas, pendientes y pruebas con plan próximo»
- **C17** · Dado un motor con `ensayo`, un operador con sesión de consola y A `suspendida (impago)` cuyo `sincronizar`
  devuelve `[<el pago_confirmado de C9 con idExterno "pago-30">]` · Cuando el operador llama
  `POST plataforma/orgs/<A>/sync` con `{ "motivo": "Revisión de prueba" }` dos veces; y en otro caso el `sincronizar` lanza
  `new Error("Proveedor respondió 503")`; y en otro el proveedor elegido es `manual` · Entonces la primera llamada responde
  200, A queda `activa`, la última fila de la bitácora de plataforma tiene `accion: "sync"` y `detalle: "ensayo: 1 eventos
  nuevos"` y la última de la empresa un `detail` que contiene «ensayo: 1 eventos nuevos»; la segunda responde 200 y su fila
  de plataforma tiene `detalle: "ensayo: 0 eventos nuevos"`; con el error responde 502 `{ "error": "No pudimos consultar
  al proveedor de cobro. Vuelve a intentar en unos minutos." }` y la suscripción, la bitácora de plataforma y la de la
  empresa quedan iguales; con `manual` responde 200, su fila de plataforma tiene `detalle: "cobro manual: sin cambios"` y
  el espía de `sincronizar` de `ensayo` no se llamó · **Respuesta:** issue.md §Respuestas RF-18 · P4
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C17 · la consola sincroniza una empresa con la misma función»

Comando del bloque: `pnpm --filter @capabase/core test -- cobro-morosidad` (en la nube, antes:
`test -d node_modules || pnpm install --frozen-lockfile`, FA-138). La suite completa del núcleo sigue en verde
(`pnpm --filter @capabase/core test`), en especial `consola-acciones.test.ts` («C13 · sincronizar con cobro manual no cambia
nada y queda en bitácora») y `aislamiento.test.ts` (ninguna colección por empresa abierta con `store.collection` fuera de
`capabase_core/src/datos/`, RF-03).

## 6. Riesgos y supuestos
- **Riesgo de datos:** la tarea `morosidad` suspende cuentas y la acción `sync` aplica pagos (escrituras en `suscripciones`,
  `cobros`, `eventos_cobro`, bitácoras y avisos por correo a los admins): un error de fechas suspende a una empresa que
  pagó. Mitigación: C6, C7, C11 y C12 fijan los bordes; el paso a `suspendida (impago)` es un solo `update` que comprueba
  que la suscripción sigue en `pago_pendiente` (un pago que llega entre la lectura y la escritura gana). Todas las pruebas
  usan reloj fijo, datos inventados, correo `consola` y proveedor simulado; nunca la base, el correo ni Mercado Pago
  reales. Nada se borra (RN-02).
- **Riesgo de seguridad:** sin rutas nuevas; `POST plataforma/orgs/:id/sync` conserva su sesión de operador, su regla de IP
  y su motivo obligatorio (RF-14, RF-16). El 502 no lleva el mensaje del proveedor. Cada lectura y escritura por empresa va
  por `paraEmpresa` (RF-01); recorrer las empresas se hace por la colección global `orgs` (como `plataforma/consola.ts`).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/cobro/**`, `capabase_core/src/plataforma/**` y
  `capabase_core/src/engine/**` (`riesgo.reglas_proyecto` de `factory.config.json`, líneas 149-197; skill
  `reglas-proyecto` §revisor-riesgo). Nada de `.claude/`, `.github/` ni `*.check.mjs`. Sin auto-merge: lo revisa
  smorales-ia.
- **S1** · El bloque 1 deja `app.cobro.proveedor`, `app.cobro.aplicar(proveedorId, eventos)` en
  `capabase_core/src/cobro/aplicar.ts`, `Suscripcion.proveedor?`, `Suscripcion.planProximo?` y `CapabaseConfig.cobro`
  (para el simulado `ensayo`). Fuente: `issue.md` §Respuestas RF-23 · P3 y RF-20 · P1; `01-spec-RF-18.md` §3 SÍ (líneas
  68-87).
- **S2** · `morosaDesde` se fija al entrar en `pago_pendiente` y no se reinicia con otro rechazo mientras dure la mora (C2).
  Fuente: RF-23 y diseño §9.7 (la gracia «coincide con la ventana de reintentos de Mercado Pago»).
- **S3** · Los días se cuentan como períodos completos de 24 h desde `morosaDesde` (día 3 = `ahora ≥ morosaDesde + 72 h`;
  suspensión = `ahora ≥ morosaDesde + CAPABASE_DIAS_GRACIA × 24 h`). `{fecha}` = día de `morosaDesde +
  CAPABASE_DIAS_GRACIA` en America/Santiago con `formatDateLong` («20 de diciembre de 2026»), como
  `avisos/contrasena.ts:21`. Fuente: RF-23, RF-30 y el código citado.
- **S4** · `cuenta_reactivada` no se emite al salir de `pago_pendiente` (la cuenta no estaba suspendida; el aviso de ese
  pago es `pago_recibido` de RF-18) ni de `suspendida (fin_prueba)`. Fuente: `issue.md` §Respuestas RF-18 · P3 (nombra solo
  `impago` y `cancelacion`) y RF-30 («está activa otra vez»).
- **S5** · «Cobro manual» de una suscripción = su campo `proveedor` vale `manual` o falta (RN-09; `01-spec-RF-18.md` §3 SÍ,
  línea 86). Así una empresa con un plan sin precio, que siempre paga en manual (RF-18, RN-07), también entra en mora por
  período vencido cuando el proveedor elegido es otro. Fuente: RF-23 («Con cobro manual, un período vencido sin pago pasa a
  `pago_pendiente`») y RF-18. Ver P1.
- **S6** · Las dos tareas reciben `ahora` como parámetro y devuelven un resumen que RF-28 usa; su forma la fija RF-28
  (`01-spec-RF-28.md` S9).

## 7. Preguntas abiertas
- P1 · Con el proveedor elegido distinto de `manual`, ¿una empresa cuyo `proveedor` es `manual` (plan sin precio) entra en
  mora por período vencido como dice S5, y una con `proveedor` de pasarela cuando el elegido pasó a ser `manual` (se
  quitaron sus variables) queda sin mora por período vencido? · **Bloquea:** no (S5) · **Se resuelve con:** RF-23, RF-18 y
  RN-09, respuesta de smorales-ia.

## 8. Fuera de la Spec
- `POST plataforma/orgs/:id/sync` conectado a `sincronizar` no lo pide RF-23 ni RF-16 (que solo nombra `sync`): entra al
  SÍ solo por `issue.md` §Respuestas RF-18 · P4, que lo asigna al bloque 3 con la función de la tarea `cobros`.
