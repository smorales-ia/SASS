# Pruebas · tarea 135 (vuelta 0)

Archivo único: `capabase_core/test/store-contrato.test.ts`. Cada caso C1..C6 corre una vez por almacén
(`describe.each`: MemoryStore, FileStore, PostgresStore), con colección propia y datos inventados.

| Cn | Archivo de test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/store-contrato.test.ts` | `C1 · insert de un id nuevo lo guarda` | pasa en los tres (guarda de no regresión) |
| C2 | `capabase_core/test/store-contrato.test.ts` | `C2 · insert con id repetido rechaza con Duplicado y no pisa el original` | solo MemoryStore: `expected null to be an instance of Error` |
| C3 | `capabase_core/test/store-contrato.test.ts` | `C3 · findOne no ve los datos del insert repetido` | solo MemoryStore: `expected undefined to deeply equal { id: 'x1', name: 'Primero', n: 1 }` |
| C4 | `capabase_core/test/store-contrato.test.ts` | `C4 · update cambia el registro y el id sigue ocupado` | solo MemoryStore: `expected undefined to be 'Duplicado: x1'` |
| C5 | `capabase_core/test/store-contrato.test.ts` | `C5 · update de un id inexistente responde 404` | pasa en los tres |
| C6 | `capabase_core/test/store-contrato.test.ts` | `C6 · el mismo id en otra colección no choca` | pasa en los tres |

## Comando y resumen

`cd /home/user/SASS/capabase_core && pnpm exec vitest run test/store-contrato.test.ts`

18 casos: 15 pasados, 3 fallidos (C2, C3 y C4, solo en MemoryStore). Es lo que pide la spec §5 sobre el código
actual: la falla es la sobrescritura silenciosa de `MemoryStore.insert`.

`pnpm typecheck` (raíz): sin errores.

## Cn sin test

- C7: es una propiedad del diff, no del código en ejecución. Se verifica con
  `git diff -U0 origin/dev...HEAD -- 'capabase_core/src/store/file-store.ts' ':(exclude).fabrica'`: cada cabecera
  `@@ -a,b +c,d @@` debe tener `a` mayor o igual que 148.
- C8: es la suite completa de dos paquetes. Se verifica con `pnpm --filter @capabase/core test` y
  `pnpm --filter capausuario_nicho_juridico test` (paso `test` del gate).

## Candado

- `capabase_core/test/store-contrato.test.ts` (creado)
