# Pruebas en rojo · tarea 65 · bloque 6/9 (RF-62)

Spec: `01-spec.md`. Datos inventados (RN-12); `MemoryStore`, carpeta temporal, `LocalGateway` y `fetch` simulado.

N = `capabase_core/test/encontrar-operacion.test.ts` · J = `capausuario_nicho_juridico/lib/lista-operaciones.test.ts`

| Cn | Test | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | N | `C1 · el resumen trae identificador, mantenedores y datos de la lista` | `code`: `expected undefined to be '…'` |
| C2 | N | `C2 · el título sale de la versión usada y falta si el ítem ya no existe` | `expected undefined to be 'Entidad Antigua'` |
| C3 | N | `C3 · filtra por el ítem de cada mantenedor` | `sel.entidades` no filtra: `total: 3` en vez de 2 |
| C4 | N | `C4 · busca por identificador, nombre, RUT, mantenedores, rol y fojas` | la búsqueda por `code` da `total: 0` |
| C5 | N | `C5 · archivar saca la operación de la lista y del resumen, no del cupo` | `archivedAt` `undefined` |
| C6 | N | `C6 · recuperar devuelve la operación y repetir no cambia nada` | `archivedAt` `undefined` tras archivar |
| C7 | N | `C7 · lector, empresa ajena y cuenta suspendida no archivan` | los tres rechazos pasan hoy; falla el gemelo: el editor archiva y `archivedAt` es `undefined` |
| C8 | N | `C8 · el mismo comprador y proyecto usan carpetas distintas` | J2 queda en «…/Cliente Prueba», sin «({code})» |
| C9 | N | `C9 · cambiar el nombre hacia una carpeta ocupada también separa` | `folderSuffix` `undefined` |
| C10 | N | `C10 · subir un insumo con un nombre que ya está no pisa la carpeta` | `expected 'texto tres' to be 'texto uno'` |
| C11 | N | `C11 · lo guardado antes abre igual y tampoco se pisa` | `expected 'texto siete' to be 'texto seis'` |
| C12 | N | `C12 · el documento generado no pisa uno anterior` | `deliveredTo` no termina en `(v1) (2).docx` |
| C13 | N | `C13 · el SDK manda filtros, archivo y recuperación` | la URL lleva `selections=[object Object]` |
| C14 | J | `C14 · el pack dice dónde se busca y qué va a la lista` | `searchFields` `undefined` |
| C15 | J | `C15 · la fila de una operación` | `Cannot find module '/lib/lista-operaciones'` (la spec lo crea) |
| C16 | J | `C16 · los filtros arman la consulta` | igual que C15 |
| C17 | J | `C17 · los textos de archivar y recuperar` | igual que C15 |

## Comandos y resumen
- `cd capabase_core && pnpm exec vitest run test/encontrar-operacion.test.ts` → 0 pasados, 13 fallidos.
- `cd capausuario_nicho_juridico && pnpm exec vitest run lib/lista-operaciones.test.ts` → 0 pasados, 4 fallidos.
- `pnpm typecheck` (raíz) → sin errores en los 4 paquetes. Lo que aún no existe en los tipos (`archivedAt`,
  `folderSuffix`, `code`, `searchFields`, `selections`) se tipa en el test.

## Cn sin test
| Cn | Verificación | Motivo |
|---|---|---|
| C18–C21 | los `rg` de la spec | pantallas: el nicho no tiene pruebas de componentes, solo de `lib/` |
| C22 | el `git diff` de la spec | revisión de las líneas agregadas, no es comportamiento |
| C23 | los `rg` de la spec sobre `CONTRATO-UI.md` | documentación |
| C24 | `pnpm --filter @capabase/core test test/core.test.ts test/s3-storage.test.ts test/aislamiento.test.ts test/para-empresa.test.ts` y `pnpm --filter capausuario_nicho_juridico exec vitest run tests/flujo-escritura.test.ts tests/informe-final.test.ts` | pruebas que ya existen, sin cambios |

## Candado
- `capabase_core/test/encontrar-operacion.test.ts`
- `capausuario_nicho_juridico/lib/lista-operaciones.test.ts`
