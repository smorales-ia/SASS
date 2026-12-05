# Spec · tarea 22 · RF-28 · Tareas programadas (bloque 4 de la tanda)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #22

## 1. Objetivo
El núcleo gana un punto de entrada para el trabajo periódico de todos los SaaS: `POST plataforma/tareas`, protegido por
un secreto de máquina, corre las 8 tareas de RF-28 (purga, prueba, cobros, morosidad, cuota, bienvenida, avisos y
limpieza), cada una una sola vez por día (o por hora) aunque la llamen varias veces o varios servidores, y responde un
resumen. Al arrancar el servidor corren las diarias pendientes. Lo llama un programador externo (n8n o cron), no una persona.

## 2. Contexto (fuentes)
- **RF-28** (Spec §1.7, Tareas programadas): el requisito completo de esta spec. Sin ⚠ en el mapa (`docs/brain/spec-mapa.md:76`).
- **RF-25** (Spec §1.7): reintentos de correo «en la tarea horaria» (1, 2, 4, 8 y 16 h); ya existe
  `Avisos.reintentar(ahora)` (`capabase_core/src/avisos/avisos.ts:240`), que esta tarea llama.
- **RF-30** (Spec §1.7, tabla «Textos de avisos»): `cuota_80` · `cuota_100` (admins, asunto «Usaste el {porcentaje} % de
  tu plan este mes», cuerpo «{empresa} usó {usados} de {limite} trabajos del plan {plan} este mes. Puedes cambiar de plan
  en {enlace}.»). Ya están en `avisos/catalogo.ts:52-53` y `avisos/textos.ts:20-23,75-76` (medido).
- **RF-11 · RF-13** (Spec §1.4): estado `suspendida` con motivo `fin_prueba`; suspendida = solo lectura.
- **RF-12** (Spec §1.4): trabajos del mes = mes calendario de America/Santiago (`trabajosDelMes`, `plataforma/limites.ts:27`).
- **RF-23** (Spec §1.6): «La tarea diaria `cobros` corre `sincronizar`…»; sus cuerpos `cobros` y `morosidad` los deja
  `01-spec-RF-23.md` §3 SÍ y §4 (`capabase_core/src/cobro/morosidad.ts`), y su §3 NO (línea 55) deja a esta RF el
  endpoint, el candado, la lista, el resumen y la corrida al arrancar.
- **RF-24** (Spec §1.6) y **RF-33** (Spec §1.8): lo que hacen por dentro la tarea al llegar a `periodoFin` con
  cancelación, la tarea `bienvenida` y los avisos de la tarea `prueba` (ver §3 NO).
- **RF-14** (Spec §1.5): con `CAPABASE_OPERADOR_IPS`, solo esas IP; hoy `exigirIp` corre para toda ruta `plataforma/…`
  (`api/handler.ts:368-369`, `plataforma/operadores.ts:15,133`).
- **RF-01 · RF-03** (Spec §1.2): colecciones por empresa solo por `paraEmpresa`; `RUTAS` es la única lista de endpoints
  (`api/rutas.ts`), y el enrutador exige que tabla y acciones calcen (`api/handler.ts:344-352`).
- Lo que la tanda A (#18) dejó a RF-28 (medido con Grep `RF-28` en `.fabrica/tareas/18/01-spec-*.md`): borrar sesiones
  vencidas y su plazo en `PRIVACIDAD.md` §4 (`01-spec-RF-04.md:103`), borrar intentos viejos y su plazo
  (`01-spec-RF-05.md:79-80`), borrar tokens vencidos (`01-spec-RF-06.md:126`, `01-spec-RF-09.md:126`), el fin de la prueba
  (`01-spec-RF-11.md:103`), la tarea horaria `avisos` (`01-spec-RF-25.md:116-117`).
- **ADR-034** (capa estructural propia), **ADR-002** (todo en el núcleo), **ADR-029** (Postgres: el candado tiene que valer
  con varios servidores sobre la misma base).
- Diseño de referencia, no normativo (manda la Spec): `capa_estructura_sass/01-diseno-construccion.md` §12 (tabla de
  tareas y quién llama) y §3 línea 102 (`tareas_corridas`: `id = <tarea>:<fecha Santiago>`, `inicio, fin, resultado`).
- Código medido (FA-48): nada en `capabase_core/src` nombra `plataforma/tareas`, `tareas_corridas` ni
  `CAPABASE_CRON_SECRET` (Grep); hoy la purga corre solo al arrancar, esperada dentro de `init()`
  (`engine/capabase.ts:246`); `tokens`, `sesiones` e `intentos` se abren solo en `auth/tokens.ts:73`,
  `auth/sesiones.ts:43-45` y `auth/intentos.ts:29-31`; `Suscripciones.suspender` existe (`plataforma/suscripciones.ts:75`).
  `capabase_core/test/integracion-consola.test.ts:146-152` cuenta 27 rutas `plataforma/…` (5 sin sesión, todas en
  `plataforma/auth/`): la ruta nueva cambia esas cuentas.

## 3. Alcance
**SÍ**
- `POST plataforma/tareas` en `RUTAS` como ruta del operador sin sesión de operador (`operador: true`, `sesion: false`):
  no pide cookie, la autoriza su `Authorization: Bearer`.
- `CAPABASE_CRON_SECRET` se lee en cada petición; sin la variable (o vacía o solo espacios) la ruta responde 404
  `{ "error": "Ruta no encontrada" }` (el mismo de una ruta inexistente) y no corre nada.
- Con la variable: sin `Authorization`, con otro Bearer (de cualquier largo) o con el token de una sesión, responde 401
  y no corre nada. La comparación del Bearer con el secreto es en tiempo constante (`timingSafeEqual` sobre largos
  iguales, p. ej. sus SHA-256) y un largo distinto no produce 500.
- La lista de RF-28, en su orden y con su frecuencia: `purga`, `prueba`, `cobros`, `morosidad`, `cuota`, `bienvenida`
  (diarias), `avisos` (horaria), `limpieza` (diaria).
- Candado en la colección global `tareas_corridas` (abierta con el literal `"tareas_corridas"`): id
  `<tarea>:<AAAA-MM-DD>` (diaria) o `<tarea>:<AAAA-MM-DD>T<HH>` (horaria), con día y hora de America/Santiago del
  instante `ahora`. Tomar el candado es insertar ese id: si ya existe (corrida o en curso, en este u otro servidor), la
  tarea se salta. Al terminar sin error el registro queda con `tarea`, `inicio`, `fin` (ISO UTC) y `resultado: "ok"`.
- Una tarea que lanza un error queda `error` en el resumen, su registro de candado se borra (la próxima llamada la
  reintenta), el error va a `console.error` con el nombre de la tarea y las demás tareas corren igual. El resumen nunca
  trae el mensaje del error.
- Resumen: `{ "tareas": [ { "tarea", "frecuencia", "estado": "corrida" | "saltada" | "error", "detalle"? } ] }`, una
  entrada por tarea corrida o saltada, en el orden de la lista. La ruta responde 200 con ese cuerpo.
- Al arrancar el servidor (dentro de `init()`, donde hoy corre `purgeExpired`) corren las 7 diarias pendientes (no
  `avisos`) con el mismo candado; un error no impide que el motor quede listo.
- Cuerpos de las tareas que esta RF conecta o crea:
  - `purga`: llama a la purga de retención actual (`purgeExpired`), sin cambiarla.
  - `prueba`: cada suscripción en `prueba` con `pruebaHasta` ≤ `ahora` pasa a `suspendida` con `suspendidaPor:
    "fin_prueba"`, con la regla dentro del mismo `update`; `detalle: { suspendidas: <n> }`. Un error en una empresa no
    detiene a las demás.
  - `cobros` y `morosidad`: llaman a las dos funciones de RF-23 (`cobro/morosidad.ts`) con `ahora`.
  - `cuota`: por cada empresa con plan en el catálogo, con `usados` = trabajos del mes de `ahora` (RF-12) y `limite` =
    `trabajosMes` del plan, emite `cuota_80` si `usados × 100 ≥ 80 × limite` y `cuota_100` si `usados ≥ limite`, con
    `periodo` = mes de Santiago (`AAAA-MM`), `porcentaje` = 80 o 100, `empresa`, `usados`, `limite`, `plan` (nombre) y
    `enlace` = `CAPABASE_APP_URL` + `/configuracion/plan`. La clave de RF-25 evita repetirlo en el mes.
  - `bienvenida`: figura en la lista y toma su candado; en este bloque no hace nada (su cuerpo es de RF-33, §3 NO).
  - `avisos`: llama a `Avisos.reintentar(ahora)`; `detalle: { intentados }` con lo que devuelve.
  - `limpieza`: borra los tokens con `expira` ≤ `ahora` (en cualquier estado), las sesiones con `expira` < `ahora` −
    30 días (revocadas o no) y los intentos cuya ventana venció (`ahora − desde` ≥ 15 min) y sin bloqueo vigente
    (`bloqueadoHasta` nulo o ≤ `ahora`); `detalle: { tokens, sesiones, intentos }` con lo borrado. Cada borrado vive
    en el módulo que abre su colección (`auth/tokens.ts`, `auth/sesiones.ts`, `auth/intentos.ts`).
- `capabase_core/docs/PRIVACIDAD.md` §4: la purga corre también cada día (tarea `purga`) y tres filas nuevas con el plazo
  de sesiones, enlaces de un solo uso e intentos fallidos de ingreso borrados por la tarea `limpieza`.

**NO**
- Los cuerpos de `cobros` y `morosidad` (entrar en mora, avisos del día 3 y 7, suspensión por impago, `sincronizar` de
  las activas) (→ #22 RF-23, bloque 3 · Spec §1.6; `01-spec-RF-23.md` §3 SÍ y §4). Aquí solo se llaman.
- Cerrar en el proveedor la cancelación que llega a `periodoFin` y dejar la cuenta `suspendida (cancelacion)` (→ #22 RF-24,
  bloque 3 · Spec §1.6; sin spec aún: la pide `issue.md:14-15` y la Spec RF-24 dice «al llegar a `periodoFin` la tarea…»).
- Emitir `bienvenida_recordatorio` desde la tarea `bienvenida` y `prueba_por_terminar` / `prueba_terminada` desde la tarea
  `prueba` (→ #22 RF-33, bloque 5 · Spec §1.8; sin spec aún: la pide `issue.md:14-15` y la Spec RF-33 dice «emitidos por
  la tarea `bienvenida` y la tarea `prueba`»). Aquí la suspensión por fin de prueba sí entra; sus avisos no.
- El `sincronizar` de Mercado Pago (→ #22 RF-21, bloque 2 · Spec §1.6).
- Cambiar `purgeExpired`, `Avisos.reintentar`, el catálogo o los textos de avisos (`avisos/catalogo.ts`, `avisos/textos.ts`).
- Emitir `cuenta_suspendida` al cerrar la prueba (RF-28 y RF-33 no lo nombran).
- Borrar cobros, facturas, bitácora de plataforma o avisos viejos (§8). La fila «Bitácora de plataforma» de
  `PRIVACIDAD.md` §4 no cambia.
- Un programador dentro del proceso (`setInterval`, una dependencia de cron) o una dependencia nueva: la hora la pone
  quien llama (diseño §12). Importar el workflow de n8n (§8).
- Pantallas, el SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md` y `app/api/[...path]/route.ts`
  de los nichos: la tanda es solo backend (`issue.md:16`).
- Tocar `capabase_core/src/util/chile.ts`: el día y la hora de Santiago del candado se calculan en `tareas/tareas.ts`.
- Cambiar la regla de IP de los operadores (`exigirIp`) o la sesión de operador (ver P1).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/tareas/tareas.ts` | crear | `TAREAS` (nombre y frecuencia, en orden), `claveCandado(tarea, frecuencia, ahora)`, la comprobación del Bearer contra `CAPABASE_CRON_SECRET` y la clase `Tareas` (`new Tareas({ store, cuerpos })`, `correr(ahora = new Date(), { solo?: "diarias" })` → `{ tareas: ResumenTarea[] }`) |
| `capabase_core/src/tareas/prueba.ts` | crear | Cuerpo de `prueba`: fin de la prueba → `suspendida (fin_prueba)` |
| `capabase_core/src/tareas/cuota.ts` | crear | Cuerpo de `cuota`: `cuota_80` y `cuota_100` a los admins |
| `capabase_core/src/tareas/limpieza.ts` | crear | Cuerpo de `limpieza`: llama a los tres borrados de `auth/` y junta el detalle |
| `capabase_core/src/auth/tokens.ts` | modificar | Borrar los tokens vencidos a `ahora`; devuelve cuántos |
| `capabase_core/src/auth/sesiones.ts` | modificar | Borrar las sesiones vencidas hace más de 30 días a `ahora`; devuelve cuántas |
| `capabase_core/src/auth/intentos.ts` | modificar | Borrar los intentos viejos a `ahora`; devuelve cuántos |
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | Pasar de `prueba` a `suspendida (fin_prueba)` en un solo `update` con la regla (`estado` y `pruebaHasta`) dentro |
| `capabase_core/src/engine/capabase.ts` | modificar | `readonly tareas: Tareas` con los 8 cuerpos conectados; `init()` corre las diarias pendientes en lugar de llamar solo a `purgeExpired` |
| `capabase_core/src/api/rutas.ts` | modificar | `opr("POST", "plataforma/tareas", false)` |
| `capabase_core/src/api/handler.ts` | modificar | Acción de `POST plataforma/tareas` en `operadorSinSesion`: 404 sin variable, 401 sin Bearer válido, 200 con el resumen |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | §4: purga diaria y plazos de sesiones, enlaces e intentos (C24) |
| `capabase_core/test/tareas.test.ts` | crear | Pruebas de C1..C23 (`MemoryStore`, reloj fijo o `ahora` explícito, correo doble, sin red) |
| `capabase_core/test/integracion-consola.test.ts` | modificar | Solo las cuentas de «C12 · la consola rechaza la sesión de una empresa» (líneas 146-152): 28 rutas `plataforma/…`, 6 sin sesión de operador (las 5 de `plataforma/auth/` y `POST plataforma/tareas`), 22 con sesión; el recorrido de 401 no cambia |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 22`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/22/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio** (solo lo propio de esta tarea). Datos comunes de prueba: secreto `cron-prueba-0000-0000` (valor
inventado, `vi.stubEnv("CAPABASE_CRON_SECRET", …)`); `CAPABASE_APP_URL=https://app.prueba.test`;
`CAPABASE_OPERADOR_IPS` vacía salvo en C12; empresa A «Empresa Prueba» con un admin (`admin@prueba.test`) y un miembro
no admin (`miembro@prueba.test`); plan `inicial` «Inicial» (30 trabajos/mes, sembrado por RF-10). «Avisos de A» = la
colección `avisos` de `store.paraEmpresa(A)`. Las pruebas de los cuerpos (C16–C23) pasan `ahora` en noviembre de 2026,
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
  llama `correr(2026-11-20T15:10:00.000Z)` y después otra vez con el mismo instante · Entonces en la primera `cuota` es
  `{ tarea: "cuota", frecuencia: "diaria", estado: "error" }` sin `detalle`, las otras 7 son `corrida`,
  `JSON.stringify` del resultado no contiene «falla de prueba 123», `tareas_corridas` no tiene `cuota:2026-11-20` y
  `console.error` se llamó con un texto que contiene «cuota»; en la segunda el cuerpo de `cuota` se llama de nuevo
  (2 llamadas en total) y las otras 7 son `saltada`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C6 · una tarea con error no frena a las demás y se reintenta»
- **C7** · Dado un `MemoryStore` vacío · Cuando se llama `correr(2026-11-20T15:10:00.000Z, { solo: "diarias" })` ·
  Entonces el resultado trae 7 entradas (todas menos `avisos`), el cuerpo de `avisos` no se llama y `tareas_corridas` no
  tiene ningún id que empiece con `avisos:`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C7 · solo las diarias»
- **C8** · Dado `tareas_corridas` con `{ id: "purga:2026-11-20", tarea: "purga", inicio: "2026-11-20T15:00:00.000Z" }`
  sin `fin` (otro servidor la está corriendo) · Cuando se llama `correr(2026-11-20T15:10:00.000Z)` · Entonces el cuerpo
  de `purga` no se llama y su entrada es `saltada`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C8 · una tarea en curso en otro servidor se salta»

*La ruta (`createHandlers(app)` con `Request` estándar; reloj fijo con `vi.setSystemTime(2026-11-20T15:10:00.000Z)`
antes de crear el motor)*
- **C9** · Dado `CAPABASE_CRON_SECRET` sin definir, y en otro caso `""` y en otro `"   "` · Cuando llega `POST
  /api/plataforma/tareas` con `Authorization: Bearer cron-prueba-0000-0000` · Entonces responde 404 con
  `{ "error": "Ruta no encontrada" }` y `tareas_corridas` no tiene `avisos:2026-11-20T12`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C9 · sin el secreto la ruta no existe»
- **C10** · Dado `CAPABASE_CRON_SECRET=cron-prueba-0000-0000` · Cuando llega `POST /api/plataforma/tareas` sin
  `Authorization`; con `Bearer cron-prueba-0000-0001` (mismo largo); con `Bearer otro`; y con `Bearer <token de la sesión
  del admin de A>` · Entonces las cuatro responden 401 con un cuerpo `{ "error": <texto> }` que no contiene
  «cron-prueba-0000-0000», ninguna responde 500 y `tareas_corridas` no tiene `avisos:2026-11-20T12`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C10 · sin el Bearer del secreto, 401 sin efectos»
- **C11** · Dado `CAPABASE_CRON_SECRET=cron-prueba-0000-0000` y el motor listo (el arranque ya corrió las diarias de
  `2026-11-20`) · Cuando llega `POST /api/plataforma/tareas` con `Authorization: Bearer cron-prueba-0000-0000` y después
  otra vez igual · Entonces la primera responde 200 con `{ "tareas": [...] }` de 8 entradas en el orden de C1, las 7
  diarias `saltada` y `avisos` `corrida`; la segunda responde 200 con las 8 `saltada`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C11 · el Bearer correcto corre lo pendiente y responde el resumen»
- **C12** · Dado `CAPABASE_CRON_SECRET=cron-prueba-0000-0000` y `CAPABASE_OPERADOR_IPS=10.0.0.1` · Cuando llega `POST
  /api/plataforma/tareas` con el Bearer correcto y `x-real-ip: 10.0.0.2`, y después con `x-real-ip: 10.0.0.1` · Entonces
  la primera responde 404 `{ "error": "Ruta no encontrada" }` sin crear `avisos:2026-11-20T12`, y la segunda responde 200
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C12 · la lista de IP de la plataforma también vale aquí»
- **C13** · Dado `RUTAS` · Cuando se filtra por el patrón `plataforma/tareas` · Entonces hay exactamente una ruta,
  `{ metodo: "POST", sesion: false, operador: true }`, y `createHandlers(app)` no lanza; y la prueba «C12 · la consola
  rechaza la sesión de una empresa» de `integracion-consola.test.ts` sigue en verde con 28 rutas `plataforma/…`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C13 · la ruta está en RUTAS con su marca» y
  `pnpm --filter @capabase/core test -- integracion-consola` en verde
- **C14** · Dado el código de `capabase_core/src/tareas/tareas.ts` · Cuando se busca `timingSafeEqual` · Entonces aparece
  al menos una vez (la comparación del Bearer es en tiempo constante; la diferencia de tiempo no se puede medir con vitest
  de forma estable)
  · **Verifica:** `grep -c "timingSafeEqual" capabase_core/src/tareas/tareas.ts` → 1 o más

*Arranque*
- **C15** · Dado un `MemoryStore` vacío y el reloj fijo en `2026-11-20T15:10:00.000Z` · Cuando se crea un `Capabase` con
  ese store y se espera `whenReady()`, y después se crea otro `Capabase` con el mismo store y se espera su `whenReady()` ·
  Entonces tras el primero `tareas_corridas` tiene exactamente los 7 ids diarios `<tarea>:2026-11-20` y ninguno que empiece
  con `avisos:`; tras el segundo el registro `purga:2026-11-20` conserva el mismo `inicio` y no hay registros nuevos
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C15 · al arrancar corren las diarias pendientes una vez»

*Cuerpos (motor real con `MemoryStore`; se llama `app.tareas.correr(ahora)`)*
- **C16** · Dado A en `prueba` con `pruebaHasta: "2026-11-10T12:00:00.000Z"`, B en `prueba` con `pruebaHasta:
  "2026-11-12T12:00:00.000Z"`, C `activa` con `periodoFin: "2026-12-31T12:00:00.000Z"` y D `suspendida` con
  `suspendidaPor: "operador"` y `pruebaHasta: "2026-11-01T12:00:00.000Z"` · Cuando se corre con `ahora =
  2026-11-09T15:00:00.000Z` y después con `ahora = 2026-11-10T15:00:00.000Z` · Entonces tras la primera A sigue `prueba`;
  tras la segunda A queda `suspendida` con `suspendidaPor: "fin_prueba"` y la entrada `prueba` trae `detalle:
  { suspendidas: 1 }`; B sigue `prueba`, C `activa` y D `suspendida` con `suspendidaPor: "operador"`; `GET account` con la
  sesión del admin de A responde 200 con `estado: "suspendida"` y `motivoSuspension: "fin_prueba"`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C16 · la prueba vencida queda suspendida (fin_prueba)»
- **C17** · Dado A con plan `inicial` y 23 trabajos con `createdAt` en noviembre de 2026 · Cuando se corre con `ahora =
  2026-11-15T15:00:00.000Z`; se agrega 1 trabajo y se corre con `2026-11-16T15:00:00.000Z`; se corre con
  `2026-11-17T15:00:00.000Z`; se agregan 6 y se corre con `2026-11-18T15:00:00.000Z` · Entonces tras la primera no hay
  avisos `cuota_80` ni `cuota_100` en A; tras la segunda hay exactamente 2 `cuota_80` del admin (canal `app` y `correo`),
  ninguno del miembro, con asunto «Usaste el 80 % de tu plan este mes» y cuerpo «Empresa Prueba usó 24 de 30 trabajos del
  plan Inicial este mes. Puedes cambiar de plan en https://app.prueba.test/configuracion/plan.»; tras la tercera siguen 2;
  tras la cuarta hay 2 `cuota_100` con asunto «Usaste el 100 % de tu plan este mes» y cuerpo que contiene «usó 30 de 30
  trabajos», y los `cuota_80` siguen siendo 2
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C17 · avisos de cuota al 80 % y al 100 %, una vez por mes»
- **C18** · Dado A con plan `inicial`, 30 trabajos de noviembre de 2026 y sin avisos de cuota, y E «Otra Empresa» con plan
  `inicial` y 24 trabajos de octubre de 2026 · Cuando se corre con `ahora = 2026-11-20T15:00:00.000Z` · Entonces A tiene 2
  `cuota_80` y 2 `cuota_100` del admin, y E no tiene avisos de cuota (sus trabajos son de otro mes)
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C18 · cuota cuenta solo el mes de Santiago y avisa cada umbral»
- **C19** · Dado `ahora = 2026-11-20T15:00:00.000Z`; en `tokens`: t1 `expira: "2026-11-20T14:59:00.000Z"`, t2
  `expira: "2026-11-21T15:00:00.000Z"`, t3 `usado: true` con `expira: "2026-11-20T18:00:00.000Z"` y t4 `anulado: true`
  con `expira: "2026-11-01T00:00:00.000Z"`; en `sesiones`: s1 `expira: "2026-10-20T14:00:00.000Z"`, s2 `expira:
  "2026-10-22T15:00:00.000Z"`, s3 `revocada: "2026-10-01T00:00:00.000Z"` con `expira: "2026-10-15T00:00:00.000Z"` y s4
  `expira: "2026-12-01T00:00:00.000Z"`; en `intentos` (epoch ms): i1 `desde` = ahora − 16 min y `bloqueadoHasta: null`, i2
  `desde` = ahora − 5 min, i3 `desde` = ahora − 20 min con `bloqueadoHasta` = ahora + 10 min, i4 `desde` = ahora − 40 min
  con `bloqueadoHasta` = ahora − 10 min · Cuando se corre con ese `ahora` · Entonces quedan solo t2, t3, s2, s4, i2 e i3, y
  la entrada `limpieza` trae `detalle: { tokens: 2, sesiones: 2, intentos: 2 }`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C19 · limpieza de tokens, sesiones e intentos»
- **C20** · Dado `vi.spyOn(app.avisos, "reintentar").mockResolvedValue({ intentados: 3 })` · Cuando se corre con `ahora =
  2026-11-20T15:00:00.000Z` · Entonces `reintentar` se llamó una vez con un `Date` igual a ese `ahora` y la entrada
  `avisos` es `{ tarea: "avisos", frecuencia: "horaria", estado: "corrida", detalle: { intentados: 3 } }`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C20 · la tarea horaria reintenta los correos»
- **C21** · Dado A con `retentionDays: 30`, un trabajo con `updatedAt` = reloj real − 40 días y otro con reloj real − 5
  días (insertados después de `whenReady()`) · Cuando se corre con `ahora = 2026-11-10T15:00:00.000Z` · Entonces el
  primero ya no existe, el segundo sí, y la entrada `purga` es `corrida`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C21 · la purga de retención corre como tarea»
- **C22** · Dado sin `CAPABASE_COBRO` (cobro manual) y sin `CAPABASE_DIAS_GRACIA`: A `activa` con `periodoFin:
  "2026-11-01T12:00:00.000Z"` y B «Otra Empresa» en `pago_pendiente` con `morosaDesde: "2026-10-20T12:00:00.000Z"` ·
  Cuando se corre con `ahora = 2026-11-02T15:00:00.000Z` · Entonces A queda `pago_pendiente` con `morosaDesde:
  "2026-11-02T15:00:00.000Z"`, B queda `suspendida` con `suspendidaPor: "impago"`, y las entradas `cobros` y `morosidad`
  son `corrida` (une esta RF con RF-23 · C6 y C12)
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C22 · cobros y morosidad corren las funciones de RF-23»
- **C23** · Dado A en `prueba` recién creada (`POST auth/register`) · Cuando se corre con `ahora =
  2026-11-20T15:00:00.000Z` · Entonces las 8 entradas son `corrida` (ninguna `error`), incluida `bienvenida`, y A sigue en
  `prueba`
  · **Verifica:** `capabase_core/test/tareas.test.ts` › «C23 · el motor corre las 8 tareas con sus cuerpos reales»

*Documento*
- **C24** · Dado `capabase_core/docs/PRIVACIDAD.md` · Cuando se buscan las filas nuevas de §4 · Entonces
  `grep -nE '^\| (Sesiones|Enlaces de un solo uso|Intentos fallidos de ingreso) \|.*limpieza' capabase_core/docs/PRIVACIDAD.md`
  da exactamente 3 líneas, todas entre `## 4.` y `## 5.`, y `grep -n 'tarea diaria \`purga\`' capabase_core/docs/PRIVACIDAD.md`
  da 1 línea en la fila de trabajos de §4 (hoy ambas búsquedas dan 0: medido con Grep)
  · **Verifica:** los dos `grep` de arriba

Comando del bloque: `pnpm --filter @capabase/core test -- tareas integracion-consola` (en la nube, antes:
`test -d node_modules || pnpm install --frozen-lockfile`, FA-138). La suite completa del núcleo sigue en verde
(`pnpm --filter @capabase/core test`), en especial `aislamiento.test.ts` (`tareas_corridas` es global y se abre con un
literal; ninguna colección de `POR_EMPRESA` fuera de `paraEmpresa`) y `operadores.test.ts` › «C25» (toda ruta
`plataforma/…` con `operador: true`). Diff del bloque para el auditor:
`git diff origin/dev...HEAD -- 'capabase_core/src/tareas/**' 'capabase_core/src/auth/**' 'capabase_core/src/api/**' ':(exclude).fabrica'`.

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** `limpieza` **borra** registros de `tokens`, `sesiones` e `intentos` en la base real
  de cada ambiente (C19 fija los bordes: un token usado sin vencer, una sesión vencida hace 29 días y un intento bloqueado
  se quedan); `cuota` envía **correos** a los admins (irreversible si `CORREO_PROVEEDOR` está configurado); `prueba`
  **suspende** cuentas (reversible solo por un operador). Al desplegar en `dev`, la primera corrida al arrancar suspende
  de una vez toda prueba ya vencida (hoy siguen en `prueba` con 0 días, `plataforma/cuenta.ts:6`). Las pruebas usan
  `MemoryStore`, correo doble y datos inventados; nunca la base ni el correo reales.
- **Riesgo de seguridad:** una ruta nueva sin sesión: su única llave es `CAPABASE_CRON_SECRET` (Doppler, nunca en el
  repo ni en un log); sin la variable la ruta no existe (C9); el 401 no revela el secreto (C10); el resumen no trae
  mensajes de error ni datos de empresas (C6). El revisor-seguridad mira que el secreto no se imprima y que la ruta no
  acepte la cookie ni el token de una sesión.
- **Riesgo de la suite:** la corrida al arrancar corre ahora en cada `new Capabase(...)` de las pruebas existentes. Si una
  prueba existente siembra una prueba vencida antes de crear el motor, la verá suspendida. Si eso pasa, el archivo de esa
  prueba se agrega como fila de §4 antes de tocarlo (FA-128), no se cambia de paso.
- **Nivel esperado: alto.** `capabase_core/src/api/**`, `src/auth/**`, `src/engine/**`, `src/plataforma/**` y
  `src/tareas/**` son alto por `riesgo.reglas_proyecto` de `factory.config.json` y la skill `reglas-proyecto`
  (revisor-riesgo); la tanda completa ya es alta. Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · Candado: id `<tarea>:<AAAA-MM-DD>` o `<tarea>:<AAAA-MM-DD>T<HH>` (día y hora de 00 a 23 de Santiago), tomado
  con un `insert` que falla con «Duplicado» si ya existe (`store/file-store.ts:67`, `store/postgres-store.ts:189`), como
  `Suscripciones.crearPrueba` (`plataforma/suscripciones.ts:50-56`). Fuente: RF-28 y diseño §3 línea 102.
- **S2** · «Se salta si ya corrió» = hay registro (terminado u otro servidor en curso, C8). Una tarea con error no «corrió»:
  su registro se borra y la próxima llamada la reintenta (C6); todos los cuerpos son idempotentes (avisos por clave de
  RF-25, cambios de estado con la regla dentro del `update`, borrados por fecha). Fuente: RF-28. Ver P3.
- **S3** · Con un Bearer equivocado responde 401 (C10); el texto del error no lo fija la Spec y no es de interfaz (lo lee
  una máquina). Ver P2.
- **S4** · `POST plataforma/tareas` sigue la regla de IP que hoy vale para toda ruta `plataforma/…` (C12). Fuente:
  `api/handler.ts:368-369`, `plataforma/operadores.ts:15`. Ver P1.
- **S5** · Las diarias del arranque se esperan dentro de `init()`, como hoy la purga (`engine/capabase.ts:246`); los
  cuerpos no llaman a `whenReady()` (se esperaría a sí mismo). Fuente: RF-28 «Al arrancar el servidor corren las diarias
  pendientes» y diseño §12 «como hoy la purga». Ver P4.
- **S6** · `cuota`: `porcentaje` es el umbral (80 o 100), no el uso exacto; si en un día se pasa del 80 % al 100 %, salen
  los dos avisos (C18); período = mes de Santiago; `{enlace}` = `CAPABASE_APP_URL` + `/configuracion/plan`, igual que
  `plataforma/acciones.ts:21-25`. Fuente: RF-30 (eventos `cuota_80` · `cuota_100`), RF-12 (mes de Santiago), RF-25
  (clave con período). Ver P5.
- **S7** · `prueba`: «al vencer» = `pruebaHasta` ≤ `ahora` con la cuenta aún en `prueba` (una cuenta que ya contrató está
  `activa`). Fuente: RF-11, diseño §12 (fila `prueba`), `01-spec-RF-11.md:103,279-280`.
- **S8** · `limpieza`: «tokens vencidos» = `expira` ≤ `ahora` en cualquier estado (un usado o anulado sin vencer queda
  hasta vencer; leer uno borrado responde el mismo 410, `auth/tokens.ts:11`); «intentos viejos» = los que `fallo()` ya
  reiniciaría (`auth/intentos.ts:49-50`), así borrarlos no cambia el bloqueo; «sesiones vencidas hace más de 30 días» =
  `expira` < `ahora` − 30 días. Los límites de reenvío que cuentan tokens (`cuentas/recuperacion.ts:53`, 1 h;
  `cuentas/verificacion.ts:73`, 60 s) miran ventanas más cortas que la vida de esos tokens: no se debilitan. Fuente:
  RF-28 y el código citado.
- **S9** · `cobros` y `morosidad` existen en `capabase_core/src/cobro/morosidad.ts` con `ahora` como parámetro cuando se
  construya este bloque (bloque 3 antes que el 4; `01-spec-RF-23.md` §4 y S8). Si quedaron con otro nombre, solo cambia el
  `import` de `engine/capabase.ts`.
- **S10** · `ahora` de la ruta y del arranque = reloj del servidor (`new Date()`); las pruebas lo fijan con
  `vi.setSystemTime` o lo pasan a `correr`.

## 7. Preguntas abiertas
- P1 · ¿La ruta de tareas debe quedar fuera de `CAPABASE_OPERADOR_IPS` (la llama n8n desde otra IP) o sigue la regla de toda
  ruta `plataforma/…`? · **Bloquea:** no (S4: sigue la regla; si `CAPABASE_OPERADOR_IPS` está puesta en un ambiente, la IP
  de n8n tiene que estar en la lista) · **Se resuelve con:** RF-14 y RF-28, respuesta de smorales-ia.
- P2 · ¿Qué texto lleva el 401 de un Bearer equivocado? · **Bloquea:** no (S3; C10 no fija el texto) · **Se resuelve
  con:** RF-28, respuesta de smorales-ia.
- P3 · Una tarea diaria que falla, ¿se reintenta en la próxima llamada horaria (S2) o espera al día siguiente? ·
  **Bloquea:** no (S2) · **Se resuelve con:** RF-28 («se salta si ya corrió»), respuesta de smorales-ia.
- P4 · ¿Las diarias del arranque pueden demorar que el servidor responda (S5, como hoy la purga) o deben correr en
  segundo plano? Con un proveedor de pago lento, `cobros` alarga el arranque del primer despliegue del día. · **Bloquea:**
  no (S5) · **Se resuelve con:** RF-28, respuesta de smorales-ia.
- P5 · Si en un mismo día la empresa pasa del 80 % al 100 %, ¿salen los dos avisos de cuota (S6) o solo el de 100 %? ·
  **Bloquea:** no (S6) · **Se resuelve con:** RF-28 y RF-30, respuesta de smorales-ia.

## 8. Fuera de la Spec
- Plazo de borrado de cobros, facturas y bitácora de plataforma: la tanda A lo dejó a «la tarea de limpieza»
  (`01-spec-RF-16.md:158-159,493-494`; `PRIVACIDAD.md` §4 fila «Bitácora de plataforma»), pero RF-28 solo nombra tokens,
  intentos y sesiones. No entra; queda como decisión pendiente para smorales-ia.
- Importar el workflow de n8n que llama a la ruta cada hora y cargar `CAPABASE_CRON_SECRET` en Doppler
  (`capa_estructura_sass/02-plan-construccion-tandas.md:49`): trabajo manual del responsable después de la tanda.
- Avisar a Sentry cuando una tarea falla: el núcleo no tiene ayudante de Sentry (Grep sin resultados en
  `capabase_core/src`); queda en `console.error`.
