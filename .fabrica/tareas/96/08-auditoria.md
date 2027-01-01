VEREDICTO: PASA

# Auditoría ciega · tarea 96 · vuelta 2

- Rama `fabrica/96-escritura-datos-faltan-mandatario` · commit auditado `f41790c65bc917f2e12bd773d30a56cef5173eae` · 1-ene-2027.
- Diff medido: `git fetch origin dev` y `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → 18 archivos, 1138 inserciones, 47 borrados.
- De la carpeta de la tarea leí solo `01-spec.md`. No leí informes 02–07, `estado.json`, `issue.md` ni capturas ajenas.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 96`, salida literal)

```
CE1 OK · 51 archivos, todos en la spec o en .fabrica/tareas/96/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```

CE4 no aplica (el diff no toca `plantillas/produccion/**`). El aviso `[tamano]` es de `.claude/agents/`, que esta rama no cambia.

## Criterios del cambio

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `capabase_core/test/campos-respaldo.test.ts` › «C1 · la primera clave con valor» ✓ (vitest verbose). Código: `capabase_core/src/engine/capabase.ts:2900` (`concat(field).map(...).find(v => !!v)`), `types.ts:50` (`field: string \| string[]`). |
| C2 | OK | Mismo archivo › «C2 · un vacío opcional no pide confirmación» ✓ y «C2 · … después de revisar otro campo» ✓. Código: `capabase.ts:328` (`vacioOpcional`), `:2938` y `:3040`. |
| C3 | OK | `capausuario_nicho_juridico/tests/datos-escritura.test.ts` › «C3 · campos nuevos de la escritura» ✓. Leído en `lib/pack.ts`: tabla §3 `:132-135,154-164,178-204`; `bancoAlzante` `:183` conserva «Banco Alzante» y gana `fromCatalog` con `readIfMissing`; superficies y deslindes `:149-151` con lista de claves, `required` y `humanReview`; `mutuaria.representante*` `:217-220` sin alias ni `readIfMissing`; `requires` `:841-845`; `derivedTags` `:407-411`. |
| C4 | OK | «C4 · proyecto y unidad completos» ✓. `pack.ts:755-765` (11 columnas en el orden de §3), `:768-769` (13 de `DEL_PROYECTO` + `bancosAlzantes` refs). Semilla sin cambios en el diff. |
| C5 | OK | «C5 · representante de la mutuaria completo» ✓. `pack.ts:704-707`: los 4 campos justo después de `representanteRut`, en el orden de §3. |
| C6 | OK | «C6 · matriz completa sin blancos» ✓ (matriz T generada con `docx` en la prueba; `md` sin `______`). |
| C7 | OK | «C7 · sin los datos quedan en blanco y no estorban» ✓ (`pendingApproval(...).unconfirmed` sin esos rótulos; cada línea termina en `]: ______`). |
| C8 | OK | «C8 · la frase del mandatario concuerda» ✓. `pack.ts:430-434` (`tratamiento`) y `:466-470`. Sin tratamiento, `______` (ADR-010). |
| C9 | OK | «C9 · la frase del representante de la mutuaria concuerda» ✓. `pack.ts:472-475`. |
| C10 | OK | «C10 · el representante de la mutuaria llega a la matriz» ✓ (mismo `matrix.id` y `version` en las dos operaciones; origen `catalog`). |
| C11 | OK | «C11 · cada unidad propone su superficie» ✓ («110», «114», «113.3»; `origin: "catalog"`, `requiresConfirmation: true`). |
| C12 | OK | «C12 · banco alzante y apoderado elegidos» ✓ (`apoderado.vigencia` «2027-12-31»; textos del banco y el apoderado en el `md`). |
| C13 | OK | «C13 · un banco de otra empresa se rechaza» ✓ (400 «Banco alzante: la opción elegida no existe» y «Bancos alzantes asociados: la opción elegida no existe», mensajes del núcleo; sin crear ni versionar). |
| C14 | OK | «C14 · cada dato leído llega a su campo» ✓ (ODE `.xlsx` con `exceljs` y hoja `.txt` generadas en la prueba; `inmueble.lamina` `null`; `precio`, `rol`, `bodega`, `estacionamiento`, `plazo` y `monto` en su campo). |
| C15 | OK | «C15 · el costo de un seguro no llena el costo total del crédito» ✓. `pack.ts:171`: alias solo «Costo Total del Crédito» y el `hint` literal de §3. `capabase_core/src/ai/heuristic.ts` no está en el diff. |
| C16 | OK | «C16 · sumas por unidad y del mutuo» ✓. `pack.ts:931-954`: `precio-por-unidad` y `monto-total-mutuo`, nivel `warning`, con `sumDecimals`/`equalDecimals`, mensajes literales de §5. |
| C17 | OK | `lib/lote.test.ts` › «C17 · lo opcional no falta» ✓. `lib/lote.ts:33` y `:47` filtran `required !== false`. |
| C18 | OK | `lib/catalog-fields.test.ts` › «C18 · banco propuesto por el proyecto» ✓. `lib/catalog-fields.ts:13-17` (`proposedRef`); los casos viejos siguen (C16–C18 de RF-61 ✓). |
| C19 | OK | `grep -c "required !== false"` → `1`; `grep -c "proposedRef"` → `2`, sobre `app/(app)/operaciones/nueva/page.tsx`. |
| C20 | OK | Los cinco `grep -c` de las etiquetas derivadas sobre `app/(app)/plantillas/page.tsx` → `1` cada uno (`:39-43`); `grep -c "blankOk" capabase_core/README.md` → `2`. |
| C21 | OK | `grep -c "Textarea" components/app/catalog-rows-field.tsx` → `2`; `grep -c "<Table"` → `0`; `grep -c '"enum"' app/(app)/mantenedores/page.tsx` → `1` (`:301`, `Select` con placeholder «Elige una opción»); `git diff --stat origin/dev...HEAD -- 'app/(app)/operaciones/[id]/revision' components/review ':(exclude).fabrica'` → sin salida. |
| C22 | OK | `pnpm test` en verde (jurídico: 47 archivos, 202 pruebas). `tests/mantenedores-completos.test.ts:74-85` sigue fijando las 14 claves anteriores y las columnas `unidad`, `direccion`, `rol` con rótulos (`slice(0,14)`, `slice(0,3)`); su C22 se llama «C22 · bancos y apoderados se eligen solo en la escritura» y mide `[catalog, required !== false]`; `grep -c "solo se mantienen"` → `0`; `tests/envio-notaria.test.ts:51` y `lib/lote.test.ts:103` miran `slice(0, 2)`; `lib/insumos.test.ts:105-107` y `tests/cierre4-integracion.test.ts:769-771` comprueban el orden de las 9 claves con `filter`, y `insumos.test.ts` conserva el `campos.at(-1)`; `flujo-escritura`, `cierre3-integracion`, `datos-personas`, `segundo-comprador`, `matrices` e `informe-final` no están en el diff y pasan. |

## Alcance (archivo del diff → dentro / fuera)

Los 18 archivos del diff son exactamente las 18 filas de §4 «Archivos a tocar»:
`capabase_core/README.md`, `capabase_core/src/engine/capabase.ts`, `capabase_core/src/types.ts`, `capabase_core/test/campos-respaldo.test.ts`,
`capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx`, `…/app/(app)/operaciones/nueva/page.tsx`, `…/app/(app)/plantillas/page.tsx`,
`…/components/app/catalog-rows-field.tsx`, `…/lib/catalog-fields.ts`, `…/lib/catalog-fields.test.ts`, `…/lib/insumos.test.ts`, `…/lib/lote.ts`,
`…/lib/lote.test.ts`, `…/lib/pack.ts`, `…/tests/cierre4-integracion.test.ts`, `…/tests/datos-escritura.test.ts`, `…/tests/envio-notaria.test.ts`,
`…/tests/mantenedores-completos.test.ts` → todos dentro. Fuera de alcance: ninguno.

Alcance NO respetado: `git diff --stat origin/dev...HEAD -- docs plantillas muestras scripts .claude .github ':(exclude).fabrica'` → sin salida
(Spec, plantilla de ejemplo, `muestras/`, `generar-muestras.mjs`, `heuristic.ts`, `handler.ts`, `rutas.ts`, revisión y `components/review` intactos).

## Reglas duras

- `reglas-proyecto`: lo común (lista en `fromCatalog.field`, `blankOk`) va al núcleo, sin términos del rubro (`campos-respaldo.test.ts` usa «sitios»/«medida»); sumas con `sumDecimals`/`equalDecimals` (grep de `Number(`/`parseFloat`/`toFixed` en las líneas agregadas de `pack.ts` y `capabase_core/src`: nada); vacíos salen `______` (C7, C8, C9); mensajes de error de C13 son los del núcleo; textos sin exclamaciones (grep en líneas agregadas: solo `!` de TypeScript). Plantilla fija sin redacción IA (ADR-009): la IA solo recibe el `hint`. Sin rutas nuevas (RO-118). Sin `idea_base/`, `.env*` ni `.data/` en el diff (RO-86).
- `stack-app`: `Select`, `Textarea`, `Input` propios de `components/ui`; sin clases de color fijas ni `@base-ui/react` en las líneas agregadas; la columna `longtext` de las filas va a ancho completo (`sm:col-span-2`) y sigue sin `<Table` (375 px).
- Regla D: no hay mutación nueva; elegir «Sin …», una opción de un `enum` o una fila no llama al servidor.
- Carpeta de la Spec (`docs/_md/`) y mapa intactos; `spec:check` en verde.

## Comandos que corrí (nube, `node_modules` ya instalados)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 96` | CE1 OK · CE2 OK · CE3 OK · CUMPLE |
| `pnpm typecheck` | EXIT 0 (core, estructura, genérico, jurídico) |
| `pnpm lint` | EXIT 0 (7 warnings previos de `no-unused-vars` en pruebas que este diff no toca) |
| `TZ=UTC pnpm test` | EXIT 0 · core 134 archivos / 1574 pruebas · estructura 69 / 348 · genérico 6 / 14 · jurídico 47 / 202 |
| `npx vitest run test/campos-respaldo.test.ts --reporter=verbose` (core) | 3 passed |
| `npx vitest run tests/datos-escritura.test.ts lib/lote.test.ts lib/catalog-fields.test.ts tests/mantenedores-completos.test.ts --reporter=verbose` (jurídico) | 32 passed |
| `pnpm test:hooks` | 1025 pass · 0 fail · 27 skipped (preexistentes) |
| `pnpm brain:check` | sin errores (4 avisos `[tamano]` de `.claude/agents/`, fuera del diff) |
| `pnpm spec:check` | 127 archivos revisados · 0 errores · 0 avisos |
| `pnpm build` | EXIT 0 (las dos apps Next compilan; `/operaciones/nueva`, `/mantenedores`, `/plantillas` incluidas) |
| greps de C19–C22 | ver la tabla |

## Observaciones (no frenan)

- `app/(app)/mantenedores/page.tsx:308`: la opción «Sin elegir» que vacía un `enum` opcional no es un literal de la spec (que solo fija el placeholder «Elige una opción»); sigue la familia «Sin …» de la app y hace falta para poder dejar el dato en blanco. Severidad baja; queda anotada para que la spec de una próxima tarea de mantenedores lo fije.
- Sin FAIL: ningún criterio, alcance ni regla dura quedó abajo.
