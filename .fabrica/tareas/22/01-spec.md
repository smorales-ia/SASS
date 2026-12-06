# Spec · bloque 4/6 · tareas programadas (tarea 22)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-28 · C1». -->

- **Bloque:** 4/6 · **RF:** RF-28 · **Base:** no

---

<!-- 01-spec-RF-28.md -->
# Spec · tarea 22 · RF-28 · Tareas programadas (bloque 4 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22
- **Reescrita con las respuestas** de smorales-ia (`issue.md` §Respuestas, líneas 51-55 RF-28 · P1–P5, y línea 64 RF-33 · P1).

## 1. Objetivo
El núcleo gana un punto de entrada para el trabajo periódico de todos los SaaS: `POST plataforma/tareas`, cuya única llave es
el Bearer de `CAPABASE_CRON_SECRET` (lo llama n8n o un cron, desde cualquier IP), corre las 8 tareas de RF-28 (purga, prueba,
cobros, morosidad, cuota, bienvenida, avisos y limpieza), cada una una sola vez por día (o por hora) aunque la llamen varias
veces o varios servidores, y responde un resumen. Al arrancar el servidor corren las diarias pendientes.

## 2. Contexto (fuentes)
- **RF-28** (Spec §1.7, Tareas programadas): el requisito completo de esta spec. Sin ⚠ en el mapa (`docs/brain/spec-mapa.md:76`).
- **Respuestas** (`issue.md` §Respuestas): RF-28 · P1 (la ruta queda fuera de `CAPABASE_OPERADOR_IPS`), P2 (401
  `{ "error": "No autorizado" }` en una constante), P3 (una tarea con error borra su candado; un candado sin `fin` se respeta
  hasta el período siguiente), P4 (las diarias del arranque se esperan en `init()`), P5 (solo el umbral de cuota más alto);
  RF-33 · P1 (un solo cierre de prueba, el de `tareas/prueba.ts`, que RF-33 reutiliza); RF-33 · P2 (al cerrar la prueba,
  sin `cuenta_suspendida`).
- **RF-25** (Spec §1.7): reintentos de correo «en la tarea horaria»; ya existe `Avisos.reintentar(ahora)`
  (`capabase_core/src/avisos/avisos.ts:240`), que esta tarea llama sin cambiarlo.
- **RF-30** (Spec §1.7, tabla «Textos de avisos»): `cuota_80` · `cuota_100` (admins). Ya están en `avisos/catalogo.ts` y
  `avisos/textos.ts` (medido).
- **RF-11 · RF-13** (Spec §1.4): estado `suspendida` con motivo `fin_prueba` (`MotivoSuspension`, `types.ts:577`).
- **RF-12** (Spec §1.4): trabajos del mes = mes calendario de America/Santiago (`trabajosDelMes`, `plataforma/limites.ts`).
- **RF-23** (Spec §1.6): las funciones de las tareas `cobros` y `morosidad` viven en `capabase_core/src/cobro/morosidad.ts`
  (`01-spec-RF-23.md` §4; su §3 NO deja a esta RF el endpoint, el candado, la lista, el resumen y la corrida al arrancar).
- **RF-24** (Spec §1.6) y **RF-33** (Spec §1.8): lo que hacen por dentro la tarea `cobros` al llegar a `periodoFin` con
  cancelación, la tarea `bienvenida` y los avisos de la tarea `prueba` (ver §3 NO).
- **RF-14** (Spec §1.5): «Con `CAPABASE_OPERADOR_IPS`, solo esas IP»; hoy `exigirIp` corre para toda ruta `plataforma/…`
  (`api/handler.ts:368-370`, `plataforma/operadores.ts:15,131-134`). La respuesta RF-28 · P1 lo precisa para esta ruta de máquina.
- **RF-01 · RF-03** (Spec §1.2): colecciones por empresa solo por `paraEmpresa`; `RUTAS` es la única lista de endpoints
  (`api/rutas.ts`), y el enrutador exige que tabla y acciones calcen (`api/handler.ts:343-352`).
- Lo que la tanda A (#18) dejó a RF-28: borrar sesiones vencidas y su plazo en `PRIVACIDAD.md` §4 (`01-spec-RF-04.md`),
  borrar intentos viejos (`01-spec-RF-05.md`), borrar tokens vencidos (`01-spec-RF-06.md`, `01-spec-RF-09.md`), el fin de
  la prueba (`01-spec-RF-11.md`), la tarea horaria `avisos` (`01-spec-RF-25.md`).
- **ADR-034** (capa estructural propia), **ADR-002** (todo en el núcleo), **ADR-029** (Postgres: el candado tiene que valer
  con varios servidores sobre la misma base).
- Diseño de referencia, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §12 (tabla de
  tareas y quién llama) y §3 (`tareas_corridas`: `id = <tarea>:<fecha Santiago>`, `inicio, fin, resultado`).
- Código medido (FA-48): no existen `capabase_core/src/tareas/`, `cobro/` ni `bienvenida/` (Glob); nada en
  `capabase_core/src` nombra `plataforma/tareas`, `tareas_corridas`, `CAPABASE_CRON_SECRET` ni «No autorizado» (Grep).
  Hoy la purga corre solo al arrancar, esperada dentro de `init()` (`engine/capabase.ts:246`); `tokens`, `sesiones` e
  `intentos` se abren solo en `auth/tokens.ts:73`, `auth/sesiones.ts:44` y `auth/intentos.ts:30`; `suscripciones` solo
  en `plataforma/suscripciones.ts:40` («única puerta»). `capabase_core/test/integracion-consola.test.ts:145-152` cuenta 27
  rutas `plataforma/…` y toma como «con sesión» toda la que no es `plataforma/auth/`: la ruta nueva rompe esas cuentas.

## 3. Alcance
**SÍ**
- `POST plataforma/tareas` en `RUTAS` como ruta del operador sin sesión de operador (`operador: true`, `sesion: false`):
  no pide cookie, la autoriza su `Authorization: Bearer`.
- La ruta queda **fuera de `CAPABASE_OPERADOR_IPS`**: es la única ruta `plataforma/…` que no pasa por `exigirIp`; toda otra
  ruta `plataforma/…` sigue con la regla de IP. El comentario de cabecera de `plataforma/operadores.ts` (línea 15) nombra
  esta excepción. · Respuesta RF-28 · P1.
- `CAPABASE_CRON_SECRET` se lee en cada petición; sin la variable (o vacía o solo espacios) la ruta responde 404
  `{ "error": "Ruta no encontrada" }` (el mismo de una ruta inexistente), desde cualquier IP, y no corre nada.
- Con la variable: sin `Authorization`, con otro Bearer (de cualquier largo) o con el token de una sesión, responde 401
  `{ "error": "No autorizado" }` y no corre nada. Ese texto vive en una sola constante de `tareas/tareas.ts`. La comparación
  del Bearer con el secreto es en tiempo constante (`timingSafeEqual` sobre largos iguales, p. ej. sus SHA-256) y un largo
  distinto no produce 500. · Respuesta RF-28 · P2.
- La lista de RF-28, en su orden y con su frecuencia: `purga`, `prueba`, `cobros`, `morosidad`, `cuota`, `bienvenida`
  (diarias), `avisos` (horaria), `limpieza` (diaria).
- Candado en la colección global `tareas_corridas` (abierta con el literal `"tareas_corridas"`): id
  `<tarea>:<AAAA-MM-DD>` (diaria) o `<tarea>:<AAAA-MM-DD>T<HH>` (horaria), con día y hora de America/Santiago del
  instante `ahora`. Tomar el candado es insertar ese id: si ya existe (terminado, o en curso en este u otro servidor, con o
  sin `fin`), la tarea se salta hasta el período siguiente. Al terminar sin error el registro queda con `tarea`, `inicio`,
  `fin` (ISO UTC) y `resultado: "ok"`. · Respuesta RF-28 · P3.
- Una tarea que lanza un error queda `error` en el resumen, su registro de candado se borra (la llamada siguiente la
  reintenta), el error va a `console.error` con el nombre de la tarea y las demás tareas corren igual. El resumen nunca
  trae el mensaje del error. · Respuesta RF-28 · P3.
- Resumen: `{ "tareas": [ { "tarea", "frecuencia", "estado": "corrida" | "saltada" | "error", "detalle"? } ] }`, una
  entrada por tarea, en el orden de la lista. La ruta responde 200 con ese cuerpo.
- Al arrancar el servidor, dentro de `init()` (donde hoy corre `purgeExpired`) y esperadas por `whenReady()`, corren las 7
  diarias pendientes (no `avisos`) con el mismo candado; un error de una tarea no impide que el motor quede listo.
  · Respuesta RF-28 · P4.
- Cuerpos de las tareas que esta RF conecta o crea:
  - `purga`: llama a la purga de retención actual (`purgeExpired`), sin cambiarla.
  - `prueba`: el **único cierre de prueba** del núcleo, la función exportada `cerrarPruebas(deps, ahora)` de
    `tareas/prueba.ts` (`deps = { store, suscripciones }`): cada suscripción en `prueba` con `pruebaHasta` ≤ `ahora` pasa a
    `suspendida` con `suspendidaPor: "fin_prueba"`, por un método de `Suscripciones` cuyo `update` lleva la regla dentro
    (solo si sigue `prueba` y `pruebaHasta` ≤ `ahora`); devuelve `{ suspendidas: <n> }`, que va como `detalle`. Un error en
    una empresa no detiene a las demás. · Respuesta RF-33 · P1.
  - `cobros` y `morosidad`: llaman a las dos funciones de RF-23 (`cobro/morosidad.ts`) con `ahora`.
  - `cuota`: por cada empresa con plan en el catálogo, con `usados` = trabajos del mes de `ahora` (RF-12) y `limite` =
    `trabajosMes` del plan, emite **solo el umbral más alto**: `cuota_100` si `usados ≥ limite`; si no, `cuota_80` si
    `usados × 100 ≥ 80 × limite`. Datos: `periodo` = mes de Santiago (`AAAA-MM`), `porcentaje` = 80 o 100, `empresa`,
    `usados`, `limite`, `plan` (nombre) y `enlace` = `CAPABASE_APP_URL` + `/configuracion/plan`. La clave de RF-25 evita
    repetirlo en el mes. · Respuesta RF-28 · P5.
  - `bienvenida`: figura en la lista y toma su candado; en este bloque no hace nada (§3 NO).
  - `avisos`: llama a `Avisos.reintentar(ahora)`; `detalle: { intentados }` con lo que devuelve.
  - `limpieza`: borra los tokens con `expira` ≤ `ahora` (en cualquier estado), las sesiones con `expira` < `ahora` −
    30 días (revocadas o no) y los intentos cuya ventana venció (`ahora − desde` ≥ 15 min) y sin bloqueo vigente
    (`bloqueadoHasta` nulo o ≤ `ahora`); `detalle: { tokens, sesiones, intentos }` con lo borrado. Cada borrado vive
    en el módulo que abre su colección (`auth/tokens.ts`, `auth/sesiones.ts`, `auth/intentos.ts`).
- `capabase_core/docs/PRIVACIDAD.md` §4: la purga corre también cada día (tarea `purga`) y tres filas nuevas con el plazo
  de sesiones, enlaces de un solo uso e intentos fallidos de ingreso borrados por la tarea `limpieza`.
- `capabase_core/test/integracion-consola.test.ts` «C12 · la consola rechaza la sesión de una empresa»: solo sus cuentas
  (28 rutas `plataforma/…`, 6 sin sesión de operador, 22 con sesión); el recorrido de 401 no cambia.

**NO**
- Los cuerpos de `cobros` y `morosidad` (entrar en mora, avisos del día 3 y 7, suspensión por impago y su
  `cuenta_suspendida`, `sincronizar` por estado) (→ #22 RF-23, bloque 3 · Spec §1.6 · `01-spec-RF-23.md` §3 SÍ y §4). Aquí
  solo se llaman.
- Cerrar la cancelación que llega a `periodoFin` dentro de la tarea `cobros` y su `cuenta_suspendida` (→ #22 RF-24,
  bloque 3 · Spec §1.6 · `01-spec-RF-24.md` §3 SÍ «Cierre al fin del período»).
- Cambiar la entrada `prueba` para que llame a `bienvenida/secuencia.ts` (aviso previo, el cierre de esta RF y
  `prueba_terminada`) y dar cuerpo a la tarea `bienvenida` (recordatorio del día 3 y las marcas `equipoHecho` /
  `primerTrabajoHecho`) (→ #22 RF-33, bloque 5 · Spec §1.8 · `01-spec-RF-33.md` §3 SÍ «Enchufar las dos funciones…» y §4
  `tareas/tareas.ts`; `issue.md:64,70`). Aquí la suspensión por fin de prueba sí entra; sus avisos no.
- Otro método de cierre de prueba fuera de `tareas/prueba.ts` y del método de `Suscripciones` que usa (RF-33 · P1).
- El `sincronizar` de Mercado Pago (→ #22 RF-21, bloque 2 · Spec §1.6 · `01-spec-RF-21.md`).
- Cambiar `purgeExpired`, `Avisos.reintentar`, el catálogo o los textos de avisos (`avisos/catalogo.ts`, `avisos/textos.ts`).
- Emitir `cuenta_suspendida` al cerrar la prueba (RF-33 · P2: al cerrar la prueba solo `prueba_terminada`, de RF-33).
- Borrar cobros, facturas, bitácora de plataforma o avisos viejos (§8). La fila «Bitácora de plataforma» de
  `PRIVACIDAD.md` §4 no cambia.
- Un programador dentro del proceso (`setInterval`, una dependencia de cron) o una dependencia nueva: la hora la pone
  quien llama (diseño §12). Importar el workflow de n8n (§8).
- Cambiar `ipPermitida`, `exigirIp` o la sesión de operador; sacar de la regla de IP cualquier otra ruta `plataforma/…`.
- Pantallas, el SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md`, `capabase_core/README.md` y
  `app/api/[...path]/route.ts` de los nichos: la tanda es solo backend (`issue.md:17`).
- Tocar `capabase_core/src/util/chile.ts`: el día y la hora de Santiago del candado se calculan en `tareas/tareas.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/tareas/tareas.ts` | crear | `TAREAS` (nombre y frecuencia, en orden), `claveCandado(tarea, frecuencia, ahora)`, la constante del 401 «No autorizado», la comprobación del Bearer contra `CAPABASE_CRON_SECRET` y la clase `Tareas` (`new Tareas({ store, cuerpos })`, `correr(ahora = new Date(), { solo?: "diarias" })` → `{ tareas: ResumenTarea[] }`) |
| `capabase_core/src/tareas/prueba.ts` | crear | `cerrarPruebas({ store, suscripciones }, ahora)` → `{ suspendidas }`: el único cierre de prueba |
| `capabase_core/src/tareas/cuota.ts` | crear | Cuerpo de `cuota`: `cuota_100` o `cuota_80` (solo el más alto) a los admins |
| `capabase_core/src/tareas/limpieza.ts` | crear | Cuerpo de `limpieza`: llama a los tres borrados de `auth/` y junta el detalle |
| `capabase_core/src/auth/tokens.ts` | modificar | Borrar los tokens vencidos a `ahora`; devuelve cuántos |
| `capabase_core/src/auth/sesiones.ts` | modificar | Borrar las sesiones vencidas hace más de 30 días a `ahora`; devuelve cuántas |
| `capabase_core/src/auth/intentos.ts` | modificar | Borrar los intentos viejos a `ahora`; devuelve cuántos |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | Un método que pasa de `prueba` a `suspendida (fin_prueba)` en un solo `update` con la regla (`estado` y `pruebaHasta` ≤ `ahora`) dentro; devuelve si cambió |
| `capabase_core/src/plataforma/operadores.ts` | modificar | Solo el comentario de cabecera (línea 15): `POST plataforma/tareas` queda fuera de `CAPABASE_OPERADOR_IPS` |
| `capabase_core/src/engine/capabase.ts` | modificar | `readonly tareas: Tareas` con los 8 cuerpos conectados; `init()` corre las diarias pendientes en lugar de llamar solo a `purgeExpired` |
| `capabase_core/src/api/rutas.ts` | modificar | `opr("POST", "plataforma/tareas", false)` |
| `capabase_core/src/api/handler.ts` | modificar | Acción de `POST plataforma/tareas` en `operadorSinSesion`, atendida antes de `exigirIp`: 404 sin variable, 401 sin Bearer válido, 200 con el resumen |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | §4: purga diaria y plazos de sesiones, enlaces e intentos (C28) |
| `capabase_core/test/tareas.test.ts` | crear | Pruebas de C1..C27 (`MemoryStore`, reloj fijo o `ahora` explícito, correo doble, sin red) |
| `capabase_core/test/integracion-consola.test.ts` | modificar | Solo las cuentas de «C12 · la consola rechaza la sesión de una empresa» (líneas 145-152): 28 rutas `plataforma/…`, 6 sin sesión de operador (las 5 de `plataforma/auth/` y `POST plataforma/tareas`), 22 con sesión; el recorrido de 401 no cambia |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/22/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (solo lo propio de esta tarea). Datos comunes de prueba: secreto `cron-prueba-0000-0000` (valor
inventado, `vi.stubEnv("CAPABASE_CRON_SECRET", …)`); `CAPABASE_APP_URL=https://app.prueba.test`;
`CAPABASE_OPERADOR_IPS` vacía salvo en C12; empresa A «Empresa Prueba» con un admin (`admin@prueba.test`) y un miembro
no admin (`miembro@prueba.test`); plan `inicial` «Inicial» (30 trabajos/mes, sembrado por RF-10). «Avisos de A» = la
colección `avisos` de `store.paraEmpresa(A)`. Las pruebas de los cuerpos (C19–C27) pasan `ahora` en noviembre de 2026,
distinto del día real, para no chocar con el candado que deja el arranque.

*Lista y candado (`Tareas` con cuerpos espía `vi.fn()` que devuelven `{}`)*
- **C1** · Dado el módulo `capabase_core/src/tareas/tareas.ts` · Cuando se lee `TAREAS` · Entonces es exactamente
  `[{ nombre: "purga", frecuencia: "diaria" }, { nombre: "prueba", frecuencia: "diaria" }, { nombre: "cobros", frecuencia:
  "diaria" }, { nombre: "morosidad", frecuencia: "diaria" }, { nombre: "cuota", frecuencia: "diaria" }, { nombre:
  "bienvenida", frecuencia: "diaria" }, { nombre: "avisos", frecuencia: "horaria" }, { nombre: "limpieza", frecuencia:
  "diaria" }]`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C1 · las 8 tareas de RF-28 en orden»
- **C2** · Dado `claveCandado` · Cuando se llama con `("purga", "diaria", 2026-11-21T02:30:00.000Z)`, `("avisos",
  "horaria", 2026-11-21T02:30:00.000Z)`, `("purga", "diaria", 2026-11-21T03:00:00.000Z)`, `("avisos", "horaria",
  2026-11-21T03:00:00.000Z)` y `("purga", "diaria", 2026-07-15T03:30:00.000Z)` · Entonces devuelve `"purga:2026-11-20"`,
  `"avisos:2026-11-20T23"`, `"purga:2026-11-21"`, `"avisos:2026-11-21T00"` y `"purga:2026-07-14"` (horario de verano e
  invierno de Santiago, con `TZ=UTC`)
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C2 · el candado usa el día y la hora de Santiago»
- **C3** · Dado un `MemoryStore` sin `tareas_corridas` · Cuando se llama `correr(2026-11-20T15:10:00.000Z)` · Entonces
  cada uno de los 8 cuerpos se llama una vez con ese `ahora`; el resultado es `{ tareas: [...] }` con 8 entradas en el orden
  de C1, cada una `{ tarea, frecuencia, estado: "corrida" }`; y `tareas_corridas` tiene exactamente los ids
  `purga:2026-11-20`, `prueba:2026-11-20`, `cobros:2026-11-20`, `morosidad:2026-11-20`, `cuota:2026-11-20`,
  `bienvenida:2026-11-20`, `avisos:2026-11-20T12` y `limpieza:2026-11-20`, cada uno con `resultado: "ok"` y `inicio` y
  `fin` como texto ISO
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C3 · la primera corrida corre todo y deja el candado»
- **C4** · Dado el store como queda en C3 · Cuando se llama `correr` con `2026-11-20T15:40:00.000Z`, después con
  `2026-11-20T16:10:00.000Z` y después con `2026-11-21T15:10:00.000Z` · Entonces en la primera ningún cuerpo se llama y las
  8 entradas son `saltada`; en la segunda solo se llama `avisos` (`corrida`) y las otras 7 son `saltada`; en la tercera se
  llaman los 8 (`corrida`)
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C4 · una vez por día y por hora»
- **C5** · Dado un `MemoryStore` vacío · Cuando se llaman a la vez `Promise.all([correr(x), correr(x)])` con
  `x = 2026-11-20T15:10:00.000Z` · Entonces cada cuerpo se llama exactamente una vez y, por tarea, un resultado la trae
  `corrida` y el otro `saltada`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C5 · dos llamadas a la vez corren cada tarea una vez»
- **C6** · Dado que el cuerpo de `cuota` lanza `new Error("falla de prueba 123")` y `console.error` espiado · Cuando se
  llama `correr(2026-11-20T15:10:00.000Z)` y después otra vez con `2026-11-20T15:20:00.000Z` · Entonces en la primera
  `cuota` es `{ tarea: "cuota", frecuencia: "diaria", estado: "error" }` sin `detalle`, las otras 7 son `corrida`,
  `JSON.stringify` del resultado no contiene «falla de prueba 123», `tareas_corridas` no tiene `cuota:2026-11-20` y
  `console.error` se llamó con un texto que contiene «cuota»; en la segunda el cuerpo de `cuota` se llama de nuevo
  (2 llamadas en total) y las otras 7 son `saltada` · **Respuesta:** issue.md §Respuestas RF-28 · P3
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C6 · una tarea con error no frena a las demás y se reintenta»
- **C7** · Dado un `MemoryStore` vacío · Cuando se llama `correr(2026-11-20T15:10:00.000Z, { solo: "diarias" })` ·
  Entonces el resultado trae 7 entradas (todas menos `avisos`), el cuerpo de `avisos` no se llama y `tareas_corridas` no
  tiene ningún id que empiece con `avisos:`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C7 · solo las diarias»
- **C8** · Dado `tareas_corridas` con `{ id: "purga:2026-11-20", tarea: "purga", inicio: "2026-11-20T15:00:00.000Z" }`
  sin `fin` (otro servidor la está corriendo) · Cuando se llama `correr` con `2026-11-20T15:10:00.000Z`, después con
  `2026-11-21T02:30:00.000Z` (aún 20 de noviembre en Santiago) y después con `2026-11-21T15:10:00.000Z` · Entonces en las
  dos primeras el cuerpo de `purga` no se llama y su entrada es `saltada`; en la tercera se llama una vez y es `corrida`
  · **Respuesta:** issue.md §Respuestas RF-28 · P3
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C8 · un candado sin fin se respeta hasta el día siguiente»

*La ruta (`createHandlers(app)` con `Request` estándar; reloj fijo con `vi.setSystemTime(2026-11-20T15:10:00.000Z)`
antes de crear el motor)*
- **C9** · Dado `CAPABASE_CRON_SECRET` sin definir, y en otro caso `""` y en otro `"   "` · Cuando llega `POST
  /api/plataforma/tareas` con `Authorization: Bearer cron-prueba-0000-0000` · Entonces responde 404 con
  `{ "error": "Ruta no encontrada" }` y `tareas_corridas` no tiene `avisos:2026-11-20T12`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C9 · sin el secreto la ruta no existe»
- **C10** · Dado `CAPABASE_CRON_SECRET=cron-prueba-0000-0000` · Cuando llega `POST /api/plataforma/tareas` sin
  `Authorization`; con `Bearer cron-prueba-0000-0001` (mismo largo); con `Bearer otro`; y con `Bearer <token de la sesión
  del admin de A>` · Entonces las cuatro responden 401 con el cuerpo exacto `{ "error": "No autorizado" }`, ninguna
  responde 500 y `tareas_corridas` no tiene `avisos:2026-11-20T12` · **Respuesta:** issue.md §Respuestas RF-28 · P2
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C10 · sin el Bearer del secreto, 401 No autorizado sin efectos»
- **C11** · Dado `CAPABASE_CRON_SECRET=cron-prueba-0000-0000` y el motor listo (el arranque ya corrió las diarias de
  `2026-11-20`) · Cuando llega `POST /api/plataforma/tareas` con `Authorization: Bearer cron-prueba-0000-0000` y después
  otra vez igual · Entonces la primera responde 200 con `{ "tareas": [...] }` de 8 entradas en el orden de C1, las 7
  diarias `saltada` y `avisos` `corrida`; la segunda responde 200 con las 8 `saltada`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C11 · el Bearer correcto corre lo pendiente y responde el resumen»
- **C12** · Dado `CAPABASE_OPERADOR_IPS=10.0.0.1` · Cuando llegan, todas con `x-real-ip: 10.0.0.2`: (a) `POST
  /api/plataforma/tareas` con `CAPABASE_CRON_SECRET=cron-prueba-0000-0000` y `Bearer cron-prueba-0000-0000`; (b) la misma
  con `Bearer cron-prueba-0000-0001`; (c) la misma sin `CAPABASE_CRON_SECRET`; (d) `POST /api/plataforma/auth/login` con
  `{ "email": "op@prueba.test", "password": "x" }` · Entonces (a) responde 200 con el resumen; (b) 401
  `{ "error": "No autorizado" }`; (c) 404 `{ "error": "Ruta no encontrada" }`; (d) 404 `{ "error": "Ruta no encontrada" }`
  (las demás rutas `plataforma/…` siguen la lista de IP) · **Respuesta:** issue.md §Respuestas RF-28 · P1
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C12 · la ruta de tareas queda fuera de la lista de IP»
- **C13** · Dado `RUTAS` · Cuando se filtra por el patrón `plataforma/tareas` · Entonces hay exactamente una ruta,
  `{ metodo: "POST", sesion: false, operador: true }`, y `createHandlers(app)` no lanza; y la prueba «C12 · la consola
  rechaza la sesión de una empresa» de `integracion-consola.test.ts` sigue en verde con 28 rutas `plataforma/…`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C13 · la ruta está en RUTAS con su marca» y
  `pnpm --filter @capabase/core test -- integracion-consola` en verde
- **C14** · Dado el código de `capabase_core/src/tareas/tareas.ts` · Cuando se busca `timingSafeEqual` · Entonces aparece
  al menos una vez (la comparación del Bearer es en tiempo constante; la diferencia de tiempo no se puede medir con vitest
  de forma estable)
  · **Verifica:** `grep -c "timingSafeEqual" capabase_core/src/tareas/tareas.ts` → 1 o más
- **C15** · Dado `capabase_core/src` · Cuando se busca el texto del 401 · Entonces
  `grep -rn '"No autorizado"' capabase_core/src` da exactamente 1 línea y está en `capabase_core/src/tareas/tareas.ts` (hoy
  da 0: medido con Grep) · **Respuesta:** issue.md §Respuestas RF-28 · P2
  · **Verifica:** el `grep` de arriba
- **C16** · Dado `capabase_core/src/plataforma/operadores.ts` · Cuando se busca la excepción en su comentario · Entonces
  `grep -n "plataforma/tareas" capabase_core/src/plataforma/operadores.ts` da al menos 1 línea, dentro del comentario de
  cabecera (antes de la primera línea `import`) (hoy da 0: medido con Grep) · **Respuesta:** issue.md §Respuestas RF-28 · P1
  · **Verifica:** el `grep` de arriba

*Arranque*
- **C17** · Dado un `MemoryStore` vacío y el reloj fijo en `2026-11-20T15:10:00.000Z` · Cuando se crea un `Capabase` con
  ese store y se espera `whenReady()`, y después se crea otro `Capabase` con el mismo store y se espera su `whenReady()` ·
  Entonces tras el primero `tareas_corridas` tiene exactamente los 7 ids diarios `<tarea>:2026-11-20` y ninguno que empiece
  con `avisos:`; tras el segundo el registro `purga:2026-11-20` conserva el mismo `inicio` y no hay registros nuevos
  · **Respuesta:** issue.md §Respuestas RF-28 · P4
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C17 · al arrancar corren las diarias pendientes una vez»
- **C18** · Dado un `MemoryStore` vacío, el reloj fijo en `2026-11-20T15:10:00.000Z`,
  `vi.spyOn(Capabase.prototype, "purgeExpired").mockRejectedValue(new Error("falla de arranque 456"))` y `console.error`
  espiado · Cuando se crea un `Capabase` con ese store y se espera `whenReady()` · Entonces `whenReady()` se resuelve sin
  lanzar, `tareas_corridas` tiene los 6 ids diarios `<tarea>:2026-11-20` sin `purga:2026-11-20`, `console.error` se llamó
  con un texto que contiene «purga», y `GET /api/health` responde 200 · **Respuesta:** issue.md §Respuestas RF-28 · P4
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C18 · una tarea que falla al arrancar no impide que el motor quede listo»

*Cuerpos (motor real con `MemoryStore`; se llama `app.tareas.correr(ahora)`)*
- **C19** · Dado A en `prueba` con `pruebaHasta: "2026-11-10T12:00:00.000Z"`, B en `prueba` con `pruebaHasta:
  "2026-11-12T12:00:00.000Z"`, C `activa` con `pruebaHasta: "2026-11-01T12:00:00.000Z"` y `periodoFin:
  "2026-12-31T12:00:00.000Z"`, y D `suspendida` con `suspendidaPor: "operador"` y `pruebaHasta: "2026-11-01T12:00:00.000Z"` ·
  Cuando se corre con `ahora = 2026-11-09T15:00:00.000Z` y después con `ahora = 2026-11-10T15:00:00.000Z` · Entonces tras la
  primera A sigue `prueba`; tras la segunda A queda `suspendida` con `suspendidaPor: "fin_prueba"` y la entrada `prueba`
  trae `detalle: { suspendidas: 1 }`; B sigue `prueba`, C `activa` y D `suspendida` con `suspendidaPor: "operador"`;
  `GET account` con la sesión del admin de A responde 200 con `estado: "suspendida"` y `motivoSuspension: "fin_prueba"`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C19 · la prueba vencida queda suspendida (fin_prueba)»
- **C20** · Dado un `MemoryStore` con A en `prueba` y `pruebaHasta: "2026-11-10T12:00:00.000Z"` y `suscripciones = new
  Suscripciones(store)` · Cuando se importa `cerrarPruebas` de `capabase_core/src/tareas/prueba.ts` y se llama dos veces
  con `({ store, suscripciones }, 2026-11-10T15:00:00.000Z)` · Entonces la primera devuelve `{ suspendidas: 1 }` y deja A
  `suspendida (fin_prueba)`, y la segunda devuelve `{ suspendidas: 0 }` sin cambiar A · **Respuesta:** issue.md
  §Respuestas RF-33 · P1
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C20 · cerrarPruebas es el cierre único y no repite»
- **C21** · Dado A con plan `inicial` y 23 trabajos con `createdAt` en noviembre de 2026 · Cuando se corre con `ahora =
  2026-11-15T15:00:00.000Z`; se agrega 1 trabajo y se corre con `2026-11-16T15:00:00.000Z`; se corre con
  `2026-11-17T15:00:00.000Z`; se agregan 6 y se corre con `2026-11-18T15:00:00.000Z` · Entonces tras la primera no hay
  avisos `cuota_80` ni `cuota_100` en A; tras la segunda hay exactamente 2 `cuota_80` del admin (canal `app` y `correo`),
  ninguno del miembro, con asunto «Usaste el 80 % de tu plan este mes» y cuerpo «Empresa Prueba usó 24 de 30 trabajos del
  plan Inicial este mes. Puedes cambiar de plan en https://app.prueba.test/configuracion/plan.»; tras la tercera siguen 2;
  tras la cuarta hay 2 `cuota_100` con asunto «Usaste el 100 % de tu plan este mes» y cuerpo que contiene «usó 30 de 30
  trabajos», y los `cuota_80` siguen siendo 2
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C21 · avisos de cuota al 80 % y al 100 %, una vez por mes»
- **C22** · Dado A con plan `inicial`, 30 trabajos de noviembre de 2026 y sin avisos de cuota, y E «Otra Empresa» con plan
  `inicial` y 24 trabajos de octubre de 2026 · Cuando se corre con `ahora = 2026-11-20T15:00:00.000Z` · Entonces A tiene 0
  `cuota_80` y 2 `cuota_100` del admin, y E no tiene avisos de cuota (sus trabajos son de otro mes)
  · **Respuesta:** issue.md §Respuestas RF-28 · P5
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C22 · cuota avisa solo el umbral más alto y el mes de Santiago»
- **C23** · Dado `ahora = 2026-11-20T15:00:00.000Z`; en `tokens`: t1 `expira: "2026-11-20T14:59:00.000Z"`, t2
  `expira: "2026-11-21T15:00:00.000Z"`, t3 `usado: true` con `expira: "2026-11-20T18:00:00.000Z"` y t4 `anulado: true`
  con `expira: "2026-11-01T00:00:00.000Z"`; en `sesiones`: s1 `expira: "2026-10-20T14:00:00.000Z"`, s2 `expira:
  "2026-10-22T15:00:00.000Z"`, s3 `revocada: "2026-10-01T00:00:00.000Z"` con `expira: "2026-10-15T00:00:00.000Z"` y s4
  `expira: "2026-12-01T00:00:00.000Z"`; en `intentos` (epoch ms): i1 `desde` = ahora − 16 min y `bloqueadoHasta: null`, i2
  `desde` = ahora − 5 min, i3 `desde` = ahora − 20 min con `bloqueadoHasta` = ahora + 10 min, i4 `desde` = ahora − 40 min
  con `bloqueadoHasta` = ahora − 10 min · Cuando se corre con ese `ahora` · Entonces quedan solo t2, t3, s2, s4, i2 e i3, y
  la entrada `limpieza` trae `detalle: { tokens: 2, sesiones: 2, intentos: 2 }`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C23 · limpieza de tokens, sesiones e intentos»
- **C24** · Dado `vi.spyOn(app.avisos, "reintentar").mockResolvedValue({ intentados: 3 })` · Cuando se corre con `ahora =
  2026-11-20T15:00:00.000Z` · Entonces `reintentar` se llamó una vez con un `Date` igual a ese `ahora` y la entrada
  `avisos` es `{ tarea: "avisos", frecuencia: "horaria", estado: "corrida", detalle: { intentados: 3 } }`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C24 · la tarea horaria reintenta los correos»
- **C25** · Dado A con `retentionDays: 30`, un trabajo con `updatedAt` = reloj real − 40 días y otro con reloj real − 5
  días (insertados después de `whenReady()`) · Cuando se corre con `ahora = 2026-11-10T15:00:00.000Z` · Entonces el
  primero ya no existe, el segundo sí, y la entrada `purga` es `corrida`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C25 · la purga de retención corre como tarea»
- **C26** · Dado sin `CAPABASE_COBRO` (cobro manual) y sin `CAPABASE_DIAS_GRACIA`: A `activa` con `periodoFin:
  "2026-11-01T12:00:00.000Z"` y B «Otra Empresa» en `pago_pendiente` con `morosaDesde: "2026-10-20T12:00:00.000Z"` ·
  Cuando se corre con `ahora = 2026-11-02T15:00:00.000Z` · Entonces A queda `pago_pendiente` con `morosaDesde:
  "2026-11-02T15:00:00.000Z"`, B queda `suspendida` con `suspendidaPor: "impago"`, y las entradas `cobros` y `morosidad`
  son `corrida` (une esta RF con `01-spec-RF-23.md` §3 SÍ «Tarea `cobros`» y «Tarea `morosidad`»)
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C26 · cobros y morosidad corren las funciones de RF-23»
- **C27** · Dado A en `prueba` recién creada (`POST auth/register`) · Cuando se corre con `ahora =
  2026-11-20T15:00:00.000Z` · Entonces las 8 entradas son `corrida` (ninguna `error`), incluida `bienvenida`, y A sigue en
  `prueba`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C27 · el motor corre las 8 tareas con sus cuerpos reales»

*Documento*
- **C28** · Dado `capabase_core/docs/PRIVACIDAD.md` · Cuando se buscan las filas nuevas de §4 · Entonces
  `grep -nE '^\| (Sesiones|Enlaces de un solo uso|Intentos fallidos de ingreso) \|.*limpieza' capabase_core/docs/PRIVACIDAD.md`
  da exactamente 3 líneas, todas entre `## 4.` y `## 5.`, y `grep -n 'tarea diaria \`purga\`' capabase_core/docs/PRIVACIDAD.md`
  da 1 línea en la fila de trabajos de §4 (hoy ambas búsquedas dan 0: medido con Grep)
  · **Verifica:** los dos `grep` de arriba

Comando del bloque: `pnpm --filter @capabase/core test -- tareas integracion-consola` (en la nube, antes:
`test -d node_modules || pnpm install --frozen-lockfile`, FA-138). La suite completa del núcleo sigue en verde
(`pnpm --filter @capabase/core test`), en especial `aislamiento.test.ts` (`tareas_corridas` es global y se abre con un
literal; ninguna colección de `POR_EMPRESA` fuera de `paraEmpresa`), `operadores.test.ts` › «C19 · solo desde las IP
permitidas» (sus rutas siguen la lista de IP) y «C25» (toda ruta `plataforma/…` con `operador: true`). Diff del bloque
para el auditor:
`git diff origin/dev...HEAD -- 'capabase_core/src/tareas/**' 'capabase_core/src/auth/**' 'capabase_core/src/api/**' 'capabase_core/src/plataforma/**' 'capabase_core/src/engine/**' 'capabase_core/docs/PRIVACIDAD.md' 'capabase_core/test/tareas.test.ts' 'capabase_core/test/integracion-consola.test.ts' ':(exclude).fabrica'`.

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** `limpieza` **borra** registros de `tokens`, `sesiones` e `intentos` en la base real
  de cada ambiente (C23 fija los bordes: un token usado sin vencer, una sesión vencida hace 29 días y un intento bloqueado
  se quedan); `cuota` envía **correos** a los admins (irreversible si `CORREO_PROVEEDOR` está configurado); `prueba`
  **suspende** cuentas (reversible solo por un operador o un pago). Al desplegar en `dev`, la primera corrida al arrancar
  suspende de una vez toda prueba ya vencida. Las pruebas usan `MemoryStore`, correo doble y datos inventados; nunca la base
  ni el correo reales.
- **Riesgo de seguridad:** una ruta nueva sin sesión y **fuera de la lista de IP** (Respuesta RF-28 · P1): su única llave
  es `CAPABASE_CRON_SECRET` (Doppler, nunca en el repo ni en un log), así que un secreto corto o filtrado expone la ruta
  desde cualquier IP. Sin la variable la ruta no existe (C9, C12 c); el 401 es un texto fijo que no revela el secreto
  (C10); el resumen no trae mensajes de error ni datos de empresas (C6). El revisor-seguridad mira que el secreto no se
  imprima, que la ruta no acepte la cookie ni el token de una sesión y que la excepción de IP valga solo para
  `POST plataforma/tareas` (C12 d).
- **Riesgo de la suite:** la corrida al arrancar corre ahora en cada `new Capabase(...)` de las pruebas existentes. Si una
  prueba existente siembra una prueba vencida antes de crear el motor, la verá suspendida. Si eso pasa, el archivo de esa
  prueba se agrega como fila de §4 antes de tocarlo (FA-128), no se cambia de paso.
- **Nivel esperado: alto.** `capabase_core/src/api/**`, `src/auth/**`, `src/engine/**`, `src/plataforma/**` y
  `src/tareas/**` son alto por `riesgo.reglas_proyecto` de `factory.config.json` y la skill `reglas-proyecto`
  (revisor-riesgo); la tanda completa ya es alta. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · Candado: id `<tarea>:<AAAA-MM-DD>` o `<tarea>:<AAAA-MM-DD>T<HH>` (día y hora de 00 a 23 de Santiago), tomado
  con un `insert` que falla con «Duplicado» si ya existe (`store/file-store.ts`, `store/postgres-store.ts`), como
  `Suscripciones.crearPrueba` (`plataforma/suscripciones.ts:50-56`). Fuente: RF-28 y diseño §3.
- **S2** · Todos los cuerpos son idempotentes (avisos por clave de RF-25, cambios de estado con la regla dentro del
  `update`, borrados por fecha), así reintentar una tarea con error en la llamada siguiente no duplica efectos. Fuente:
  RF-25 y Respuesta RF-28 · P3.
- **S3** · Los cuerpos no llaman a `whenReady()` (se esperaría a sí mismo dentro de `init()`). Fuente: Respuesta
  RF-28 · P4 y `engine/capabase.ts:226-247`.
- **S4** · `cuota`: `porcentaje` es el umbral (80 o 100), no el uso exacto; período = mes de Santiago; `{enlace}` =
  `CAPABASE_APP_URL` + `/configuracion/plan`, igual que `plataforma/acciones.ts`. Fuente: RF-30, RF-12, RF-25.
- **S5** · `prueba`: «al vencer» = `pruebaHasta` ≤ `ahora` con la cuenta aún en `prueba` (una cuenta que ya contrató está
  `activa`; C19 la incluye con una `pruebaHasta` pasada). La firma `cerrarPruebas({ store, suscripciones }, ahora)` →
  `{ suspendidas }` es la que RF-33 reutiliza desde `bienvenida/secuencia.ts`. Fuente: RF-11, diseño §12, Respuesta
  RF-33 · P1.
- **S6** · `limpieza`: «tokens vencidos» = `expira` ≤ `ahora` en cualquier estado; «intentos viejos» = los que `fallo()` ya
  reiniciaría (`auth/intentos.ts`), así borrarlos no cambia el bloqueo; «sesiones vencidas hace más de 30 días» =
  `expira` < `ahora` − 30 días. Los límites de reenvío que cuentan tokens (`cuentas/recuperacion.ts`, 1 h;
  `cuentas/verificacion.ts`, 60 s) miran ventanas más cortas que la vida de esos tokens: no se debilitan. El paso `equipo`
  de la bienvenida no depende de los tokens tras la limpieza (marca `equipoHecho`, `issue.md:70`, de RF-33/INT-1). Fuente:
  RF-28 y el código citado.
- **S7** · `cobros` y `morosidad` existen en `capabase_core/src/cobro/morosidad.ts` con `ahora` como parámetro cuando se
  construya este bloque (bloque 3 antes que el 4; `01-spec-RF-23.md` §4 y S6). Si quedaron con otro nombre, solo cambia el
  `import` de `engine/capabase.ts`.
- **S8** · `ahora` de la ruta y del arranque = reloj del servidor (`new Date()`); las pruebas lo fijan con
  `vi.setSystemTime` o lo pasan a `correr`.

## 7. Preguntas abiertas
Ninguna. Las cinco de la versión anterior (RF-28 · P1–P5) las respondió smorales-ia en `issue.md` §Respuestas y están
aplicadas en §3 y en C6, C8, C10, C12, C15–C18, C20 y C22.

## 8. Fuera de la Spec
- La excepción de `POST plataforma/tareas` a `CAPABASE_OPERADOR_IPS` la fija la Respuesta RF-28 · P1, no el texto de
  RF-14 ni de RF-28 (RF-14: «Con `CAPABASE_OPERADOR_IPS`, solo esas IP»). Se construye así; conviene que la Spec lo recoja
  en RF-28 en su próxima versión (decisión de smorales-ia, no de esta tarea).
- Plazo de borrado de cobros, facturas y bitácora de plataforma: la tanda A lo dejó a «la tarea de limpieza»
  (`01-spec-RF-16.md`; `PRIVACIDAD.md` §4 fila «Bitácora de plataforma»), pero RF-28 solo nombra tokens, intentos y
  sesiones. No entra; queda como decisión pendiente para smorales-ia.
- Importar el workflow de n8n que llama a la ruta cada hora y cargar `CAPABASE_CRON_SECRET` en Doppler
  (`capa_estructura_sass/02-plan-construccion-tandas.md`): trabajo manual del responsable después de la tanda.
- Avisar a Sentry cuando una tarea falla: el núcleo no tiene ayudante de Sentry (Grep sin resultados en
  `capabase_core/src`); queda en `console.error`.
