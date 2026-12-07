# Pruebas en rojo · tarea 27 · bloque 3/9 · RF-37 bienvenida

## Cn → test → falla con
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `capabase_core/test/client-bienvenida.test.ts` | C1 · onboarding hace GET /api/onboarding | `TypeError: api.onboarding is not a function` |
| C2 | idem | C2 · skip, hide y sample-job | `TypeError: api.skipOnboardingStep is not a function` |
| C3 | idem | C3 · el 404 llega como ApiError | `TypeError: api.createSampleJob is not a function` |
| C4–C18 | `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx` | un caso `Cn · …` por criterio, con el nombre de la spec | `Failed to resolve import "./pagina-bienvenida"` (módulo que la spec crea) |
| C19–C29 | `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx` | un caso `Cn · …` por criterio, con el nombre de la spec | `Failed to resolve import "./lista-bienvenida"` (módulo que la spec crea) |

C1 a C3 fallan por la aserción del comportamiento que falta (el método no existe en el SDK). C4 a C29 fallan a nivel de archivo porque `pagina-bienvenida.tsx` y `lista-bienvenida.tsx` no existen todavía y la spec los crea (§4).

## Comandos y resumen
- `pnpm --filter @capabase/core exec vitest run test/client-bienvenida.test.ts` → 0 pasados / 3 fallidos.
- `cd capa_estructura_sass && pnpm exec vitest run src/bienvenida` → 2 archivos fallidos (import sin resolver), 0 casos ejecutados (26 casos escritos: C4–C29).
- `pnpm typecheck` (paquete y núcleo): los únicos errores de mis archivos son TS2307 (módulos `./pagina-bienvenida` y `./lista-bienvenida`) y TS2339 (`onboarding`, `skipOnboardingStep`, `hideOnboarding`, `createSampleJob`), todos cosas que la spec crea. No hay otros.

## Cn sin test de vitest
C30, C31, C32 y C33 son comandos `grep` sobre el código (spec §5, «Textos, colores y piezas comunes»): se verifican con el comando exacto de la spec y su salida (vacía, o con al menos un archivo en el segundo de C33). No son de vitest porque miran el código, no el comportamiento.

## Notas
- Los casos de jsdom simulan `@capabase/core/client` (con `ApiError` real), `next/navigation` y `sonner`; `localStorage` se vacía antes de cada caso. Menú y diálogo de Radix llevan stubs de jsdom (pointer capture, `ResizeObserver`, `scrollIntoView`) en `beforeAll`.
- Contrato asumido de los módulos (spec §3–§4): `PaginaBienvenida({ hrefInicio, hrefNuevoTrabajo })` y `ListaBienvenida({ hrefNuevoTrabajo })`, exportaciones con nombre; el rol del paso Equipo arranca en «Editor»; `api.me()` trae `user.role`, `user.lastLoginAt` y `org.name`; `api.pack()` trae `branding.productName` y `branding.jobNoun.singular`.

## Candado
Archivos de test creados (el constructor no puede editarlos):
- `capabase_core/test/client-bienvenida.test.ts`
- `capa_estructura_sass/src/bienvenida/pagina-bienvenida.test.tsx`
- `capa_estructura_sass/src/bienvenida/lista-bienvenida.test.tsx`
