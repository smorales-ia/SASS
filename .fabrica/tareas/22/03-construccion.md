# Construcción · tarea 22 · bloque 2/6 (RF-21 · Mercado Pago) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/cobro/mercadopago.ts | A | Adaptador `mercadopago` de `ProveedorCobro` y `mercadoPagoFromEnv(env, { producto })` (null si falta `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` o `CAPABASE_APP_URL`; `MP_API_URL` vacía → `https://api.mercadopago.com`). `iniciar` (`POST /preapproval` con los seis campos exactos), firma `x-signature` (HMAC-SHA256, `timingSafeEqual`, `ts` < 10 min, id en minúsculas; 401 sin `fetch`), consulta del cobro autorizado y de su suscripción (empresa por `external_reference`), tópico de suscripción (cancelada → `suscripcion_cancelada`), `procesarVuelta` (consulta `GET /preapproval/{id}`, nunca da `pago_confirmado`), `sincronizar` (búsqueda por `external_reference` + cobros autorizados), `cambiarPlan`/`cancelar`/`reanudar` (búsqueda + un `PUT`). Cada llamada con `AbortSignal.timeout(10_000)`; errores «Mercado Pago respondió <status>» / «no respondió a tiempo», sin token, secreto ni cuerpo; los secretos viven solo en el cierre. Tabla única `POR_CONFIRMAR_MP` (forma fijada por 02-pruebas.md). |
| capabase_core/src/cobro/proveedor.ts | M | Miembro opcional `procesarVuelta?` en `ProveedorCobro`; `cobroFromEnv(env, { producto })` con el caso `mercadopago` (sin sus variables: manual y un `console.warn` que nombra solo las variables que faltan y `CAPABASE_COBRO`). |
| capabase_core/src/engine/capabase.ts | M | Solo cableado: `cobroFromEnv(process.env, { producto: this.pack.branding.productName })`. |
| capabase_core/src/api/handler.ts | M | `cobro/:proveedor/vuelta` (GET y POST) llama a `procesarVuelta` si el proveedor lo tiene, aplica sus eventos con `app.cobro.aplicar` y redirige igual (303) a `/configuracion/plan?pago=confirmando`; una consulta fallida se registra en el log (solo el mensaje del adaptador, sin secretos) y no impide la redirección (S6). |
| capabase_core/src/cobro/contratar.ts | — | Sin cambios: el 409 «plan ya contratado» en su lugar del orden ya lo construyó el bloque 1 (S1); C6 y C7 lo comprueban en verde. |

## Criterios → test que lo cubre
Todas en `capabase_core/test/cobro-mercadopago.test.ts` (verde: `pnpm --filter @capabase/core exec vitest run cobro-mercadopago` → 32 passed).
- C1 → «C1 · contratar crea la suscripción con pago pendiente»
- C2 → «C2 · subscribe con Mercado Pago redirige al enlace de pago»
- C3 → «C3 · sin sus variables queda el cobro manual»
- C4 → «C4 · MP_API_URL por omisión y APP_URL sin barra final»
- C5 → «C5 · un plan sin precio no va a Mercado Pago»
- C6 → «C6 · una cuenta con plan contratado no contrata otra vez»
- C7 → «C7 · el 409 va después de rol, plan y datos de facturación»
- C8 → «C8 · desde suspendida se vuelve a contratar»
- C9 → «C9 · la vuelta consulta y nunca activa sola»
- C10 → «C10 · firma inválida: 401 sin efectos»
- C11 → «C11 · ts viejo o datos de firma ausentes: 401»
- C12 → «C12 · el id del texto firmado va en minúsculas»
- C13 → «C13 · la firma se compara en tiempo constante» + `grep -c "timingSafeEqual"` = 2 y el `grep -nE` de la spec sin salida (código 1)
- C14 → «C14 · pago confirmado una sola vez aunque llegue repetido»
- C15 → «C15 · manda la consulta, no el aviso: pago rechazado»
- C16 → «C16 · cobro en proceso: sin efectos»
- C17 → «C17 · la empresa sale de la consulta»
- C18 → «C18 · suscripción cancelada por el proveedor»
- C19 → «C19 · tópico ajeno: sin consulta ni eventos»
- C20 → «C20 · sincronizar recupera un pago sin notificación»
- C21 → «C21 · cambiar, cancelar y reanudar en Mercado Pago»
- C22 → «C22 · error con el status, sin secretos ni cuerpo»
- C23 → «C23 · consulta fallida: 500 para que Mercado Pago reintente»
- C24 → «C24 · cada llamada se corta a los 10 segundos»
- C25 → «C25 · el adaptador no muestra sus secretos»
- C26 → «C26 · una sola tabla por confirmar» + `grep -c '"init_point"'` = 1
- C27 → `describe("mercadopago")` con los seis casos de la batería, todos aprobados; `pnpm --filter @capabase/core test` → 37 archivos, 542 pruebas en verde; `pnpm --filter @capabase/core typecheck` y `pnpm typecheck` sin errores.
- `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/22/01-spec.md` → «SIN PLANTILLAS», código 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- `cobroFromEnv` recibe `{ producto }` como segundo parámetro opcional (la spec lo pide; los llamadores existentes siguen igual).
- Con `CAPABASE_COBRO=mercadopago` sin sus variables, el aviso del log nombra además las variables que faltan (solo nombres), para que quien despliega sepa cuál falta; sigue conteniendo «CAPABASE_COBRO» y «manual» y es una sola línea por llamada.
- `mercadopago.ts` exporta además `faltantesMercadoPago(env)` (nombres de variables que faltan), que usa `cobroFromEnv` para ese aviso.
- Si a `iniciar` le llega una empresa sin correo de facturación (no debería: `contratar` exige el perfil completo antes), rechaza con un `Error` → 500. No reutiliza el texto «Completa los datos de facturación de tu empresa»: la prueba `facturacion.test.ts › C18` del bloque 1 exige que ese texto viva solo en `cuentas/facturacion.ts`.
- `diaEnSantiago` (fecha `AAAA-MM-DD` del pago en America/Santiago) es una función local de 5 líneas: la misma existe privada en `avisos/contrasena.ts` y en `plataforma/soporte.ts`, y exportarla o moverla a `util/chile.ts` sale de §4 (FA-128). El período usa `santiagoMonth` de `util/chile.ts`.
- `pago_rechazado` lleva `motivo` fijo «Mercado Pago rechazó el cobro» (va al aviso `pago_fallido`: «No pudimos cobrar el plan … : {motivo}»); la Spec no fija el texto.
- `suscripcion_cancelada` lleva `idExterno` = `<id de la suscripción>:cancelada`, para que una cancelación repetida se registre una sola vez en `eventos_cobro`.
- El texto del 401 de firma inválida es «La notificación no trae una firma válida» (S5: lo elige el constructor).

## Notas fuera de alcance (FA-128)
- `diaEnSantiago` está ya tres veces en el núcleo (contrasena, soporte y ahora mercadopago): candidata a `util/chile.ts` en una tarea propia.
- La Spec no regula dos preaprobaciones abiertas si se contrata dos veces desde `prueba` antes de pagar (spec §8).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
