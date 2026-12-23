# Construcción · tarea 65 · bloque 2/9 (RF-59, RF-60) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capausuario_nicho_juridico/lib/pack.ts | M | RF-60: `TIPOS_CEDULA`; `comprador.tipoCedula` (obligatorio), `comprador.conyugeTipoCedula` (si «Casado(a)»), `fiador.tipoCedula` (obligatorio si hay fiador), `mandatario.tipoCedula` (opcional); `fiador.regimen`, `.conyuge`, `.conyugeRut` (si el fiador es «Casado(a)», de confirmación obligatoria); `cedulaTexto()` y régimen del fiador en su `estadoCivilTexto`. RF-59: el comprador pasa a una lista `comprador` y de ella se generan los gemelos `comprador2.*` (mismo tipo, opciones, unidad, decimales, `required`, `humanReview`, `showIf` trasladado, grupo «Segundo comprador», sin alias, etiquetas de §3 SÍ) más el interruptor `comprador2.tiene`; van entre el comprador y `fiador.tiene`. `prepararComprador()` deriva lo mismo para los dos (don/doña, domiciliado/a, estado civil con régimen, comparecencia del cónyuge, textos de cédula); el segundo solo con `tiene`. Nombre de archivo «{1} y {2}» (S4), informe «I. Deudores» con dos filas (S5), `INFORME_CIERRE_FIELDS` y los dos cotejos con `comprador2.*` (S8). `derivedTags` declara las etiquetas nuevas con su campo de origen (regla del bloque 1 · respuesta INT-1 · P1) |
| capausuario_nicho_juridico/scripts/construir-plantilla.mjs | M | RF-60: las 4 cédulas pasan a `{…cedulaTexto} número {…rut}`. RF-59: segundo comprador en portada, comparecencia, cónyuge (sociedad conyugal), COMPRAVENTA, MUTUO y firmas, siempre dentro de `{#comprador2.tiene}…{/comprador2.tiene}`; el plural solo con sufijos condicionales («quien{#…}es{/…}»), así con un comprador el texto queda igual; las aperturas y cierres de varios párrafos van solos en su párrafo (`solo()`) |
| capausuario_nicho_juridico/plantillas/escritura-compraventa-mutuo.docx | M | regenerada con `pnpm --filter capausuario_nicho_juridico plantilla` |
| capabase_core/src/util/chile.ts | M | `rutToWords()` puro: cuerpo con `integerToWords`, «guion», dígito en palabras («k» si es K); vacío o dígito inválido → `null` |
| capabase_core/src/engine/data.ts | M | caso `rut` en `buildTemplateData`: `x` igual que antes (`displayValue`) y `x_palabras` = `rutToWords` |
| capabase_core/README.md | M | la línea de `{clave_palabras}` nombra los RUT |
| capausuario_nicho_juridico/app/(app)/plantillas/page.tsx | M | ayuda: `{comprador.cedulaTexto}` entre las derivadas y `{comprador.rut_palabras}` en «Montos, superficies, fechas y RUT» |

## Criterios → test que lo cubre
Verde en local: `pnpm exec vitest run lib/segundo-comprador.test.ts tests/datos-personas.test.ts tests/flujo-escritura.test.ts tests/informe-final.test.ts tests/matrices.test.ts` (nicho jurídico, 28/28) y `pnpm exec vitest run test/rut-palabras.test.ts` (núcleo, 1/1).

**RF-59**
- C1–C13, C15 → `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` › «C1 · …» a «C15 · …» (13 casos, verdes)
- C14 → `pnpm --filter capausuario_nicho_juridico exec vitest run tests/flujo-escritura.test.ts tests/informe-final.test.ts` → 2 archivos, 3 pruebas pasadas, código 0

**RF-60**
- C1, C2, C3, C5, C6, C7, C8, C10 → `capausuario_nicho_juridico/tests/datos-personas.test.ts` (8 casos, verdes)
- C9 → `capabase_core/test/rut-palabras.test.ts` › «C9 · RUT en palabras» (verde)
- C4 → `grep -c "cédula nacional de identidad número {" …/construir-plantilla.mjs` = `2`; el `grep -cE` de los 4 patrones = `4`
- C11 → `grep -c "{comprador.cedulaTexto}" …/plantillas/page.tsx` = `1`; `grep -c "{comprador.rut_palabras}" …` = `1`; `grep -n "clave_palabras" capabase_core/README.md` → línea 48 con «RUT»

**Regresión:** suites completas en verde: nicho jurídico 19 archivos / 67 pruebas; `capabase_core` 85 / 1019; `capa_estructura_sass` 53 / 289. `pnpm typecheck` sin errores en los 4 paquetes. `brain:check` con 0 errores. `base-vigente.mjs revisar` → 0 («SIN PLANTILLAS»).
**Plantilla con un comprador:** renderizada con el mismo `parser` de `fillDocxTemplate`, da 33 párrafos y 8 vacíos, igual que la de `HEAD` (no suma párrafos vacíos); con dos compradores, «quienes compran, aceptan y adquieren» y «quienes declaran recibirla».

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `prepareEscritura`: lo del primer comprador pasa a `prepararComprador()`, que se llama también para el segundo. RF-60 §3 NO dice «no se refactoriza … el resto de `prepareEscritura`»; lo hice porque RF-59 pide «la misma regla» para los dos y una copia de esas 6 líneas podría separarse con el tiempo. La salida del primer comprador no cambia (C8 y `flujo-escritura` verdes).
- `derivedTags` suma `comprador.cedulaTexto`, `comprador.conyugeCedulaTexto`, `fiador.cedulaTexto`, `mandatario.cedulaTexto`, `fiador.regimen` como origen de `fiador.estadoCivilTexto` y las derivadas de `comprador2.*`. RF-60 §3 NO deja la regla de «faltan» a RF-58/INT-1, pero el comentario del pack (bloque 1) exige declarar aquí cada etiqueta que sume `prepareEscritura`, y la tabla de RF-60 §6 da su origen. INT-1 lo prueba.
- Etiqueta de `comprador.tipoCedula`: «Tipo de cédula del comprador»; de `comprador.conyugeTipoCedula`: «Tipo de cédula del cónyuge». La spec no las fija.

## Tests que creo mal (no los toqué: decide el aprobador)
- `capausuario_nicho_juridico/lib/segundo-comprador.test.ts:313` · `let abiertas` nunca se reasigna: `pnpm --filter capausuario_nicho_juridico lint` falla con `prefer-const` (error) y `lint` es un paso del gate completo. Las líneas 292–293 dan además 2 avisos `no-unused-vars` (`_d`, `_d2`), que no fallan. Propongo cambiar `let` por `const` en la línea 313, sin tocar ninguna comprobación. Fuera de esa prueba, mis archivos no dan errores de lint.

## Notas fuera de alcance (FA-128)
- La ayuda de Plantillas (`CONDITIONALS` de `page.tsx`) no menciona `{#comprador2.tiene}…{/comprador2.tiene}` ni `{comprador2.*}`. Le serviría a quien convierte una matriz real, pero RF-59 no tiene `page.tsx` en su §4. Podría ir en INT-1.
- `fiador.estadoCivil` «Casado(a)» guardado con `fiador.tiene` «false» deja activo `fiador.regimen` (R3 de RF-60, `isFieldActive` sin cadena). Lo mismo pasa con `comprador2.regimen` si `comprador2.tiene` vuelve a «false» después de cargar «Casado(a)», y entonces la aprobación pide un régimen que no se usa. Corregirlo toca el núcleo (riesgo alto) y no entra en este bloque.
