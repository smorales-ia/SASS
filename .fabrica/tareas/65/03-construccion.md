# Construcción · tarea 65 · bloque 6/9 (RF-62) · vuelta 2
Estado: LISTA

## Archivos (esta vuelta)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/engine/capabase.ts | M | `updateJob`: guarda la carpeta de destino (`destino`) fuera del `if`; tras `patchJob`, si la carpeta cambió (`after !== before`), no tomó sufijo y hay `deliveryPath`, `await this.storage.ensureDir(destino)`, como `createJob`; devuelve el `Job` de `patchJob` |
| capausuario_nicho_juridico/app/(app)/operaciones/page.tsx | M | «Actualizada» a `2xl:table-cell` y «Por confirmar» a `xl:table-cell` (cabecera y celda); Mutuaria y Proyecto con `max-w-[12rem] whitespace-normal break-words`; `h-11 sm:h-7` en «Reintentar» y Archivar/Recuperar; `data-[size=default]:h-11 sm:data-[size=default]:h-8` en los `SelectTrigger` de Mutuaria, Proyecto y Mostrar; `flex-wrap` en el contenedor de `RowActions`; efecto que vuelve a la última página con filas (`Math.ceil(total / PAGE_SIZE)`) cuando la lista llega vacía con `total > 0` y `page > 1`, y `corrigiendo` muestra la carga en lugar del `EmptyState`; búsqueda con placeholder «Buscar operaciones», ayuda visible con `id="f-q-ayuda"` y `aria-describedby` en el `Input` (la etiqueta `sr-only` conserva el literal de C18) |
| capausuario_nicho_juridico/app/(app)/inicio/page.tsx | M | comprador del reciente con `block … break-words` en vez de `block truncate` |

Los archivos de la vuelta 1 (types, misc, handler, client, CONTRATO-UI, README, pack, lista-operaciones) siguen como quedaron; ver el historial de commits.

## Criterios → test que lo cubre
- C1–C13 → `capabase_core/test/encontrar-operacion.test.ts` (13/13 en verde)
- C14–C17 → `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` (4/4 en verde)
- C18 → los `rg` de la spec: cada patrón da al menos una línea (Identificador 1, `filaOperacion(` 2, `consultaOperaciones(` 1, rótulo 1, «Todas las mutuarias» 1, «Todos los proyectos» 1, los dos `listCatalog` 1 cada uno, Mostrar 1, Archivadas 1); `bancos-alzantes|apoderados` da 0
- C19 → sin cambios de lógica: el botón sigue dentro de `{canEdit ? (…) : null}` con `enCurso`, `accionArchivo(`, `api.updateJob(` y `archived`
- C20 → los literales siguen; el EmptyState de «Archivadas» ahora no se muestra mientras se corrige la página
- C21 → `filaOperacion(` en `inicio/page.tsx` 1 línea; `archived` 0
- C22 → `git diff origin/dev...HEAD` y `git diff` (sin commitear) de las dos pantallas: ninguna línea agregada calza con `w-\[\d+px\]|min-w-\[\d+px\]|(bg|text|border)-(red|green|blue|yellow|gray|slate)-\d`
- C23 → sin cambios (CONTRATO-UI.md no se tocó en esta vuelta)
- C24 → `pnpm exec vitest run test/encontrar-operacion.test.ts test/core.test.ts test/s3-storage.test.ts test/aislamiento.test.ts test/para-empresa.test.ts` (82/82) y del jurídico `lib/lista-operaciones.test.ts tests/flujo-escritura.test.ts tests/informe-final.test.ts` (7/7)
- Además: núcleo completo 1070/1070, jurídico 88/88; `pnpm typecheck` sin errores en los 4 paquetes; `eslint` de las dos pantallas sin avisos; `base-vigente.mjs revisar --spec` sale 0 (sin plantillas)

## Pendientes del aprobador (vuelta 1 → 2)
1. **[rev-ui] columnas a 1280 px** → hecho. `rg -n 'xl:table-cell">Actualizada|2xl:table-cell">Actualizada|lg:table-cell">Por confirmar|xl:table-cell">Por confirmar|max-w-\[12rem\] truncate'` da solo `:333 2xl … Actualizada` y `:334 xl … Por confirmar`; ninguna `max-w-[12rem] truncate`. Las cinco columnas de C18 siguen.
2. **[rev-codigo] `updateJob` crea la carpeta de destino** → hecho (`capabase.ts`, `updateJob`): `destino` se fija dentro del `if` solo si `after && after !== before && !suffix`, y tras `patchJob` se hace `ensureDir(destino)`. Carpeta fija (`s3-storage.test.ts:456`): `after === before`, no crea nada (en verde). Comprobado además con una prueba suelta fuera del repo (carpeta temporal de la sesión, no se commitea): dos operaciones del mismo comprador y proyecto renombradas a «Cliente Nuevo» una tras otra → la carpeta de la primera existe tras el `PATCH` y la segunda toma `folderSuffix`. No se agregó al repo porque un test nuevo saldría de §4 (CE1).
3. **[rev-ux] página vacía tras archivar** → hecho. `desfasada = lista sin ítems y total > 0`; efecto `if (desfasada && page > 1 && page > pages) setPage(Math.max(1, Math.ceil(total / PAGE_SIZE)))`; `corrigiendo = desfasada && (page > pages || list.loading)` y la rama de carga se muestra con `(list.loading && !list.data) || corrigiendo`, antes del `EmptyState`. Vale también para el borrado. Sin bucle: si la página ya está en rango y aun así llega vacía, `corrigiendo` es falso y se ve el vacío. `rg 'Math.ceil\(.*PAGE_SIZE'` da `:80` (`pages`) y `:86` (el efecto).
4. **[rev-ui] controles de 44 px a 375 px** → hecho. `rg 'h-11 sm:h-7|data-\[size=default\]:h-11'` da 5 líneas (:220, :238, :256, :269, :463); `flex flex-wrap justify-end gap-1` da la tarjeta móvil (:395) y `RowActions` (:444). Mismo patrón que `components/app/catalog-rows-field.tsx:59` y `components/review/cross-checks.tsx:101`.
5. **[rev-ui] comprador del reciente en Inicio** → hecho. `rg 'block truncate.*fila.comprador|…'` no da ninguna; `rg 'break-words.*\{fila.comprador\}'` da `:140`.
6. **[rev-ui] ayuda visible de la búsqueda** → hecho. `rg 'aria-describedby|placeholder="Buscar operaciones"|Busca por identificador, nombre, RUT, proyecto, mutuaria, rol o fojas\.'` da una línea por patrón (:156, :155, :161). El icono y el `Input` van en un `div relative` propio para que la ayuda de abajo no corra el icono.

## Desvíos
- Ninguno nuevo. Los de la vuelta 1 siguen (carpeta con sufijo creada al primer uso; la plantilla también revisa la carpeta; un `PATCH` con `archived` y otros campos deja dos eventos).

## Notas (FA-128, fuera de alcance; no se cambiaron)
- `deuda_baja` del aprobador sin tocar (`archived` no booleano sin otros campos, «Sin dato» con dos fuentes, textos del vacío de «Activas» con todo archivado).
- CE1 sigue marcando `.gitleaksignore` (commit `871792e`, fase specs) y CE3 el aviso de tamaño de `.claude/agents/revisor-ux.md`: no son de este bloque.
- `git stash` está negado al constructor por el candado: la prueba de que la suelta falla sin el arreglo queda por lectura (sin `ensureDir`, la carpeta «Cliente Nuevo» no existe tras el primer `PATCH` y `deliveryFolderTaken` del segundo da falso).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
