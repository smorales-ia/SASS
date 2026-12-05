# Construcción · tarea 18 · bloque 8/8 «integración» (INT-1) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno) | — | Los 21 casos de integración pasan contra el código de los bloques 1–7 sin cambiar nada. `capabase_core/src/api/rutas.ts` (§4, condicional) no se tocó: C10 y C12 no encontraron ninguna ruta de la tanda sin su entrada en `RUTAS` ni ninguna `plataforma/…` sin `operador: true`. |

Los dos tests del bloque (`capabase_core/test/integracion-cuentas.test.ts` y `capabase_core/test/integracion-consola.test.ts`) son del candado y los escribió la etapa 2: no los toqué.

## Criterios → test o comando que lo cubre
Todo corrido desde la raíz en esta vuelta (tras `test -d node_modules || pnpm install --frozen-lockfile`).

- C1–C11, C16, C22 → `capabase_core/test/integracion-cuentas.test.ts` (sus casos «C1 · …» a «C22 · …»), verdes.
- C12–C14, C18–C21 → `capabase_core/test/integracion-consola.test.ts`, verdes. S1 no aplica: los bloques 6 y 7 están en `listo`.
  - `pnpm --filter @capabase/core exec vitest run integracion` → `Test Files 2 passed (2)` · `Tests 21 passed (21)`.
- C10 (comando) → `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose` → código 0, `Test Files 1 passed (1)` · `Tests 18 passed (18)`.
- C15 →
  - `pnpm --filter @capabase/core test` → código 0, `Test Files 32 passed (32)` · `Tests 433 passed (433)`; 0 líneas con «failed».
  - `pnpm --filter capausuario_nicho_juridico test` → código 0, `Test Files 2 passed (2)` · `Tests 3 passed (3)`.
  - `pnpm typecheck` → código 0 (core, genérico y jurídico: `Done`).
  - `git diff origin/dev...HEAD -- capabase_core/test/api.test.ts capabase_core/test/plantillas.test.ts capabase_core/test/postgres-store.test.ts capabase_core/test/s3-storage.test.ts ':(exclude).fabrica'` → sin salida.
- C17 → el `grep -cE '…'` de la spec sobre `capabase_core/src/engine/capabase.ts` imprime `0` (además, su caso en `integracion-cuentas.test.ts` en verde).
- CE4 → `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/18/01-spec.md` → «SIN PLANTILLAS», código 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno en código. Dos diferencias entre lo que dice la spec INT-1 y el comportamiento de un bloque cerrado, que ya anotó la etapa 2 en `02-pruebas.md`. Las dejo como nota (FA-128) y no las cambio, porque quedan fuera de §4 y la spec dice «No agrega comportamiento»:
  - C19 pide `by` = «Operador Prueba» en la entrada «ingreso de soporte». La bitácora escribe «Operador Prueba (operador de la plataforma)» (`capabase_core/src/plataforma/bitacora.ts:62`). Esto calza con `01-spec-RF-17.md` C8 («`by` que contiene «Operador Prueba»») y con C13 de esta misma spec («contiene»). La fuente es la spec del bloque, así que el «=» de C19 es un desliz de redacción, no un hueco del código.
  - C12 habla del «token de `POST /api/auth/login`», pero el login no lo devuelve en el cuerpo, solo en la cookie de sesión. El test usa el valor de la cookie como `Authorization: Bearer`. Agregar el token al cuerpo sería comportamiento nuevo en `auth/**` (bloque 2), fuera de §4.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Los dos ajustes de la etapa 2 («contiene» en C19 y el token tomado de la cookie en C12) siguen el comportamiento fijado por las specs de los bloques 2 y 7.
