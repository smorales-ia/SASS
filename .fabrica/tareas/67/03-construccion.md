# Construcción · tarea 67 · bloque 6/8 (RF-43 Flow) · vuelta 2
Estado: LISTA

## Archivos (esta vuelta)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/cobro/cambios.ts | M | `cambiarPlan`: tras `exigirEnCurso(sus)` y antes de `reglaCambio(sus)`, si `sus.cancelarAlFinal` y `proveedorDe(deps.cobro, sus)?.sinReanudar`, 409 `canceladaHasta(sus.periodoFin)` sin llamar al proveedor ni escribir. `CANCELACION_PENDIENTE` sigue para los demás proveedores y dentro del `update`. Comentario de cabecera actualizado con el orden. |
| capabase_core/src/cobro/flow.ts | M | `anular`: `POST subscription/cancel` (`at_period_end: "0"`) en try/catch; solo si falla, `GET subscription/get`; si el estado es el cancelado de `POR_CONFIRMAR_FLOW`, termina sin error; si no, o si la consulta falla, relanza el error original. Se borra la copia de `leerMontoClp` y se importa la de Mercado Pago; `montoClp` queda (mensaje propio de Flow). |
| capabase_core/src/cobro/mercadopago.ts | M | `export` de `leerMontoClp` (la función no cambia; usa su `texto` local). |
| capa_estructura_sass/src/componentes/plan/dialogo-cancelar.tsx | M | `DialogDescription asChild` con un `div` que trae los dos párrafos: el aviso de P0 entra en el `aria-describedby` del diálogo. La redacción no cambia. |

Archivos de la vuelta 1 sin cambios: `proveedor.ts`, `contrato.test-kit.ts`, `cuenta.ts`, `types.ts`, `engine/capabase.ts`,
`plan-actual.tsx`, `configuracion-plan.tsx` (detalle en el commit `b456fc2`).

## Criterios → test que lo cubre
Comandos (verdes en local): `cd capabase_core && TZ=UTC pnpm exec vitest run` → 118 archivos, 1416/1416;
`cd capa_estructura_sass && pnpm exec vitest run src/contenedores/configuracion-plan.test.tsx src/componentes/plan` → 38/38;
`pnpm typecheck` limpio en los 4 paquetes; `pnpm lint` 0 errores; `base-vigente.mjs revisar` sale 0 (sin plantillas).
- RF-43 · C1 → `capabase_core/test/cobro-flow.test.ts` › «RF-43 · Flow» (seis casos) y «C1 · la batería de contrato trae sus seis casos y Flow declara que no reanuda»
- RF-43 · C2 → `cobro-flow.test.ts` › «C2 · contratar crea plan, cliente, registro y suscripción»
- RF-43 · C3 → `cobro-flow.test.ts` › «C3 · un cambio de precio usa `<planId>_v<n>`»
- RF-43 · C4 → `cobro-flow.test.ts` › «C4 · firma `s` y formato de cada llamada»
- RF-43 · C5 → `cobro-flow.test.ts` › «C5 · notificación sin token válido: 401 sin consultar»
- RF-43 · C6 → `cobro-flow.test.ts` › «C6 · pago pagado: se confirma consultando y se une a la empresa»
- RF-43 · C7 → `cobro-flow.test.ts` › «C7 · rechazado, anulado y pendiente»
- RF-43 · C8 → `cobro-flow.test.ts` › «C8 · la vuelta consulta el registro y nunca devuelve eventos»
- RF-43 · C9 → `cobro-flow.test.ts` › «C9 · cambiar de plan desde el fin del período»
- RF-43 · C10 → `cobro-flow.test.ts` › «C10 · cancelar al final del período, anular y sin suscripción pagada» (el `anular` que responde bien sigue con una sola petición)
- RF-43 · C11 → `cobro-flow.test.ts` › «C11 · con Flow no se reanuda»
- RF-43 · C12 → `cobro-flow.test.ts` › «C12 · sincronizar recupera pagos, cancelación y vencidos»
- RF-43 · C13 → `cobro-flow.test.ts` › «C13 · apagado sin sus variables»; `test/cobro-proveedor.test.ts` sigue verde
- RF-43 · C14 → `cobro-flow.test.ts` › «C14 · errores con solo el status y claves fuera del objeto»
- RF-43 · C15 → `capabase_core/test/cobro-contrato.test.ts` › «RF-43 · C15 · la batería exime de reanudar a quien declara que no puede»
- RF-43 · C16 → `cobro-flow.test.ts` › «C16 · reanudar con Flow responde 409 sin tocar nada»
- RF-43 · C17 → `cobro-flow.test.ts` › «C17 · cancelar con Flow y su error»
- RF-43 · C18 → `cobro-flow.test.ts` › «C18 · la cuenta dice cuándo no se puede reanudar»
- RF-43 · C19 → `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` › «RF-43 · C19 · con Flow no se ofrece reanudar»
- RF-43 · C20 → `configuracion-plan.test.tsx` › «RF-43 · C20 · el diálogo de cancelar avisa que no se podrá reanudar»
- RF-43 · C21 → `git diff origin/dev...HEAD -- package.json capabase_core/package.json capa_estructura_sass/package.json pnpm-lock.yaml ':(exclude).fabrica'`: vacío; esta vuelta no toca esos archivos

## Pendientes del aprobador (vuelta 1 → 2)
1. **[rev-ux] `cambios.ts` · `cambiarPlan` con Flow y cancelación pendiente.** Hecho como se pidió: `exigirEnCurso(sus)`
   y luego, con `sus.cancelarAlFinal` y un proveedor `sinReanudar`, `throw new HttpError(409, canceladaHasta(sus.periodoFin))`;
   después `reglaCambio(sus)` como antes. Verificación: `grep -n 'sinReanudar' cambios.ts` da la línea 103, dentro de `cambiarPlan`
   antes de `reglaCambio(sus)` (las otras dos coincidencias son el comentario de cabecera y `reanudarPlan`);
   `grep -c 'Reanúdalo para cambiar de plan'` = 1; suite entera de `capabase_core` en verde con `TZ=UTC`.
2. **[rev-codigo] `flow.ts` · `anular` idempotente.** try/catch sobre el `POST`; `subscription/get` solo en el catch; estado
   cancelado → sin error; otro estado o consulta fallida → se relanza el error original. Éxito = una sola petición (C10 verde).
3. **[rev-codigo] `leerMontoClp` duplicado.** Borrado de `flow.ts` (`grep -c 'function leerMontoClp' flow.ts` = 0);
   `export function leerMontoClp` en `mercadopago.ts`; `git diff origin/dev -- mercadopago.ts` solo trae los dos `export`
   (más la frase «Flow usa el mismo» en el comentario de `SIN_SUSCRIPCION_PAGADA`, de la vuelta 1).
4. **[rev-ux/rev-ui] aviso dentro de `DialogDescription`.** `DialogDescription asChild` con un `div` (`flex flex-col gap-2`) y
   dos `<p>`; sin `p` dentro de `p`. C20, su gemelo y el caso vigente del texto de la descripción siguen verdes.

Comprobación extra, sin dejar archivos: un test temporal en `capabase_core/test/` (borrado tras correrlo, para no salir de §4)
probó (a) `cambiarPlan` con Flow y cancelación pendiente → 409 `canceladaHasta` sin `fetch`, sin `adaptador.cambiarPlan`
ni `fijarPlanProximo`; (b) con Mercado Pago sigue `CANCELACION_PENDIENTE`; (c) con Flow y cuenta `suspendida` manda la regla
del estado; (d) `anular` con `cancel` en 400 y `get` en estado 4 termina sin error, con estado 1 o `get` en 500 relanza
«Flow respondió 400». 4/4 en verde.

## Desvíos
- **Spec §3 NO y §8 (cambio de plan con cancelación pendiente queda igual)** → `cambiarPlan` con un proveedor `sinReanudar`
  responde `canceladaHasta` en vez de «… Reanúdalo para cambiar de plan.». Gana la skill `reglas-proyecto` §Mensajes
  («dicen qué pasó y qué hacer»; literales del núcleo): con Flow no hay reanudación, así que el texto vigente pedía una acción
  imposible. `canceladaHasta` ya es un literal del núcleo; no se inventa texto. Pedido del aprobador (rev-ux).
- **Spec §3 NO («de Mercado Pago solo se exporta su texto del 409»)** → también se exporta `leerMontoClp` (FA-125: se
  reutiliza la misma función en vez de copiarla). Pedido del aprobador (rev-codigo).
- De la vuelta 1, siguen: `cuenta.ts` importa `proveedorDe` de `cambios.ts`; los supuestos de fecha de Flow sin zona, motivo
  del importe vencido, clave `<id>:cancelada` y texto del 401 de la notificación.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Aviso: los dos cambios de comportamiento de esta vuelta (cambio de plan con Flow y cancelación pendiente; `anular`
  con la suscripción ya cancelada) no tienen un caso en los tests del candado. Si el aprobador lo quiere fijado, lo agrega el
  probador-rojo en `cobro-flow.test.ts` (los casos de la comprobación extra de arriba sirven de modelo).

## Notas para el director (fuera de alcance, FA-128)
- `alcance.mjs verificar 67` sigue dando CE1 FALLA por `capa_estructura_sass/src/plataforma/contenedor.tsx`,
  `capa_estructura_sass/src/plataforma/controlador.ts` y `capabase_core/test/tareas-resumen-mensual.test.ts`, que vienen del
  bloque 4 (`73d5a68`, `31b0605`). Este bloque solo toca archivos de su §4.
- CE3 en verde, con un aviso de tamaño en `.claude/agents/revisor-ux.md` (61 líneas, máximo 60): no es de esta tarea.
- La Spec (RF-24 y RF-18) aún no recoge P0 ni el 409 nuevo del cambio de plan con Flow: queda para `smorales-ia` (spec §8).
- La nota de la vuelta 1 sobre `anular` (volver a contratar con la suscripción ya cancelada) queda resuelta en esta vuelta.
  Falta confirmar con Flow el código de estado cancelado (`4`), que va con la tabla «por confirmar» de #68.
