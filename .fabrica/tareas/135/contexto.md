# Contexto · tarea #135 (punteros, no copias)

## Filas del INDICE
- Núcleo: almacenes (`src/store/`), rutas (`src/api/rutas.ts`) → fila «Núcleo por carpeta» · [capabase_core/src/](../../../capabase_core/src/index.ts)
- Valores de prueba del núcleo y `MemoryStore` en pruebas → fila «Valores de prueba del núcleo» · [capabase_core/test/](../../../capabase_core/test/)
- Reglas de la capa de servidor → fila «Reglas de la capa de servidor» · [reglas/capa-servidor.md](../../../docs/brain/reglas/capa-servidor.md)
- Reglas de pruebas → fila «Reglas de pruebas» · [reglas/tests.md](../../../docs/brain/reglas/tests.md)

## RO que aplican
- RO-106 · Los tres almacenes cumplen el mismo contrato · [capa-servidor.md](../../../docs/brain/reglas/capa-servidor.md) línea 6
- RO-119 · Una prueba que lee el código fuente no se pasa subiendo un número · [tests.md](../../../docs/brain/reglas/tests.md) línea 19 (si la prueba lee fuente)

## ADR que aplican
- ADR-029 · Persistencia en Postgres (Supabase) con una tabla jsonb · [ADR-029-postgres-store.md](../../../docs/brain/decisiones/ADR-029-postgres-store.md) (contexto del PostgresStore)

## Spec
- Sin tramo: el issue es una lección a código, no nombra RF ni RN.

## Punteros de código (existen)
- `capabase_core/src/store/file-store.ts` (`FileStore` línea 115, `MemoryStore` línea 148, `insert` con `Duplicado` línea 67)
- `capabase_core/src/store/postgres-store.ts` (`PostgresStore` línea 34, `Duplicado` línea 197)
- `capabase_core/src/store/store.ts` (interfaz `Store`)
- `capabase_core/test/postgres-store.test.ts`, `store-colecciones.test.ts`, `store-filtro.test.ts`

## CLAUDE.md de carpeta que se cargarán
- Ninguno (el núcleo no tiene CLAUDE.md; ver INDICE «Reglas de una carpeta»).
