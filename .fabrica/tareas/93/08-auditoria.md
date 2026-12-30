VEREDICTO: PASA

# Auditoría ciega · tarea 93 · vuelta 3

- **Rama:** `fabrica/93-escritura-textos-largos-persona` · **HEAD auditado:** `847fc5c` · **Base:** `origin/dev` (fetch 2026-12-30)
- **Leído:** `01-spec.md`, skills de proyecto, `.claude/skills/fabrica/referencia.md`, `factory.config.json`, `.fabrica/aprendizajes.schema.json`, el diff y el código tocado. Ningún otro informe de la carpeta.
- **Diff medido:** `git diff origin/dev...HEAD --stat -- . ':(exclude).fabrica'` → 13 archivos, 1038 inserciones, 59 borrados.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 93`)

```
CE1 OK · 52 archivos, todos en la spec o en .fabrica/tareas/93/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```

CE4 no aplica (no toca `rutas.plantillas_produccion`). El aviso `[tamano]` de CE3 es de un archivo de la fábrica que este diff no toca (`.claude/` no está en el diff): preexistente en `dev`, no es de esta tarea.

## Criterios del cambio

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `pnpm --filter @capabase/core test -- texto-largo personas-en-matriz --reporter=verbose` → `✓ … C1 · un longtext de 12.000 llega entero al documento`; `capabase_core/test/texto-largo.test.ts:120-137` mide 12.000 en `data.detalle`, en `job.fields.detalle.value` y «FIN-DETALLE» en el `md` |
| C2 | OK | `✓ … C2 · normalizeValue no corta un longtext ni un text`; `values.ts:45-47` (`default: return s`), `enum` sigue en `slice(0, 80)` (`values.ts:43`); test `:139-147` mide 30.001, 50.000, 301 y 80 |
| C3 | OK | `✓ … C3 · el mantenedor rechaza un longtext de más de 30.000 sin guardar`; `capabase.ts:1401-1403` (`overLength` → `HttpError(400, tooLongMessage)`), literal S1 en `values.ts:69-71`; test `:149-170` comprueba 400 ×2, ítem no creado, `version` y `detalle` intactos, 201/200 con 30.000 |
| C4 | OK | `✓ … C4 · el mantenedor rechaza un text de más de 300 sin guardar`; columnas `rows` en `values.ts:117-118` y `capabase.ts:1386-1387`; test `:172-194` (Nombre 301 → 400; Unidad 301 → 400; `data` y `version` iguales; 300 → 201/200) |
| C5 | OK | `✓ … C5 · la revisión rechaza un longtext de más de 30.000 sin guardar nada`; `capabase.ts:2973-2980` (el 400 sale antes de `patchJob`, nombra el primero en orden); test `:196-214` compara `fields.nombre`, `fields.notas` (incluye `history`) y `audit` antes/después |
| C6 | OK | `✓ … C6 · la revisión rechaza un text de más de 300 sin guardar nada`; test `:216-235` |
| C7 | OK | `✓ … C7 · un longtext leído que se pasa queda entero y por confirmar` y `✓ … C7 · un longtext del mantenedor que se pasa…`; `capabase.ts:2931-2934` (`st.note` con `tooLongReadNote`, `requiresConfirmation` con `!!largo`); test `:243-269` mide 30.001, nota S2, `pendingApproval().unconfirmed` contiene «Notas», y con 29.999 sin nota |
| C8 | OK | `✓ … C8 · un text leído que se pasa queda entero y por confirmar`; test `:271-283` (301 termina en «Z», nota S2; 300 sin nota) |
| C9 | OK | `✓ … C9 · lo guardado antes abre sin migración`; `capabase.ts:1383-1384` (`nuevo = stored[f.key] !== v`: lo ya guardado no se vuelve a medir); test `:285-330` inserta job e ítem directos, 200 ×3, sin claves nuevas |
| C10 | OK | `✓ … C10 · la revisión avisa la persona que la matriz no trae` y `✓ … C10 · el aviso aparece ya al terminar la lectura, sin guardar nada`; `personIssues` `capabase.ts:2616-2636`, llamado tras la lectura (`:2849`) y en `reviewFields` (`:3025`) |
| C11 | OK | `✓ … C11 · aprobar se rechaza y no genera`; `capabase.ts:3380-3388` (409 `revisionIncompleta`); test `:167-180` además comprueba que `cola.encolar` no se llamó y `outputs` vacío |
| C12 | OK | `✓ … C12 · aprobar compara con la matriz vigente de ese momento`; `capabase.ts:3381-3384` filtra los avisos de persona guardados y recalcula con `personIssues`; test `:182-196` → 200, `generada`, `md` con las dos personas |
| C13 | OK | `✓ … C13 · el cambio de matriz después de revisar también se detecta`; test `:198-211` |
| C14 | OK | `✓ … C14 · generar sin revisión tampoco crea el documento`; `matrixDocx` `capabase.ts:3606-3609` lanza `UserFacingError(mensaje)` → `mensajeDeFalla` (`:293-297`) lo deja literal en `job.error`; test `:213-221` (`error_generacion`, `error` = mensaje, `outputs` vacío) |
| C15 | OK | `✓ … C15 · sin la persona o con su etiqueta se genera como hoy`; `presente()` usa `isFieldActive` (`capabase.ts:2631-2634`); test `:223-250` (a) interruptor apagado, (b) etiqueta dentro de `{#…}{/…}` |
| C16 | OK | `✓ … C16 · sin matriz vigente manda RF-58`; `TZ=UTC pnpm --filter @capabase/core test -- matrices integracion-escritura` → `Test Files 2 passed (2) · Tests 22 passed (22)`; esos dos archivos no están en el diff |
| C17 | OK | `pnpm --filter capausuario_nicho_juridico test -- personas-en-matriz revision-conserva-borrador --reporter=verbose` → `✓ … C17 · la escritura declara las personas que no pueden faltar`; `lib/pack.ts:733-737` con los tres literales de S3 en el orden fiador → comprador2 → mandatario; única aparición de `requiredPeople` en el pack |
| C18 | OK | `✓ … C18 · fiador sin su etiqueta: aviso y sin documento`; test `tests/personas-en-matriz.test.ts:128-132` + `rechazada()` `:110-117` (409 `revision_incompleta`, `outputs` vacío, ningún otro texto de persona) |
| C19 | OK | `✓ … C19 · segundo comprador y mandatario se comportan igual`; test `:134-142` |
| C20 | OK | `✓ … C20 · con la etiqueta o sin la persona se genera como hoy`; `TZ=UTC pnpm --filter capausuario_nicho_juridico test -- flujo-escritura` → `Tests 1 passed (1)`; `tests/flujo-escritura.test.ts` no está en el diff |
| C21 | OK | `✓ … C21 · los antecedentes largos salen completos`; test `:154-163` (12.000 con la marca final, vía `updateCatalogItem`) |
| C22 | OK | `✓ … C22 · un error al guardar deja el borrador y el mensaje en la fila del dato`; `field-row.tsx:36` (`saveError?: string`), `:226-230` (pintado dentro de `id={descId}`, `role="alert"`); `revision/page.tsx:189-205` y `informe-final/page.tsx:340-349` (`.then(() => after?.())`, el error va a la fila; sin `.finally(() => after?.())`); `saveError=` en los dos `<FieldRow` (`revision/page.tsx:410`, `informe-final/page.tsx:408`); «Guardando…» y «Aprobando…» siguen en `revision/page.tsx` |
| C23 | OK | `grep -c "30.000" capabase_core/docs/CONTRATO-UI.md` → `2` · `grep -cw "300" …` → `2` · `grep -c "requiredPeople" …` → `1` |
| C24 | OK | `grep -rniE "fiador\|mandatari\|segundo comprador\|comprador2" capabase_core/src --include=*.ts` → única línea `capabase_core/src/render/docx.ts:83` (comentario preexistente) |
| C25 | OK | `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'` → salida vacía |

## Alcance (archivo del diff → §4)

| Archivo | Dentro |
|---|---|
| `capabase_core/docs/CONTRATO-UI.md` | sí (§4) |
| `capabase_core/src/engine/capabase.ts` | sí (§4) |
| `capabase_core/src/engine/values.ts` | sí (§4) |
| `capabase_core/src/plantillas/matrices.ts` | sí (§4) |
| `capabase_core/src/types.ts` | sí (§4) |
| `capabase_core/test/personas-en-matriz.test.ts` | sí (§4, crear) |
| `capabase_core/test/texto-largo.test.ts` | sí (§4, crear) |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/informe-final/page.tsx` | sí (§4) |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx` | sí (§4) |
| `capausuario_nicho_juridico/components/review/field-row.tsx` | sí (§4) |
| `capausuario_nicho_juridico/lib/pack.ts` | sí (§4) |
| `capausuario_nicho_juridico/tests/personas-en-matriz.test.ts` | sí (§4, crear) |
| `capausuario_nicho_juridico/tests/revision-conserva-borrador.test.ts` | sí (§4, crear) |

Fuera del alcance: ninguno. Los 13 archivos de §4 están en el diff y no hay ninguno más. Del alcance NO: `capabase_core/src/api/**`, `ai/heuristic.ts`, el nicho genérico, `capa_estructura_sass/`, `package.json`, `mantenedores/page.tsx`, `cross-checks.tsx`, `seedCatalogs` y `fieldsBy` no cambian (no están en el diff; `capabase.ts:1330-1336` y `:1374-1381` sin hunk). El `enum` sigue en 80 y la fecha libre en 120 (`values.ts:22, 43`).

Observación (no FAIL): dentro de los archivos de §4, la revisión y el informe además deshabilitan «Aprobar y generar» / «Generar informe final» mientras haya un guardado rechazado (`revision/page.tsx:285, 260`, `informe-final/page.tsx:477`). La spec no lo pide pero tampoco lo excluye, y sigue ADR-010 (no generar con el valor anterior del dato que la persona ve distinto en pantalla). Cuando ese guardia dispara dentro de `approve` (solo en una carrera: el botón ya está deshabilitado) no muestra mensaje propio; el error sí queda en la fila del dato.

## Reglas duras

- **reglas-proyecto §Mensajes:** los textos nuevos son los de S1/S2 de la spec y los literales del issue (`values.ts:70, 75`, `pack.ts:734-736`); tuteo, sin exclamaciones ni emojis, no repiten el texto recibido; el 400 llega a la pantalla por `errorMessage` (`revision/page.tsx:195`, `informe-final/page.tsx:344`), ningún texto técnico. No se nombran modelos ni proveedores.
- **Regla D:** sin botón nuevo; «Guardando…» y «Aprobando…» siguen (C22). ADR-010: nada se genera sin aprobación (C11, C14).
- **ADR-009:** la plantilla fija sigue solo leída; ninguna redacción con IA agregada.
- **ADR-045:** ningún término del rubro en el núcleo (C24); el rubro vive en `lib/pack.ts`.
- **Lo común al núcleo (ADR-002):** `requiredPeople` y los máximos están en `capabase_core`; el nicho solo declara. `sinClaves` vive en el jurídico: el genérico no tiene `field-row.tsx` (Glob sin resultados), nada que duplicar.
- **RO-86:** las pruebas usan `muestras/` y nombres inventados («Luis Ejemplo», «Ana Ejemplo»); nada de `idea_base/`.
- **RO-99:** ninguna prueba previa cambió; `flujo-escritura`, `matrices`, `integracion-escritura` en verde sin tocar (C16, C20).
- **stack-app:** sin dependencias nuevas (`package.json` fuera del diff); colores por variables de tema (`text-danger`); el error de la fila con `role="alert"` y `aria-invalid` (`field-row.tsx:123, 127, 227`).
- **Intocables:** `docs/_md/**` (Spec), `.claude/`, `.github/`, `scripts/fabrica/**`, `.env*`, `.data/`, `idea_base/` no están en el diff. CE2 sin secretos.
- **Skill vs spec:** no hubo choque.

## Comandos que corrí (todos en esta sesión, nube, `node_modules` presente)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 93` | CE1 OK · CE2 OK · CE3 OK · CUMPLE (arriba) |
| `pnpm typecheck` | EXIT 0 · 4 paquetes `Done` |
| `pnpm test` (`pnpm -r test`) | EXIT 0 · core 131 archivos / 1556 tests · estructura 69 / 348 · genérico 6 / 14 · jurídico 46 / 186, todos `passed` |
| `pnpm build` | EXIT 0 · genérico «Compiled successfully in 12.4s» · jurídico «Compiled successfully in 18.2s» |
| `pnpm lint` | EXIT 0 · 0 errores, 7 warnings `no-unused-vars` en archivos que este diff no toca (`segundo-comprador.test.ts`, `cierre4/5-integracion.test.ts`, `envio-notaria.test.ts`): preexistentes |
| `pnpm spec:check` | EXIT 0 · mapa al día · 126 archivos, 0 errores |
| `pnpm test:hooks` | EXIT 0 · 1052 tests, 1025 pass, 0 fail, 27 skipped |
| `TZ=UTC pnpm --filter @capabase/core test -- texto-largo personas-en-matriz --reporter=verbose` | 2 archivos, 18 tests `✓` (C1–C16, con los dos C7 y dos C10) |
| `TZ=UTC pnpm --filter capausuario_nicho_juridico test -- personas-en-matriz revision-conserva-borrador --reporter=verbose` | 2 archivos, 6 tests `✓` (C17–C22) |
| `TZ=UTC pnpm --filter @capabase/core test -- matrices integracion-escritura` | 22 tests passed (C16) |
| `TZ=UTC pnpm --filter capausuario_nicho_juridico test -- flujo-escritura` | 1 test passed (C20) |
| C23, C24, C25 (sus comandos literales) | 2 / 2 / 1 · solo `docx.ts:83` · vacío |

## FAIL

Ninguno.
