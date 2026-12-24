# Spec · tarea 66 · RF-67 · Etapas de la operación (tanda cierre 4, bloque 1)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 (tanda, bloque 1 «etapas e informe final», base)

## 1. Objetivo
Cada operación del nicho jurídico pasa a tener una **etapa** (de «En preparación» a «Informe final listo»), un
**responsable asignado**, un **próximo paso** y el **tiempo en cada etapa**. Inicio agrupa lo que espera a la persona y la
lista filtra por etapa. La etapa avanza solo por un hecho registrado o por una persona. El mecanismo vive en el núcleo
sin términos del rubro; las etapas y sus nombres, en el pack del nicho.

## 2. Contexto (fuentes)
- Spec §1.14 · **RF-67** (las 8 etapas, los dos grupos de Inicio, el filtro de la lista, responsable, próximo paso,
  tiempo en cada etapa, «la etapa solo avanza por un hecho registrado o por una persona»). Sin ⚠ en el mapa.
- Spec §1.13 · RF-62 (la lista y sus filtros, a los que se suma la etapa: `lib/lista-operaciones.ts`).
- ADR-045 (núcleo y pantallas comunes sin términos del rubro: las etapas son datos del pack) · ADR-002 (lo que sirve a
  más de un nicho va al núcleo) · ADR-010 (nada se aprueba ni envía sin persona: cambiar la etapa no dispara envíos).
- RO-118 (`docs/brain/reglas/capa-servidor.md`: rol antes de escribir; un rol sin permiso no escribe nada antes del 403)
  · RO-106 (los tres almacenes, mismo contrato).
- Skill `reglas-proyecto` §Mensajes y §Regla D · skill `stack-app` §Innegociables y §Móvil.
- Issue #66, «Notas»: «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec» y «Los
  informes finales ya creados como operación aparte siguen abriendo».
- Código medido (FA-48): hoy no existe etapa, responsable ni historia de etapas. `Job` (`capabase_core/src/types.ts:594`)
  solo tiene `status` (`JobStatus`, `:454`); el estado pasa a `pendiente_revision` al terminar de leer
  (`capabase_core/src/engine/capabase.ts:1725`) y a `generada` al terminar de generar (`:1959`); `PATCH jobs/:id` ya
  pasa el cuerpo entero a `updateJob` (`capabase_core/src/api/handler.ts:590`, `capabase.ts:1266`) y exige rol editor
  y cuenta activa.

## 3. Alcance
**SÍ**
- Núcleo: el pack puede declarar `stages` (lista ordenada; la primera es la de partida) con `id`, `label`, `next`
  opcional (id de la etapa que se muestra como próximo paso) y `enters` opcional (los hechos que llevan a esa etapa:
  un `status` del trabajo y, si se quiere, solo para ciertas plantillas). `GET pack` las entrega.
- Núcleo: al crear un trabajo con un pack que tiene etapas, el trabajo nace en la primera, con su historia de etapas
  iniciada; con cualquier pack, el responsable es quien lo creó.
- Núcleo: hecho registrado. Cuando el trabajo pasa a un `status` que una etapa declara en `enters` (y la plantilla
  calza), la etapa avanza a esa si está **más adelante** en la lista que la actual; nunca retrocede por un hecho. El
  cambio queda en la historia de etapas y en la historia del trabajo con `by: "sistema"`.
- Núcleo: una persona con rol editor o admin cambia la etapa a cualquiera de la lista, o el responsable a otro miembro
  de su empresa, con `PATCH jobs/:id`. Cada cambio queda en la historia con su correo.
- Núcleo: la etapa de un trabajo creado antes de este cambio (sin etapa guardada) se calcula al leer: la última etapa
  de la lista cuyo `enters` calza con su `status` y su plantilla, o la primera. No se migra nada.
- Núcleo: `GET jobs?stage=<id>[,<id>]` filtra por etapa; `JobSummary` trae la etapa y el responsable; `GET stats` trae
  el conteo por etapa (sin lo archivado).
- Núcleo: sin `stages` en el pack (nicho genérico) nada de lo anterior aparece ni cambia, salvo el responsable.
- Pack jurídico: las 8 etapas de RF-67 con sus nombres, su próximo paso y los hechos que hoy existen.
- Pantallas del jurídico: la etapa en cada fila de la lista y en la cabecera de la operación; el filtro por etapa en
  la lista (también desde la URL `?etapa=`); los dos grupos en Inicio con su conteo y su enlace; responsable y próximo
  paso en la cabecera; «Tiempo en cada etapa» en el detalle; los controles para cambiar etapa y responsable con
  Regla D (solo editor y admin).

**NO**
- Los hechos que llevan a «En visto bueno», «Con reparos», «Visto bueno dado», «En el Conservador» e «Informe final
  listo» dentro de la misma operación: los registran el correo de visto bueno, la respuesta y el informe final
  (→ #66 RF-69 y RF-70, bloque 3 · → #66 RF-71, bloque 1 · Spec §1.14). Este bloque deja el mecanismo y las etapas
  declaradas; esas RF solo emiten su hecho. Mismo issue y misma tanda: tienen dueño en la tabla de bloques de
  `00-recepcion.md`; sus specs aún no están escritas (RF-67 es la primera de la fase).
- Avisos al responsable y próximos 14 días en Inicio (→ #66 RF-72, bloque 4 · Spec §1.14).
- Etapa en el enlace de seguimiento (→ #66 RF-73, bloque 5) y tiempo por etapa en la vista mensual o en el Excel
  (→ #66 RF-74, bloque 6 · Spec §1.14).
- Convertir o migrar los informes finales ya creados como operación aparte: siguen abriendo como hoy (issue, Notas).
- Cambiar los estados (`JobStatus`), sus rótulos (`lib/status.ts`), el filtro de estado, las cuatro tarjetas actuales
  de Inicio o el `StatusBadge`: la etapa se suma, no reemplaza al estado.
- Una ruta nueva en el handler o en `RUTAS` (`capabase_core/src/api/rutas.ts`): se usan `PATCH jobs/:id`, `GET jobs`,
  `GET stats` y `GET pack`, que ya existen.
- Avisar por correo o en la app al asignar un responsable; escribir el cambio en la bitácora de la organización
  (`logOrg`): va en la historia del trabajo, como `archivada`/`recuperada` hoy.
- Pantallas del nicho genérico y de `capa_estructura_sass/`; dependencias nuevas; refactor de `capabase.ts` fuera de lo
  que toca.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `StageDef`; `Pack.stages`; `PackInfo.stages`; `Job.stage`, `Job.stageHistory`, `Job.assignee`; `JobSummary.stage`, `JobSummary.assignee`; `Stats.byStage` |
| `capabase_core/src/engine/capabase.ts` | modificar | etapa inicial y responsable al crear; avance por hecho al cambiar `status`; `updateJob` con `stage` y `assignee`; etapa calculada de lo antiguo; filtro `stage` en `listJobs`; `summary`; `stats`; `packInfo` |
| `capabase_core/src/api/handler.ts` | modificar | `GET jobs` lee el parámetro `stage` |
| `capabase_core/src/client.ts` | modificar | `JobListQuery.stage` (viaja como `stage`) y `updateJob` acepta `stage` y `assignee` |
| `capabase_core/test/etapas.test.ts` | crear | pruebas C1–C12 con un pack de prueba sin términos del rubro |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `stages`: las 8 etapas de RF-67 |
| `capausuario_nicho_juridico/lib/etapas.ts` | crear | funciones puras: rótulo, próximo paso, tiempo en cada etapa, grupos de Inicio, responsable mostrado, opciones del filtro, textos de Regla D |
| `capausuario_nicho_juridico/lib/etapas.test.ts` | crear | pruebas C13–C18 |
| `capausuario_nicho_juridico/lib/lista-operaciones.ts` | modificar | filtro `etapa` en `FiltrosOperaciones` y `consultaOperaciones`; `etapa` en `FilaOperacion` |
| `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` | modificar | pruebas C19–C20 (las de RF-62 siguen en verde) |
| `capausuario_nicho_juridico/app/(app)/inicio/page.tsx` | modificar | tarjetas «Vistos buenos pendientes» e «Informes por cerrar» |
| `capausuario_nicho_juridico/app/(app)/operaciones/page.tsx` | modificar | filtro por etapa (y `?etapa=`) y etapa en cada fila |
| `capausuario_nicho_juridico/components/app/operation-header.tsx` | modificar | etapa, responsable, próximo paso y controles de cambio |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx` | modificar | sección «Tiempo en cada etapa» |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Forma fijada por esta spec** (el probador escribe contra ella; nombres de código en inglés):
```ts
interface StageDef { id: string; label: string; next?: string; enters?: { status: JobStatus; templates?: string[] }[] }
// Pack.stages?: StageDef[]  ·  PackInfo.stages: StageDef[] ([] sin etapas)
// Job.stage?: string  ·  Job.stageHistory?: { stage: string; at: string; by: string }[]  ·  Job.assignee?: string (id de usuario)
// JobSummary.stage?: string  ·  JobSummary.assignee?: string  ·  Stats.byStage?: Record<string, number>
// PATCH jobs/:id  { stage?: string; assignee?: string }   ·   GET jobs?stage=a,b
```

**Pack de prueba del núcleo** (`capabase_core/test/etapas.test.ts`): plantilla `t` con `review: "required"` y otra
`t2`; etapas `uno` «Uno» (next `dos`), `dos` «Dos» (next `tres`, enters `{ status: "pendiente_revision" }`), `tres`
«Tres» (enters `{ status: "generada", templates: ["t"] }`), `cuatro` «Cuatro» (enters `{ status: "generada",
templates: ["t2"] }`). Empresa con admin `admin@example.com`, editor `editor@example.com` y lector `lector@example.com`;
otra empresa con `otra@example.com`. `MemoryStore`, `LocalStorage` temporal, `LocalGateway`; datos inventados (RN-12).

**Del cambio — núcleo**
- **C1** · Dado el pack de prueba · Cuando se llama `GET pack` · Entonces la respuesta trae `stages` con los 4 ids en
  orden `uno, dos, tres, cuatro` y sus `label`, `next` y `enters`; con un pack sin `stages`, trae `stages: []`.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C1 · GET pack entrega las etapas»
- **C2** · Dado el editor con sesión · Cuando crea un trabajo de la plantilla `t` (`POST jobs`) · Entonces el trabajo
  guardado tiene `stage: "uno"`, `stageHistory` con una entrada `{ stage: "uno", by: "editor@example.com" }` cuyo `at`
  es el `createdAt`, y `assignee` = id del editor.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C2 · nace en la primera etapa con su creador de responsable»
- **C3** · Dado un trabajo de `t` en `uno` con archivos · Cuando se procesa y la lectura termina en
  `pendiente_revision` · Entonces `stage` = `"dos"`, `stageHistory` suma `{ stage: "dos", by: "sistema" }` y `audit`
  suma `{ by: "sistema", action: "etapa", detail: "Uno → Dos" }`.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C3 · un hecho registrado avanza la etapa»
- **C4** · Dado ese trabajo en `dos` · Cuando se aprueba y la generación termina en `generada` · Entonces `stage` =
  `"tres"` (no `"cuatro"`: su `enters` es de la plantilla `t2`) con su entrada en `stageHistory` y en `audit`.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C4 · el hecho respeta la plantilla»
- **C5** · Dado un trabajo de `t` que una persona dejó en `cuatro` · Cuando se vuelve a generar (`POST
  jobs/:id/regenerate`) y termina en `generada` · Entonces `stage` sigue en `"cuatro"`, `stageHistory` no suma
  entradas y `audit` no suma ninguna con `action: "etapa"`.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C5 · un hecho nunca hace retroceder la etapa»
- **C6** · Dado un trabajo en `tres` · Cuando el editor hace `PATCH jobs/:id` con `{ "stage": "uno" }` · Entonces
  responde 200 con `stage: "uno"`, `stageHistory` suma `{ stage: "uno", by: "editor@example.com" }` y `audit` suma
  `{ by: "editor@example.com", action: "etapa", detail: "Tres → Uno" }`; un segundo `PATCH` con `{ "stage": "uno" }`
  no suma nada a `stageHistory` ni a `audit`.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C6 · una persona cambia la etapa»
- **C7** · Dado un trabajo en `uno` · Cuando el lector hace `PATCH jobs/:id` con `{ "stage": "dos" }` · Entonces
  responde 403 con «Tu rol no permite esta acción» y el trabajo guardado sigue con `stage: "uno"`, la misma
  `stageHistory`, el mismo `audit` y el mismo `updatedAt`.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C7 · el lector no cambia la etapa»
- **C8** · Dado un trabajo en `uno` · Cuando el editor hace `PATCH jobs/:id` con `{ "stage": "inexistente" }` ·
  Entonces responde 400 con «Etapa: la opción elegida no existe» y nada cambia; con un pack sin `stages`, `{ "stage":
  "uno" }` responde igual.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C8 · etapa que no existe»
- **C9** · Dado un trabajo creado por el editor · Cuando el admin hace `PATCH jobs/:id` con `{ "assignee": <id del
  lector> }` · Entonces responde 200 con `assignee` = id del lector y `audit` suma `{ by: "admin@example.com", action:
  "responsable" }` con `detail` = nombre del lector; con `{ "assignee": <id de otra@example.com> }` o un id inventado
  responde 400 con «Responsable: la opción elegida no existe» y `assignee` no cambia.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C9 · responsable de la misma empresa»
- **C10** · Dado un trabajo de `t2` guardado directo en el almacén sin `stage` ni `stageHistory`, con `status:
  "generada"`, y otro de `t` sin `stage` con `status: "borrador"` · Cuando se piden `GET jobs/:id` de cada uno y `GET
  jobs` · Entonces responden 200 sin error, el resumen del primero trae `stage: "cuatro"` y el del segundo `stage:
  "uno"`, y en el almacén ninguno de los dos ganó `stage` (no se migra).
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C10 · lo creado antes calcula su etapa y sigue abriendo»
- **C11** · Dados 3 trabajos activos en `uno`, `dos` y `tres` y uno archivado en `dos` · Cuando se llama `GET
  jobs?stage=dos,tres` y luego `GET stats` · Entonces la lista trae solo los de `dos` y `tres` activos (`total: 2`, cada
  `JobSummary` con su `stage`), y `stats.byStage` es `{ uno: 1, dos: 1, tres: 1, cuatro: 0 }` (todas las etapas, también
  las que tienen 0); con `GET jobs?stage=dos&archived=1` sale solo el archivado.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C11 · filtro y conteo por etapa»
- **C12** · Dado un pack sin `stages` · Cuando se crea, procesa y genera un trabajo y se piden `GET jobs` y `GET stats` ·
  Entonces el trabajo no tiene `stage` ni `stageHistory`, ningún `audit` tiene `action: "etapa"`, los resúmenes no
  traen `stage`, `stats` no trae `byStage` y `assignee` = id de quien lo creó.
  · **Verifica:** `capabase_core/test/etapas.test.ts` › «C12 · sin etapas en el pack nada cambia»

**Del cambio — nicho jurídico** (funciones puras de `lib/etapas.ts` y el pack; datos inventados, «Cliente Prueba»)
- **C13** · Dado el pack del nicho · Cuando se lee `pack.stages` · Entonces trae, en este orden, `en_preparacion`
  «En preparación» (next `por_revisar`), `por_revisar` «Por revisar» (next `escritura_lista`, enters `{ status:
  "pendiente_revision" }`), `escritura_lista` «Escritura lista» (next `en_visto_bueno`, enters `{ status: "generada",
  templates: ["escritura"] }`), `en_visto_bueno` «En visto bueno» (next `visto_bueno_dado`), `con_reparos` «Con reparos»
  (next `en_visto_bueno`), `visto_bueno_dado` «Visto bueno dado» (next `en_conservador`), `en_conservador` «En el
  Conservador» (next `informe_final_listo`) e `informe_final_listo` «Informe final listo» (sin next, enters `{ status:
  "generada", templates: ["informe-final-cierre"] }`).
  · **Verifica:** `capausuario_nicho_juridico/lib/etapas.test.ts` › «C13 · las 8 etapas de RF-67 en el pack»
- **C14** · Dado un trabajo en `en_visto_bueno` y otro en `informe_final_listo` · Cuando se pide el próximo paso de cada
  uno · Entonces el primero da «Próximo paso: Visto bueno dado» y el segundo no da texto (`null`).
  · **Verifica:** `capausuario_nicho_juridico/lib/etapas.test.ts` › «C14 · próximo paso»
- **C15** · Dada una `stageHistory` `[{ en_preparacion, 2026-01-01T00:00Z }, { por_revisar, 2026-01-03T12:00Z },
  { en_preparacion, 2026-01-04T12:00Z }]` y «ahora» = `2026-01-06T12:00Z` · Cuando se calcula el tiempo en cada etapa ·
  Entonces da, en orden de primera entrada, «En preparación: 4 días» (2,5 + 2 días, días enteros hacia abajo sobre la
  suma) y «Por revisar: 1 día»; con `stageHistory` vacía o ausente da una lista vacía y la sección muestra «Sin dato».
  · **Verifica:** `capausuario_nicho_juridico/lib/etapas.test.ts` › «C15 · tiempo en cada etapa»
- **C16** · Dado `stats.byStage` `{ en_visto_bueno: 2, con_reparos: 5, en_conservador: 3 }` · Cuando se arman los
  grupos de Inicio · Entonces da dos tarjetas: «Vistos buenos pendientes» con `2` y enlace `/operaciones?etapa=en_visto_bueno`,
  e «Informes por cerrar» con `3` y enlace `/operaciones?etapa=en_conservador`; sin `byStage`, las dos con `0`.
  · **Verifica:** `capausuario_nicho_juridico/lib/etapas.test.ts` › «C16 · grupos de Inicio»
- **C17** · Dado un equipo con «Cliente Prueba», un trabajo con `assignee` = su id, otro sin `assignee` creado por ese
  mismo miembro y otro cuyo responsable ya no está en el equipo · Cuando se pide el responsable mostrado · Entonces los
  dos primeros dan «Cliente Prueba» y el tercero «Sin dato».
  · **Verifica:** `capausuario_nicho_juridico/lib/etapas.test.ts` › «C17 · responsable mostrado»
- **C18** · Dado el pack del nicho · Cuando se piden las opciones del filtro de etapa · Entonces la primera es
  `{ value: "todas", label: "Todas las etapas" }` y siguen las 8 etapas de C13 con su `id` como `value` y su `label`, en
  orden; y el texto en vuelo de los controles de etapa y responsable es «Guardando…» (con U+2026).
  · **Verifica:** `capausuario_nicho_juridico/lib/etapas.test.ts` › «C18 · opciones del filtro y texto en vuelo»
- **C19** · Dados filtros con `etapa: "con_reparos"` (y en otro caso `etapa: "todas"`) · Cuando se llama
  `consultaOperaciones` · Entonces la consulta trae `stage: "con_reparos"` (y en el otro caso no trae `stage`); los demás
  campos de RF-62 salen igual que hoy.
  · **Verifica:** `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` › «C19 · filtro por etapa»
- **C20** · Dado un `JobSummary` con `stage: "en_conservador"` (y otro sin `stage`) · Cuando se llama `filaOperacion` ·
  Entonces la fila trae `etapa: "En el Conservador"` (y en el otro caso `etapa: "Sin dato"`).
  · **Verifica:** `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` › «C20 · etapa en la fila»

**Del cambio — pantallas** (el nicho no tiene pruebas de componentes `*.test.tsx`: se verifican con grep sobre el
archivo y con las fotos del robot de capturas del PR, DF-038; la lógica está probada en C13–C20). Cada grep se corre
desde la raíz del repo; hoy todos dan 0 (medido con Grep el 24-dic-2026), salvo el de «No pudimos cargar el resumen».
- **C21** · Dado un admin o editor en la cabecera de una operación · Cuando cambia la etapa o el responsable en su
  selector · Entonces, mientras `PATCH jobs/:id` está en vuelo, ese selector queda deshabilitado y junto a él se lee
  el texto en vuelo de C18; con error, el selector vuelve a habilitarse con el valor anterior y junto a él aparece el
  mensaje de `errorMessage` de `lib/format.ts` (el de la API o «Algo no salió bien. Inténtalo de nuevo.»); un lector ve
  la etapa y el responsable como texto, sin selectores.
  · **Verifica:** sobre `capausuario_nicho_juridico/components/app/operation-header.tsx`: `grep -c "errorMessage"` ≥ 1 ·
  `grep -c "canEdit"` ≥ 1 · `grep -c "disabled"` ≥ 1 · `grep -cE "enCurso|Guardando"` ≥ 1
- **C22** · Dado cualquier rol en una operación · Cuando abre su cabecera · Entonces lee «Etapa», el rótulo de la etapa,
  «Responsable» con el responsable mostrado (C17) y, si hay, el próximo paso (C14); cada selector lleva su `<Label>`
  asociado y su disparador ocupa todo el ancho a 375 px (`w-full`).
  · **Verifica:** sobre `capausuario_nicho_juridico/components/app/operation-header.tsx`: `grep -cE "proximoPaso|nextStep|Próximo paso"`
  ≥ 1 · `grep -c "Responsable"` ≥ 1 · `grep -c "w-full"` ≥ 1 · `grep -c "<Label"` ≥ 2
- **C23** · Dado un usuario en Inicio · Cuando carga el resumen · Entonces ve las tarjetas «Vistos buenos pendientes» e
  «Informes por cerrar» de C16 junto a las cuatro de hoy; si `GET stats` falla, no ve los conteos sino el `ErrorState`
  «No pudimos cargar el resumen» que ya existe (nunca un `0` junto al error).
  · **Verifica:** sobre `capausuario_nicho_juridico/app/(app)/inicio/page.tsx`: `grep -cE "gruposInicio|Vistos buenos pendientes"`
  ≥ 1 · `grep -c "No pudimos cargar el resumen"` = 1
- **C24** · Dado un usuario en `/operaciones?etapa=en_visto_bueno` · Cuando se carga la lista · Entonces el filtro
  «Etapa» viene puesto en «En visto bueno» y la consulta lleva `stage: "en_visto_bueno"`; un valor de `etapa` que no
  está en las opciones de C18 deja «Todas las etapas»; cada fila muestra su etapa (C20).
  · **Verifica:** sobre `capausuario_nicho_juridico/app/(app)/operaciones/page.tsx`: `grep -c "etapa"` ≥ 3 ·
  `grep -cE "opcionesEtapa|Todas las etapas"` ≥ 1
- **C25** · Dado un usuario en el detalle de una operación · Cuando lo abre · Entonces ve la sección «Tiempo en cada
  etapa» con las filas de C15 o «Sin dato».
  · **Verifica:** `grep -c "Tiempo en cada etapa" "capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx"` = 1
- **C26** · Dado el diff del bloque · Cuando se miran las líneas agregadas al núcleo · Entonces ninguna contiene, sin
  distinguir mayúsculas, `visto bueno`, `conservador`, `reparos`, `escritura`, `mutuaria` ni `informe final` (ADR-045).
  · **Verifica:** `git diff origin/dev...HEAD -U0 -- capabase_core/src ':(exclude).fabrica'` en su propia llamada; en su
  salida, las líneas que empiezan con `+` tienen 0 coincidencias de esos términos.
- **C27** · Dado el bloque construido · Cuando se corren `pnpm --filter @capabase/core test` y `pnpm --filter
  capausuario_nicho_juridico test` · Entonces las dos suites terminan en verde, incluidas `tests/informe-final.test.ts`
  y `lib/lista-operaciones.test.ts` de RF-62 (los informes aparte siguen abriendo y generando).
  · **Verifica:** los dos comandos, salida sin `failed`.

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** `capabase_core/src/engine/capabase.ts` está en `riesgo.reglas_proyecto` de
  `factory.config.json` (`capabase_core/src/engine/**`, alto) y la skill `reglas-proyecto` marca `src/api/**` como alto
  (`handler.ts`): nunca auto-merge. Nada lo baja.
- **Riesgo de datos:** escribe en la base solo campos nuevos del documento del trabajo (`stage`, `stageHistory`,
  `assignee`) y entradas de su `audit`; nada se borra ni se migra (lo antiguo se calcula al leer, C10). Sin orquestador
  ni correos. No se apoya en que `insert` falle por duplicado (RO-106).
- **Riesgo de seguridad:** `PATCH jobs/:id` ya exige cuenta activa y rol editor antes de buscar (RO-118); el responsable
  se valida contra los usuarios de la misma empresa (C9) con el mismo 400 para un id ajeno que para uno inventado, así
  no se revela si existe. `GET stats` y `GET jobs` siguen acotados a la empresa de la sesión.
- **Choque skill / código (se reporta):** la skill `reglas-proyecto` pide `mensajeDeError` de
  `capa_estructura_sass/src/comun/use-accion.ts`, pero `@capabase/estructura` no exporta `comun/*`
  (`capa_estructura_sass/package.json`, `exports`) y las pantallas del jurídico usan `errorMessage` de `lib/format.ts`,
  con el mismo canónico «Algo no salió bien. Inténtalo de nuevo.». La spec usa `errorMessage` (C21); exportar la pieza
  común es otro cambio.
- **S1** · Rótulos: los nombres de RF-67 con mayúscula inicial y el resto igual («En el Conservador» conserva su
  mayúscula). Fuente: Spec §1.14 RF-67.
- **S2** · «Vistos buenos pendientes» = operaciones en «En visto bueno» (llegó el visto bueno y espera el cotejo y la
  respuesta de la persona, RF-69/RF-70); «Con reparos» espera a otros y no entra. «Informes por cerrar» = operaciones en
  «En el Conservador» (la etapa previa a «Informe final listo», RF-71). Fuente: issue, Notas («supuesto más simple»).
- **S3** · Próximo paso = el nombre de la etapa siguiente que declara el pack (`next`), mostrado como «Próximo paso:
  {etapa}»; la Spec no da textos propios y no se inventan. «Con reparos» apunta a «En visto bueno» (vuelve a revisarse)
  y «En visto bueno» a «Visto bueno dado». Fuente: RF-67 y skill `reglas-proyecto` §Mensajes.
- **S4** · Responsable por omisión: quien creó la operación; lo cambia un editor o admin a cualquier miembro de su
  empresa (`GET team` ya lo entrega a todo rol). Uno que ya no está en el equipo se muestra «Sin dato» (texto que ya usa
  `lib/lista-operaciones.ts`). Fuente: RF-67 (no dice quién asigna) · issue, Notas.
- **S5** · Una persona puede poner cualquier etapa, también una anterior (corregir); un hecho solo avanza. Fuente: RF-67
  «solo avanza por un hecho registrado o por una persona».
- **S6** · Tiempo en cada etapa: días enteros hacia abajo, sumando las veces que la operación estuvo en esa etapa; «1
  día» en singular, «{n} días» en plural (también «0 días»). La etapa actual cuenta hasta ahora. Fuente: RF-67 (no fija
  unidad) · issue, Notas.
- **S7** · Los hechos que existen hoy son el fin de la lectura (`pendiente_revision`) y el fin de la generación
  (`generada`); el informe final aparte (`informe-final-cierre`) generado queda en «Informe final listo». Los demás
  hechos llegan con RF-69, RF-70 y RF-71 de esta tanda (§3 NO). Fuente: código medido (§2) · issue, Notas.
- **S8** · Las tarjetas nuevas de Inicio llevan solo rótulo y conteo (sin nota): la Spec no da su texto. Fuente: skill
  `reglas-proyecto` §Mensajes.

## 7. Preguntas abiertas
Ninguna. El issue pide resolver con el supuesto más simple lo que la Spec no dice (S2–S8); ninguno cambia el alcance.

## 8. Fuera de la Spec
- Nada del issue queda fuera para RF-67: «Pantallas con los componentes existentes, a 375 px sin desborde» entra como
  C22 y «Los informes finales ya creados como operación aparte siguen abriendo» como C10 y C27.
