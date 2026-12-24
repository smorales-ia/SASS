VEREDICTO: FALLA

INTEGRACIÓN: FALLA

# Auditoría ciega · tarea 65 · modo tanda (9 bloques) · vuelta 1

Auditor ciego (etapa 8, DF-007 · DF-041 · DF-043). Leí solo las 12 specs (`01-spec-RF-*.md`, `01-spec-INT-1.md`), el brain por su índice y las skills de proyecto. No leí informes 02–07, `estado.json`, `issue.md` ni `contexto.md`. Commit auditado: `f8459c471eb8433470b8ebb89743f5ff5e948ce8` (rama `fabrica/65-cierre-3-escritura-matrices`), diff contra `origin/dev` (merge-base `6f903a49`), medido el 2026-12-24.

**Por qué FALLA las dos líneas:** todos los Cn de las 12 specs están OK y las cuatro clases de integración pasan medidas por mí; el gate completo está verde. Lo único rojo es el **alcance (CE1)**: el diff trae dos archivos que ninguna tabla «Archivos a tocar» de las 13 specs nombra (`.gitleaksignore` y `capabase_core/src/ai/heuristic.ts`). Por la regla b de mi definición («fuera de alcance = FAIL») y porque la tercera línea mira también el alcance, ambas van en FALLA. El arreglo es chico: o se quita el cambio o el responsable lo acepta a sabiendas (ver §FAIL).

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 65`, salida literal)

```
CE1 FALLA · archivos fuera de la tabla «Archivos a tocar» (de las 13 specs de la tanda): .gitleaksignore, capabase_core/src/ai/heuristic.ts
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: FALLA
```

CE4 no aplica: el diff no toca `plantillas/produccion/**` (la `.docx` del nicho no es copia de producción).

## Comandos del gate que corrí (cabeza de la tanda, una sola vez)

| Comando | Resultado |
|---|---|
| `TZ=UTC pnpm test` | **0** · core 92 archivos / 1104 tests · estructura 53 / 291 · genérico 6 / 14 · jurídico 27 / 108, todos en verde |
| `pnpm typecheck` | primera corrida **2** por `Cannot find module '@sentry/nextjs'` en el jurídico: dependencia declarada en `dev` y en la rama pero no instalada en el entorno (el diff no toca `package.json` ni lockfile). Tras `pnpm install --frozen-lockfile` (FA-138): **0** |
| `pnpm lint` | **0** (2 avisos `no-unused-vars` en `capausuario_nicho_juridico/lib/segundo-comprador.test.ts:292-293`, sin errores) |
| `pnpm build` | primera corrida **1** por la misma causa (`Module not found: '@sentry/nextjs'`); tras instalar, **0** (`capausuario_nicho_juridico build: Done`) |
| `pnpm test:hooks` | **0** · 1049 tests, 1022 pass, 27 skipped, 0 fail |
| `pnpm brain:check` | sin errores (solo avisos `[tamano]` en `.claude/agents/*.md`, preexistentes y fuera del diff) |
| `pnpm spec:check` | `✔ docs/brain/spec-mapa.md al día` · 126 archivos, 0 errores |

## Alcance (archivo del diff → dentro / fuera)

81 archivos en el diff (`git diff --stat origin/dev...HEAD -- . ':(exclude).fabrica'`). 79 están en la unión de las tablas §4 de las 12 specs (lo mide CE1). Fuera:

| Archivo | Spec que lo nombra | Qué cambia | Juicio |
|---|---|---|---|
| `.gitleaksignore` | ninguna | +2 líneas: huella de `.fabrica/tareas/65/01-spec-RF-59.md:126` (`generic-api-key`, un `showIf` sobre `comprador2.tiene`) · commit `871792e` | **FUERA** |
| `capabase_core/src/ai/heuristic.ts` | ninguna (RF-65 §3 NO lo nombra como intocable: «Cambiar `findField` (`heuristic.ts`)») | +1/−1: `aliasRegex` pasa a `export` con comentario; `findField` no cambia · commit `1e5d56a` (vuelta 2 del bloque 7). Lo importa `capabase_core/src/ingreso/propuesta.ts:16,94-119` (RF-66) | **FUERA** |

Intactos y comprobados: `docs/_md/**` (carpeta de la Spec), `.claude/**`, `.github/**`, `*.check.mjs`, `package.json`, `pnpm-lock.yaml`, `.env*`, `.data/`, `idea_base/`, `capausuario_nicho_generico/**` (RF-58 · C30, RF-66 · C24, INT-1 · C18: `git diff --stat … -- capausuario_nicho_generico` vacío).

## Reglas duras (parte «auditor» de las skills de proyecto)

| Regla | OK / FAIL | Evidencia |
|---|---|---|
| Sin `@base-ui/react` ni Next 16 (`stack-app`) | OK | grep en líneas agregadas: 0 |
| Secretos (`stack-app` §Doppler, CE2) | OK | CE2 OK; sin `.env*` en el diff |
| Colores fijos / anchos px en pantallas (`stack-app` §Móvil) | OK | RF-62 · C22, RF-63 · C25, RF-64 · C20, RF-65 · C15, RF-66 · C23: 0 coincidencias en todos |
| Plantilla fija: la IA solo lee (ADR-009); propuesta sin IA (RF-66 · P1) | OK | `rg 'gateway|\.chat\(' capabase_core/src/plantillas/matrices.ts capabase_core/src/ingreso/propuesta.ts` → 0 |
| Sin términos del rubro en lo común (ADR-045) | OK | INT-1 · C18: `rg -i 'mutuari|proyecto|comprador|escritura|notar[ií]a|vendedor|fiador|inmueble|\bode\b'` sobre los 5 módulos comunes → 0 |
| La interfaz no nombra modelos ni proveedores de IA | OK | grep en `.tsx` agregados: 0 |
| Estados de la cuenta solo en `plataforma/suscripciones.ts` (`plataforma-datos`) | OK | líneas agregadas en `cobro/**`, `cuenta.ts`, `engine/**` con `estado: "…"` o `suspendidaPor:` → 0; `cuenta.ts` solo lee (`puedeVolverAContratar`) |
| Rol y sesión en cada ruta nueva del handler (`reglas-proyecto` §revisor-seguridad, RO-118) | OK | las 6 rutas nuevas son `emp(…)` en `rutas.ts`; `requireRole(s, "admin")` en `uploadMatrix`/`setMatrixStatus`, `requireRole(s, "editor")` + `exigirCuentaActiva` en `setFileType`, `confirmFileIdentity`, `proposeFromFile`, `updateJob` (`capabase.ts:1266-1268`); matriz de aislamiento con caso por ruta y `matrices` en `POR_EMPRESA` (`aislamiento.test.ts:41,133-135`) |
| Montos sin `Number` | OK | `Number(` solo en `suscripciones.ts:25` (días de prueba, preexistente) y `provenance.ts:44` (fecha), no en montos |
| Mensajes literales, sin exclamaciones | OK | los literales de cada Cn se fijan en sus tests (verde); grep de `!` en literales agregados solo da `!` de TypeScript |
| Nada se envía sin persona (ADR-010, RN-11) | OK | RF-63 · C23: `api.*` de `insumos/page.tsx` son exactamente los 9 (sin envío); el correo es `mailto:` |
| Carpeta de la Spec intacta (R4) | OK | `docs/_md/` no está en el diff; `spec:check` verde |

**Observación (no FAIL, para el responsable):** `suscripciones.ts` agrega, en la rama de pago **manual** de `pagoConfirmado`, que si la pagada estaba cancelada en la pasarela se borran `cancelarAlFinal`, `suscripcionExterna` y `suscripcionExternaCancelada`; lo prueba un test que la spec no nombra («C16 · el pago manual del plan contratado tras la cancelación de la pasarela no hereda la cancelación», `cobro-cancelada-en-proveedor.test.ts:383`). RF-23 · S6 solo dice que se borra `cancelarAlFinal`. Es coherente con el objetivo y la skill `plataforma-datos` pide que una spec diga qué transición limpia cada marca: conviene anotarlo en la spec o en la bitácora.

## Criterios por RF (`<RF> · Cn → OK/FAIL → evidencia`)

Convención: «test ✓» = el test con ese título existe en el archivo que la spec nombra y la suite completa pasó (`TZ=UTC pnpm test`, código 0). Los comandos los corrí yo; copio la salida.

### Bloque 8 · RF-21 (Mercado Pago: contratar plan manual anula lo vivo)
| Criterio | OK/FAIL | Evidencia |
|---|---|---|
| RF-21 · C1–C7 | OK | `capabase_core/test/cobro-mercadopago.test.ts` › «#65 RF-21 · C1 …» a «… C7 · en pago_pendiente con la pagada cancelada …» test ✓ (los 7 títulos exactos) |
| RF-21 · C8 | OK | los 5 comandos imprimen `0`, `1`, `2`, `7`, `0` (esperado `0 1 2 7 0`) |
| RF-21 · C9 | OK | suite core y jurídico verde; typecheck 0; `grep -rl "No pudimos consultar al proveedor de cobro" capabase_core/src` → solo `capabase_core/src/cobro/morosidad.ts` |

### Bloque 8 · RF-23 (volver a contratar tras cancelación de la pasarela)
| Criterio | OK/FAIL | Evidencia |
|---|---|---|
| RF-23 · C1–C11 | OK | `capabase_core/test/cobro-cancelada-en-proveedor.test.ts` › «C1 · reanudar …» … «C11 · un pago de la suscripción cancelada reactiva …» test ✓ (11 títulos exactos) |
| RF-23 · C12 | OK | `grep -rl "fue cancelada en el proveedor de cobro" capabase_core/src \| wc -l` → `1` (`cobro/cambios.ts`) |
| RF-23 · C13, C14 | OK | `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` › «#65 RF-23 · C13 …», «#65 RF-23 · C14 …» test ✓; las viejas C11, C13, C18 siguen |
| RF-23 · C15 | OK | los cinco `pnpm` dentro de `pnpm test`/`pnpm typecheck`, código 0 |

### Bloque 1 · RF-58 (matrices por mutuaria y proyecto)
| Criterio | OK/FAIL | Evidencia |
|---|---|---|
| RF-58 · C1–C6, C9–C17, C29 | OK | `capabase_core/test/matrices.test.ts` test ✓ (títulos exactos C1–C7, C9–C17, C29) |
| RF-58 · C7 | OK | «C7 · lo ajeno es 404» ✓; `aislamiento.test.ts:41` `POR_EMPRESA` incluye `matrices`; `:133-135` un caso por ruta; suite verde |
| RF-58 · C8 | OK | `solo-lectura.test.ts:198-199` trae `POST`/`PATCH templates/:id/matrices…`; la cuenta final es 29 (24+2+1+1+1, INT-1 · C5); suite verde |
| RF-58 · C18–C23 | OK | `capa_estructura_sass/src/rutas/matrices.test.tsx` › C18, C19, C20, C21, C23 test ✓; C22 es `it.each` «C22 · cambiar el estado con progreso y error en la tarjeta ($accion)» (`:151-153`) |
| RF-58 · C24, C26, C27 | OK | `capausuario_nicho_juridico/tests/matrices.test.ts` test ✓; C26 además: `plantillas/page.tsx:5` importa `@capabase/estructura/rutas/matrices`, `:119,165` decide por `matrixBy`, `:170` `isAdmin`, `:188` `templateDocxUrl(` |
| RF-58 · C25 | OK | `tests/flujo-escritura.test.ts` › «C25 · sin matriz vigente no genera y con la matriz de la mutuaria sí» ✓; ningún `expect(` viejo quitado (INT-1 · C19 → `0`) |
| RF-58 · C28 | OK | `grep -c "templates/:id/matrices" CONTRATO-UI.md` → `1`; `grep -c 'colección \`matrices\`' PRIVACIDAD.md` → `1` |
| RF-58 · C30 | OK | `git diff --stat … -- capausuario_nicho_generico` vacío |

### Bloque 1 · RF-61 (mantenedores completos)
| Criterio | OK/FAIL | Evidencia |
|---|---|---|
| RF-61 · C1–C9 | OK | `capabase_core/test/mantenedores-filas.test.ts` test ✓ (9 títulos exactos) |
| RF-61 · C10–C15, C22 | OK | `capausuario_nicho_juridico/tests/mantenedores-completos.test.ts` test ✓; C15 comandos: stat de `informe-final.test.ts` vacío, `expect(` quitados en `flujo-escritura.test.ts` → ninguno; C22 comando `grep -cE "bancos-alzantes\|apoderados" nueva/page.tsx` → `0` |
| RF-61 · C16–C18 | OK | `capausuario_nicho_juridico/lib/catalog-fields.test.ts` test ✓ |
| RF-61 · C19 | OK | `rowChoices` → `2`, `selectionRows` → `3` en `nueva/page.tsx` |
| RF-61 · C20 | OK | en `mantenedores/page.tsx`: `tableColumns` 2, `parseRefs` 3, `CatalogRowsField` 2, `"date"` 2, `TabsList className=.*flex-wrap` 1; `<Table` en `catalog-rows-field.tsx` → `0` |
| RF-61 · C21 | OK | README: `readIfMissing` 1, `selectionRows` 2 |

### Bloque 2 · RF-59 (segundo comprador)
| Criterio | OK/FAIL | Evidencia |
|---|---|---|
| RF-59 · C1–C13, C15 | OK | `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` test ✓ (14 títulos exactos) |
| RF-59 · C14 | OK | `flujo-escritura` + `informe-final` dentro de la suite del jurídico, 27 archivos / 108 tests verdes |

### Bloque 2 · RF-60 (datos de las personas)
| Criterio | OK/FAIL | Evidencia |
|---|---|---|
| RF-60 · C1–C3, C5–C8, C10 | OK | `capausuario_nicho_juridico/tests/datos-personas.test.ts` test ✓ |
| RF-60 · C4 | OK | `grep -c "cédula nacional de identidad número {" construir-plantilla.mjs` → `2`; el `grep -cE` de las 4 etiquetas → `4` |
| RF-60 · C9 | OK | `capabase_core/test/rut-palabras.test.ts` › «C9 · RUT en palabras» ✓ |
| RF-60 · C11 | OK | `{comprador.cedulaTexto}` → 1, `{comprador.rut_palabras}` → 1 en `plantillas/page.tsx`; `README.md:50` «montos, fechas y RUT en palabras» |

### Bloque 3 · RF-63 (insumos completos)
| Criterio | OK/FAIL | Evidencia |
|---|---|---|
| RF-63 · C1–C10 | OK | `capabase_core/test/insumos.test.ts` test ✓ (10 títulos exactos) |
| RF-63 · C11 | OK | `solo-lectura.test.ts:181` fila `"PATCH jobs/:id/files/:archivo"`; la cuenta es 29 al cerrar la tanda (27 era la del bloque 3; INT-1 · C5 fija 29); `aislamiento` y `solo-lectura` verdes |
| RF-63 · C12 | OK | `archivos-servidos.test.ts` e `integracion-acceso-venta.test.ts` cambiados y en verde (suite core 0) |
| RF-63 · C13–C19 | OK | `capausuario_nicho_juridico/lib/insumos.test.ts` test ✓ (7 títulos exactos) |
| RF-63 · C20 | OK | `api.setFileType(` 1, `Guardando…` 1, `Tipo de documento de` 1; lector ve texto: `insumos/page.tsx:263` (`canEdit ? <FileTypeSelect…> : <span>`) |
| RF-63 · C21 | OK | `pasarSolaALaRevision(` 2, «Hay páginas que no pudimos leer» 1, «sube una copia legible…» 1, `textoPaginasSinLeer(` 2 |
| RF-63 · C22 | OK | «Insumos exigidos» 2, `insumosExigidos(` 1, `estadoInsumos(` 1, `listCatalog("mutuarias")` 1, «No pudimos cargar los insumos exigidos» 1; «Insumos esperados» → 0 |
| RF-63 · C23 | OK | los 6 patrones ≥ 1; `api.*` únicos = exactamente 9 (`cancel, fileUrl, folderListing, importFromFolder, listCatalog, process, removeFile, setFileType, uploadFileWithProgress`) |
| RF-63 · C24 | OK | `CAMPO_INSUMOS_EXIGIDOS` 2, `escribirInsumosExigidos(` 1, `leerInsumosExigidos(` 1 en `mantenedores/page.tsx` |
| RF-63 · C25 | OK | grep de px/colores en líneas agregadas → 0 |
| RF-63 · C26 | OK | `rg 'PATCH jobs/:id/files/:fileId.*setFileType.*editor.*Job' CONTRATO-UI.md` → 1 |
| RF-63 · C27 | OK | `flujo-escritura`, `informe-final` verdes en la suite |

### Bloque 4 · RF-64 (validaciones cruzadas)
| Criterio | OK/FAIL | Evidencia |
|---|---|---|
| RF-64 · C1–C12, C14, C21–C25 | OK | `capabase_core/test/cruces.test.ts` test ✓ (C4 partido en dos `it`, ambos «C4 · …») |
| RF-64 · C13 | OK | `aislamiento/casos-cruces.ts` existe; `aislamiento.test.ts` verde |
| RF-64 · C15, C16, C26 | OK | `capausuario_nicho_juridico/lib/pack-cruces.test.ts` test ✓ |
| RF-64 · C17, C18 | OK | `capausuario_nicho_juridico/lib/cruces.test.ts` test ✓ |
| RF-64 · C19 | OK | typecheck jurídico 0; en `cross-checks.tsx`: `TEXTOS_CRUCES.` 12, `valorParaGuardar` 2, `confirmFileIdentity` 1, `errorMessage` 3, `disabled=` 4; `CrossChecks` en `revision/page.tsx` 2 |
| RF-64 · C20 | OK | grep de colores/px en `cross-checks.tsx` y `revision/page.tsx` → 0 |
| RF-64 · C27 | OK | `solo-lectura.test.ts` verde; el diff del archivo agrega filas y cambia `toHaveLength(24)` → `(29)` (más el título «C1 · C8 · …» y un comentario) |

### Bloque 5 · RF-65 (origen y confianza por dato)
| Criterio | OK/FAIL | Evidencia |
|---|---|---|
| RF-65 · C1–C8, C16 | OK | `capabase_core/test/origen-confianza.test.ts` test ✓ (9 títulos exactos) |
| RF-65 · C9–C13 | OK | `capausuario_nicho_juridico/lib/nivel-lectura.test.ts` test ✓ |
| RF-65 · C14 | OK | typecheck 0; `field-row.tsx`: `nivelDe` 2, `TEXTOS_NIVEL` 2; `source-viewer.tsx`: `rangoDeCita` 2, `enlaceOriginal` 2, `esImagen` 2, `etiquetaPagina` 2, `textoImagen` 2, `<img` 1, `function findQuote` 0; `revision/page.tsx`: `ordenarPorNivel` 2, `page={` 1 |
| RF-65 · C15 | OK | grep de colores/px en los 3 archivos → 0 |
| RF-65 · C17 | OK | CONTRATO-UI: `` `page` `` 1, `` `level` `` 2, `` `level`.*bajo.*requiresConfirmation `` 1. El diff del archivo trae además las filas de RF-58, RF-62, RF-63, RF-64 y RF-66 (sus propios Cn); lo del paso 4 está |

### Bloque 6 · RF-62 (encontrar una operación)
| Criterio | OK/FAIL | Evidencia |
|---|---|---|
| RF-62 · C1–C13 | OK | `capabase_core/test/encontrar-operacion.test.ts` test ✓ (13 títulos exactos) |
| RF-62 · C14–C17 | OK | `capausuario_nicho_juridico/lib/lista-operaciones.test.ts` test ✓ |
| RF-62 · C18 | OK | los 10 patrones ≥ 1 en `operaciones/page.tsx`; `bancos-alzantes\|apoderados` → 0 |
| RF-62 · C19 | OK | `accionArchivo(` 2, `api.updateJob(` 1, `enCurso` 2, `archived` 2; el botón vive en `RowActions` (`:431-472`) dentro de `canEdit ? …` (`:466,472`) |
| RF-62 · C20 | OK | los 4 textos → 1 cada uno |
| RF-62 · C21 | OK | `filaOperacion(` en `inicio/page.tsx` → 1; `archived` → 0 |
| RF-62 · C22 | OK | grep de px/colores en líneas agregadas → 0 |
| RF-62 · C23 | OK | `GET jobs\?.*sel\..*archived` → 1; `PATCH.*archived` → 1 |
| RF-62 · C24 | OK | `core`, `s3-storage`, `aislamiento`, `para-empresa`, `flujo-escritura`, `informe-final` dentro de la suite verde |

### Bloque 7 · RF-66 (crear desde insumos y en lote)
| Criterio | OK/FAIL | Evidencia |
|---|---|---|
| RF-66 · C1–C6, C8–C10 | OK | `capabase_core/test/ingreso.test.ts` test ✓ |
| RF-66 · C7 | OK | `solo-lectura.test.ts` fila `"POST templates/:id/intake"` (diff) y `toHaveLength(29)`; verde |
| RF-66 · C11 | OK | `rg 'POST templates/:id/intake.*proposeFromFile.*editor.*IntakeProposal' CONTRATO-UI.md` → 1 |
| RF-66 · C12–C14 | OK | `capausuario_nicho_juridico/tests/crear-desde-insumos.test.ts` test ✓ |
| RF-66 · C15–C20 | OK | `capausuario_nicho_juridico/lib/lote.test.ts` test ✓ |
| RF-66 · C21 | OK | los 14 patrones ≥ 1 en `nueva/page.tsx` (`rowChoices(` 1, `selectionRows` 3 conservados) |
| RF-66 · C22 | OK | los 15 patrones ≥ 1 en `lote/page.tsx` |
| RF-66 · C23 | OK | `<Table` en `lote/page.tsx` → 0; `api.*` = `listCatalog`, `proposeFromFile` (subconjunto de los 4 permitidos; `createJob`/`uploadFiles` van por `crearLote` con `api` inyectado); px/colores → 0 |
| RF-66 · C24 | OK | stat del nicho genérico vacío |

### Bloque 9 · INT-1 (integración)
| Criterio | OK/FAIL | Evidencia |
|---|---|---|
| INT-1 · C1–C5 | OK | `capabase_core/test/integracion-escritura.test.ts` test ✓ (5 títulos exactos); C5 además `grep -c "toHaveLength(29)"` → 1, `grep -c '"POST jobs/:id/files/:archivo/confirm-identity"'` → 1 |
| INT-1 · C6 | OK | `cobro-mercadopago.test.ts` › «#65 INT-1 · C6 · con la suscripción cancelada en el proveedor, reanudar y contratar responden lo mismo en impago, en mora y activa» ✓ |
| INT-1 · C7–C16, C20 | OK | `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` test ✓ (11 títulos exactos) |
| INT-1 · C17 | OK | los 8 comandos con código 0 (test, typecheck ×4 dentro de `pnpm typecheck`, build; typecheck y build tras instalar dependencias, ver gate) |
| INT-1 · C18 | OK | `rg -i …` sobre los 5 módulos comunes → 0; stat del nicho genérico vacío |
| INT-1 · C19 | OK | `grep -cE '^-[^-].*expect\('` sobre el diff de `flujo-escritura.test.ts` → `0`; stat de `informe-final.test.ts` vacío |

## Integración (cuatro clases, medidas por mí sobre el diff completo)

INT-1 §3 asigna cada clase a al menos un Cn con `**Integración:**`: estados (C1–C3, C6, C7, C9, C10, C12, C13), permisos (C4, C5, C16), navegación (C15), documentos (C8, C11, C14, C20). Ninguna clase queda sin criterio.

| Clase | Criterio | OK / FAIL | Evidencia |
|---|---|---|---|
| navegación | INT-1 · C15 | OK | test ✓; `href` agregados: `/operaciones`, `/operaciones/lote`, `/operaciones/${id}/insumos`, `/mantenedores`, `correo.mailto`, `enlaceOriginal(…)`; `router.push("/operaciones")`; las 6 páginas destino existen (`test -f`); `lote/page.tsx` entra desde `nueva/page.tsx` («Crear varias en lote») |
| permisos | INT-1 · C4, C5, C16 | OK | tests ✓; `rutas.ts` +6 `emp(…)` (sesión de empresa); `requireRole` y `exigirCuentaActiva` en los 6 métodos nuevos del motor; `POR_EMPRESA` con `matrices`; cuenta de solo lectura 29; lector 403 / empresa B 404 / sin cookie 401 en C4 |
| estados | INT-1 · C6 (cobro) · C1–C3, C7, C9, C10, C12, C13 (operación) | OK | tests ✓; las transiciones de la cuenta siguen en `suscripciones.ts` (`pagoConfirmado`; `canceladaEnPasarela`/`puedeVolverAContratar` solo leen); `cuenta.ts` y `contratar.ts`/`cambios.ts` no escriben `estado`; el recorrido de punta a punta tiene su test (C7 «de la ODE a la escritura archivada», `job.audit` en orden) |
| documentos | INT-1 · C8, C11, C14, C20 | OK | tests ✓ con `MemoryStore`, `LocalStorage` temporal, `LocalGateway`, `fetch` simulado (`vi.stubGlobal`), `.docx` armado con `docx` y las muestras ficticias; ningún test nuevo apunta a `api.mercadopago.com` (la única mención, `cobro-mercadopago.test.ts:355`, es la constante por omisión, preexistente en `dev`); el correo de insumos es `mailto:` sin envío |

Las cuatro clases pasan. La línea `INTEGRACIÓN: FALLA` sale solo del alcance (CE1), que la definición del modo tanda incluye en esa línea.

## FAIL

- **Alcance · CE1** · `.gitleaksignore` fuera de toda tabla §4 · `node scripts/fabrica/alcance.mjs verificar 65` → `CE1 FALLA · … .gitleaksignore`; `git diff origin/dev...HEAD -- .gitleaksignore` (+2 líneas, commit `871792e`). Causa: una excepción de gitleaks para una línea de la spec RF-59 se metió en un archivo de configuración del repo que ninguna spec nombra. Qué hacer: el responsable decide si la acepta (es una huella de un `showIf`, no un secreto) o si la saca del PR y la lleva por su carril.
- **Alcance · CE1** · `capabase_core/src/ai/heuristic.ts` fuera de toda tabla §4 · `alcance.mjs verificar 65` → `CE1 FALLA · … capabase_core/src/ai/heuristic.ts`; diff: `function aliasRegex` → `export function aliasRegex` (+comentario), commit `1e5d56a` (bloque 7, vuelta 2); lo usa `capabase_core/src/ingreso/propuesta.ts:16`. Causa: RF-66 necesitó reutilizar el ayudante (FA-125 bien aplicada) pero su §4 no lista el archivo y RF-65 §3 NO lo marca intocable. Qué hacer: aceptar a sabiendas (cambio de una línea, `findField` intacto, suite verde) o copiar la fila a §4 de RF-66 en la próxima vuelta.

## Observaciones (no cambian el veredicto)
- `suscripciones.ts` limpia `suscripcionExterna` y `suscripcionExternaCancelada` en el pago manual de una pagada cancelada; la spec RF-23 · S6 solo nombra `cancelarAlFinal` (test extra «C16» en `cobro-cancelada-en-proveedor.test.ts:383`). Coherente con el objetivo; anotar en la spec o bitácora (`plataforma-datos`: cada marca dice qué la limpia).
- El entorno de la nube venía sin `@sentry/nextjs` instalado aunque `node_modules` existía: `test -d node_modules` no basta como señal de «dependencias al día» para typecheck y build; `pnpm install --frozen-lockfile` lo resolvió sin tocar el lockfile.
- Skills que ganan sobre `spec-factory` y las specs lo reportan: pruebas del núcleo en `capabase_core/test/` (no co-ubicadas); se cumple en las 12 specs.
