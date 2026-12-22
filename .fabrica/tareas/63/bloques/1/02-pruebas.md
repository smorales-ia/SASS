# Pruebas · tarea 63 · bloque 1/6 · RF-28 (vuelta 0)

Las pruebas están en `capabase_core/test/` (rutas que nombra la spec §4; es el patrón del núcleo).

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/dia-santiago.test.ts` | C1 · día de Santiago en verano e invierno | `util/chile.ts exporta santiagoDay: expected 'undefined' to be 'function'` |
| C2 | `capabase_core/test/dia-santiago.test.ts` | C2 · día, hora y minuto de Santiago | `util/chile.ts exporta santiagoDateTime: expected 'undefined' to be 'function'` |
| C5 | `capabase_core/test/tareas-hora.test.ts` | C5 · el proceso revisa las tareas cada hora sin que nadie llame | `expected "reintentar" to be called 1 times, but got 0 times` |
| C6 | `capabase_core/test/tareas-hora.test.ts` | C6 · las diarias del día siguiente corren sin reinicio | `expected [] to deeply equal ['avisos:2026-11-20T13', …(11)]` |
| C7 | `capabase_core/test/tareas-hora.test.ts` | C7 · una revisión que falla no corta las siguientes | `expected "correr" to be called 1 times, but got 0 times` |
| C8 | `capabase_core/test/tareas-hora.test.ts` | C8 · POST plataforma/tareas se conserva y comparte el candado | `expected [] to deeply equal ['avisos:2026-11-20T13']` |
| C10 | `capabase_core/test/tareas-hora.test.ts` | C10 · dos réplicas sobre la misma base no repiten una tarea | **Pasa hoy** (lo dice la spec: queda fijado, RO-106) |
| C11 | `capabase_core/test/tareas-hora.test.ts` | C11 · health responde aunque las diarias del arranque sigan | `GET health responde antes de 2 000 ms: expected 'plazo' not to be 'plazo'` |
| C12 | `capabase_core/test/tareas-hora.test.ts` | C12 · sin base, health sigue respondiendo 500 | `el arranque que falla no deja una promesa rechazada sin manejar: [Error: sin base 123]` (el 500 y el cuerpo ya se cumplen) |
| C13 | `capabase_core/test/tareas-hora.test.ts` | C13 · las demás rutas siguen esperando las diarias del arranque | `GET health responde antes de 2 000 ms: expected 'plazo' not to be 'plazo'` |

## Comandos y resumen
- `cd capabase_core && pnpm exec vitest run test/dia-santiago.test.ts test/tareas-hora.test.ts` → 9 fallidos, 1 pasado (C10), de 10.
- `cd capabase_core && pnpm typecheck` → sin errores.
- Base de C4, antes del cambio: `pnpm exec vitest run avisos-textos cobro-mercadopago cobro-morosidad soporte bienvenida-secuencia test/tareas.test.ts` → 6 archivos, 130 pasados.

## Cn sin test (se miden con comandos de la spec)
| Cn | Motivo | Comando | Hoy |
|---|---|---|---|
| C3 | Es una búsqueda sobre el código fuente; la spec la fija con `grep` | `grep -rlE "Intl\.DateTimeFormat\|timeZone" capabase_core/src` (debe dar solo `util/chile.ts`) y `grep -rnE "function (diaEnSantiago\|enSantiago)\b" capabase_core/src` (0) | 7 archivos y 5 líneas |
| C4 | Son pruebas que ya existen y no se tocan | `pnpm --filter @capabase/core test -- avisos-textos cobro-mercadopago cobro-morosidad soporte bienvenida-secuencia tareas` y el `git diff --stat` de la spec, sin salida | 130 pasados |
| C9 | Que el proceso termine depende del ciclo de Node, no de un valor observable | `grep -n "unref()" capabase_core/src/engine/capabase.ts capabase_core/src/tareas/tareas.ts` (≥ 1) y `grep -c "no hay programador dentro del proceso" capabase_core/src/tareas/tareas.ts` (0) | 0 líneas y 1 |

## Notas para el constructor
- C5–C8 avanzan el reloj de a 1 hora: la primera revisión tiene que caer a los 60 minutos de crear el motor, y
  `this.tareas.correr` y `this.avisos.reintentar` se llaman sobre la instancia (se espían después de crear el motor).
- C12 espera 50 ms entre crear el motor y pedir `GET health`: la promesa del arranque base que rechaza debe quedar
  manejada aunque nadie la haya pedido (spec §6).
- El archivo escucha `unhandledRejection` y lo afirma vacío tras cada caso (con un oyente propio vitest no lo informa).

## Candado
- `capabase_core/test/dia-santiago.test.ts` (creado)
- `capabase_core/test/tareas-hora.test.ts` (creado)
