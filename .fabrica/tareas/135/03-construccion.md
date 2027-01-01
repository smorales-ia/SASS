# Construcción · tarea 135 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/store/file-store.ts | M | solo `MemoryStore.insert`: si el id ya existe en la colección lanza `new Error(\`Duplicado: ${item.id}\`)` antes del `m.set`, así no pisa el registro (mismo contrato que `FileStore.insert`, `file-store.ts:67`, y `PostgresStore.insert`, `postgres-store.ts:197`; RO-106). `FileCollection` y `FileStore` no cambian; sin clase de error nueva ni cambio en la interfaz `Store` |

`capabase_core/test/store-contrato.test.ts` es del probador-rojo (candado): no lo toqué.

## Criterios → test que lo cubre
- C1 → `capabase_core/test/store-contrato.test.ts` › «C1 · insert de un id nuevo lo guarda» (verde en los tres almacenes)
- C2 → › «C2 · insert con id repetido rechaza con Duplicado y no pisa el original» (verde en los tres; antes rojo solo en MemoryStore)
- C3 → › «C3 · findOne no ve los datos del insert repetido» (verde en los tres; antes rojo solo en MemoryStore)
- C4 → › «C4 · update cambia el registro y el id sigue ocupado» (verde en los tres; antes rojo solo en MemoryStore)
- C5 → › «C5 · update de un id inexistente responde 404» (verde en los tres)
- C6 → › «C6 · el mismo id en otra colección no choca» (verde en los tres)
  - `cd capabase_core && pnpm exec vitest run test/store-contrato.test.ts` → `Tests  18 passed (18)`.
- C7 → `git diff -U0 origin/dev -- capabase_core/src/store/file-store.ts` (sobre la carpeta de trabajo, el cambio aún sin
  commit) da un único tramo `@@ -164,0 +165,2 @@ export class MemoryStore implements Store {`: `a` = 164 ≥ 148. Con el
  commit, el comando exacto de la spec (`origin/dev...HEAD`) mostrará el mismo tramo.
- C8 → `pnpm --filter @capabase/core test` → código 0, `Test Files  139 passed (139)`, `Tests  1625 passed (1625)`;
  `pnpm --filter capausuario_nicho_juridico test` → código 0, `Test Files  51 passed (51)`, `Tests  226 passed (226)`.
  Ninguna prueba existente que usa `MemoryStore` se rompió (S3 se confirma).
- `pnpm typecheck` (raíz): sin errores. `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/135/01-spec.md`
  → `SIN PLANTILLAS`, salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno. Agregué una línea de comentario que cita RO-106 junto al chequeo; no cambia conducta.

## Notas fuera de alcance (FA-128)
- RO-106 (`docs/brain/reglas/capa-servidor.md:6`) sigue diciendo «Hoy no» y cita `file-store.ts:143`: con esta tarea el
  contrato ya está probado; cerrarla le toca al bibliotecario (spec §8).
- Los arreglos a mano por módulo (#18, #22) y el comentario de `cobro/aplicar.ts:8` quedan como están (spec §3 NO, §8).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
