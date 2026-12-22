# Brevo · correo de entrada (RF-69) y respuesta en la misma cadena (RF-70)

> Leído el 21-dic-2026 en <https://developers.brevo.com/docs/inbound-parse-webhooks>. La nube de la fábrica no llega a esa
> página. Lo que dice «por confirmar» no se pudo leer: va a la tabla de campos por confirmar del adaptador.

## DNS
Un subdominio solo para recibir, distinto del de envío (`correo.juridico.iapro.cl`) y verificado en Brevo, con dos MX:

| Prioridad | Servidor |
|---|---|
| 10 | `inbound1.sendinblue.com.` |
| 20 | `inbound2.sendinblue.com.` |

## Crear el aviso
`POST https://api.brevo.com/v3/webhooks` con `"type": "inbound"`, `"events": ["inboundEmailProcessed"]`, `"url"`,
`"domain"` (el subdominio de entrada) y `"description"`.

## Lo que llega
Raíz `{ "items": [ … ] }`. Cada elemento:

| Campo | Tipo |
|---|---|
| `Uuid` | lista de textos |
| `MessageId`, `InReplyTo` (puede faltar) | texto |
| `From`, `ReplyTo` (puede faltar) | `{ Address, Name }` |
| `To`, `Cc`, `Recipients` | listas |
| `SentAtDate`, `Subject`, `RawHtmlBody`, `RawTextBody` | texto |
| `Attachments` | lista de `{ Name, ContentType, ContentLength, ContentID, DownloadToken }` (`ContentLength` es estimado) |
| `Headers` | la tabla dice lista; el ejemplo trae objeto clave-valor: aceptar ambos |
| `Spam.Score` | la tabla dice `Spam.Score`; el ejemplo, `SpamScore`: aceptar ambos |

El adjunto no viene en el aviso: se baja aparte con su `DownloadToken`.

## Por confirmar con la cuenta real
| Dato | Supuesto para construir |
|---|---|
| Ruta de descarga del adjunto | `GET /v3/inbound/attachments/{DownloadToken}` con cabecera `api-key` |
| Autenticación del aviso | no se documenta: el secreto va en la ruta (`entrada/correo/:secreto`), se compara en tiempo constante y no se escribe en el log |
| Reintentos ante un error | puede repetir: `MessageId` evita procesar dos veces |
| Tamaño máximo y plan exigido | tope propio de la app; el plan se ve al activar |
| `POST /v3/smtp/email` acepta `headers` con `In-Reply-To` y `References`, `replyTo`, `cc` y `attachment` | sí a todos; si no, se envía sin cabeceras de cadena, con el mismo asunto y `Re:` |
| Permiso de la clave de API actual | hoy es solo «Emails transaccionales»: puede hacer falta otra clave para bajar adjuntos |
