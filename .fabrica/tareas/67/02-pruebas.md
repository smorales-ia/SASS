# Pruebas · tarea 67 · bloque 6/8 «Flow» (RF-43) · vuelta 0

## Tabla Cn → test → falla con
`F` = `capabase_core/test/cobro-flow.test.ts` · `K` = `capabase_core/test/cobro-contrato.test.ts` ·
`P` = `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`.

`F` entero falla hoy con `Cannot find module '../src/cobro/flow'` (lo crea la spec §4): ningún caso suyo llega a correr.

| Cn | Archivo | Nombre del caso | Falla con |
|---|---|---|---|
| C1 | F | los seis `it` de «RF-43 · Flow» (batería) y «C1 · la batería de contrato trae sus seis casos y Flow declara que no reanuda» | módulo `cobro/flow` inexistente |
| C2 | F | C2 · contratar crea plan, cliente, registro y suscripción | ídem |
| C3 | F | C3 · un cambio de precio usa `<planId>_v<n>` | ídem |
| C4 | F | C4 · firma `s` y formato de cada llamada | ídem |
| C5 | F | C5 · notificación sin token válido: 401 sin consultar | ídem |
| C6 | F | C6 · pago pagado: se confirma consultando y se une a la empresa | ídem |
| C7 | F | C7 · rechazado, anulado y pendiente | ídem |
| C8 | F | C8 · la vuelta consulta el registro y nunca devuelve eventos | ídem |
| C9 | F | C9 · cambiar de plan desde el fin del período | ídem |
| C10 | F | C10 · cancelar al final del período, anular y sin suscripción pagada | ídem (además, `SIN_SUSCRIPCION_PAGADA` aún no se exporta) |
| C11 | F | C11 · con Flow no se reanuda | módulo inexistente |
| C12 | F | C12 · sincronizar recupera pagos, cancelación y vencidos | ídem |
| C13 | F | C13 · apagado sin sus variables | ídem |
| C14 | F | C14 · errores con solo el status y claves fuera del objeto | ídem |
| C15 | K | RF-43 · C15 · la batería exime de reanudar a quien declara que no puede | `promise rejected "Error: No se puede reanudar" instead of resolving` |
| C16 | F | C16 · reanudar con Flow responde 409 sin tocar nada | módulo inexistente |
| C17 | F | C17 · cancelar con Flow y su error | ídem |
| C18 | F | C18 · la cuenta dice cuándo no se puede reanudar | ídem |
| C19 | P | RF-43 · C19 · con Flow no se ofrece reanudar | `expected '…' to contain 'Después de esa fecha tu cuenta queda …'` |
| C20 | P | RF-43 · C20 · el diálogo de cancelar avisa que no se podrá reanudar | `expected 'Cancelar tu plan…' to contain 'Con este medio de pago no podrás rean…'` |

## Comandos y resumen
- `cd capabase_core && pnpm exec vitest run test/cobro-flow.test.ts test/cobro-contrato.test.ts`
  → 2 archivos fallidos; 14 pasados, 1 fallido (C15). `F` no carga (módulo inexistente).
- `cd capa_estructura_sass && pnpm exec vitest run src/contenedores/configuracion-plan.test.tsx`
  → 27 pasados, 2 fallidos (C19, C20).
- `pnpm typecheck`: en `capabase_core` solo dos errores, ambos en `F` y esperados (`TS2307` de `../src/cobro/flow` y
  `TS2459` de `SIN_SUSCRIPCION_PAGADA` sin exportar). `pnpm -r` corta ahí; `capa_estructura_sass` (`pnpm typecheck` en su
  carpeta) sale limpio.

## Comprobación de que `F` y C15 se pueden cumplir
En una copia desechable de `capabase_core` (scratchpad, ya borrada) con una implementación mínima de §4:
`vitest run` de `F` y `K` dio 38 pasados y `tsc --noEmit` sin errores. No tocó el código del repo.

## Lo que los tests fijan y la spec no nombra (para el constructor)
- **Exportaciones:** `flowFromEnv(env, { producto })` en `cobro/flow.ts`; `SIN_SUSCRIPCION_PAGADA` en `cobro/mercadopago.ts`.
- **Campos simulados de Flow:** los de la cabecera de `F`. `subscription/get` trae `invoices[]` con `payment`
  (`flowOrder`, `status`, `amount`, `paymentData.date`); estado cancelado de la suscripción = `4` (en `POR_CONFIRMAR_FLOW`).
- **Parámetros:** `plans/get` `planId`; `invoice/get` `invoiceId`; `subscription/get` `subscriptionId`.
- **Un `invoice/get` y un `subscription/get`** por notificación pagada (C6).
- **`AbortSignal.timeout(10_000)`** una vez por llamada (C4, S8).
- **`POST account/resume`** con Flow no llama a `adaptador.reanudar`: el núcleo responde el 409 (C16, S9).
- **C15 (b):** sin `sinReanudar`, un `reanudar` que rechaza sin peticiones debe fallar en la batería con
  «reanudar debe hacer su petición al proveedor», no con el error del adaptador.

## Vuelta 3 · gemelos del núcleo (pendiente [probador-rojo] del aprobador)
Cubren conducta que la vuelta 2 ya construyó: nacen **en verde** y se comprueban por mutación.

| Cn | Archivo | Nombre del caso | Falla (con la mutación) con |
|---|---|---|---|
| C9 · C16 | F | C16 · cambiar de plan con Flow y cancelación pendiente responde 409 sin tocar nada | sin la línea 103 de `cambios.ts`: `AssertionError: expected { Object (error) } to deeply equal { Object (error) }` |
| C10 | F | C10 · anular es idempotente: un cancel rechazado vale solo si la suscripción ya está cancelada | sin el `catch` de `anular`: `promise rejected "Error: Flow respondió 400" instead of resolving` |

- `cd capabase_core && TZ=UTC pnpm exec vitest run test/cobro-flow.test.ts` → 25 pasados, 0 fallidos.
- `pnpm typecheck` en `capabase_core`: sin errores.
- Mutaciones solo en memoria (un plugin de vite en un `mutacion.config.mjs` del scratchpad; el código no se tocó):
  `MUTACION=<linea103|catchAnular> TZ=UTC pnpm exec vitest run --root . --config <scratchpad>/mutacion.config.mjs
  --no-fsModuleCache --no-cache test/cobro-flow.test.ts` → en cada una 1 fallido (el caso de la fila) y 24 pasados.

## Cn sin test
- **C21** (sin dependencias nuevas): se verifica con
  `git diff origin/dev...HEAD -- package.json capabase_core/package.json capa_estructura_sass/package.json pnpm-lock.yaml ':(exclude).fabrica'`
  (salida vacía). No es un comportamiento que vitest pueda medir.

## Candado
- `capabase_core/test/cobro-flow.test.ts` (nuevo)
- `capabase_core/test/cobro-contrato.test.ts`
- `capa_estructura_sass/src/contenedores/configuracion-plan.test.tsx`
