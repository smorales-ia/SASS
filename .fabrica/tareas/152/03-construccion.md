# Construcción · tarea 152 · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno en esta vuelta) | — | El único pendiente era del documento de la prueba (archivo del candado) y lo corrigió el probador-rojo (commit `103d10e`: `D12_CON_RUT` rellena con espacios). El código de la vuelta 1 no cambia |

Código de la tarea (vuelta 1, sigue igual; `git diff origin/dev...HEAD`):
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/ai/gateway.ts | M | `parseMaxTokens` generalizada en `parsePositiveInt(v, fallback)` (exportada); `LLM_MAX_TOKENS` no cambia |
| capabase_core/src/ai/lectura.ts | M | `DEFAULT_COMPARE_MAX_PARTS = 10` y `compareMaxPartsFromEnv(env = process.env)`, leída en cada cotejo |
| capabase_core/src/engine/capabase.ts | M | `compareRead`: la IA coteja como máximo `min(partes, tope)` partes; lo pendiente tras la parte N (`bySize`) va a `compareItem(…, null)`; `localReader: "size"` solo si `bySize` no queda vacío; una falla deja todo al lector local sin marca; `CancelError` se relanza y `seguirEnCurso` va antes de cada llamada (RO-130) |
| capabase_core/src/types.ts | M | `CompareResult.localReader?: "size"` con su comentario |
| docs/brain/despliegue.md | M | fila de `LLM_COTEJO_MAX_PARTES` (valor por omisión `10`, partes de 60.000 caracteres, costo) |

## Criterios → test que lo cubre
Comando: desde `capabase_core/`, `pnpm exec vitest run test/cotejo-tope.test.ts test/cotejo.test.ts test/lectura-ia.test.ts` → 3 archivos, 36 pasados · 0 fallidos.
- C1 → `capabase_core/test/cotejo-tope.test.ts` › «C1 · por omisión la IA coteja 10 partes y el lector local el resto» (verde)
- C2 → › «C2 · LLM_COTEJO_MAX_PARTES se valida como LLM_MAX_TOKENS» (verde)
- C3 → › «C3 · lo hallado por la IA no pasa al lector local» (verde desde la corrección del documento de la prueba)
- C4 → › «C4 · lo que el lector local tampoco halla queda para revisar» (verde)
- C5 → › «C5 · dentro del tope el cotejo queda como hoy y sin marca» (verde)
- C6 → › «C6 · una falla de la IA sigue como hoy y sin marca de tamaño» (verde)
- C7 → › «C7 · sin clave, el lector local como hoy» (verde)
- C8 → › «C8 · la lectura de un documento que no cabe cae al lector local con su aviso» (verde, sin código: S5)
- C9 → `grep -n "LLM_COTEJO_MAX_PARTES" docs/brain/despliegue.md` imprime la línea 48, que trae `10`, `60.000` y «costo»

Otras verificaciones: `pnpm typecheck` en la raíz → los 4 paquetes sin errores, salida 0; `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/152/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 1 → vuelta 2)
- [probador-rojo] `capabase_core/test/cotejo-tope.test.ts:37`, RUT pegado al relleno en `D12_CON_RUT` · atendido por el
  probador-rojo (dueño del archivo del candado) en `103d10e`: `padEnd(99, " ")`, aserciones de C3 y largo 720.000 sin
  cambio. Verificado aquí: 8/8 en verde. La suite completa del núcleo y los tests de los nichos (la otra mitad del
  «verifica») los corre el gate de la etapa 4; en la vuelta 1 el gate dio 1614/1615 con solo C3 en rojo.

## Desvíos
- ninguno.

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno.
