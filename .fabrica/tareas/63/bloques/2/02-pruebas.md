# Pruebas en rojo · tarea #63 · bloque 2/6 (RF-18, RF-21) · vuelta 0

## Para el constructor y el director
1. **Nombres de campo:** las pruebas usan `Suscripcion.intentos`, `IntentoCobro.suscripcionExterna`, `pagado`, `anulado`
   y `Suscripcion.suscripcionExterna` (RF-21 §2 y §3, RF-18 S6). Los criterios de RF-18 escriben `intentosCobro` e
   `idExterno` del intento: gana RF-21.
2. **§4 incompleto (FA-128, afecta CE1):** además de las pruebas de §4, dos pruebas viejas cuentan 17 eventos (y 11 no
   apagables): `capabase_core/test/avisos-preferencias.test.ts` y `capabase_core/test/integracion-cuentas.test.ts`. Se
   ajustaron a 18 y 12 (RO-99). RF-18 C18 dice «`avisos-preferencias.test.ts` sin cambios», y eso no puede cumplirse con
   el evento nuevo. Falta sumar las dos filas a §4.
3. `integracion-cobro.test.ts` no se tocó: por lectura, sus pagos calzan con el intento `pre-1` o son renovación. No se
   corrió en esta etapa.

## Cn → prueba
Rutas relativas a `capabase_core/test/`.

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| RF-18 · C1 | `cobro-plan-pagado.test.ts` | C1 · pagar el primer enlace activa el plan barato | `expected {…} to match object { estado: 'activa', …(4) }` |
| RF-18 · C2 | idem | C2 · pagar el segundo enlace activa el plan caro | `to match object { estado: 'activa', …(2) }` (sin `suscripcionExterna`) |
| RF-18 · C3 | idem | C3 · un pago que no calza se registra y no activa nada | `a: suscripción sin intento: … to deeply equal` |
| RF-18 · C4 | idem | C4 · el pago sin plan avisa a los operadores activos | `expected 'admin@prueba.test' to be 'op1@ejemplo.test'` |
| RF-18 · C5 | idem | C5 · el evento operador_pago_sin_plan en el catálogo | `expected undefined to deeply equal { destinatarios: 'operadores', … }` |
| RF-18 · C6 | idem | C6 · sin correo o sin operadores el pago igual se registra | `expected [] to have a length of 1` |
| RF-18 · C7 | idem | C7 · el monto se compara con equalDecimals | `to match object { …, planId: 'inicial' }` |
| RF-18 · C8 | idem | C8 · la renovación de la suscripción pagada mantiene el plan | verde hoy (regresión) |
| RF-18 · C9 | idem | C9 · el cambio de plan rige cuando se cobra su precio | `49000: … to match object` |
| RF-18 · C10 | idem | C10 · un evento sin suscripción externa sigue como antes | verde hoy (regresión) |
| RF-18 · C11 | `cobro-contrato.test.ts` | C11 · la batería exige el id y la suscripción pagada | `promise resolved "undefined" instead of rejecting` |
| RF-18 · C12 | idem (arnés de Mercado Pago en `cobro-mercadopago.test.ts`) | C12 · la batería ampliada pasa con los dos arneses | verde hoy (regresión) |
| RF-18 · C13 | `cobro-plan-pagado.test.ts` | C13 · el intento de otro proveedor no calza | `to deeply equal` (la suscripción cambió) |
| RF-18 · C14 | `cobro-notificacion-tope.test.ts` | C14 · un cuerpo mayor al tope responde 413 | `expected 400 to be 413` |
| RF-18 · C15 | idem | C15 · sin content-length corta sin leer todo | `expected 200 to be 413` |
| RF-18 · C16 | idem | C16 · hasta el tope el cuerpo llega entero | verde hoy (regresión) |
| RF-18 · C17 y RF-21 · C15 | idem | C17 · el tope va antes de la firma | `con content-length: expected 400 to be 413` |
| RF-21 · C1 | `cobro-mercadopago.test.ts` | #63 RF-21 · C1 · iniciar informa el id… | `to deeply equal { tipo: 'redirigir', …(2) }` |
| RF-21 · C2 | idem | #63 RF-21 · C2 · el pago confirmado dice de qué suscripción es | `to match object` (sin `suscripcionExterna`) |
| RF-21 · C3 | idem | #63 RF-21 · C3 · contratar anota el intento… | `expected undefined to deeply equal [ {…} ]` |
| RF-21 · C4 | idem | #63 RF-21 · C4 · anular cancela la pendiente… | `anular is not a function` (miembro que crea la spec) |
| RF-21 · C5 | idem | #63 RF-21 · C5 · anular falla sin mostrar secretos | `anular is not a function` |
| RF-21 · C6 | idem | #63 RF-21 · C6 · …en prueba anula el intento sin pagar | `expected [ Array(1) ] to deeply equal [ …(3) ]` |
| RF-21 · C7 | idem | #63 RF-21 · C7 · …en suspendida anula el intento sin pagar | `to include 'PUT https://mp.ejemplo.test/preapprov…'` |
| RF-21 · C8 | idem | #63 RF-21 · C8 · desde impago se anula también la pagada | `expected [] to deeply equal [ …(2) ]` (sin `PUT`) |
| RF-21 · C9 | idem | #63 RF-21 · C9 · la pagada sin intento anotado también se anula | `expected [ Array(1) ] to deeply equal [ …(3) ]` |
| RF-21 · C10 | idem | #63 RF-21 · C10 · si no se puede anular la pagada, 502… | `500: expected 200 to be 502` |
| RF-21 · C11 | idem | #63 RF-21 · C11 · si falla anular un intento sin pagar, 502… | `expected 200 to be 502` |
| RF-21 · C12 | idem | #63 RF-21 · C12 · una suscripción ya cancelada se marca sin PUT | `expected [ Array(1) ] to deeply equal [ …(2) ]` |
| RF-21 · C13 | idem | #63 RF-21 · C13 · no se anula lo ya anulado… | `expected [ {…} ] to have a length of 2 but got 1` |
| RF-21 · C14 | idem | #63 RF-21 · C14 · sin anular ni anotar si una comprobación falla… | verde hoy (regresión) |

Pruebas viejas ajustadas (RO-99):
- En `cobro-mercadopago.test.ts`: «C1» y «C20b» de #22 quedan en rojo por `idExterno` y `suscripcionExterna`. «C14» siembra
  el intento `pre-1` y sigue verde. Los dos pagos del arnés de la batería suman `suscripcionExterna: "pre-1"`.
- En `avisos-catalogo`, `avisos-textos`, `avisos-preferencias` e `integracion-cuentas`: rojo por
  `operador_pago_sin_plan` ausente (lista de 18).

## Comando y resumen
`cd capabase_core && pnpm exec vitest run cobro-plan-pagado cobro-notificacion-tope cobro-contrato cobro-mercadopago avisos-catalogo avisos-textos avisos-preferencias integracion-cuentas`

Test Files 8 failed (8) · **Tests 40 failed | 86 passed (126)**. Sin errores de import ni de colección.
`pnpm typecheck` desde la raíz: todos los paquetes terminan en `Done`.

## Cn sin test propio
- RF-18 · C18: es la suite entera y el typecheck. Se verifica con `pnpm --filter @capabase/core test`,
  `pnpm --filter @capabase/core typecheck` y `pnpm --filter capausuario_nicho_juridico test`.
- RF-21 · C16: mide la suite y el código fuente. Se verifica con los ocho comandos del criterio (cuatro `pnpm` y cuatro
  `grep` sobre `capabase_core/src`).

## Candado
El constructor no puede editar estos archivos:
- `capabase_core/test/cobro-plan-pagado.test.ts` (nuevo)
- `capabase_core/test/cobro-notificacion-tope.test.ts` (nuevo)
- `capabase_core/test/cobro-contrato.test.ts`
- `capabase_core/test/cobro-mercadopago.test.ts`
- `capabase_core/test/avisos-catalogo.test.ts`
- `capabase_core/test/avisos-textos.test.ts`
- `capabase_core/test/avisos-preferencias.test.ts`
- `capabase_core/test/integracion-cuentas.test.ts`
