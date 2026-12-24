# Construcción · tarea 66 · bloque 1/7 (RF-67, RF-71) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | RF-67: `StageTrigger`, `StageDef`, `StageHistoryEntry`, `Pack.stages`, `PackInfo.stages`, `Job.stage/stageHistory/assignee`, `JobSummary.stage/assignee`, `Stats.byStage`. RF-71: `ClosingDef`, `JobClosing`, `OutputTemplate.closing`, `Job.closing`, `StoredFile.closing`, `GeneratedOutput.replacedBy`, `closing` en las plantillas de `PackInfo` |
| capabase_core/src/engine/stages.ts | A | funciones puras `jobStageFacts`, `applyStageFacts`, `currentStage`, `responsibleUserId` (+ `STAGE_BY_SYSTEM`), sin términos del rubro |
| capabase_core/src/engine/capabase.ts | M | `patchJob(ref, mutate, audit?, facts?)` detecta hechos y avanza la etapa en el mismo `update`; `createJob` con etapa, historia y responsable; `updateJob` con `stage`/`assignee` (400 con los mensajes de la spec); `listJobs` con `stage`; `summary` con `stage`/`assignee`; `stats.byStage`; `packInfo` con `stages` y `closing`. Cierre: `addClosingFiles`, `processClosing`, `approveClosing` (+ `runClosingExtraction`, `runClosingGeneration`, `closingIssues`, `pendingClosing`, `removeDeliveredCopy`, `failClosing`); `reviewFields` acepta las claves propias del cierre; la lectura principal y los cruces ignoran archivos `closing`; volver a leer la escritura conserva los campos del cierre; `runGeneration` no revive el acompañante reemplazado; `addFiles` y `compare` extraen `acceptUploads` y `compareRead` para reutilizarlos (FA-125); `init` deja en error un cierre interrumpido |
| capabase_core/src/index.ts | M | exporta las funciones de `engine/stages.ts` |
| capabase_core/src/api/handler.ts | M | `GET jobs` lee `stage`; las tres rutas del cierre |
| capabase_core/src/api/rutas.ts | M | registra las tres rutas del cierre con sesión de empresa |
| capabase_core/src/client.ts | M | `JobListQuery.stage`; `updateJob` con `stage`/`assignee`; `uploadClosingFile`, `processClosing`, `approveClosing` |
| capabase_core/docs/CONTRATO-UI.md | M | filas de las tres rutas, `PATCH jobs/:id/fields` con las claves del cierre, `PATCH jobs/:id {stage, assignee}`, `byStage` en `GET stats` |
| capausuario_nicho_juridico/lib/pack.ts | M | `stages` (8 etapas de RF-67 · C17); `closing` de la escritura; `informe-final-cierre` oculta y descripción sin «ODE»; campos `conservador.caratula` y `conservador.enlaceSeguimiento`; validación `enlace-seguimiento` |
| capausuario_nicho_juridico/lib/etapas.ts | A | `rotuloEtapa`, `proximoPaso`, `tiempoPorEtapa`, `gruposInicio`, `responsableMostrado`, `opcionesEtapa`, `enCurso`, `SIN_DATO` |
| capausuario_nicho_juridico/lib/informe-final.ts | A | `camposDelCierre`, `estadoInformeFinal`, `pendientesDelCierre`, `puedeGenerarInforme`, `enlaceSeguro` (reciben el pack como dato; no importan `lib/pack.ts`) |
| capausuario_nicho_juridico/lib/lista-operaciones.ts | M | `filaOperacion(j, etapas?)` con `etapa`; `FiltrosOperaciones.etapa` → `stage` |
| capausuario_nicho_juridico/lib/use-job.ts | M | sondea también con `closing?.status` en curso |
| capausuario_nicho_juridico/components/app/operation-header.tsx | M | etapa, responsable y próximo paso con selectores (Regla D, solo editor/admin; lector ve texto); paso «Informe final» |
| capausuario_nicho_juridico/app/(app)/inicio/page.tsx | M | tarjetas «Vistos buenos pendientes» e «Informes por cerrar» (sin nota, S8); con error de `GET stats` sigue el `ErrorState` |
| capausuario_nicho_juridico/app/(app)/operaciones/page.tsx | M | filtro «Etapa» (también `?etapa=`) y etapa en cada fila y tarjeta |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx | M | «Tiempo en cada etapa»; tarjeta del informe con borrador o definitivo y enlace a la pantalla nueva |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx | A | pantalla del cierre: carátula, papeles, datos, cotejo, generar, definitivo e historial |

`capabase_core/src/engine/cierre.ts` (opcional en la spec) no se creó: la lógica del cierre usa métodos privados del motor (`patchJob`, `readAll`, `extractFields`, `generateOne`, `launch`) y separarla obligaba a exponerlos.

## Criterios → test que lo cubre
Verde en local: `pnpm --filter @capabase/core exec vitest run test/etapas.test.ts test/cierre.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts` → 62/62; `pnpm --filter capausuario_nicho_juridico exec vitest run lib/etapas.test.ts lib/informe-final.test.ts lib/lista-operaciones.test.ts tests/informe-final-misma-operacion.test.ts tests/informe-final.test.ts tests/flujo-escritura.test.ts lib/segundo-comprador.test.ts` → 40/40; `pnpm --filter @capabase/core test` → 1137/1137; `pnpm typecheck` sin errores (tras `pnpm install --frozen-lockfile`).
- RF-67 · C1–C16 → `capabase_core/test/etapas.test.ts` › «C1 …» a «C16 …»
- RF-67 · C17–C23 → `capausuario_nicho_juridico/lib/etapas.test.ts` › «C17 …» a «C23 …»
- RF-67 · C24–C25 → `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` › «C24 · filtro por etapa», «C25 · etapa en la fila»
- RF-67 · C26–C30 → greps de la spec sobre `operation-header.tsx`, `inicio/page.tsx`, `operaciones/page.tsx` y `[id]/page.tsx`: todos cumplen (C26: 2/3/2/3; C27: 2/4/2/2; C28: 2 y exactamente 1; C29: 18 y 3; C30: 1)
- RF-67 · C31 → líneas agregadas a `capabase_core/src` (diff + archivos nuevos): 0 coincidencias de los términos del rubro
- RF-67 · C32 → núcleo verde; jurídico **1 rojo fuera del bloque** (ver «Tests que creo mal»)
- RF-71 · C1–C16, C36 → `capabase_core/test/cierre.test.ts`; C14 además `aislamiento.test.ts` y `solo-lectura.test.ts` (32 rutas)
- RF-71 · C17–C21, C37 → `capausuario_nicho_juridico/tests/informe-final-misma-operacion.test.ts`
- RF-71 · C22 → los tres archivos en verde; `git diff origin/dev...HEAD -- capausuario_nicho_juridico/tests/informe-final.test.ts` vacío
- RF-71 · C23–C26 → `capausuario_nicho_juridico/lib/informe-final.test.ts`
- RF-71 · C27–C35 → los `rg` de la spec: cada patrón con al menos una línea; sin `<Table`; `api.*` de la pantalla = `approveClosing`, `outputUrl`, `processClosing`, `reviewFields`, `uploadClosingFile`; «crea para esta misma operación un trabajo» ya no está
- CE1–CE3 → `node scripts/fabrica/alcance.mjs verificar 66`: CUMPLE. CE4 → `base-vigente.mjs revisar` sale 0 (sin plantillas)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **Avisos del cierre antes de leer los papeles** (RF-71 · SÍ f y C20): con el cierre en `borrador` o `documentos_cargados`, `job.closing.issues` solo trae los avisos de un dato que la persona ya escribió (p. ej. el enlace inválido); lo que falta (inscripciones, campos obligatorios) se avisa desde que se leen los papeles. Causa: C20 exige `issues: []` tras guardar solo la carátula, y las validaciones del cierre darían «Falta …» antes de que vuelvan los papeles. Aprobar el cierre siempre usa la validación completa (`pendingClosing`), así que nada se genera con datos faltantes.
- **Datos opcionales del cierre sin leer no piden confirmación**: tras leer los papeles, un campo propio del cierre que no es obligatorio ni de revisión humana y quedó vacío no exige confirmarse. Causa: S6 («carátula y enlace … no bloquean la aprobación») y C32 (la tarjeta «Datos del informe» no muestra carátula ni enlace, así que no habría dónde confirmarlos). El resto de la lectura sigue la regla de siempre.
- **Validaciones del cierre**: solo corren las que nombran la plantilla de cierre en `templates` (las globales ya corren sobre el documento principal) y sin los cruces de RF-64, para no repetir en `closing.issues` los avisos de la escritura.
- `CONTRATO-UI.md` documenta también lo de RF-67 (`stage`, `assignee`, `byStage`): el archivo está en §4 por RF-71 y son las mismas rutas.

## Tests que creo mal (no los toqué: decide el aprobador)
- `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts:313` (fuera de §4 y del candado): espera `filaOperacion(item)` igual a `{ identificador, comprador, mutuaria, proyecto }`; con RF-67 · C25 la fila suma `etapa` (sin las etapas del pack sale «Sin dato», como exige el C15 de RF-62 ajustado por el probador), así que falla con `+ "etapa": "Sin dato"`. Es el único rojo de `pnpm --filter capausuario_nicho_juridico test` (126/127) y deja C32 sin cumplir. Propuesta: agregar ese archivo a §4 y sumar `etapa: "Sin dato"` al objeto esperado de la línea 313 (el mismo ajuste que el probador hizo en `lib/lista-operaciones.test.ts` · C15). No lo cambié porque CE1 no lo permite.

## Choques skill / spec (se reportan)
- La skill `reglas-proyecto` pide `mensajeDeError` de `capa_estructura_sass/src/comun/use-accion.ts`; las pantallas usan `errorMessage` de `lib/format.ts`, como fija la spec (RF-67 §6 y RF-71 §6): `@capabase/estructura` no exporta `comun/*`.
