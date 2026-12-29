# Construcción · tarea 66 · bloque 7/7 (INT-1) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| — | — | El constructor no cambia ningún archivo de código ni de prueba. El único pendiente era del probador-rojo (test del candado) y ya está en el commit `645c2a6`. Aquí solo se verifica. |

## Criterios → test que lo cubre
Sin cambios desde la vuelta 1. Núcleo = `capabase_core/test/integracion-cierre4.test.ts` · Nicho = `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts`
- INT-1 · C1, C2, C17 → Núcleo (3 pasados, 0 fallidos)
- INT-1 · C3 a C15 → Nicho, un caso por criterio (13 pasados, 0 fallidos)
- INT-1 · C16 → los comandos del gate (etapa 4). Aquí `pnpm typecheck` desde la raíz: los 4 paquetes `Done`, código 0; y
  `pnpm --filter capausuario_nicho_juridico lint`: 0 errores y 5 avisos, código 0 (es el paso que estaba rojo en la vuelta 1).
- INT-1 · C18 y C19 → se miden con `git diff`, como en la vuelta 1. Esta vuelta no cambió código de `capabase_core/src`, del nicho genérico ni de los tests de C19.

## Pendientes del aprobador
- `[probador-rojo] tests/cierre4-integracion.test.ts:135 — any en el default de ok` → lo atendió el probador-rojo en `645c2a6`:
  `<T = Record<string, unknown>>` y `m.ok<{ asuntos: Record<string, string> }>` en la llamada que lee `preparada.asuntos`. Solo
  cambian tipos, ningún caso ni aserción. Verificado en esta vuelta:
  - `pnpm --filter capausuario_nicho_juridico lint` → `✖ 5 problems (0 errors, 5 warnings)`, código 0.
  - `pnpm typecheck` → `capabase_core`, `capa_estructura_sass`, `capausuario_nicho_generico` y `capausuario_nicho_juridico` `Done`, código 0.
  - `pnpm exec vitest run tests/cierre4-integracion.test.ts` (en `capausuario_nicho_juridico`) → 13 pasados.
  - `pnpm exec vitest run test/integracion-cierre4.test.ts` (en `capabase_core`) → 3 pasados.

Otros controles: `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → «SIN PLANTILLAS», código 0.

## Desvíos
- Ninguno.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- Ninguna.
