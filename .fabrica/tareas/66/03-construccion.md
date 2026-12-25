# Construcción · tarea 66 · bloque 5/7 (RF-73 · seguimiento por enlace) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ningún archivo de código) | — | los cuatro pendientes de la vuelta 1 no piden cambiar código: tres son del probador-rojo (ya hechos en f7ecfc9) y uno es del director más repetir las suites. El código es el mismo de bbdec62 |

## Criterios → test que lo cubre
- Igual que en la vuelta 1: C1–C11 → `capabase_core/test/seguimiento.test.ts`; C12 → `capabase_core/test/aislamiento.test.ts`;
  C13–C15 → `capausuario_nicho_juridico/lib/seguimiento.test.ts`; C16 → `capausuario_nicho_juridico/middleware.test.ts`;
  C22 → `capabase_core/test/solo-lectura.test.ts`; C17–C20 → los `grep` de la spec (sin cambios desde la vuelta 1).
- C21, medido en esta vuelta:
  - `pnpm --filter @capabase/core test` → 100 archivos pasados, **1222 pasados / 0 fallidos** (antes 3 fallidos).
  - `pnpm --filter capausuario_nicho_juridico test` → 35 archivos pasados, 141 pasados / 0 fallidos.
- `pnpm typecheck` → los cuatro paquetes sin errores.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- [probador-rojo] `integracion-acceso-venta.test.ts:557` suma `GET seguimiento/:token` → hecho por el probador-rojo en
  f7ecfc9. Verde en la suite completa del núcleo.
- [probador-rojo] `integracion-cobro.test.ts:626` → ídem.
- [probador-rojo] `integracion-cuentas.test.ts:504` → ídem.
- [C21] filas de §4 (director) y después repetir el gate sin cambiar código → repetí las suites y no cambié código
  (resultados arriba). La parte del director **no está hecha**: `01-spec.md` §4 no trae filas de los tres
  `integracion-*.test.ts` (Grep `integracion-` en `01-spec.md` sin resultados). Igual, `node scripts/fabrica/alcance.mjs verificar 66`
  **no los marca** en CE1: ya figuran en `01-spec-RF-69.md:188-190`, una de las 11 specs de la tanda que mira CE1
  (filas del bloque 3). Si el director quiere dejar escrito el motivo del bloque 5, puede sumar las filas o cambiar el
  motivo de esas tres en `01-spec-RF-69.md`. No me toca editar esa spec.

## Desvíos
- Ninguno en código.
- `alcance.mjs verificar 66` sigue en CE1 FALLA, pero solo por `capabase_core/test/avisos-textos.test.ts`,
  `registro-errores.test.ts` y `respaldo.test.ts`. Esos tres los cambió el commit 8a08b4f (bloque 4), no este bloque;
  ya lo anoté en la vuelta 1. Le toca al director o a la spec del bloque 4 sumar sus filas. CE3 muestra un aviso, no un error:
  `.claude/agents/revisor-ux.md` tiene 61 líneas (máximo 60). Esta rama no cambia ese archivo y queda fuera de alcance.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
