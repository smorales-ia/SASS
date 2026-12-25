VEREDICTO: FALLA

INTEGRACIÓN: FALLA

# Auditoría ciega · tarea 66 · modo tanda (cierre 4 · RF-67 a RF-75 + INT-1) · vuelta 2

- Commit auditado: `c54e6c865c2cc5404398ab210306c0427ea7976c` (rama `fabrica/66-cierre-4-visto-bueno-informe`), diff contra `origin/dev` (base `b1fe2747`).
- No había `08-*` previo en la carpeta (Glob `.fabrica/tareas/66/08-*`: sin archivos). Leí solo las 11 specs (`01-spec-RF-67..75.md`, `01-spec-INT-1.md`) y lo mío.
- **Causa única del FALLA:** CE1 (alcance) falla: 7 archivos del diff no están en la unión de las tablas «Archivos a tocar» de las 11 specs, y dos de ellos están en el «Alcance NO» de `01-spec-RF-74.md`. Todo Cn de todas las RF está OK, las cuatro clases de integración pasan y el gate está verde medido por mí. Por regla de `auditor-tanda.md` la línea de integración mira también el alcance, por eso también FALLA.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 66`, salida literal)

```
CE1 FALLA · archivos fuera de la tabla «Archivos a tocar» (de las 11 specs de la tanda): capa_estructura_sass/src/comun/guardar-archivo.ts, capa_estructura_sass/src/contenedores/configuracion-plan.tsx, capabase_core/test/avisos-textos.test.ts, capabase_core/test/purga-y-copias.test.ts, capabase_core/test/registro-errores.test.ts, capabase_core/test/respaldo.test.ts, capabase_core/test/s3-storage.test.ts
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: FALLA
```

| CE | Resultado | Evidencia |
|---|---|---|
| CE1 | **FAIL** | 7 archivos fuera de la unión de §4 (lista arriba). Detalle en «Alcance». |
| CE2 | OK | salida del script |
| CE3 | OK | salida del script (el aviso `[tamano] revisor-ux.md 61 líneas` es de un archivo que la tanda no toca: `.claude/` no está en el diff) |
| CE4 | OK · no aplica | ningún archivo de `plantillas/produccion/**` en el diff (`git diff --name-status` completo revisado) |

## Alcance (archivo del diff → dentro / fuera)

111 archivos en el diff (sin `.fabrica/`). 104 están en la unión de las tablas §4 de las 11 specs (lo confirma CE1 del script, que mide esa unión). Fuera:

| Archivo | Dentro/fuera | Causa |
|---|---|---|
| `capa_estructura_sass/src/comun/guardar-archivo.ts` (A, 11 líneas) | **fuera** | helper extraído de `configuracion-plan.tsx` para la exportación a Excel (`capausuario_nicho_juridico/app/(app)/operaciones/page.tsx:9,136` lo importa vía `@capabase/estructura/marco`). `01-spec-RF-74.md` §3 NO: «tocar … `capa_estructura_sass/` más allá del rótulo de avisos». La skill `reglas-proyecto` §Estructura (una pieza hermana se exporta, nunca se reescribe) justifica el reuso, pero ninguna spec lo declara en §4 ni se avisó (FA-128). |
| `capa_estructura_sass/src/contenedores/configuracion-plan.tsx` (M) | **fuera** | el mismo refactor (quita la función local, importa la compartida). Misma causa. |
| `capa_estructura_sass/src/marco/index.ts` | dentro (RF-72/RF-75 §4) pero exporta además `guardarArchivo` (línea 11) | consecuencia del punto anterior |
| `capabase_core/test/purga-y-copias.test.ts` (A, 126 líneas) | **fuera** | pruebas nuevas «RF-75 (vuelta 3)» (S4, S5 y un fallo de la purga). Ninguna spec lo lista. |
| `capabase_core/test/avisos-textos.test.ts` (M) | **fuera** | suma `resumen_mensual` y `vencimiento_proximo` a `EVENTOS` y los excluye de C2. Es una prueba que fija una lista (RO-99 pide listarla en §4); RF-72/RF-74 §4 no la nombran. |
| `capabase_core/test/registro-errores.test.ts` (M) | **fuera** | suma `vencimientos` y `resumen_mensual` a la lista de tareas de C12. Misma causa. |
| `capabase_core/test/respaldo.test.ts` (M) | **fuera** | excluye `vencimientos` y `resumen_mensual` de la lista fija de tareas. Misma causa. |
| `capabase_core/test/s3-storage.test.ts` (M) | **fuera** | cambia la aserción de `deleteJob` (ahora borra la copia de la carpeta de entrega, RF-75 C6/S5) y agrega la de «lo que la persona dejó no se toca». Coherente con RF-75 §3 SÍ, pero RF-75 §4 no lo lista. |

Los 7 cambios son coherentes con lo que la tanda construye (adaptación de listas fijas y un helper compartido); el FAIL es formal: no están en §4 y dos chocan con un «NO» explícito. Arreglo esperado: filas en §4 de RF-74 (helper) y RF-72/RF-74/RF-75 (pruebas de listas y `purga-y-copias`), o revertir el helper.

Archivos sensibles: `git diff --name-only … | grep -E '\.env|\.data/|idea_base/|^docs/_md/|^\.claude/|^\.github/|^scripts/fabrica/|package\.json|pnpm-lock|railway\.json|next\.config'` → vacío. La Spec (`docs/_md/`), `.claude/`, `.github/`, `scripts/fabrica/`, `package.json`/lockfile y `railway.json` están intactos (R4). `capausuario_nicho_juridico/middleware.ts` cambia, pero lo lista `01-spec-RF-73.md` §4.

## Comandos del gate (corridos por mí sobre la cabeza de la tanda, `node_modules` presente)

| Comando | Resultado |
|---|---|
| `TZ=UTC pnpm test` | exit 0 · `@capabase/core` 106 archivos / 1258 pruebas · `@capabase/estructura` 56 / 302 · `capausuario_nicho_generico` 6 / 14 · `capausuario_nicho_juridico` 38 / 162, todas en verde |
| `pnpm typecheck` | exit 0 (4 paquetes) |
| `pnpm lint` | exit 0 · 0 errores, 5 warnings `no-unused-vars` (`lib/reportes.test.ts:45`, `lib/segundo-comprador.test.ts:292-293`, `tests/cierre4-integracion.test.ts:116`) |
| `pnpm build` | exit 0 (`capausuario_nicho_juridico build: Done`) |
| `node scripts/fabrica/alcance.mjs verificar 66` | CE1 FALLA (arriba) |

## Integración (clases medidas por mí sobre el diff completo + Cn de INT-1)

| Clase | Cn de INT-1 | OK/FAIL | Evidencia |
|---|---|---|---|
| navegación | C13, C14 | OK | Pantallas nuevas y su entrada: `/operaciones/por-asociar` ← `app-sidebar.tsx:28`; `/reportes` ← `app-sidebar.tsx:31`; `/operaciones/[id]/informe-final` ← `operation-header.tsx:88-91` y `[id]/page.tsx:332,349`; `/seguimiento/[token]` (pública) ← `seguimiento-enlaces.tsx` crea la url. Todo `href`/`router.push` recogido en las pantallas cambiadas apunta a una `page.tsx` existente (`find capausuario_nicho_juridico/app -name page.tsx`: 35 páginas, incluye las 4 nuevas). Enlaces de Inicio `/operaciones?etapa=en_visto_bueno|en_conservador` (`lib/etapas.ts:48-49`) y la lista los lee (`operaciones/page.tsx`, `opcionesEtapa|Todas las etapas` = 3). Pruebas C13 y C14 en `tests/cierre4-integracion.test.ts:553,721`, verdes. |
| permisos | C8, C11, C12 | OK | `rutas.ts`: 2 públicas nuevas (`POST entrada/correo/:secreto`, `GET seguimiento/:token`) y 19 con sesión (`emp(...)`). `aislamiento.test.ts:41` `POR_EMPRESA` suma `correos_entrada` y `enlaces_seguimiento`; `:435,437` públicas permitidas; `:450-454` las 19 en `CON_SESION` con casos `ajeno` (`:171-189`). `middleware.ts` matcher deja pasar solo `seguimiento` (C12 `tests/cierre4-integracion.test.ts:710`). C11 (`:624-706`) mide lector 403 / B 404 / sin cookie 401 en las 12 rutas y que M no cambia; C8 (`:490`) la vista pública sin datos personales. `solo-lectura.test.ts:239` `toHaveLength(38)`. |
| estados | C2, C3, C4, C9, C10 | OK | La tanda no toca `capabase_core/src/plataforma/**` (máquina de estados de la cuenta intacta; `suscripciones.ts` no está en el diff). Las etapas del trabajo las decide el servidor: `engine/stages.ts:50-72` `applyStageFacts` (solo adelante salvo `from`, `by: "sistema"`, `audit` «etapa»), llamada desde `patchJob`; la UI solo muestra/captura (`operation-header.tsx` con `PATCH jobs/:id`). Recorrido punta a punta: núcleo `integracion-cierre4.test.ts:244-283` (`["en_rev","con_obs","en_rev","cerrado","cerrado","inicio"]`), nicho `tests/cierre4-integracion.test.ts:277-349` (C3, hasta `visto_bueno_dado`) y C4 (`:351`, hasta `informe_final_listo`); C9/C10 baja y anonimización. Rastro en `job.audit`, bitácora de empresa, `avisos`, `tareas_corridas` (skill `plataforma-datos`). |
| documentos | C1, C5, C6, C7, C15 | OK | Correo y descarga de adjuntos simulados: `fetch` doble (`capabase_core/test/correo-entrada.test.ts:115`, `integracion-cierre4.test.ts`, `tests/correo-entrada.test.ts`, `tests/cierre4-integracion.test.ts:71`), correo inyectado con `enviar` espiado (`integracion-cierre4.test.ts:199-242`: una sola respuesta, nunca a quien reenvió, el secreto no vuelve en ningún cuerpo). Excel leído con `exceljs` en la prueba (C6). Datos de `muestras/` y `@prueba.test`; `idea_base/` no aparece en el diff. Única URL externa en src: `avisos/correo.ts:48` y `entrada/brevo.ts:36`, ambas interceptadas en pruebas. |
| coherencia | C16–C19 | OK | C16 gate arriba. C17 `integracion-cierre4.test.ts:285-331` verde + `grep -c "toHaveLength(38)" solo-lectura.test.ts` = 1. C18: `git diff origin/dev...HEAD -U0 -- capabase_core/src` → líneas `+` con términos del rubro: 0 (grep exit 1); `--stat -- capausuario_nicho_generico` → vacío. C19: `--stat -- tests/informe-final.test.ts lib/segundo-comprador.test.ts` → vacío. |

Las cuatro clases de INT-1 tienen Cn marcados `**Integración:**` (estados C2–C4, C9, C10; documentos C1, C5–C7, C15; permisos C8, C11, C12; navegación C13, C14). La línea INTEGRACIÓN queda FALLA solo por el alcance (CE1).

## Criterios por RF (`<RF> · Cn → OK/FAIL → evidencia`)

Convención: «test verde» = título literal hallado con `grep -nE '^\s*(it|test)\('` en el archivo citado y suite en verde en mi `pnpm test`.

### RF-67 · Etapas (`capabase_core/test/etapas.test.ts`, `lib/etapas.test.ts`, `lib/lista-operaciones.test.ts`)
| Cn | OK/FAIL | Evidencia |
|---|---|---|
| C1–C16 | OK | `etapas.test.ts:161-395`, un `it("Cn · …")` por criterio, títulos iguales a la spec; verde. Regla en `engine/stages.ts:19-77` (`jobStageFacts`, `currentStage`, `applyStageFacts`, `responsibleUserId = assignee ?? createdBy`). |
| C17–C23 | OK | `lib/etapas.test.ts:45-111`; verde. |
| C24–C25 | OK | `lib/lista-operaciones.test.ts:124,130`; verde; `tests/cierre3-integracion.test.ts` ajustado (listado en §4). |
| C26 | OK | `operation-header.tsx`: `errorMessage` 3 · `canEdit` 3 · `disabled` 2 · `enCurso|Guardando` 3 |
| C27 | OK | `proximoPaso|nextStep|Próximo paso` 2 · `Responsable` 6 · `w-full` 3 · `<Label` 2 |
| C28 | OK | `inicio/page.tsx`: `gruposInicio|Vistos buenos pendientes` 2 · `No pudimos cargar el resumen` = 1 |
| C29 | OK | `operaciones/page.tsx`: `etapa` 19 · `opcionesEtapa|Todas las etapas` 3 |
| C30 | OK | `[id]/page.tsx`: `Tiempo en cada etapa` = 1 |
| C31 | OK | cubierto por INT-1 · C18 (mismo comando sobre todo `capabase_core/src`): 0 coincidencias |
| C32 | OK | ambas suites en verde (gate) |

### RF-68 · Cotejo por mutuaria (`capabase_core/test/cotejo.test.ts`, `tests/cotejo-por-mutuaria.test.ts`)
| Cn | OK/FAIL | Evidencia |
|---|---|---|
| C1–C9 | OK | `cotejo.test.ts:96-184`; leído completo: C3 RUT dentro de otro → `unreadable`, C4 monto, C5 fecha, C6 nombre parcial, C7 enum palabra entera, C8 IA comprobada en el texto, C9 `allMatch` false y «no permite leer este dato». Montos con `equalDecimals`/`parseNumber`, RUT con `cleanRut` (`engine/cotejo.ts:10,151,153`; sin `Number(`). |
| C10, C11, C14 | OK | `tests/cotejo-por-mutuaria.test.ts:46,98,130`; verde (además un C16 de lista entera). |
| C12 | OK | `lib/insumos.test.ts:103` «C19 · Mutuarias trae el campo de insumos exigidos» verde |
| C13 | OK | `tests/flujo-escritura.test.ts`, `tests/informe-final.test.ts` y `lib/segundo-comprador.test.ts` en verde; los dos últimos sin cambios (INT-1 C19) |
| C15 | OK | `rg 'Revísalo tú' visto-bueno/page.tsx` → línea 39 (`unreadable` en `STATUS_UI`), 1 línea; `rg -c '"No se pudo leer"'` → sin salida (exit 1) |
| C16 | OK | `mantenedores/page.tsx:276-277` `fieldsBy`; `:5` import `compareFieldList` de `@capabase/core/client`, `:368` uso; `Guardando…` = 1 |

### RF-69 · Correo de visto bueno (`capabase_core/test/correo-entrada.test.ts`, `tests/correo-entrada.test.ts`, `lib/por-asociar.test.ts`)
| Cn | OK/FAIL | Evidencia |
|---|---|---|
| C1–C6, C8–C21 | OK | `correo-entrada.test.ts:280-745`, títulos literales; verde. C9 leído (`:478-497`): 500, nada escrito, el secreto no aparece en `console.error/info` ni en `reportarError`, ruta como patrón. |
| C7 | OK | `correo-entrada.test.ts:427` `it.each(almacenes)("C7 · coincidencia única: coteja, asocia y avisa una sola vez ($nombre)")` sobre MemoryStore, FileStore y PostgresStore (PGlite); leído: `fetch` una vez con `api-key`, aviso `trabajo_listo` al editor, idempotente. |
| C22 | OK | `aislamiento.test.ts:435` pública, `:41` `correos_entrada`, casos `:187-189`; verde |
| C23 | OK | `solo-lectura.test.ts:239` `toHaveLength(38)`; `inbox` en grupos (INT-1 C17 verde) |
| C24 | OK | `rg 'inbox' CONTRATO-UI.md` → 3 líneas (81-83) con `GET inbox`/`inbox()`, `associateInboxMail`/editor, `discardInboxMail`/editor |
| C25–C27 | OK | `tests/correo-entrada.test.ts:21,122,139`; verde |
| C28 | OK | `lib/por-asociar.test.ts:6`; verde |
| C29 | OK | los 22 patrones del criterio dan ≥ 1 en `por-asociar/page.tsx` (salida literal en mi medición; `errorMessage\(` = 3) |
| C30 | OK | `app-sidebar.tsx:28,41` (entrada y exclusión en `isActive`); `rg -c '<Table' por-asociar/page.tsx` → sin salida; diff de las dos pantallas sin `w-[Npx]` ni colores fuera del tema (grep exit 1) |

### RF-70 · Responder el visto bueno (`capabase_core/test/respuesta.test.ts`, `correo.test.ts`)
| Cn | OK/FAIL | Evidencia |
|---|---|---|
| C1–C16, C30 | OK | `respuesta.test.ts:152-393`; verde. Lógica en `engine/respuesta.ts:35-41` (`replyRecipient`: con `deMiembro` nunca el `de`/`responderA`, va al `destinatario` del snapshot), `:58-62` cabeceras solo en cadena. |
| C17–C20 | OK | `correo.test.ts:299,311,320,335`; verde |
| C21 | OK | `aislamiento.test.ts:184-185` casos `ajeno`; verde |
| C22 | OK | `solo-lectura.test.ts:239` (38); verde |
| C23 | OK | `pack.ts:889` `destinatario: "mutuarias.correoVistoBueno"` (1 línea); `rg -c 'reply-approved:visto-bueno|reply-objected:visto-bueno' pack.ts` = 2 |
| C24 | OK | `visto-bueno/page.tsx:10-17,421-422,427-478` (`AlertDialog`, «Enviar respuesta», «Responder a», «Remitente»); botón condicionado a `enviable` y `canEdit` (lectura) |
| C25 | OK | `:22,44-45,439-448` (`RadioGroup`, «Tipo de respuesta», «Visto bueno», «Con reparos», `asuntos`) |
| C26 | OK | `:474` «Enviando…», `:409` «Respuesta enviada.», `:346` «Enviada el», `:465-467` `disabled={enviando}`, `:412` `api.getJob(` tras el envío |
| C27 | OK | `:204` «decides cuándo sale»; «la envías desde tu correo» no aparece |
| C28 | OK | `:341` frase dentro de `lista?.enCadena ? … : null` |
| C29 | OK | `:362,365-366` «Copiar respuesta», «Abrir en mi correo», `href={mailto}`; diff sin px fijos ni colores fuera del tema |

### RF-71 · Informe final en la misma operación (`capabase_core/test/cierre.test.ts`, `tests/informe-final-misma-operacion.test.ts`, `lib/informe-final.test.ts`)
| Cn | OK/FAIL | Evidencia |
|---|---|---|
| C1–C16, C36 | OK | `cierre.test.ts:228-478`; verde |
| C17–C21, C37 | OK | `tests/informe-final-misma-operacion.test.ts:116-206`; verde |
| C22 | OK | suites en verde; `git diff --stat -- tests/informe-final.test.ts` vacío |
| C23–C26 | OK | `lib/informe-final.test.ts:27-72`; verde |
| C27 | OK | `operation-header.tsx:20,85-92` (`"informe-final"`, «Informe final», `camposDelCierre(`, `closing`) |
| C28 | OK | `lib/use-job.ts:18` `closing?.status` |
| C29–C33 | OK | los 41 patrones dan ≥ 1 en `informe-final/page.tsx`; `<Table` sin salida; `api.*` usados = {approveClosing, outputUrl, processClosing, reviewFields, uploadClosingFile} ⊂ conjunto permitido |
| C34 | OK | `[id]/page.tsx`: los 6 patrones ≥ 1; «crea para esta misma operación un trabajo» sin salida |
| C35 | OK | `CONTRATO-UI.md:71-73` filas de las tres rutas con SDK y rol editor |

### RF-72 · Plazos y vencimientos
| Cn | OK/FAIL | Evidencia |
|---|---|---|
| C1–C7, C21 | OK | `plazos.test.ts:126-325`; verde; además `grep -riE … capabase_core/src/plazos/ src/tareas/vencimientos.ts` → vacío (exit 1) |
| C8–C12 | OK | `tareas-vencimientos.test.ts:125-210`; `grep -c responsibleUserId src/tareas/vencimientos.ts` = 3 |
| C13–C16 | OK | `capa_estructura_sass/src/marco/plazos-operacion.test.tsx:56-108`; verde |
| C17–C18 | OK | `proximos-vencimientos.test.tsx:31,49`; verde |
| C19–C20 | OK | `pagina-empresa.test.tsx:219,257`; verde |
| C22 | OK | `aislamiento.test.ts:176-178`; verde |
| C23 | OK | `lib/pack-plazos.test.ts:6`; `ProximosVencimientos` en `inicio/page.tsx` = 2; `PlazosOperacion` en `[id]/page.tsx` = 2 |
| C24 | OK | `etiquetas-avisos.ts:30` `vencimiento_proximo: () => "Una fecha de vencimiento se acerca"` |
| C5 (grep) | OK | `grep -c plazos solo-lectura.test.ts` = 1; cuenta final 38 |

### RF-73 · Seguimiento por enlace
| Cn | OK/FAIL | Evidencia |
|---|---|---|
| C1–C10 | OK | `seguimiento.test.ts:156-384`; verde. C3 leído (`:213-226`): gemelo de presencia + ausencia de los 9 datos en la vista pública. |
| C11 | OK | `grep -riE --exclude-dir=.fabrica "conservador|…|visto bueno" src/seguimiento/ src/datos/enlaces-seguimiento.ts` → vacío (exit 1) |
| C12 | OK | `aislamiento.test.ts:41,437,180-181,453`; verde |
| C13–C15 | OK | `lib/seguimiento.test.ts:53,61,80`; verde |
| C16 | OK | `middleware.test.ts:50`; verde; `middleware.ts` matcher con `seguimiento` |
| C17 | OK | `seguimiento-enlaces.tsx`: `api.createTrackingLink` 1 · `canEdit` 3 · `disabled` 3 · `errorMessage` 3 · `navigator.clipboard` 1 · `<Label` 1 · `<table` 0; los 5 textos en L+S ≥ 1 |
| C18 | OK | `AlertDialog` 22 · `api.revokeTrackingLink` 1; los 4 textos en L+S ≥ 1 |
| C19 | OK | `api.trackingLinks` 1 · `ErrorState` 2; textos en L+S ≥ 1; `SeguimientoEnlaces` en `[id]/page.tsx` = 2 |
| C20 | OK | `seguimiento-publico.tsx`: `api.trackingView` 1 · `LoadingState` 2 · `ErrorState` 2 · `useSession` 0 · `<table` 0; textos en L+P = 1; `app/seguimiento/[token]/page.tsx`: `robots` 1 · `index: false` 1 · `follow: false` 1 |
| C21 | OK | suites en verde |
| C22 | OK | `grep -c seguimiento solo-lectura.test.ts` = 3; `toHaveLength(38)` en `:239` |

### RF-74 · Reportes
| Cn | OK/FAIL | Evidencia |
|---|---|---|
| C1–C10 | OK | `reportes.test.ts:176-380`; verde |
| C11–C13 | OK | `tareas-resumen-mensual.test.ts:105-137`; verde |
| C14 | OK | `avisos-catalogo.test.ts` y `avisos-preferencias.test.ts` en verde; `grep -c resumen_mensual etiquetas-avisos.ts` = 1 |
| C15 | OK | `client-reportes.test.ts:18`; verde |
| C16 | OK | `aislamiento.test.ts:131-132,454`; verde |
| C17 | OK | `grep -riE … src/reportes/ src/tareas/resumen-mensual.ts` → vacío (exit 1) |
| C18–C22 | OK | `lib/reportes.test.ts:33-92`; verde |
| C23 | OK | `operaciones/page.tsx`: `exportJobs` 1 · `consultaExportacion` 2 · `Exportar a Excel|…` 2 · `Exportando|…` 5 |
| C24 | OK | `reportes/page.tsx`: los 11 patrones con los conteos pedidos (`Operaciones por mutuaria y etapa` = 1, `Datos corregidos por campo` = 1, `No hay operaciones creadas en este mes.` = 1, `No pudimos cargar el reporte` = 1, resto ≥ 1) |
| C25 | OK | `grep -c 'href: "/reportes", label: "Reportes"' app-sidebar.tsx` = 1 |
| C26 | OK | tres suites en verde |

### RF-75 · Registro y eliminación
| Cn | OK/FAIL | Evidencia |
|---|---|---|
| C1–C14, C25 | OK | `registro-eliminacion.test.ts:170-493`; verde. C14 leído (`:493-543`): claves exactas, `stageHistory` con `by: ""`, sin datos personales, idempotente. |
| C9 (rg) | OK | `rg '"correos_entrada"|"enlaces_seguimiento"|attachmentPath' capabase_core/src`: `engine/retencion.ts:15-16`, `entrada/correo-entrada.ts:57,138,294-295,332-333`, `seguimiento/enlaces.ts:39`, `datos/enlaces-seguimiento.ts:12` |
| C15 | OK | `rg -i 'mutuari|proyecto|…' engine/retencion.ts` → sin salida (exit 1) |
| C16–C18 | OK | `bitacora-privacidad.test.tsx:39,51,67`; verde |
| C19, C20, C23 | OK | `lib/retencion.test.ts:37,65,72`; verde. Nota C23: `rg 'se mantienen mientras exista la cuenta' capausuario_nicho_juridico/lib` da **una** línea, `lib/retencion.test.ts:78` (`expect(texto).not.toContain(...)`, la aserción negativa de la propia prueba), ninguna en un texto de producto; lo doy por OK. |
| C21 | OK | `privacidad.tsx:5` import `BitacoraPrivacidad`, `:14` `@/lib/retencion`, `:21,71,87,104,112` `isAdmin` (`:112` `{isAdmin ? <BitacoraPrivacidad /> : null}`), `:107` «Guardando…»; «Tu carpeta no se toca» ausente |
| C22 | OK | `lib/borrar-operacion.test.ts:12` verde; `rg 'se mantienen' lib/borrar-operacion.ts` → sin salida |
| C24 | OK | `rg 'la retención de trabajos no la toca|pero no las copias…' PRIVACIDAD.md` → sin salida; `anonimizar` (:82), `q=` (:105,108), `documento descargado` (:116), `10 minutos` (:117) presentes |
| P1 (§7) | — | sigue abierta («Bloquea: no»): los dos textos públicos de S11 (`lib/legal.ts`, `lib/pack.ts`) los aprueba `<responsable>` en la revisión del PR |

### INT-1 · Integración
| Cn | OK/FAIL | Evidencia |
|---|---|---|
| C1, C2, C17 | OK | `integracion-cierre4.test.ts:199,244,285`; leídos; verde |
| C3–C15 | OK | `tests/cierre4-integracion.test.ts:277-743` (C3, C4, C5, C6, C7, C8, C9, C13, C10, C11, C12, C14, C15); C3 y C11 leídos; verde |
| C16 | OK | gate arriba (test, typecheck, build exit 0; además lint exit 0) |
| C18 | OK | diff `-U0 -- capabase_core/src`: 0 líneas `+` con términos del rubro; `--stat -- capausuario_nicho_generico` vacío |
| C19 | OK | `--stat -- tests/informe-final.test.ts lib/segundo-comprador.test.ts` vacío |

## Reglas duras

- **Secretos / rutas prohibidas:** CE2 OK; ningún `.env*`, `.data/`, `idea_base/` en el diff; variables nuevas (`CORREO_ENTRADA_*`) solo por nombre en pruebas con `vi.stubEnv` y valores inventados.
- **Mensajes:** sin exclamaciones en textos agregados (las 4 coincidencias de `!` son aserciones TS no nulas: `folder!`, `closing!`, `correo!`); sin nombres de proveedores de IA en líneas agregadas de pantallas; canónicos del SDK en C14/C18 de RF-72 y RF-75; `errorMessage` de `lib/format.ts` en las pantallas del jurídico (choque skill/código ya reportado por las specs: `@capabase/estructura` no exporta `comun/use-accion`).
- **Montos:** `engine/cotejo.ts` compara con `equalDecimals`/`parseNumber`/`cleanRut`, sin `Number(`.
- **ADR-045:** 0 términos del rubro en lo agregado a `capabase_core/src` (INT-1 C18).
- **Stack (`stack-app`):** `package.json`/lockfile intactos; ninguna línea `.tsx` agregada con `w-[Npx]` ni `bg|text|border-(red|green|…)-N`; pantallas nuevas sin `<Table` / `<table`.
- **Regla D:** textos en vuelo con U+2026 y `disabled` medidos en C26 (RF-67), C16 (RF-68), C29 (RF-69), C26 (RF-70), C30–C32 (RF-71), C13 (RF-72), C17–C18 (RF-73), C23 (RF-74), C21 (RF-75).
- **`plataforma-datos`:** `src/plataforma/**` no está en el diff; las etapas del trabajo son otra máquina (del `Job`), decidida en servidor (`engine/stages.ts`).
- **R4 (intocables):** `docs/_md/`, `.claude/`, `.github/`, `scripts/fabrica/`, `factory.config.json`, `railway.json`, `next.config.*` sin cambios.
- **Riesgo:** alto por `capabase_core/src/{engine,api,tareas,avisos}/**` y `middleware.ts`; nunca auto-merge (lo decide el responsable; esta auditoría no lo baja).

## FAIL · causa y archivo

1. **CE1 · alcance** — 7 archivos fuera de la unión de «Archivos a tocar» (`alcance.mjs verificar 66`): `capa_estructura_sass/src/comun/guardar-archivo.ts`, `capa_estructura_sass/src/contenedores/configuracion-plan.tsx` (además chocan con `01-spec-RF-74.md` §3 NO), `capabase_core/test/purga-y-copias.test.ts`, `capabase_core/test/avisos-textos.test.ts`, `capabase_core/test/registro-errores.test.ts`, `capabase_core/test/respaldo.test.ts`, `capabase_core/test/s3-storage.test.ts`. Arreglo: declararlos en §4 de la spec que los motiva (RF-74 el helper y la exportación desde `marco/index.ts`; RF-72/RF-74 las listas de tareas y eventos; RF-75 `purga-y-copias` y `s3-storage`) o revertir lo que no se quiera; y re-correr `alcance.mjs verificar 66`.

Sin otro FAIL: todos los Cn de RF-67 a RF-75 e INT-1 están OK con la evidencia de arriba.
