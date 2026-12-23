# Pruebas · tarea 65 · bloque 8/9 · RF-21 y RF-23 (cobro: detalles de la tanda 1)

Estado: rojo confirmado. Las pruebas del núcleo van en `capabase_core/test/` (skill `reglas-proyecto`, gana sobre las
co-ubicadas).

## RF-21 · `capabase_core/test/cobro-mercadopago.test.ts` (describe «#65 RF-21 · contratar un plan manual …»)

| Cn | Caso | Falla con |
|---|---|---|
| C1 | `#65 RF-21 · C1 · contratar un plan manual anula el intento sin pagar` | `expected [] to deeply equal [ …(2) ]` (no hay GET ni PUT) |
| C2 | `… C2 · plan manual con el intento ya cancelado se marca sin PUT` | `expected [] to deeply equal [ Array(1) ]` |
| C3 | `… C3 · plan manual anula solo lo sin pagar de la pasarela elegida` | `expected [] to deeply equal [ …(2) ]` |
| C4 | `… C4 · desde impago, un plan manual anula también la pagada` | `expected [] to deeply equal [ …(2) ]` |
| C5 | `… C5 · si falla anular con plan manual, 502 y no se contrata` | `500: expected 200 to be 502` |
| C6 | `… C6 · sin pasarela elegida no se anula nada` | pasa hoy (control: no regresión) |
| C7 | `… C7 · en pago_pendiente con la pagada cancelada, un plan manual anula solo el intento sin pagar` | `expected 409 to be 200` (guarda de RF-23) |

C8 (RO-99), hecho en este paso: «#63 RF-21 · C14» sin su caso (c) y sin «o el plan va a mano». Los cuatro primeros greps de
C8 dan `0`, `1`, `2`, `7`; el quinto, contra `origin/dev` con el árbol de trabajo, da `0`.

## RF-23 · `capabase_core/test/cobro-cancelada-en-proveedor.test.ts` (nuevo)

| Cn | Caso (nombre literal de la spec) | Falla con |
|---|---|---|
| C1 | `C1 · reanudar una suscripción que la pasarela canceló …` | `expected 200 to be 409` |
| C2 | `C2 · en mora, suspendida o con el período vencido …` | recibe «Tu plan no tiene una cancelación pendiente» en vez de `VOLVER` |
| C3 | `C3 · sin la pagada cancelada, reanudar sigue como antes` | pasa hoy (control) |
| C4 | `C4 · el rol se mira antes que la suscripción cancelada` | pasa hoy (control) |
| C5 | `C5 · con Mercado Pago, reanudar una suscripción cancelada no llama a la pasarela` | `expected 200 to be 409` |
| C6 | `C6 · en mora con la pagada cancelada se contrata de inmediato` | `expected 409 to be 200` |
| C7 | `C7 · activa con la pagada cancelada espera hasta el fin del período …` | recibe `YA` en vez de `HASTA("10 de enero de 2027")` |
| C8 | `C8 · el plan contratado tras la cancelación de la pasarela no hereda la cancelación` | `a: período vencido: expected 409 to be 200` |
| C9 | `C9 · la cuenta dice cuándo se puede volver a contratar` | `a: en mora: expected undefined to be true` |
| C10 | `C10 · la renovación de una suscripción cancelada sigue con cancelación y no se reanuda` | `expected 200 to be 409` |
| C11 | `C11 · un pago de la suscripción cancelada reactiva una suspendida …` | pasa hoy (confirmación de (d): ya construido) |

## RF-23 · `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`

| Cn | Caso | Falla con |
|---|---|---|
| C13 | `#65 RF-23 · C13 · con la suscripción cancelada en el proveedor, elegir un plan contrata` | la tarjeta «Profesional» aún tiene el botón «Tu plan» |
| C14 | `#65 RF-23 · C14 · error al volver a contratar y, sin la marca, en mora se sigue cambiando de plan` | no existe «Continuar al pago» (abre Cambiar plan) |

## Comandos y resumen
- `pnpm exec vitest run test/cobro-cancelada-en-proveedor.test.ts test/cobro-mercadopago.test.ts` (en `capabase_core/`):
  75 casos, 61 pasados, 14 fallidos (8 de RF-23 y 6 de RF-21).
- `pnpm exec vitest run src/contenedores/configuracion-plan.test.tsx` (en `capa_estructura_sass/`): 27 casos, 25 pasados,
  2 fallidos (C13 y C14).
- `pnpm typecheck` (raíz): los cuatro proyectos terminan sin errores.

## Vuelta 2 · pendiente del aprobador (pago manual tras la cancelación de la pasarela)

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C16 (S6 extendido al pago manual) | `capabase_core/test/cobro-cancelada-en-proveedor.test.ts` | `C16 · el pago manual del plan contratado tras la cancelación de la pasarela no hereda la cancelación` | `cancelarAlFinal: expected [ 'id', 'orgId', 'planId', …(8) ] to not include 'cancelarAlFinal'` |

- `pnpm exec vitest run test/cobro-cancelada-en-proveedor.test.ts` (en `capabase_core/`): 12 casos, 11 pasados,
  1 fallido (C16). C1–C11 no cambiaron.
- `pnpm typecheck` (raíz): los cuatro proyectos terminan sin errores.
- Las aserciones posteriores a la que falla se comprobaron con una copia temporal (ya borrada) que quitaba las tres claves
  tras el pago: C16 pasó entero.

## Cn sin test
- RF-21 · C8 y C9, RF-23 · C12 y C15: son comandos (grep y suites enteras) que la spec fija como verificación; miden qué
  cambió o la suite completa, no un comportamiento. RF-23 · C12 hoy da `0` (los textos no existen) y debe dar `1`.

## Candado
- `capabase_core/test/cobro-mercadopago.test.ts`
- `capabase_core/test/cobro-cancelada-en-proveedor.test.ts`
- `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`
