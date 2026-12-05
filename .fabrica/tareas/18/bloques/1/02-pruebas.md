# Pruebas en rojo · tarea 18 · bloque 1/8 (RF-01, RF-02, RF-03)

## Comando

```
pnpm --filter @capabase/core exec vitest run para-empresa store-filtro aislamiento
```
Resultado: 3 archivos fallidos · 47 casos fallidos · 12 pasados (59). Los pasados son los gemelos que ya valen hoy
(RF-03 C6, C7, C8, C9 por store: el motor ya responde 404 y la función de la lista blanca está en la prueba; y
RF-01 C7). Los fallidos fallan por el comportamiento que falta, no por un typo ni un mock mal armado.

`pnpm --filter @capabase/core typecheck`: los únicos errores en estos tres archivos son los que cierra la spec
(`paraEmpresa` no existe en `Store`, el filtro de `find`/`findOne`, el módulo `src/api/rutas`). Ninguno es de otra causa.

## Cn → archivo → caso → falla con

### RF-01 · `capabase_core/test/para-empresa.test.ts` (MemoryStore, FileStore, PostgresStore)
| Cn | Caso | Falla con |
|---|---|---|
| C1 | `C1 · insert pone el orgId de la empresa (<store>)` | `TypeError: store.paraEmpresa is not a function` |
| C2 | `C2 · insert rechaza un ítem con orgId de otra empresa (<store>)` | `TypeError: store.paraEmpresa is not a function` |
| C3 | `C3 · find y findOne solo entregan la empresa (<store>)` | `TypeError: store.paraEmpresa is not a function` |
| C4 | `C4 · get de otra empresa igual que inexistente (<store>)` | `TypeError: store.paraEmpresa is not a function` |
| C5 | `C5 · update de otra empresa responde 404 y no modifica (<store>)` | `TypeError: store.paraEmpresa is not a function` |
| C6 | `C6 · remove de otra empresa no borra (<store>)` | `TypeError: store.paraEmpresa is not a function` |
| C7 | `C7 · el motor responde 404 sin tocar datos de otra empresa` | pasa hoy (guarda de regresión: los mensajes 404 actuales no cambian) |
| C8 | grep del criterio | sin test de vitest (ver «Sin test») |
| C9 | comandos del criterio | sin test de vitest |
| C10 | comandos del criterio | sin test de vitest |

### RF-02 · `capabase_core/test/store-filtro.test.ts`
| Cn | Caso | Falla con |
|---|---|---|
| C1 | `C1 · find con filtro de un campo (<store>)` | `TypeError: pred is not a function` (MemoryStore) · `object is not a function` (FileStore, Postgres) |
| C2 | `C2 · find con filtro de varios campos (<store>)` | ídem |
| C3 | `C3 · filtro y predicado juntos (<store>)` | ídem |
| C4 | `C4 · findOne por correo (<store>)` | ídem |
| C5 | `C5 · llamadas sin filtro siguen igual (<store>)` | pasa hoy (sin filtro, como hoy) |
| C6 | `C6 · nombre de campo con comilla no rompe la consulta (<store>)` | `TypeError: pred is not a function` |
| C7 | `C7 · Postgres no carga la colección completa` | `TypeError: object is not a function` en `PostgresCollection.find` |
| C8 | `C8 · índices de orgId y email idempotentes` | `expected [] to have a length of 1 but got +0` |
| C9 | `C9 · base con el esquema anterior recibe los índices` | `TypeError: object is not a function` |
| C10 | `C10 · el motor busca por correo y por empresa con filtro` | `expected 2 to be less than or equal to 1` (login carga todos los `users`) |
| C11 · C12 · C13 | greps y `pnpm --filter @capabase/core test` | sin test de vitest |

### RF-03 · `capabase_core/test/aislamiento.test.ts` (FileStore y PostgresStore, `describe.each`)
| Cn | Caso | Falla con |
|---|---|---|
| C1 | `C1 · RUTAS contiene las rutas de hoy y ninguna pública fuera de la lista` | `Cannot find module '/src/api/rutas'` (lo crea la spec) |
| C2 | `grep -c "method ===" capabase_core/src/api/handler.ts` → 0 | sin test de vitest (hoy 44) |
| C3 | `C3 · una ruta fuera de RUTAS responde 404 Ruta no encontrada` | `POST stats: expected 200 to be 404` |
| C4 | `C4 · una ruta con sesión sin caso hace fallar la matriz` | `Cannot find module '/src/api/rutas'` |
| C5 | `C5 · toda ruta con sesión pide sesión` | `Cannot find module '/src/api/rutas'` |
| C6 | `C6 · B recibe 404 con cada id de A` | pasa hoy (el motor ya responde 404; red de regresión) |
| C7 | `C7 · ningún listado de B contiene datos de A` | pasa hoy |
| C8 | `C8 · A queda igual después de la matriz` | pasa hoy |
| C9 | `C9 · la lista blanca detecta store.collection fuera de datos` | pasa hoy (valida la función de la prueba) |
| C10 | `C10 · ninguna colección por empresa se abre fuera de datos` | `expected [ …(3) ] to deeply equal []` (las 3 aperturas de `capabase.ts`) |
| C11 · C12 | comandos del criterio | sin test de vitest |

## Sin test de vitest (con su comando)
- RF-01 C8: `grep -rnE 'store\.collection(<[^>]*>)?\("(jobs|catalog_items|org_audit)"' capabase_core/src --exclude-dir=datos` sin salida y `grep -c 'paraEmpresa(' capabase_core/src/engine/capabase.ts` > 0 (mide texto; RF-03 C10 lo cubre además en vitest).
- RF-01 C9: comandos `git show` / `wc -l` del criterio, contra el commit de cierre del bloque 1 (mide el tamaño de un archivo en un commit).
- RF-01 C10: `pnpm --filter @capabase/core test` y `pnpm --filter capausuario_nicho_juridico test`.
- RF-02 C11, C12, C13: los greps y `pnpm --filter @capabase/core test` del criterio.
- RF-03 C2: `grep -c "method ===" capabase_core/src/api/handler.ts` → `0`. C11: `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose` (cada caso aparece con FileStore y PostgresStore en su título). C12: `pnpm --filter @capabase/core test` y el `git diff` de los tests existentes.

## Desviación avisada: `casos-base.ts`
La spec RF-03 pide `capabase_core/test/aislamiento/casos-base.ts`. El candado del probador solo deja escribir
`*.test.ts`: Write lo negó («fuera de lo que probador-rojo puede escribir»). No se rodeó. Los 43 casos de las rutas
de hoy (y los tipos `Caso`, `Ctx`, `Datos`) viven en `aislamiento.test.ts` (`casosBase`). La prueba además descubre y
carga cualquier `capabase_core/test/aislamiento/casos-*.ts` (exporta `casos`, y opcional `sembrar` y `fotoA`), así que
los bloques posteriores pueden sumar su archivo; un caso con la misma clave que uno de `casosBase` se ignora. El
constructor no necesita crear `casos-base.ts`; si lo crea, `casosBase` del test manda y la carpeta de CE1 (§4 de la
spec) lo admite como archivo previsto.

## Candado (el constructor no puede editarlos)
- `capabase_core/test/para-empresa.test.ts`
- `capabase_core/test/store-filtro.test.ts`
- `capabase_core/test/aislamiento.test.ts`
