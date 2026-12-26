# Construcción · tarea 67 · bloque 8/8 (INT-1 integración) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código) | — | `02-pruebas.md` dice «No hay rojo». Lo medí antes de tocar nada (FA-48): los 4 archivos del candado pasan con el código de los bloques 1 a 7, así que esta vuelta no cambia código de producción. La spec INT-1 tampoco pide código: su §3 NO excluye construir aquí lo que le falte a un bloque, y su §4 solo lista los 4 archivos de prueba que el probador-rojo ya creó |

## Criterios → test que lo cubre
| Cn | Test |
|---|---|
| C1–C7, C10, C14, C15, C23 | `capabase_core/test/integracion-cierre5.test.ts` › «C1 · …» … «C23 · …» |
| C8, C9, C11, C19, C25 | `capabase_core/test/integracion-cierre5-cobro.test.ts` › «C8 · …» … «C25 · …» |
| C12, C20, C21 | `capa_estructura_sass/src/contenedores/cierre5-integracion.test.tsx` › «C12 · …», «C20 · …», «C21 · …» |
| C16, C17, C18 | `capausuario_nicho_juridico/tests/cierre5-integracion.test.ts` › «C16 · …», «C17 · …», «C18 · …» |
| C13 | comando: `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts test/solo-lectura.test.ts` da 2 archivos y 36 de 36; `grep -c "toHaveLength(43)" capabase_core/test/solo-lectura.test.ts` imprime `1` |
| C22 | lo corre completo el gate (etapa 4). Aquí: `pnpm typecheck` sale 0 en los cuatro paquetes |
| C24 | comandos: el primer `git diff origin/dev...HEAD -U0 -- capabase_core/src ':(exclude).fabrica' \| grep -E '^\+' \| grep -ciE '…'` imprime `0`; los dos `--stat` (genérico; `package.json` y lockfile) no imprimen nada |

Verificado en local en esta vuelta:
- `pnpm --filter @capabase/core exec vitest run test/integracion-cierre5.test.ts test/integracion-cierre5-cobro.test.ts`: 2 archivos, 16 de 16.
- `pnpm --filter @capabase/estructura exec vitest run src/contenedores/cierre5-integracion.test.tsx`: 1 archivo, 3 de 3.
- `pnpm --filter capausuario_nicho_juridico exec vitest run tests/cierre5-integracion.test.ts`: 1 archivo, 3 de 3.
- `pnpm typecheck`: código 0.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/67/01-spec.md`: código 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica: es la vuelta 1 del bloque.

## Desvíos
- Ninguno en este bloque.

## Notas fuera de alcance (FA-128)
- **CE1 sigue en FALLA para la tanda.** `node scripts/fabrica/alcance.mjs verificar 67` lista tres archivos que la rama cambia y que no están en el §4 de ninguna de las 11 specs. Vienen de bloques anteriores, no de este:
  - `capa_estructura_sass/src/plataforma/contenedor.tsx` (+5 líneas, commit `31b0605`, bloque 4 vuelta 3);
  - `capa_estructura_sass/src/plataforma/controlador.ts` (+17 líneas, commits `31b0605` del bloque 4 y `d903414` del bloque 7; lo exige RF-44 · C29);
  - `capabase_core/test/tareas-resumen-mensual.test.ts` (1 línea, commit `73d5a68`, pruebas en rojo del bloque 4).

  No los revierto: los criterios de sus bloques los necesitan, y quitar esos cambios saldría del alcance de INT-1. Tampoco edito las specs, porque son del redactor y del estado. Lo que propongo: como ya anotó el aprobador del bloque 7, el director suma esas tres filas al §4 de la spec de su bloque (RF-80 para `contenedor.tsx` y `tareas-resumen-mensual.test.ts`; RF-80 y RF-44 para `controlador.ts`) antes de la auditoría. CE2 y CE3 dan OK.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno del candado. Los apartes que `02-pruebas.md` declara frente a la letra de la spec me parecen razonables y miden el mismo comportamiento (spec S3):
  - C14: hash del texto del Word;
  - C17: la operación queda sin mutuaria porque se quita la selección del registro;
  - C3: la creación de carpetas se acepta durante la subida.
