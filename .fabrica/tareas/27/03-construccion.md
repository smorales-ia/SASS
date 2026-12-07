# Construcción · tarea 27 · bloque 6/9 · RF-40 Avisos y franjas · vuelta 3
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno) | — | El constructor no cambia código en esta vuelta. El único pendiente era la carrera en `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` (prueba del candado, bloque 5), y la corrigió el probador-rojo en 33fad25: `abrir()` espera también a que desaparezca el status «Cargando planes». El constructor solo verifica. |

El resto del bloque (vueltas 1 y 2) sigue igual: núcleo (`cuenta.ts`, `types.ts`, `client.ts`, `client-types.ts`), `src/avisos/*` (con el resumen sin «Estás al día.» cuando la carga falla, de la vuelta 2), contenedores de `src/marco/`, `src/rutas/avisos.tsx`, `src/lib/formato.ts` y `src/comun/estados-lista.tsx`.

## Criterios → test que lo cubre
- C1, C2, C3 → `capabase_core/test/cuenta-cuota.test.ts` (sin cambios en esta vuelta).
- C4 → `capabase_core/test/client-avisos.test.ts` (sin cambios en esta vuelta).
- C5–C11 → `capa_estructura_sass/src/marco/campana-avisos.test.tsx`.
- C12–C16 → `capa_estructura_sass/src/rutas/avisos.test.tsx`.
- C17–C20 → `capa_estructura_sass/src/marco/franja-cuenta.test.tsx`.
- C21 → `capa_estructura_sass/src/avisos/estilo.test.ts`.
- C22 → el comando de la spec (sin cambios: esta vuelta no agrega funciones).
- Verificación de esta vuelta, en HEAD 33fad25:
  - 10 corridas seguidas de `TZ=UTC pnpm exec vitest run src/contenedores/configuracion-plan.test.tsx` en `capa_estructura_sass`: las 10 dieron «Tests 25 passed (25)».
  - `TZ=UTC pnpm exec vitest run` en `capa_estructura_sass`: 22 archivos, 144/144.
  - `pnpm typecheck` en `capa_estructura_sass` y en la raíz: salida 0.
  - `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/27/01-spec.md`: «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- [probador-rojo] `configuracion-plan.test.tsx:146`, carrera en `abrir()` → el probador-rojo la atendió en 33fad25 con la línea exacta que pedía el pendiente (`waitFor` hasta que no haya status «Cargando planes»). Comprobé que el nombre existe en la app (`src/componentes/plan/selector-de-planes.tsx:58`, `role="status" aria-label="Cargando planes"`): la espera no pasa en vacío. El diff toca solo esa línea, ningún caso cambia lo que afirma y el código de la app no se tocó. La verificación que pedía (10 corridas 25/25 y la suite 144/144) está arriba, en verde.

## Desvíos
- Ninguno.

## Notas fuera de alcance (FA-128)
- La corrección toca una prueba del bloque 5, que ya está cerrado. Lo pidió el aprobador y queda en los pendientes del PR, como dice el commit 33fad25.
- Siguen sin tocarse los hallazgos `baja` de la vuelta 1 y lo anotado antes (§7 P1 de `pago_pendiente`, `CONTRATO-UI.md` sin los métodos de avisos, plan con `trabajosMes: 0`). Quedan como candidatos para INT-1.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
