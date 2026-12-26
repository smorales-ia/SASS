# Construcción · tarea 67 · bloque 1/8 (RF-79 · cola persistente) · vuelta 3
Estado: LISTA

## Archivos (esta vuelta; los de las vueltas 1 y 2 siguen igual)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/engine/capabase.ts | M | `regenerate` (:2676): `if (j.status === "generando" \|\| j.status === "extrayendo") return j;` después de la línea del `HttpError(400, "Las plantillas fijas no aceptan instrucciones…")` y antes de `if (params) await this.patchJob(...)`. Es la misma guardia de `approve` (:2651) y de `process` (:2198). Así un documento en curso no se vuelve a encolar y `Cola.encolar` no reemplaza un registro `en_curso` con una segunda generación del mismo documento |

## Criterios → test que lo cubre
No cambian frente a la vuelta 1. En verde en local:
- RF-79 · C1–C7 → capabase_core/test/cola.test.ts (casos «C1 · …» a «C7 · …»)
- RF-79 · C8–C18 → capabase_core/test/cola-motor.test.ts (casos «C8 · …» a «C18 · …»)
- RF-79 · C19 → `pnpm --filter @capabase/core test` (108 archivos, 1276 pruebas, código 0) y `pnpm --filter capausuario_nicho_juridico test` (38 archivos, 162 pruebas, código 0).
- Los que llaman `regenerate` sobre un documento `generada` siguen en verde: core.test.ts:286, etapas.test.ts:206, matrices.test.ts:355 e informe-final.test.ts:128 del jurídico. También aislamiento.test.ts y solo-lectura.test.ts, que llaman a la ruta `POST jobs/:id/regenerate`.

Además: `pnpm typecheck` en verde y `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/67/01-spec.md` sale 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2)
- [rev-seguridad] capabase.ts:2674, `regenerate` sobre un documento `generando` → guardia agregada como se pidió, en el lugar pedido. No se tocaron el comentario de `encolar` ni los tests del candado. Lo probé con un caso temporal en core.test.ts, ya borrado (core.test.ts no queda en el diff). El caso deja en `generando` un documento con datos de la plantilla `resumen` (review `optional`) y llama `regenerate` espiando `app.cola.encolar`. Sin la guardia: «expected "encolar" to be called +0 times, but got 1 times». Con la guardia: 0 llamadas y la respuesta sale en `generando`.

## Desvíos
- Ninguno.

## Notas fuera de alcance (FA-128)
- Siguen las de la vuelta 2: `terminar` hace `get` + `remove` sin un `remove` condicional del almacén (`store/**` está en el NO), y quedan sin tocar las bajas de rev-codigo que no estaban en los pendientes.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
