# Pruebas en rojo · tarea 65 · bloque 1/9 (RF-58, RF-61)

## Criterio → test

Archivos: `M` = `capabase_core/test/matrices.test.ts` · `F` = `capabase_core/test/mantenedores-filas.test.ts` ·
`P` = `capa_estructura_sass/src/rutas/matrices.test.tsx` · `J` = `capausuario_nicho_juridico/tests/matrices.test.ts` ·
`MC` = `capausuario_nicho_juridico/tests/mantenedores-completos.test.ts` · `CF` = `capausuario_nicho_juridico/lib/catalog-fields.test.ts`.

### RF-58
| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1–C6 | M | «C1 · …» a «C6 · …» | `{"error":"Ruta no encontrada"}: expected 404 to be 201` |
| C7 | M | «C7 · lo ajeno es 404» | `expected 404 to be 201` |
| C7 | `capabase_core/test/aislamiento.test.ts` | «C1», «C4», «C7 · la matriz de A está sembrada…», «C7 · ningún listado de B…» (los dos stores) | `GET templates/:id/matrices: expected undefined to be true` · `expected 'mtz_sin_sembrar' not to be…` |
| C8 | `capabase_core/test/solo-lectura.test.ts` | «C1 · C8 · cuenta suspendida…» (26 rutas) | `expected [ …(24) ] to deeply equal [ …(26) ]` |
| C9–C12, C16 | M | «C9 · …» a «C12 · …», «C16 · …» | `expected 404 to be 201` |
| C13 | M | «C13 · el modelo de ejemplo sirve solo para la muestra» | `expected undefined to deeply equal { id: 'ejemplo', … }` |
| C14 | M | «C14 · la marca de muestra no se pone desde la petición» | `expected 'generada' to be 'error_generacion'` |
| C15 | M | «C15 · sin matrixBy nada cambia» | pasa hoy: guarda de regresión (el criterio pide que nada cambie) |
| C17 | M | «C17 · packInfo y SDK» | `expected undefined to deeply equal { catalog: 'emisores', … }` |
| C18–C23 | P | «C18 · …» a «C23 · …» (C22 son dos casos) | `Cannot find module './matrices'` (la spec lo crea) |
| C24, C26 | J | «C24 · …», «C26 · …» | `expected undefined to deeply equal { catalog: 'mutuarias', … }` · `to contain '@capabase/estructura/rutas/matrices'` |
| C25 | `capausuario_nicho_juridico/tests/flujo-escritura.test.ts` | «C25 · sin matriz vigente no genera y con la matriz de la mutuaria sí» | `expected 'generada' to be 'error_generacion'` |
| C27 | J | «C27 · la plantilla de ejemplo no da faltantes…» | `{"error":"Ruta no encontrada"}: expected 404 to be 201` |
| C29 | M | «C29 · sin términos del rubro en lo común» | `plantillas/matrices.ts: expected false to be true` |

### RF-61
| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1, C3 | F | «C1 · …», «C3 · …» | `expected 'cat_…,cat_…' to be '["cat_…'` · `'[object Object],[object Object]'` |
| C2, C4 | F | «C2 · …», «C4 · …» | `promise resolved … instead of rejecting` |
| C5 | F | «C5 · cambiar filas versiona como hoy» | `expected [ 'Sitio: Sitio Uno (v2)' ] to deeply equal [ …campos: Filas ]` |
| C6–C9 | F | «C6 · …» a «C9 · …» | `expected undefined to deeply equal { 'sitios.filas': 'A-1' }`; C7–C9 por los datos que hoy no llegan |
| C10, C22 | MC | «C10 · …», «C22 · …» | `expected [ 'mutuarias', 'proyectos' ] to deeply equal [ …(4) ]` |
| C11, C12 | MC | «C11 · …», «C12 · …» | `El mantenedor no existe` |
| C13–C15 | MC | «C13 · …» a «C15 · …» | `expected undefined to be '["cat_…"]'` · `vendedor.nombre: expected … to match object` |
| C16–C18 | CF | «C16 · …» a «C18 · …» | `Cannot find module './catalog-fields'` (la spec lo crea) |

## Comandos corridos (cada uno desde su paquete)
- `capabase_core`: `pnpm exec vitest run test/matrices.test.ts test/mantenedores-filas.test.ts test/aislamiento.test.ts test/solo-lectura.test.ts`
  → 21 pasados · 34 fallidos (55).
- `capa_estructura_sass`: `pnpm exec vitest run src/rutas/matrices.test.tsx` → el archivo no carga (0 casos): falta `./matrices`.
- `capausuario_nicho_juridico`: `pnpm exec vitest run tests/matrices.test.ts tests/mantenedores-completos.test.ts tests/flujo-escritura.test.ts lib/catalog-fields.test.ts`
  → 0 pasados · 11 fallidos; `lib/catalog-fields.test.ts` no carga (falta el módulo).
- `pnpm typecheck` por paquete: en mis archivos solo hay errores por lo que aún no existe (`matrixBy`, `derivedTags`,
  `matrix`, `selectionRows`, `readIfMissing`, `refs`, `rows`, `ref`, `columns`, los tres métodos del SDK y los dos
  módulos). El nicho jurídico además marca `Cannot find module '@sentry/nextjs'` en archivos de la app que no toqué:
  la dependencia no está instalada en este contenedor (FA-138).

## Criterios sin test
- RF-58 · C28 · los dos `grep -c` de la spec sobre `CONTRATO-UI.md` y `PRIVACIDAD.md` · es documentación.
- RF-58 · C30 · `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'` · mide el diff.
- RF-61 · C15 (segunda parte) · los dos `git diff` de la spec · miden el diff.
- RF-61 · C19, C20, C21 y el `grep` de C22 · los comandos de la spec · el nicho no tiene entorno de pantallas.

## Lo que las pruebas fijan y la spec no dice literal
- `GET …/matrices` responde una lista; `PATCH` responde 200; en solo lectura el 402 sale antes de mirar la plantilla o la matriz.
- Panel: carga los ítems con `api.listCatalog`; cada matriz es un `li` con un solo botón para el admin; la subida es un
  `<form>`; los selectores (nativos o de las primitivas) se llaman «Emisor» y «Lugar».
- `lib/catalog-fields.ts`: `rowChoices(def, item)` recibe el `CatalogItem`; `tableColumns` puede devolver claves o campos.
- `CatalogDef.fields` debe tipar `type: "refs" | "rows"`, `ref` y `columns`.
- RF-58 · C27 y C25 suben la matriz por la ruta HTTP y no con `app.uploadMatrix`: la spec no fija su firma.
- `aislamiento.test.ts` suma una plantilla `con-matriz` a su pack y siembra una matriz de A.

## Candado (el constructor no puede editarlos)
- capabase_core/test/matrices.test.ts
- capabase_core/test/mantenedores-filas.test.ts
- capabase_core/test/aislamiento.test.ts
- capabase_core/test/solo-lectura.test.ts
- capa_estructura_sass/src/rutas/matrices.test.tsx
- capausuario_nicho_juridico/tests/matrices.test.ts
- capausuario_nicho_juridico/tests/mantenedores-completos.test.ts
- capausuario_nicho_juridico/tests/flujo-escritura.test.ts
- capausuario_nicho_juridico/lib/catalog-fields.test.ts
