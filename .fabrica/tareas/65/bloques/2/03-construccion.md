# Construcción · tarea 65 · bloque 2/9 (RF-59, RF-60) · vuelta 2
Estado: LISTA

## Archivos de esta vuelta
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| (ninguno de código) | — | El único pendiente del aprobador es un cambio en un test del candado (`capausuario_nicho_juridico/lib/segundo-comprador.test.ts:313`, `let` → `const`); lo aplicó el probador-rojo en `5e4b9c6`, como pedía el pendiente («[probador-rojo]»). El constructor no toca tests del candado. Esta vuelta solo verifica |

## Archivos del bloque (vuelta 1, sin cambios ahora)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capausuario_nicho_juridico/lib/pack.ts | M | RF-60: `TIPOS_CEDULA`, tipo de cédula de comprador, cónyuge, fiador y mandatario; régimen y cónyuge del fiador casado; `cedulaTexto()`. RF-59: gemelos `comprador2.*` con el interruptor `comprador2.tiene`, `prepararComprador()` para los dos, nombre de archivo, informe «I. Deudores», `INFORME_CIERRE_FIELDS` y los dos cotejos; `derivedTags` con las etiquetas nuevas |
| capausuario_nicho_juridico/scripts/construir-plantilla.mjs | M | RF-60: las 4 cédulas con `{…cedulaTexto} número {…rut}`. RF-59: segundo comprador dentro de `{#comprador2.tiene}…{/comprador2.tiene}`, plural con sufijos condicionales |
| capausuario_nicho_juridico/plantillas/escritura-compraventa-mutuo.docx | M | regenerada con `pnpm --filter capausuario_nicho_juridico plantilla` |
| capabase_core/src/util/chile.ts | M | `rutToWords()` puro |
| capabase_core/src/engine/data.ts | M | caso `rut` en `buildTemplateData`: `x_palabras` = `rutToWords` |
| capabase_core/README.md | M | `{clave_palabras}` nombra los RUT |
| capausuario_nicho_juridico/app/(app)/plantillas/page.tsx | M | ayuda: `{comprador.cedulaTexto}` y `{comprador.rut_palabras}` |

## Pendientes del aprobador
- `segundo-comprador.test.ts:313` `let abiertas` → `const abiertas` · atendido por el probador-rojo en `5e4b9c6` (solo esa línea; ninguna comprobación del caso C9 cambia). Verificado sobre ese sha:
  - `pnpm --filter capausuario_nicho_juridico lint` → código 0, 0 errores, 2 avisos `no-unused-vars` (292:25, 293:25), que no fallan.
  - `pnpm --filter capausuario_nicho_juridico build` → código 0.
  - El gate completo y los 4 revisores sobre el sha nuevo son de las etapas 4 y 5.

## Criterios → test que lo cubre
Verde en esta vuelta: `pnpm exec vitest run lib/segundo-comprador.test.ts tests/datos-personas.test.ts tests/flujo-escritura.test.ts tests/informe-final.test.ts tests/matrices.test.ts` (nicho jurídico) → 5 archivos, 28/28; `pnpm exec vitest run test/rut-palabras.test.ts` (núcleo) → 1/1. `pnpm typecheck` → código 0 en los 4 paquetes.

**RF-59**
- C1–C13, C15 → `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` › «C1 · …» a «C15 · …»
- C14 → `tests/flujo-escritura.test.ts` y `tests/informe-final.test.ts` del nicho jurídico (verdes)

**RF-60**
- C1, C2, C3, C5, C6, C7, C8, C10 → `capausuario_nicho_juridico/tests/datos-personas.test.ts`
- C9 → `capabase_core/test/rut-palabras.test.ts` › «C9 · RUT en palabras»
- C4 → los `grep -c` de la spec sobre `construir-plantilla.mjs` (`2` y `4`, sin cambios desde la vuelta 1)
- C11 → los `grep` de la spec sobre `plantillas/page.tsx` y `capabase_core/README.md` (sin cambios desde la vuelta 1)

`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/65/01-spec.md` → código 0 («SIN PLANTILLAS»).

## Desvíos
- Ninguno en esta vuelta. Los de la vuelta 1 siguen igual: `prepararComprador()` compartido por los dos compradores; `derivedTags` con las etiquetas nuevas y su origen; etiquetas «Tipo de cédula del comprador» y «Tipo de cédula del cónyuge», que la spec no fija.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Los avisos `no-unused-vars` de `segundo-comprador.test.ts:292-293` (`_d`, `_d2`) no fallan el lint; quedan a juicio del aprobador.

## Notas fuera de alcance (FA-128)
- La ayuda de Plantillas (`CONDITIONALS` de `page.tsx`) no menciona `{#comprador2.tiene}…{/comprador2.tiene}` ni `{comprador2.*}`; podría ir en INT-1.
- `fiador.regimen` y `comprador2.regimen` quedan activos si su interruptor vuelve a «false» tras cargar «Casado(a)» (`isFieldActive` sin cadena): la aprobación pediría un régimen que no se usa. Corregirlo toca el núcleo (riesgo alto) y no entra en este bloque.
