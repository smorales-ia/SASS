VEREDICTO: PASA

# Auditoría ciega · tarea 96 · vuelta 3

- Rama `fabrica/96-escritura-datos-faltan-mandatario` · commit auditado `a2beef9fa751708e6bbe21a0d44b8b1cc0ed777e` · 1-ene-2027.
- Diff medido: `git fetch origin dev` y `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` → 18 archivos, 1144 inserciones, 48 borrados.
- De la carpeta de la tarea leí solo `01-spec.md`, mi `08-auditoria.md` de la vuelta 2 y mi captura `aprendizajes/08-auditor-ciego.json`. No leí informes 02–07, `estado.json`, `issue.md` ni capturas ajenas.
- Qué cambió desde mi PASA de la vuelta 2 (`f41790c`): el commit `07d2563` es la mezcla de `dev` tras la entrada de #95 (`git show 07d2563 -- . ':(exclude).fabrica'`): `capabase.ts` junta `vacioOpcional` con `isRequiredFor` (`:3153`) y `confirmacionesPorMatriz` respeta `blankOk` (`:347-350`); `pack.ts` conserva el `hint` de `costoTotal` (#96) y `keepDecimals` de los dividendos (#95). Frente a `origin/dev` el diff sigue siendo los mismos 18 archivos.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 96`, salida literal)

```
CE1 OK · 60 archivos, todos en la spec o en .fabrica/tareas/96/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [ro-salto] docs/brain/reglas/ — falta RO-112 (ni definida ni con lápida de retirada, fusión o paso a FA)
Carril según el diff: completo (revisores: seguridad, codigo, ux, ui)
Criterios estándar: CUMPLE
```

CE4 no aplica (el diff no toca `plantillas/produccion/**`). El aviso `[ro-salto]` es de `docs/brain/reglas/`, que esta rama no cambia (`git diff --stat origin/dev...HEAD -- docs ':(exclude).fabrica'` → sin salida): viene de `dev`.

## Criterios del cambio

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `capabase_core/test/campos-respaldo.test.ts` › «C1 · la primera clave con valor» ✓ (vitest verbose, 3 passed). Código: `capabase_core/src/engine/capabase.ts:3011` (`[].concat(f.fromCatalog.field).map(k => snapshots[...][k]).find(v => !!v)`), `src/types.ts:60` (`field: string \| string[]`). |
| C2 | OK | Mismo archivo › «C2 · un vacío opcional no pide confirmación» ✓ y «C2 · … después de revisar otro campo» ✓. Código: `capabase.ts:327` (`vacioOpcional`), `:3049` (lectura), `:3153` (`reviewFields`, junto a `isRequiredFor` de #95) y `:347-350` (`confirmacionesPorMatriz`). `types.ts:65` (`blankOk?`). |
| C3 | OK | `capausuario_nicho_juridico/tests/datos-escritura.test.ts` › «C3 · campos nuevos de la escritura» ✓. Leído en `lib/pack.ts`: mandatario `:142-145`; inmueble `:163-173`; crédito, seguros y subsidio `:198-205`; gracia `:208-212`; `bancoAlzante` `:193` conserva «Banco Alzante» y gana `fromCatalog` con `readIfMissing`; `alzante.*` `:194-196`; superficies y deslindes `:159-161` con lista de claves, `required` y `humanReview`; `mutuaria.representante*` `:227-230` sin alias ni `readIfMissing`, justo tras `representanteRut`; `DEL_PROYECTO` `:39-53` y `:239`; `apoderado.*` `:242-246` en «Apoderado»; `requires` `:855-856`; `derivedTags` `:417-421`. |
| C4 | OK | «C4 · proyecto y unidad completos» ✓. `pack.ts:767-777` (11 columnas en el orden de §3), `:780-781` (13 de `DEL_PROYECTO` + `bancosAlzantes` refs a `bancos-alzantes`). La semilla no está en el diff. |
| C5 | OK | «C5 · representante de la mutuaria completo» ✓. `pack.ts:715-718`: los 4 campos después de `representanteRut`, en el orden de §3, con `options`. El editor manda `""` por cada campo no tocado y `cleanCatalogData` lo salta (`capabase.ts:1415`): guardar una mutuaria vieja sin elegir tratamiento no falla. |
| C6 | OK | «C6 · matriz completa sin blancos» ✓ (matriz T generada con `docx` en la prueba, `md` sin `______`). |
| C7 | OK | «C7 · sin los datos quedan en blanco y no estorban» ✓ (`pendingApproval(...).unconfirmed` sin esos rótulos; cada línea termina en `]: ______`). |
| C8 | OK | «C8 · la frase del mandatario concuerda» ✓. `pack.ts:440-444` (`tratamiento`: sin valor, `null`, no se deduce) y `:475-479`. |
| C9 | OK | «C9 · la frase del representante de la mutuaria concuerda» ✓. `pack.ts:481-485`. |
| C10 | OK | «C10 · el representante de la mutuaria llega a la matriz» ✓ (mismo `matrix.id` y `version` en las dos operaciones; los 4 con origen `catalog`). |
| C11 | OK | «C11 · cada unidad propone su superficie» ✓ («110», «114», «113.3»; `origin: "catalog"`, `requiresConfirmation: true`, `confirmed: false`). |
| C12 | OK | «C12 · banco alzante y apoderado elegidos» ✓ (`apoderado.vigencia` «2027-12-31»; textos del banco y el apoderado en el `md`). |
| C13 | OK | «C13 · un banco de otra empresa se rechaza» ✓: 400 «Banco alzante: la opción elegida no existe» (`capabase.ts:1755`) y «Bancos alzantes asociados: la opción elegida no existe» (`:1422`), mensajes del núcleo; sin crear ni versionar. |
| C14 | OK | «C14 · cada dato leído llega a su campo» ✓ (ODE `.xlsx` con `exceljs` y hoja `.txt` generadas en la prueba; `inmueble.lamina` `null`; `precio`, `rol`, `bodega`, `estacionamiento`, `plazo` y `monto` en su campo). |
| C15 | OK | «C15 · el costo de un seguro no llena el costo total del crédito» ✓. `pack.ts:187`: alias solo «Costo Total del Crédito» y el `hint` literal de §3. `capabase_core/src/ai/heuristic.ts` no está en el diff. |
| C16 | OK | «C16 · sumas por unidad y del mutuo» ✓. `pack.ts:945-967`: `precio-por-unidad` y `monto-total-mutuo`, nivel `warning`, con `sumDecimals`/`equalDecimals`, mensajes literales de §5. |
| C17 | OK | `lib/lote.test.ts` › «C17 · lo opcional no falta» ✓. `lib/lote.ts:32` y `:177` filtran `required !== false`; `grupoListo` (`:131`) ya lo hacía. |
| C18 | OK | `lib/catalog-fields.test.ts` › «C18 · banco propuesto por el proyecto» ✓. `lib/catalog-fields.ts:30-34` (`proposedRef`); los casos C16–C18 de RF-61 siguen ✓. |
| C19 | OK | `grep -c "required !== false"` → `1`; `grep -c "proposedRef"` → `2`, sobre `app/(app)/operaciones/nueva/page.tsx` (`:125`, `:23,136`). |
| C20 | OK | Los cinco `grep -c` de las etiquetas derivadas sobre `app/(app)/plantillas/page.tsx` → `1` cada uno (`:39-43`); `grep -c "blankOk" capabase_core/README.md` → `2`. |
| C21 | OK | `grep -c "Textarea" components/app/catalog-rows-field.tsx` → `2`; `grep -c "<Table"` → `0`; `grep -c '"enum"' app/(app)/mantenedores/page.tsx` → `1` (`:301-315`, `Select` con placeholder «Elige una opción», `w-full`); `git diff --stat origin/dev...HEAD -- 'app/(app)/operaciones/[id]/revision' components/review ':(exclude).fabrica'` → sin salida. |
| C22 | OK | `TZ=UTC pnpm test` EXIT 0 (jurídico: 50 archivos, 217 pruebas). `tests/mantenedores-completos.test.ts:74-85` sigue fijando las 14 claves anteriores y las columnas `unidad`, `direccion`, `rol` con rótulos (`slice(0,14)`, `slice(0,3)`); su C22 se llama «C22 · bancos y apoderados se eligen solo en la escritura» y mide `[catalog, required !== false]` ✓; `grep -c "solo se mantienen"` → `0`; `tests/envio-notaria.test.ts:51` y `lib/lote.test.ts:103` miran `slice(0, 2)`; `lib/insumos.test.ts:105-107` y `tests/cierre4-integracion.test.ts:769-771` comprueban el orden de las 9 claves con `filter`, y `insumos.test.ts:108` conserva `campos.at(-1)`; `flujo-escritura`, `cierre3-integracion`, `datos-personas`, `segundo-comprador`, `matrices` e `informe-final` no están en el diff y pasan. |

## Alcance (archivo del diff → dentro / fuera)

Los 18 archivos del diff son exactamente las 18 filas de §4 «Archivos a tocar»:
`capabase_core/README.md`, `capabase_core/src/engine/capabase.ts`, `capabase_core/src/types.ts`, `capabase_core/test/campos-respaldo.test.ts`,
`capausuario_nicho_juridico/app/(app)/mantenedores/page.tsx`, `…/app/(app)/operaciones/nueva/page.tsx`, `…/app/(app)/plantillas/page.tsx`,
`…/components/app/catalog-rows-field.tsx`, `…/lib/catalog-fields.ts`, `…/lib/catalog-fields.test.ts`, `…/lib/insumos.test.ts`, `…/lib/lote.ts`,
`…/lib/lote.test.ts`, `…/lib/pack.ts`, `…/tests/cierre4-integracion.test.ts`, `…/tests/datos-escritura.test.ts`, `…/tests/envio-notaria.test.ts`,
`…/tests/mantenedores-completos.test.ts` → todos dentro. Fuera de alcance: ninguno.

Alcance NO respetado: `git diff --stat origin/dev...HEAD -- docs plantillas muestras scripts .claude .github capabase_core/src/ai capabase_core/src/api capausuario_nicho_generico capa_estructura_sass 'capausuario_nicho_juridico/app/(app)/operaciones/lote' capausuario_nicho_juridico/app/api package.json pnpm-lock.yaml ':(exclude).fabrica'` → sin salida
(Spec, plantilla de ejemplo, `muestras/`, `generar-muestras.mjs`, `heuristic.ts`, `handler.ts`, `rutas.ts`, lote, nicho genérico, dependencias, revisión y `components/review` intactos).

## Reglas duras

- `reglas-proyecto`: lo común (lista en `fromCatalog.field`, `blankOk`) va al núcleo sin términos del rubro (`campos-respaldo.test.ts` usa «sitios»/«medida»); sumas con `sumDecimals`/`equalDecimals` (grep de `Number(`/`parseFloat`/`toFixed` en las líneas agregadas de `pack.ts`: nada); vacíos salen `______` y no se deduce el tratamiento (C7, C8, C9, ADR-010); mensajes de C13 del núcleo; textos agregados sin exclamaciones (grep: solo `!` de TypeScript). Plantilla fija sin redacción IA (ADR-009): la IA solo recibe el `hint`. Sin rutas nuevas (RO-118); la prueba que muta con cookie manda `Origin` (`datos-escritura.test.ts:152`). Sin `idea_base/`, `.env*` ni `.data/` en el diff (RO-86). `seguros.*Prima` van como `money UF` sin `decimals`, que conserva todos los decimales (S1; C14 mide «0.1003»).
- `stack-app`: `Select`, `Textarea`, `Input` propios de `components/ui`; sin clases de color fijas ni `@base-ui/react` en las líneas agregadas; la columna `longtext` de las filas va a ancho completo (`sm:col-span-2`) y sigue sin `<Table` (375 px); el `Select` del `enum` lleva `id` y `Label`.
- Regla D: no hay mutación nueva; elegir «Sin …», una opción de un `enum` o una fila no llama al servidor.
- `plataforma-datos`: no toca estados de la cuenta ni `plataforma/`.
- Carpeta de la Spec (`docs/_md/`) y mapa intactos; `spec:check` en verde.
- RF-61 (Spec `:191`): «al elegir proyecto y unidad, esos datos se proponen con origen “mantenedor”» y «cada cambio queda versionado» → C11, C12 (origen `catalog`) y C5/C13 (`version` sube o no sube).

## Comandos que corrí (nube, `node_modules` ya instalados)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 96` | CE1 OK · CE2 OK · CE3 OK · CUMPLE |
| `pnpm typecheck` | EXIT 0 (core, estructura, genérico, jurídico) |
| `pnpm lint` | EXIT 0 · 7 warnings `no-unused-vars` (`_m`) en `reportes.test.ts`, `segundo-comprador.test.ts`, `cierre4-integracion.test.ts:116`, `cierre5-integracion.test.ts`, `envio-notaria.test.ts:58`: ninguna en una línea que este diff toca (hunks `:769` y `:50`) |
| `TZ=UTC pnpm test` | EXIT 0 · core 136 archivos / 1585 pruebas · estructura 69 / 348 · genérico 6 / 14 · jurídico 50 / 217 |
| `npx vitest run test/campos-respaldo.test.ts --reporter=verbose` (core) | 3 passed |
| `TZ=UTC npx vitest run tests/datos-escritura.test.ts lib/lote.test.ts lib/catalog-fields.test.ts tests/mantenedores-completos.test.ts tests/envio-notaria.test.ts lib/insumos.test.ts tests/cierre4-integracion.test.ts --reporter=verbose` (jurídico) | 7 archivos · 54 passed; C3–C16, C17, C18 y el C22 renombrado en verde |
| `pnpm test:hooks` | 1052 tests · 1025 pass · 0 fail · 27 skipped (preexistentes) |
| `pnpm brain:check` | EXIT 0 (avisos `[tamano]` y `[excepcion-nucleo]` de `.claude/`, fuera del diff) |
| `pnpm spec:check` | mapa al día (sha `d3491f382fae33e1`) · 127 archivos · 0 errores · 0 avisos |
| `pnpm build` | EXIT 0 (las dos apps Next compilan; `/operaciones/nueva`, `/mantenedores`, `/plantillas` incluidas) |
| greps de C19–C22 | ver la tabla |

## Observaciones (no frenan)

- `app/(app)/mantenedores/page.tsx:308`: la opción «Sin elegir» que vacía un `enum` opcional no es un literal de la spec (que solo fija el placeholder «Elige una opción»); sigue la familia «Sin …» de la app y hace falta para poder dejar el dato en blanco. Ya anotada en la vuelta 2; severidad baja.
- Sin FAIL: ningún criterio, alcance ni regla dura quedó abajo.
