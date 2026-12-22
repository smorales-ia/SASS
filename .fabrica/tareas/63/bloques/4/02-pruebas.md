# Pruebas en rojo · tarea 63 · bloque 4/6 (RF-22 · historial y topes de cuerpo)

## Criterio → test
| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | capabase_core/test/topes-cuerpo.test.ts | «C1 · con content-length sobre el tope las cinco rutas responden 413 sin leer el cuerpo» | `toEqual`: status 400 (docx, compare, factura) y 200 (`jobs/:id/files`) en vez de 413 |
| C2 | capabase_core/test/consola-catalogo.test.ts | «una factura con content-length sobre el tope se corta sin leer el cuerpo» | `expected 400 to be 413` |
| C3 | capabase_core/test/topes-cuerpo.test.ts | «C3 · sin content-length las cinco rutas cortan el cuerpo al pasar el tope y responden 413» | status 400 / 200 / 404 en vez de 413 y `sinLeerEntero: false` en las cinco |
| C4 | capabase_core/test/topes-cuerpo.test.ts | «C4 · un cuerpo dentro del tope sin content-length llega entero a la factura» | pasa hoy (resguardo de no regresión) |
| C5 | capabase_core/test/topes-cuerpo.test.ts | «C5 · sin sesión responde 401 antes del tope y sin leer el cuerpo» | pasa hoy (resguardo de no regresión) |
| C6 | capabase_core/test/topes-cuerpo.test.ts | «C6 · varios archivos que juntos pasan el tope de uno responden 413» | `expected [ 200, 200 ] to deeply equal [ 413, 413 ]` |
| C7 | capabase_core/test/topes-cuerpo.test.ts | «C7 · un archivo dentro del tope sin content-length se agrega al trabajo» | pasa hoy (resguardo de no regresión) |

## Comando corrido
`cd capabase_core && pnpm exec vitest run test/topes-cuerpo.test.ts test/consola-catalogo.test.ts` → 16 pasados · 4 fallidos (C1, C2, C3, C6; fallan por la aserción, no por imports ni typos).
`pnpm typecheck` (raíz) → `Done` en los paquetes, sin errores.

## Criterios sin test
- C8 · `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck` y `pnpm --filter capausuario_nicho_juridico test`, los tres con código 0 · es la corrida de la suite, no un caso de vitest.

## Notas para el constructor
- C3 usa un multipart bien formado (un solo archivo, 64 trozos de 64 KiB); el campo es `files` en `jobs/:id/files` y `file` en las demás.
- Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto`), no co-ubicadas; la spec ya lo dice (§4).

## Candado (el constructor no puede editarlos)
- capabase_core/test/topes-cuerpo.test.ts
- capabase_core/test/consola-catalogo.test.ts
