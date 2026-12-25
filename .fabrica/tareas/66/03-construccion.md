# Construcción · tarea 66 · bloque 6/7 (RF-74 reportes · RF-75 registro y eliminación) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ningún archivo de código) | — | Los tres pendientes de `06-aprobacion.json` (vuelta 1) son del probador-rojo y del gate, no del constructor: el aprobador anotó «sin cambios de código del constructor (los dos fallos son de pruebas que contradicen la spec, no del motor)». El probador ya los atendió (commit `5e9e75f`). Esta vuelta solo verifica que el código de la vuelta 1 (tabla en el commit `b444fa2`) queda en verde con las pruebas corregidas. |

## Criterios → test que lo cubre
Sin cambios frente a la vuelta 1 (commit `b444fa2`, informe anterior en la historia de la rama). Lo que cambió en esta vuelta:
- RF-74 · C11 → `capabase_core/test/tareas.test.ts` › «C3 · la primera corrida corre todo y deja el candado», ahora con
  `resumen_mensual:2026-11-20` (verde), además de `tareas-resumen-mensual.test.ts` (verde).
- RF-75 · C6 (y S5) → `capabase_core/test/s3-storage.test.ts` › «cuenta, trabajo, subir .txt, … y borrar», ahora exige que
  la copia de `deliveredTo` desaparezca tras `deleteJob` (verde), además de `registro-eliminacion.test.ts` C6 (verde).

## Verificación (corrida en esta vuelta)
- `cd capabase_core && TZ=UTC pnpm exec vitest run` sobre los 14 archivos de test del bloque (los de `02-pruebas.md` del
  core más `s3-storage`) → 14 archivos, 181 pasados / 0 fallidos.
- `cd capa_estructura_sass && pnpm exec vitest run src/marco/bitacora-privacidad.test.tsx` → 3/3.
- `cd capausuario_nicho_juridico && pnpm exec vitest run lib/reportes.test.ts lib/retencion.test.ts lib/borrar-operacion.test.ts` → 9/9.
- `cd capabase_core && TZ=UTC pnpm exec vitest run` (suite completa del core) → 104 archivos, **1252 pasados / 0 fallidos**
  (en la vuelta 1 eran 1250 / 2, los dos de «Tests que creo mal»).
- `pnpm typecheck` → sin errores (4 paquetes).
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 1 → 2)
- `[probador-rojo] tareas.test.ts:211` (sumar `resumen_mensual:2026-11-20`): lo atendió el probador en `5e9e75f`; verifiqué
  que pasa sin tocar código (`tareas.test.ts` en verde).
- `[probador-rojo] s3-storage.test.ts:466` (`.toBe(false)` y comentario): lo atendió el probador en `5e9e75f`; pasa con el
  `limpiarTrabajo` de la vuelta 1. Queda para el director sumar `capabase_core/test/s3-storage.test.ts` a §4 de
  `01-spec.md` (CE1), como dice el pendiente y repite `02-pruebas.md`.
- `[gate]` gate completo con `TZ=UTC`: es de la etapa 4. Como adelanto, la suite del core da 1252/1252 en esta vuelta.

## Desvíos
- Ninguno nuevo. Los de la vuelta 1 siguen igual (texto de `fileText` sin `detail`, `selectionSnapshots` con solo el
  título, carpetas vacías solo tras borrar un archivo, la purga sin `marcarSiProcesada`, `TEXTOS_LEGALES.version` sin
  subir —decide el responsable—, y la nota FA-128 sobre `leeme()` de la exportación de la empresa).

## Tests que creo mal (no los toqué: decide el aprobador)
- Los dos de la vuelta 1 ya los corrigió el probador.
- Sigue abierto el menor: el `rg` de RF-75 · C23 sobre `capausuario_nicho_juridico/lib` encuentra la frase dentro del propio
  `lib/retencion.test.ts` (la aserción `not.toContain`); el código no la tiene. Propongo excluir `*.test.ts` en ese comando.
