# Construcción · tarea 65 · bloque 3/9 (RF-63) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/engine/capabase.ts | M | `setFileType`, dentro del mismo `patchJob`: con `def.extract === false` un archivo `leido` pasa a `no_se_lee`; con `def.extract !== false` uno `no_se_lee` pasa a `leido`; los demás estados (`pendiente`, `ilegible`, `no_soportado`) quedan igual (pendiente de rev-codigo) |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx | M | diálogo del correo con `max-h-[90svh] overflow-y-auto`; toques de 44 px a 375 px en el disparador del selector, en cada `SelectItem`, en «Pedir los que faltan» y en los dos botones del pie; el valor del selector baja de línea (`whitespace-normal text-left … line-clamp-none`) sin tocar la primitiva (pendientes de rev-ui) |

Los demás archivos del bloque quedan como en la vuelta 1 (c569cb7).

## Criterios → test que lo cubre
- C1–C10 → `capabase_core/test/insumos.test.ts`; con los de C11 y C12: `pnpm exec vitest run test/insumos.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts test/archivos-servidos.test.ts test/integracion-acceso-venta.test.ts` → 64/64 en verde. C5 sigue igual: el archivo que se corrige está `pendiente` y su estado no cambia.
- C13–C19 y C27 → `pnpm exec vitest run lib/insumos.test.ts tests/flujo-escritura.test.ts tests/informe-final.test.ts` en el jurídico → 10/10.
- C20–C26 → los `rg` de la spec siguen como en la vuelta 1; C25: las líneas nuevas no traen anchos fijos ni colores fuera del tema.
- `pnpm typecheck` sin errores · `pnpm lint` del jurídico 0 errores (2 avisos que ya existían) · `base-vigente.mjs revisar` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador
1. **[rev-ui] diálogo sin alto máximo (page.tsx:458)** → `<DialogContent className="max-h-[90svh] overflow-y-auto">`, el patrón de mantenedores/page.tsx:208. `rg -n 'max-h-\[90svh\] overflow-y-auto'` → 1 línea (462), dentro de `PedirFaltantes`. Atiende también el media de rev-ux.
2. **[rev-codigo] readStatus tras corregir el tipo (capabase.ts:1277)** → hecho como pide el pendiente. Se verificó con una prueba temporal (anexo `extract: false` + archivo `leido` → `no_se_lee`; `no_se_lee` → tipo que se lee → `leido`; `ilegible` queda) que pasó y se borró: un test nuevo en otro archivo saldría de §4 (CE1) y `insumos.test.ts` está bajo candado. `pnpm --filter @capabase/core test insumos` → 10/10.
3. **[rev-ui] toques bajo 44 px (page.tsx:422)** → `rg -n 'h-11'` da el disparador (425, `min-h-11 sm:min-h-7`), el `SelectItem` (431, `min-h-11 sm:min-h-0`), «Pedir los que faltan» (458, `h-11 sm:h-7`) y los dos del pie (478 y 481, `h-11 sm:h-8`). El `h-7` suelto se quitó.
4. **[rev-ui] valor del selector cortado (page.tsx:422)** → en el `SelectTrigger`: `whitespace-normal text-left *:data-[slot=select-value]:line-clamp-none` (línea 425); la primitiva no se tocó.

## Desvíos
- Pendientes 3 y 4 en el disparador: en vez del literal `data-[size=sm]:h-11 sm:data-[size=sm]:h-7` + `h-auto`, va `data-[size=sm]:h-auto min-h-11 sm:min-h-7`. Causa: el `data-[size=sm]:h-11` le gana a `h-auto` y deja el alto fijo, y entonces el valor en dos líneas no cabe (justo lo que pide el pendiente 4). Con `min-h` el alto mínimo es el mismo (44 px en el teléfono, 28 px desde `sm`) y crece cuando el valor baja de línea. `tailwind-merge` cambia el `data-[size=sm]:h-7` de la primitiva por `h-auto`. La verificación del aprobador (`rg 'h-11'` en el disparador) se cumple.
- Aviso que viene de la vuelta 1: `alcance.mjs verificar 65` marca CE1 por `.gitleaksignore` (commit 871792e, de la fase specs), no por este bloque.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Nota para el aprobador (FA-128): el cambio de `readStatus` en `setFileType` no tiene un caso propio en `capabase_core/test/` porque §4 no trae otro archivo de test y `insumos.test.ts` está bajo candado. Si hace falta, que el probador agregue un caso a `insumos.test.ts` en una vuelta siguiente.
