# Construcción · tarea 67 · bloque 6/8 (RF-43 Flow) · vuelta 3
Estado: LISTA

## Archivos (esta vuelta)
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| .fabrica/tareas/67/03-construccion.md | M | Este informe, con la nota que pidió el aprobador sobre `capa_estructura_sass/01-diseno-construccion.md:603`. |

Esta vuelta no cambia código de producción. Los dos pendientes eran: uno del probador-rojo, ya atendido en la etapa 2 con el
commit `1a682e7` (dos casos gemelos en `capabase_core/test/cobro-flow.test.ts`, archivo del candado que no toqué), y una nota
de este informe. La conducta que esos casos fijan se construyó en la vuelta 2 (`ed7c6ce`): `cambios.ts:103` y el `catch` de
`anular` en `flow.ts`. Archivos de las vueltas 1 y 2 sin cambios: `cambios.ts`, `flow.ts`, `mercadopago.ts`, `proveedor.ts`,
`contrato.test-kit.ts`, `cuenta.ts`, `types.ts`, `engine/capabase.ts`, `dialogo-cancelar.tsx`, `plan-actual.tsx` y
`configuracion-plan.tsx`.

## Criterios → test que lo cubre
Comandos de esta vuelta, en verde:
- `cd capabase_core && TZ=UTC pnpm exec vitest run test/cobro-flow.test.ts test/cobro-contrato.test.ts test/cobro-proveedor.test.ts`
  → 3 archivos, 63/63 (25 de `cobro-flow`, con los dos casos nuevos).
- `cd capa_estructura_sass && pnpm exec vitest run src/contenedores/configuracion-plan.test.tsx src/componentes/plan` → 38/38.
- `pnpm typecheck`: limpio en los 4 paquetes. `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/67/01-spec.md`:
  sale 0 («SIN PLANTILLAS»).

- RF-43 · C1 → `capabase_core/test/cobro-flow.test.ts` › «RF-43 · Flow» (seis casos) y «C1 · la batería de contrato trae sus seis casos y Flow declara que no reanuda»
- RF-43 · C2 → `cobro-flow.test.ts` › «C2 · contratar crea plan, cliente, registro y suscripción»
- RF-43 · C3 → `cobro-flow.test.ts` › «C3 · un cambio de precio usa `<planId>_v<n>`»
- RF-43 · C4 → `cobro-flow.test.ts` › «C4 · firma `s` y formato de cada llamada»
- RF-43 · C5 → `cobro-flow.test.ts` › «C5 · notificación sin token válido: 401 sin consultar»
- RF-43 · C6 → `cobro-flow.test.ts` › «C6 · pago pagado: se confirma consultando y se une a la empresa»
- RF-43 · C7 → `cobro-flow.test.ts` › «C7 · rechazado, anulado y pendiente»
- RF-43 · C8 → `cobro-flow.test.ts` › «C8 · la vuelta consulta el registro y nunca devuelve eventos»
- RF-43 · C9 → `cobro-flow.test.ts` › «C9 · cambiar de plan desde el fin del período» y, nuevo, «C16 · cambiar de plan con Flow y cancelación pendiente responde 409 sin tocar nada»
- RF-43 · C10 → `cobro-flow.test.ts` › «C10 · cancelar al final del período, anular y sin suscripción pagada» y, nuevo, «C10 · anular es idempotente: un cancel rechazado vale solo si la suscripción ya está cancelada»
- RF-43 · C11 → `cobro-flow.test.ts` › «C11 · con Flow no se reanuda»
- RF-43 · C12 → `cobro-flow.test.ts` › «C12 · sincronizar recupera pagos, cancelación y vencidos»
- RF-43 · C13 → `cobro-flow.test.ts` › «C13 · apagado sin sus variables»; `test/cobro-proveedor.test.ts` sigue verde
- RF-43 · C14 → `cobro-flow.test.ts` › «C14 · errores con solo el status y claves fuera del objeto»
- RF-43 · C15 → `capabase_core/test/cobro-contrato.test.ts` › «RF-43 · C15 · la batería exime de reanudar a quien declara que no puede»
- RF-43 · C16 → `cobro-flow.test.ts` › «C16 · reanudar con Flow responde 409 sin tocar nada» y el caso nuevo del cambio de plan (arriba, en C9)
- RF-43 · C17 → `cobro-flow.test.ts` › «C17 · cancelar con Flow y su error»
- RF-43 · C18 → `cobro-flow.test.ts` › «C18 · la cuenta dice cuándo no se puede reanudar»
- RF-43 · C19 → `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` › «RF-43 · C19 · con Flow no se ofrece reanudar»
- RF-43 · C20 → `configuracion-plan.test.tsx` › «RF-43 · C20 · el diálogo de cancelar avisa que no se podrá reanudar»
- RF-43 · C21 → `git diff origin/dev...HEAD -- package.json capabase_core/package.json capa_estructura_sass/package.json pnpm-lock.yaml ':(exclude).fabrica'`: vacío (0 líneas)

## Pendientes del aprobador (vuelta 2 → 3)
1. **[probador-rojo] gemelos del núcleo en `cobro-flow.test.ts`.** Los agregó el probador-rojo en la etapa 2 (`1a682e7`), con
   la tabla «Vuelta 3» de `02-pruebas.md`. No toqué ese archivo (candado). Corren en verde con el código de la vuelta 2:
   `TZ=UTC pnpm exec vitest run test/cobro-flow.test.ts -t "C16 · cambiar de plan|C10 · anular es idempotente"` → 2 pasados,
   23 omitidos. La prueba por mutación (quitar la línea 103 de `cambios.ts` o el `catch` de `anular` hace fallar cada caso)
   está en `02-pruebas.md` y no la repetí: no hizo falta cambiar código.
2. **[rev-codigo] nota sobre `01-diseno-construccion.md:603`.** Va en «Notas para el director», abajo. Ese archivo no está en
   §4, así que no lo edito (FA-128).

## Desvíos
- Ninguno nuevo. Siguen los de la vuelta 2: con un proveedor `sinReanudar`, `cambiarPlan` responde `canceladaHasta` en vez de
  «… Reanúdalo para cambiar de plan.» (manda la skill `reglas-proyecto` §Mensajes; el texto es un literal del núcleo), y se
  exporta `leerMontoClp` de `mercadopago.ts` (FA-125). También siguen los supuestos de la vuelta 1 (fecha de Flow sin zona,
  motivo del importe vencido, clave `<id>:cancelada`, texto del 401 de la notificación).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas para el director (fuera de alcance, FA-128)
- `capa_estructura_sass/01-diseno-construccion.md:603` todavía dice que `FLOW_API_URL` · `FLOW_API_KEY` · `FLOW_SECRET_KEY` se
  piden «cuando se construya Flow». Flow ya está construido en este bloque (`capabase_core/src/cobro/flow.ts`, con
  `CAPABASE_COBRO=flow`), así que la columna debería decir «para Flow», como la fila de Mercado Pago. El archivo no está en
  §4: no lo edité. Queda para una tarea de documentación o para el bloque de integración.
- `alcance.mjs verificar 67` sigue dando CE1 FALLA por `capa_estructura_sass/src/plataforma/contenedor.tsx`,
  `capa_estructura_sass/src/plataforma/controlador.ts` y `capabase_core/test/tareas-resumen-mensual.test.ts`. Vienen del
  bloque 4 (`73d5a68`, `31b0605`); este bloque solo toca archivos de su §4.
- La Spec (RF-24 y RF-18) todavía no recoge P0 ni el 409 nuevo del cambio de plan con Flow: queda para `smorales-ia` (spec §8).
- Falta confirmar con Flow el código del estado cancelado (`4`), que usa `anular`. Va con la tabla «por confirmar» de #68.
