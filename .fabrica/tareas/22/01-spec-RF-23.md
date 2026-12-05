# Spec · tarea 22 · RF-23 · Morosidad (bloque 3 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22

## 1. Objetivo
Cuando un cobro falla, la cuenta de la empresa entra en mora: guarda desde cuándo (`morosaDesde`), avisa a los admins
los días 0, 3 y 7 y, al cumplirse los días de gracia sin pago, queda suspendida por impago. Un pago confirmado la saca
de la mora. Con cobro manual, un período vencido sin pago abre la mora, y la tarea diaria `cobros` sincroniza las
suscripciones activas con su proveedor. Es lógica del núcleo; quienes la ven son los admins de la empresa (avisos y estado de cuenta).

## 2. Contexto (fuentes)
- **RF-23** (Spec §1.6, Morosidad): el requisito completo de esta spec. Sin ⚠ en el mapa.
- **RF-11** (Spec §1.4): estados `prueba`, `activa`, `pago_pendiente`, `suspendida` y el motivo `impago`.
- **RF-13** (Spec §1.4) y **RN-02** (Spec §1.1): suspendida = solo lectura; nada se borra por falta de pago.
- **RF-18** (Spec §1.6): los eventos normalizados (`pago_confirmado`, `pago_rechazado`, `suscripcion_cancelada`) se
  aplican en un solo lugar y una sola vez; `sincronizar` es método de `ProveedorCobro`. Lo construye el bloque 1.
- **RF-25 · RF-29 · RF-30** (Spec §1.7): `avisos.emitir` con clave de idempotencia (evento + empresa + usuario + período);
  eventos `pago_fallido` («admins (día 0, 3 y 7)»: asunto «No pudimos cobrar tu plan», cuerpo con `{plan}`, `{empresa}`,
  `{motivo}`, `{enlace}`, `{fecha}`) y `cuenta_reactivada` («Tu cuenta está activa»). Ya están en
  `capabase_core/src/avisos/catalogo.ts` y `textos.ts` (medido: líneas 49–51 y 63–74).
- **RF-28** (Spec §1.7): las tareas diarias `cobros` y `morosidad` existen; su endpoint y su candado son de RF-28.
- **RN-05** (Spec §1.1): montos CLP en texto, `sumDecimals`/`equalDecimals` (aquí no se suman montos).
- **RN-09** (Spec §1.1): sin proveedor de pago configurado el cobro es manual.
- **ADR-034** (capa estructural propia), **ADR-002** (todo en el núcleo), **ADR-010** (dato ausente sale `______`).
- Diseño de referencia, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §7.2 (diagrama de
  estados), §9.1 (`cobro/aplicar.ts`), §9.2 (manual), §9.7 (Morosidad) y §12 (filas `cobros` y `morosidad`).
- Código medido (FA-48): `Suscripcion` (`capabase_core/src/types.ts:580`) no tiene `morosaDesde`; nada en
  `capabase_core/src` escribe `pago_pendiente` ni `impago` hoy (Grep); `Suscripciones` tiene `suspender` y `reactivar`
  (`plataforma/suscripciones.ts:75-90`); los avisos se emiten con `emitir(evento, { orgId, periodo, … })`
  (`avisos/avisos.ts:116`); una variable sin valor sale `______` (`avisos/textos.ts:18`). El módulo `cobro/` no existe aún:
  lo crea el bloque 1 (RF-18).

## 3. Alcance
**SÍ**
- Entrar en mora: cuando la suscripción pasa a `pago_pendiente` (por un `pago_rechazado` aplicado o por un período manual
  vencido) guarda `morosaDesde` (instante ISO en UTC) y emite `pago_fallido` a los admins: es el aviso del día 0.
- Un `pago_rechazado` con la cuenta ya en `pago_pendiente` no cambia `morosaDesde` ni emite otro `pago_fallido`.
- Un `pago_rechazado` con la cuenta en `suspendida (impago)` no la saca de ese estado ni emite `pago_fallido`.
- Tarea `morosidad` (función del núcleo, sin ruta): emite `pago_fallido` el día 3 y el día 7 contados desde `morosaDesde`,
  una sola vez cada uno aunque la tarea corra varias veces.
- Tarea `morosidad`: al cumplirse `CAPABASE_DIAS_GRACIA` días (10 si falta o no es un entero positivo) desde `morosaDesde`
  sin pago, la suscripción pasa a `suspendida` con `suspendidaPor: "impago"`.
- Un `pago_confirmado` con la cuenta en `pago_pendiente` o en `suspendida (impago)` la deja `activa`, sin `morosaDesde` ni
  `suspendidaPor`; desde `suspendida (impago)` además emite `cuenta_reactivada` a los admins.
- `suscripcion_cancelada` con la cuenta en mora (`pago_pendiente` o `suspendida (impago)`): se aplica sin devolver la cuenta
  a `activa`; la mora sigue su curso y el admin debe volver a contratar.
- Tarea `cobros` (función del núcleo, sin ruta): con cobro manual, una suscripción `activa` cuyo `periodoFin` ya pasó entra
  en mora (como arriba); con otro proveedor, llama a `sincronizar` de cada suscripción `activa` y aplica los eventos que
  devuelve por el punto único de RF-18. Un error al sincronizar una empresa no detiene a las demás.
- `morosaDesde?: string` en el tipo `Suscripcion`.

**NO**
- El endpoint `POST plataforma/tareas`, el candado en `tareas_corridas`, la lista de tareas, el resumen por tarea y la
  corrida al arrancar el servidor: esta spec deja las dos funciones listas para que RF-28 las llame (→ RF-28 · bloque 4 de
  #22 · Spec §1.7).
- La interfaz `ProveedorCobro`, la colección `eventos_cobro`, el registro del cobro pagado, el período nuevo y el aviso
  `pago_recibido` de un `pago_confirmado` (→ RF-18 · bloque 1 de #22 · Spec §1.6). Aquí solo se agrega lo de la mora al
  punto único que deja RF-18; no se crea otro.
- El `sincronizar` de Mercado Pago (`GET /preapproval/search`) (→ RF-21 · bloque 2 de #22 · Spec §1.6).
- Cancelar al final del período y `suspendida (cancelacion)`, y cerrar la cancelación en el proveedor (→ RF-24 · bloque 3
  de #22 · Spec §1.6).
- Los avisos y la suspensión de la prueba (`prueba_por_terminar`, `prueba_terminada`, `fin_prueba`) (→ RF-33 y tarea
  `prueba` · bloques 4 y 5 de #22 · Spec §1.7–§1.8).
- Pantallas, franjas y textos visibles: la franja `pago_pendiente` de `GET account` ya existe
  (`plataforma/cuenta.ts:42`) y no cambia; el issue pide «Solo backend».
- Emitir `cuenta_suspendida` al suspender por impago (RF-23 no lo pide; ver P1).
- Tocar las acciones del operador (`plataforma/acciones.ts`), los textos del catálogo de avisos o los cobros de la consola.
- Rutas nuevas en `capabase_core/src/api/**`: RF-23 no tiene ruta propia.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cobro/morosidad.ts` | crear | Entrar en mora, tarea `morosidad` (avisos día 3 y 7, suspensión por impago) y tarea `cobros` (manual vencido, `sincronizar` de las activas); días de gracia de `CAPABASE_DIAS_GRACIA` |
| `capabase_core/src/cobro/aplicar.ts` | modificar | (creado por RF-18) `pago_rechazado` entra en mora por `morosidad.ts`; `pago_confirmado` sale de la mora; `suscripcion_cancelada` no devuelve la cuenta a `activa` |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | Cambios de estado de la mora en un solo `update` por empresa (pasar a `pago_pendiente` con `morosaDesde`, salir de la mora) |
| `capabase_core/src/types.ts` | modificar | `morosaDesde?: string` en `Suscripcion` |
| `capabase_core/src/engine/capabase.ts` | modificar | Solo si hace falta pasar las dependencias de `morosidad.ts` a lo que RF-18 dejó instanciado; nada más |
| `capabase_core/test/cobro-morosidad.test.ts` | crear | Pruebas de C1..C13 (store en memoria o `FileStore` en carpeta temporal, reloj fijo, proveedor de cobro simulado, sin red) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/22/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (solo lo propio de esta tarea). Datos comunes de prueba: empresa A «Empresa Prueba» con un admin
(`admin@prueba.test`) y un miembro no admin (`miembro@prueba.test`); empresa B «Otra Empresa» con su admin; plan
`inicial` «Inicial»; `CAPABASE_APP_URL=https://app.prueba.test`; sin `CAPABASE_DIAS_GRACIA` salvo donde se dice. Por
«avisos» se entiende la colección `avisos` de la empresa (`store.paraEmpresa(orgId)`).

- **C1** · Dado A con suscripción `activa`, plan `inicial`, sin `morosaDesde`, y el reloj en `2026-12-10T12:00:00.000Z` ·
  Cuando se aplica por el punto único de RF-18 el evento `{ tipo: "pago_rechazado", orgId: A, idExterno: "pago-1", motivo:
  "Tarjeta rechazada de prueba" }` · Entonces la suscripción de A queda `estado: "pago_pendiente"` con `morosaDesde:
  "2026-12-10T12:00:00.000Z"`; en los avisos de A hay exactamente 2 registros `pago_fallido` (canal `app` y `correo`) del
  admin, ninguno del miembro, con asunto «No pudimos cobrar tu plan» y un cuerpo que contiene «No pudimos cobrar el plan
  Inicial de Empresa Prueba: Tarjeta rechazada de prueba.» y «https://app.prueba.test/configuracion/plan antes del 20 de
  diciembre de 2026»; los avisos de B no cambian
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C1 · un rechazo abre la mora y avisa el día 0»
- **C2** · Dado A como queda en C1 y el reloj en `2026-12-12T12:00:00.000Z` · Cuando se aplica `pago_rechazado` con
  `idExterno: "pago-2"` · Entonces `morosaDesde` sigue `"2026-12-10T12:00:00.000Z"`, el estado sigue `pago_pendiente` y
  los registros `pago_fallido` de A siguen siendo 2
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C2 · un segundo rechazo no reinicia la mora»
- **C3** · Dado A como queda en C1 · Cuando se corre la tarea `morosidad` con `ahora = 2026-12-13T12:00:00.000Z` ·
  Entonces se agregan 2 registros `pago_fallido` del admin (app y correo; total 4), su cuerpo contiene «Tarjeta rechazada
  de prueba» y «antes del 20 de diciembre de 2026», y el estado sigue `pago_pendiente`
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C3 · aviso del día 3»
- **C4** · Dado A como queda en C3 · Cuando se corre la tarea `morosidad` otra vez con `ahora = 2026-12-13T12:00:00.000Z`
  y después con `ahora = 2026-12-15T12:00:00.000Z` · Entonces los registros `pago_fallido` de A siguen siendo 4
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C4 · la tarea repetida no duplica avisos»
- **C5** · Dado A como queda en C4 · Cuando se corre la tarea `morosidad` con `ahora = 2026-12-17T12:00:00.000Z` y después
  con `ahora = 2026-12-18T12:00:00.000Z` · Entonces los registros `pago_fallido` de A son 6 (3 por canal, todos del admin)
  y el estado sigue `pago_pendiente`
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C5 · aviso del día 7»
- **C6** · Dado A en `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` y sin `CAPABASE_DIAS_GRACIA` ·
  Cuando se corre la tarea `morosidad` con `ahora = 2026-12-19T12:00:00.000Z` y después con `ahora =
  2026-12-20T12:00:00.000Z` · Entonces tras la primera corrida el estado es `pago_pendiente`, y tras la segunda es
  `suspendida` con `suspendidaPor: "impago"`; `GET account` con la sesión del admin de A responde 200 con `estado:
  "suspendida"` y `motivoSuspension: "impago"`
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C6 · día 10 sin pago suspende por impago»
- **C7** · Dado A en `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` · Cuando se corre la tarea `morosidad`
  con `CAPABASE_DIAS_GRACIA=5` y `ahora = 2026-12-14T12:00:00.000Z`, y luego con `ahora = 2026-12-15T12:00:00.000Z`; y en
  otro caso con `CAPABASE_DIAS_GRACIA=abc` y `ahora = 2026-12-19T12:00:00.000Z` · Entonces con 5 la cuenta sigue
  `pago_pendiente` el 14 y queda `suspendida (impago)` el 15; con `abc` sigue `pago_pendiente` el 19 (vale 10)
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C7 · días de gracia por variable»
- **C8** · Dado A en `suspendida` con `suspendidaPor: "impago"` y `morosaDesde` · Cuando se aplica `pago_rechazado` con
  `idExterno: "pago-9"` · Entonces A sigue `suspendida` con `suspendidaPor: "impago"` y no se agrega ningún registro
  `pago_fallido`
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C8 · un rechazo no saca de la suspensión»
- **C9** · Dado A en `suspendida` con `suspendidaPor: "impago"` y `morosaDesde` · Cuando se aplica `{ tipo:
  "pago_confirmado", orgId: A, idExterno: "pago-10", monto: "49000", moneda: "CLP", fecha: "2026-12-21", periodo:
  "2026-12" }` · Entonces A queda `activa`, sin `suspendidaPor` ni `morosaDesde`, y en los avisos de A hay 2 registros
  `cuenta_reactivada` del admin (app y correo) con asunto «Tu cuenta está activa»
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C9 · un pago reactiva la cuenta suspendida y avisa»
- **C10** · Dado A en `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` · Cuando se aplica `pago_confirmado`
  con `idExterno: "pago-11"` y después se corre la tarea `morosidad` con `ahora = 2026-12-20T12:00:00.000Z` · Entonces A
  queda `activa` sin `morosaDesde`, la tarea no la suspende y no agrega registros `pago_fallido`
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C10 · un pago cierra la mora»
- **C11** · Dado A en `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` · Cuando se aplica `{ tipo:
  "suscripcion_cancelada", orgId: A }` y después se corre la tarea `morosidad` con `ahora = 2026-12-20T12:00:00.000Z` ·
  Entonces tras el evento A sigue `pago_pendiente` con el mismo `morosaDesde`, y tras la tarea queda `suspendida` con
  `suspendidaPor: "impago"`
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C11 · la cancelación del proveedor no corta la mora»
- **C12** · Dado tres empresas con cobro manual: A `activa` con `periodoFin: "2026-12-01T12:00:00.000Z"`, B `activa` con
  `periodoFin: "2027-01-01T12:00:00.000Z"` y C en `prueba` con `periodoFin: "2026-12-01T12:00:00.000Z"` · Cuando se corre
  la tarea `cobros` con `ahora = 2026-12-02T12:00:00.000Z`, dos veces · Entonces A queda `pago_pendiente` con `morosaDesde:
  "2026-12-02T12:00:00.000Z"` y exactamente 2 registros `pago_fallido` del admin cuyo cuerpo contiene «antes del 12 de
  diciembre de 2026»; B y C no cambian de estado ni reciben avisos
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C12 · manual: período vencido sin pago abre la mora»
- **C13** · Dado un proveedor de cobro simulado (no `manual`) cuyo `sincronizar` es un espía, y cuatro suscripciones de
  ese proveedor: A `activa` (su `sincronizar` devuelve `[{ tipo: "pago_rechazado", orgId: A, idExterno: "pago-20",
  motivo: "Fondos insuficientes de prueba" }]`), B `activa` (su `sincronizar` lanza un error), D `activa` (devuelve `[]`)
  y E `suspendida` · Cuando se corre la tarea `cobros` con `ahora = 2026-12-10T12:00:00.000Z` · Entonces `sincronizar` se
  llama exactamente una vez con la suscripción de A, una con la de B y una con la de D, y ninguna con la de E; la tarea
  termina sin lanzar; A queda `pago_pendiente` con `morosaDesde: "2026-12-10T12:00:00.000Z"` y 2 registros
  `pago_fallido` cuyo cuerpo contiene «Fondos insuficientes de prueba»; D sigue `activa`
  · **Verifica:** `capabase_core/test/cobro-morosidad.test.ts` › «C13 · cobros sincroniza las activas y sigue ante un error»

Comando del bloque: `pnpm --filter @capabase/core test -- cobro-morosidad` (en la nube, antes:
`test -d node_modules || pnpm install --frozen-lockfile`, FA-138). La suite completa del núcleo sigue en verde
(`pnpm --filter @capabase/core test`), en especial `aislamiento.test.ts` (ninguna colección por empresa abierta con
`store.collection` fuera de `capabase_core/src/datos/`, RF-03).

## 6. Riesgos y supuestos
- **Riesgo de datos:** la tarea `morosidad` suspende cuentas (escritura en `suscripciones` y avisos por correo a los admins):
  un error de fechas suspende a una empresa que pagó. Mitigación: C6, C7, C10 y C11 fijan los bordes; todas las pruebas
  usan reloj fijo, datos inventados y correo `consola` o simulado; nunca la base ni el correo reales. Nada se borra (RN-02).
- **Riesgo de seguridad:** sin rutas nuevas; la tarea no expone datos. Cada lectura y escritura por empresa va por
  `paraEmpresa` (RF-01); recorrer todas las empresas se hace por la colección global `orgs` (como `plataforma/consola.ts`)
  o con un lector en `capabase_core/src/datos/` (que esta spec no trae: si hiciera falta, es una fila nueva de §4).
- **Nivel esperado: alto.** `capabase_core/src/cobro/**`, `capabase_core/src/plataforma/**` y
  `capabase_core/src/engine/**` son alto por `riesgo.reglas_proyecto` de `factory.config.json` y la skill
  `reglas-proyecto`; la tanda completa ya es alta. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · El bloque 1 (RF-18) deja el punto único de aplicación de eventos en `capabase_core/src/cobro/aplicar.ts`, un
  campo de proveedor en la suscripción (`manual` si falta, RN-09) y el proveedor elegido con `sincronizar`. Fuente: RF-18 y
  diseño §9.1 (`cobro/aplicar.ts`). Si el bloque 1 lo dejó en otro archivo, se corrige la fila de §4 antes de construir
  este bloque (P3).
- **S2** · `morosaDesde` se fija al entrar en `pago_pendiente` y no se reinicia con otro rechazo mientras dure la mora (C2).
  Fuente: RF-23 («`pago_pendiente` guarda `morosaDesde`; … al día `CAPABASE_DIAS_GRACIA` sin pago») y diseño §9.7 (la
  gracia «coincide con la ventana de reintentos de Mercado Pago (4 intentos en 10 días)»: si cada reintento la reiniciara,
  nunca se llegaría al día 10).
- **S3** · Los días se cuentan como períodos completos de 24 h desde `morosaDesde` (día 3 = `ahora ≥ morosaDesde + 72 h`).
  `{fecha}` del aviso = día de `morosaDesde + CAPABASE_DIAS_GRACIA` en America/Santiago con `formatDateLong`
  («20 de diciembre de 2026»), igual que `avisos/contrasena.ts`. `{enlace}` = `CAPABASE_APP_URL` + `/configuracion/plan`,
  igual que `plataforma/acciones.ts:22-25`. Fuente: RF-30 («los enlaces llevan a la pantalla indicada») y el código citado.
- **S4** · `{motivo}` de los días 3 y 7 es el del rechazo que abrió la mora (el núcleo lo guarda); con cobro manual no hay
  rechazo y `{motivo}` sale `______`. Fuente: RF-30 (el texto lleva `{motivo}`), ADR-010 y `avisos/textos.ts:18`. Ver P2.
- **S5** · «Cada suscripción activa» de la tarea `cobros` = estado `activa` (literal de RF-23). Ver P4.
- **S6** · `suscripcion_cancelada` con la cuenta en mora no cambia el estado: RF-23 no le asigna una transición y dice que
  «el admin debe volver a contratar». Ver P5.
- **S7** · `cuenta_reactivada` se emite solo al salir de `suspendida (impago)`; de `pago_pendiente` a `activa` la cuenta no
  estaba suspendida y el aviso de ese pago es `pago_recibido` de RF-18. Fuente: RF-23 («reactiva la cuenta y avisa»),
  RF-30 (`cuenta_reactivada`: «está activa otra vez»).
- **S8** · Las dos tareas reciben `ahora` como parámetro (o leen el reloj) y devuelven un resumen que RF-28 usa; su forma la
  fija RF-28, no esta spec.

## 7. Preguntas abiertas
- P1 · ¿Al suspender por impago (día 10) se emite también `cuenta_suspendida` a los admins y, si es así, qué texto va en su
  `{motivo}`? · **Bloquea:** no (S: no se emite; RF-23 no lo nombra) · **Se resuelve con:** RF-23 y RF-30 (fila
  `cuenta_suspendida`), respuesta de smorales-ia.
- P2 · Con cobro manual, ¿qué texto lleva `{motivo}` en «No pudimos cobrar el plan {plan} de {empresa}: {motivo}.» (hoy
  saldría `______`)? · **Bloquea:** no (S4) · **Se resuelve con:** RF-30, respuesta de smorales-ia.
- P3 · ¿El bloque 1 dejó el punto único de eventos en `capabase_core/src/cobro/aplicar.ts`? · **Bloquea:** no (S1) · **Se
  resuelve con:** `01-spec-RF-18.md` de esta tanda.
- P4 · ¿La tarea `cobros` sincroniza también las suscripciones en `pago_pendiente` (recuperaría un pago cuya notificación
  se perdió durante la gracia), o solo las `activa` como dice RF-23? · **Bloquea:** no (S5) · **Se resuelve con:** RF-23,
  respuesta de smorales-ia.
- P5 · Con `suscripcion_cancelada` en mora, ¿la cuenta sigue su curso hasta `suspendida (impago)` o pasa a otro estado o
  motivo? · **Bloquea:** no (S6) · **Se resuelve con:** RF-23, respuesta de smorales-ia.

## 8. Fuera de la Spec
- Nada del issue queda fuera para RF-23: el issue no agrega comportamiento de morosidad a lo que dice la Spec.
