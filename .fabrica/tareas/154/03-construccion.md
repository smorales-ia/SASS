# Construcción · tarea 154 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capa_estructura_sass/src/contenedores/configuracion-plan.tsx | M | Deja de pasar `onContactar` a `SelectorDePlanes`: «Contactar» cae en `onElegir` → `elegir`, que en prueba o suspendida (`!enCurso`, S2) abre `DialogoContratar` y con la cuenta en curso sigue abriendo «Cambiar al plan …». Sale la función `contactar` (el `api.subscribe` de un clic), su estado `instrucciones` y el render de `DialogoInstrucciones`, que quedaba sin uso: las instrucciones se muestran ahora dentro del mismo diálogo. El export `DialogoInstrucciones` sigue en el paquete (alcance NO). Pasa `datosHref="/configuracion/privacidad"` solo a la `PlanActual` del admin (S6). |
| capa_estructura_sass/src/componentes/plan/dialogo-contratar.tsx | M | `pagoManual = !tienePrecio(plan.precioMensual)` (S1). En ese modo: descripción «Revisa el resumen antes de enviar el pedido.», resumen solo con las filas «Plan» e «Incluye», aviso «Este plan no se paga en línea. Al enviar el pedido, un operador coordinará el pago contigo.» (S3; el núcleo manda el plan sin precio al proveedor `manual`, `cobro/contratar.ts:13`), botón «Enviar pedido» / «Enviando…» (S4). Sin el texto del procesador ni «Continuar al pago». El resto (bloqueo de cierre en vuelo, «Cancelar» deshabilitado, error con `useAccion`, vista «Completa los datos…», vista de instrucciones) ya existía y se reutiliza tal cual. |
| capa_estructura_sass/src/componentes/plan/plan-actual.tsx | M | Prop opcional `datosHref`. Con ella y la cuenta `suspendida` o `cancelarAlFinal` (S5), la tarjeta muestra el enlace «Descargar tus datos» (`Button asChild` + `Link` de `next/link`, icono `Download` como en `seccion-tus-datos.tsx`). El bloque inferior también se muestra si solo hay enlace (cancelación sin `periodoFin`). |

El test `configuracion-plan.test.tsx` (en §4) no lo toqué: es del candado y ya trae los casos #154 del probador-rojo.

## Criterios → test que lo cubre
Todos en `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`, verdes con
`pnpm --filter @capabase/estructura exec vitest run src/contenedores/configuracion-plan.test.tsx src/componentes/plan`
(4 archivos, 52 tests, 0 fallas).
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

Además: suite entera de `@capabase/estructura` 69 archivos / 358 tests en verde (incluye `precio-iva`, `precio-usd`,
`operaciones` sin cambios); `pnpm typecheck` con los 4 proyectos `Done`; `base-vigente.mjs revisar` sale 0 («SIN PLANTILLAS»).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- Ninguno respecto de la spec. Nota (FA-128, sin cambio): la prop `onContactar` de `SelectorDePlanes` y el export
  `DialogoInstrucciones` quedan sin llamador en el paquete; la spec pide no borrarlos y no los borré.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
