# Construcción · tarea 63 · bloque 1/6 (RF-28) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/util/chile.ts | M | Un solo formateador de America/Santiago (`santiagoParts`, privado) con día, hora (h23) y minuto; `santiagoMonth` sigue igual y ahora lo usa; nuevas `santiagoDay(at)` → `"AAAA-MM-DD"` y `santiagoDateTime(at)` → `{ dia, hora, minuto }`, ambas `null` si `at` no es una fecha (C1, C2, C3) |
| capabase_core/src/avisos/contrasena.ts | M | Quita `diaEnSantiago`; usa `santiagoDay` (C3) |
| capabase_core/src/bienvenida/secuencia.ts | M | Quita `diaEnSantiago`; usa `santiagoDay(fin)` (C3) |
| capabase_core/src/cobro/mercadopago.ts | M | Solo quita `diaEnSantiago` y `fmtDia`; `fecha` sale de `santiagoDay(instante)` y entra en la misma validación «cobro sin fecha válida» que `periodo` (C3) |
| capabase_core/src/cobro/morosidad.ts | M | Solo quita `diaEnSantiago`; usa `santiagoDay` (C3) |
| capabase_core/src/plataforma/soporte.ts | M | Quita `enSantiago` y `fmtSantiago`; el día del aviso con `santiagoDay` y la hora de la franja con `santiagoDateTime` (`hora:minuto`) (C3) |
| capabase_core/src/tareas/tareas.ts | M | `claveCandado` usa `santiagoDateTime` (mismas claves); cabecera nueva: revisión cada hora dentro del proceso y `POST plataforma/tareas` se conserva (C3, C9) |
| capabase_core/src/engine/capabase.ts | M | Arranque en dos partes: `started` (= `init()`, lo previo a las diarias) y `ready` (= `started` + `runDailyOnStart()`); las dos quedan manejadas en el constructor (la falla de `started` va una vez a `console.error`); `whenStarted()` nuevo; `setInterval(reviewTasks, 1 h).unref()`; `reviewTasks` espera `ready`, corre `tareas.correr(new Date())` y un error va a `console.error`; comentario de `readonly tareas` (C5–C9, C11–C13) |
| capabase_core/src/api/handler.ts | M | `handle` resuelve la ruta antes de esperar: `GET health` espera `whenStarted()`, toda otra ruta `whenReady()`; el `catch` (500 genérico) no cambia (C11–C13) |

## Criterios → test que lo cubre
Verde en local: `cd capabase_core && pnpm exec vitest run test/dia-santiago.test.ts test/tareas-hora.test.ts` → 2 archivos, 10 pasados.
- C1 → `capabase_core/test/dia-santiago.test.ts` › «C1 · día de Santiago en verano e invierno»
- C2 → `capabase_core/test/dia-santiago.test.ts` › «C2 · día, hora y minuto de Santiago»
- C3 → `grep -rlE "Intl\.DateTimeFormat|timeZone" capabase_core/src` → solo `capabase_core/src/util/chile.ts`; `grep -rnE "function (diaEnSantiago|enSantiago)\b" capabase_core/src | wc -l` → `0`
- C4 → suite completa del núcleo `pnpm exec vitest run` (en `capabase_core`) → 58 archivos, 724 pasados (incluye avisos-textos, cobro-mercadopago, cobro-morosidad, soporte, bienvenida-secuencia y tareas, C17 y C18); el `git diff origin/dev...HEAD --stat` de los 6 archivos de prueba sale vacío
- C5 → `tareas-hora.test.ts` › «C5 · el proceso revisa las tareas cada hora sin que nadie llame»
- C6 → `tareas-hora.test.ts` › «C6 · las diarias del día siguiente corren sin reinicio»
- C7 → `tareas-hora.test.ts` › «C7 · una revisión que falla no corta las siguientes»
- C8 → `tareas-hora.test.ts` › «C8 · POST plataforma/tareas se conserva y comparte el candado»
- C9 → `grep -n "unref()" …/engine/capabase.ts …/tareas/tareas.ts` → `capabase_core/src/engine/capabase.ts:251`; `grep -c "no hay programador dentro del proceso" …/tareas/tareas.ts` → `0`
- C10 → `tareas-hora.test.ts` › «C10 · dos réplicas sobre la misma base no repiten una tarea»
- C11 → `tareas-hora.test.ts` › «C11 · health responde aunque las diarias del arranque sigan»
- C12 → `tareas-hora.test.ts` › «C12 · sin base, health sigue respondiendo 500»
- C13 → `tareas-hora.test.ts` › «C13 · las demás rutas siguen esperando las diarias del arranque»

Además: `pnpm typecheck` (raíz, 4 paquetes) sin errores; `pnpm --filter capausuario_nicho_juridico test` → 7 archivos, 16 pasados;
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/63/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Valor inválido en las copias reemplazadas: antes `formatToParts` de una fecha inválida lanzaba `RangeError`; ahora las
  funciones de `util/chile.ts` devuelven `null` (lo pide C1/C2). Para conservar el comportamiento donde importa:
  `claveCandado` lanza el mismo `RangeError("Invalid time value")`, y `mercadopago.ts` mete `fecha` en la validación que
  ya lanzaba «Mercado Pago informó un cobro sin fecha válida». En `formatDateLong(santiagoDay(...))` (contraseña,
  bienvenida, morosidad, aviso de soporte) un `null` da `""` (`formatDateLong` ya acepta `null`), y la franja de soporte
  muestra `______` (ADR-010) en vez de lanzar. Ninguno de esos llamadores recibe hoy una fecha inválida (todas salen del
  propio sistema), así que con datos válidos el resultado es idéntico (C4 en verde sin tocar sus pruebas).
- Log nuevo «[capabase] el arranque falló: <mensaje>» una vez cuando falla la parte previa a las diarias: es la forma de
  dejar manejada esa promesa (spec §6, C12) sin perder la pista en el log del hosting. Solo el mensaje del error, nunca el
  objeto.
- Nombres: `santiagoDay` y `santiagoDateTime` como dice S3; en el motor, `whenStarted`, `runDailyOnStart`, `reviewTasks` y
  `TASK_REVIEW_MS` (código en inglés, como `whenReady`).

## Notas fuera de alcance (FA-128)
- `Capabase` no tiene un método para soltar el temporizador (no existe `close`/`dispose`); con `unref()` no hace falta para
  que el proceso termine. Si un día se crean y descartan motores en un proceso largo, convendría guardarlo y soltarlo.
- La revisión corre también en `pnpm dev:generico` y `dev:juridico` locales (riesgo ya anotado en spec §6).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
