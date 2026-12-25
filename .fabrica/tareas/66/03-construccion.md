# Construcción · tarea 66 · bloque 6/7 (RF-74 reportes · RF-75 registro y eliminación) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `capabase_core/src/types.ts` | M | RF-74: `ReportColumn`, `Pack.reports`, `MonthlyReport` (forma de §5). RF-75: `RetentionMode`, `OrgSettings.retentionMode?`, `Pack.defaultRetentionDays?`, `Pack.anonymizeKeeps?`, `StoredFile.folderCopy?`, `Job.anonymizedAt?`, `OrgAuditEvent.jobId?`/`docId?`, `AuditQuery.q?` |
| `capabase_core/src/reportes/exportar.ts` | A | `libroExcel` con `exceljs` (ya dependencia): todo como texto, celda vacía sin valor; `sinFormula` antepone `'` a `= + - @ \t \r` (también encabezados); `XLSX_MIME` |
| `capabase_core/src/reportes/mensual.ts` | A | funciones puras: `mesValido`, `mesAnterior`, `trabajosDelMes` (mes de Santiago), `conteoPorGrupo`, `tiempoPorEtapa` (regla de RF-67 S6, un decimal mitad arriba), `datosCorregidos` (`from` no nulo, una vez por campo), `reporteMensual` |
| `capabase_core/src/tareas/resumen-mensual.ts` | A | cuerpo de `resumen_mensual`: solo el día 1 de Santiago, mes anterior, empresas con al menos un trabajo creado (archivados incluidos); período de la clave = el mes; sin `reports`, nada |
| `capabase_core/src/tareas/tareas.ts` | M | `resumen_mensual` diaria al final de `TAREAS` y en `NombreTarea` |
| `capabase_core/src/engine/retencion.ts` | A | `COLECCIONES_DE_TRABAJO` (contenido exacto de §5), `VENTANA_VISTA_MS`, acciones de acceso, validación de plazo (entero 0–3650) y modo, `copiasRegistradas`, `insumosSinCopiaRegistrada`, `anonimizarTrabajo` (pura) |
| `capabase_core/src/engine/capabase.ts` | M | `filteredJobs` compartido por `listJobs` y `exportJobs`; `exportJobs` (404 sin `reports`, rol editor, sin exigir cuenta activa, una línea «lista exportada» «{n} filas»/«1 fila»); `monthlyReport` (400 «Mes no válido»); `registrarAcceso` (visto/descargado con agrupación de 10 min, sin tocar el trabajo); `folderCopy` en `acceptUploads`; `limpiarTrabajo` común (carpeta, carpetas vacías, colecciones, líneas de acceso) en `deleteJob` y `purgeExpired` (reemplaza `enlacesSeguimiento.borrarDeTrabajo`); modo anonimizar; validación y etiqueta «al vencer la retención» en `updateSettings`; plazo del pack al crear la empresa; `audit` con `q`, `jobId` y `jobName`; `renderOutput` devuelve `outputId`; cuerpo de la tarea |
| `capabase_core/src/api/handler.ts` | M | `GET jobs/export` por `conArchivo` (`private, no-store`), `GET reports/monthly`, `filtrosDeLista` compartido con `GET jobs`; `GET audit` lee `q`; insumo, texto y salida registran visto o descargado después de encontrar el documento |
| `capabase_core/src/api/rutas.ts` | M | las 2 filas con sesión |
| `capabase_core/src/client.ts` | M | `api.exportJobs` (Blob, sin `page`/`pageSize`), `api.monthlyReport`; `paramsDeLista` compartido con `listJobs`; `MonthlyReport` sale por `export type * from "./client-types"` |
| `capabase_core/src/avisos/textos.ts` | M | `resumen_mensual`: «Tu resumen mensual» / «Este es el resumen de {periodo} de {empresa}. Total de {unidad} del mes: {total}. Revisa el detalle en {enlace}.» (`periodoTexto` = mes en palabras) |
| `capabase_core/src/avisos/catalogo.ts` | M | `resumen_mensual`: admins, solo correo, apagable |
| `capabase_core/docs/PRIVACIDAD.md` | M | §4 (plazo y modos, plazo del pack, carpeta interna, limpieza al borrar) y §5 (`q=`, líneas de acceso, 10 minutos, «lista exportada») |
| `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts` | M | rótulo «Tu resumen mensual» |
| `capa_estructura_sass/src/marco/bitacora-privacidad.tsx` | A | `BitacoraPrivacidad`: filtros Desde/Hasta/Buscar con etiqueta, «Filtrar», tarjetas (sin `table`), «{n} eventos», «Anterior»/«Siguiente», vacío y `ListaError` con título |
| `capa_estructura_sass/src/marco/index.ts` | M | exporta `BitacoraPrivacidad` |
| `capausuario_nicho_juridico/lib/pack.ts` | M | `reports` (agrupa `mutuarias`, `/reportes`, 4 columnas con `filaOperacion`), `defaultRetentionDays: 730`, `anonymizeKeeps`; portada con el texto de S11 |
| `capausuario_nicho_juridico/lib/reportes.ts` | A | `consultaExportacion`, `mesInicial`, `vistaMensual`, `textoExportar`, `enCursoExportar`, y `nombreExportacion` (nombre del archivo descargado) |
| `capausuario_nicho_juridico/lib/retencion.ts` | A | modos, plazos, etiquetas, ayudas literales y paso ajustes ↔ opción |
| `capausuario_nicho_juridico/lib/legal.ts` | M | párrafo de «Cuánto tiempo los guardamos» con el texto de S11 |
| `capausuario_nicho_juridico/lib/borrar-operacion.ts` | M | texto del diálogo de C22 |
| `capausuario_nicho_juridico/components/app/privacidad.tsx` | M | modo y plazo (plazo oculto con `indefinida`), ayuda por opción, «Guardando…»; `BitacoraPrivacidad` fuera del `<form>` y solo con `isAdmin` |
| `capausuario_nicho_juridico/app/(app)/operaciones/page.tsx` | M | botón «Exportar a Excel» (solo `canEdit`), «Exportando…» deshabilitado en vuelo, descarga por `Blob` y error de `errorMessage` junto al botón |
| `capausuario_nicho_juridico/app/(app)/reportes/page.tsx` | A | vista mensual: «Mes» (`type="month"`), 3 secciones, tabla `hidden md:block` y tarjetas `md:hidden`, vacío y `ErrorState` antes que cualquier conteo |
| `capausuario_nicho_juridico/components/app/app-sidebar.tsx` | M | «Reportes» → `/reportes` en `WORK_LINKS` |

## Criterios → test que lo cubre
- RF-74 · C1–C10 → `capabase_core/test/reportes.test.ts` (verde) · C11–C13 → `tareas-resumen-mensual.test.ts` (verde) ·
  C14 → `avisos-catalogo.test.ts` y `avisos-preferencias.test.ts` (verdes) y `grep -c resumen_mensual etiquetas-avisos.ts` = 1 ·
  C15 → `client-reportes.test.ts` (verde) · C16 → `aislamiento.test.ts` (verde) · C17 → Grep sin coincidencias ·
  C18–C22 → `capausuario_nicho_juridico/lib/reportes.test.ts` (verde).
- RF-74 · C23: `exportJobs` 1 · `consultaExportacion` 2 · `textoExportar` 2 · `enCursoExportar` ≥1. C24: los 11 patrones
  con su cuenta pedida (los «= 1» dan 1). C25: 1 coincidencia.
- RF-75 · C1–C14 y C25 → `capabase_core/test/registro-eliminacion.test.ts` (15/15 verdes) · C15 → Grep sin salida ·
  C16–C18 → `bitacora-privacidad.test.tsx` (3/3) · C19, C20, C23 → `lib/retencion.test.ts` · C22 → `lib/borrar-operacion.test.ts`
  y Grep `se mantienen` sin salida · C21 → Grep (`BitacoraPrivacidad`, `isAdmin`, «Guardando…», import de `lib/retencion`;
  sin «Tu carpeta no se toca») · C24 → los dos Grep (sin salida / una o más líneas de cada patrón) · C9 → test y `rg`.
- RF-74 · C26: `pnpm --filter capausuario_nicho_juridico test` 149/149 · `pnpm --filter @capabase/estructura test` 302/302 ·
  `pnpm --filter @capabase/core test` **1250 pasados / 2 fallidos** (los dos de «Tests que creo mal»). Nicho genérico 14/14.
- `pnpm typecheck` sin errores (los 4 paquetes) · `pnpm lint` sin errores (solo avisos previos y uno del test del candado) ·
  `pnpm brain:check` salida 0 · `base-vigente.mjs revisar` → «SIN PLANTILLAS», salida 0.
- `alcance.mjs verificar 66`: CE2 y CE3 OK; CE1 falla solo por `avisos-textos`, `registro-errores` y `respaldo` (tests que
  ajustó el probador fuera de §4, ya anotado en `02-pruebas.md`); ninguno de mis archivos queda fuera de §4.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `GET jobs/:id/files/:archivo/text` registra con `registrarAcceso` sin `detail`: el motor busca el nombre del insumo
  (la ruta no lo tiene y no cambié la respuesta de `fileText`).
- La anonimización deja en `selectionSnapshots` solo el título de cada mantenedor conservado (no la versión completa del
  ítem, que puede traer nombres y RUT de un representante): S9 dice «con su título».
- `limpiarTrabajo` solo borra carpetas que quedaron vacías por haber borrado un archivo; la carpeta de un trabajo sin
  archivos no se toca (así `encontrar-operacion.test.ts` C8 sigue en verde: el sufijo de carpeta no cambia).
- La purga no llama `marcarSiProcesada` (igual que hoy): fuera de alcance.
- `TEXTOS_LEGALES.version` no subió al cambiar el párrafo (el texto sigue `preliminar: true` y el precedente de #64 no la
  subió); si se sube, cada persona vuelve a aceptar los términos. Decide el responsable.
- Nota de alcance (FA-128): `leeme()` de la exportación de la empresa sigue describiendo la retención solo en días.

## Tests que creo mal (no los toqué: decide el aprobador)
- `capabase_core/test/tareas.test.ts` › «C3 · la primera corrida corre todo y deja el candado» (línea 211, en el candado):
  la lista fija de candados no suma `resumen_mensual:2026-11-20`, aunque la `LISTA` del mismo archivo ya la tiene y C11 de
  RF-74 exige que la tarea corra. Propongo agregar `"resumen_mensual:2026-11-20"` a ese arreglo.
- `capabase_core/test/s3-storage.test.ts` › «cuenta, trabajo, subir .txt, … y borrar» (línea 466, fuera del candado y de
  §4): afirma que la copia de `deliveredTo` sigue en la carpeta tras `deleteJob`, lo contrario de RF-75 · C6. Propongo
  cambiar la línea 466 a `.toBe(false)` (y su comentario de la 461) y sumar el archivo a §4 de la spec.
- Menor: el `rg` de C23 sobre `capausuario_nicho_juridico/lib` encuentra la frase dentro del propio `lib/retencion.test.ts`
  (la aserción `not.toContain`); el código no la tiene. Propongo excluir `*.test.ts` en ese comando.
