# Construcción · tarea 48 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno) | — | La spec §6 dice que no hay código de la app que escribir salvo que C1 revele una copia nueva en la rama. Medido: C1 en verde y `grep -rnE "Intl\.DateTimeFormat\|timeZone\|diaEnSantiago" capabase_core/src` fuera de `util/chile.ts` da 0 líneas. El único archivo del cambio es la prueba del probador-rojo (`capabase_core/test/dia-santiago-unico.test.ts`, candado), que no se tocó |

## Criterios → test que lo cubre
- C1 → `capabase_core/test/dia-santiago-unico.test.ts` › «C1 · el día de Santiago vive solo en util/chile.ts» (verde)
- C2 → ídem › «C2 · encuentra otra definición de diaEnSantiago» (verde)
- C3 → ídem › «C3 · encuentra un formateador de zona horaria con otro nombre» (verde)
- C4 → ídem › «C4 · no cuenta comentarios ni util/chile.ts» (verde)
- C5 → `pnpm --filter @capabase/core test -- dia-santiago-unico`: código 0, «Test Files 1 passed (1) · Tests 4 passed (4)».
  El resumen por omisión de vitest no nombra el archivo; con `pnpm exec vitest run dia-santiago-unico --reporter=verbose`
  (en `capabase_core/`) se listan los cuatro casos como `✓ test/dia-santiago-unico.test.ts > … > C1 … C4`, 0 fallidos.
- `pnpm typecheck`: código 0 (los cuatro paquetes).
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/48/01-spec.md`: código 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno. No hubo código que escribir: la mitad «mover» la hizo #63 y la guardia es el archivo de prueba de la etapa 2.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- P1 de la spec sigue abierta: `capa_estructura_sass/src/lib/formato.ts` arma su propio formateador de America/Santiago;
  la guardia solo cubre `capabase_core/src`.
