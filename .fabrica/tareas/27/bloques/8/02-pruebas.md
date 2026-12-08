# Pruebas en rojo · tarea 27 · bloque 8/9 · RF-42 (precios)

## Cn → test → falla con
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/client-precios.test.ts` | `C1 · lectura pública de planes` | VERDE desde ya: `api.plans()` existe en `client.ts:251` (RF-39); la spec dice reutilizarlo sin cambios |
| C2–C4 | `capa_estructura_sass/src/publico/precios.test.tsx` | `C2 · cargar precios`, `C3 · errores de la carga`, `C4 · destino de Contactar` | `Failed to resolve import "./pagina-precios"` (módulo que la spec crea) |
| C5–C15 | `capa_estructura_sass/src/publico/precios.test.tsx` | `C5 · planes visibles por orden` … `C15 · precio como texto` (misma razón) | igual: `./pagina-precios`, `./tarjeta-plan`, `./cargar-precios` aún no existen |
| C16–C18 | `capa_estructura_sass/src/publico/precios-conectada.test.tsx` | `C16 · carga y muestra los planes`, `C17 · sin correo de soporte ni días de prueba`, `C18 · error y reintento con el SDK` | `Failed to resolve import "./precios-conectada"` |
| C19 | `capa_estructura_sass/src/rutas/precios.test.tsx` | `C19 · la ruta /precios dibuja la página` | `Error: NEXT_NOT_FOUND` (la ruta aún llama a `notFound()`): rojo por el comportamiento |

Supuestos de firma (la spec no los fija; se siguen los de `v0/publico`): `TarjetaPlan({ plan, hrefCrearCuenta, hrefContacto })`, `PaginaPrecios` con las props de §3, exportaciones con nombre `PaginaPrecios`, `TarjetaPlan`, `cargarPrecios`, `destinoContacto`, `PaginaPreciosConectada`. `cargarPrecios` se llama con un SDK simulado (cast `as never`).

## Comandos corridos
- `pnpm --filter @capabase/core exec vitest run test/client-precios.test.ts` → 1 pasado / 0 fallidos (C1 ya cumplido).
- `pnpm --filter @capabase/estructura exec vitest run src/publico src/rutas/precios.test.tsx` → 3 archivos fallidos (2 por import de módulos que crea la spec; C19 por `NEXT_NOT_FOUND`); 0 pasados.
- `pnpm --filter @capabase/estructura typecheck`: solo 4 errores en mis archivos, todos `TS2307 Cannot find module` de `./pagina-precios`, `./tarjeta-plan`, `./cargar-precios`, `./precios-conectada` (los crea el constructor). Sin otros errores de tipos.

## Cn sin test vitest
- C20, C21, C22: comandos `grep` de la spec (miden archivos), los corre el gate/auditor.
- C23: `pnpm --filter @capabase/estructura typecheck`, `... test` y `pnpm --filter @capabase/core test`.
- C15 incluye además el `grep -nE "Number\(|parseFloat|parseInt" .../tarjeta-plan.tsx` (salida vacía), que no está en vitest.

## Candado
Archivos de test creados (el constructor no puede editarlos):
- `capabase_core/test/client-precios.test.ts`
- `capa_estructura_sass/src/publico/precios.test.tsx`
- `capa_estructura_sass/src/publico/precios-conectada.test.tsx`
- `capa_estructura_sass/src/rutas/precios.test.tsx`

## Vuelta 2 (pendiente del aprobador)
- `capa_estructura_sass/src/rutas/precios.test.tsx`: las dos lecturas de archivo usan `path.resolve(__dirname, ...)` (import de `node:path`) en vez de `new URL(..., import.meta.url)`; aserciones de C19 sin cambios.
- `pnpm --filter @capabase/estructura exec vitest run src/rutas/precios.test.tsx` → 1 pasado / 0 fallidos. Sin errores de `pnpm typecheck` en ese archivo.
- Candado: sin cambios, `capa_estructura_sass/src/rutas/precios.test.tsx` (ya listado).
