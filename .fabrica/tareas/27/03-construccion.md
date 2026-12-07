# Construcción · tarea 27 · bloque 8/9 (RF-42 · precios) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno) | — | El único pendiente de la vuelta 1 era del probador-rojo y ya está aplicado en 060c5ae (`src/rutas/precios.test.tsx`, archivo del candado). El código del bloque no cambia: `git diff --stat 62324b6 HEAD -- . ':(exclude).fabrica'` → solo `capa_estructura_sass/src/rutas/precios.test.tsx` (3 +, 2 -) |

Los archivos del bloque siguen siendo los de la vuelta 1 (commit 62324b6): `src/publico/{cabecera-publica,tarjeta-plan,preguntas-frecuentes,pie-publico,pagina-precios,precios-conectada}.tsx`, `src/publico/{cargar-precios,index}.ts` (A) y `src/rutas/precios.tsx` (M).

## Criterios → test que lo cubre
Comandos de esta vuelta: `pnpm exec vitest run src/publico src/rutas/precios.test.tsx` (en `capa_estructura_sass`) → 3 archivos, 18/18 · `pnpm exec vitest run test/client-precios.test.ts` (en `capabase_core`) → 1/1.
- C1 → `capabase_core/test/client-precios.test.ts` › «C1 · lectura pública de planes» (verde)
- C2, C3, C4 → `src/publico/precios.test.tsx` › C2, C3, C4 (verdes)
- C5–C15 → `src/publico/precios.test.tsx` › C5 … C15 (verdes). C15 además: `grep -nE "Number\(|parseFloat|parseInt" capa_estructura_sass/src/publico/tarjeta-plan.tsx` → sin salida, código 1
- C16, C17, C18 → `src/publico/precios-conectada.test.tsx` (verdes)
- C19 → `src/rutas/precios.test.tsx` › «C19 · la ruta /precios dibuja la página»: **verde** (antes rojo solo por la lectura con `new URL` bajo jsdom)
- C20, C21, C22 → sin cambios respecto de la vuelta 1 (el código no cambió); C21 segundo grep: descartado por el aprobador en `06-aprobacion.json`
- C23 → `pnpm --filter @capabase/estructura test` → 33/33 archivos, 194/194 · `pnpm typecheck` (raíz, sin tubería) → salida 0
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/27/01-spec.md` → «SIN PLANTILLAS», salida 0

## Pendientes del aprobador (vuelta 2 o 3)
- [probador-rojo] `capa_estructura_sass/src/rutas/precios.test.tsx:38` y `:40` → lo aplicó el probador-rojo en 060c5ae (`path.resolve(__dirname, …)` con `node:path`; aserciones de C19 sin cambios, verificado en el diff). Medido: `vitest run src/rutas/precios.test.tsx` en verde y la suite del paquete 194/194, así que el paso test del gate debería salir en ok. El constructor no tocó el test (candado).

## Desvíos
- Ninguno en esta vuelta. Los de la vuelta 1 (reutilizar `ListaError` y `useCarga`, marca sin enlace mientras no hay nombre) siguen igual.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. El de C19 ya está corregido; el segundo grep de C21 quedó descartado por el aprobador (el director lo avisa en el PR).
