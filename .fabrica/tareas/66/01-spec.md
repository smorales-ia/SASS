# Spec · bloque 1/7 · etapas e informe final (tarea 66)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-67 · C1». -->

- **Bloque:** 1/7 · **RF:** RF-67, RF-71 · **Base:** sí

---

<!-- 01-spec-RF-67.md -->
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

---

<!-- 01-spec-RF-71.md -->
# Spec · tarea 66 · RF-71 · Informe final de la operación (bloque 1 «etapas e informe final»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 (tanda, bloque 1 de 7, base, junto con RF-67)

## 1. Objetivo
El informe final deja de ser una operación aparte: se cierra dentro de la misma operación de la escritura, con los datos
ya aprobados y sin volver a subir la ODE. El abogado (editor o admin) sube los papeles del Conservador; la app lee las
inscripciones, las coteja con la escritura, él las aprueba y sale el informe definitivo, que reemplaza al borrador en la
carpeta y deja los dos en el historial. En la misma operación anota la carátula del Conservador y su enlace de seguimiento.

## 2. Contexto (fuentes)
- Spec §1.14 · **RF-71** (fila 206, sin ⚠ en el mapa): vive en la misma operación de la escritura; toma sus datos
  aprobados sin volver a pedir la ODE; con los papeles del Conservador lee fojas, número y año de dominio, hipoteca y
  prohibiciones, los coteja con la escritura, la persona los aprueba y se genera el definitivo, que reemplaza el
  borrador en la carpeta y conserva ambos en el historial; registra la carátula del Conservador y su enlace de seguimiento.
- Spec §1.12 · **RF-56** (cruce del mapa): la escritura, sus cotejos y su informe final son **una** operación en
  `trabajosMes`. `01-spec-RF-56.md` de #64 (§3 NO, líneas 90-92) deja a esta tanda «construir el informe final dentro
  de la operación» y dice que, hecho eso, su C4 ya lo cubre (→ #64 RF-56 · Spec §1.12).
- Spec §1.13 · RN-11 (ningún documento sale sin la aprobación de una persona con rol para aprobar) · RN-12 (solo muestras
  ficticias). Spec §1.14 · RF-67 (mismo bloque: etapas «en el Conservador» e «informe final listo», «la etapa solo avanza
  por un hecho registrado o por una persona») · RF-68 (bloque 2: cómo calza un dato en el cotejo) · RF-75 (bloque 6:
  eliminar una operación borra sus archivos).
- ADR-002 (lo que sirve a más de un nicho va al núcleo) · ADR-009 (plantilla fija: la IA solo lee) · ADR-010 (nada se
  genera ni entrega sin aprobación; lo ausente sale `______`; cada corrección versionada) · ADR-045 (el núcleo y las
  pantallas comunes sin términos de rubro) · ADR-050 (cierre en cinco tandas; «escritura, cotejos e informe final cuentan
  una vez») · `capa_estructura_sass/06-plan-cierre-tandas.md` §1 fila 4 («informe final en la misma operación») y §6
  («Consulta automática al Conservador» queda fuera: «se registra la carátula y el enlace»).
- Issue #66, Notas: «Los informes finales ya creados como operación aparte siguen abriendo» · «Lo genérico va en el núcleo
  sin términos del rubro» · «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec» ·
  «Pantallas con los componentes existentes, a 375 px sin desborde» · «Solo muestras ficticias».
- Skills de proyecto: `reglas-proyecto` (§Mensajes, §Regla D; `capabase_core/src/engine/**` y `src/api/**` son riesgo
  alto) · `stack-app` (componentes de `components/ui`, variables de tema, 375 px, foco y etiquetas).
- Código medido (FA-48, 24-dic-2026). La premisa es cierta: hoy el informe final es otro trabajo.
  - `capausuario_nicho_juridico/lib/pack.ts:666` la escritura tiene `companions: ["informe-final"]` (borrador oculto,
    `:669-680`); `:682-700` `informe-final-cierre` es una plantilla visible que pide «ODE u hoja resumen y certificado
    del Conservador» (`:687`) y `requires` mutuaria y proyecto: se crea como trabajo nuevo. `:205-225`
    `INFORME_CIERRE_FIELDS` = 18 claves de la escritura + `informeFields` (`:184-203`: `informe.fechaOtorgamiento`, 12
    `cbr.*`, `informe.observaciones`, `informe.lugar`, `abogado.nombre`). `:743-766` validación `inscripciones-cbr` solo
    para `informe-final-cierre`. `:806-813` cotejo `inscripciones-cbr` (nombre, RUT, rol, monto).
  - `capausuario_nicho_juridico/tests/informe-final.test.ts:45` crea el trabajo `informe-final-cierre` con la ODE, la
    hoja resumen y el certificado (`:17`, `:54`): es el comportamiento de hoy, que debe seguir abriendo.
  - `capabase_core/src/engine/capabase.ts:1952-1955` los acompañantes se generan en cada aprobación; `:2027-2037` cada
    salida se copia a la carpeta de entrega sin pisar (`freeFileName`); `:1676-1735` `runExtraction` lee **todos** los
    archivos y reemplaza `x.fields` entero (`:1708`); `:1779-1781` solo lo corregido por una persona prevalece;
    `:1823` `reviewFields` admite `generada` y `:1848` la pasa a `pendiente_revision`; `:1825` solo acepta claves de la
    plantilla del trabajo; `:1876` `pendingApproval` bloquea con todo `job.issues` de nivel error; `:2087` `latest` filtra
    por `job.templateId`; `:2176` el cotejo se guarda en `job.comparisons` con su evento; `:737` 403 «Tu rol no permite
    esta acción».
  - `capabase_core/src/types.ts:222` `companions`; `:426-427` `GET pack` entrega `companions` y `hidden`; `:502-519`
    `GeneratedOutput`; `:594-636` `Job` (sin datos de cierre).
  - `capabase_core/src/api/handler.ts:592-603` y `:627-633` (archivos y cotejo, un archivo por petición con
    `formularioConTope`); `capabase_core/src/api/rutas.ts:114-132`; `capabase_core/docs/CONTRATO-UI.md:60-75`.
  - `capabase_core/test/aislamiento.test.ts:35-39` exige un caso por cada ruta con sesión;
    `capabase_core/test/solo-lectura.test.ts:217-222` exige las 29 mutaciones de hoy con 402.
  - Pantallas: `app/(app)/operaciones/[id]/page.tsx:139-141,277-302` tarjeta «Borrador del informe final» con el texto
    «crea para esta misma operación un trabajo con la plantilla Informe final de la operación» (`:299`);
    `components/app/operation-header.tsx:10,51-56` pasos Insumos, Revisión, Escritura, Cotejo; `lib/use-job.ts:8,15` sondea
    solo por `job.status`; `visto-bueno/page.tsx:190-211` ya lista «Cotejos anteriores» de `job.comparisons`.
  - `capabase_core/src/plataforma/cuenta.ts:37` `uso.trabajosMes` (cuenta trabajos creados).
- Specs hermanas: ninguna spec de #66 existe aún (Glob `.fabrica/tareas/66/01-spec*.md`). Grep `→ #66` en
  `.fabrica/tareas/*/01-spec*.md`: solo `64/01-spec-RF-56.md:90`, que deja aquí el informe en la misma operación (en el SÍ).

## 3. Alcance
**SÍ**
- (a) **Núcleo, genérico** (ADR-002, ADR-045): una plantilla puede declarar un **cierre** `closing: { templateId, replaces?,
  compare? }` (S1): una plantilla de cierre que se completa dentro del mismo trabajo después de generar el documento
  principal, el acompañante que reemplaza en la carpeta y el cotejo que se corre con cada archivo del cierre. `GET pack`
  lo entrega.
- (b) El trabajo guarda su cierre en `job.closing = { templateId, status, issues, error?, startedAt?, finishedAt? }`
  (`status` usa los valores de `JobStatus`), separado de `job.status` y de `job.issues`: nada del cierre cambia el estado
  ni bloquea la aprobación del documento principal (S2).
- (c) Tres rutas con sesión de empresa, rol editor y cuenta activa: `POST jobs/:id/closing/files` (multipart `files`,
  un archivo por petición, mismas reglas de formato, tope y apertura que `POST jobs/:id/files`) · `POST
  jobs/:id/closing/process` · `POST jobs/:id/closing/approve`; y sus métodos del SDK `api.uploadClosingFile(id, file)`,
  `api.processClosing(id)` y `api.approveClosing(id)`; en el motor, `addClosingFiles`, `processClosing` y
  `approveClosing`. Exigen que la plantilla declare cierre y que el trabajo esté `generada` con al menos una salida de
  su plantilla (S4).
- (d) Los archivos del cierre quedan en `job.files` con `closing: true`; la lectura del documento principal (`POST
  jobs/:id/process`) los ignora.
- (e) Leer el cierre lee solo los archivos del cierre y solo los campos de la plantilla de cierre que la plantilla
  principal no tiene; los compartidos conservan su valor aprobado sin tocarse (S3). Corre las validaciones de la
  plantilla de cierre en `job.closing.issues` y el cotejo `closing.compare` con cada archivo del cierre (en
  `job.comparisons`, S10).
- (f) `PATCH jobs/:id/fields` acepta las claves propias del cierre cuando el trabajo ya tiene salida principal: no cambia
  `job.status`, crea `job.closing` en «borrador» si no existía, recalcula `job.closing.issues` y, si el cierre estaba
  `generada` o `error_generacion`, lo deja en `pendiente_revision`. Un cambio que trae también claves del documento
  principal sigue como hoy.
- (g) Aprobar el cierre exige confirmar sus campos y ningún error en `job.closing.issues`, con el mismo 409
  `revision_incompleta` que aprobar; genera la salida de la plantilla de cierre con todos los datos del trabajo; quita
  de la carpeta de entrega la copia del acompañante `replaces` (si sigue igual a la que dejó la app, S5) y lo marca
  `replacedBy`; las salidas anteriores siguen en `job.outputs` y se descargan. Una falla deja el cierre en
  `error_generacion` sin tocar el documento principal.
- (h) Volver a generar el documento principal no vuelve a generar el acompañante que un cierre ya reemplazó.
- (i) **Nicho jurídico** (`lib/pack.ts`): la escritura declara el cierre `informe-final-cierre` que reemplaza a
  `informe-final` y coteja con `inscripciones-cbr`; `informe-final-cierre` pasa a `hidden: true` (ya no se crea como
  operación aparte desde la galería) y su descripción deja de pedir la ODE; dos campos nuevos del cierre, «Número de
  carátula del Conservador» y «Enlace de seguimiento de la carátula», y una validación del enlace (S6, S7).
- (j) Las operaciones `informe-final-cierre` ya creadas siguen abriendo, revisándose y generando igual que hoy (S8).
- (k) **Pantallas del nicho**: paso «Informe final» en la cabecera de la operación; pantalla nueva
  `/operaciones/[id]/informe-final` (carátula, papeles, datos del cierre, cotejo, generar, definitivo e historial); la
  tarjeta del informe en `/operaciones/[id]` apunta a esa pantalla y muestra el definitivo cuando existe; `useJob`
  sondea también mientras el cierre está en curso.
- (l) El cierre no crea otro trabajo: `uso.trabajosMes` no cambia (RF-56).

**NO**
- Las etapas de la operación, «Informes por cerrar» en Inicio, el filtro por etapa y el tiempo por etapa (RF-67 · Spec
  §1.14): spec propia en este mismo bloque 1 de #66. Este bloque deja los hechos que ella puede leer (§6).
- Cambiar cómo calza un dato en el cotejo ni qué datos coteja cada mutuaria (RF-68 · Spec §1.14, bloque 2 de #66): el
  cierre usa el cotejo del núcleo tal como esté.
- Correo de visto bueno, respuesta, plazos, enlace de seguimiento propio de la app, reportes y borrado de la operación
  (RF-69, RF-70, RF-72, RF-73, RF-74, RF-75 · Spec §1.14, bloques 3 a 6 de #66). En particular, «Enlace de seguimiento de
  la carátula» es el del Conservador, no el enlace de solo lectura de RF-73.
- Consultar el Conservador en línea o leer la página del enlace (plan de cierre §6).
- Mostrar la carátula o el enlace dentro del documento del informe; cambiar `informeFinalBlocks` o los textos del informe.
- Migrar o unir las operaciones `informe-final-cierre` ya creadas con su escritura; cambiar `tests/informe-final.test.ts`.
- Matrices Word para el informe final (RF-58 dejó la matriz solo para la escritura).
- Cambios en la pantalla de revisión, en el cotejo (`visto-bueno/page.tsx`), en Inicio, en la lista, en el nicho genérico
  o en `capa_estructura_sass/`; dependencias nuevas; carpeta del cliente por conector (RF-77, tanda 5).
- Regenerar solo el definitivo cuando cambian datos de la escritura ya aprobada (S9).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `OutputTemplate.closing`, `Job.closing`, `StoredFile.closing`, `GeneratedOutput.replacedBy`; `closing` en las plantillas de `GET pack` |
| `capabase_core/src/engine/capabase.ts` | modificar | archivos, lectura, revisión y aprobación del cierre; `process` ignora archivos del cierre; reemplazo del acompañante; `GET pack` con `closing` |
| `capabase_core/src/engine/cierre.ts` | crear | lógica del cierre, si el constructor la separa de `capabase.ts` (opcional) |
| `capabase_core/src/api/handler.ts` | modificar | las tres rutas del cierre |
| `capabase_core/src/api/rutas.ts` | modificar | registrar las tres rutas con sesión de empresa |
| `capabase_core/src/client.ts` | modificar | `uploadClosingFile`, `processClosing`, `approveClosing` |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | filas de las tres rutas y del cambio en `PATCH jobs/:id/fields` |
| `capabase_core/test/cierre.test.ts` | crear | pruebas de C1–C16 |
| `capabase_core/test/aislamiento.test.ts` | modificar | un caso por cada ruta nueva (C14) |
| `capabase_core/test/solo-lectura.test.ts` | modificar | las tres rutas nuevas en la tabla de 402; la cuenta pasa de 29 a 32 (C14) |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `closing` de la escritura; `informe-final-cierre` oculta y su descripción; campos de carátula y enlace; validación del enlace |
| `capausuario_nicho_juridico/lib/informe-final.ts` | crear | funciones puras de la pantalla: campos del cierre, pendientes, estado del informe, historial, enlace seguro |
| `capausuario_nicho_juridico/lib/informe-final.test.ts` | crear | pruebas de C23–C26 |
| `capausuario_nicho_juridico/tests/informe-final-misma-operacion.test.ts` | crear | pruebas de C17–C21 con el pack real y las muestras |
| `capausuario_nicho_juridico/lib/use-job.ts` | modificar | sondear mientras `job.closing.status` está en curso |
| `capausuario_nicho_juridico/components/app/operation-header.tsx` | modificar | paso «Informe final» |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx` | crear | pantalla del cierre |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx` | modificar | tarjeta del informe: enlace a la pantalla nueva y definitivo |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (ninguna plantilla de `plantillas/produccion/**`).

**Datos de las pruebas** (todos inventados, RN-12):
- **Pack P** (solo en `capabase_core/test/cierre.test.ts`, sin términos de rubro): campos `cliente.nombre` (texto,
  alias «Nombre»), `registro.numero` (texto, `humanReview`, alias «Número de registro») y `registro.nota` (texto, sin
  alias); plantillas `doc` (fija, `review: "required"`, campos `[cliente.nombre]`, `companions: ["doc-borrador"]`,
  `closing: { templateId: "doc-cierre", replaces: "doc-borrador", compare: "vb" }`, `deliveryPath` «Clientes/{nombre del
  trabajo}»), `doc-borrador` (fija, `review: "none"`, oculta, nombre de archivo «Cierre (borrador) {cliente.nombre}»),
  `doc-cierre` (fija, `review: "required"`, oculta, campos `[cliente.nombre, registro.numero, registro.nota]`, nombre
  «Cierre {cliente.nombre}», misma carpeta) y `simple` (fija, sin `closing`); validación `registro-4` solo para
  `doc-cierre` (error «El número de registro debe tener 4 dígitos» si `registro.numero` no son 4 dígitos); cotejo `vb`
  con `[cliente.nombre]`. `Capabase` con `MemoryStore`, `LocalStorage` temporal, `LocalGateway` (sin IA ni red).
- **Trabajo D**: `doc` «Ana Prueba» con «ficha.txt» = «Nombre: Ana Prueba», procesado, `cliente.nombre` confirmado y
  aprobado hasta `generada`; `outputs` = `doc` y `doc-borrador`. **Archivo R**: «registro.txt» = «Nombre: Otra
  Persona\nNúmero de registro: 4521».
- **Operación M** (nicho): como `tests/flujo-escritura.test.ts` C25 hasta su segunda aprobación (matriz de ejemplo
  vigente para la mutuaria): `escritura` «Camila Rojas Muñoz», `status: "generada"`, `outputs` = `escritura` e
  `informe-final`. **CBR** = `muestras/Operación de ejemplo/Inscripciones CBR ejemplo - Rojas Muñoz.pdf`.
- «Carpeta» = los nombres de `app.folderListing(s, id).entries`.

*Núcleo (`capabase_core/test/cierre.test.ts`)*
- **C1** · Dado el pack P · Cuando se pide `GET pack` · Entonces la plantilla `doc` trae `closing` igual a `{ templateId:
  "doc-cierre", replaces: "doc-borrador", compare: "vb" }` y `simple` no trae `closing` · **Verifica:**
  `capabase_core/test/cierre.test.ts` › «C1 · GET pack entrega el cierre de la plantilla»
- **C2** · Dado un trabajo `simple` generado · Cuando un editor llama cada una de las tres rutas del cierre · Entonces
  cada una responde 409 con el mensaje «Este trabajo no tiene cierre.» (mismo formato de error que las demás rutas) y el
  trabajo no cambia · **Verifica:** `capabase_core/test/cierre.test.ts` › «C2 · sin cierre declarado responde 409»
- **C3** · Dado un trabajo `doc` en `pendiente_revision` sin salidas, y D con una corrección sin aprobar
  (`pendiente_revision` con salidas) · Cuando un editor llama `POST jobs/:id/closing/files` y `POST
  jobs/:id/closing/approve` · Entonces ambas responden 409 «Primero aprueba los datos y genera el documento.», sin
  archivos nuevos ni `job.closing` · **Verifica:** `capabase_core/test/cierre.test.ts` › «C3 · sin documento principal
  generado no hay cierre»
- **C4** · Dado D · Cuando un editor sube R con `POST jobs/:id/closing/files` · Entonces responde 200 con `{ job,
  rejected: [] }`, el archivo está en `job.files` con `closing: true`, `job.status` sigue «generada»,
  `job.closing.status` es «documentos_cargados», `job.closing.templateId` es «doc-cierre» y `job.audit` suma un evento;
  con «x.exe» responde con `rejected` = `[{ name: "x.exe", reason: <el mismo motivo que da POST jobs/:id/files> }]` y
  sin archivo nuevo · **Verifica:** `capabase_core/test/cierre.test.ts` › «C4 · los archivos del cierre quedan marcados
  en el mismo trabajo»
- **C5** · Dado D sin archivos del cierre · Cuando un editor llama `POST jobs/:id/closing/process` · Entonces responde
  400 «Agrega al menos un archivo» · **Verifica:** `capabase_core/test/cierre.test.ts` › «C5 · leer el cierre sin
  archivos responde 400»
- **C6** · Dado D con R subido y el `FieldState` de `cliente.nombre` guardado antes · Cuando se llama `POST
  jobs/:id/closing/process` y se espera `job.closing.status` «pendiente_revision» · Entonces `registro.numero` vale
  «4521» con `requiresConfirmation: true`, `registro.nota` vale `null`, el `FieldState` de `cliente.nombre` es igual
  (deep) al de antes (sigue «Ana Prueba» aunque R diga «Otra Persona»), `job.status` sigue «generada», `job.issues` no
  cambió, la salida `doc` sigue siendo una sola y `job.comparisons` suma uno con `configId: "vb"` y `fileName:
  "registro.txt"` · **Verifica:** `capabase_core/test/cierre.test.ts` › «C6 · leer el cierre no toca los datos
  aprobados»
- **C7** · Dado D con R subido como archivo del cierre · Cuando se vuelve a leer el documento principal (`POST
  jobs/:id/process`) y se espera `pendiente_revision` · Entonces `cliente.nombre` vale «Ana Prueba» (R no se leyó) y R
  sigue en `job.files` · **Verifica:** `capabase_core/test/cierre.test.ts` › «C7 · la lectura principal ignora los
  archivos del cierre»
- **C8** · Dado D con el cierre leído (C6) · Cuando un editor hace `PATCH jobs/:id/fields` con `{ "registro.nota": {
  value: "Nota inventada" } }` · Entonces `job.status` sigue «generada» y el campo queda con `origin: "user"` y una
  entrada en `history`; con `{ "registro.numero": { value: "45" } }`, `job.closing.issues` trae el error «El número de
  registro debe tener 4 dígitos» y `job.issues` no lo trae; y con `{ "cliente.nombre": { value: "Ana Prueba Dos" } }`
  `job.status` pasa a «pendiente_revision» como hoy · **Verifica:** `capabase_core/test/cierre.test.ts` › «C8 · revisar
  campos del cierre no cambia el documento principal»
- **C9** · Dado D con el cierre leído y `registro.numero` sin confirmar · Cuando un editor llama `POST
  jobs/:id/closing/approve` · Entonces responde 409 con código `revision_incompleta` y un mensaje que empieza con «Falta
  confirmar: » y nombra la etiqueta de `registro.numero`; con `registro.numero` «45» confirmado, 409 con un mensaje que
  contiene «Corrige: El número de registro debe tener 4 dígitos»; y en ningún caso se agrega una salida · **Verifica:**
  `capabase_core/test/cierre.test.ts` › «C9 · el cierre no se aprueba sin revisión»
- **C10** · Dado D con el cierre leído y todo confirmado · Cuando un editor llama `POST jobs/:id/closing/approve` y se
  espera `job.closing.status` «generada» · Entonces `job.outputs` trae, en orden, `doc`, `doc-borrador` y `doc-cierre`;
  la salida `doc-borrador` tiene `replacedBy` igual al `id` de la `doc-cierre`; la carpeta contiene «Cierre Ana
  Prueba.docx» y ya no el nombre de archivo del `deliveredTo` del borrador; `GET jobs/:id/outputs/<id del
  borrador>?format=md` responde 200 con el mismo Markdown que daba antes del cierre; `job.status` sigue «generada»; y
  `job.audit` trae, después de la aprobación del cierre, un evento cuyo `detail` contiene «Cierre Ana Prueba (v1)» ·
  **Verifica:** `capabase_core/test/cierre.test.ts` › «C10 · el cierre reemplaza al borrador en la carpeta y conserva
  los dos»
- **C11** · Dado D con el cierre leído y confirmado y la copia del borrador en la carpeta sobrescrita con otros bytes
  (simula una edición fuera de la app) · Cuando se aprueba el cierre · Entonces la copia editada sigue en la carpeta con
  sus bytes, la salida `doc-cierre` se agrega igual, el borrador tiene `replacedBy` y el evento del cierre trae en
  `detail` «El borrador de la carpeta se modificó fuera de la app y se dejó donde estaba.» · **Verifica:**
  `capabase_core/test/cierre.test.ts` › «C11 · no se borra un borrador editado en la carpeta»
- **C12** · Dado D con el cierre generado (C10) · Cuando se corrige `cliente.nombre`, se aprueba el documento principal y
  se espera `generada` · Entonces `job.outputs` suma solo una salida `doc` (versión 2) y ninguna `doc-borrador`, y la
  carpeta no vuelve a tener un archivo que empiece con «Cierre (borrador)» · **Verifica:**
  `capabase_core/test/cierre.test.ts` › «C12 · regenerar el documento no revive el borrador reemplazado»
- **C13** · Dado D con el cierre leído y confirmado, y la plantilla `doc-cierre` cuyo `renderBlocks` lanza en esta prueba
  un `UserFacingError` «Falla inventada» · Cuando se aprueba el cierre · Entonces `job.closing.status` queda
  «error_generacion» con `job.closing.error` «Falla inventada», `job.status` sigue «generada» y `job.outputs` no cambia; y
  con un `Error` común, `job.closing.error` es «No pudimos generar el documento. Tus datos y archivos están a salvo.» ·
  **Verifica:** `capabase_core/test/cierre.test.ts` › «C13 · una falla al generar el cierre no toca el documento»
- **C14** · Dado D, una sesión de lector de la misma empresa, una sesión de otra empresa y la empresa de D suspendida ·
  Cuando cada una llama las tres rutas del cierre · Entonces el lector recibe 403 «Tu rol no permite esta acción», la otra
  empresa recibe la misma respuesta que `POST jobs/:id/approve` sobre un trabajo ajeno, la cuenta suspendida recibe 402
  con el cuerpo de `solo-lectura.test.ts`, y ninguna cambia el trabajo; `aislamiento.test.ts` trae un caso por cada ruta
  nueva y `solo-lectura.test.ts` las cuenta (32 rutas) · **Verifica:** `capabase_core/test/cierre.test.ts` › «C14 ·
  roles, empresas y cuenta suspendida»; y `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts
  test/solo-lectura.test.ts` termina con código 0
- **C15** · Dado D con su empresa y `app.account(s).uso.trabajosMes` medido antes · Cuando se sube R, se lee y se aprueba
  el cierre · Entonces `uso.trabajosMes` es el mismo y `GET jobs` lista los mismos trabajos (RF-56) · **Verifica:**
  `capabase_core/test/cierre.test.ts` › «C15 · el cierre no cuenta como otra operación»
- **C16** · Dado `fetch` simulado · Cuando se llaman `api.uploadClosingFile("j1", archivo)`, `api.processClosing("j1")` y
  `api.approveClosing("j1")` · Entonces piden, en orden, `POST /api/jobs/j1/closing/files` con un `FormData` cuyo campo
  `files` es el archivo, `POST /api/jobs/j1/closing/process` y `POST /api/jobs/j1/closing/approve`; y con un `fetch` que
  rechaza, la promesa falla con «No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.» · **Verifica:**
  `capabase_core/test/cierre.test.ts` › «C16 · el SDK llama las rutas del cierre»

*Nicho jurídico con el pack real (`capausuario_nicho_juridico/tests/informe-final-misma-operacion.test.ts`)*
- **C17** · Dado `pack` · Cuando se buscan sus plantillas · Entonces `escritura.closing` es `{ templateId:
  "informe-final-cierre", replaces: "informe-final", compare: "inscripciones-cbr" }`, `informe-final-cierre.hidden` es
  `true` y su `description` no contiene «ODE»; existen `conservador.caratula` (etiqueta «Número de carátula del
  Conservador») y `conservador.enlaceSeguimiento` (etiqueta «Enlace de seguimiento de la carátula»), de tipo `text`, sin
  `aliases`, sin `required` ni `humanReview`, en `informe-final-cierre.fields` y no en `escritura.fields` · **Verifica:**
  `capausuario_nicho_juridico/tests/informe-final-misma-operacion.test.ts` › «C17 · la escritura declara el informe final
  como su cierre»
- **C18** · Dado M · Cuando se sube CBR con `app.addClosingFiles`, se llama `app.processClosing` y se espera
  `job.closing.status` «pendiente_revision» · Entonces los archivos con `closing: true` son exactamente `[CBR]` (no se
  pidió la ODE); `cbr.dominio`, `cbr.hipoteca`, `cbr.prohibicionAcreedor` y `cbr.prohibicionServiu` traen fojas, número y
  año iguales a `ESPERADO` de `tests/informe-final.test.ts`, cada uno con `requiresConfirmation: true`; `comprador.nombre`,
  `comprador.rut`, `credito.monto` e `inmueble.rol` conservan su valor aprobado; `job.status` sigue «generada»; y el
  último de `job.comparisons` tiene `configId: "inscripciones-cbr"`, `fileName` igual al nombre de CBR e `items` con las
  claves `comprador.nombre`, `comprador.rut`, `inmueble.rol` y `credito.monto` · **Verifica:**
  `capausuario_nicho_juridico/tests/informe-final-misma-operacion.test.ts` › «C18 · los papeles del Conservador se leen y
  cotejan en la misma operación»
- **C19** · Dado M con el cierre leído (C18) · Cuando se completan `informe.fechaOtorgamiento` «12-11-2026»,
  `informe.lugar` «Rancagua» y `abogado.nombre` «Abogada de Ejemplo», se confirma todo lo pendiente, se aprueba el cierre
  y se espera `generada` · Entonces `job.outputs.map(o => o.templateId)` es `["escritura", "informe-final",
  "informe-final-cierre"]`; el Markdown del definitivo contiene «INFORME FINAL DE OPERACIÓN», «| Nombre | CAMILA ANDREA
  ROJAS MUÑOZ |», «| 1.650,00 UF | 6,30% | 360 meses |» y «| Dominio | 4521 | 3890 | 2026 |» y no contiene «Borrador»;
  su `deliveredTo` termina en «/Informe final CAMILA ANDREA ROJAS MUÑOZ.docx»; la carpeta ya no contiene «Informe final
  (borrador) CAMILA ANDREA ROJAS MUÑOZ.docx»; el borrador tiene `replacedBy` y su Markdown sigue diciendo «Borrador: los
  datos de inscripción del Conservador de Bienes Raíces están pendientes.» · **Verifica:**
  `capausuario_nicho_juridico/tests/informe-final-misma-operacion.test.ts` › «C19 · el definitivo sale de los datos
  aprobados y reemplaza al borrador»
- **C20** · Dado M sin cierre · Cuando se guardan `conservador.caratula` «123456» y `conservador.enlaceSeguimiento`
  «https://conservador.example/caratula/123456» con `app.reviewFields` · Entonces `job.status` sigue «generada»,
  `app.pendingApproval(job)` es `{ unconfirmed: [], errors: [] }`, los dos campos quedan con `origin: "user"` y su
  `history`, `job.closing.status` es «borrador» y `job.closing.issues` está vacío; con el enlace «javascript:alert(1)»,
  `job.closing.issues` trae el error «El enlace de seguimiento debe empezar con https:// o http://» · **Verifica:**
  `capausuario_nicho_juridico/tests/informe-final-misma-operacion.test.ts` › «C20 · la carátula y su enlace se registran
  en la operación»
- **C21** · Dado M con el cierre leído y `cbr.dominio.numero` vaciado con `reviewFields` · Cuando se leen
  `job.closing.issues` y `job.issues` y se intenta aprobar el cierre · Entonces `job.closing.issues` trae «Falta la
  inscripción de dominio del Conservador (número). Complétala desde el certificado del Conservador: no puede quedar en
  blanco», `job.issues` no trae ningún `code` que empiece con «inscripcion», `app.pendingApproval(job)` de la escritura
  sigue `{ unconfirmed: [], errors: [] }` y `approveClosing` se rechaza con 409 cuyo mensaje contiene ese texto ·
  **Verifica:** `capausuario_nicho_juridico/tests/informe-final-misma-operacion.test.ts` › «C21 · una inscripción
  faltante bloquea solo el informe»
- **C22** · Dado la rama del bloque terminada · Cuando se corre `pnpm --filter capausuario_nicho_juridico exec vitest run
  tests/informe-final.test.ts tests/flujo-escritura.test.ts lib/segundo-comprador.test.ts` · Entonces termina con código
  0 (las operaciones `informe-final-cierre` aparte siguen abriendo, revisándose y generando) y `git diff origin/dev...HEAD
  -- capausuario_nicho_juridico/tests/informe-final.test.ts ':(exclude).fabrica'` no imprime nada · **Verifica:** los dos
  comandos y su salida (es un comando porque mide pruebas que ya existen y que esta RF no debe tocar)

*Nicho jurídico: lógica de la pantalla (`capausuario_nicho_juridico/lib/informe-final.test.ts`)*
- **C23** · Dado `pack` · Cuando se llama `camposDelCierre(pack, "escritura")` · Entonces devuelve las claves de
  `informe-final-cierre.fields` que no están en `escritura.fields`, en ese orden (incluye `conservador.caratula`,
  `conservador.enlaceSeguimiento`, las 12 `cbr.*` y `abogado.nombre`; no incluye `comprador.nombre`); con
  `"informe-final-cierre"` devuelve `[]` (una operación aparte no tiene cierre) · **Verifica:**
  `capausuario_nicho_juridico/lib/informe-final.test.ts` › «C23 · campos propios del cierre»
- **C24** · Dado un `Job` de prueba con salidas `escritura` v1, `informe-final` v1 con `replacedBy: "o3"` e
  `informe-final-cierre` v1 con `id: "o3"` · Cuando se llama `estadoInformeFinal(job)` · Entonces devuelve `definitivo` =
  la salida `o3`, `borrador` = la `informe-final` e `historial` con, en orden y cada uno con su salida, los `rotulo`
  «Definitivo · versión 1» y «Borrador · reemplazado» (más recientes primero); sin `informe-final-cierre`, `definitivo`
  es `null` e `historial` trae solo «Borrador · versión 1» · **Verifica:**
  `capausuario_nicho_juridico/lib/informe-final.test.ts` › «C24 · estado e historial del informe final»
- **C25** · Dado `pack` y un `Job` con el cierre en `pendiente_revision`, `cbr.dominio.fojas` con `requiresConfirmation:
  true, confirmed: false` y `comprador.nombre` también con `requiresConfirmation: true, confirmed: false` · Cuando se
  llama `pendientesDelCierre(pack, job)` · Entonces devuelve la etiqueta de `cbr.dominio.fojas` y no la de
  `comprador.nombre`; y `puedeGenerarInforme(job)` es `false` con `job.status` «pendiente_revision», con
  `job.closing.status` «extrayendo» o «generando», o con algún error en `job.closing.issues`, y `true` con `job.status`
  «generada» y el cierre en `pendiente_revision` sin errores · **Verifica:**
  `capausuario_nicho_juridico/lib/informe-final.test.ts` › «C25 · pendientes y cuándo se puede generar»
- **C26** · Dado los textos «https://conservador.example/c/1», «http://conservador.example/c/1», «javascript:alert(1)»,
  «conservador.example», «» y `null` · Cuando se llama `enlaceSeguro` con cada uno · Entonces solo los dos primeros dan
  `true` · **Verifica:** `capausuario_nicho_juridico/lib/informe-final.test.ts` › «C26 · solo se enlaza un enlace http o
  https»

*Nicho jurídico: pantallas (el nicho no tiene pruebas de componentes, solo de `lib/` y `tests/`: se miden con `rg`)*
- **C27** · Dado una operación `escritura` · Cuando se abre cualquier pantalla con su cabecera · Entonces los pasos son
  Insumos, Revisión, Escritura, Cotejo e «Informe final» (`/operaciones/{id}/informe-final`, habilitado con una salida de
  la escritura y `job.status` «generada» o con un cierre ya iniciado; hecho con `job.closing.status` «generada»); en una
  operación `informe-final-cierre` aparte el paso no aparece (usa `camposDelCierre`) · **Verifica:**
  `rg -n -g '!.fabrica' '"informe-final"|Informe final|camposDelCierre\(|closing' 'capausuario_nicho_juridico/components/app/operation-header.tsx'`
  da al menos una línea por cada patrón
- **C28** · Dado una operación con el cierre en `extrayendo` o `generando` · Cuando la pantalla usa `useJob` · Entonces
  sigue consultando cada 1,5 s hasta que el cierre sale de esos estados, aunque `job.status` sea «generada» ·
  **Verifica:** `rg -n -g '!.fabrica' 'closing\?\.status' 'capausuario_nicho_juridico/lib/use-job.ts'` da al menos una
  línea
- **C29** · Dado `/operaciones/{id}/informe-final` de una operación sin escritura generada · Cuando se abre · Entonces
  muestra `EmptyState` con título «Aún no hay informe final», descripción «Primero aprueba los datos y genera la
  escritura.» y el enlace «Ir a la revisión»; si `getJob` falla, `ErrorState` «No pudimos abrir esta operación» con
  reintento, como las pantallas hermanas · **Verifica:** `rg -n -g '!.fabrica' 'Aún no hay informe final|Primero aprueba
  los datos y genera la escritura\.|Ir a la revisión|No pudimos abrir esta operación' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx'`
  da al menos una línea por cada patrón
- **C30** · Dado la pantalla con sesión de editor · Cuando guarda la carátula · Entonces la tarjeta «Carátula del
  Conservador» tiene los campos con etiqueta «Número de carátula» y «Enlace de seguimiento», el botón «Guardar carátula»
  llama `api.reviewFields` con `conservador.caratula` y `conservador.enlaceSeguimiento`, mientras espera queda
  deshabilitado con «Guardando…», al terminar avisa «Carátula guardada.» y, con error, se rehabilita y muestra
  `errorMessage(e)` en un `Alert` junto al formulario; el enlace guardado se muestra como «Abrir seguimiento» con
  `target="_blank"` y `rel="noopener noreferrer"` solo si `enlaceSeguro` lo acepta · **Verifica:** `rg -n -g '!.fabrica'
  'Carátula del Conservador|Número de carátula|Enlace de seguimiento|Guardar carátula|Guardando…|Carátula guardada\.|Abrir seguimiento|noopener noreferrer|enlaceSeguro\(|api\.reviewFields\(' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx'`
  da al menos una línea por cada patrón
- **C31** · Dado la pantalla con sesión de editor · Cuando elige archivos y lee · Entonces la tarjeta «Papeles del
  Conservador» dice «Sube el certificado o la copia de inscripción. Los datos de la escritura ya están aprobados: no hace
  falta volver a subir la ODE.», el selector de archivos tiene la etiqueta «Elegir papeles del Conservador» y sube cada
  archivo con `api.uploadClosingFile` (mientras sube, «Subiendo…» y el selector deshabilitado; cada rechazado se muestra
  con su motivo); el botón «Leer papeles» llama `api.processClosing`, en vuelo queda deshabilitado con «Leyendo…» y,
  mientras el cierre está en `extrayendo`, se muestra «Leyendo los papeles del Conservador…»; con error, se rehabilita y
  muestra `errorMessage(e)` · **Verifica:** `rg -n -g '!.fabrica' 'Papeles del Conservador|no hace falta volver a subir
  la ODE|Elegir papeles del Conservador|api\.uploadClosingFile\(|Subiendo…|Leer papeles|api\.processClosing\(|Leyendo…|Leyendo
  los papeles del Conservador…|errorMessage\(' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx'`
  da al menos una línea por cada patrón
- **C32** · Dado el cierre en `pendiente_revision` · Cuando el editor revisa y genera · Entonces la tarjeta «Datos del
  informe» muestra cada campo de `camposDelCierre` (sin carátula ni enlace) con `FieldRow` de
  `components/review/field-row.tsx` y guarda con `api.reviewFields`; los errores de `job.closing.issues` se listan; la
  tarjeta «Cotejo con la escritura» muestra por cada cotejo del cierre «Todo calza» o «{n} diferencias» y el enlace «Ver
  el cotejo» a `/operaciones/{id}/visto-bueno`; el botón «Generar informe final» solo se habilita con
  `puedeGenerarInforme(job)` y sin `pendientesDelCierre`, llama `api.approveClosing`, en vuelo queda deshabilitado con
  «Generando…» y, con error, se rehabilita y muestra `errorMessage(e)` junto al botón · **Verifica:** `rg -n -g
  '!.fabrica' 'Datos del informe|FieldRow|Cotejo con la escritura|Todo calza|diferencias|Ver el cotejo|/visto-bueno|Generar
  informe final|puedeGenerarInforme\(|pendientesDelCierre\(|api\.approveClosing\(|Generando…' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx'`
  da al menos una línea por cada patrón
- **C33** · Dado el cierre `generada` · Cuando se abre la pantalla · Entonces la tarjeta «Informe final definitivo» ofrece
  descargar Word y PDF del `definitivo` con `api.outputUrl`, y «Historial» lista los `rotulo` de `estadoInformeFinal` con
  su descarga, sin `Table` (lista apilada para 375 px); con sesión de lector no aparece ningún botón que cambie algo
  (`canEdit`), solo las descargas · **Verifica:** `rg -n -g '!.fabrica' 'Informe final definitivo|Historial|estadoInformeFinal\(|api\.outputUrl\(|canEdit' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx'`
  da al menos una línea por cada patrón; `rg -c -g '!.fabrica' '<Table' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx'`
  no imprime nada; y `rg -o -N -g '!.fabrica' 'api\.\w+' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx' | sort -u`
  imprime solo líneas de este conjunto: `api.approveClosing`, `api.getJob`, `api.outputUrl`, `api.processClosing`,
  `api.reviewFields`, `api.uploadClosingFile` (RN-11: ninguna llamada envía nada fuera de la app)
- **C34** · Dado `/operaciones/{id}` de una operación `escritura` generada · Cuando se mira la tarjeta del informe ·
  Entonces sin definitivo sigue «Borrador del informe final» con sus descargas, su último párrafo dice «Cuando vuelvan los
  papeles del Conservador, súbelos en Informe final: los datos de la escritura ya están aprobados.» y hay un enlace «Ir al
  informe final» a `/operaciones/{id}/informe-final`; con definitivo, la tarjeta se titula «Informe final», muestra la
  marca «Definitivo», las descargas del definitivo y «Reemplazó al borrador en la carpeta. El borrador sigue en el
  historial.»; el texto «crea para esta misma operación un trabajo con la plantilla» ya no está · **Verifica:** `rg -n -g
  '!.fabrica' 'súbelos en Informe final|Ir al informe final|/informe-final|Definitivo|Reemplazó al borrador en la
  carpeta|estadoInformeFinal\(' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx'` da al menos una línea
  por cada patrón y `rg -c -g '!.fabrica' 'crea para esta misma operación un trabajo' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx'`
  no imprime nada
- **C35** · Dado `capabase_core/docs/CONTRATO-UI.md` · Cuando se busca · Entonces tiene una fila por cada ruta nueva
  con su método del SDK, rol «editor» y respuesta, y la fila de `PATCH jobs/:id/fields` nombra las claves del cierre ·
  **Verifica:** `rg -n -g '!.fabrica' 'closing/files|closing/process|closing/approve|uploadClosingFile|processClosing|approveClosing'
  'capabase_core/docs/CONTRATO-UI.md'` da al menos una línea por cada patrón

Camino de error: C2, C3, C5, C9, C13, C14, C16, C21 (mensajes del núcleo, 409 `revision_incompleta`, 403, 402 y el
mensaje canónico sin red), C29–C32 en pantalla (`errorMessage`, que devuelve el mensaje de la API o «Algo no salió bien.
Inténtalo de nuevo.»). Regla D: C30, C31, C32 (botón deshabilitado con «Guardando…», «Subiendo…», «Leyendo…»,
«Generando…» y se rehabilita con error; ninguno cambia de pantalla).

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base solo dentro del trabajo (`job.closing`, `job.files`, `job.fields`,
  `job.outputs`, `job.comparisons`, `job.audit`) y en el almacenamiento (archivos del cierre, salida nueva y su copia en la
  carpeta). **Lo irreversible:** quitar de la carpeta de entrega la copia del borrador. Se acota con S5 (solo si sus bytes
  son los que dejó la app; la copia interna en `salidas/` no se borra y se sigue descargando, C10, C11). Sin envíos ni
  orquestador. Las pruebas usan `MemoryStore`, `LocalStorage` temporal y datos inventados.
- **Seguridad:** las tres rutas son con sesión de empresa, rol editor y cuenta activa (C14); el enlace de seguimiento lo
  escribe una persona y solo se enlaza si es http/https (C20, C26, C30) con `rel="noopener noreferrer"`. Ningún dato nuevo
  sale de la empresa.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts`, `capabase_core/src/engine/cierre.ts`,
  `capabase_core/src/api/handler.ts` y `capabase_core/src/api/rutas.ts` (`factory.config.json` → `riesgo.reglas_proyecto`,
  patrones `capabase_core/src/engine/**` y `capabase_core/src/api/**`; skill `reglas-proyecto`). Los demás archivos son
  bajo. La tanda ya es alta por su núcleo.
- **RF-67 (mismo bloque 1):** este bloque deja dos hechos registrados que su spec puede leer para las etapas: carátula
  guardada (`job.fields["conservador.caratula"].value` con su `history`) e informe definitivo (`job.closing.status`
  «generada» con su evento). Cómo se nombran las etapas y qué hecho mueve cada una es de RF-67; si su spec usa otros
  hechos, INT-1 los une.
- **RF-68 (bloque 2):** C18 no fija el `status` de los ítems del cotejo, para no chocar con el cambio de cómo calza un
  dato. `tests/informe-final.test.ts` (C22) sí fija «match» en los 4 ítems del certificado: si RF-68 lo cambia, su bloque
  lo ajusta.
- **RF-75 (bloque 6):** los archivos del cierre están en `job.files` y las salidas en `job.outputs`: el borrado de la
  operación los encuentra donde están los demás.
- **Otras rutas de la tanda:** RF-69, RF-73 y RF-74 también agregan rutas; la cuenta de 32 en `solo-lectura.test.ts` es
  la de este bloque y los bloques siguientes la suben.
- **S1** · El cierre es una declaración genérica de plantilla (`closing`) y no una regla del nicho en el núcleo: así otro
  nicho puede tener su propio cierre (ADR-002) sin términos de rubro (ADR-045). Los nombres (`closing`, `replacedBy`,
  `closing: true`) siguen el inglés del código.
- **S2** · El cierre tiene su propio estado y sus avisos porque, con `job.status` y `job.issues` (`capabase.ts:1848,1876`),
  anotar una carátula marcaría la escritura «con correcciones sin aprobar» y una inscripción faltante bloquearía aprobar
  la escritura.
- **S3** · Solo se leen los campos propios del cierre y solo de sus archivos: así los datos aprobados de la escritura no
  se vuelven a leer ni a confirmar («toma sus datos aprobados sin volver a pedir la ODE»).
- **S4** · Abrir y aprobar el cierre exige `job.status` «generada»: con una corrección sin aprobar, el informe saldría con
  un dato no aprobado (ADR-010). El mensaje es el de C3. Guardar campos del cierre (carátula) solo exige una salida
  principal.
- **S5** · «Reemplaza el borrador en la carpeta» = la copia del borrador sale de la carpeta y entra el definitivo con su
  nombre; si alguien editó la copia del borrador fuera de la app, se deja (RF-77 «nunca borra ni pisa un archivo que no
  creó», aplicado a una copia ya cambiada) y se anota en la bitácora. «Conserva ambos en el historial» = las dos salidas
  siguen en `job.outputs` y se descargan.
- **S6** · Carátula y enlace los escribe la persona (sin `aliases`: no se leen de los papeles) y no bloquean la
  aprobación. Se pueden anotar antes de que vuelvan los papeles (la operación está «en el Conservador»). No salen en el
  documento del informe.
- **S7** · El enlace solo admite `http://` o `https://` (error del nicho, C20) para no guardar ni mostrar un enlace que
  ejecute código. Validarlo es técnico, no de producto.
- **S8** · `informe-final-cierre` sigue existiendo (oculta) porque las operaciones aparte ya creadas la usan para abrir,
  revisar y regenerar (issue, Notas). `POST jobs` con ella sigue aceptándose por la API (hoy no se rechazan plantillas
  ocultas); solo sale de la galería.
- **S9** · Un definitivo no se rehace solo si después se corrige y aprueba la escritura: el abogado vuelve a aprobar el
  cierre y sale la versión 2 (con «(v2)» en la carpeta, como las demás salidas). Un cambio en un campo del cierre después
  del definitivo deja el cierre en `pendiente_revision` (C8), también si es la carátula.
- **S10** · El cotejo corre una vez por archivo del cierre en cada lectura (puede haber varios papeles); no bloquea la
  aprobación: la persona lo mira y decide (ADR-010). La pantalla del cierre muestra el resumen y lleva al cotejo que ya
  existe («Cotejos anteriores» de `visto-bueno/page.tsx:190-211`), sin copiar esa tabla.
- **S11** · Los textos de pantalla de C29–C34 y los mensajes nuevos del núcleo («Este trabajo no tiene cierre.»,
  «Primero aprueba los datos y genera el documento.», «El borrador de la carpeta se modificó fuera de la app y se dejó
  donde estaba.») son un borrador sobrio, en tuteo y sin exclamaciones (skill `reglas-proyecto` §Mensajes): la Spec no
  los fija y el responsable los corrige en la revisión, como pide el issue. Los mensajes que ya existen se reusan
  («Agrega al menos un archivo», «Tu rol no permite esta acción», «Falta confirmar: …», «Corrige: …», el de falla al
  generar).

## 7. Preguntas abiertas
- Ninguna. Lo que la Spec no dice va como supuesto (S1–S11), como pide el issue.

## 8. Fuera de la Spec
- Que el informe muestre la carátula o el enlace del Conservador: RF-71 solo dice que se registran.
- Leer la carátula desde un documento o consultar su estado en el sitio del Conservador (plan de cierre §6).
- Unir con su escritura las operaciones `informe-final-cierre` ya creadas aparte: el issue solo pide que sigan abriendo.
