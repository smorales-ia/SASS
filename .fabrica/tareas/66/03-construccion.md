# Construcción · tarea 66 · bloque 1/7 (RF-67, RF-71) · vuelta 3
Estado: LISTA

## Archivos de esta vuelta
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | `FieldDef.manual?: boolean` («lo escribe la persona; no se lee»), marca genérica sin términos del rubro (pendiente 1) |
| capabase_core/src/engine/capabase.ts | M | `extractFields`: los campos `manual` salen de `toExtract`, no reciben estado leído (conservan `prev[f.key]` si hay) y el 2.º bucle salta la clave sin estado (pendiente 1) · `runClosingExtraction`: dentro del `update` no pisa un campo con `origin === "user"` (pendiente 2) · `failClosing`: el `detail` de la bitácora es el mensaje saneado; el error crudo queda solo en `console.error` (pendiente 4) · constantes `PROCESO_INTERRUMPIDO`, `NINGUN_ARCHIVO_LEIDO` y ayudantes `mensajeDeFalla` (lo usan `failClosing` y `failJob`) y `revisionIncompleta` (lo usan `approve` y `approveClosing`), sin cambiar ningún texto (pendiente 5). `failJob` conserva su `detail` (ya existía en dev) |
| capausuario_nicho_juridico/lib/pack.ts | M | `manual: true` en `conservador.caratula` y `conservador.enlaceSeguimiento`, sin tocar `aliases`, `required` ni `humanReview` (pendiente 1) |
| capausuario_nicho_juridico/components/app/informe-downloads.tsx | A | `InformeDownloads` compartido, con `h-11 sm:h-8` en Word y PDF (pendiente 6; fila ya en §4 de `01-spec-RF-71.md` y `01-spec.md`) |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx | M | cola de guardado y contador `saving` en `Cierre` (como revision/page.tsx), «Guardando…»/«Cambios guardados» en «Datos del informe» y «Generar informe final» deshabilitado con `saving > 0` (pendiente 3) · descargas del definitivo con `InformeDownloads` (6) · «Leído de …» abre `SourceViewer` en un `Sheet` (7) · con `job.status !== "generada"`, el literal del núcleo «Primero aprueba los datos y genera el documento.» y el enlace «Ir a la revisión» (8) · 44 px en el teléfono: carátula, enlace, selector de archivos, «Abrir seguimiento», «Ver el cotejo», Word/PDF del historial con `aria-label` (11) |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx | M | `onJobChange={setData}` en `OperationHeader` (9) · `InformeDownloads` importado, sin la copia local (6) · los dos «Ir al informe final» con `h-11 sm:h-8` (11) · insignia «Definitivo» con `bg-success-soft text-success` (13) |
| capausuario_nicho_juridico/components/app/operation-header.tsx | M | «Responsable»: esqueleto mientras carga el equipo; con error, `errorMessage(equipo.error)` y «Reintentar» (`equipo.reload`); «Sin dato» solo con el equipo cargado (10) · `SelectItem` de etapa y responsable con `min-h-11 sm:min-h-0` (12) |
| capausuario_nicho_juridico/app/(app)/operaciones/page.tsx | M | `SelectItem` del filtro «Etapa» con `min-h-11 sm:min-h-0` (12) |

Archivos del bloque de las vueltas 1 y 2: sin cambios fuera de los de arriba (lista en el commit 0bbd41b de este informe).

## Criterios → test que lo cubre
Medido en esta vuelta (TZ=UTC, con `node_modules` presente):
- `pnpm --filter @capabase/core test` → 94 archivos, **1137/1137**.
- `pnpm --filter capausuario_nicho_juridico test` → 30 archivos, **127/127**.
- `pnpm typecheck` → sale 0, los 5 proyectos sin errores. `eslint` sobre los 6 archivos del nicho tocados → sin salida.
- `node scripts/fabrica/alcance.mjs verificar 66` → CE1 OK (74 archivos, todos en la spec o en la carpeta de la tarea), CE2 OK, CE3 OK · «Criterios estándar: CUMPLE»; carril completo.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/66/01-spec.md` → sale 0 (SIN PLANTILLAS).

Mapa Cn → test: igual que la vuelta 2 (RF-67 · C1–C16 `capabase_core/test/etapas.test.ts`; C17–C23 `lib/etapas.test.ts`;
C24–C25 `lib/lista-operaciones.test.ts`; C26–C31 greps de la spec; C32 las dos suites · RF-71 · C1–C16, C36
`capabase_core/test/cierre.test.ts` (C14 además `aislamiento.test.ts` y `solo-lectura.test.ts`); C17–C21, C37
`tests/informe-final-misma-operacion.test.ts`; C22 `tests/informe-final.test.ts`, `tests/flujo-escritura.test.ts`,
`lib/segundo-comprador.test.ts`; C23–C26 `lib/informe-final.test.ts`; C27–C35 los `rg` de la spec). Todos en verde arriba.

## Pendientes del aprobador (vuelta 2 → 3)
1. **[rev-codigo] `manual` en `FieldDef`** → hecho en types.ts, `extractFields` y pack.ts. `rg -n 'manual' …` muestra la marca (types.ts:58), el filtro de `toExtract` (capabase.ts:1845), el salto sin estado (1863) y los dos campos (pack.ts:206-207). Suites en verde. Comprobado además con una prueba temporal (creada, corrida y borrada): un campo `manual` con alias que el lector local encontraría queda sin estado tras leer.
2. **[rev-codigo] `runClosingExtraction` pisa lo de la persona** → guarda `x.fields[f.key]?.origin !== "user"` dentro del `update` (hoy capabase.ts:2087; el `sed -n 2060,2070p` del pendiente quedó 20 líneas más abajo por las constantes del pendiente 5).
3. **[rev-ux] Regla D en «Datos del informe»** → cola `encolar` + contador `saving` subido a `Cierre`; estado «Guardando…»/«Cambios guardados» (`role="status"`) en la tarjeta; «Generar informe final» con `disabled={… || saving > 0}`. La carátula conserva su propio botón en vuelo (ya cumplía).
4. **[rev-seguridad] `failClosing` con `e.message` en la bitácora** → `detail: message` (el saneado). `failJob` no se tocó en su `detail` (ya existía en dev, como dice el pendiente). Prueba temporal: con una falla inventada al generar el cierre, la bitácora no contiene el texto del error.
5. **[rev-codigo] mensajes y 409 únicos** → `rg -c 'El proceso se interrumpió|No pudimos leer ninguno de los archivos|Tus datos y archivos están a salvo'` = 3 (una línea por literal); `revision_incompleta` aparece solo en el ayudante. Ningún texto cambió.
6. **[rev-codigo] `InformeDownloads` compartido** → `components/app/informe-downloads.tsx` (definición única, `h-11 sm:h-8`), usado en el detalle (borrador y definitivo) y en el informe final (definitivo). La fila de §4 ya la había sumado el director. CE1 OK.
7. **[rev-ui] «Leído de …» muerto** → `onShowSource` abre un `Sheet` con `SourceViewer` en el archivo de la fuente, con su cita y página; título y descripción reusan los literales del panel de la revisión. Sin tocar field-row.tsx ni la revisión.
8. **[rev-ux] botón deshabilitado sin explicación** → con `job.status !== "generada"`, sobre el botón: «Primero aprueba los datos y genera el documento.» (el literal del 409 del núcleo, capabase.ts) y el enlace «Ir a la revisión».
9. **[rev-ui] `onJobChange` en el detalle** → `onJobChange={setData}`.
10. **[rev-ui] «Sin dato» de una lista vacía** → esqueleto con `role="status"` y «Cargando…» para el lector de pantalla; con error, `errorMessage(equipo.error)` y «Reintentar»; «Sin dato» solo con el equipo cargado.
11. **[rev-ui] toques bajo 44 px** → `h-11 sm:h-8` en botones y campos; `inline-flex min-h-11 items-center sm:min-h-0` en enlaces; Word/PDF del historial con `aria-label` «Descargar Word: {rotulo}» / «Descargar PDF: {rotulo}».
12. **[rev-ui] `SelectItem` bajo 44 px** → `rg -n 'SelectItem.*min-h-11' …` da 3 líneas.
13. **[rev-ui] insignia «Definitivo»** → `bg-success-soft text-success`.

## Desvíos
- Ninguno nuevo. El literal «Primero aprueba los datos y genera el documento.» se escribe en la pantalla: el núcleo lo tiene dentro de un `HttpError` y no lo exporta por el SDK; exportarlo sería un cambio fuera del pendiente (ver nota).
- Siguen vigentes los de las vueltas 1 y 2.

## Notas fuera de alcance (FA-128, no aplicadas)
- Sin prueba permanente del núcleo para `manual`, la guarda `origin: "user"` del cierre y el `detail` saneado: un test nuevo en `capabase_core/test/` no está en §4 (CE1 lo rechazaría) y los de §4 están en el candado. Si el aprobador la quiere, va al probador-rojo (p. ej. un caso en `cierre.test.ts`). Lo comprobé con una prueba temporal ya borrada.
- `failJob` sigue guardando `e.message` en la bitácora (ya existía en dev): mismo arreglo que `failClosing` en una tarea aparte.
- `capabase_core/docs/CONTRATO-UI.md` no describe `FieldDef.manual`; si el contrato debe listar las marcas de `FieldDef`, se suma en otra vuelta o tarea.
- El literal del 409 podría exportarse desde `capabase_core/src/client.ts` para que la pantalla lo importe (skill `reglas-proyecto` §Estructura).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Choques skill / spec (se reportan)
- Igual que en la vuelta 2: las pantallas usan `errorMessage` de `lib/format.ts` (como fija la spec) y no `mensajeDeError` de `capa_estructura_sass`, que `@capabase/estructura` no exporta.
