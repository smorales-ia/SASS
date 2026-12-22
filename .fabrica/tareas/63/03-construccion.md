# Construcción · tarea 63 · bloque 3/6 (RF-23, RF-24) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | `Suscripcion.suscripcionExternaCancelada?: string` (RF-23 S5): la suscripción pagada que la pasarela informó cancelada |
| capabase_core/src/cobro/proveedor.ts | M | `pago_rechazado` con `fecha?`, `devuelto?: true` y `monto?`; `suscripcion_cancelada` con `suscripcionExterna?` (RF-23 §4) |
| capabase_core/src/cobro/morosidad.ts | M | `MOTIVO_DEVUELTO` (único archivo con el literal, RF-23 C19); `moraPorRechazo(…, fecha?)`: un rechazo con `fecha` `AAAA-MM-DD` anterior al día de un cobro `pagado` de la empresa no cambia nada (mora falsa); `seSincroniza` suma `suspendida (impago)` (RF-23 punto 5) |
| capabase_core/src/cobro/aplicar.ts | M | `pago_rechazado` pasa `fecha`; una devolución entra con `MOTIVO_DEVUELTO` y, solo si dejó la cuenta en mora, emite `operador_pago_devuelto` (`monto` «$» + miles o `______`, `enlace` `/plataforma`, período = registro del evento; un correo caído solo va al log, como `operador_pago_sin_plan`); `suscripcion_cancelada` con `suscripcionExterna` llama a `suscripciones.canceladaEnProveedor` |
| capabase_core/src/plataforma/suscripciones.ts | M | `canceladaEnProveedor(orgId, id)` en un solo `update`: solo si `id` es la `suscripcionExterna` guardada, anota `suscripcionExternaCancelada` en cualquier estado y, con la cuenta `activa` sin cancelación, `cancelarAlFinal: true`; nada más cambia |
| capabase_core/src/cobro/cambios.ts | M | `cerrarCancelacionVencida` no llama a `cerrarCancelacion` del proveedor si `suscripcionExternaCancelada === suscripcionExterna`; la cuenta se cierra igual |
| capabase_core/src/cobro/mercadopago.ts | M | RF-23: rechazo con `fecha` (`santiagoDay` de su primera fecha válida, sin inventar); `refunded`/`charged_back` → `pago_rechazado` `<id>:devuelto` con `devuelto`, `MOTIVO_DEVUELTO`, `fecha` y `monto` si se lee (`leerMontoClp`, sin lanzar); `suscripcion_cancelada` con `suscripcionExterna`; `sincronizar` agrega la cancelación solo de la preaprobación que es `sus.suscripcionExterna`. RF-24: `cambiar` hace el `PUT` a `sus.suscripcionExterna` sin buscar; sin ella, solo a una preaprobación `authorized`/`paused`; sin ninguna, `HttpError(409, «No encontramos una suscripción activa para cambiar. Vuelve a contratar un plan.»)` sin `PUT`. Tabla `POR_CONFIRMAR_MP`: `estadosCobroDevuelto` y `estadosSuscripcionPagada` |
| capabase_core/src/avisos/textos.ts | M | `operador_pago_devuelto` con asunto y cuerpo literales de la Respuesta RF-23 · P1 |
| capabase_core/src/avisos/catalogo.ts | M | `operador_pago_devuelto`: `operadores`, solo correo, `apagable: false` |
| capabase_core/src/cobro/contrato.test-kit.ts | M | `ArnesContrato.notificaciones.devolucion` e `intentoAbandonado`; «rechazo produce pago_rechazado» exige además la devolución con `devuelto` (mensaje con «devolución»); «cambiar, cancelar y reanudar…» rechaza si cualquier petición de la acción contiene el intento abandonado (mensaje con «intento abandonado»). Siguen seis casos con los mismos nombres |

No toqué ningún test (todos los de §4 los escribió la etapa 2).

## Criterios → test que lo cubre
Comando del bloque (02-pruebas.md, 11 archivos): **191 pasan, 0 fallan**.
- RF-23 · C1, C2, C3, C5, C6, C7, C11, C12, C13, C14, C17, C18 → `capabase_core/test/cobro-morosidad-cierre.test.ts` › «C1 …» … «C18 …»
- RF-23 · C4, C10, C15, C16 → `capabase_core/test/cobro-mercadopago-cierre.test.ts` › «C4 …» (los dos), «C10 …», «C15 …», «C16 …»
- RF-23 · C8 → `capabase_core/test/avisos-catalogo.test.ts` › «RF-23 · C8 …»
- RF-23 · C9 y RF-24 · C8 → `capabase_core/test/cobro-contrato.test.ts` › «RF-23 · C9 …», «RF-24 · C8 …», y la batería «mercadopago» de `cobro-mercadopago.test.ts`
- RF-24 · C1–C4, C7 → `capabase_core/test/cobro-mercadopago.test.ts` › «RF-24 · C1 …» … «RF-24 · C7 …»
- RF-24 · C5, C6, C9, C10 → `capabase_core/test/cobro-cambios.test.ts` › «RF-24 · C5 …» … «RF-24 · C10 …»
- RF-24 · C11 → `capabase_core/test/integracion-cobro.test.ts` › «C3 …» y la suite entera
- RF-23 · C19 → `pnpm --filter @capabase/core test` (62 archivos, 784 pruebas, salida 0), `pnpm --filter @capabase/core typecheck` (salida 0), `pnpm --filter capausuario_nicho_juridico test` (7 archivos, 16 pruebas, salida 0), `pnpm typecheck` desde la raíz (4 paquetes `Done`); `grep -rl "el pago fue devuelto o desconocido" capabase_core/src` → una línea: `capabase_core/src/cobro/morosidad.ts`
- CE: `node scripts/fabrica/alcance.mjs verificar 63` → CE1, CE2, CE3 OK, «CUMPLE»; `base-vigente.mjs revisar` → «SIN PLANTILLAS», salida 0; `pnpm brain:check` salida 0 (solo los avisos de tamaño de `.claude/agents/` que ya estaban)

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **Nombre en la tabla por confirmar:** los estados de la devolución van en `POR_CONFIRMAR_MP.estadosCobroDevuelto` y no dentro de `estadoCobro`, porque la prueba vieja «C26 · una sola tabla por confirmar» fija `estadoCobro` exacto (`toEqual`). C4 solo pide que la tabla contenga `"refunded"` y `"charged_back"`: se cumple.
- **Dónde vive el literal de la devolución:** en `cobro/morosidad.ts` (`MOTIVO_DEVUELTO`, junto a `MOTIVO_MANUAL`). Lo importan `aplicar.ts` y `mercadopago.ts`. Así no hay ciclo: `proveedor.ts` importa `mercadopago.ts`, y `morosidad.ts` no llega a ninguno de los dos.
- **`cerrarCancelacion` sin suscripción pagada (RF-24 · C4):** usa el mismo `cambiar`, así que rechaza con el 409 sin `PUT`. En la tarea `cobros` eso cae en «cancelación» como error y la cuenta queda igual, como hoy (RF-24 §3 NO).
- **`suscripcionExternaCancelada` no se borra al cerrar la cancelación ni al volver a pagar:** la spec no lo pide. Al pagar otra suscripción, `suscripcionExterna` cambia y la comparación deja de valer sola.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Una nota de formato: `capabase_core/test/avisos-catalogo.test.ts:43` quedó como `const A ="org_a_prueba";` (le falta el espacio después del `=`, viene de la etapa 2). No falla nada, pero un chequeo de formato lo marcaría.
