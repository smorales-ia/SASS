# Pruebas en rojo · tarea #63 · bloque 3/6 (RF-23, RF-24) · vuelta 0

## Para el constructor y el director
1. **Batería de contrato** (`src/cobro/contrato.test-kit.ts`, la escribe el constructor): los arneses ya traen
   `notificaciones.devolucion` e `intentoAbandonado`. La falla de la devolución debe decir «devolución» y la del intento,
   «intento abandonado». Se miran todas las peticiones de cambiar, cancelar y reanudar, no solo la primera.
2. El arnés de Mercado Pago ahora trae `suscripcionExterna: "pre-1"` y lista primero un intento `pending`.
3. Las pruebas van en `capabase_core/test/` (skill `reglas-proyecto`), no co-ubicadas.

## Vuelta 3 · pendientes del aprobador (dos pruebas de regresión)
Cubren código que ya existe: salen en verde y su valor se comprobó mutando el código en memoria al transformarlo (sin
editar ningún archivo de la app). Ambas en `capabase_core/test/cobro-morosidad-cierre.test.ts`.

| Cn | Caso | Falla con (mutación) |
|---|---|---|
| RF-23 · C13 | C13 · un cobro de la suscripción que la pasarela ya informó cancelada deja la cuenta activa hasta el nuevo fin | sin el `cancelarAlFinal` de `suscripciones.ts:187`: `en mora: expected {…} to match object { estado: 'activa', … }` |
| RF-23 · C1 | C1 · en un mismo lote de sincronizar, el pago confirmado se aplica antes que un rechazo o una devolución anteriores | `aplicar(p.id, eventos)`: `rechazo: expected [ …(2) ] to have a length of +0`; `eventos.sort` en el mismo arreglo: orden distinto |

- El mismo comando del bloque (abajo), tras la vuelta 3: 11 archivos, **193 pasados, 0 fallidos**, código 0.
  `pnpm typecheck`: código 0.
- En el control del pago manual el nuevo período parte del fin vigente (`FIN`) y termina el 2027-02-10, no un mes
  desde hoy.

## Cn → prueba
Rutas relativas a `capabase_core/test/`.

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| RF-23 · C1 | `cobro-morosidad-cierre.test.ts` | C1 · un rechazo anterior al último pago no abre la mora | `expected 'pago_pendiente' to be 'activa'` |
| RF-23 · C2 | idem | C2 · un rechazo del mismo día o posterior… | verde hoy (regresión) |
| RF-23 · C3 | idem | C3 · sin fecha o sin pagos el rechazo se aplica como antes | verde hoy (regresión) |
| RF-23 · C4 | `cobro-mercadopago-cierre.test.ts` | C4 · rechazo, devolución y contracargo con su fecha | solo sale 1 evento de 3 |
| RF-23 · C4 (§3) | idem | C4 · la fecha del rechazo es el día en Santiago… | sin `fecha` |
| RF-23 · C5 | `cobro-morosidad-cierre.test.ts` | C5 · la devolución del cobro vigente abre la mora con su motivo | motivo distinto del esperado |
| RF-23 · C6 | idem | C6 · …avisa a los operadores activos | `expected [] to have a length of 1` |
| RF-23 · C7 | idem | C7 · sin entrar en mora por una devolución no se avisa… | `expected 'pago_pendiente' to be 'activa'` |
| RF-23 · C8 | `avisos-catalogo.test.ts` | RF-23 · C8 · operador_pago_devuelto va a operadores… | `expected undefined to deeply equal {…}` |
| RF-23 · C9 | `cobro-contrato.test.ts` | RF-23 · C9 · la batería exige la devolución | `expected [] to deeply equal ['rechazo produce pago_rechazado']` |
| RF-23 · C10 | `cobro-mercadopago-cierre.test.ts` | C10 · la cancelación dice qué suscripción se canceló | sin `suscripcionExterna` |
| RF-23 · C11 | `cobro-morosidad-cierre.test.ts` | C11 · …corta el plan al fin del período | sin `cancelarAlFinal` |
| RF-23 · C12 | idem | C12 · …intento abandonado u otra suscripción no toca la cuenta | verde hoy (regresión) |
| RF-23 · C13 | idem | C13 · la cancelación no cambia el estado… | falta `suscripcionExternaCancelada` |
| RF-23 · C14 | idem | C14 · el cierre no llama al proveedor… | `to be called +0 times, but got 1` |
| RF-23 · C15 | `cobro-mercadopago-cierre.test.ts` | C15 · la tarea cierra la cuenta… | `expected [ Array(1) ] to deeply equal []` |
| RF-23 · C16 | idem | C16 · sincronizar recupera la cancelación… | `expected [] to deeply equal [ {…} ]` |
| RF-23 · C17 | `cobro-morosidad-cierre.test.ts` | C17 · la cancelación se aplica una sola vez… | sin `cancelarAlFinal` tras el evento |
| RF-23 · C18 | idem | C18 · cobros sincroniza las suspendidas por impago | `called 1 times, but got 0` |
| RF-24 · C1 | `cobro-mercadopago.test.ts` | RF-24 · C1 · con el id guardado… | `PUT` a `pre-abandonada` |
| RF-24 · C2 | idem | RF-24 · C2 · el cierre de la cancelación… | `PUT` a `pre-abandonada` |
| RF-24 · C3 | idem | RF-24 · C3 · sin id guardado… | `authorized cambiarPlan`: `PUT` al intento |
| RF-24 · C4 | idem | RF-24 · C4 · sin suscripción pagada… | `expected undefined to be 409` |
| RF-24 · C5 | `cobro-cambios.test.ts` | RF-24 · C5 · el intento abandonado no recibe… | URL de los `PUT` distinta |
| RF-24 · C6 | idem | RF-24 · C6 · al volver a contratar y pagar… | `PUT` a otra suscripción |
| RF-24 · C7 | `cobro-mercadopago.test.ts` | RF-24 · C7 · los estados… en la tabla por confirmar | la tabla no contiene `"authorized"` |
| RF-24 · C8 | `cobro-contrato.test.ts` (y arnés de Mercado Pago) | RF-24 · C8 · la batería rechaza actuar sobre un intento abandonado | `n: expected [] to deeply equal […]` |
| RF-24 · C9 | `cobro-cambios.test.ts` | RF-24 · C9 · la tarea cierra la suscripción pagada | `PUT` al intento |
| RF-24 · C10 | idem | RF-24 · C10 · …responde 409 sin efectos | `expected 200 to be 409` |
| RF-24 · C11 | `integracion-cobro.test.ts` | C3 · cambio de plan, mora por tareas… | hay un `GET` de búsqueda antes del `PUT` |

Pruebas viejas ajustadas (RO-99), rojas por la razón esperada:
- `cobro-mercadopago` «rechazo sin más reintentos»: espera `fecha: "2026-12-05"`.
- `cobro-morosidad` C16: E (`suspendida (impago)`) ahora espera una llamada.
- `avisos-catalogo`, `avisos-textos`, `avisos-preferencias`, `integracion-cuentas`: 19 eventos y 13 no apagables, con
  `operador_pago_devuelto`.

## Comando y resumen
`cd capabase_core && pnpm exec vitest run test/cobro-morosidad-cierre.test.ts test/cobro-mercadopago-cierre.test.ts test/cobro-contrato.test.ts test/cobro-mercadopago.test.ts test/cobro-morosidad.test.ts test/cobro-cambios.test.ts test/integracion-cobro.test.ts test/avisos-catalogo.test.ts test/avisos-textos.test.ts test/avisos-preferencias.test.ts test/integracion-cuentas.test.ts`

Test Files 11 failed (11) · **Tests 42 failed | 149 passed (191)**. Sin errores de import ni de colección.
`pnpm typecheck` desde la raíz: todos los paquetes terminan en `Done`.

## Cn sin test propio
- RF-23 · C19: es la suite entera y un `grep`. Se verifica con `pnpm --filter @capabase/core test`,
  `pnpm --filter @capabase/core typecheck`, `pnpm --filter capausuario_nicho_juridico test` y
  `grep -rl "el pago fue devuelto o desconocido" capabase_core/src` (exactamente una línea).

## Candado
El constructor no puede editar estos archivos:
- `capabase_core/test/cobro-morosidad-cierre.test.ts` (nuevo)
- `capabase_core/test/cobro-mercadopago-cierre.test.ts` (nuevo)
- `capabase_core/test/cobro-contrato.test.ts`
- `capabase_core/test/cobro-mercadopago.test.ts`
- `capabase_core/test/cobro-cambios.test.ts`
- `capabase_core/test/cobro-morosidad.test.ts`
- `capabase_core/test/integracion-cobro.test.ts`
- `capabase_core/test/avisos-catalogo.test.ts`
- `capabase_core/test/avisos-textos.test.ts`
- `capabase_core/test/avisos-preferencias.test.ts`
- `capabase_core/test/integracion-cuentas.test.ts`
