VEREDICTO: PASA

# Auditoría ciega · tarea 46 · vuelta 1

- **Rama:** `fabrica/46-tope-tamano-rutas-internet` · **commit auditado:** `55bf12c646df78943e32627baf83e694eb7508d0` · **base:** `origin/dev` (fetch el 2026-12-29 17:22 UTC)
- **Leído:** `01-spec.md`, `.claude/skills/fabrica/referencia.md`, las 4 skills de proyecto, `docs/brain/reglas/capa-servidor.md` (RO-110, RO-118), el código de `capabase_core/src/api/handler.ts` y `capabase_core/test/topes-cuerpo.test.ts`. Nada de `02`–`07`, `contexto.md`, `00-recepcion.md`, `issue.md` ni `estado.json`.
- **Carril (alcance.mjs):** `sin-ui`. Todo lo del gate que aplica lo medí yo (abajo); `build` no corresponde: el diff no toca páginas ni configuración.

## Criterios del cambio

| Criterio | Resultado | Evidencia |
|---|---|---|
| C1 · con `content-length: 1114113` matrices, intake y cierre responden 413 sin leer el cuerpo | OK | `capabase_core/test/topes-cuerpo.test.ts:270-285`: las tres rutas (`POST templates/t/matrices`, `POST templates/con-intake/intake`, `POST jobs/<id>/closing/files`, `:90-94`), cookie de Ana, `content-length: String(SOBRE_EL_TOPE)` con `SOBRE_EL_TOPE = 1_048_576 + 64*1024 + 1` (`:16`, = 1 114 113); espera `status: 413`, `cuerpo: GRANDE` (`'{"error":"Supera el máximo de 1 MB por archivo"}'`, `:18`), `leyo: false` (`req.bodyUsed`), `guardar` (spy de `app.storage.put`, `:96`) sin llamadas y `archivosDelTrabajo()` (`GET jobs/<id>` → `files`, `:78`) igual a `[]`. Nombre del caso exacto al de la spec. Corrido: pasa (abajo). |
| C2 · sin `content-length`, 64 trozos de 65 536 bytes, corte antes de 24 trozos | OK | `:287-299`: `porTrozos(multipartGrande(r.campo))` (`:107-133`: 64 × `TROZO = 65_536`, multipart bien formado con un archivo en el campo), sin `content-length`, `sinLeerEntero: entregados.n <= 24`; espera 413 + `GRANDE`, `guardar` sin llamadas, `files: []`. Pasa. |
| C3 · el handler no lee el cuerpo sin tope; el buscador no es vacío ni confunde el comentario | OK | `:301-313`. (a) `directas(codigo)` → `[]` con patrón `/\breq\s*\??\.\s*(?:formData\|text\|arrayBuffer\|blob)\s*\(/g` (`:256`). (b) `formData(codigo).map(dentro)` → `[true]`: una sola `.formData(` y dentro de `formularioDe` (`:257`, `tramoDe` `:243-248`). (c) `cuerpoCrudo` (`req.body`) con `length > 0` y ninguno fuera de `bytesConTope` (`:258`, `:309-310`). Auto-prueba: `"const f = await req.formData();"` → 1 hallazgo; `` "// como `req.text()`" `` → 0 (`:303-304`). **Contrastado por mí** con el mismo regex fuera del test: `req.text(`, `req?.arrayBuffer(`, `req . blob (` → detectados; `/* req.text() */` → 0; en `handler.ts` real `req.text(` pasa de 1 (comentario `:181`) a 0 tras quitar comentarios. |
| C4 · 7 lectores de archivo + 2 de aviso, 8 rutas probadas, mensaje de falla que pide sumar la ruta | OK | `:315-329`: `archivos` = `await formularioConTope(req, app.maxFileBytes)` + `await cuerpoDeArchivo(req, app.maxFileBytes)` → `toBe(7)` (`:319`); `avisos` = `await textoNotificacion(req\b` → `toBe(2)`; mensaje `aviso` = «Se agregó o se quitó una ruta que recibe un archivo o un aviso en handler.ts: súmala a la prueba de tope (o quítala de ella) y ajusta este conteo» (`:321`) en ambos `expect`; `[...w.rutas, ...w.rutasNuevas]` con `Set.size === 8` y `length === 8`. **Contrastado por mí en el handler sin comentarios:** `formularioConTope(req, app.maxFileBytes)` = 6 (`handler.ts:505,608,623,652,694,707`) + `cuerpoDeArchivo(req, app.maxFileBytes)` = 1 (`:835`) = 7; `textoNotificacion(req` = 2 (`:474,485`). |

Comando de la spec, corrido por mí:
`pnpm --filter @capabase/core exec vitest run test/topes-cuerpo.test.ts -t "#46"` → `Test Files 1 passed · Tests 4 passed | 6 skipped (10)` (los 6 saltados son los de #63, fuera del filtro).

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 46`, salida literal)

```
CE1 OK · 22 archivos, todos en la spec o en .fabrica/tareas/46/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

CE4 no aplica (no toca `plantillas/produccion/**`). El aviso `[tamano]` de CE3 es de `.claude/agents/revisor-ux.md`, que **no cambia en este diff** (`git diff origin/dev...HEAD -- .claude/agents/revisor-ux.md` vacío): viene de `dev`, no es de esta tarea; va a la captura como observación.

## Alcance

`git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → **un solo archivo**: `capabase_core/test/topes-cuerpo.test.ts` (+110 −2).

| Archivo | Dentro / fuera | Por qué |
|---|---|---|
| `capabase_core/test/topes-cuerpo.test.ts` | dentro | único de §4. Lo que cambia: el pack suma la plantilla `con-intake` con `intake` (`:35`), `mundo()` devuelve `rutasNuevas` (`:89-97`) sin tocar las cinco `rutas` de #63 (`:81-87`), y el `describe` «#46 · …» (`:269-330`). |

Alcance NO comprobado: `capabase_core/src/**`, `docs/brain/**`, `docs/_md/**` (la Spec), `.claude/**`, `.github/**`, `scripts/**` sin cambios (`git diff --stat` vacío). Los casos C1–C7 de #63 (`:146-232`) y su comentario de cabecera (`:1-5`) intactos. Sin dependencia nueva ni ayudante nuevo en `test/ayudantes/`.

## Reglas duras

- **reglas-proyecto:** sin cambio en el núcleo (`src/`), así que no hay prueba exigible nueva más allá de la propia; datos inventados (`ana@prueba.test`, «Empresa Prueba A», `203.0.113.7`), nada de `idea_base/` (RO-86); sin texto de pantalla, modelos ni proveedores; el texto del 413 es el canónico de `textoTope` del núcleo, no inventado. Spec (`docs/_md/**`) intacta (R4).
- **plataforma-datos:** no toca estados de cuenta; el mundo usa `MemoryStore` + `LocalStorage` en carpeta temporal borrada en `afterEach` (`:140-144`).
- **stack-app / seguridad:** sin `.env*`, sin secretos (CE2), sin red; secreto de la app el fijo de prueba `"s"` ya presente en `dev`.
- **RO-110 / RO-118:** `matrices` e `intake` exigen rol antes del tope (`handler.ts:607-608`, `:622-623`). Ver observación O1 sobre `closing/files`.

## Comandos que corrí (nube, `node_modules` presentes, FA-138)

| Comando | Resultado |
|---|---|
| `pnpm --filter @capabase/core exec vitest run test/topes-cuerpo.test.ts -t "#46"` | 4 passed, 0 failed |
| `pnpm typecheck` | exit 0; `tsc --noEmit` Done en los 4 paquetes |
| `TZ=UTC pnpm test` | exit 0 · `capabase_core` 123 files / 1466 tests passed · `capa_estructura_sass` 64/336 · `capausuario_nicho_generico` 6/14 · `capausuario_nicho_juridico` 43/172 |
| `pnpm lint` | exit 0; 7 warnings previos en `capausuario_nicho_juridico` (variables `_p`, `_s`, `_d`, `_m` sin uso), ninguno en archivos de este diff |
| `node scripts/fabrica/alcance.mjs verificar 46` | CUMPLE (salida arriba) |
| `pnpm build` | no corrido: el diff no toca páginas ni configuración (solo un test del núcleo) |

## FAIL

Ninguno.

## Observaciones (no son FAIL de esta tarea; para `<responsable>`)

- **O1 · `POST jobs/:id/closing/files` lee el cuerpo antes del rol.** `handler.ts:693-694` llama `formularioConTope` de inmediato y el `requireRole(s, "editor")` queda dentro de `addClosingFiles` (`capabase_core/src/engine/capabase.ts:3116-3118`), después de leer hasta 1 MB. RO-118 pide rol antes del tope, como hacen `matrices` (`:607`) e `intake` (`:622`). La sesión sí va antes (ruta `emp(...)` en `rutas.ts:155`). La spec lo deja fuera (Alcance NO: no cambiar `handler.ts`) y S4 lo da por sabido; es deuda de riesgo alto (`src/api/**`) para una tarea aparte. C1/C2 lo prueban con Ana (admin), así que no lo exponen.
- **O2 · `brain:check` avisa `[tamano]` en `.claude/agents/revisor-ux.md` (61/60)** ya en `dev`; no es de esta rama.
- **O3 · El guardia de C4 cuenta solo la forma literal `formularioConTope(req, app.maxFileBytes)`.** Una ruta futura que pase otro tope (`formularioConTope(req, OTRO)`) seguiría acotada (no viola RO-110) pero no movería el conteo; la cubre C3 si lee directo. Es lo que la spec pidió; lo anoto para quien amplíe la prueba.
