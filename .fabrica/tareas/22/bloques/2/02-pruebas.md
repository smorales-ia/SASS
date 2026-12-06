# Pruebas en rojo · tarea 22 · bloque 2/6 · RF-21 Mercado Pago

Archivo de test: `capabase_core/test/cobro-mercadopago.test.ts` (la skill `reglas-proyecto` manda las pruebas del núcleo a `capabase_core/test/`).

## Comando y resumen
`pnpm --filter @capabase/core exec vitest run cobro-mercadopago` → 32 pruebas: **29 fallidas, 3 pasan** (C5, C6, C7: el 409 y el plan sin precio ya los construyó el bloque 1; aquí se comprueban con Mercado Pago, sin efecto que falte).
`pnpm --filter @capabase/core typecheck` → sin errores.

## Cn → test → falla con
| Cn | Caso | Falla con |
|---|---|---|
| C1 | C1 · contratar crea la suscripción con pago pendiente | Cannot find module `src/cobro/mercadopago` (lo crea la spec) |
| C2 | C2 · subscribe con Mercado Pago redirige al enlace de pago | expected `{tipo:'instrucciones'}` to deeply equal `{tipo:'redirigir'}` |
| C3 | C3 · sin sus variables queda el cobro manual | Cannot find module `src/cobro/mercadopago` |
| C4 | C4 · MP_API_URL por omisión y APP_URL sin barra final | Cannot find module |
| C5 | C5 · un plan sin precio no va a Mercado Pago | pasa ya (bloque 1) |
| C6 | C6 · una cuenta con plan contratado no contrata otra vez | pasa ya (bloque 1) |
| C7 | C7 · el 409 va después de rol, plan y datos de facturación | pasa ya (bloque 1) |
| C8 | C8 · desde suspendida se vuelve a contratar | expected `instrucciones` to deeply equal `redirigir` |
| C9 | C9 · la vuelta consulta y nunca activa sola | Cannot find module (la tabla da el parámetro de la vuelta) |
| C10 | C10 · firma inválida: 401 sin efectos | expected 404 to be 401 (la ruta no existe sin el proveedor elegido) |
| C11–C12 | C11 · ts viejo o datos de firma ausentes: 401 · C12 · el id del texto firmado va en minúsculas | Cannot find module |
| C13 | C13 · la firma se compara en tiempo constante | ENOENT `src/cobro/mercadopago.ts` (más el grep de la spec) |
| C14–C17 | C14 · pago confirmado una sola vez… · C15 · manda la consulta, no el aviso… · C16 · cobro en proceso… · C17 · la empresa sale de la consulta | Cannot find module (tabla) |
| C18–C21 | C18 · suscripción cancelada… · C19 · tópico ajeno… · C20 · sincronizar recupera… · C21 · cambiar, cancelar y reanudar… | Cannot find module |
| C22–C25 | C22 · error con el status… · C23 · consulta fallida: 500… · C24 · cada llamada se corta a los 10 segundos · C25 · el adaptador no muestra sus secretos | Cannot find module |
| C26 | C26 · una sola tabla por confirmar | Cannot find module (más el grep de la spec) |
| C27 | `describe("mercadopago")` con los 6 casos de la batería: contratar redirige · firma inválida se rechaza sin efectos · notificación válida se confirma consultando y se aplica una vez · rechazo produce pago_rechazado · cambiar, cancelar y reanudar llaman al proveedor · sincronizar recupera un pago perdido | Cannot find module |

Los «Cannot find module» son el import diferido del archivo que la spec crea; el resto de la prueba (firma, rutas, doble de `fetch`) ya está armado.

## Forma que fija la prueba (el constructor la sigue)
`POR_CONFIRMAR_MP` exportada con: `campoEnlacePago` (`"init_point"`), `registroNotificacion`, `parametroVuelta`, `consultaCobro` (ruta con `{id}`), `busquedaCobros` (ruta con `{id}` = id de la suscripción), `campoCobro { estado, importe, fecha, suscripcion }`, `estadoCobro { pagado, rechazado, enProceso }`, `estadoSuscripcionCancelada`, `unidadTs`. Respuestas simuladas: cobro = objeto plano con `id` y esos campos (`importe` número JSON); búsquedas (suscripciones y cobros) = `{ results: [...] }`; suscripción = `{ id, status, external_reference }`. El adaptador llama a `globalThis.fetch` en cada llamada (la batería lo reemplaza por caso) y la ruta de notificación recibe `x-signature`/`x-request-id` en minúsculas.

## Cn sin test vitest (comando de verificación)
- C13 (parte tiempo constante): `grep -c "timingSafeEqual" capabase_core/src/cobro/mercadopago.ts` ≥ 1 y `grep -nE "\bv1 (===|!==)|(===|!==) v1([^.[:alnum:]_]|$)" capabase_core/src/cobro/mercadopago.ts` sin salida; el test lee el archivo para ambas.
- C26 (parte texto): `grep -c '"init_point"' capabase_core/src/cobro/mercadopago.ts` imprime `1`; el test también lo cuenta.
- C27: `pnpm --filter @capabase/core exec vitest run cobro-mercadopago`, `pnpm --filter @capabase/core test` y `pnpm --filter @capabase/core typecheck` con código 0.

## Candado
Archivos de test creados o tocados (el constructor no puede editarlos):
- `capabase_core/test/cobro-mercadopago.test.ts`
