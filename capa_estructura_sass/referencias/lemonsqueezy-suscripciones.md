# Lemon Squeezy · apunte para un adaptador futuro

> Resumen propio de docs.lemonsqueezy.com, consultado el 05-dic-2026. **No se construye en la tanda B:** queda
> preparado para una tarea suelta si el responsable decide vender en dólares a clientes fuera de Chile. Antes de esa
> tarea, el responsable confirma que su cuenta puede recibir pagos desde Chile y el estado vigente del servicio
> (pertenece a Stripe desde 2024). Lo marcado «confirmar» se revisa contra la referencia de la API al construir.

## Qué es y cuándo conviene
- Es **comerciante registrado** (merchant of record): vende a su nombre, cobra y declara los impuestos del país del
  comprador y paga al vendedor. Precios en USD (u otras monedas que soporte).
- Sirve para clientes **fuera de Chile**. **No emite factura chilena**: una empresa chilena que necesita recuperar el
  IVA debe pagar con Mercado Pago, Flow o cobro manual.

## Modelo en Lemon Squeezy
- Una **tienda** (`store`), un **producto** de suscripción por SaaS y una **variante** por plan, con su precio
  mensual. El plan de nuestro catálogo guarda `idsProveedor.lemonsqueezy` (id de la variante) y `precioUsd` solo
  para mostrarlo.

## API
- Base `https://api.lemonsqueezy.com/v1`, formato JSON:API (`Accept` y `Content-Type`:
  `application/vnd.api+json`), `Authorization: Bearer <API_KEY>`.
- Recursos que usa el adaptador (existen en la referencia; **confirmar** los atributos exactos al construir):

| Acción | Recurso |
|---|---|
| Crear el enlace de pago | «Create a checkout» (`POST /v1/checkouts`) con la tienda, la variante y datos propios en `checkout_data.custom` (el id de la empresa) → URL del checkout alojado |
| Consultar | «Retrieve a subscription» (`GET /v1/subscriptions/{id}`) |
| Cambiar de plan | «Update a subscription» (`PATCH /v1/subscriptions/{id}`, nueva variante) |
| Cancelar | «Cancel a subscription» (`DELETE /v1/subscriptions/{id}`): queda cancelada y vence al final del período |
| Reanudar | «Update a subscription» (deshacer la cancelación antes de que venza) |
| Facturas del período | «Subscription invoices» (listar y consultar) |

## Webhooks
- Se crean en el panel o por API con un **secreto de firma** propio (texto aleatorio de 6 a 40 caracteres).
- Cada petición trae la cabecera `X-Signature`: HMAC-SHA256 en hexadecimal del **cuerpo crudo** con ese secreto.
  Calcularlo sobre el cuerpo tal como llegó (antes de interpretar el JSON) y comparar en tiempo constante.
- Eventos de suscripción a escuchar (**confirmar** la lista vigente en «Event types»): creación, actualización, pago
  exitoso, pago fallido, cancelación y expiración de la suscripción. Los datos propios del checkout (id de la
  empresa) vuelven en la metadata del evento.
- Como en los demás proveedores: tras validar la firma, se consulta la suscripción y se aplica lo que diga la
  consulta.

## Modo de prueba
Lemon Squeezy tiene modo de prueba (tienda en test mode y tarjetas de prueba). Las pruebas automáticas del
adaptador simulan `fetch` y firman los eventos con un secreto de prueba; deben pasar la batería de contrato.
