# Mercado Pago · apunte de la API de Suscripciones

> Resumen propio de la documentación oficial de Mercado Pago Chile (mercadopago.cl/developers, sección Suscripciones
> y Webhooks), consultada el 05-dic-2026. Existe para que la fábrica construya el adaptador **sin red**: la nube de la
> fábrica no llega a Mercado Pago. Si algo choca con la documentación oficial, manda la oficial. Lo marcado
> «confirmar» lo comprueba el responsable con un usuario de prueba después de la tanda B.

## Disponibilidad y modelo
- Suscripciones está disponible en Chile: cobros recurrentes automáticos, pago con o sin cuenta de Mercado Pago,
  reintentos automáticos de cobros rechazados, frecuencia semanal, mensual o anual, URL de regreso configurable.
- Dos modelos:
  - **Con plan asociado** (`/preapproval_plan` + `/preapproval`): la suscripción se crea con `card_token_id` y en
    estado `authorized`; exige tokenizar la tarjeta en nuestra página. **No se usa.**
  - **Sin plan asociado, con pago pendiente** (`/preapproval` con `status: "pending"`): no se define el medio de
    pago al crearla; el cliente lo completa en el enlace de pago de Mercado Pago. **Es el que usa el adaptador.**

## Credenciales y llamadas
- Base: `https://api.mercadopago.com`. Cabeceras: `Authorization: Bearer <ACCESS_TOKEN>` y
  `Content-Type: application/json`.
- Credenciales de prueba y de producción, y usuarios de prueba (comprador y vendedor), se crean en «Tus
  integraciones» → la aplicación → Credenciales / Cuentas de prueba.

## Servicios que usa el adaptador

| Acción | Llamada | Cuerpo o parámetros |
|---|---|---|
| Crear suscripción | `POST /preapproval` | `reason`, `external_reference` (id de la empresa), `payer_email`, `auto_recurring { frequency: 1, frequency_type: "months", transaction_amount, currency_id: "CLP" }` (opcionales `start_date`, `end_date`), `back_url`, `status: "pending"` |
| Enlace de pago | respuesta de `POST /preapproval` | campo `init_point` (**confirmar** el nombre en la respuesta real) |
| Consultar suscripción | `GET /preapproval/{id}` | — |
| Buscar suscripciones | `GET /preapproval/search` | filtros por query, entre ellos `external_reference` |
| Cambiar monto | `PUT /preapproval/{id}` | `auto_recurring.transaction_amount` y `auto_recurring.currency_id` |
| Pausar | `PUT /preapproval/{id}` | `status: "paused"` |
| Reactivar | `PUT /preapproval/{id}` | `status: "authorized"` |
| Cancelar | `PUT /preapproval/{id}` | `status: "canceled"` |
| Consultar un cobro de la suscripción | `GET /authorized_payments/{id}` | — (forma de la respuesta en «La cuota», abajo) |
| Buscar los cobros de una suscripción | `GET /authorized_payments/search` | `preapproval_id` (también `payment_id`, `payer_id`); responde `{ paging, results }` |

## Cobros y reintentos (modelo de pago autorizado)
- El primer cobro se acredita aproximadamente en 1 hora tras suscribirse. Al validar la tarjeta, Mercado Pago puede
  hacer un cargo mínimo que luego devuelve.
- Cada cuota queda `processed` (pagada, o rechazada sin más reintentos), `waiting for gateway` (en proceso) o
  `recycling` (rechazada, en reintentos).
- Una cuota rechazada se reintenta hasta 4 veces dentro de una ventana de 10 días.
- Tras 3 cuotas con pago rechazado, Mercado Pago da de baja la suscripción y avisa al vendedor por correo.
- El resultado de una cuota no afecta a las siguientes.

### La cuota (`/authorized_payments`)
Confirmado el 8-dic-2026 con la referencia de la API («Search in invoices») y la prueba real en `dev`: el `status` de
primer nivel es **el de la cuota**, no el del pago; el resultado del pago va anidado en `payment`.

```json
{ "id": 6114264375, "type": "scheduled", "date_created": "…", "last_modified": "…",
  "preapproval_id": "2c93…", "reason": "…", "external_reference": "…", "currency_id": "CLP",
  "transaction_amount": "25", "debit_date": "…", "retry_attempt": 4, "status": "scheduled",
  "summarized": "pending", "payment": { "id": 19951521071, "status": "approved", "status_detail": "accredited" } }
```

- `status` (cuota): `scheduled`, `processed`, `recycling` (rechazada, en reintentos), `canceled`.
- `payment.status` (pago): `approved`, `rejected`, `pending`…, con `payment.status_detail` (`accredited`…). El pago
  anidado no trae fecha: la del cobro es `debit_date` (o `date_created` si falta).
- `transaction_amount` puede venir como texto.
- Cómo lo lee el adaptador (pago confirmado, rechazo que espera mientras la cuota está en `recycling`): tabla
  `POR_CONFIRMAR_MP` de `capabase_core/src/cobro/mercadopago.ts`.

## Notificaciones (webhooks)
- Tópicos de suscripciones: `subscription_preapproval` (creación y cambios de una suscripción),
  `subscription_authorized_payment` (cada cobro recurrente), `subscription_preapproval_plan` (planes; no se usa).
- La documentación indica que, para Suscripciones, la URL de notificación **no** se configura desde «Tus
  integraciones» sino durante la creación. **Confirmar** con un usuario de prueba cómo queda registrada (campo de
  la creación o configuración de la aplicación) y dejarlo anotado en el adaptador.
- Mercado Pago espera 200 o 201 en menos de 22 segundos; si no, reintenta cada 15 minutos y después con plazos
  mayores. Por eso la ruta responde enseguida y procesa de forma idempotente.

### Validar la firma
1. La cabecera `x-signature` trae `ts=<marca de tiempo>,v1=<firma>`: separar por `,` y luego por `=`.
2. Armar el texto con esta plantilla, sin espacios:
   `id:<data.id>;request-id:<x-request-id>;ts:<ts>;`
   - `<data.id>`: el parámetro `data.id` de la query de la URL; si trae letras mayúsculas, pasarlas a minúsculas.
   - `<x-request-id>`: la cabecera `x-request-id` de la notificación.
3. HMAC-SHA256 de ese texto con la clave secreta del webhook, en hexadecimal; comparar con `v1` en tiempo constante.
4. Si no coincide, responder 401 y no hacer nada. Si coincide, consultar el recurso (`GET /preapproval/{id}` o el
   cobro) y aplicar lo que diga la consulta, nunca lo que diga la notificación.

## Pruebas
- Las pruebas automáticas simulan `fetch` y generan notificaciones firmadas con una clave de prueba.
- La prueba real la hace el responsable con credenciales de prueba y un usuario comprador de prueba (sección
  «Prueba de integración» de Suscripciones).
