# Pruebas en rojo · tarea 96

## Criterio → test
`J` = `capausuario_nicho_juridico`.

| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | `capabase_core/test/campos-respaldo.test.ts` | «C1 · la primera clave con valor» | `fila A: expected { value: null … } to match { value: '10', origin: 'catalog' }` |
| C2 | `capabase_core/test/campos-respaldo.test.ts` | «C2 · un vacío opcional no pide confirmación» | `expected requiresConfirmation false, received true` |
| C3 | `J/tests/datos-escritura.test.ts` | «C3 · campos nuevos de la escritura» | `campo mandatario.genero: expected undefined to be defined` |
| C4 | idem | «C4 · proyecto y unidad completos» | `expected [ 'nombre', …(12) ] to deeply equal [ 'nombre', …(26) ]` |
| C5 | idem | «C5 · representante de la mutuaria completo» | `expected [ 'nombre', 'rut', …(6) ] to deeply equal [ …(10) ]` |
| C6 | idem | «C6 · matriz completa sin blancos» | `expected [ 'operacion.numero', … ] to deeply equal ArrayContaining{…}` (faltan los campos) |
| C7 | idem | «C7 · sin los datos quedan en blanco y no estorban» | `campo mandatario.genero: expected undefined to be defined` |
| C8 | idem | «C8 · la frase del mandatario concuerda» | `expected [ undefined, undefined, … ] to deeply equal [ 'don', 'el mandatario', … ]` |
| C9 | idem | «C9 · la frase del representante de la mutuaria concuerda» | `expected [ undefined, undefined ] to deeply equal [ 'doña', 'soltera' ]` |
| C10 | idem | «C10 · el representante de la mutuaria llega a la matriz» | `mutuaria.representanteNacionalidad: expected '[…]: ______' to be '[…]: chilena'` |
| C11 | idem | «C11 · cada unidad propone su superficie» | `inmueble.superficieTerreno: 113.3 y se esperaba 110` |
| C12 | idem | «C12 · banco alzante y apoderado elegidos» | `bancoAlzante: expected 'heuristic' to be 'catalog'` |
| C13 | idem | «C13 · un banco de otra empresa se rechaza» | `promise resolved "{ …(21) }" instead of rejecting` |
| C14 | idem | «C14 · cada dato leído llega a su campo» | `mandatario.genero: expected undefined to be 'Femenino'` |
| C15 | idem | «C15 · el costo de un seguro no llena el costo total del crédito» | `expected { value: '12.5' … } to match { value: null }` |
| C16 | idem | «C16 · sumas por unidad y del mutuo» | `expected [] to have a length of 2 but got +0` |
| C17 | `J/lib/lote.test.ts` | «C17 · lo opcional no falta» | `expected [ Array(1) ] to deeply equal []` |
| C18 | `J/lib/catalog-fields.test.ts` | «C18 · banco propuesto por el proyecto» | `TypeError: proposedRef is not a function` (la spec la crea) |
| C22 | `J/tests/mantenedores-completos.test.ts` | «C22 · bancos y apoderados se eligen solo en la escritura» | `expected [ mutuarias, proyectos ] to deeply equal [ …(4) ]` |

## Comando corrido
- En `capabase_core`: `pnpm exec vitest run test/campos-respaldo.test.ts` → 0 pasados · 2 fallidos.
- En `capausuario_nicho_juridico`: `pnpm exec vitest run tests/datos-escritura.test.ts lib/catalog-fields.test.ts lib/lote.test.ts lib/insumos.test.ts tests/mantenedores-completos.test.ts tests/envio-notaria.test.ts tests/cierre4-integracion.test.ts` → 37 pasados · 17 fallidos (C3–C18 y C22).

Los 37 que pasan son casos anteriores, incluidos los que se relajaron por RO-99 (pasan hoy y deben seguir pasando).

`pnpm typecheck`: solo errores que la construcción resuelve.
- `campos-respaldo.test.ts(19,91)` TS2322 (`field` como lista) y `(20,71)` TS2353 (`blankOk`): los resuelve `types.ts`.
- `lib/catalog-fields.test.ts(6,32)` TS2305 (`proposedRef`): lo resuelve `lib/catalog-fields.ts`.

## Criterios sin test
- C19 · `grep -c "required !== false"` y `grep -c "proposedRef"` sobre `operaciones/nueva/page.tsx` · el nicho no tiene entorno de pruebas de pantallas.
- C20 · los seis `grep -c` de la spec sobre `plantillas/page.tsx` y `capabase_core/README.md` · texto de pantalla y documentación.
- C21 · los cuatro comandos de la spec (`Textarea`, `<Table`, `"enum"`, `git diff --stat` de la revisión) · sin `jsdom`.
- C22 (parte de comando) · `pnpm --filter capausuario_nicho_juridico test` y `grep -c "solo se mantienen" capausuario_nicho_juridico/tests/mantenedores-completos.test.ts` → `0`.

## Notas para el constructor
- La matriz T lleva, además de las claves de la spec, `{mandatario.nombre}`: la ODE de muestra trae mandatario y sin esa etiqueta `requiredPeople` (#93) impide aprobar.
- C3 exige que los 4 `mutuaria.representante*` queden en `pack.fields` justo después de `mutuaria.representanteRut`, y `alzante.X` / `apoderado.X` con `fromCatalog.field` igual a `X`.
- C14 y los caminos completos de C6, C7, C10 y C12 no se pueden ver en verde antes de construir; si alguno choca con el comportamiento real del lector, repórtalo en vez de cambiar el test.

## Candado (el constructor no puede editarlos)
- `capabase_core/test/campos-respaldo.test.ts`
- `capausuario_nicho_juridico/tests/datos-escritura.test.ts`
- `capausuario_nicho_juridico/tests/mantenedores-completos.test.ts`
- `capausuario_nicho_juridico/tests/envio-notaria.test.ts`
- `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts`
- `capausuario_nicho_juridico/lib/lote.test.ts`
- `capausuario_nicho_juridico/lib/insumos.test.ts`
- `capausuario_nicho_juridico/lib/catalog-fields.test.ts`

## Vuelta 2 · pendiente del aprobador (probador-rojo)

| Cn | Archivo de test | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C2 | `capabase_core/test/campos-respaldo.test.ts` | «C2 · un vacío opcional sigue sin pedir confirmación después de revisar otro campo» | `x.c: expected { value: null, … } to match object { value: null, … }` · `requiresConfirmation` esperado `false`, recibido `true` |

- Se agregan al pack de prueba `x.c` (`blankOk` + `humanReview`), `x.d` (`blankOk` + `required`) y sus gemelos sin `blankOk`, `x.e` y `x.f`, que deben seguir pidiendo confirmación. Ningún caso anterior cambia sus aserciones.
- Comando, en `capabase_core`, sobre el código de la vuelta 1: `pnpm exec vitest run test/campos-respaldo.test.ts` → 2 pasados · 1 fallido.
- `pnpm typecheck` en la raíz: sin errores.
- Candado: sin cambios en la lista; solo se tocó `capabase_core/test/campos-respaldo.test.ts`.
