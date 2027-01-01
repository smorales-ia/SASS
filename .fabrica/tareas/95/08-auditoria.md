VEREDICTO: PASA

# Auditoría ciega · tarea 95 · vuelta 2

- Rama: `fabrica/95-escritura-exigir-matriz-numeros` · HEAD auditado: `965ed344e922b69f002f505c760b618326a1f8d2` · base: `origin/dev` (`cc32468`)
- Diff medido: `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → 21 archivos, 1055 inserciones, 67 borrados.
- Leído de la carpeta de la tarea: solo `01-spec.md`. Skills de proyecto cargadas; ningún choque entre ellas y la spec.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 95`, salida literal)

```
CE1 OK · 53 archivos, todos en la spec o en .fabrica/tareas/95/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```

CE4 no aplica: el diff no toca `plantillas/produccion/**` (el `.docx` del jurídico vive en `capausuario_nicho_juridico/plantillas/`).

## Criterios del cambio

| Cn | Resultado | Evidencia |
|---|---|---|
| C1 | OK | `capabase_core/test/obligatorios-por-matriz.test.ts:124-136`; vitest verbose: `✓ … C1 · un obligatorio que la matriz no usa no impide aprobar`. Código: `capabase_core/src/engine/data.ts:100-102` (`isRequiredFor`), `capabase.ts` lectura `aplicarSinUso(x, fields, unused, [])` |
| C2 | OK | test `:138-145`; `✓ … C2 · un obligatorio que la matriz usa sigue exigido` |
| C3 | OK | test `:147-154`; `✓ … C3 · lo que una regla necesita sigue obligatorio`. `unusedFieldsOf` excluye `ValidationRule.fields` (`data.ts:121-124`) |
| C4 | OK | test `:156-165` (plantillas `doc` en borrador y `libre`); `✓ … C4 · sin matriz la regla es la de hoy`. `unusedFields` devuelve `null` sin `matrixBy` o sin vigente (`capabase.ts`, método `unusedFields`) |
| C5 | OK | test `:167-179`; `✓ … C5 · criterio profesional fuera de la matriz se confirma vacío`. `confirmacionesPorMatriz`: en la lista de no usados `requiresConfirmation = !!f.humanReview` (ADR-010 se mantiene) |
| C6 | OK | test `:181-190`; `✓ … C6 · aprobar mira la matriz vigente al aprobar`. `approve` recalcula con `vistaMatriz` y `aplicarMatriz` sobre un clon antes de `pendingApproval` |
| C7 | OK | test `:192-216`, ambos sentidos por `GET jobs/:id` con cookie y `Origin`; `✓ … C7 · abrir la revisión usa la matriz vigente de ese momento`. `handler.ts:645` → `app.openJob`; `openJob` no guarda (S12) |
| C8 | OK | `capabase_core/test/valores-del-pack.test.ts:67-80`; `✓ … C8 · conservar los decimales leídos`. `chile.ts` `parseNumber(..., { keepZeros })` → `trimLeadingZeros`; `_palabras` sin cambio (`amountWords`) |
| C9 | OK | test `:82-97` (250 / 250.5 / 2400 / null, `number` sin `_corto`); `✓ … C9 · etiqueta corta de un monto entero`. `data.ts:51` solo para `type === "money"` |
| C10 | OK | test `:99-114` (POST matriz por API, 201); `✓ … C10 · la etiqueta corta no sobra ni deja faltante`. `faltanYSobran` ya cubre `<clave>_` y compara con datos de ejemplo (`matrices.ts:133-149`) |
| C11 | OK | test `:116-131`; `✓ … C11 · equivalencias fijas al guardar`. `values.ts` `fixedEquivalent` con `normalizeText` (minúsculas, sin tildes, sin bordes) |
| C12 | OK | `capausuario_nicho_juridico/tests/escritura-matriz-numeros.test.ts:167-176`; `✓ … C12 · sin deslindes ni superficies en la matriz se aprueba y genera` |
| C13 | OK | test `:178-186`; `✓ … C13 · la matriz que los usa los exige como hoy` |
| C14 | OK | test `:188-200`; `✓ … C14 · los datos de las reglas siguen obligatorios`. `lib/pack.ts` reglas `suma-precio`, `desglose-subsidio`, `rut-distintos`, `rangos` con `fields` |
| C15 | OK | test `:202-213` (las 10 variantes y «B-12»); `✓ … C15 · No tiene cuenta como que no hay`. `SIN_UNIDAD` + `normalizeText` (`lib/pack.ts`) |
| C16 | OK | test `:215-227` (md idéntico, sin «Se incluye la bodega»); `✓ … C16 · sin la cláusula de bodega y con la numeración continua` |
| C17 | OK | test `:229-237`; `✓ … C17 · el dividendo conserva sus decimales`. `credito.dividendo` y `credito.ultimoDividendo` con `keepDecimals: true` |
| C18 | OK | test `:239-257`; `✓ … C18 · etiqueta corta del monto en UF` |
| C19 | OK | test `:259-276` (valores guardados, «de nacionalidad chilena» ×2, «peruano» ×1, `hint` exacto en los tres); `✓ … C19 · la nacionalidad calza con la frase notarial`. El `.docx` del repo trae `de nacionalidad {comprador.nacionalidad}`, `{comprador2.nacionalidad}` y `{fiador.nacionalidad}` una vez cada una (`unzip -p … word/document.xml \| grep -o`) |
| C20 | OK | test `:278-292`; `✓ … C20 · la matriz corregida quita el aviso del fiador al abrir` |
| C21 | OK | test `:294-304`; `✓ … C21 · la matriz sin el fiador pone el aviso al abrir` |
| C22 | OK | `grep -o "{[a-z0-9]*\.nacionalidad}" … \| wc -l` → `3`; `grep -o "de nacionalidad {[a-z0-9]*\.nacionalidad}" … \| wc -l` → `3` |
| C23 | OK | `lib/revision-grupos.test.ts:26-39`; `✓ … C23 · los datos fuera de la matriz se ven aparte`. `grep -c "Tu matriz no usa estos datos" page.tsx` → `1`; `grep -c "@/lib/revision-grupos" page.tsx` → `1` |
| C24 | OK | `pnpm typecheck` → 0; `pnpm test` → 0 (núcleo 1582/1582, jurídico 201/201, estructura 348/348, genérico 14/14); filtro `git diff … \| grep -E '^-[^-]' \| grep -v chilen` → sin salida (exit 1 del grep = nada impreso) |

## Alcance (archivo del diff → dentro / fuera de §4)

Dentro, los 21: `capabase_core/src/{api/handler.ts, engine/capabase.ts, engine/data.ts, engine/values.ts, plantillas/matrices.ts, types.ts, util/chile.ts}`, `capabase_core/test/{obligatorios-por-matriz, valores-del-pack}.test.ts`, `capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx`, `capausuario_nicho_juridico/lib/{field-values.ts, field-values.test.ts, pack.ts, revision-grupos.ts, revision-grupos.test.ts, segundo-comprador.test.ts}`, `capausuario_nicho_juridico/plantillas/escritura-compraventa-mutuo.docx`, `capausuario_nicho_juridico/scripts/construir-plantilla.mjs`, `capausuario_nicho_juridico/tests/{datos-personas, escritura-matriz-numeros, flujo-escritura}.test.ts`. Fuera: ninguno.

Alcance NO respetado: nicho genérico sin cambios; `missingTags`/`extraTags` al subir sin cambios (`faltanYSobran` intacto); `personIssues` conserva etiquetas y texto (solo cambia cuándo se calcula); `parseNumber`/`formatNumber` sin `keepZeros` devuelven lo de hoy (`trimZeros` por defecto); `_corto` solo en `money`; ningún texto nuevo en la revisión fuera del título; `docs/_md/`, ADR y brain sin diff.

## Reglas duras

- Spec (`docs/_md/**`), `docs/brain/**`, `.claude/`, `.github/`, `scripts/`, `package.json`, lockfile: `git diff --stat` vacío (R4 intacto).
- `reglas-proyecto`: lo común va al núcleo sin términos del rubro (`unusedFields`, `keepDecimals`, `valueMap`, `ValidationRule.fields`); lo del rubro en `lib/pack.ts`. Montos sin `Number` (`isWhole` y `trimLeadingZeros` operan sobre el texto canónico). Texto visible nuevo: «Tu matriz no usa estos datos» (literal de la spec, sin exclamación) y la ayuda «Gentilicio en femenino y minúsculas: chilena, venezolana…»; ningún modelo ni proveedor de IA nombrado; datos de prueba inventados (RO-86). ADR-010 se mantiene (C5). ADR-009: la IA no escribe en la plantilla fija.
- Seguridad (RO-118): `GET jobs/:id` sigue pasando por `getJob(s, id)` (sesión y empresa); las pruebas nuevas que mutan con cookie mandan `origin`. Nada de `.data/`, `.env*` ni `idea_base/` en el diff.
- `stack-app`: `page.tsx` reutiliza `FieldRow` y las clases de tema existentes; sin clases de color nuevas.
- Choques skill ↔ spec: ninguno.

## Comandos que corrí (en la nube, `node_modules` presente)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 95` | CE1 OK · CE2 OK · CE3 OK · CUMPLE |
| `TZ=UTC pnpm typecheck` | exit 0 (4 paquetes) |
| `TZ=UTC pnpm test` | exit 0 · núcleo 135 archivos / 1582 tests · estructura 69 / 348 · genérico 6 / 14 · jurídico 49 / 201 |
| `npx vitest run --reporter=verbose -t "obligatorios según la matriz vigente\|valores del pack"` (núcleo) | 11 passed (C1–C11 listados arriba) |
| `npx vitest run --reporter=verbose -t "matriz y números · nicho jurídico\|grupos de la revisión\|toEditable con keepDecimals"` (jurídico) | 15 passed (C12–C21, C23 y 4 de `field-values.test.ts`) |
| `TZ=UTC pnpm build` | exit 0 · `capabase_core` Done · genérico «Compiled successfully in 8.1s» · jurídico «Compiled successfully in 12.3s» |
| `pnpm lint` | exit 0 · 0 errores, 7 warnings preexistentes (`no-unused-vars` en archivos que el diff no toca o en líneas no tocadas) |
| `pnpm test:hooks` | exit 0 · 1025 pass, 0 fail, 27 skipped |
| `pnpm brain:check` | exit 0 (avisos `[tamano]` de agentes, fuera del diff) |
| `pnpm spec:check` | exit 0 · mapa al día · 127 archivos, 0 errores |
| grep de C22, C23 y filtro de C24 | ver la tabla |

## Observaciones (no son FAIL)

- `capausuario_nicho_juridico/lib/segundo-comprador.test.ts:240`: falta el espacio tras la coma en `"…profesor",RUT_SEGUNDO`. Estilo; lint no lo marca.
- La prueba C1 confirma `nombre` con `reviewFields` antes de `approve` (la spec dice «sin confirmar `rut`»; `nombre` no es el dato en juego y el estado recién leído se comprueba antes de ese paso). No cambia el resultado del criterio.
- La sección «Tu matriz no usa estos datos» pasa cada campo a `FieldRow` con `required: false`: no es un texto nuevo y calza con que el dato dejó de ser obligatorio.
