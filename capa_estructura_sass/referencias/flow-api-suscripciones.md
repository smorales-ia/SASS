# Flow · apunte de la API para suscripciones

> Resumen propio de la referencia oficial (developers.flow.cl/api, «Flow API 3.0.1»), consultada el 05-dic-2026.
> Existe para que la fábrica construya el adaptador **sin red**: la nube de la fábrica no llega a flow.cl. Si algo
> choca con la referencia oficial, manda la oficial; el responsable lo comprueba en el sandbox después de la tanda B.

## Base y credenciales
- Producción: `https://www.flow.cl/api` · Sandbox: `https://sandbox.flow.cl/api`.
- Autenticación: parámetro `apiKey` en cada llamada + firma `s` hecha con la `secretKey`. Las dos se obtienen en «Mis
  datos» de la cuenta Flow (sandbox y producción tienen las suyas).
- Respuestas: 200 con el objeto, 400 error de la API, 401 error de negocio. Cuerpo JSON.

## Firma (`s`)
1. Tomar todos los parámetros de la llamada **menos** `s`.
2. Ordenarlos por nombre, ascendente.
3. Concatenar `nombre` + `valor` de cada uno, **sin separadores**.
   Ejemplo: `apiKey=XXXX`, `currency=CLP`, `amount=5000` → `amount5000apiKeyXXXXcurrencyCLP`.
4. HMAC-SHA256 de ese texto con la `secretKey` como llave, en hexadecimal (`createHmac("sha256", secretKey)
   .update(texto).digest("hex")`).
5. Agregar `s` a los parámetros: en GET como query string; en POST como cuerpo `application/x-www-form-urlencoded`.

## Notificaciones (callbacks)
- Flow hace `POST` `application/x-www-form-urlencoded` a la URL indicada, con **un solo parámetro: `token`**.
- El comercio debe llamar al servicio de consulta correspondiente con ese token para conocer el resultado:

| Origen | URL de callback | Consulta |
|---|---|---|
| Pagos de un plan de suscripción | `urlCallback` del plan (`plans/create`) | `payment/getStatus` |
| Registro de tarjeta de un cliente | `url_return` de `customer/register` | `customer/getRegisterStatus` |
| `payment/create` · `customer/collect` | `urlConfirmation` | `payment/getStatus` |

## Listas paginadas
Parámetros `start` (desde 0) y `limit` (por omisión 10, máximo 100). Respuesta `{ total, hasMore (1|0), data: [...] }`.
Mientras `hasMore` sea 1, sumar `limit` a `start` y volver a consultar.

## Servicios que usa el adaptador

| Servicio | Método | Parámetros (además de `apiKey` y `s`) | Responde |
|---|---|---|---|
| `plans/create` | POST | `planId` (texto sin espacios), `name`, `amount`, `currency` (por omisión CLP), `interval` (1 diario, 2 semanal, **3 mensual**, 4 anual), opcionales: `interval_count`, `trial_period_days`, `days_until_due` (por omisión 3), `periods_number`, `urlCallback`, `charges_retries_number` (por omisión 3) | Objeto Plan |
| `plans/get` · `plans/edit` · `plans/list` | GET · POST · GET | `planId` / campos a editar / paginación | Plan · lista |
| `customer/create` | POST | `name`, `email`, `externalId` (id del cliente en nuestro sistema) | Objeto Customer con `customerId` (`cus_…`) |
| `customer/register` | POST | `customerId`, `url_return` | `{ url, token }` → redirigir a `url + "?token=" + token` |
| `customer/getRegisterStatus` | GET | `token` | `{ status, customerId, creditCardType, last4CardDigits, … }` (`status "1"` en el ejemplo de registro exitoso) |
| `customer/get` | GET | `customerId` | Customer (incluye `status`, `last4CardDigits`, `registerDate`) |
| `subscription/create` | POST | `planId`, `customerId`, opcionales: `subscription_start` (yyyy-mm-dd), `couponId`, `trial_period_days`, `periods_number`, `external_subscription_id` (único por comercio, máx. 100) | Objeto Subscription |
| `subscription/get` | GET | `subscriptionId` | Subscription con su `status` e `invoices` |
| `subscription/changePlan` | POST | `subscriptionId`, `newPlanId`, opcional `startDateOfNewPlan` (yyyy-mm-dd, dentro del ciclo de facturación vigente; puede ser a futuro) | Respuesta del cambio |
| `subscription/cancel` | POST | `subscriptionId`, `at_period_end` (**1** al final del período vigente, 0 inmediata) | Subscription |
| `payment/getStatus` | GET | `token` | PaymentStatus: `flowOrder`, `commerceOrder`, `status`, `amount`, `currency`, `payer`, `paymentData` … |
| `payment/getStatusExtended` | GET | `token` | Igual, más `lastError { code, message }` del último intento |
| `invoice/get` | GET | `invoiceId` | Invoice (importe) |
| `invoice/getOverDue` | GET | paginación, opcional `planId` | Lista de importes vencidos (no pagados con `due_date` pasado) |
| `invoice/outsidePayment` | POST | `invoiceId`, `date` (yyyy-mm-dd), opcional `comment` | Da por pagado un importe pagado fuera de Flow |
| `invoice/retryToCollect` | POST | `invoiceId` | Reintenta el cobro de un importe |

## Estado de un pago (`status` de PaymentStatus)
Valores de uso común en la documentación de Flow: 1 pendiente, 2 pagada, 3 rechazada, 4 anulada. **Confirmar en el
sandbox** (tanda B, paso del responsable) antes de producción; el adaptador los mapea en una sola tabla para
corregirlos en un solo lugar.

## Códigos de error del último intento (`lastError.code`, servicios extendidos)
-1 tarjeta inválida · -2 error de conexión · -3 excede monto máximo · -4 fecha de expiración inválida · -5 problema
de autenticación · -6 rechazo general · -7 tarjeta bloqueada · -8 tarjeta vencida · -9 transacción no soportada ·
-10 problema en la transacción · -11 excede límite de reintentos · 999 desconocido. Se muestran al admin como
«No pudimos cobrar tu plan: <motivo en palabras>».

## Sandbox
- Datos de prueba (tarjetas y RUT de simulación del banco) en la sección «Realizar pruebas en nuestro ambiente
  Sandbox» de la referencia oficial. No se copian aquí: los usa el responsable a mano en el sandbox.
- Colecciones de Postman oficiales por grupo (Plans, Customer, Subscription, Invoices) con la firma ya programada.
