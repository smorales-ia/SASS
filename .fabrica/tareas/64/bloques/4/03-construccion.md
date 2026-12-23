# Construcción · tarea 64 · bloque 4/7 «operaciones como unidad e IVA» (RF-56, RF-57) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código) | — | los cinco pendientes de `06-aprobacion.json` son `[probador-rojo]` (ya en `4ab4a84`) y `[gate]`; el código de la vuelta 1 (`c1acfb6`, tabla de archivos en su commit) queda en verde con las pruebas corregidas y no se toca |

## Criterios → test que lo cubre
Corridas de esta vuelta, sobre `4ab4a84` sin cambios de código:
- `pnpm --filter @capabase/core exec vitest run` → 74 archivos · 920/920
- `pnpm --filter @capabase/estructura exec vitest run` → 45 archivos · 244/244
- `pnpm --filter ./capausuario_nicho_juridico exec vitest run` → 9 archivos · 19/19
- `pnpm --filter ./capausuario_nicho_generico exec vitest run` → 5 archivos · 13/13
- `pnpm typecheck` → los cuatro paquetes sin errores
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/64/01-spec.md` → «SIN PLANTILLAS», salida 0

Mapa Cn → test (igual que la vuelta 1; ahora todos verdes):
- RF-56 · C1–C11, C18 → `capabase_core/test/operaciones.test.ts` (C10 verde con el arranque del 15-nov)
- RF-56 · C12–C14 → `capa_estructura_sass/src/componentes/plan/operaciones.test.tsx` · C15 → `src/publico/precios-operaciones.test.tsx`
- RF-56 · C16, C17 → `capa_estructura_sass/src/plataforma/operaciones.test.tsx` (verdes con el `ResizeObserver` simulado)
- RF-56 · C19 → `capausuario_nicho_juridico/lib/borrar-operacion.test.ts`
- RF-56 · C20 → `grep -c "descripcionBorrarOperacion" …/operaciones/page.tsx` = 2 · `grep -c "Los archivos que ya están en tu carpeta se mantienen" …` = 0
- RF-57 · C1–C3, C5–C11, C22 → `capabase_core/test/iva.test.ts`
- RF-57 · C4 → `grep -nE 'Number\(|parseFloat|parseInt|toFixed|Math\.' capabase_core/src/cobro/iva.ts`: salida vacía (exit 1)
- RF-57 · C12 → `cobro-contrato.test.ts` › «RF-57 · C12» · C13 → `cobro-mercadopago.test.ts` › «RF-57 · C13»
- RF-57 · C14–C18, C25 → `capa_estructura_sass/src/componentes/plan/precio-iva.test.tsx`
- RF-57 · C19, C20, C23, C24 → `capa_estructura_sass/src/plataforma/precio-iva.test.tsx` (verdes con el simulado)
- RF-57 · C21 → `grep -c -F 'CAPABASE_IVA' capa_estructura_sass/01-diseno-construccion.md` = 1
- RF-10 · C9 → `capabase_core/test/planes.test.ts` › «C9» (verde con `toHaveLength(4)`)

## Pendientes del aprobador (vuelta 2)
- 1 `[probador-rojo]` operaciones.test.ts C10 → corregido por el probador en `4ab4a84`; verde en la suite del núcleo.
- 2 `[probador-rojo]` planes.test.ts C9 → corregido en `4ab4a84`; verde.
- 3 `[probador-rojo]` plataforma/operaciones.test.tsx C16 → simulado en `4ab4a84`; C16 y C17 verdes.
- 4 `[probador-rojo]` plataforma/precio-iva.test.tsx C19 → simulado en `4ab4a84`; C19, C20, C23 y C24 verdes.
- 5 `[gate]` cuentas de los cuatro paquetes → es del gate; como referencia, las cuatro corridas de arriba (core 920,
  estructura 244, jurídico 19, genérico 13, todas en verde).

## Desvíos
- Ninguno. Sin cambios de código en esta vuelta.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
