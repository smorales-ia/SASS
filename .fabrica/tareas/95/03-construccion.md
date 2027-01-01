# Construcción · tarea 95 · vuelta 1
Estado: LISTA

Rama `fabrica/95-escritura-exigir-matriz-numeros`, al día con `origin/dev` (0 commits detrás al empezar). Sin commit (lo hace el director).

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | `FieldDef.keepDecimals`, `FieldDef.valueMap`, `ValidationRule.fields`, `Job.unusedFields` (con su comentario) |
| capabase_core/src/util/chile.ts | M | `parseNumber` y `formatNumber` aceptan `{ keepZeros }` (nuevo tipo `NumberOptions`): un texto conserva los ceros a la derecha. Sin la opción, igual que hoy (C8) |
| capabase_core/src/engine/values.ts | M | `normalizeValue`: equivalencia fija `valueMap` (comparada con `normalizeText`) antes del tipo, y `keepZeros` para number/money con `keepDecimals`; `displayValue` respeta `keepDecimals` (C8, C11) |
| capabase_core/src/engine/data.ts | M | `buildTemplateData`: `keepDecimals` en la etiqueta y `<clave>_corto` solo para `money` (C8, C9, C10 por `faltanYSobran`). Nuevos `isRequiredFor`, `requiredIssue`, `requiredIssues`, `unusedFieldsOf`; `validate` recibe `unused` y no da «Falta …» por esas claves (C1–C4) |
| capabase_core/src/plantillas/matrices.ts | M | `elegir` pasa por `registroElegido` (sin leer bytes) y nuevo `faltantesDeLaElegida` (el `missingTags` guardado de la matriz que se usaría) |
| capabase_core/src/engine/capabase.ts | M | `unusedFields` (null sin matriz que corresponda), `confirmacionesPorMatriz` / `aplicarSinUso`, `aplicarMatriz` y `openJob`; al leer, al guardar la revisión, en `revalidate` y al aprobar se calcula con la matriz vigente; `personIssues` partido en `etiquetasParaPersonas` + `personIssuesFrom` (misma conducta de #93) (C1–C7, C20, C21) |
| capabase_core/src/api/handler.ts | M | `GET jobs/:id` llama a `app.openJob` (C7, C20, C21) |
| capausuario_nicho_juridico/lib/pack.ts | M | `fields` de `suma-precio`, `desglose-subsidio`, `rut-distintos` y `rangos`; `hayUnidad` con la lista de «no hay» para bodega y estacionamiento (usa `normalizeText` del núcleo); `keepDecimals` en los dos dividendos; `valueMap` y ayuda nueva en las tres nacionalidades (el segundo comprador hereda `valueMap`) (C14–C19) |
| capausuario_nicho_juridico/lib/revision-grupos.ts | A | `separarPorMatriz(fields, unusedFields?)` genérica, sin alias `@/` (C23) |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx | M | los grupos salen de `separarPorMatriz`; los de `unusedFields` van en una sección más, «Tu matriz no usa estos datos», con la misma fila (C23) |
| capausuario_nicho_juridico/scripts/construir-plantilla.mjs | M | «de nacionalidad {…nacionalidad}» en comprador, segundo comprador y fiador (C22) |
| capausuario_nicho_juridico/plantillas/escritura-compraventa-mutuo.docx | M | regenerado con `pnpm --filter capausuario_nicho_juridico plantilla` (C19, C22) |

## Criterios → test que lo cubre
- C1–C7 → `capabase_core/test/obligatorios-por-matriz.test.ts` (7/7 verdes).
- C8–C11 → `capabase_core/test/valores-del-pack.test.ts` (4/4 verdes).
- C12–C21 → `capausuario_nicho_juridico/tests/escritura-matriz-numeros.test.ts` (10/10 verdes).
- C19, C24 (expectativas de nacionalidad) → `tests/datos-personas.test.ts`, `lib/segundo-comprador.test.ts`, `tests/flujo-escritura.test.ts` (verdes).
- C22 → los dos `grep -o … | wc -l` imprimen `3` y `3`.
- C23 → `capausuario_nicho_juridico/lib/revision-grupos.test.ts` (verde); los dos `grep -c` imprimen `1` y `1`.
- C24 → `pnpm --filter @capabase/core test`: 135 archivos / 1582 pruebas verdes; `pnpm --filter capausuario_nicho_juridico test`: 48 / 197 verdes; genérico 6 / 14 verdes; `pnpm typecheck` 0; el `git diff origin/dev...HEAD` de C24 filtrado no imprime nada.
- Estándar: `node scripts/fabrica/alcance.mjs verificar 95` → CE1, CE2 y CE3 OK; `base-vigente.mjs revisar --spec` sale 0 (la rama no toca plantillas de producción). `pnpm brain:check` sale 0 (solo los avisos de tamaño de agentes que ya estaban).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **`GET jobs/:id` no guarda el recálculo** (S12 deja elegir): la respuesta trae lo calculado con la vigente y nada se escribe en una lectura. Guardar la revisión y aprobar lo vuelven a calcular con la vigente de su momento, así que aprobar no depende de la lectura (C6, C7, C20). Efecto: el conteo `pendingConfirmations` de la lista de operaciones refleja lo último guardado, no la matriz de este momento, hasta el próximo guardado.
- **`unusedFields` solo se escribe cuando hay matriz que corresponda** (vacía si la matriz usa todo); sin matriz, el campo no queda en el trabajo. Así lo pide `capabase_core/test/texto-largo.test.ts` › «C9 · lo guardado antes abre sin migración» (un registro de antes no gana claves al guardarse), que con la primera versión se puso rojo; C4 acepta «vacío o ausente».
- **`requiresConfirmation` de un campo vacío que vuelve a la matriz:** se recalcula como al leerlo (lo pide si la persona no lo vació a mano, si es obligatorio o de criterio profesional). Fuera de la matriz y vacío, solo lo pide el criterio profesional (ADR-010, C5). Un campo fuera de la matriz con un valor leído dudoso sigue pidiendo confirmación: lo que se quita es solo el «vacío».
- **Orden de los avisos:** cuando cambian los que dependen de la matriz, los «Falta …» van primero y el aviso de persona al final; si no cambian, la lista queda igual.

## Notas fuera del alcance (FA-128, no aplicadas)
- `capausuario_nicho_juridico/lib/field-values.ts` (`toEditable`) muestra un monto con `formatNumber(value, decimals)` sin `keepZeros`: en la pantalla de revisión el dividendo «10.02566400» se ve «10,025664» aunque se guarda y sale en el Word con todos sus ceros. No está en §4; pasarle `{ keepZeros: !!field.keepDecimals }` es una línea si se quiere en otra tarea.
- `capabase_core/README.md` documenta el contrato del pack; no trae aún `keepDecimals`, `valueMap`, `ValidationRule.fields` ni `Job.unusedFields` ni la etiqueta `<clave>_corto` (no está en §4).
- `alcance.mjs verificar 95` imprime «Carril según el diff: sin-ui», pero `alcance.mjs ver 95` da `completo` (toca `revision/page.tsx`): revisores ux y ui incluidos.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
