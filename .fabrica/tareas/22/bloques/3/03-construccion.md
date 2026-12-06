# Construcción · tarea 22 · bloque 3/6 (RF-22, RF-23, RF-24 · historial, morosidad y cambios) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| .fabrica/tareas/22/03-construccion.md | M | Informe de la vuelta 2. Sin cambios de código: el único pendiente del aprobador era del probador-rojo (RF-22 · C7) y ya está en el commit d4859fd (`capabase_core/test/historial-cobros.test.ts:192` decodifica con `.toString("utf8")`). |

El código del bloque es el de la vuelta 1 (commit c60c361); su tabla de archivos sigue valiendo: `capabase_core/src/cobro/{historial,emisor-dte,morosidad,cambios}.ts` (A), `cobro/{aplicar,proveedor,mercadopago}.ts`, `plataforma/{suscripciones,acciones,cuenta}.ts`, `types.ts`, `api/{rutas,handler}.ts`, `engine/capabase.ts`, `server.ts` (M) y `capabase_core/test/aislamiento/casos-{historial-cobros,cambios-plan}.ts` (A).

## Criterios → test que lo cubre
Comando: `pnpm --filter @capabase/core exec vitest run test/historial-cobros.test.ts test/cobro-morosidad.test.ts test/cobro-cambios.test.ts test/aislamiento.test.ts` → 4 archivos, **68 de 68 en verde** (50 del bloque + 18 de la matriz).
- **RF-22** · C1–C9 → `capabase_core/test/historial-cobros.test.ts` › «C1…C9», 9 de 9 (C7 recorre editor, lector y soporte). C9 parte typecheck: `pnpm typecheck` → los tres paquetes «Done», sin errores. C10 → `test/aislamiento.test.ts` con `casos-historial-cobros.ts`, verde.
- **RF-23** · C1–C17 → `capabase_core/test/cobro-morosidad.test.ts` › «C1…C17», verdes.
- **RF-24** · C1–C17 y C19–C24 → `capabase_core/test/cobro-cambios.test.ts`, verdes. C18 → el caso de vitest y la matriz con `casos-cambios-plan.ts`, verdes.
- Suite del núcleo: `pnpm --filter @capabase/core test` → 40 archivos, **592 de 592**. Pruebas del jurídico: 2 archivos, 3 de 3.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/22/01-spec.md` → «SIN PLANTILLAS», código 0. `node scripts/fabrica/alcance.mjs verificar 22` → CE1, CE2 y CE3 OK, «Criterios estándar: CUMPLE», carril `sin-ui`.

## Pendientes del aprobador
- **[probador-rojo] `capabase_core/test/historial-cobros.test.ts:192` · RF-22 · C7 (latin1 → UTF-8):** lo atendió el probador-rojo en d4859fd (el archivo es del candado; el constructor no lo toca). Verificado en esta vuelta: `grep -n latin1 capabase_core/test/historial-cobros.test.ts` → vacío; la línea 192 usa `.toString("utf8")`; `vitest run test/historial-cobros.test.ts` → 9 de 9 en verde. El rojo del gate de la vuelta 1 (591/592) era ese caso: la suite queda 592/592.

## Desvíos
- Ninguno nuevo. Los de la vuelta 1 siguen igual (plan a convenir con cualquier pasarela; proveedor de la suscripción que ya no es el elegido; `sincronizarCobro` como opción de `AccionesConsola` para evitar el ciclo de import; aviso solo del día 7 si la tarea no corrió el día 3; tercera copia local de `diaEnSantiago`).

## Notas fuera de alcance (FA-128)
- Las de la vuelta 1 siguen abiertas: `pago_pendiente` sin `morosaDesde` de datos previos; pago confirmado con `cancelarAlFinal: true`; `suspendida (operador)` con cancelación pedida; matriz de RF-24 con B en prueba; `diaEnSantiago` candidata a `util/chile.ts`.
- `alcance.mjs verificar` muestra un aviso de tamaño de `brain:check` en `.claude/agents/revisor-ux.md` (61 líneas, máximo 60): no es de esta tarea ni de este bloque, y `.claude/` está fuera del candado del constructor.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
