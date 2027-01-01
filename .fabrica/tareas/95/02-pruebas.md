# Pruebas en rojo · tarea 95

## Aviso para el director (fuera de §4 de la spec)
`capausuario_nicho_juridico/tests/flujo-escritura.test.ts` (línea 107) fija «MUÑOZ**, chilena, soltera» sobre el modelo de
ejemplo. Con «de nacionalidad {…}» (C22, S10) esa expectativa se rompe, y ni §4 ni C24 la listan (RO-99). Se cambió
a «**, de nacionalidad chilena, soltera». Falta sumar ese archivo a §4 de `01-spec.md`; si no, CE1 falla en la auditoría.
El filtro de C24 sigue sin imprimir nada (las líneas quitadas contienen «chilen»), pero son tres expectativas, no dos.

## Criterio → test
| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | capabase_core/test/obligatorios-por-matriz.test.ts | «C1 · …» | `expected [ { level: 'error', …(3) } ] to deeply equal []` |
| C2 | idem | «C2 · …» | `expected undefined to deeply equal []` (falta `unusedFields`) |
| C3 | idem | «C3 · …» | `expected undefined to deeply equal []` |
| C4 | idem | «C4 · …» | pasa hoy: guarda de regresión |
| C5 | idem | «C5 · …» | `expected [ { level: 'error', …(3) } ] to deeply equal []` |
| C6 | idem | «C6 · …» | `expected undefined to deeply equal [ 'rut' ]` |
| C7 | idem | «C7 · …» | `expected undefined to deeply equal [ 'rut' ]` |
| C8 | capabase_core/test/valores-del-pack.test.ts | «C8 · …» | `expected '10.025664' to be '10.02566400'` |
| C9 | idem | «C9 · …» | `expected [ '250,00', undefined ] to deeply equal [ '250,00', '250' ]` |
| C10 | idem | «C10 · …» | `expected [ 'precio_corto' ] to not include 'precio_corto'` |
| C11 | idem | «C11 · …» | `expected 'CHILENO' to be 'chilena'` |
| C12 | capausuario_nicho_juridico/tests/escritura-matriz-numeros.test.ts | «C12 · …» | `to not include 'Falta deslindes'` |
| C13 | idem | «C13 · …» | pasa hoy: guarda de regresión |
| C14 | idem | «C14 · …» | `expected [] to deeply equal ArrayContaining{…}` (`fields` de las reglas) |
| C15 | idem | «C15 · …» | «No tiene» da `tieneBodega: true` |
| C16 | idem | «C16 · …» | `not to contain 'Se incluye la bodega'` |
| C17 | idem | «C17 · …» | `to match object { keepDecimals: true }` |
| C18 | idem | «C18 · …» | `'Precio: 250,00 / ______'` (no existe `precio_corto`) |
| C19 | idem | «C19 · …» | `expected [ 'chileno', 'Chileno', 'peruano' ] to deeply equal [ 'chilena', … ]` |
| C19, C24 | tests/datos-personas.test.ts | «C8 · la escritura escribe el régimen del fiador» | `to contain 'don Fiador Prueba, de nacionalidad ch…'` |
| C19, C24 | lib/segundo-comprador.test.ts | «C5 · … segundo comprador» | `to contain 'doña … , de nacionalidad chilena'` |
| C19, C24 | tests/flujo-escritura.test.ts | «C25 · …» | idem |
| C20 | tests/escritura-matriz-numeros.test.ts | «C20 · …» | `GET` trae el aviso del fiador: `to not include 'La operación tiene fiador…'` |
| C21 | idem | «C21 · …» | `expected [] to deep equally contain ObjectContaining{…}` |
| C23 | capausuario_nicho_juridico/lib/revision-grupos.test.ts | «C23 · …» | `Cannot find module './revision-grupos'` (la spec lo crea) |

## Contrato que fija el test de C23 (la spec no nombra la función)
`lib/revision-grupos.ts` exporta `separarPorMatriz(fields, unusedFields?: string[])` y devuelve
`{ grupos: Array<[string, Campo[]]>, fueraDeMatriz: Campo[] }`: `grupos` como hoy (por `group ?? "Otros datos"`, en el orden
recibido, sin grupos vacíos). Debe ser genérica o tipada con `FieldDef`/`PackField` e importar sin el alias `@/` en
tiempo de ejecución (vitest no lo resuelve; `import type` sí sirve).

## Comando corrido
- `pnpm exec vitest run test/obligatorios-por-matriz.test.ts test/valores-del-pack.test.ts` (en `capabase_core/`) → 1 pasado
  (C4) · 10 fallidos.
- `pnpm exec vitest run tests/escritura-matriz-numeros.test.ts lib/revision-grupos.test.ts tests/datos-personas.test.ts
  lib/segundo-comprador.test.ts tests/flujo-escritura.test.ts` (en `capausuario_nicho_juridico/`) → 21 pasados · 12
  fallidos, más `revision-grupos.test.ts` que no carga (módulo que crea la spec). Fallan por la aserción.
- `pnpm typecheck` → solo `capausuario_nicho_juridico`: TS2307 de `./revision-grupos` y tres TS7006/TS7031 que se derivan de
  él; desaparecen al crear el módulo con tipos.
- Sonda temporal (ya retirada): los tramos posteriores a la primera aserción de C12, C14, C16, C18, C19 y C20 (aprobar y
  generar con esos datos) corren con el código de hoy.

## Criterios sin test
- C22 · los dos `grep -o … | wc -l` de la spec, sobre `scripts/construir-plantilla.mjs` · es texto de un script; el `.docx`
  regenerado lo prueba C19.
- C23 (parte de pantalla) · los dos `grep -c` de la spec sobre `revision/page.tsx` · imprimen `1` y `1`.
- C24 · `pnpm --filter @capabase/core test`, `pnpm --filter capausuario_nicho_juridico test`, `pnpm typecheck` y el `git diff`
  filtrado · es el gate.

## Candado (el constructor no puede editarlos)
- capabase_core/test/obligatorios-por-matriz.test.ts
- capabase_core/test/valores-del-pack.test.ts
- capausuario_nicho_juridico/tests/escritura-matriz-numeros.test.ts
- capausuario_nicho_juridico/lib/revision-grupos.test.ts
- capausuario_nicho_juridico/tests/datos-personas.test.ts
- capausuario_nicho_juridico/lib/segundo-comprador.test.ts
- capausuario_nicho_juridico/tests/flujo-escritura.test.ts
