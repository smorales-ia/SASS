# Construcción · tarea 65 · bloque 3/9 (RF-63) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/readers/index.ts | M | `MOTIVO_CLAVE` y `MOTIVO_DANADO` exportados; `revisarApertura(data, nombre)` abre `.pdf` (unpdf: `PasswordException` → clave, otro error → dañado), `.docx`/`.xlsx` (firma `D0 CF 11 E0…` → clave; mammoth/exceljs que fallan → dañado); los demás formatos no se revisan (S2). `readPdf` devuelve `unreadablePages` (páginas con < 40 caracteres sin espacios), vacío si el PDF entero va a la lectura con visión (S4) |
| capabase_core/src/types.ts | M | `StoredFile.documentTypeManual?` y `StoredFile.unreadablePages?` (opcionales: lo guardado abre igual, C9) |
| capabase_core/src/engine/capabase.ts | M | `addFiles` rechaza con `revisarApertura` después del formato y el tope, sin guardar en fuentes ni en la carpeta de entrega; `setFileType` nuevo (cuenta activa → editor → trabajo (404 ajeno) → archivo 404 → 409 en proceso → 400 tipo inexistente → `patchJob` con «tipo de archivo corregido»); `readAll` guarda `unreadablePages` en la primera lectura; la clasificación de la IA no pisa un `documentTypeManual` (el clasificador local ya no pisaba un tipo puesto) |
| capabase_core/src/api/handler.ts | M | `PATCH jobs/:id/files/:archivo` con `body()` (JSON chico, como `PATCH jobs/:id/fields`) |
| capabase_core/src/api/rutas.ts | M | `emp("PATCH", "jobs/:id/files/:archivo")` (RO-118) |
| capabase_core/src/client.ts | M | `api.setFileType(id, fileId, documentType)` |
| capabase_core/docs/CONTRATO-UI.md | M | fila `PATCH jobs/:id/files/:fileId {documentType}` · `setFileType` · editor · `Job` |
| capausuario_nicho_juridico/lib/insumos.ts | A | `CAMPO_INSUMOS_EXIGIDOS`, `leerInsumosExigidos`, `escribirInsumosExigidos`, `insumosExigidos`, `estadoInsumos` (reusa `docTypeOf` de `lib/documents.ts`), `correoInsumosFaltantes`, `textoPaginasSinLeer`, `pasarSolaALaRevision` |
| capausuario_nicho_juridico/lib/pack.ts | M | último campo de `mutuarias`: `insumosExigidos` («Insumos exigidos», text, hint «Si no marcas ninguno, se exige la ODE.») |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/insumos/page.tsx | M | no pasa sola a la revisión si `pasarSolaALaRevision` es falso; aviso «Hay páginas que no pudimos leer» con una línea por archivo; páginas sin leer bajo cada archivo; `FileTypeSelect` (Select con `aria-label` «Tipo de documento de {nombre}», deshabilitado y «Guardando…» en vuelo, vuelve al tipo anterior con error y `toast.error(errorMessage(e))`; el lector ve el texto); tarjeta «Insumos exigidos» con `api.listCatalog("mutuarias")`, `insumosExigidos`, `estadoInsumos`, resumen y grupos «Recibidos»/«Faltan», `ErrorState` «No pudimos cargar los insumos exigidos» con reintento; `PedirFaltantes` (diálogo, «Copiar el texto», «Abrir en mi correo» con `mailto`; sin llamadas a la API) |
| capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx | M | `InsumosExigidosField`: una `Checkbox` por tipo de `pack.documentTypes`, el hint debajo, guarda `escribirInsumosExigidos`; deshabilitadas en solo lectura |

## Criterios → test que lo cubre
- C1–C10 → `capabase_core/test/insumos.test.ts` (10/10 en verde con `pnpm exec vitest run test/insumos.test.ts …` en `capabase_core`).
- C11 → `aislamiento.test.ts` y `solo-lectura.test.ts` en verde (27 rutas; `rg` de la spec da una línea por patrón: 181 y 220).
- C12 → `archivos-servidos.test.ts` e `integracion-acceso-venta.test.ts` en verde (64/64 junto con los anteriores).
- C13–C19 → `capausuario_nicho_juridico/lib/insumos.test.ts` (7/7 en verde).
- C20–C24 → los `rg` de la spec: al menos una línea por patrón en cada pantalla; «Insumos esperados» con 0 coincidencias; `api.*` de la pantalla de insumos = exactamente las 9 (las 7 de hoy + `api.listCatalog` + `api.setFileType`).
- C25 → el diff de las dos pantallas no trae `w-[Npx]`, `min-w-[Npx]` ni colores fuera del tema (solo `warning`, `success`, `muted`, del tema).
- C26 → `rg` da 1 línea (CONTRATO-UI.md:64).
- C27 → `pnpm test` completo en verde: núcleo 1029, estructura 289, genérico 14, jurídico 74 (incluye `flujo-escritura` e `informe-final`).
- `pnpm typecheck` sin errores; `pnpm --filter capausuario_nicho_juridico lint` 0 errores (2 avisos ya existentes en `segundo-comprador.test.ts`).
- `base-vigente.mjs revisar` → «SIN PLANTILLAS», salida 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno de alcance. Decisiones dentro de lo que la spec deja abierto:
  - «Copiar el texto» copia `Asunto: …` más el cuerpo, para que el asunto no se pierda al pegar.
  - El aviso de páginas sin leer se muestra mientras algún archivo tenga `unreadablePages` (no solo justo al terminar la lectura), así sigue visible si la persona vuelve a la pantalla.
  - Sin mutuarias cargadas aún, la tarjeta muestra `LoadingState` «Cargando los insumos exigidos…».
- Aviso del director: `node scripts/fabrica/alcance.mjs verificar 65` marca CE1 por `.gitleaksignore`, que viene del commit 871792e (excepción de gitleaks de la spec RF-59), no de este bloque.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
