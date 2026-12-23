# Construcción · tarea 65 · bloque 1/9 (RF-58, RF-61) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | RF-58: `OutputTemplate.matrixBy` y `derivedTags`, tipos `Matrix`/`MatrixStatus`, `GeneratedOutput.matrix`, `Job.sample`, `matrixBy` en `PackInfo.templates`. RF-61: `CatalogFieldDef` (`refs` con `ref`, `rows` con `columns`) en `CatalogDef.fields`, `fromCatalog.readIfMissing`, `Job.selectionRows`. Los `FieldDef` de las operaciones no cambian |
| capabase_core/src/plantillas/matrices.ts | A | RF-58: clase `Matrices` (subir, listar, cambiar estado, elegir la vigente, borrar de la empresa), `etiquetasDeWord` (mismo 400 que la plantilla propia) y `faltanYSobran` (regla S4 con `derivedTags`). Colección `matrices` solo por `paraEmpresa`; archivos en `orgs/<empresa>/matrices/` |
| capabase_core/src/engine/capabase.ts | M | RF-58: `listMatrices`, `uploadMatrix`, `setMatrixStatus`, `exigirAdminDeMatrices`; `generateOne` usa `matrixDocx` (vigente de mutuaria+proyecto → de mutuaria sola → modelo solo con `sample` → error literal) y guarda `matrix`; `packInfo` expone `matrixBy`; `deleteOrg` borra `matrices`; `createJob` acepta `opciones.sample` (solo desde el servidor). RF-61: `cleanCatalogData` (ahora async) con `refs`/`rows`; `createJob` valida y guarda `selectionRows`; la fila elegida entra a la copia como `"<campo>.<columna>"`; lectura de respaldo con `readIfMissing` |
| capabase_core/src/engine/values.ts | M | RF-61: `listFrom`, `refsFrom`, `rowsFrom` (puros; filas sin el corte de 300 del texto) |
| capabase_core/src/bienvenida/muestra.ts | M | RF-58 · S7: el trabajo de muestra se crea con `{ sample: true }` |
| capabase_core/src/api/rutas.ts | M | RF-58: `GET`/`POST templates/:id/matrices`, `PATCH templates/:id/matrices/:matriz` (con sesión) |
| capabase_core/src/api/handler.ts | M | RF-58: los tres casos; en `POST` y `PATCH`, cuenta activa y rol admin antes de leer el cuerpo; la subida con `formularioConTope` (RO-110 · RO-118) |
| capabase_core/src/client.ts | M | RF-58: `listMatrices`, `uploadMatrix`, `setMatrixStatus`. RF-61: `createJob` con `selectionRows` |
| capabase_core/README.md | M | RF-61 (C21): `refs`, `rows`, `readIfMissing`, `selectionRows`; además una línea de `matrixBy`/`derivedTags` y la ruta en la lista de la API |
| capabase_core/docs/CONTRATO-UI.md | M | RF-58 (C28): fila de las rutas y métodos del SDK |
| capabase_core/docs/PRIVACIDAD.md | M | RF-58 (C28): fila de la colección `matrices` y su archivo |
| capa_estructura_sass/src/rutas/matrices.tsx | A | RF-58: panel genérico (tarjetas, subir con Regla D, cambiar estado por tarjeta, error de carga separado del vacío), con primitivas propias (`Select`, `Badge`, `Input`, `BotonAccion`, `MensajeError`, `useCarga`, `useAccion`) |
| capausuario_nicho_juridico/lib/pack.ts | M | RF-58: `escritura` con `matrixBy` y `ESCRITURA_DERIVED_TAGS` (S11). RF-61: mantenedores `bancos-alzantes` y `apoderados`; `proyectos` suma `mutuarias` (refs), `vendedor`, `vendedorRut`, `unidades` (rows); `vendedor.nombre`, `vendedor.rut`, `inmueble.unidad`, `inmueble.direccion`, `inmueble.rol` con `fromCatalog` + `readIfMissing` y sus alias |
| capausuario_nicho_juridico/lib/catalog-fields.ts | A | RF-61: `parseRows`, `parseRefs`, `tableColumns`, `rowChoices` |
| capausuario_nicho_juridico/components/app/catalog-rows-field.tsx | A | RF-61: `CatalogRowsField`, filas apiladas sin tabla, agregar y quitar |
| capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx | M | RF-61: pestañas con `flex-wrap`; columnas con `tableColumns`; editores de `refs` (casillas, `RefsField`), `rows` (`CatalogRowsField`) y `date` |
| capausuario_nicho_juridico/app/(app)/operaciones/nueva/page.tsx | M | RF-61: selector «Unidad» opcional con `rowChoices`; cambiar de proyecto lo limpia; envía `selectionRows` |
| capausuario_nicho_juridico/app/(app)/plantillas/page.tsx | M | RF-58: monta el panel en la tarjeta de cada plantilla con `matrixBy`; a esa tarjeta le quita «Subir mi matriz (.docx)» y «Restaurar la base»; deja «Descargar Word …» (`templateDocxUrl(`) |

No toqué ningún archivo del candado ni del nicho genérico.

## Criterios → test que lo cubre
Comandos (cada uno desde su paquete), todos en verde:
- `capabase_core`: `pnpm exec vitest run test/matrices.test.ts test/mantenedores-filas.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts` → 55/55; suite completa del núcleo `pnpm exec vitest run` → 84 archivos, 1018/1018.
- `capa_estructura_sass`: `pnpm exec vitest run src/rutas/matrices.test.tsx` → 7/7; suite completa → 53 archivos, 289/289 (incluye `paquete.test.ts`).
- `capausuario_nicho_juridico`: `pnpm exec vitest run tests/matrices.test.ts tests/mantenedores-completos.test.ts tests/flujo-escritura.test.ts lib/catalog-fields.test.ts` → verdes; suite completa → 17 archivos, 45/45.
- `pnpm typecheck` (los 4 paquetes) y `pnpm lint` → limpios; `pnpm brain:check` → exit 0 (solo avisos de tamaño de agentes que ya existían).

RF-58
- C1–C7, C9–C17, C29 → `capabase_core/test/matrices.test.ts` (casos homónimos).
- C7 (aislamiento) → `capabase_core/test/aislamiento.test.ts` «C1», «C4», «C6», «C7 · la matriz de A está sembrada…», «C7 · ningún listado de B…», «C8», «C10» (FileStore y PostgresStore).
- C8 → `capabase_core/test/solo-lectura.test.ts` «C1 · C8 · cuenta suspendida…» (26 rutas).
- C15 → además `plantillas.test.ts` sin tocar, verde en la suite completa.
- C18–C23 → `capa_estructura_sass/src/rutas/matrices.test.tsx`.
- C24, C26, C27 → `capausuario_nicho_juridico/tests/matrices.test.ts`.
- C25 → `capausuario_nicho_juridico/tests/flujo-escritura.test.ts` «C25 · …».
- C28 → `grep -c "templates/:id/matrices" capabase_core/docs/CONTRATO-UI.md` = 1 · `grep -c "colección \`matrices\`" capabase_core/docs/PRIVACIDAD.md` = 1.
- C30 → `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'` vacío (y sin cambios sin commitear en esa carpeta).

RF-61
- C1–C9 → `capabase_core/test/mantenedores-filas.test.ts`.
- C10–C15, C22 → `capausuario_nicho_juridico/tests/mantenedores-completos.test.ts`.
- C15 (comandos) → `git diff origin/dev --stat -- …/tests/informe-final.test.ts` vacío; en `git diff origin/dev -U0 -- …/tests/flujo-escritura.test.ts`, 0 líneas `-` con `expect(` (el cambio de esa prueba es del probador, RF-58 · C25).
- C16–C18 → `capausuario_nicho_juridico/lib/catalog-fields.test.ts`.
- C19 → `rowChoices` 2 · `selectionRows` 3 en `nueva/page.tsx`.
- C20 → en `mantenedores/page.tsx`: `tableColumns` 2 · `parseRefs` 3 · `CatalogRowsField` 2 · `"date"` 2 · `TabsList className=.*flex-wrap` 1; `<Table` en `catalog-rows-field.tsx` 0.
- C21 → `readIfMissing` 1 · `selectionRows` 2 en `capabase_core/README.md`.
- C22 (comando) → `bancos-alzantes|apoderados` en `nueva/page.tsx` 0.

Otros: `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/65/01-spec.md` → «SIN PLANTILLAS», exit 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **Textos que la spec no fija** (los mínimos, siguiendo patrones que ya existen; revisarlos en UX): en el selector de unidad, la opción «Sin unidad» (patrón «Sin <opcional en minúscula>» de S8) para poder volver a no elegir ninguna; en el editor de filas, «Agregar unidad» (S7, con el rótulo de la primera columna) y «Quitar» (con `aria-label` «Quitar unidad <valor>»); la carga del panel anuncia «Cargando…» al lector de pantalla; las casillas de `refs` sin ítems muestran «Sin dato» (texto que ya usa la tabla). Bitácora de la empresa: «matriz subida» y «matriz: estado» (S9, patrón de «plantilla Word subida»).
- **Plantilla sin `matrixBy` en las rutas de matrices:** responde 404 «La plantilla no existe» (mensaje que el núcleo ya usa) en vez de inventar uno nuevo.
- **`npm`/dependencias:** ninguna nueva. Corrí `pnpm install --frozen-lockfile` (FA-138) porque faltaba `@sentry/nextjs` en el contenedor; el lockfile no cambió.

## Notas fuera de alcance (FA-128, no aplicadas)
- La tarjeta de `escritura` en Plantillas sigue mostrando la insignia «Tu plantilla» / «Plantilla base»: con `matrixBy` esa plantilla propia ya no se usa para generar. La spec no pide cambiar la insignia; conviene que UX decida si se oculta o cambia (otro bloque o tarea).
- Como el `.docx` de cada matriz vive en la carpeta de la empresa (spec §6), `GET org/export` lo incluye en `archivos/matrices/` con los demás archivos de la empresa (comportamiento de siempre del recorrido del almacenamiento; no agregué ninguna exportación propia de matrices, que la spec deja en NO).
- Desde este cambio, en `dev` una operación jurídica que no es la muestra no genera sin una matriz vigente (riesgo de flujo ya escrito en la spec §6).
- Para el bloque 2: `ESCRITURA_DERIVED_TAGS` en `capausuario_nicho_juridico/lib/pack.ts` es donde se suman `comprador.cedulaTexto` (← `comprador.tipoCedula`) y las `comprador2.*` (spec RF-58 §6).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
