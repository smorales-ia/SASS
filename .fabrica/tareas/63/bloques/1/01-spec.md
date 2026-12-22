# Spec · bloque 1/6 · tareas programadas y salud (tarea 63)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-28 · C1». -->

- **Bloque:** 1/6 · **RF:** RF-28 · **Base:** sí

---

<!-- 01-spec-RF-28.md -->
# Spec · tarea 63 · RF-28 · Tareas programadas y salud (bloque 1 de la tanda, base)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, solo backend) · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #63
- **Reescrita con las Respuestas del issue** (`issue.md` §Respuestas, líneas 39–40: RF-28 · P1 y P2). Los criterios C1–C11
  conservan su número (los cita `01-spec-INT-1.md`); las respuestas entran como C12 y C13.

## 1. Objetivo
Las tareas programadas de RF-28 dejan de depender de un reinicio o de un servicio externo: el propio proceso del servidor
las revisa cada hora con el mismo candado `tareas_corridas` (dos réplicas no repiten) y `POST plataforma/tareas` se
conserva. `GET health` responde aunque las diarias del arranque sigan corriendo (sin base sigue en 500), las demás rutas
siguen como hoy, y el día de America/Santiago se calcula en un solo lugar de `capabase_core/src/util/`. Sirve a todos los
SaaS (núcleo) y a quien opera el despliegue.

## 2. Contexto (fuentes)
- **RF-28** (Spec §1.7, Tareas programadas): lista de 8 tareas, frecuencias (7 diarias, `avisos` horaria), candado en
  `tareas_corridas` con `<tarea>:<fecha America/Santiago>` o por hora, «se salta si ya corrió», resumen por tarea y «al
  arrancar el servidor corren las diarias pendientes». Sin ⚠ en el mapa (`docs/brain/spec-mapa.md:76`).
- **RF-25** (Spec §1.7): los reintentos de correo corren «en la tarea horaria»: sin quien la llame cada hora, no corren.
- **RF-12** (Spec §1.4): mes calendario de America/Santiago (hoy `santiagoMonth`, `util/chile.ts:300`).
- **Pedido** (`issue.md:26`, cuerpo literal): «el proceso del servidor las revisa solo cada hora, con el mismo candado
  `tareas_corridas` de RF-28 (dos réplicas no repiten); `POST plataforma/tareas` se conserva. `GET health` responde al tiro
  aunque las tareas del arranque sigan pendientes. El día en America/Santiago se calcula en un solo lugar de
  `capabase_core/src/util/`». `issue.md:34`: sin dependencias nuevas, solo backend y scripts.
- **Respuestas de esta tanda** (`issue.md` §Respuestas):
  - RF-28 · P1 (`issue.md:39`): «Sin base de datos `GET health` sigue en 500: así el despliegue malo no reemplaza al que
    funciona.» → C12.
  - RF-28 · P2 (`issue.md:40`): «Las demás rutas siguen como hoy; solo `GET health` deja de esperar.» → C13.
- **Respuestas de #22 que siguen vigentes** (`.fabrica/tareas/22/issue.md` §Respuestas): RF-28 · P1 (la ruta fuera de
  `CAPABASE_OPERADOR_IPS`), P2 (401 «No autorizado»), P3 (una tarea con error borra su candado), P4 (las diarias del
  arranque se esperan dentro de `init()`; un error no impide que el motor quede listo). Esta tanda no las cambia.
- **ADR-034** (tareas por endpoint idempotente; `tareas`, `engine`, `api` de riesgo alto) · **ADR-002** (todo en el núcleo).
- **RO-106** (`docs/brain/reglas/capa-servidor.md`): `MemoryStore.insert` sobrescribe un id repetido
  (`store/file-store.ts:143-145`); `PostgresStore.insert` usa `on conflict do nothing` y lanza «Duplicado»
  (`store/postgres-store.ts:186-189`). La garantía entre réplicas se prueba sobre Postgres (PGlite), citando el almacén.
- **RO-99** (`docs/brain/reglas/tests.md`): las pruebas viejas de RF-28 (`capabase_core/test/tareas.test.ts`, C1–C27 de
  #22) siguen en verde sin tocarlas. **RO-118**: `GET health` conserva su fila pública en `RUTAS` (`api/rutas.ts:25`).
- Diseño de referencia, no normativo: `capa_estructura_sass/01-diseno-construccion.md` §12 «Quién la llama» (n8n cada
  hora). El pedido lo reemplaza por la revisión dentro del proceso (§8).
- **Código medido (FA-48, 22-dic-2026, de nuevo al reescribir):**
  - `tareas/tareas.ts:5` dice «La hora la pone quien llama: aquí no hay programador dentro del proceso»; no hay
    `setInterval` ni `unref` en `capabase_core/src` (Grep: 0). El arranque corre `correr(new Date(), { solo: "diarias" })`
    al final de `init()` (`engine/capabase.ts:302`), después de secreto, planes, `operadores.arrancar()`, trabajos
    interrumpidos y cuenta demo (`capabase.ts:286-300`); `this.ready = this.init()` (`capabase.ts:238`).
  - `api/handler.ts:440`: `handle` hace `await app.whenReady()` antes de toda ruta, también `GET health`
    (`handler.ts:147`): hoy `GET health` espera a que terminen las diarias del arranque. Un error del arranque cae en el
    `catch` y responde 500 «Algo no salió bien. Inténtalo de nuevo en unos segundos.» (`handler.ts:481-484`).
  - Día de Santiago calculado en 6 copias fuera de `util/`: `avisos/contrasena.ts:10`, `bienvenida/secuencia.ts:50`,
    `cobro/mercadopago.ts:272`, `cobro/morosidad.ts:74`, `plataforma/soporte.ts:26` (día y `HH:MM`) y
    `tareas/tareas.ts` (día y hora del candado); `util/chile.ts:300` tiene el mes. `grep -rlE "Intl\.DateTimeFormat|timeZone"
    capabase_core/src` da hoy 7 archivos. `plataforma/consola.ts`, `limites.ts`, `cuenta.ts` y `tareas/cuota.ts` ya usan
    `santiagoMonth` de `util/chile.ts` (no cambian, al revés de lo que suponía la recepción).

## 3. Alcance
**SÍ**
- **Día de Santiago en un solo lugar:** `capabase_core/src/util/chile.ts` exporta `santiagoDay(at)` → `"AAAA-MM-DD"` y
  `santiagoDateTime(at)` → `{ dia: "AAAA-MM-DD", hora: "HH" (00–23), minuto: "MM" }`, ambos con `at: Date | string |
  number` y `null` si `at` no es una fecha; `santiagoMonth` sigue igual. Las 6 copias de §2 pasan a usar esas funciones
  (mismo resultado que hoy) y ningún archivo de `capabase_core/src` fuera de `util/chile.ts` crea un
  `Intl.DateTimeFormat` ni nombra `timeZone`.
- **Revisión cada hora dentro del proceso:** cada motor (`Capabase`) revisa las tareas cada hora llamando a
  `this.tareas.correr(ahora)` (las 8 de la lista, con el candado de siempre: las diarias se saltan hasta que cambie el día
  de Santiago, `avisos` corre una vez por hora de Santiago). La primera revisión llega dentro de los primeros 60 minutos
  desde que se crea el motor, nunca en el instante del arranque (al arrancar corren solo las diarias: RF-28, P4 de #22).
- El temporizador de la revisión no mantiene vivo el proceso (`unref()`), y una revisión que falla (también si `correr`
  rechaza) va a `console.error` y no corta las revisiones siguientes ni deja una promesa rechazada sin manejar.
- **Dos réplicas no repiten:** con dos instancias de `Tareas` sobre la misma base Postgres, cada tarea de un período corre
  una sola vez entre las dos (RO-106: lo garantiza el `insert` de `PostgresStore`).
- `POST plataforma/tareas` se conserva igual (Bearer, 404/401, resumen) y comparte el candado con la revisión.
- **Salud sin esperar las tareas:** `GET /api/health` responde 200 con `{ ok: true, pack, ai }` aunque las diarias del
  arranque sigan corriendo; `whenReady()` sigue esperando esas diarias (P4 de #22).
- **Salud sin base sigue en 500** (Respuesta RF-28 · P1): si falla la parte del arranque previa a las diarias (secreto,
  planes, operadores, trabajos interrumpidos, cuenta demo), `GET /api/health` responde como hoy: 500 con
  `{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}`.
- **Las demás rutas siguen como hoy** (Respuesta RF-28 · P2): toda ruta distinta de `GET health` sigue esperando
  `whenReady()`, diarias del arranque incluidas.
- Los comentarios que hoy dicen lo contrario se corrigen: la cabecera de `tareas/tareas.ts` («aquí no hay programador
  dentro del proceso») y el de `readonly tareas` en `engine/capabase.ts:183` («las dispara `POST plataforma/tareas`»).

**NO**
- Tope 413 de la notificación pública de cobro antes de validar la firma (→ #63 RF-21, bloque 2 · Spec §1.6 ·
  `01-spec-RF-21.md` §3 SÍ, «`POST cobro/mercadopago/notificacion` … responde **413**») y tope 413 de las demás rutas que
  reciben archivos (→ #63 RF-22, bloque 4 · Spec §1.6 · `01-spec-RF-22.md` §3 SÍ). `issue.md:28`.
- Los puntos 1–6 de cobro (`issue.md:19-24`): plan equivocado (→ #63 RF-18, bloque 2 · Spec §1.6 · `01-spec-RF-18.md`
  §3 SÍ), doble cobro (→ #63 RF-21, bloque 2 · Spec §1.6 · `01-spec-RF-21.md` §3 SÍ), cancelación errada (→ #63 RF-24,
  bloque 3 · Spec §1.6 · `01-spec-RF-24.md` §3 SÍ), activa sin pago, suspendida con pago y mora falsa (→ #63 RF-23,
  bloque 3 · Spec §1.6 · `01-spec-RF-23.md` §3 SÍ). En `cobro/mercadopago.ts` y `cobro/morosidad.ts` este bloque **solo**
  cambia su `diaEnSantiago` por la función de `util/chile.ts`.
- Alta de operador (→ #63 RF-14, bloque 5 · Spec §1.5 · `01-spec-RF-14.md` §3 SÍ) y `scripts/nuevo-nicho.mjs` (→ #63
  RF-35, bloque 5 · Spec §1.9 · `01-spec-RF-35.md` §3 SÍ). `issue.md:30-32`.
- Cambiar la lista de tareas, sus cuerpos, el candado de `Tareas.tomar`, `exigirSecretoCron`, el texto «No autorizado» o
  la regla de IP de `POST plataforma/tareas`.
- Que otra ruta (pública, con sesión o del operador) deje de esperar las diarias del arranque (Respuesta RF-28 · P2).
- Que `GET health` responda 200 cuando falla el arranque previo a las diarias (Respuesta RF-28 · P1), o cambiar el texto
  del 500.
- Una variable de entorno o una opción de `CapabaseConfig` para apagar o cambiar la frecuencia de la revisión, una
  dependencia de cron o cualquier dependencia nueva (`issue.md:34`).
- Cambiar el cuerpo de `GET health`, su fila en `RUTAS` o agregar rutas.
- Cambiar los cálculos en UTC que no son «día de Santiago» hoy: `engine/data.ts:62-63` (`hoy` de los documentos),
  `engine/capabase.ts:711` (`thisMonth` de `stats`) y `engine/capabase.ts:757` (nombre por defecto de un trabajo). Cambian
  documentos y pantallas: van a §8.
- La Spec (`docs/_md/`), `capa_estructura_sass/01-diseno-construccion.md` §12, `docs/brain/despliegue.md`, el SDK y
  `app/api/[...path]/route.ts` de los nichos.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/util/chile.ts` | modificar | `santiagoDay(at)` y `santiagoDateTime(at)`; el único lugar con `Intl.DateTimeFormat` de Santiago (también el de `santiagoMonth`) |
| `capabase_core/src/avisos/contrasena.ts` | modificar | Quita su `diaEnSantiago`; usa `santiagoDay` |
| `capabase_core/src/bienvenida/secuencia.ts` | modificar | Quita su `diaEnSantiago`; usa `santiagoDay` |
| `capabase_core/src/cobro/mercadopago.ts` | modificar | Solo quita su `diaEnSantiago` (y `fmtDia`); usa `santiagoDay` |
| `capabase_core/src/cobro/morosidad.ts` | modificar | Solo quita su `diaEnSantiago`; usa `santiagoDay` |
| `capabase_core/src/plataforma/soporte.ts` | modificar | Quita `enSantiago` y `fmtSantiago`; usa `santiagoDateTime` (`dia` y `hora:minuto`) |
| `capabase_core/src/tareas/tareas.ts` | modificar | `claveCandado` usa `santiagoDateTime`; comentario de cabecera con la revisión cada hora; si el constructor la pone aquí, el temporizador de la revisión |
| `capabase_core/src/engine/capabase.ts` | modificar | Arranca la revisión cada hora (con `unref()`) al crear el motor; separa la espera del arranque previo a las diarias para que `GET health` no espere las diarias; comentario de `readonly tareas` |
| `capabase_core/src/api/handler.ts` | modificar | `GET health` espera solo el arranque previo a las diarias (con su 500 si falla); las demás rutas siguen esperando `whenReady()` |
| `capabase_core/test/dia-santiago.test.ts` | crear | Pruebas de C1 y C2 |
| `capabase_core/test/tareas-hora.test.ts` | crear | Pruebas de C5–C8 y C10–C13 (MemoryStore y PGlite, temporizadores simulados, sin red) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 63`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Del cambio.** Datos comunes: pack `demo` («Producto Prueba»), `LocalGateway`, correo doble, `secret: "s"`,
`demo: false`, `CAPABASE_CRON_SECRET=cron-prueba-0000-0000` (inventado, `vi.stubEnv`), `CAPABASE_OPERADOR_IPS` vacía.
Reloj de partida `X = 2026-11-20T15:10:00.000Z` (12:10 del 20 de noviembre en Santiago, UTC−3); `H = 3 600 000` ms.
En C5–C8 los temporizadores se simulan **antes** de crear el motor con
`vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout", "setInterval", "clearInterval"] })` y
`vi.setSystemTime(X)`, y el tiempo avanza con `await vi.advanceTimersByTimeAsync(ms)`. «Ids de avisos» = los ids de
`tareas_corridas` que empiezan con `avisos:`, ordenados. En C11–C13 solo se simula `Date`
(`vi.useFakeTimers({ toFake: ["Date"] })` en `X`) y los plazos se miden con `Promise.race` contra un `setTimeout` real.
`GENERICO_500` = el texto exacto `{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}`.

*Día de Santiago en un solo lugar*
- **C1** · Dado `santiagoDay` importado de `capabase_core/src/util/chile.ts` · Cuando se llama con
  `new Date("2026-11-21T02:30:00.000Z")`, con el texto `"2026-11-21T03:00:00.000Z"`, con `new Date("2026-07-15T03:30:00.000Z")`,
  con el número `Date.parse("2026-07-15T04:00:00.000Z")` y con `"no es fecha"` · Entonces devuelve `"2026-11-20"`,
  `"2026-11-21"`, `"2026-07-14"`, `"2026-07-15"` y `null`; y `santiagoMonth(new Date("2026-12-01T02:30:00.000Z"))` sigue
  devolviendo `"2026-11"`
  · **Verifica:** `capabase_core/test/dia-santiago.test.ts` › «C1 · día de Santiago en verano e invierno»
- **C2** · Dado `santiagoDateTime` importado de `capabase_core/src/util/chile.ts` · Cuando se llama con
  `new Date("2026-11-21T02:30:00.000Z")`, `new Date("2026-11-21T03:00:00.000Z")`, `new Date("2026-07-15T03:30:00.000Z")` y
  `"no es fecha"` · Entonces devuelve `{ dia: "2026-11-20", hora: "23", minuto: "30" }`,
  `{ dia: "2026-11-21", hora: "00", minuto: "00" }`, `{ dia: "2026-07-14", hora: "23", minuto: "30" }` y `null`
  · **Verifica:** `capabase_core/test/dia-santiago.test.ts` › «C2 · día, hora y minuto de Santiago»
- **C3** · Dado `capabase_core/src` · Cuando se buscan formateadores de zona horaria · Entonces
  `grep -rlE "Intl\.DateTimeFormat|timeZone" capabase_core/src` da exactamente una línea, `capabase_core/src/util/chile.ts`
  (hoy da 7 archivos: medido con Grep), y `grep -rnE "function (diaEnSantiago|enSantiago)\b" capabase_core/src` da 0
  líneas (hoy 5)
  · **Verifica:** los dos `grep` de arriba
- **C4** · Dado el cambio de C3 · Cuando se corren las pruebas que ya miden esas fechas · Entonces
  `pnpm --filter @capabase/core test -- avisos-textos cobro-mercadopago cobro-morosidad soporte bienvenida-secuencia tareas`
  termina en verde sin cambiar ninguno de esos archivos de prueba (p. ej. «cambió el 4 de diciembre de 2026» y `fecha:
  "2026-12-02"` siguen iguales)
  · **Verifica:** el comando de arriba, y `git diff origin/dev...HEAD --stat -- 'capabase_core/test/avisos-textos.test.ts' 'capabase_core/test/cobro-mercadopago.test.ts' 'capabase_core/test/cobro-morosidad.test.ts' 'capabase_core/test/soporte.test.ts' 'capabase_core/test/bienvenida-secuencia.test.ts' 'capabase_core/test/tareas.test.ts' ':(exclude).fabrica'` sin salida

*Revisión cada hora (motor con `MemoryStore`, temporizadores simulados)*
- **C5** · Dado un motor recién creado en `X` y `whenReady()` resuelto, con `tareas_corridas` = los 7 ids diarios
  `<tarea>:2026-11-20` y ningún id de avisos, y `vi.spyOn(app.avisos, "reintentar").mockResolvedValue({ intentados: 0 })`
  creado después de `whenReady()` · Cuando se avanza `H` ms y después otros `H` ms · Entonces tras el primer avance
  `reintentar` se llamó exactamente 1 vez y los ids de avisos son exactamente `["avisos:2026-11-20T13"]`; tras el segundo,
  2 veces y `["avisos:2026-11-20T13", "avisos:2026-11-20T14"]`; los 7 registros diarios conservan su `inicio` y no hay
  otros registros
  · **Verifica:** `capabase_core/test/tareas-hora.test.ts` › «C5 · el proceso revisa las tareas cada hora sin que nadie llame»
- **C6** · Dado un motor recién creado en `X` y `whenReady()` resuelto · Cuando se avanza `12 × H` ms (pasa la
  medianoche de Santiago del 20 al 21 de noviembre) · Entonces `tareas_corridas` tiene los 7 ids diarios `<tarea>:2026-11-21`
  además de los 7 de `2026-11-20`, y exactamente 12 ids de avisos, de `avisos:2026-11-20T13` a `avisos:2026-11-20T23` y
  `avisos:2026-11-21T00`
  · **Verifica:** `capabase_core/test/tareas-hora.test.ts` › «C6 · las diarias del día siguiente corren sin reinicio»
- **C7** · Dado un motor recién creado en `X` y `whenReady()` resuelto,
  `vi.spyOn(app.tareas, "correr").mockRejectedValueOnce(new Error("falla de revisión 789"))` y `console.error` espiado ·
  Cuando se avanza `H` ms y después otros `H` ms · Entonces tras el primer avance `correr` se llamó 1 vez,
  `console.error` se llamó al menos una vez y no hay ids de avisos; tras el segundo, `correr` se llamó 2 veces y los ids
  de avisos son exactamente `["avisos:2026-11-20T14"]`; vitest no informa ninguna promesa rechazada sin manejar
  («Unhandled Rejection») al correr el archivo
  · **Verifica:** `capabase_core/test/tareas-hora.test.ts` › «C7 · una revisión que falla no corta las siguientes»
- **C8** · Dado un motor recién creado en `X`, `whenReady()` resuelto y avanzado `H` ms (la revisión ya dejó
  `avisos:2026-11-20T13`) · Cuando llega `POST /api/plataforma/tareas` con `Authorization: Bearer cron-prueba-0000-0000` ·
  Entonces responde 200 con `{ "tareas": [...] }` de 8 entradas, todas con `estado: "saltada"` (la ruta y la revisión
  comparten el candado)
  · **Verifica:** `capabase_core/test/tareas-hora.test.ts` › «C8 · POST plataforma/tareas se conserva y comparte el candado»
- **C9** · Dado `engine/capabase.ts` y `tareas/tareas.ts` · Cuando se buscan el temporizador y el comentario viejo ·
  Entonces `grep -n "unref()" capabase_core/src/engine/capabase.ts capabase_core/src/tareas/tareas.ts` da al menos 1 línea
  (hoy 0) y `grep -c "no hay programador dentro del proceso" capabase_core/src/tareas/tareas.ts` da `0` (hoy 1). No se
  prueba con vitest que el proceso termine: depende del ciclo de eventos de Node, no de un valor observable en la prueba
  · **Verifica:** los dos `grep` de arriba

*Dos réplicas (Postgres embebido)*
- **C10** · Dado un `PGlite` nuevo y dos `new Tareas({ store: new PostgresStore(db), cuerpos })` (`a` y `b`, cada una con
  su propio `PostgresStore` sobre el mismo `db`) que comparten los mismos 8 cuerpos espía `vi.fn(async () => ({}))` ·
  Cuando se llama `Promise.all([a.correr(t0), b.correr(t0)])` con `t0 = new Date(X)` y después
  `Promise.all([a.correr(t1), b.correr(t1)])` con `t1 = new Date(Date.parse(X) + H)` · Entonces tras la primera cada uno
  de los 8 cuerpos se llamó exactamente 1 vez y, por tarea, un resumen la trae `corrida` y el otro `saltada`; tras la
  segunda solo el cuerpo de `avisos` sumó 1 llamada (2 en total) y los otros 7 siguen en 1. (Hoy ya se cumple por el
  `insert` de `PostgresStore`: queda fijado, RO-106.)
  · **Verifica:** `capabase_core/test/tareas-hora.test.ts` › «C10 · dos réplicas sobre la misma base no repiten una tarea»

*Salud y espera del arranque*
- **C11** · Dado `vi.spyOn(Capabase.prototype, "purgeExpired").mockReturnValue(new Promise(() => {}))` (la primera diaria
  del arranque no termina nunca) y un motor recién creado en `X` con `createHandlers(app)` · Cuando llega
  `GET /api/health` · Entonces la respuesta llega antes de 2 000 ms reales con 200 y un cuerpo que incluye
  `{ ok: true, pack: "demo", ai: "local" }`; y en ese momento `whenReady()` sigue pendiente (`Promise.race` con 50 ms
  reales devuelve el lado del plazo)
  · **Verifica:** `capabase_core/test/tareas-hora.test.ts` › «C11 · health responde aunque las diarias del arranque sigan»
- **C12** · Dado `vi.spyOn(Operadores.prototype, "arrancar").mockRejectedValue(new Error("sin base 123"))` (`Operadores` de
  `capabase_core/src/plataforma/operadores.ts`: falla el arranque previo a las diarias, como sin base de datos),
  `console.error` espiado y un motor recién creado en `X` con `createHandlers(app)` · Cuando llega `GET /api/health` ·
  Entonces responde antes de 2 000 ms reales con status 500 y cuerpo exactamente `GENERICO_500`, y el cuerpo no contiene
  `"ok"` ni `sin base 123`; vitest no informa ninguna promesa rechazada sin manejar al correr el archivo
  · **Respuesta:** issue.md §Respuestas RF-28 · P1
  · **Verifica:** `capabase_core/test/tareas-hora.test.ts` › «C12 · sin base, health sigue respondiendo 500»
- **C13** · Dado `let soltar` y `vi.spyOn(Capabase.prototype, "purgeExpired").mockReturnValue(new Promise((r) => { soltar
  = r; }))` (la primera diaria del arranque queda en espera hasta `soltar()`) y un motor recién creado en `X` con
  `createHandlers(app)` · Cuando llegan a la vez `GET /api/health` y `GET /api/pack` · Entonces `GET /api/health` responde
  200 antes de 2 000 ms reales mientras `GET /api/pack` sigue sin responder a los 50 ms reales (`Promise.race` devuelve el
  lado del plazo); tras `soltar()`, `GET /api/pack` responde 200 antes de 2 000 ms reales y `whenReady()` queda resuelto
  · **Respuesta:** issue.md §Respuestas RF-28 · P2
  · **Verifica:** `capabase_core/test/tareas-hora.test.ts` › «C13 · las demás rutas siguen esperando las diarias del arranque»

Comando del bloque (en la nube, antes: `test -d node_modules || pnpm install --frozen-lockfile`, FA-138):
`pnpm --filter @capabase/core test -- dia-santiago tareas-hora tareas`. La suite completa del núcleo sigue en verde
(`pnpm --filter @capabase/core test`), en especial `tareas.test.ts` C17 (tras `whenReady()` no hay ids de avisos) y C18
(`GET /api/health` 200 tras una diaria del arranque con error). Diff del bloque para el auditor:
`git diff origin/dev...HEAD -- 'capabase_core/src/**' 'capabase_core/test/dia-santiago.test.ts' 'capabase_core/test/tareas-hora.test.ts' ':(exclude).fabrica'`.

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** desde este cambio las 8 tareas corren solas cada hora en todo proceso que crea el
  motor: `limpieza` **borra** tokens, sesiones e intentos; `prueba` y `morosidad` **suspenden** cuentas; `cuota`,
  `morosidad`, `prueba` y `avisos` **envían correos** si `CORREO_PROVEEDOR` está configurado; `cobros` consulta al
  proveedor de cobro (Mercado Pago en `dev` con credenciales de prueba). Pasa en `dev` y en `production` (ADR-048) sin que
  nadie configure n8n, y también en `pnpm dev:generico` / `dev:juridico` locales. Las pruebas usan `MemoryStore` o PGlite,
  correo doble y datos inventados; nunca la base ni el correo reales.
- **Riesgo de réplicas:** la garantía «dos réplicas no repiten» descansa en `PostgresStore.insert` («Duplicado»,
  `store/postgres-store.ts:186-189`). Con `MemoryStore` o `FileStore` (un solo proceso) la cubre `enCurso` de `Tareas`
  (`tareas/tareas.ts:94,113`) dentro de una instancia; dos motores sobre el mismo `MemoryStore` no son un caso de
  producción (RO-106).
- **Riesgo del despliegue:** si `GET health` dejara de esperar también el arranque previo a las diarias, Railway daría por
  sano un servicio sin base y reemplazaría al que funciona; C12 lo impide (Respuesta RF-28 · P1). Al separar las dos
  esperas, la promesa del arranque base que rechaza tiene que quedar manejada aunque nadie haya pedido aún una ruta
  (C12 lo mide con «Unhandled Rejection»).
- **Riesgo de la suite:** cada `new Capabase(...)` de las pruebas crea un temporizador de una hora; con `unref()` y
  temporizadores reales no se dispara durante la suite (ninguna prueba dura una hora y todas las demás simulan solo
  `Date`: medido con Grep `useFakeTimers` en `capabase_core/test`). Si `next build` importa el motor, el temporizador no
  mantiene vivo el build (`unref()`).
- **Riesgo de seguridad:** ninguna ruta nueva; `GET health` sigue pública con su respuesta fija sin datos (skill
  `stack-app` §Railway) y su 500 no trae el mensaje crudo del error (skill `reglas-proyecto` §Mensajes). El
  revisor-seguridad mira que `console.error` de la revisión no imprima secretos ni datos de empresas.
- **Nivel esperado: alto.** `capabase_core/src/engine/**` y `src/api/**` son alto por `riesgo.reglas_proyecto` de
  `factory.config.json` y la skill `reglas-proyecto` §Qué mira cada agente; `tareas`, `cobro` y `plataforma` por ADR-034.
  Nada de `.claude/`, `.github/` ni `*.check.mjs`.
- **S1** · La revisión corre las 8 tareas (`correr(ahora)` sin `solo`) y deja al candado decidir qué se salta. Fuente:
  `issue.md:26` («con el mismo candado») y RF-28.
- **S2** · La revisión corre en todo proceso, sin variable que la apague (§3 NO). Fuente: `issue.md:26` («sin depender de
  un reinicio ni de un servicio externo») y `issue.md:34` (sin dependencias nuevas).
- **S3** · Los nombres `santiagoDay` y `santiagoDateTime` siguen la forma de `santiagoMonth` (`util/chile.ts:300`). Si el
  constructor necesita otro nombre, lo dice en su informe y C1–C2 lo siguen; C3 no cambia.
- **S4** · «Arranque previo a las diarias» (C12) = lo que `init()` hace antes de `tareas.correr(…, { solo: "diarias" })`
  (`engine/capabase.ts:286-300`). C12 lo hace fallar por `Operadores.prototype.arrancar` porque es la primera llamada del
  arranque que toca el almacén y se puede espiar sin una base real; si el constructor reordena `init()`, la prueba
  sigue haciendo fallar ese paso.

## 7. Preguntas abiertas
Ninguna. RF-28 · P1 y P2 quedaron respondidas en `issue.md` §Respuestas (C12 y C13).

## 8. Fuera de la Spec
- RF-28 dice «al arrancar el servidor corren las diarias pendientes» pero no quién la llama cada hora; el pedido fija la
  revisión dentro del proceso. Conviene que la Spec lo recoja en RF-28 en su próxima versión, y que
  `capa_estructura_sass/01-diseno-construccion.md` §12 «Quién la llama» (n8n cada hora) y la tarea «importar el workflow
  de tareas en n8n» (`capa_estructura_sass/02-plan-construccion-tandas.md:49,177`) se actualicen (decisión de
  smorales-ia; no entra aquí).
- La Spec no trata `GET health`; su comportamiento (no esperar las diarias, 500 sin base, las demás rutas esperan) sale
  del pedido (`issue.md:26`) y de las Respuestas (`issue.md:39-40`). Conviene recogerlo en la Spec o en
  `docs/brain/despliegue.md` (no entra aquí).
- Cálculos de fecha en UTC que no son de Santiago: `engine/data.ts:62-63` (`hoy` y `hoy_palabras` de los documentos
  generados: entre las 21:00 y las 24:00 de Santiago salen con el día siguiente), `engine/capabase.ts:711` (`thisMonth` de
  `stats`) y `engine/capabase.ts:757` (fecha del nombre por defecto con la zona del servidor). Cambiarlos cambia
  documentos y pantallas: queda como decisión pendiente para smorales-ia.
- Avisar a Sentry cuando una revisión falla: el núcleo no tiene ayudante de Sentry; queda en `console.error`.
