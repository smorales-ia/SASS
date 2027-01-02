# Construcción · tarea 154 · vuelta 2
Estado: LISTA

## Archivos (vuelta 2)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capa_estructura_sass/src/componentes/plan/plan-actual.tsx | M | El enlace «Descargar tus datos» pasa de `h-10 w-full sm:w-auto sm:self-start` a `h-11 w-full sm:h-10 sm:w-auto sm:self-start`: 44 px de toque a 375 px y 40 px desde `sm`, como el botón de descarga de «Tus datos» (pendiente rev-ui). |
| capa_estructura_sass/src/componentes/plan/dialogo-contratar.tsx | M | Solo el comentario de `DialogoInstrucciones`: ya no dice «contratar directo», sino que el diálogo propio se conserva como export público y las pantallas del paquete muestran las instrucciones dentro de `DialogoContratar` (pendiente rev-codigo). El export y `selector-de-planes.tsx` no cambian. |

Sin cambios en esta vuelta (vienen de la vuelta 1): `capa_estructura_sass/src/contenedores/configuracion-plan.tsx`
(«Contactar» en prueba o suspendida abre `DialogoContratar`; `datosHref` solo para el admin) y el modo pago manual de
`dialogo-contratar.tsx`. El test `configuracion-plan.test.tsx` es del candado: no lo toqué.

## Criterios → test que lo cubre
Todos en `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`, verdes con
`pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion-plan.test.tsx src/componentes/plan`
(4 archivos, 52 tests, 0 fallas, vuelta 2).
- C1 → «#154 · C1 · Contactar en prueba abre el diálogo sin enviar»
- C2 → «#154 · C2 · Contactar en suspendida abre el diálogo sin enviar»
- C3 → «#154 · C3 · Cancelar cierra sin enviar»
- C4 → «#154 · C4 · Enviar pedido en vuelo y con éxito»
- C5 → «#154 · C5 · error al enviar el pedido»
- C6 → «#154 · C6 · Contactar sin datos de facturación»
- C7 → «#154 · C7 · un plan con precio sigue yendo al pago»
- C8 → «#154 · C8 · con la cuenta en curso Contactar no cambia»
- C9 → «#154 · C9 · enlace a Tus datos con la cuenta suspendida»
- C10 → «#154 · C10 · enlace a Tus datos con una cancelación en curso»
- C11 → «#154 · C11 · sin enlace fuera de suspensión o cancelación, o sin ser admin»

Además: `pnpm typecheck` con los 3 proyectos `Done`; `base-vigente.mjs revisar --spec` sale 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 1 → 2)
- [rev-ui] `plan-actual.tsx:140`, toque < 44 px → className cambiado a `h-11 w-full sm:h-10 sm:w-auto sm:self-start`.
  Verificado: `grep -n 'h-11 w-full sm:h-10 sm:w-auto sm:self-start' capa_estructura_sass/src/componentes/plan/plan-actual.tsx`
  da 1 coincidencia (línea 140) y la prueba de `configuracion-plan.test.tsx` sigue en verde (C9, C10).
- [rev-codigo] `dialogo-contratar.tsx:79`, comentario desactualizado → reemplazado por el texto que pide el aprobador
  (en un bloque `/** … */` de tres líneas por el largo de línea). Verificado: `grep -n 'contratar directo'
  capa_estructura_sass/src/componentes/plan/dialogo-contratar.tsx` sin salida. Export intacto; `selector-de-planes.tsx`
  sin tocar.

## Desvíos
- Ninguno. Nota: el pendiente cita `seccion-tus-datos.tsx:42` como modelo; hoy el botón de descarga está en
  `capa_estructura_sass/src/componentes/configuracion/seccion-tus-datos.tsx:127` con `h-11 w-full sm:h-10 sm:w-auto`
  (sin `sm:self-start`). Se aplicó la clase literal del pendiente: `sm:self-start` ya estaba en el enlace y lo deja a la
  izquierda dentro de la columna flex de la tarjeta.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
