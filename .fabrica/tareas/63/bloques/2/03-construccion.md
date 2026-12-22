# Construcción · tarea 63 · bloque 2/6 (RF-18, RF-21) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | `IntentoCobro { suscripcionExterna, planId, monto, proveedor, creado, anulado?, pagado? }`; `Suscripcion.intentos?` y `Suscripcion.suscripcionExterna?` (RF-21 §3 Tipos) |
| capabase_core/src/cobro/proveedor.ts | M | `idExterno?` en `InicioCobro` de `redirigir`; `suscripcionExterna?` en `pago_confirmado`; miembro opcional `anular?` (RF-21) |
| capabase_core/src/cobro/mercadopago.ts | M | `iniciar` devuelve `idExterno` (sin `id` rechaza con `Error`); cada `pago_confirmado` lleva `suscripcionExterna` (`preapproval_id` de la cuota, o la suscripción que lee `sincronizar`); `anular` = `GET` y, si no está `cancelled`, `PUT { status: estadoAnulacion }`; `POR_CONFIRMAR_MP.estadoAnulacion: "canceled"` (RF-21) |
| capabase_core/src/cobro/contratar.ts | M | antes de `iniciar`, con un proveedor que tiene `anular`: anula la pagada (solo `suspendida (impago)`, mismo proveedor, su intento sin `anulado`) y cada intento sin pagar de ese proveedor, marcando cada uno al cumplirse; si uno falla, `console.error` con el mensaje (solo status) y 502 `PROVEEDOR_CAIDO` importado de `morosidad.ts`. Después de `iniciar`, anota el intento si vino `idExterno`. La respuesta HTTP sale sin `idExterno` (RF-21) |
| capabase_core/src/plataforma/suscripciones.ts | M | `pagoConfirmado` recibe opcional `pagado { suscripcionExterna, monto, precioDe }` y decide dentro del mismo `update`: renovación (plan próximo solo si se cobró su precio, `equalDecimals`), intento (plan del intento, `pagado: true`, `suscripcionExterna`), o no calza (sin cambios, `calzo: false`). Sin `pagado`, como antes. Nuevos `anotarIntento` y `marcarAnulado`, cada uno en un `update` (RF-18, RF-21) |
| capabase_core/src/cobro/aplicar.ts | M | con `suscripcionExterna`, pasa el pago y el precio de cada plan a `pagoConfirmado`; si no calza: cobro registrado, sin `pago_recibido` ni `cuenta_reactivada`, y `operador_pago_sin_plan` (`empresa`, `monto` con «$» y miles, `enlace` `/plataforma`, `periodo` = registro del evento); un fallo del aviso solo se registra en el log (RF-18) |
| capabase_core/src/avisos/textos.ts | M | `operador_pago_sin_plan` con asunto y cuerpo literales de la Respuesta RF-18 · P1; comentarios de «17 eventos» al día |
| capabase_core/src/avisos/catalogo.ts | M | entrada `operador_pago_sin_plan`: `operadores`, solo correo, no apagable |
| capabase_core/src/cobro/contrato.test-kit.ts | M | `pagoInformado`/`pagoPerdido` con `suscripcionExterna`; «contratar redirige» exige `idExterno`; «notificación válida…» y «sincronizar…» exigen la suscripción pagada. Mismos seis casos y nombres (RF-18) |
| capabase_core/src/api/handler.ts | M | `textoNotificacion`: con `content-length` > 65 536, 413 sin leer; sin él, lee por trozos y corta el flujo (`cancel`) apenas pasa el tope, 413. Va antes de `procesarNotificacion` (firma). Texto del 413 sin cambios (RF-18, RF-21) |

No toqué ningún test (los del candado los escribió la etapa 2). `integracion-cobro.test.ts` sigue verde sin cambios.

## Criterios → test que lo cubre
Todo verde en local con `cd capabase_core && pnpm exec vitest run cobro-plan-pagado cobro-notificacion-tope cobro-contrato cobro-mercadopago avisos-catalogo avisos-textos avisos-preferencias integracion-cuentas integracion-cobro` (9 archivos, 136 pruebas).
- RF-18 · C1–C10, C13 → `capabase_core/test/cobro-plan-pagado.test.ts` › «C1 …» a «C10 …», «C13 …»
- RF-18 · C11, C12 → `capabase_core/test/cobro-contrato.test.ts` › «C11 …», «C12 …», y la batería «mercadopago» de `cobro-mercadopago.test.ts`
- RF-18 · C14–C17 y RF-21 · C15 → `capabase_core/test/cobro-notificacion-tope.test.ts` › «C14 …» a «C17 …»
- RF-21 · C1–C14 → `capabase_core/test/cobro-mercadopago.test.ts` › «#63 RF-21 · C1 …» a «#63 RF-21 · C14 …» (más «C1» y «C20b» de #22 ajustadas por la etapa 2)
- RF-18 · C18 → `pnpm --filter @capabase/core test` (60 archivos, 755 pruebas, salida 0), `pnpm typecheck` desde la raíz (los 4 paquetes `Done`, salida 0), `pnpm --filter capausuario_nicho_juridico test` (7 archivos, 16 pruebas, salida 0)
- RF-21 · C16 → los 4 `pnpm` de arriba en verde; `grep -rl "No pudimos consultar al proveedor de cobro" capabase_core/src` → solo `capabase_core/src/cobro/morosidad.ts`; `grep -rn "intentosCobro" capabase_core/src` → nada; `grep -cE "^\s+intentos\?:"` y `grep -cE "^\s+suscripcionExterna\?:"` sobre `types.ts` → `1` y `1`
- CE4: `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/63/01-spec.md` → «SIN PLANTILLAS», salida 0. `pnpm brain:check` → salida 0 (solo avisos de tamaño de `.claude/agents/`, ya estaban)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **Nombres de campo:** uso los de RF-21 (`intentos`, `IntentoCobro.suscripcionExterna`), no los de RF-18 (`intentosCobro`, `idExterno`), como mandan RF-18 S6, el contrato de nombres de RF-21 §2 y las pruebas.
- **Precio del plan próximo en la renovación:** el `update` del almacén es síncrono, así que `aplicar` lee antes el catálogo (`todosLosPlanes`) y pasa `precioDe`; la regla (qué calza y qué plan queda) se decide dentro del mismo `update` de `suscripciones`, sobre la suscripción tal como está al escribir.
- **Aviso del pago sin plan:** va dentro de un `try/catch` que solo registra en el log. Así un fallo del aviso no hace fallar la aplicación del pago (RF-18 §3: «un correo caído… no hace fallar»), igual que `operador_pago_manual` en `contratar.ts`.
- **`contratar` responde sin `idExterno`:** el objeto se rearma como `{ tipo: "redirigir", url }` (RF-21 C3).
- **§4 de RF-18 incompleto (nota de 02-pruebas):** la etapa 2 también ajustó `avisos-preferencias.test.ts` e `integracion-cuentas.test.ts` a 18 eventos. RF-18 · C18 dice «`avisos-preferencias.test.ts` sin cambios», y eso no se puede cumplir con el evento nuevo. Esos dos archivos no están en §4: es un riesgo para CE1 que decide el aprobador o el auditor. Yo no los toqué.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
