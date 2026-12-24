# Spec · tarea 66 · RF-67 · Etapas de la operación (tanda cierre 4, bloque 1)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 (tanda, bloque 1 «etapas e informe final», base) · **Versión:** rehecha con las «Respuestas» del issue (DF-047)

## 1. Objetivo
Cada operación del nicho jurídico pasa a tener una **etapa** (de «En preparación» a «Informe final listo»), un
**responsable asignado**, un **próximo paso** y el **tiempo en cada etapa**. Inicio agrupa lo que espera a la persona y la
lista filtra por etapa. La etapa avanza sola por los hechos registrados que fijó el responsable del producto (lectura,
generación, correo cotejado, respuesta enviada, carátula guardada, informe definitivo) y una persona siempre puede
corregirla. El mecanismo vive en el núcleo sin términos del rubro; las etapas, sus nombres y sus hechos, en el pack.

## 2. Contexto (fuentes)
- Spec §1.14 · **RF-67** (las 8 etapas, los dos grupos de Inicio, el filtro de la lista, responsable, próximo paso,
  tiempo en cada etapa, «la etapa solo avanza por un hecho registrado o por una persona»). Sin ⚠ en el mapa.
- **Respuestas del issue** (issue.md §Respuestas, líneas 33 y 35), que mandan sobre la versión anterior de esta spec:
  - **INT-1 · P1:** las etapas avanzan solas por estos hechos: correo de visto bueno cotejado → «En visto bueno»;
    respuesta enviada por una persona → «Visto bueno dado» o «Con reparos» según el tipo de respuesta que confirmó (no
    solo por el cotejo); carátula guardada → «En el Conservador»; informe definitivo generado → «Informe final listo».
    Desde «Con reparos», un nuevo correo cotejado vuelve a «En visto bueno». Una persona siempre puede corregir la etapa.
  - **INT-1 · P3:** el aviso va al responsable asignado de RF-67; si no hay, a quien creó la operación.
  - Las demás respuestas (RF-68 a RF-75, INT-1 · P2) no tocan esta RF; RF-73 · P2 y RF-74 · P1 solo confirman que el
    enlace no muestra plazos y que el reporte usa los tiempos por etapa de aquí.
- Spec §1.13 · RF-62 (la lista y sus filtros, a los que se suma la etapa: `lib/lista-operaciones.ts`).
- Spec §1.14 · RF-69 (correo cotejado), RF-70 (respuesta enviada), RF-71 (carátula e informe definitivo en la misma
  operación): las RF que registran los hechos. `01-spec-RF-71.md` §6 deja a esta dos hechos que puede leer: la carátula
  (`job.fields["conservador.caratula"]`) y el informe definitivo (`job.closing.status` «generada»).
- ADR-045 (núcleo sin términos del rubro: etapas y hechos son datos del pack) · ADR-002 (lo que sirve a más de un nicho va
  al núcleo) · ADR-010 (cambiar la etapa no dispara envíos).
- RO-118 (`docs/brain/reglas/capa-servidor.md`: rol antes de escribir; un rol sin permiso no escribe nada antes del 403)
  · RO-106 (los tres almacenes, mismo contrato).
- Skill `reglas-proyecto` §Mensajes y §Regla D · skill `stack-app` §Innegociables y §Móvil.
- Issue #66, «Notas»: «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec» y «Los
  informes finales ya creados como operación aparte siguen abriendo».
- Código medido (FA-48, 24-dic-2026): no existe etapa, responsable ni historia de etapas (Grep `stage|assignee` en
  `capabase_core/src` sin resultados). `Job` (`capabase_core/src/types.ts:594`) tiene `createdBy` (id de usuario,
  `capabase.ts:1204`) y `status`. Toda escritura de un trabajo por una ruta o al terminar de leer o generar pasa por
  `patchJob` (`capabase.ts:1125`): `pendiente_revision` en `:1724`, `generada` en `:1957`, guardar campos en `:1826`
  (que además vuelve `generada` a `pendiente_revision`, `:1848`). `PATCH jobs/:id` ya pasa el cuerpo a `updateJob`
  (`capabase.ts:1266`) y exige rol editor y cuenta activa. `@capabase/core` exporta desde `src/index.ts`.

## 3. Alcance
**SÍ**
- Núcleo, declaración: el pack puede declarar `stages` (lista ordenada; la primera es la de partida) con `id`, `label`,
  `next` opcional y `enters` opcional: los disparadores `{ on, templates?, from? }` que llevan a esa etapa. `GET pack` las
  entrega.
- Núcleo, hechos: un hecho es un nombre `"<clase>:<argumento>"`. El núcleo **detecta** en `patchJob`, comparando el
  trabajo antes y después del cambio, `status:<estado>` (cambió `status`), `field:<clave>` (el valor de ese campo cambió a
  uno no vacío) y `closing:<estado>` (cambió `closing.status`). `patchJob` acepta además **hechos explícitos** que le pasa
  el código que los registra (4.º parámetro `facts`).
- Núcleo, regla de avance: con cada hecho, en orden, la etapa pasa a la que lo declara si está **más adelante** en la lista
  que la actual, o si la actual está en el `from` del disparador (lo único que permite volver atrás por un hecho). Cada
  cambio por un hecho queda en la historia de etapas y en la historia del trabajo con `by: "sistema"`, en el mismo `update`.
- Núcleo, nacimiento: con un pack con etapas, el trabajo nace en la primera, con su historia de etapas iniciada; con
  cualquier pack, el responsable es quien lo creó.
- Núcleo, persona: un editor o admin cambia la etapa a cualquiera de la lista (también una anterior), o el responsable a
  otro miembro de su empresa, con `PATCH jobs/:id`. Cada cambio queda en la historia con su correo.
- Núcleo, responsable para avisos: una función pura da el responsable de un trabajo, el asignado o, si no hay, quien lo creó
  (Respuesta INT-1 · P3), para que los bloques que avisan la usen.
- Núcleo, lo antiguo: la etapa de un trabajo sin etapa guardada se calcula al leer (la última etapa cuyo disparador
  `status:` calza con su `status` y su plantilla, o la primera). No se migra nada.
- Núcleo, lectura: `GET jobs?stage=<id>[,<id>]` filtra por etapa; `JobSummary` trae la etapa y el responsable; `GET stats`
  trae el conteo por etapa (sin lo archivado).
- Núcleo, sin `stages` en el pack (nicho genérico): nada de lo anterior aparece ni cambia, salvo el responsable.
- Pack jurídico: las 8 etapas de RF-67 con sus nombres, su próximo paso y los disparadores de la Respuesta INT-1 · P1.
- Pantallas del jurídico: la etapa en cada fila de la lista y en la cabecera de la operación; el filtro por etapa en la
  lista (también desde `?etapa=`); los dos grupos en Inicio con su conteo y su enlace; responsable y próximo paso en la
  cabecera; «Tiempo en cada etapa» en el detalle; los controles para cambiar etapa y responsable con Regla D (solo editor y
  admin).

**NO**
- Pasar el hecho `compare-inbound:<cotejo>` a `patchJob` cuando un correo recibido queda cotejado en una operación
  (→ #66 RF-69, bloque 3 · Spec §1.14 · issue.md:33). Esta spec deja el nombre del hecho, el disparador en el pack y la
  regla; el bloque 3 lo emite.
- Pasar `reply-approved:<cotejo>` o `reply-objected:<cotejo>` a `patchJob` al enviar la respuesta, según el tipo de
  respuesta que la persona confirmó (→ #66 RF-70, bloque 3 · Spec §1.14 · issue.md:33), y agregar ese tipo a la respuesta.
- Guardar la carátula y generar el informe definitivo: son de RF-71 (mismo bloque 1, `01-spec-RF-71.md` §3 SÍ y §6); aquí
  solo se detectan `field:conservador.caratula` y `closing:generada` en `patchJob`.
- Avisos al responsable y próximos 14 días en Inicio (→ #66 RF-72, bloque 4 · Spec §1.14); el aviso del correo recibido
  (→ #66 RF-69, bloque 3 · Spec §1.14): usan la función de responsable de aquí.
- Etapa en el enlace de seguimiento (→ #66 RF-73, bloque 5 · Spec §1.14) y tiempo por etapa en la vista mensual o en el
  Excel (→ #66 RF-74, bloque 6 · Spec §1.14).
- Convertir o migrar los informes finales ya creados como operación aparte: siguen abriendo como hoy (issue, Notas).
- Cambiar los estados (`JobStatus`), sus rótulos (`lib/status.ts`), el filtro de estado, las cuatro tarjetas actuales de
  Inicio o el `StatusBadge`: la etapa se suma, no reemplaza al estado.
- Una ruta nueva en el handler o en `RUTAS` (`capabase_core/src/api/rutas.ts`): se usan `PATCH jobs/:id`, `PATCH
  jobs/:id/fields`, `GET jobs`, `GET stats` y `GET pack`, que ya existen.
- Avisar al asignar un responsable o escribir el cambio de etapa en la bitácora de la organización (`logOrg`): va en la
  historia del trabajo.
- Detectar hechos en escrituras que no pasan por `patchJob` (lo que la lectura llena con `jobs().update`, `capabase.ts:1682`
  y `:1707`): un campo leído de un documento no es «guardado» por nadie.
- Pantallas del nicho genérico y de `capa_estructura_sass/`; dependencias nuevas; refactor de `capabase.ts` fuera de lo
  que toca.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `StageTrigger`, `StageDef`; `Pack.stages`; `PackInfo.stages`; `Job.stage`, `Job.stageHistory`, `Job.assignee`; `JobSummary.stage`, `JobSummary.assignee`; `Stats.byStage` |
| `capabase_core/src/engine/stages.ts` | crear | funciones puras `jobStageFacts`, `applyStageFacts`, `currentStage`, `responsibleUserId` (sin términos del rubro) |
| `capabase_core/src/engine/capabase.ts` | modificar | `patchJob` con hechos detectados y explícitos; etapa y responsable al crear; `updateJob` con `stage` y `assignee`; filtro `stage` en `listJobs`; `summary`; `stats`; `packInfo` |
| `capabase_core/src/index.ts` | modificar | exportar las funciones de `engine/stages.ts` |
| `capabase_core/src/api/handler.ts` | modificar | `GET jobs` lee el parámetro `stage` |
| `capabase_core/src/client.ts` | modificar | `JobListQuery.stage` (viaja como `stage`) y `updateJob` acepta `stage` y `assignee` |
| `capabase_core/test/etapas.test.ts` | crear | pruebas C1–C16 con un pack de prueba sin términos del rubro |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `stages`: las 8 etapas de RF-67 con sus disparadores |
| `capausuario_nicho_juridico/lib/etapas.ts` | crear | funciones puras: rótulo, próximo paso, tiempo en cada etapa, grupos de Inicio, responsable mostrado, opciones del filtro, textos de Regla D |
| `capausuario_nicho_juridico/lib/etapas.test.ts` | crear | pruebas C17–C23 |
| `capausuario_nicho_juridico/lib/lista-operaciones.ts` | modificar | filtro `etapa` en `FiltrosOperaciones` y `consultaOperaciones`; `etapa` en `FilaOperacion` |
| `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` | modificar | pruebas C24–C25 (las de RF-62 siguen en verde) |
| `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` | modificar | la fila esperada de C10 (#65) suma `etapa: "Sin dato"` por C25 (vuelta 2 del bloque 1, pendiente del aprobador) |
| `capausuario_nicho_juridico/app/(app)/inicio/page.tsx` | modificar | tarjetas «Vistos buenos pendientes» e «Informes por cerrar» |
| `capausuario_nicho_juridico/app/(app)/operaciones/page.tsx` | modificar | filtro por etapa (y `?etapa=`) y etapa en cada fila |
| `capausuario_nicho_juridico/components/app/operation-header.tsx` | modificar | etapa, responsable, próximo paso y controles de cambio |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx` | modificar | sección «Tiempo en cada etapa» |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Forma fijada por esta spec** (el probador escribe contra ella; nombres de código en inglés; los bloques 3 y 6 la usan):
```ts
interface StageTrigger { on: string; templates?: string[]; from?: string[] }
interface StageDef { id: string; label: string; next?: string; enters?: StageTrigger[] }
// Pack.stages?: StageDef[]  ·  PackInfo.stages: StageDef[] ([] sin etapas)
// Job.stage?: string  ·  Job.stageHistory?: { stage: string; at: string; by: string }[]  ·  Job.assignee?: string (id de usuario)
// JobSummary.stage?: string  ·  JobSummary.assignee?: string  ·  Stats.byStage?: Record<string, number>
// Hechos: "status:<JobStatus>" · "field:<clave>" · "closing:<estado>" (detectados) ·
//         "compare-inbound:<cotejo>" · "reply-approved:<cotejo>" · "reply-objected:<cotejo>" (explícitos)
// capabase_core/src/engine/stages.ts (exportadas también desde "@capabase/core"):
//   jobStageFacts(before: Job, after: Job): string[]          // en orden: status, campos (orden de claves de after.fields), closing
//   applyStageFacts(job: Job, stages: StageDef[], facts: string[], by: string, at: string): boolean  // muta job; true si cambió
//   currentStage(job: Job, stages: StageDef[]): string | undefined   // job.stage o la calculada; undefined sin etapas
//   responsibleUserId(job: Job): string                       // job.assignee ?? job.createdBy
// patchJob(ref, mutate, audit?, facts?: string[])  ·  PATCH jobs/:id { stage?: string; assignee?: string }  ·  GET jobs?stage=a,b
```

**Pack de prueba del núcleo** (`capabase_core/test/etapas.test.ts`): plantilla `t` con `review: "required"` y un campo
`campo` de tipo texto, y otra `t2`; etapas, en orden: `uno` «Uno» (next `dos`); `dos` «Dos» (next `tres`, enters `[{ on:
"status:pendiente_revision" }]`); `tres` «Tres» (enters `[{ on: "status:generada", templates: ["t"] }]`); `cuatro` «Cuatro»
(enters `[{ on: "status:generada", templates: ["t2"] }]`); `cinco` «Cinco» (enters `[{ on: "field:campo" }]`); `seis`
«Seis» (enters `[{ on: "hecho-a", from: ["siete"] }]`); `siete` «Siete» (enters `[{ on: "hecho-b" }]`). Empresa con admin
`admin@example.com`, editor `editor@example.com` y lector `lector@example.com`; otra empresa con `otra@example.com`.
`MemoryStore`, `LocalStorage` temporal, `LocalGateway`; datos inventados (RN-12).

**Del cambio — núcleo**
- **C1** · Dado el pack de prueba · Cuando se llama `GET pack` · Entonces la respuesta trae `stages` con los 7 ids en orden
  `uno, dos, tres, cuatro, cinco, seis, siete` y sus `label`, `next` y `enters`; con un pack sin `stages`, trae `stages: []`.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C1 · GET pack entrega las etapas»
- **C2** · Dado el editor con sesión · Cuando crea un trabajo de la plantilla `t` (`POST jobs`) · Entonces el trabajo
  guardado tiene `stage: "uno"`, `stageHistory` con una entrada `{ stage: "uno", by: "editor@example.com" }` cuyo `at` es
  el `createdAt`, y `assignee` = id del editor.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C2 · nace en la primera etapa con su creador de responsable»
- **C3** · Dado un trabajo de `t` en `uno` con archivos · Cuando se procesa y la lectura termina en `pendiente_revision` ·
  Entonces `stage` = `"dos"`, `stageHistory` suma `{ stage: "dos", by: "sistema" }` y `audit` suma `{ by: "sistema",
  action: "etapa", detail: "Uno → Dos" }`.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C3 · un hecho registrado avanza la etapa»
- **C4** · Dado ese trabajo en `dos` · Cuando se aprueba y la generación termina en `generada` · Entonces `stage` = `"tres"`
  (no `"cuatro"`: su disparador es de la plantilla `t2`) con su entrada en `stageHistory` y en `audit`.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C4 · el hecho respeta la plantilla»
- **C5** · Dado un trabajo de `t` que una persona dejó en `cinco` · Cuando se vuelve a generar (`POST jobs/:id/regenerate`)
  y termina en `generada` · Entonces `stage` sigue en `"cinco"`, `stageHistory` no suma entradas y `audit` no suma ninguna
  con `action: "etapa"` (`tres` está antes y su disparador no tiene `from`).
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C5 · un hecho sin from nunca hace retroceder la etapa»
- **C6** · Dado un trabajo de `t` en `tres` y `status: "generada"` · Cuando el editor hace `PATCH jobs/:id/fields` con `{
  "campo": { "value": "Valor Prueba" } }` · Entonces `stage` = `"cinco"`, `stageHistory` suma una sola entrada `{ stage:
  "cinco", by: "sistema" }` y `audit` suma `{ by: "sistema", action: "etapa", detail: "Tres → Cinco" }` (el
  `status:pendiente_revision` que deja guardar no la lleva a `dos`, que está antes); un segundo `PATCH` con el mismo valor,
  o con `{ "campo": { "value": "" } }`, no suma nada a `stageHistory` ni entradas `etapa` a `audit`.
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 («carátula guardada»)
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C6 · guardar un campo es un hecho registrado»
- **C7** · Dados trabajos en memoria con el pack de prueba y `at` = `2026-01-01T00:00:00.000Z` · Cuando se llama
  `applyStageFacts(job, stages, facts, "sistema", at)` · Entonces: (a) en `tres` con `["hecho-a"]` pasa a `seis` y
  devuelve `true`, con `stageHistory` + `{ stage: "seis", at, by: "sistema" }` y `audit` + `{ at, by: "sistema", action:
  "etapa", detail: "Tres → Seis" }`; (b) en `siete` con `["hecho-a"]` pasa a `seis` (vuelve atrás por su `from`); (c) en
  `siete` con `["field:campo"]` sigue en `siete`, devuelve `false` y no suma nada; (d) en `uno` con `["hecho-b", "hecho-a"]`
  termina en `seis` con dos entradas nuevas, `siete` y luego `seis`; (e) con `["inexistente:x"]` o con `stages` vacío no
  cambia nada y devuelve `false`; (f) un trabajo sin `stage` con `status: "pendiente_revision"` parte de la calculada
  (`dos`) y con `["hecho-b"]` el `detail` es «Dos → Siete».
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 («Desde «Con reparos», un nuevo correo cotejado vuelve a «En visto bueno»»)
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C7 · regla de avance por hechos explícitos»
- **C8** · Dado `before` con `status: "generada"`, `fields.campo.value` `null` y `closing: { status: "borrador" }`, y
  `after` igual salvo `status: "pendiente_revision"`, `fields.campo.value` «Valor Prueba» y `closing.status` «generada» ·
  Cuando se llama `jobStageFacts(before, after)` · Entonces devuelve `["status:pendiente_revision", "field:campo",
  "closing:generada"]`; con `after` igual a `before` devuelve `[]`; si `fields.campo.value` pasa de «Valor Prueba» a `null`
  no trae `field:campo`, y si pasa a «Otro Valor» sí.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C8 · hechos detectados al guardar»
- **C9** · Dado un trabajo en `tres` · Cuando el editor hace `PATCH jobs/:id` con `{ "stage": "uno" }` · Entonces responde
  200 con `stage: "uno"`, `stageHistory` suma `{ stage: "uno", by: "editor@example.com" }` y `audit` suma `{ by:
  "editor@example.com", action: "etapa", detail: "Tres → Uno" }`; un segundo `PATCH` con `{ "stage": "uno" }` no suma nada.
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 («Una persona siempre puede corregir la etapa»)
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C9 · una persona cambia la etapa»
- **C10** · Dado un trabajo en `uno` · Cuando el lector hace `PATCH jobs/:id` con `{ "stage": "dos" }` · Entonces responde
  403 con «Tu rol no permite esta acción» y el trabajo guardado sigue con `stage: "uno"`, la misma `stageHistory`, el mismo
  `audit` y el mismo `updatedAt`.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C10 · el lector no cambia la etapa»
- **C11** · Dado un trabajo en `uno` · Cuando el editor hace `PATCH jobs/:id` con `{ "stage": "inexistente" }` · Entonces
  responde 400 con «Etapa: la opción elegida no existe» y nada cambia; con un pack sin `stages`, `{ "stage": "uno" }`
  responde igual.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C11 · etapa que no existe»
- **C12** · Dado un trabajo creado por el editor · Cuando el admin hace `PATCH jobs/:id` con `{ "assignee": <id del
  lector> }` · Entonces responde 200 con `assignee` = id del lector y `audit` suma `{ by: "admin@example.com", action:
  "responsable" }` con `detail` = nombre del lector; con `{ "assignee": <id de otra@example.com> }` o un id inventado
  responde 400 con «Responsable: la opción elegida no existe» y `assignee` no cambia.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C12 · responsable de la misma empresa»
- **C13** · Dado un trabajo con `assignee` = id del lector y `createdBy` = id del editor, y otro guardado directo en el
  almacén sin `assignee` con `createdBy` = id del editor · Cuando se llama `responsibleUserId` con cada uno · Entonces el
  primero da el id del lector y el segundo el id del editor.
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C13 · responsable para avisos»
- **C14** · Dado un trabajo de `t2` guardado directo en el almacén sin `stage` ni `stageHistory`, con `status: "generada"`,
  y otro de `t` sin `stage` con `status: "borrador"` · Cuando se piden `GET jobs/:id` de cada uno y `GET jobs` · Entonces
  responden 200 sin error, el resumen del primero trae `stage: "cuatro"` y el del segundo `stage: "uno"`, y en el almacén
  ninguno de los dos ganó `stage` (no se migra).
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C14 · lo creado antes calcula su etapa y sigue abriendo»
- **C15** · Dados 3 trabajos activos en `uno`, `dos` y `tres` y uno archivado en `dos` · Cuando se llama `GET
  jobs?stage=dos,tres` y luego `GET stats` · Entonces la lista trae solo los de `dos` y `tres` activos (`total: 2`, cada
  `JobSummary` con su `stage`) y `stats.byStage` es `{ uno: 1, dos: 1, tres: 1, cuatro: 0, cinco: 0, seis: 0, siete: 0 }`;
  con `GET jobs?stage=dos&archived=1` sale solo el archivado.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C15 · filtro y conteo por etapa»
- **C16** · Dado un pack sin `stages` · Cuando se crea, procesa y genera un trabajo y se piden `GET jobs` y `GET stats` ·
  Entonces el trabajo no tiene `stage` ni `stageHistory`, ningún `audit` tiene `action: "etapa"`, los resúmenes no traen
  `stage`, `stats` no trae `byStage` y `assignee` = id de quien lo creó.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C16 · sin etapas en el pack nada cambia»

**Del cambio — nicho jurídico** (pack real y funciones puras de `lib/etapas.ts`; datos inventados, «Cliente Prueba»)
- **C17** · Dado el pack del nicho · Cuando se lee `pack.stages` · Entonces trae, en este orden: `en_preparacion` «En
  preparación» (next `por_revisar`, sin enters); `por_revisar` «Por revisar» (next `escritura_lista`, enters `[{ on:
  "status:pendiente_revision" }]`); `escritura_lista` «Escritura lista» (next `en_visto_bueno`, enters `[{ on:
  "status:generada", templates: ["escritura"] }]`); `en_visto_bueno` «En visto bueno» (next `visto_bueno_dado`, enters
  `[{ on: "compare-inbound:visto-bueno", from: ["con_reparos"] }]`); `con_reparos` «Con reparos» (next `en_visto_bueno`,
  enters `[{ on: "reply-objected:visto-bueno" }]`); `visto_bueno_dado` «Visto bueno dado» (next `en_conservador`, enters
  `[{ on: "reply-approved:visto-bueno" }]`); `en_conservador` «En el Conservador» (next `informe_final_listo`, enters `[{
  on: "field:conservador.caratula" }]`); e `informe_final_listo` «Informe final listo» (sin next, enters `[{ on:
  "closing:generada" }, { on: "status:generada", templates: ["informe-final-cierre"] }]`).
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capausuario_nicho_juridico/lib/etapas.test.ts` › «C17 · las 8 etapas de RF-67 y sus hechos en el pack»
- **C18** · Dado un trabajo de `escritura` en memoria con `stage: "en_preparacion"` y el pack del nicho · Cuando se aplican
  con `applyStageFacts`, uno por llamada, `status:pendiente_revision`, `status:generada`, `compare-inbound:visto-bueno`,
  `reply-objected:visto-bueno`, `compare-inbound:visto-bueno`, `reply-approved:visto-bueno`,
  `field:conservador.caratula` y `closing:generada` · Entonces tras cada uno la etapa es, en orden, `por_revisar`,
  `escritura_lista`, `en_visto_bueno`, `con_reparos`, `en_visto_bueno`, `visto_bueno_dado`, `en_conservador` e
  `informe_final_listo`, y cada `stageHistory` nueva tiene `by: "sistema"`; y aparte, un trabajo en `visto_bueno_dado` con
  `compare-inbound:visto-bueno` sigue en `visto_bueno_dado`.
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capausuario_nicho_juridico/lib/etapas.test.ts` › «C18 · los hechos de la respuesta recorren las etapas»
- **C19** · Dado un trabajo en `en_visto_bueno` y otro en `informe_final_listo` · Cuando se pide el próximo paso de cada uno
  · Entonces el primero da «Próximo paso: Visto bueno dado» y el segundo no da texto (`null`).
  · **Verifica:** `capausuario_nicho_juridico/lib/etapas.test.ts` › «C19 · próximo paso»
- **C20** · Dada una `stageHistory` `[{ en_preparacion, 2026-01-01T00:00Z }, { por_revisar, 2026-01-03T12:00Z }, {
  en_preparacion, 2026-01-04T12:00Z }]` y «ahora» = `2026-01-06T12:00Z` · Cuando se calcula el tiempo en cada etapa ·
  Entonces da, en orden de primera entrada, «En preparación: 4 días» (2,5 + 2 días, días enteros hacia abajo sobre la suma)
  y «Por revisar: 1 día»; con `stageHistory` vacía o ausente da una lista vacía y la sección muestra «Sin dato».
  · **Verifica:** `capausuario_nicho_juridico/lib/etapas.test.ts` › «C20 · tiempo en cada etapa»
- **C21** · Dado `stats.byStage` `{ en_visto_bueno: 2, con_reparos: 5, en_conservador: 3 }` · Cuando se arman los grupos de
  Inicio · Entonces da dos tarjetas: «Vistos buenos pendientes» con `2` y enlace `/operaciones?etapa=en_visto_bueno`, e
  «Informes por cerrar» con `3` y enlace `/operaciones?etapa=en_conservador`; sin `byStage`, las dos con `0`.
  · **Verifica:** `capausuario_nicho_juridico/lib/etapas.test.ts` › «C21 · grupos de Inicio»
- **C22** · Dado un equipo con «Cliente Prueba», un trabajo con `assignee` = su id, otro sin `assignee` creado por ese mismo
  miembro y otro cuyo responsable ya no está en el equipo · Cuando se pide el responsable mostrado · Entonces los dos
  primeros dan «Cliente Prueba» y el tercero «Sin dato».
  · **Verifica:** `capausuario_nicho_juridico/lib/etapas.test.ts` › «C22 · responsable mostrado»
- **C23** · Dado el pack del nicho · Cuando se piden las opciones del filtro de etapa · Entonces la primera es `{ value:
  "todas", label: "Todas las etapas" }` y siguen las 8 etapas de C17 con su `id` como `value` y su `label`, en orden; y el
  texto en vuelo de los controles de etapa y responsable es «Guardando…» (con U+2026).
  · **Verifica:** `capausuario_nicho_juridico/lib/etapas.test.ts` › «C23 · opciones del filtro y texto en vuelo»
- **C24** · Dados filtros con `etapa: "con_reparos"` (y en otro caso `etapa: "todas"`) · Cuando se llama
  `consultaOperaciones` · Entonces la consulta trae `stage: "con_reparos"` (y en el otro caso no trae `stage`); los demás
  campos de RF-62 salen igual que hoy.
  · **Verifica:** `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` › «C24 · filtro por etapa»
- **C25** · Dado un `JobSummary` con `stage: "en_conservador"` (y otro sin `stage`) · Cuando se llama `filaOperacion` ·
  Entonces la fila trae `etapa: "En el Conservador"` (y en el otro caso `etapa: "Sin dato"`).
  · **Verifica:** `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` › «C25 · etapa en la fila»

**Del cambio — pantallas** (el nicho no tiene pruebas de componentes `*.test.tsx`: se verifican con grep sobre el archivo y
con las fotos del robot de capturas del PR, DF-038; la lógica está probada en C17–C25). Cada grep se corre desde la raíz;
hoy dan 0 (medido con Grep el 24-dic-2026), salvo «No pudimos cargar el resumen», que da 1.
- **C26** · Dado un admin o editor en la cabecera de una operación · Cuando cambia la etapa o el responsable en su selector ·
  Entonces, mientras `PATCH jobs/:id` está en vuelo, ese selector queda deshabilitado y junto a él se lee el texto en vuelo
  de C23; con error, el selector vuelve a habilitarse con el valor anterior y junto a él aparece el mensaje de
  `errorMessage` de `lib/format.ts` (el de la API o «Algo no salió bien. Inténtalo de nuevo.»); un lector ve la etapa y el
  responsable como texto, sin selectores.
  · **Verifica:** sobre `capausuario_nicho_juridico/components/app/operation-header.tsx`: `grep -c "errorMessage"` ≥ 1 ·
  `grep -c "canEdit"` ≥ 1 · `grep -c "disabled"` ≥ 1 · `grep -cE "enCurso|Guardando"` ≥ 1
- **C27** · Dado cualquier rol en una operación · Cuando abre su cabecera · Entonces lee «Etapa», el rótulo de la etapa,
  «Responsable» con el responsable mostrado (C22) y, si hay, el próximo paso (C19); cada selector lleva su `<Label>`
  asociado y su disparador ocupa todo el ancho a 375 px (`w-full`).
  · **Verifica:** sobre `capausuario_nicho_juridico/components/app/operation-header.tsx`:
  `grep -cE "proximoPaso|nextStep|Próximo paso"` ≥ 1 · `grep -c "Responsable"` ≥ 1 · `grep -c "w-full"` ≥ 1 ·
  `grep -c "<Label"` ≥ 2
- **C28** · Dado un usuario en Inicio · Cuando carga el resumen · Entonces ve las tarjetas «Vistos buenos pendientes» e
  «Informes por cerrar» de C21 junto a las cuatro de hoy; si `GET stats` falla, no ve los conteos sino el `ErrorState` «No
  pudimos cargar el resumen» que ya existe (nunca un `0` junto al error).
  · **Verifica:** sobre `capausuario_nicho_juridico/app/(app)/inicio/page.tsx`:
  `grep -cE "gruposInicio|Vistos buenos pendientes"` ≥ 1 · `grep -c "No pudimos cargar el resumen"` = 1
- **C29** · Dado un usuario en `/operaciones?etapa=en_visto_bueno` · Cuando se carga la lista · Entonces el filtro «Etapa»
  viene puesto en «En visto bueno» y la consulta lleva `stage: "en_visto_bueno"`; un valor de `etapa` que no está en las
  opciones de C23 deja «Todas las etapas»; cada fila muestra su etapa (C25).
  · **Verifica:** sobre `capausuario_nicho_juridico/app/(app)/operaciones/page.tsx`: `grep -c "etapa"` ≥ 3 ·
  `grep -cE "opcionesEtapa|Todas las etapas"` ≥ 1
- **C30** · Dado un usuario en el detalle de una operación · Cuando lo abre · Entonces ve la sección «Tiempo en cada etapa»
  con las filas de C20 o «Sin dato».
  · **Verifica:** `grep -c "Tiempo en cada etapa" "capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx"` = 1
- **C31** · Dado el diff del bloque · Cuando se miran las líneas agregadas al núcleo · Entonces ninguna contiene, sin
  distinguir mayúsculas, `visto bueno`, `visto-bueno`, `conservador`, `reparos`, `escritura`, `mutuari` ni `informe final`
  (ADR-045): los nombres de etapas, cotejos y campos del rubro viven solo en `lib/pack.ts`.
  · **Verifica:** `git diff origin/dev...HEAD -U0 -- capabase_core/src ':(exclude).fabrica'` en su propia llamada; en su
  salida, las líneas que empiezan con `+` tienen 0 coincidencias de esos términos.
- **C32** · Dado el bloque construido · Cuando se corren `pnpm --filter @capabase/core test` y `pnpm --filter
  capausuario_nicho_juridico test` · Entonces las dos suites terminan en verde, incluidas `tests/informe-final.test.ts` y
  `lib/lista-operaciones.test.ts` de RF-62 (los informes aparte siguen abriendo y generando).
  · **Verifica:** los dos comandos (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`), salida
  sin `failed`.

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** `capabase_core/src/engine/capabase.ts` y `engine/stages.ts` están en
  `riesgo.reglas_proyecto` de `factory.config.json` (`capabase_core/src/engine/**`, alto) y la skill `reglas-proyecto`
  marca `src/api/**` como alto (`handler.ts`): nunca auto-merge. Nada lo baja.
- **Riesgo de datos:** escribe en la base solo campos nuevos del documento del trabajo (`stage`, `stageHistory`,
  `assignee`) y entradas de su `audit`, dentro del mismo `update` de `patchJob`; nada se borra ni se migra (lo antiguo se
  calcula al leer, C14). Un hecho mal declarado en el pack movería etapas de operaciones reales sin persona: por eso solo
  avanza (salvo un `from` explícito) y una persona siempre la corrige (C9). Sin orquestador ni correos (ADR-010). No se
  apoya en que `insert` falle por duplicado (RO-106).
- **Riesgo de seguridad:** `PATCH jobs/:id` ya exige cuenta activa y rol editor antes de buscar (RO-118); el responsable se
  valida contra los usuarios de la misma empresa (C12) con el mismo 400 para un id ajeno que para uno inventado, así no se
  revela si existe. `GET stats` y `GET jobs` siguen acotados a la empresa de la sesión.
- **Hand-off a otros bloques (para el director; técnico):** el bloque 3 tiene que pasar `compare-inbound:<cotejo>` (RF-69)
  y `reply-approved:<cotejo>` / `reply-objected:<cotejo>` (RF-70, con el tipo que la persona confirmó) en el 4.º parámetro
  de `patchJob`, y RF-71 (este bloque) escribir `closing.status` y la carátula por `patchJob`. Si sus specs rehechas usan
  otro nombre de hecho, el bloque 3 usa el de aquí y lo prueba INT-1 de punta a punta. Las specs de RF-69 y RF-70 se
  rehacen a la vez que esta; no pude confirmar su SÍ nuevo (se cita issue.md:33, que lo pide con palabras).
- **Choque skill / código (se reporta):** la skill `reglas-proyecto` pide `mensajeDeError` de
  `capa_estructura_sass/src/comun/use-accion.ts`, pero `@capabase/estructura` no exporta `comun/*`
  (`capa_estructura_sass/package.json`, `exports`) y las pantallas del jurídico usan `errorMessage` de `lib/format.ts`, con
  el mismo canónico «Algo no salió bien. Inténtalo de nuevo.». La spec usa `errorMessage` (C26); exportar la pieza común es
  otro cambio.
- **S1** · Rótulos: los nombres de RF-67 con mayúscula inicial y el resto igual («En el Conservador» conserva su
  mayúscula). Fuente: Spec §1.14 RF-67.
- **S2** · «Vistos buenos pendientes» = operaciones en «En visto bueno» (llegó el correo cotejado y espera la respuesta de
  la persona); «Con reparos» espera a otros y no entra. «Informes por cerrar» = operaciones en «En el Conservador» (la
  previa a «Informe final listo»). Fuente: issue, Notas («supuesto más simple») · issue.md §Respuestas INT-1 · P1.
- **S3** · Próximo paso = el nombre de la etapa siguiente que declara el pack (`next`), mostrado como «Próximo paso:
  {etapa}»; la Spec no da textos propios y no se inventan. «Con reparos» apunta a «En visto bueno» (vuelve con un nuevo
  correo) y «En visto bueno» a «Visto bueno dado». Fuente: RF-67 · issue.md §Respuestas INT-1 · P1.
- **S4** · Responsable por omisión: quien creó la operación; lo cambia un editor o admin a cualquier miembro de su empresa
  (`GET team` ya lo entrega a todo rol). Uno que ya no está en el equipo se muestra «Sin dato» (texto que ya usa
  `lib/lista-operaciones.ts`). Para avisos, `responsibleUserId` (asignado o, si no hay, quien creó). Fuente: RF-67 · issue,
  Notas · issue.md §Respuestas INT-1 · P3.
- **S5** · Hechos: los de la Respuesta INT-1 · P1 más los de lectura (`status:pendiente_revision` → «Por revisar») y
  generación de la escritura (`status:generada` → «Escritura lista»), que existen hoy y la respuesta no quita. El informe
  final aparte (`informe-final-cierre`) generado sigue llegando a «Informe final listo». Un cambio por hecho lo firma
  `"sistema"`; el de una persona, su correo. Fuente: issue.md §Respuestas INT-1 · P1 · código medido (§2).
- **S6** · Tiempo en cada etapa: días enteros hacia abajo, sumando las veces que la operación estuvo en esa etapa; «1 día»
  en singular, «{n} días» en plural (también «0 días»). La etapa actual cuenta hasta ahora. Fuente: RF-67 (no fija
  unidad) · issue, Notas.
- **S7** · «Carátula guardada» = el valor de `conservador.caratula` pasa a uno no vacío distinto del anterior por
  `patchJob` (una persona con `PATCH jobs/:id/fields`); «informe definitivo generado» = `closing.status` pasa a
  «generada». Fuente: `01-spec-RF-71.md` §6 · issue.md §Respuestas INT-1 · P1.
- **S8** · Las tarjetas nuevas de Inicio llevan solo rótulo y conteo (sin nota): la Spec no da su texto. Fuente: skill
  `reglas-proyecto` §Mensajes.

## 7. Preguntas abiertas
Ninguna. Las respuestas del issue que tocan esta RF (INT-1 · P1 y P3) están aplicadas en C6, C7, C9, C13, C17 y C18; el
resto se resuelve con los supuestos S1–S8 (issue, Notas: «supuesto más simple»), y ninguno cambia el alcance.

## 8. Fuera de la Spec
- Nada del issue queda fuera para RF-67: «Pantallas con los componentes existentes, a 375 px sin desborde» entra como C27
  y «Los informes finales ya creados como operación aparte siguen abriendo» como C14, C17 y C32.
