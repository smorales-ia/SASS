# Construcción · tarea 66 · bloque 1/7 (RF-67, RF-71) · vuelta 2
Estado: LISTA

## Archivos de esta vuelta
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código) | — | Los dos pendientes de la vuelta 1 no piden código del constructor: el 1.º lo cerró el probador-rojo (commit f34d963, test del candado) y el 2.º es de los revisores. `git diff --stat 0bbd41b HEAD -- ':(exclude).fabrica'` → solo `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` (1 línea, del probador). |

## Archivos del bloque (de la vuelta 1, sin cambios)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | RF-67: `StageTrigger`, `StageDef`, `StageHistoryEntry`, `Pack.stages`, `PackInfo.stages`, `Job.stage/stageHistory/assignee`, `JobSummary.stage/assignee`, `Stats.byStage`. RF-71: `ClosingDef`, `JobClosing`, `OutputTemplate.closing`, `Job.closing`, `StoredFile.closing`, `GeneratedOutput.replacedBy`, `closing` en las plantillas de `PackInfo` |
| capabase_core/src/engine/stages.ts | A | funciones puras `jobStageFacts`, `applyStageFacts`, `currentStage`, `responsibleUserId` (+ `STAGE_BY_SYSTEM`), sin términos del rubro |
| capabase_core/src/engine/capabase.ts | M | etapas en `patchJob`/`createJob`/`updateJob`/`listJobs`/`summary`/`stats`/`packInfo`; cierre: `addClosingFiles`, `processClosing`, `approveClosing` y sus auxiliares; `acceptUploads` y `compareRead` extraídos para reutilizar (FA-125) |
| capabase_core/src/index.ts | M | exporta las funciones de `engine/stages.ts` |
| capabase_core/src/api/handler.ts | M | `GET jobs` lee `stage`; las tres rutas del cierre |
| capabase_core/src/api/rutas.ts | M | registra las tres rutas del cierre con sesión de empresa |
| capabase_core/src/client.ts | M | `JobListQuery.stage`; `updateJob` con `stage`/`assignee`; `uploadClosingFile`, `processClosing`, `approveClosing` |
| capabase_core/docs/CONTRATO-UI.md | M | rutas del cierre, claves del cierre en `PATCH jobs/:id/fields`, `PATCH jobs/:id {stage, assignee}`, `byStage` |
| capausuario_nicho_juridico/lib/pack.ts | M | `stages` (8 etapas), `closing` de la escritura, `informe-final-cierre` oculta, campos del Conservador, validación `enlace-seguimiento` |
| capausuario_nicho_juridico/lib/etapas.ts | A | rótulos, próximo paso, tiempo por etapa, grupos de inicio, responsable, opciones, `enCurso`, `SIN_DATO` |
| capausuario_nicho_juridico/lib/informe-final.ts | A | `camposDelCierre`, `estadoInformeFinal`, `pendientesDelCierre`, `puedeGenerarInforme`, `enlaceSeguro` |
| capausuario_nicho_juridico/lib/lista-operaciones.ts | M | `filaOperacion(j, etapas?)` con `etapa`; `FiltrosOperaciones.etapa` → `stage` |
| capausuario_nicho_juridico/lib/use-job.ts | M | sondea también con `closing?.status` en curso |
| capausuario_nicho_juridico/components/app/operation-header.tsx | M | etapa, responsable y próximo paso (Regla D; lector ve texto); paso «Informe final» |
| capausuario_nicho_juridico/app/(app)/inicio/page.tsx | M | tarjetas «Vistos buenos pendientes» e «Informes por cerrar» |
| capausuario_nicho_juridico/app/(app)/operaciones/page.tsx | M | filtro «Etapa» (también `?etapa=`) y etapa en fila y tarjeta |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx | M | «Tiempo en cada etapa»; tarjeta del informe final |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx | A | pantalla del cierre |

## Criterios → test que lo cubre
Medido en esta vuelta (TZ=UTC, tras `test -d node_modules || pnpm install --frozen-lockfile`):
- `pnpm --filter capausuario_nicho_juridico test` → 30 archivos, **127/127** (la vuelta 1 daba 126/127).
- `pnpm --filter @capabase/core exec vitest run test/etapas.test.ts test/cierre.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts` → 62/62.
- `pnpm typecheck` → sale 0, los 5 proyectos sin errores.
- `node scripts/fabrica/alcance.mjs verificar 66` → CE1 OK (63 archivos, todos en la spec o en la carpeta de la tarea), CE2 OK, CE3 OK · «Criterios estándar: CUMPLE»; carril completo.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → sale 0 (SIN PLANTILLAS).

Mapa Cn → test (igual que la vuelta 1):
- RF-67 · C1–C16 → `capabase_core/test/etapas.test.ts` › «C1 …» a «C16 …»
- RF-67 · C17–C23 → `capausuario_nicho_juridico/lib/etapas.test.ts`
- RF-67 · C24–C25 → `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` › «C24 · filtro por etapa», «C25 · etapa en la fila»
- RF-67 · C26–C30 → greps de la spec sobre las pantallas (cumplen; sin cambios de código desde la vuelta 1)
- RF-67 · C31 → diff de `capabase_core/src` sin términos del rubro (sin cambios desde la vuelta 1)
- RF-67 · C32 → núcleo y jurídico en verde: el jurídico ahora 127/127 (C10 de `tests/cierre3-integracion.test.ts` corregido por el probador)
- RF-71 · C1–C16, C36 → `capabase_core/test/cierre.test.ts`; C14 además `aislamiento.test.ts` y `solo-lectura.test.ts`
- RF-71 · C17–C21, C37 → `capausuario_nicho_juridico/tests/informe-final-misma-operacion.test.ts`
- RF-71 · C22 → `tests/informe-final.test.ts`, `tests/flujo-escritura.test.ts`, `lib/segundo-comprador.test.ts` en verde (dentro de los 127)
- RF-71 · C23–C26 → `capausuario_nicho_juridico/lib/informe-final.test.ts`
- RF-71 · C27–C35 → los `rg` de la spec (sin cambios desde la vuelta 1)
- CE1–CE4 → arriba

## Pendientes del aprobador (vuelta 1 → 2)
- **[probador-rojo] `tests/cierre3-integracion.test.ts:313`**: atendido por el probador-rojo en f34d963 (suma `etapa: "Sin dato"` a la fila esperada; anotado en «Cambios a pruebas que ya existían» de 02-pruebas.md; la fila ya está en §4 de `01-spec-RF-67.md` y `01-spec.md`). El constructor no lo tocó (candado). Verificado: jurídico 127/127 sin `failed` y `alcance.mjs verificar 66` con CE1 OK.
- **[gate] revisores**: no pide código del constructor; los 4 revisores (seguridad, codigo, ux, ui) corren en la etapa 5 de esta vuelta sobre el mismo diff.

## Desvíos
- Sin desvíos nuevos. Siguen vigentes los de la vuelta 1 (avisos del cierre antes de leer los papeles; datos opcionales del cierre sin leer no piden confirmación; validaciones del cierre solo las de su plantilla y sin cruces de RF-64; `CONTRATO-UI.md` documenta también lo de RF-67): están en el commit 0bbd41b de este informe.
- `capabase_core/src/engine/cierre.ts` (opcional en la spec) sigue sin crearse: la lógica del cierre usa métodos privados del motor.

## Tests que creo mal
- Ninguno en esta vuelta.

## Choques skill / spec (se reportan)
- La skill `reglas-proyecto` pide `mensajeDeError` de `capa_estructura_sass/src/comun/use-accion.ts`; las pantallas usan `errorMessage` de `lib/format.ts`, como fija la spec (RF-67 §6 y RF-71 §6): `@capabase/estructura` no exporta `comun/*`.
