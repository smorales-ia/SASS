# Construcción · tarea 152 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/ai/gateway.ts | M | `parseMaxTokens` se generaliza en `parsePositiveInt(v, fallback)` (exportada); `parseMaxTokens` la usa con `DEFAULT_MAX_TOKENS`, así `LLM_MAX_TOKENS` no cambia y `LLM_COTEJO_MAX_PARTES` se valida igual (§4, fila opcional) |
| capabase_core/src/ai/lectura.ts | M | `DEFAULT_COMPARE_MAX_PARTS = 10` y `compareMaxPartsFromEnv(env = process.env)`, función pura que se llama en cada cotejo (no al cargar el módulo: `vi.stubEnv` la alcanza) |
| capabase_core/src/engine/capabase.ts | M | `compareRead`: con más de una parte la IA coteja como máximo `upTo = min(partes, tope)` partes en orden, cada una con lo pendiente; si `upTo < partes`, lo pendiente tras la parte N va en `bySize` y se coteja con `compareItem(…, null)` (lector local sobre el texto completo); el resultado lleva `localReader: "size"` solo si `bySize` no queda vacío. Una falla (catch) deja todo al lector local sin marca; `CancelError` se sigue lanzando y `seguirEnCurso` se llama antes de cada llamada (RO-130). Comentario de #108 actualizado |
| capabase_core/src/types.ts | M | `CompareResult.localReader?: "size"` con su comentario (opcional: nada que compare un `CompareResult` cambia) |
| docs/brain/despliegue.md | M | fila de `LLM_COTEJO_MAX_PARTES` en la tabla de variables: valor por omisión `10`, partes de 60.000 caracteres, costo (una llamada de máxima precisión por parte), respaldo del lector local y marca |

## Criterios → test que lo cubre
Comando: desde `capabase_core/`, `pnpm exec vitest run test/cotejo-tope.test.ts` → 7 pasados · 1 fallido (C3, ver abajo).
- C1 → `capabase_core/test/cotejo-tope.test.ts` › «C1 · por omisión la IA coteja 10 partes y el lector local el resto» (verde)
- C2 → › «C2 · LLM_COTEJO_MAX_PARTES se valida como LLM_MAX_TOKENS» (verde)
- C3 → › «C3 · lo hallado por la IA no pasa al lector local» (ROJO por el documento de la prueba: las 10 llamadas y las claves pedidas pasan; falla `cliente.rut` `unreadable` en vez de `match`. Ver «Tests que creo mal»)
- C4 → › «C4 · lo que el lector local tampoco halla queda para revisar» (verde)
- C5 → › «C5 · dentro del tope el cotejo queda como hoy y sin marca» (verde)
- C6 → › «C6 · una falla de la IA sigue como hoy y sin marca de tamaño» (verde)
- C7 → › «C7 · sin clave, el lector local como hoy» (verde)
- C8 → › «C8 · la lectura de un documento que no cabe cae al lector local con su aviso» (verde, sin código: S5)
- C9 → `grep -n "LLM_COTEJO_MAX_PARTES" docs/brain/despliegue.md` imprime la fila nueva, que trae `10`, `60.000` y «costo»

Otras verificaciones: `pnpm typecheck` en la raíz → salida 0; `test/cotejo.test.ts` y `test/lectura-ia.test.ts` (C10 de #108) → 28 en verde; `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/152/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- ninguno (vuelta 1)

## Desvíos
- ninguno. Se tomó la opción de §4 de generalizar `parseMaxTokens` en `gateway.ts` (validador compartido) en vez de copiar la validación.

## Tests que creo mal (no los toqué: decide el aprobador)
- `capabase_core/test/cotejo-tope.test.ts` › «C3 · lo hallado por la IA no pasa al lector local» · el documento `D12_CON_RUT`
  (línea 37) arma su primera línea con `RUT_ESCRITO.padEnd(99, "y")`, o sea «RUT 11.111.111-1yyyy…»: el RUT queda
  pegado a una letra. `compareItem` (`capabase_core/src/engine/cotejo.ts:32` → `completeHit` → `isComplete`, regla R1 de
  RF-68: «ni letra ni dígito pegados a la ocurrencia») no lo da por completo y devuelve `unreadable` aunque la IA lo
  halló; `compareItem` está en el Alcance NO y la spec exige que siga la regla de RF-68. Las aserciones propias del
  cambio (10 llamadas, la primera pide `cliente.rut` y `precio`, las otras 9 solo `precio`) pasan. Medido: una copia
  temporal de la prueba con `(RUT_ESCRITO + " ").padEnd(99, "y")` (espacio tras el RUT) pasa entera, con
  `localReader: "size"` (el archivo temporal se borró). Propongo que el probador cambie esa línea a
  `` `${(RUT_ESCRITO + " ").padEnd(99, "y")}\n` `` (o rellenar con espacios, como `precioAlInicio` de C5); el largo
  sigue en 720.000.
