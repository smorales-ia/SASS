# Construcción · tarea 67 · bloque 6/8 (RF-43 Flow) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/cobro/flow.ts | A | Adaptador `flow` (`iniciar`, `cambiarPlan`, `cancelar`, `reanudar`, `anular`, `procesarNotificacion`, `procesarVuelta`, `sincronizar`, `sinReanudar: true`), `POR_CONFIRMAR_FLOW`, `faltantesFlow`, `flowFromEnv`. Firma `s` HMAC-SHA256, GET con query y POST `x-www-form-urlencoded`, `AbortSignal.timeout(10_000)` por llamada, errores con solo el status, claves solo en el cierre. Plan `<planId>` / `<planId>_v<n>` con `equalDecimals` y el total con IVA (`precioConIva`). |
| capabase_core/src/cobro/proveedor.ts | M | `readonly sinReanudar?: true` en `ProveedorCobro`; `cobroFromEnv` elige `flow` con sus variables y, si falta alguna, manual con un `console.warn` que nombra solo variables. |
| capabase_core/src/cobro/mercadopago.ts | M | Solo `export` de `SIN_SUSCRIPCION_PAGADA` (S2). |
| capabase_core/src/cobro/cambios.ts | M | `reanudarPlan`: tras la regla vigente, un proveedor con `sinReanudar` da 409 `canceladaHasta(periodoFin)` sin llamarlo ni escribir. `proveedorDe` se exporta para que `cuenta.ts` mire el mismo adaptador (FA-125). |
| capabase_core/src/cobro/contrato.test-kit.ts | M | En «cambiar, cancelar y reanudar llaman al proveedor»: con `sinReanudar: true`, reanudar debe rechazar con 409 y 0 peticiones; sin él, una acción que rechaza sin pedir nada falla con «<acción> debe hacer su petición al proveedor» (si hizo la petición y falló, sube su error). Seis casos y nombres iguales. |
| capabase_core/src/plataforma/cuenta.ts | M | `DepsCuenta.cobro` opcional; `cuenta.sinReanudar = true` solo si `proveedorDe(cobro, sus)` lo declara. |
| capabase_core/src/types.ts | M | `Cuenta.sinReanudar?: true`. |
| capabase_core/src/engine/capabase.ts | M | `account()` pasa `cobro: this.cobro` a `cuentaDe` (una línea). |
| capa_estructura_sass/src/componentes/plan/plan-actual.tsx | M | Con `cuenta.sinReanudar`, sin «Reanudar plan» y la alerta dice «… Podrás contratar de nuevo cuando termine el período pagado.» (S10). |
| capa_estructura_sass/src/componentes/plan/dialogo-cancelar.tsx | M | Prop `sinReanudar`: muestra el aviso de P0 en la cabecera del diálogo, antes de confirmar. Regla D sin cambios. |
| capa_estructura_sass/src/contenedores/configuracion-plan.tsx | M | Pasa `cuenta.sinReanudar === true` al diálogo de cancelar. |

## Criterios → test que lo cubre
Comandos (verdes en local): `cd capabase_core && pnpm exec vitest run test/cobro-flow.test.ts test/cobro-contrato.test.ts` → 38/38 (también con `TZ=UTC` y `TZ=America/Santiago`); `cd capa_estructura_sass && pnpm exec vitest run src/contenedores/configuracion-plan.test.tsx` → 29/29; `pnpm typecheck` limpio en los 4 paquetes.
- RF-43 · C1 → `capabase_core/test/cobro-flow.test.ts` › «RF-43 · Flow» (seis casos) y «C1 · la batería de contrato trae sus seis casos y Flow declara que no reanuda»
- RF-43 · C2 → `cobro-flow.test.ts` › «C2 · contratar crea plan, cliente, registro y suscripción»
- RF-43 · C3 → `cobro-flow.test.ts` › «C3 · un cambio de precio usa `<planId>_v<n>`»
- RF-43 · C4 → `cobro-flow.test.ts` › «C4 · firma `s` y formato de cada llamada»
- RF-43 · C5 → `cobro-flow.test.ts` › «C5 · notificación sin token válido: 401 sin consultar»
- RF-43 · C6 → `cobro-flow.test.ts` › «C6 · pago pagado: se confirma consultando y se une a la empresa»
- RF-43 · C7 → `cobro-flow.test.ts` › «C7 · rechazado, anulado y pendiente»
- RF-43 · C8 → `cobro-flow.test.ts` › «C8 · la vuelta consulta el registro y nunca devuelve eventos»
- RF-43 · C9 → `cobro-flow.test.ts` › «C9 · cambiar de plan desde el fin del período»
- RF-43 · C10 → `cobro-flow.test.ts` › «C10 · cancelar al final del período, anular y sin suscripción pagada»
- RF-43 · C11 → `cobro-flow.test.ts` › «C11 · con Flow no se reanuda»
- RF-43 · C12 → `cobro-flow.test.ts` › «C12 · sincronizar recupera pagos, cancelación y vencidos»
- RF-43 · C13 → `cobro-flow.test.ts` › «C13 · apagado sin sus variables»; además `test/cobro-proveedor.test.ts` › «C2 · sin sus variables se usa manual y el log avisa una vez» sigue verde
- RF-43 · C14 → `cobro-flow.test.ts` › «C14 · errores con solo el status y claves fuera del objeto»
- RF-43 · C15 → `capabase_core/test/cobro-contrato.test.ts` › «RF-43 · C15 · la batería exime de reanudar a quien declara que no puede» (y el resto del archivo, con «ensayo bueno», en verde)
- RF-43 · C16 → `cobro-flow.test.ts` › «C16 · reanudar con Flow responde 409 sin tocar nada»
- RF-43 · C17 → `cobro-flow.test.ts` › «C17 · cancelar con Flow y su error»
- RF-43 · C18 → `cobro-flow.test.ts` › «C18 · la cuenta dice cuándo no se puede reanudar»
- RF-43 · C19 → `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx` › «RF-43 · C19 · con Flow no se ofrece reanudar»
- RF-43 · C20 → `configuracion-plan.test.tsx` › «RF-43 · C20 · el diálogo de cancelar avisa que no se podrá reanudar»
- RF-43 · C21 → `git diff origin/dev...HEAD -- package.json capabase_core/package.json capa_estructura_sass/package.json pnpm-lock.yaml ':(exclude).fabrica'`: salida vacía (y sin cambios locales en esos archivos)

Regresión (RO-99): los 22 archivos de `capabase_core/test/` de cobro, cuenta, planes y suscripción → 319/319; `capa_estructura_sass` `src/componentes/plan` + `src/contenedores` → 80/80. `pnpm lint` sin errores, `pnpm brain:check` con 0 errores, `base-vigente.mjs revisar` sale 0 (sin plantillas).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `cuenta.ts` importa `proveedorDe` de `cobro/cambios.ts` (ahora exportado) en vez de repetir la regla «adaptador de la suscripción»: así `GET account` y `POST account/resume` miran el mismo adaptador. `cambios.ts` ya estaba en §4; no crea ciclo de importación.
- `flow.ts` trae su propio `leerMontoClp`/`montoClp` (3 líneas, igual al de `mercadopago.ts`): la spec limita el cambio de `mercadopago.ts` a exportar `SIN_SUSCRIPCION_PAGADA`. Si se prefiere, una vuelta posterior puede moverlo a un ayudante común (fuera de este alcance, FA-128).
- Supuestos no fijados por la spec, resueltos con lo más simple: el importe vencido usa el mismo motivo «Flow rechazó el cobro» (no se inventa texto); la `suscripcion_cancelada` de `sincronizar` lleva la clave `<id>:cancelada`, como Mercado Pago; una fecha de Flow sin zona («2027-01-10 12:00:00») se toma como hora de Chile tal cual, y una con zona se lleva a America/Santiago; el 401 de la notificación dice «La notificación no trae un token válido» (respuesta del webhook, no llega a una pantalla).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas para el director (fuera de alcance, FA-128)
- `alcance.mjs verificar 67` da CE1 FALLA por `capa_estructura_sass/src/plataforma/contenedor.tsx`,
  `capa_estructura_sass/src/plataforma/controlador.ts` y `capabase_core/test/tareas-resumen-mensual.test.ts`: los cambiaron
  los commits del bloque 4 (`73d5a68`, `31b0605`), no este bloque. Este bloque solo toca archivos de su §4.
- La Spec (RF-24 y RF-18) aún no recoge P0: queda para `smorales-ia` (spec §8).
- `anular` de Flow siempre pide `subscription/cancel` (C10 exige una sola petición); si Flow responde error con una suscripción ya cancelada, volver a contratar fallaría: va con la tabla «por confirmar» de #68.
