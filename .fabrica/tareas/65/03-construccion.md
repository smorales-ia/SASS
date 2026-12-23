# Construcción · tarea 65 · bloque 6/9 (RF-62) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | `Job.archivedAt?`, `Job.folderSuffix?`; `JobSummary.code`, `.selectionTitles`, `.listValues`, `.archivedAt?`; `Pack.searchFields?`, `Pack.listFields?` (no salen en `PackInfo`: `packInfo()` arma sus campos uno a uno) |
| capabase_core/src/util/misc.ts | M | `jobCode(id)` (S1), `searchKey(s)` (S4: `normalizeText` sin puntos, guiones ni espacios) y `numberedName(name, n)` («{base} (n).{ext}», S6) |
| capabase_core/src/engine/capabase.ts | M | `summary` con `code`, `selectionTitles`, `listValues` y `archivedAt?`; `selectionTitles` (snapshot por catálogo o ítem actual; falta si el ítem no existe, S2); `listJobs` con `selections`, `archived` y búsqueda sobre nombre, `code`, `id`, títulos y `pack.searchFields`; `stats` sin archivadas; `updateJob` con `archived` (eventos «archivada»/«recuperada», sin cambio si es igual al estado) y sufijo al cambiar nombre, mantenedores o plantilla; `createJob` con sufijo si la carpeta ya existe (`deliveryFolderTaken`); `withFolderSuffix` en `deliveryFolder` y en la entrega del generado; `freeFileName` en la copia del insumo (`addFiles`) y tras la regla `(v{versión})` de la generación |
| capabase_core/src/api/handler.ts | M | `GET jobs` lee `sel.<catálogo>` y `archived=1` (o `true`) |
| capabase_core/src/client.ts | M | `JobListQuery.selections` (viaja como `sel.<catálogo>`) y `.archived` (`true` → `archived=1`; `false` no viaja); `updateJob` acepta `archived` |
| capabase_core/docs/CONTRATO-UI.md | M | fila de `GET jobs` con `sel.<catálogo>` y `archived`; fila nueva `PATCH jobs/:id {archived}`; `GET stats` sin archivadas; `POST jobs` con `folderSuffix` |
| capabase_core/README.md | M | línea de `searchFields` y `listFields` del pack |
| capausuario_nicho_juridico/lib/pack.ts | M | `searchFields` (N° de operación, nombre y RUT de los dos compradores, rol, fojas de las 4 inscripciones con `cbrKey`) y `listFields` (`comprador2.tiene`, `comprador2.nombre`) |
| capausuario_nicho_juridico/lib/lista-operaciones.ts | A | `filaOperacion`, `consultaOperaciones`, `accionArchivo` y `PAGE_SIZE` (15; sale de la pantalla para no duplicarlo) |
| capausuario_nicho_juridico/app/(app)/operaciones/page.tsx | M | columnas Identificador, Comprador, Mutuaria, Proyecto y Estado (Tipo, Creada, Actualizada y Por confirmar siguen, ocultas en anchos menores); tarjetas móviles con los mismos datos; búsqueda rotulada; filtros «Mutuaria», «Proyecto» y «Mostrar» en una fila nueva; aviso «No pudimos cargar…» con «Reintentar»; vacío de «Archivadas»; botón Archivar/Recuperar dentro de `canEdit` con Regla D |
| capausuario_nicho_juridico/app/(app)/inicio/page.tsx | M | cada reciente muestra comprador, identificador, mutuaria y proyecto de `filaOperacion` junto al `StatusBadge`; la llamada no pasa `archived` |

## Criterios → test que lo cubre
- C1–C13 → `capabase_core/test/encontrar-operacion.test.ts` (13/13 en verde con `pnpm exec vitest run test/encontrar-operacion.test.ts`)
- C14–C17 → `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` (4/4 en verde)
- C18 → los `rg` de la spec: cada patrón da al menos una línea en `operaciones/page.tsx`; `bancos-alzantes|apoderados` no da ninguna
- C19 → `accionArchivo(`, `api.updateJob(`, `enCurso` y `archived` presentes; el botón está en `RowActions` dentro de `{canEdit ? (…) : null}`; en vuelo `disabled` con `enCurso`, éxito `toast.success(aviso)` + `await list.reload()`, error `toast.error(errorMessage(e))` y vuelve a `etiqueta`
- C20 → los literales «No pudimos cargar las mutuarias y los proyectos para filtrar.», «Reintentar», «No hay operaciones archivadas» y su descripción están en la pantalla; con error de los mantenedores los dos `Select` quedan `disabled` y la lista se carga igual (recurso aparte)
- C21 → `filaOperacion(` en `inicio/page.tsx` (1 línea); `archived` no aparece
- C22 → `git diff` de las dos pantallas sin líneas agregadas con `w-[Npx]`, `min-w-[Npx]` ni colores fijos (la línea existente `lg:w-[720px]` no se tocó: los filtros nuevos van en otra fila)
- C23 → `rg 'GET jobs\?.*sel\..*archived'` da 1 línea; `rg 'PATCH.*archived'` da 1
- C24 → `pnpm --filter @capabase/core test test/core.test.ts test/s3-storage.test.ts test/aislamiento.test.ts test/para-empresa.test.ts` (69/69) y `pnpm --filter capausuario_nicho_juridico exec vitest run tests/flujo-escritura.test.ts tests/informe-final.test.ts` (3/3), código 0
- Además: suite completa del núcleo 1070/1070, del jurídico 88/88, del genérico 14/14; `pnpm typecheck` sin errores en los 4 paquetes; `base-vigente.mjs revisar` sale 0 (sin plantillas)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **La carpeta con sufijo no se crea al crear la operación:** con S5 al pie de la letra, `createJob` creaba «{carpeta} ({code})» de inmediato y `test/s3-storage.test.ts:456` (C24, no se cambia desde este bloque) falla: su pack entrega todos los trabajos en la misma carpeta fija y `browseFolder` pasa a listar dos carpetas. Como la carpeta con sufijo es única por su código, nadie la necesita para detectar un choque: se crea al primer uso (`GET jobs/:id/folder` la crea, la copia de un insumo y la entrega la crean al escribir). La operación sin sufijo sigue creando su carpeta al crearse, como antes. C8 y C9 la leen por `GET jobs/:id/folder` y pasan.
- **Cambiar la plantilla también revisa la carpeta:** la spec nombra «nombre o mantenedores»; `updateJob` revisa el choque también con `templateId` porque otra plantilla puede tener otro `deliveryPath` (mismo efecto, sin costo). Un `PATCH` solo con `archived` no la revisa (C9).
- **Un `PATCH` que trae `archived` y además otros campos** deja dos eventos («archivada»/«recuperada» y «editado»); uno con solo `archived` deja uno solo, o ninguno si no cambia (C5, C6). Un `PATCH` sin `archived` sigue dejando «editado» como antes.

## Notas (FA-128, fuera de alcance; no se cambiaron)
- CE1 de `alcance.mjs verificar 65` marca `.gitleaksignore`: lo trajo el commit `871792e` (excepción de gitleaks de la spec RF-59, fase specs), no este bloque.
- CE3: `brain:check` avisa `[tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)`; es de la fábrica, sin relación con el bloque.
- Al cambiar el nombre hacia una carpeta que todavía no se creó, la carpeta nueva se crea al primer uso: si dos operaciones se renombran al mismo comprador y proyecto antes de usar sus carpetas, ninguna toma sufijo. S6 (nombre libre) evita igual que se pise un archivo. Si se quiere cerrar, `updateJob` podría crear la carpeta nueva (sin sufijo) al cambiar el nombre, como hace `createJob`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
