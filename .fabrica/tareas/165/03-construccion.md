# Construcción · tarea 165 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/cobro/mercadopago.ts | M | `POR_CONFIRMAR_MP.estadoAnulacion` pasa a `"cancelled"` (dos eles, el valor que admite `PUT /preapproval/{id}`); su JSDoc cita la referencia oficial «Actualizar suscripción» (URL de la spec §2) y no dice «por confirmar»; `cerrarCancelacion` deja el literal `"canceled"` y lee `POR_CONFIRMAR_MP.estadoAnulacion`, igual que `anular`. La lógica de `anular`, `cambiar` y `cerrarCancelacion` no cambia |

Los 7 archivos de test de §4 los dejó el probador-rojo (candado): no se tocaron.

## Criterios → test que lo cubre
- C1 → comandos: `grep -c 'POR_CONFIRMAR_MP.estadoAnulacion'` → `2`; `grep -n 'status: "cancel'` → sin salida, código 1.
- C2 → `test/cobro-mercadopago.test.ts` › «#165 · C2 · la tabla manda cancelled con dos eles» (verde).
- C3 → `test/cobro-mercadopago.test.ts` › «#165 · C3 · anular manda status cancelled» (verde).
- C4 → `test/cobro-mercadopago.test.ts` › «#165 · C4 · cerrarCancelacion manda status cancelled» (verde).
- C5 → comando: `grep -n -B6 'estadoAnulacion: "cancelled"'` trae la línea 82 con `…/_preapproval_id/put` (`grep -c` → 1) y `grep -ci 'por confirmar'` → 0.
- C6 → comandos: `grep -rn '"canceled"' capabase_core/src/cobro/` → sin salida, código 1; `grep -nE '"cancell?ed"'` → 2 líneas, 73 `estadoSuscripcionCancelada: "cancelled",` y 85 `estadoAnulacion: "cancelled",`, las dos dentro de `POR_CONFIRMAR_MP` (39-93).
- C7 → `test/cobro-mercadopago.test.ts` › «#165 · C7 · anular rechazado por la API dice solo el status» (verde).
- C8 → `test/integracion-cobro-seguro.test.ts` › «#165 · C8 · el doble rechaza un status que la API no admite» (verde); `grep -n '"canceled" ?'` → sin salida, código 1.
- C9 → `grep -rn '"canceled"' capabase_core/test/` → solo `cobro-mercadopago.test.ts:615` (`cuota: "canceled"`) e `integracion-cobro-seguro.test.ts:522` (dentro del caso «#165 · C8», que empieza en la 516).
- C10 → `pnpm --filter @capabase/core test`: 140 archivos, 1633 casos, código 0.

Verificación: `pnpm exec vitest run` sobre los 7 archivos de la tarea → 7 archivos, 148 casos en verde (antes 31 en rojo);
`test/cobro-mercadopago-cierre.test.ts` (vecino) → 5 en verde; `pnpm typecheck` → código 0;
`node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/165/01-spec.md` → «SIN PLANTILLAS», código 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno. El comentario de `estadoSuscripcionCancelada` y `estadosSuscripcionPagada` no se tocó (spec §8).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- Spec §7 · P1 sigue abierta para el responsable: la Spec (RF-24), `capa_estructura_sass/referencias/mercadopago-suscripciones.md:34` y los dos documentos de diseño siguen escribiendo `status: "canceled"`.
