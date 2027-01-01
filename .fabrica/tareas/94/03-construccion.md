# Construcción · tarea 94 · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/ai/heuristic.ts | M | vuelta 2: la cita de planilla es `row.slice(c, k + 1).join(" | ")`, el tramo completo de la fila con las celdas de signos que R1 saltó, igual que el texto que escriben los lectores de xlsx y csv (`readers/index.ts:148` y `:160`). Así `quoteInText` (`engine/provenance.ts:16`) la encuentra y el dato no baja de nivel (RF-65). Sin celdas saltadas (k = c + 1) la cita es la misma de antes. Lo demás del archivo, como en la vuelta 1 |
| capabase_core/src/engine/capabase.ts | M | sin cambios en esta vuelta (vuelta 1: `extractFields` y `provenance` pasan los `fields` a `findField`) |
| capabase_core/src/engine/cross-check.ts | M | sin cambios en esta vuelta (vuelta 1: `readings` y `readOne` pasan los `fields`) |

## Criterios → test que lo cubre
- C1–C10 → `capabase_core/test/lector-local.test.ts` (los casos «C1 · …» a «C10 · …»): 10 de 10 en verde con
  `pnpm exec vitest run test/lector-local.test.ts` en `capabase_core/`.
- C11 → `git diff origin/dev -U0 -- capabase_core/src ':(exclude).fabrica' | grep '^+' | grep -ciE '…'` imprime `0`
  (sobre la carpeta de trabajo; tras el commit hay que repetirlo con `origin/dev...HEAD`).
- C12 → `pnpm --filter @capabase/core test`: 133 archivos, 1571 pruebas pasadas · `pnpm --filter capausuario_nicho_juridico test`:
  46 archivos, 186 pruebas pasadas · `git diff --stat origin/dev -- capausuario_nicho_juridico ':(exclude).fabrica'`: sin salida.
- `pnpm typecheck` (raíz): los cuatro paquetes en verde.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/94/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador
- [rev-codigo] `heuristic.ts:108`, la cita de planilla → atendido. Cambié `quote` por `row.slice(c, k + 1).join(" | ")`.
  `grep -n 'row.slice(c, k + 1).join(" | ")' capabase_core/src/ai/heuristic.ts` da una línea (108). Las dos suites
  terminan con 0 fallidas, incluido C7.
  La prueba de la cita no la agregué al repo: un archivo de test nuevo saldría de §4 de la spec y CE1 fallaría, y el
  archivo de la spec está bajo candado. La corrí fuera del repo con vitest (2 de 2 pasadas): la planilla
  `[["Estado civil", ":", "Soltero"]]` con texto `Estado civil | : | Soltero` da `quote` = `"Estado civil | : | Soltero"` y
  `quoteInText(texto, quote) === true`; la fila `["Estado civil", "Casado"]` sigue dando la cita `"Estado civil | Casado"`.
  Si el aprobador quiere esa prueba en el repo, habría que sumar el archivo a §4 de la spec o al archivo del candado.
- Descartes del aprobador (cierre con `own` y alias cortos en R3) → no se tocan. Quedan para «Pendientes» del PR.

## Desvíos
- Ninguno nuevo. Los de la vuelta 1 siguen: R4 calcula la rebaja numérica antes de quitar el rótulo extendido,
  R1 también rige en la línea siguiente, R4 no corta un «://» y el cierre usa sus campos propios.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas
- Riesgo esperado alto (`engine/**`), como dice la spec §6.
