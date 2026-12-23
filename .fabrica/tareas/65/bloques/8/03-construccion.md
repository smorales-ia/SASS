# Construcción · tarea 65 · bloque 8/9 (RF-21, RF-23) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/plataforma/suscripciones.ts | M | Vuelta 2 (pendiente [rev-codigo]): en `pagoConfirmado`, la rama sin `pagado` (pago manual) suelta la pagada que la pasarela canceló cuando `canceladaEnPasarela(x)`: borra `cancelarAlFinal`, `suscripcionExterna` y `suscripcionExternaCancelada` dentro del mismo `cambiar`; después, como antes, `planProximo` pasa a `planId`. Comentario JSDoc y el de la marca de la línea final al día. La rama del intento (S6) y la de renovación (punto (d)) no cambian. Vuelta 1 (sigue): `canceladaEnPasarela`, `puedeVolverAContratar` y S6 en la rama del intento |
| capabase_core/src/cobro/cambios.ts | M | Vuelta 1, sin cambios en esta vuelta: literales del 409 (S1), `reglaReanudar` con la pagada cancelada, `cerrarCancelacionVencida` con la función común |
| capabase_core/src/cobro/contratar.ts | M | Vuelta 1, sin cambios: guarda con `puedeVolverAContratar`, 409 `canceladaHasta`; RF-21 `proveedorElegido` |
| capabase_core/src/engine/capabase.ts | M | Vuelta 1, sin cambios: `subscribe` pasa `proveedorElegido` |
| capabase_core/src/plataforma/cuenta.ts | M | Vuelta 1, sin cambios: `volverAContratar` |
| capabase_core/src/types.ts | M | Vuelta 1, sin cambios: `Cuenta.volverAContratar?: true` |
| capa_estructura_sass/src/contenedores/configuracion-plan.tsx | M | Vuelta 1, sin cambios: `enCurso` falso con `cuenta.volverAContratar` |

## Criterios → test que lo cubre
Verde en local (vuelta 2): `pnpm exec vitest run test/cobro-cancelada-en-proveedor.test.ts test/cobro-morosidad-cierre.test.ts
test/cobro-mercadopago.test.ts` (en `capabase_core/`) → 3 archivos, 90/90 · `pnpm --filter @capabase/core test` → 91 archivos,
1098 casos, código 0 · `pnpm --filter capausuario_nicho_juridico test` → 26 archivos, 97 casos · `pnpm typecheck` → los cuatro
proyectos «Done».

RF-21 (`capabase_core/test/cobro-mercadopago.test.ts`, describe «#65 RF-21 · …»):
- C1 a C7 → «#65 RF-21 · C1 · …» a «… C7 · …», verdes
- C8 → los cinco grep de la vuelta 1 (`0`, `1`, `2`, `7`, `0`); esta vuelta no toca esos textos
- C9 → suite del núcleo, typecheck y jurídico en verde (arriba)

RF-23 (`capabase_core/test/cobro-cancelada-en-proveedor.test.ts`):
- C1 a C11 → «C1 · …» a «C11 · …», verdes y sin cambios
- C16 (pendiente de la vuelta 1) → «C16 · el pago manual del plan contratado tras la cancelación de la pasarela no hereda la cancelación», verde
- C12 → `grep -rl "fue cancelada en el proveedor de cobro" capabase_core/src | wc -l` → `1`
- C13, C14 → `configuracion-plan.test.tsx` (sin cambios en esta vuelta; verdes en la vuelta 1 y en el gate)
- C15 → suites y typecheck en verde (arriba); la de `@capabase/estructura` la repite el gate (esta vuelta no toca esa capa)

Otros: `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/65/01-spec.md` → 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 1 → vuelta 2)
- [rev-codigo] `suscripciones.ts` `pagoConfirmado`, pago manual con la pagada cancelada → atendido: la rama `else` (sin
  `pagado`) suelta las tres claves si `canceladaEnPasarela(x)`, dentro del mismo `cambiar`; comentario de las líneas 145-162 y el
  de la marca final ajustados. Verificado: C16 en verde; «C13 · un cobro de la suscripción que la pasarela ya informó
  cancelada…» de `cobro-morosidad-cierre.test.ts` (con su control de pago manual) y RF-23 · C8, C10 y C11 siguen en verde.
- [probador-rojo] caso C16 → lo escribió el probador-rojo (fila nueva en `02-pruebas.md`); no lo toqué. Pasa de rojo a verde.

## Desvíos
- S6 se extiende al pago manual (pedido del aprobador): el plan que se paga a mano tampoco hereda la cancelación de la pagada
  que la pasarela canceló. Además de `cancelarAlFinal` se borran `suscripcionExterna` y `suscripcionExternaCancelada`, porque la
  cuenta pasa a `manual` y ya no tiene suscripción de pasarela que renovar; así `canceladaEnPasarela` queda falsa, `GET account`
  no trae `volverAContratar` y `subscribe` en `activa` responde `YA`.
- Se aplica en toda la rama sin `pagado`, con o sin `planProximo` (el pendiente nombra la rama entera): un pago manual de la
  cuenta con la pagada cancelada siempre deja la cuenta en `manual`.
- Vuelta 1 (siguen): `contratar.ts` importa `canceladaHasta` de `cambios.ts` (los dos literales del 409 en un archivo, C12, S1);
  la comprobación de la pagada cancelada va dentro de `reglaReanudar`.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- `cambiarPlan` y `cancelarPlan` sobre una pagada cancelada en la pasarela siguen como hoy (spec RF-23 §3 NO); ver la vuelta 1.
- Deuda que el aprobador descartó para otra tarea: `plan-actual.tsx` sigue ofreciendo «Reanudar plan» con `volverAContratar`.
