# Pruebas en rojo · tarea 65 · bloque 2/9 (RF-59, RF-60)

## Criterio → test

Archivos: `S` = `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` ·
`D` = `capausuario_nicho_juridico/tests/datos-personas.test.ts` · `R` = `capabase_core/test/rut-palabras.test.ts`.

### RF-59
| Cn | Archivo | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | S | «C1 · el segundo comprador tiene los mismos datos y reglas que el primero» | `comprador2.nombre: expected undefined to be defined` |
| C2 | S | «C2 · interruptor, orden y plantillas» | `expected undefined to match object { type: 'boolean', … }` |
| C3 | S | «C3 · la muestra no tiene segundo comprador y se confirma» | `expected undefined to match object { value: 'false', … }` |
| C4 | S | «C4 · faltan datos del segundo comprador y no se aprueba» | `expected [] to deeply equal ArrayContaining{…}` |
| C5, C6, C7, C10, C12 | S | «C5 · …», «C6 · …», «C7 · …», «C10 · …», «C12 · …» | `expected undefined to be 'PEDRO PRUEBA DOS'` (el dato cargado no se guarda) |
| C8 | S | «C8 · datos guardados sin segundo comprador salen igual» | pasa hoy: guarda de regresión (el criterio pide «igual que hoy») |
| C9 | S | «C9 · la plantilla no deja párrafos vacíos sin segundo comprador» | `expected [ 'vendedor.nombre', …(142) ] to include 'comprador2.nombre'` |
| C11 | S | «C11 · el informe final nombra a los dos deudores» | `título «I. Deudores»: expected -1 to be greater than or equal to 0` |
| C13 | S | «C13 · los dos cotejos incluyen al segundo comprador» | `visto-bueno: comprador.nombre: … to include 'comprador2.nombre'` |
| C15 | S | «C15 · la cédula del segundo comprador sigue la regla del primero» | `expected undefined to be 'cédula de identidad para extranjeros'` |

### RF-60
| Cn | Archivo | Caso | Falla con (≤ 3 líneas) |
|---|---|---|---|
| C1 | D | «C1 · tipo de cédula de las cuatro personas» | `comprador.tipoCedula: expected undefined to match object { type: 'enum' }` |
| C2 | D | «C2 · texto de cada cédula» | `expected undefined to be 'cédula nacional de identidad'` |
| C3 | D | «C3 · cédula sin dato queda en blanco» | `expected undefined to be '______'` |
| C5 | D | «C5 · la escritura de ejemplo escribe la cédula elegida» | `to contain 'empleada, cédula de identidad para extranjeros número '` |
| C6 | D | «C6 · régimen y cónyuge del fiador» | `expected undefined to match object { type: 'enum', … }` |
| C7 | D | «C7 · fiador casado exige régimen y confirmar al cónyuge» | `expected [] to include 'Falta régimen matrimonial del fiador'` |
| C8 | D | «C8 · la escritura escribe el régimen del fiador» | `expected undefined to be 'Separación total de bienes'` |
| C9 | R | «C9 · RUT en palabras» | `palabras de 11.111.111-1: expected undefined to be 'once millones …'` |
| C10 | D | «C10 · RUT en palabras disponible en la escritura» | falla en `rut_palabras` (hoy `undefined`) |

`flujo-escritura.test.ts` (C25 del bloque 1) solo suma `comprador.tipoCedula` «Nacional» (RF-60 §4, RO-99): sigue en verde.

## Comandos corridos
- `capausuario_nicho_juridico`: `pnpm exec vitest run lib/segundo-comprador.test.ts tests/datos-personas.test.ts tests/flujo-escritura.test.ts tests/informe-final.test.ts`
  → 4 pasados (C8 de RF-59, flujo C25, 2 de informe final) · 21 fallidos (25).
- `capabase_core`: `pnpm exec vitest run test/rut-palabras.test.ts` → 0 pasados · 1 fallido.
- `pnpm typecheck` en el nicho jurídico y en `capabase_core`: sin errores.

## Criterios sin test
- RF-59 · C14 · `pnpm --filter capausuario_nicho_juridico exec vitest run tests/flujo-escritura.test.ts tests/informe-final.test.ts`
  → código 0, 3 pasadas (hoy pasa) · mide pruebas que ya existen.
- RF-60 · C4 · los dos `grep -c` de la spec sobre `construir-plantilla.mjs` (esperado `2` y `4`) · mide el texto del script.
- RF-60 · C11 · los tres `grep` de la spec sobre `plantillas/page.tsx` y `capabase_core/README.md` · texto de ayuda.

## Para el constructor
- Las pruebas que aprueban suben `plantillas/escritura-compraventa-mutuo.docx` como matriz vigente: hay que regenerarla.
- C5 de RF-59 compara la cantidad de `______` con y sin segundo comprador: la plantilla no puede agregar blancos.

## Candado
- `capabase_core/test/rut-palabras.test.ts` (nuevo)
- `capausuario_nicho_juridico/lib/segundo-comprador.test.ts` (nuevo)
- `capausuario_nicho_juridico/tests/datos-personas.test.ts` (nuevo)
- `capausuario_nicho_juridico/tests/flujo-escritura.test.ts` (modificado)

## Vuelta 2 · pendiente del aprobador
En `S`, `abiertas` del caso C9 pasa de `let` a `const`; ninguna comprobación cambia.
- `pnpm --filter capausuario_nicho_juridico lint` → código 0, 0 errores, 2 avisos `no-unused-vars` (líneas 292-293).
- `pnpm exec vitest run lib/segundo-comprador.test.ts` (nicho jurídico) → 14 pasados · 0 fallidos.
- `pnpm typecheck` → código 0. `pnpm --filter capausuario_nicho_juridico build` → código 0.
