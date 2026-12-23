# Construcción · tarea 65 · bloque 1/9 (RF-58, RF-61) · vuelta 2
Estado: LISTA

## Archivos (vuelta 2; los de la vuelta 1 siguen como quedaron en 5981962)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/engine/capabase.ts | M | `cleanCatalogData` recibe los datos ya guardados del ítem (`stored`) y, en `refs`, conserva sin validar otra vez un id que ese campo ya tenía (RF-61 · S4); un id nuevo inexistente o de otra empresa sigue siendo 400. `updateCatalogItem` le pasa `cur.data`. `setTemplateDocx` valida el Word con `etiquetasDeWord` (una sola fuente; mismos textos) |
| capabase_core/src/client.ts | M | reexporta `listFrom` de `engine/values` (puro, sin dependencias de Node) |
| capausuario_nicho_juridico/lib/catalog-fields.ts | M | borra `lista()` y usa `listFrom` de `@capabase/core/client` en `parseRows` y `parseRefs` (conservan su filtro de tipos) |
| capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx | M | `TabsList` con `group-data-horizontal/tabs:h-auto` (sin `h-auto` suelto) y `flex-wrap`; cada `TabsTrigger` `h-11 flex-none sm:h-8`; sin el `useEffect` de `RefsField` ni su `eslint-disable` ni `useEffect` en el import; comentario de `RefsField` al día; el vacío dice «Agrega … para poder crear operaciones.» solo si alguna `pack.templates[].requires` nombra el mantenedor; pasa `label` a `CatalogRowsField` |
| capausuario_nicho_juridico/components/app/catalog-rows-field.tsx | M | raíz con `id`, `role="group"` y `aria-label` (prop nueva `label`); «Quitar» y «Agregar …» con `h-11 sm:h-7` |
| capausuario_nicho_juridico/app/(app)/plantillas/page.tsx | M | «Tu plantilla» y «Plantilla base» solo con `!matrixBy` |
| capa_estructura_sass/src/rutas/matrices.tsx | M | las dos cargas (matrices y mantenedores) son una para la vista: `ListaError` con el mensaje tal cual si cualquiera falla (todos los roles), reintentar recarga las dos (`items.recargar`); `ListaCargando` mientras cualquiera carga; el formulario de subida solo con las dos cargadas (sale la prop `errorItems`); botón de estado `h-11 sm:h-9` |

No toqué ningún archivo del candado ni del nicho genérico. Todos los archivos están en la §4 de `01-spec.md`.

## Pendientes del aprobador (vuelta 1) → cómo se atendieron
1. **[rev-ui] pestañas a 375 px** → `TabsList className="max-w-full flex-wrap justify-start group-data-horizontal/tabs:h-auto"` y triggers `h-11 flex-none sm:h-8`. Greps: `group-data-horizontal/tabs:h-auto` 1 · `TabsList className=.*flex-wrap` 1 · `tabs:h-8` 0.
2. **[rev-codigo] S4, id borrado** → núcleo conserva los refs ya guardados; `RefsField` sin el `useEffect`. Greps: `react-hooks/exhaustive-deps` 0. `mantenedores-filas.test.ts` (C2) y `mantenedores-completos.test.ts` (C13) verdes sin tocarlos. Además lo probé con una prueba de descarte fuera del repo (carpeta temporal de la sesión, no commiteada): tras borrar E1, editar otro campo del sitio conserva `[E1, E2]`; reenviar `[E1]` se acepta; `[E1, "cat_no_existe"]` → 400; un id de otra empresa → 400; crear un sitio nuevo con E1 borrado → 400. 1/1 verde.
3. **[rev-codigo] una sola fuente para el Word** → `setTemplateDocx` llama a `await etiquetasDeWord(data)`. Grep `La plantilla tiene etiquetas mal escritas` en `capabase.ts` 0; `plantillas.test.ts` verde en la suite del núcleo (sin tocarlo). `fillDocxTemplate` sigue importado (lo usa la generación).
4. **[rev-codigo] `lista()` duplicada** → `export { listFrom } from "./engine/values"` en `client.ts`; `catalog-fields.ts` lo usa. Grep `function lista` 0; `lib/catalog-fields.test.ts` (C16–C18) verde.
5. **[rev-ux] insignias con `matrixBy`** → las dos dentro de `!matrixBy && …` (líneas 153 y 156). `tests/matrices.test.ts` (C26) verde.
6. **[rev-ux] cargas del panel** → ver tabla. `items.recargar` 2; `matrices.test.tsx` 7/7 (C19 sigue sin «Todavía no hay matrices.» con error).
7. **[rev-ux] vacío de Bancos alzantes y Apoderados** → la descripción depende de `pack.templates.some((t) => t.requires?.some((r) => r.catalog === def.id))`, en la misma línea del `description` del `EmptyState` (línea 119); el literal no cambió.
8. **[rev-ui] 44 px** → `h-11` 2 en `catalog-rows-field.tsx` y 1 en `matrices.tsx`.
9. **[rev-ui] rótulo «Unidades»** → `role="group"` 1 en `catalog-rows-field.tsx`; el `Label htmlFor={id}` apunta ahora al div raíz.

Descarte del aprobador (`.gitleaksignore`): no es mío; no lo toqué.

## Criterios → test que lo cubre (sin cambios desde la vuelta 1)
RF-58: C1–C7, C9–C17, C29 → `capabase_core/test/matrices.test.ts` · C7 → `aislamiento.test.ts` · C8 → `solo-lectura.test.ts` · C15 → además `plantillas.test.ts` · C18–C23 → `capa_estructura_sass/src/rutas/matrices.test.tsx` · C24, C26, C27 → `capausuario_nicho_juridico/tests/matrices.test.ts` · C25 → `tests/flujo-escritura.test.ts` · C28 → los dos `grep -c` de la spec · C30 → `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'` vacío.
RF-61: C1–C9 → `capabase_core/test/mantenedores-filas.test.ts` · C10–C15, C22 → `tests/mantenedores-completos.test.ts` · C16–C18 → `lib/catalog-fields.test.ts` · C19–C21 y el grep de C22 → comandos de la spec (C20 hoy: `tableColumns` 2 · `parseRefs` 3 · `CatalogRowsField` 2 · `"date"` 2 · `TabsList className=.*flex-wrap` 1 · `<Table` en `catalog-rows-field.tsx` 0).

Comandos corridos en esta vuelta (cada uno desde su paquete), todos en verde:
- `capabase_core`: `pnpm exec vitest run test/matrices.test.ts test/mantenedores-filas.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts test/plantillas.test.ts` → 56/56; suite completa → 84 archivos, 1018/1018.
- `capa_estructura_sass`: `pnpm exec vitest run src/rutas/matrices.test.tsx` → 7/7; suite completa → 53 archivos, 289/289.
- `capausuario_nicho_juridico`: `pnpm exec vitest run tests/matrices.test.ts tests/mantenedores-completos.test.ts tests/flujo-escritura.test.ts lib/catalog-fields.test.ts` → 14/14; suite completa → 17 archivos, 45/45.
- `pnpm typecheck` (4 paquetes) y `pnpm lint` → limpios.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/65/01-spec.md` → «SIN PLANTILLAS», exit 0.

## Desvíos
- **Formulario de subida durante la carga o con error:** ahora no se muestra hasta que las dos cargas terminen bien (antes se veía con los selectores vacíos y un segundo mensaje de error). Con error, el admin ve solo `ListaError` con «Reintentar». Lo pide el pendiente 6 («tratar las dos cargas como una para la vista»); los tests C20–C21 esperan el formulario con `findBy…` y siguen verdes.
- **Prueba propia de S4 no commiteada:** una prueba nueva en `capabase_core/test/` sería un archivo fuera de la §4 (CE1 FALLA) y los tests del candado no se tocan; la dejé como prueba de descarte fuera del repo (ver pendiente 2). Si el aprobador quiere el caso en la suite, va como nota para la spec (§4) o para el probador.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
