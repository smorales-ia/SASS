# Spec · tarea 108 · Lectura con IA: no perder datos por respuestas cortadas ni documentos largos

Estado: LISTA

- **Interfaz:** APP · **Tipo:** fix · **Scope:** fabrica-saas-documental · **Issue:** #108

## 1. Objetivo
El núcleo (`capabase_core`) deja de perder lo que la IA ya leyó: el tope de salida se configura, una respuesta cortada
por largo se completa pidiendo solo lo que falta en grupos, y un documento largo se manda entero por partes (lectura y
cotejo). Además la solicitud reintenta sin `temperature` si el modelo la rechaza, con OpenRouter exige proveedores sin
retención ni entrenamiento, y ningún error registrado lleva texto de los documentos ni la clave. Sirve a los dos nichos;
la interfaz no cambia.

## 2. Contexto (fuentes)
- **ADR-013** · gateway compatible con OpenAI (OpenRouter por defecto) y lector local de respaldo «si la IA falla»; la
  interfaz nunca nombra modelos ni proveedores.
- **RF-65** (Spec §1.13) · cada dato leído guarda su origen: un dato leído con IA queda con origen `ai` y uno del
  lector local con origen `heuristic` (`capabase_core/src/engine/capabase.ts:2848-2864`).
- **RF-68** (Spec §1.14) · lo que no se puede comprobar en el cotejo queda «Revísalo tú» (`unreadable`), nunca como
  coincidente.
- **RF-48** (Spec §1.11) · los errores que salen al registro nunca llevan documentos; skill `stack-app` §Sentry: un
  servicio caído se avisa con su status («<servicio> respondió <status>»), nunca con el cuerpo.
- **Spec §1.11** (encabezado) · lo que depende de una clave externa se construye y prueba con respuestas simuladas.
- **RN-12** · RO-86 · solo muestras ficticias en las pruebas. **RO-99** · un cambio que solo agrega no rompe pruebas
  viejas (búsqueda hecha: ninguna prueba fija `max_tokens`, `maxTokens`, `temperature`, «texto truncado», «servicio de
  IA respondió», `finish_reason` ni `OpenAICompatibleGateway`).
- **Issue #108** «Qué se pide» y «Criterios» C1–C7: fija el comportamiento (el responsable lo pide; la Spec no tiene una
  RF propia del gateway, ver §8).
- El issue cita también **RF-45**, que en la Spec es «Archivos servidos sin riesgo» (§1.11): no corresponde a este
  pedido y no entra (§7 P2).
- Sin ⚠ en el mapa para RF-65 ni RF-68. Sin adjuntos.

## 3. Alcance
**SÍ**
- `LLM_MAX_TOKENS` fija el tope de salida de toda llamada que no lo pase explícito: entero positivo; ausente o inválido
  vale **32000** (S1). El borrador de una plantilla dinámica deja de fijar 12000 y usa ese mismo tope.
- En una llamada `json: true`, si la respuesta termina con `finish_reason: "length"`, el gateway rechaza con
  `TruncatedResponseError` (clase exportada de `capabase_core/src/ai/gateway.ts`, propiedad `partial: string` = el texto
  recibido, `""` si vino vacío). Una llamada de texto (sin `json`) sigue devolviendo el contenido como hoy.
- Lectura de datos (`extractFields`): si la primera respuesta llega cortada, se conservan los datos que vinieron
  completos en `partial` y los que faltan se piden en grupos de **20** como máximo, en el orden de los campos, con
  **2 intentos** como máximo por grupo (S2). Cada intento pide solo los datos del grupo que siguen pendientes; un intento
  cortado conserva lo completo que trae; una respuesta completa resuelve todos los datos que pidió (un dato ausente en
  ella queda con valor nulo y origen `ai`, como hoy). Los grupos se piden uno tras otro.
- Un grupo que agota sus 2 intentos: solo sus datos pendientes salen del lector local, cada uno con el aviso de hoy
  «La lectura con IA falló; se usó el lector local. Revisa con más cuidado.»; los demás quedan con origen `ai` y sin ese
  aviso.
- Si la primera llamada falla por otra causa que no sea el corte, todo sale del lector local con el aviso, como hoy, y
  no se piden grupos.
- Un documento de más de 60.000 caracteres va entero, en partes consecutivas de 60.000 caracteres como máximo, en los
  mensajes de lectura y de borrador (`extractionMessages`, `draftMessages`): bloques
  `<documento nombre="<archivo>" parte="<k> de <n>">`, sin «[…texto truncado…]». Uno de 60.000 o menos queda como hoy.
- Cotejo (`compareRead`): un documento de más de 60.000 caracteres se coteja con una llamada por parte; cada parte pide
  solo los datos que las anteriores no encontraron; un dato se da por no encontrado solo después de mirar todas las
  partes. Si una llamada de una parte falla (también si viene cortada), el cotejo usa el lector local sobre el texto
  completo, como hoy.
- Un 400 cuyo cuerpo nombra `temperature` se reintenta una vez sin `temperature`, igual que hoy con `response_format`.
- Con un `baseUrl` de OpenRouter (host `openrouter.ai`), cada solicitud lleva
  `"provider": { "data_collection": "deny", "zdr": true }` (S3), también en los reintentos; con otro host no lleva
  `provider`. Si OpenRouter responde que ningún proveedor cumple (un error que no es 429 ni 5xx), la llamada falla en ese
  mismo intento, sin reintentar sin la exigencia.
- Los errores que lanza el gateway dicen solo el status («El servicio de IA respondió <status>»): nunca el cuerpo de la
  respuesta del proveedor ni la clave. El texto de `partial` no llega al registro (`console.error` / `console.warn`).
- Sin clave (`LocalGateway`) la lectura usa el lector local como hoy, sin ninguna llamada de red.
- `docs/brain/despliegue.md` y `capabase_core/README.md` explican `LLM_MAX_TOKENS` y la exigencia de privacidad con
  OpenRouter.

**NO**
- Crear un `.env.example` (ni ningún `.env*`): la skill `stack-app` §Doppler lo prohíbe en el repo y sería riesgo alto;
  el issue lo pide, gana la skill (§7 P3).
- Cambiar los README de los nichos, el `README.md` de la raíz, `ARQUITECTURA.md`, `capa_estructura_sass/01-diseno-construccion.md`
  §15 ni ADR-013.
- Detectar el corte en las llamadas de texto (borrador de plantilla dinámica, correo de observaciones del cotejo).
- Partir o reducir los documentos que van como imagen o PDF adjunto (`vision`).
- Cambiar el reintento por 429/5xx, el tiempo de espera, `parseJsonLoose`, el lector local (`ai/heuristic.ts`) ni
  `cotejo.ts` (`compareItem`).
- Usar `max_completion_tokens` u otro parámetro para modelos que rechacen `max_tokens` (§6).
- Leer grupos en paralelo, o rescatar lo completo de una parte cortada en el cotejo.
- Reexportar `TruncatedResponseError` desde `capabase_core/src/server.ts` (las pruebas la importan de `../src/ai/gateway`).
- Cualquier pantalla, texto visible nuevo o la respuesta de `/api/health`.
- RF-45 (archivos servidos sin riesgo): no es de este pedido.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/ai/gateway.ts` | modificar | `LLM_MAX_TOKENS` (32000 por omisión), `TruncatedResponseError` en `json` con `finish_reason: "length"`, reintento sin `temperature`, `provider` con OpenRouter, errores sin cuerpo |
| `capabase_core/src/ai/prompts.ts` | modificar | documentos de más de 60.000 caracteres en partes, sin truncar |
| `capabase_core/src/ai/lectura.ts` | crear (opcional) | funciones puras de apoyo (rescatar lo completo de `partial`, armar grupos, partir texto), si el constructor las saca del motor |
| `capabase_core/src/engine/capabase.ts` | modificar | `extractFields` por grupos con lector local por grupo; `compareRead` por partes; el borrador sin `maxTokens: 12000` |
| `capabase_core/test/lectura-ia.test.ts` | crear | pruebas C1..C17 con `fetch` y gateway simulados, sin red |
| `docs/brain/despliegue.md` | modificar | fila de `LLM_MAX_TOKENS` y la exigencia de privacidad con OpenRouter |
| `capabase_core/README.md` | modificar | `LLM_MAX_TOKENS` en «Variables de entorno» |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 108`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/108/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio** (todas con `fetch` simulado con `vi.stubGlobal` o un gateway doble; clave de prueba `clave-de-prueba`,
modelo `modelo-prueba`; datos inventados):

- **C1** · Dado `gatewayFromEnv({ LLM_API_KEY: "clave-de-prueba", LLM_MODEL: "modelo-prueba", LLM_MAX_TOKENS: v })` y un
  `fetch` que responde 200 `{"choices":[{"message":{"content":"{}"},"finish_reason":"stop"}]}` · Cuando se llama
  `chat([{ role: "user", content: "hola" }], { json: true })` · Entonces el cuerpo enviado trae `max_tokens` = 20000 con
  `v = "20000"`, y 32000 con `v` ausente, `"abc"`, `"0"` y `"-5"`; y con `chat(…, { maxTokens: 500 })` trae 500
  · **Verifica:** `capabase_core/test/lectura-ia.test.ts` › «C1 · LLM_MAX_TOKENS fija el tope de salida»
- **C2** · Dado el motor tras el cambio · Cuando se corre `grep -n "maxTokens" capabase_core/src/engine/capabase.ts` ·
  Entonces no imprime nada (hoy imprime la línea 3516 con `maxTokens: 12000`): el borrador usa `LLM_MAX_TOKENS`
  · **Verifica:** el comando, salida vacía (grep porque la prueba del borrador no ve el cuerpo HTTP)
- **C3** · Dado un `OpenAICompatibleGateway` y un `fetch` que responde 200 con
  `{"choices":[{"message":{"content":"{\"fields\": {\"a\": "},"finish_reason":"length"}]}` · Cuando se llama `chat(…,
  { json: true })` · Entonces rechaza con una instancia de `TruncatedResponseError` cuyo `partial` es
  `{"fields": {"a": `, con una sola llamada a `fetch`; con `content: null` y `finish_reason: "length"`, `partial` es `""`;
  y la misma respuesta sin `json` resuelve con `{"fields": {"a": ` (como hoy)
  · **Verifica:** `capabase_core/test/lectura-ia.test.ts` › «C3 · respuesta cortada en modo JSON»
- **C4** · Dado un pack con los campos de texto `a`, `b` y `c`, un archivo `orden.txt` con «Dato A: uno. Dato B: dos.
  Dato C: tres.» y un gateway doble cuya primera llamada rechaza con `new TruncatedResponseError('{"fields": {"a":
  {"value": "uno", "source": "orden.txt", "quote": "Dato A: uno", "confidence": 0.9, "note": null}, "b": {"value": "do')`
  y cuya segunda responde completo `b` y `c` · Cuando se procesa la operación hasta `pendiente_revision` · Entonces hubo
  2 llamadas, la lista de «Datos a encontrar» de la segunda tiene exactamente las claves `b` y `c`, y `a`, `b` y `c`
  quedan con `origin: "ai"` y su valor, ninguno con la nota «La lectura con IA falló; se usó el lector local. Revisa con
  más cuidado.»
  · **Verifica:** `capabase_core/test/lectura-ia.test.ts` › «C4 · se pide solo lo que falta y todo queda leído con IA»
- **C5** · Dado un pack con 25 campos de texto `d01`…`d25`, un gateway doble cuya primera llamada rechaza con
  `new TruncatedResponseError("")`, que responde completo al grupo que pide `d01`, y que rechaza con
  `new Error("El servicio de IA respondió 400")` todo pedido que incluya `d21` · Cuando se procesa la operación hasta
  `pendiente_revision` · Entonces hubo 4 llamadas (1 + el grupo `d01`–`d20` + 2 intentos del grupo `d21`–`d25`), los
  grupos piden `d01`…`d20` y `d21`…`d25`, `d01`…`d20` quedan con `origin: "ai"` y sin la nota, y `d21`…`d25` con
  `origin: "heuristic"` y `note` = «La lectura con IA falló; se usó el lector local. Revisa con más cuidado.»
  · **Verifica:** `capabase_core/test/lectura-ia.test.ts` › «C5 · un grupo fallido pasa solo sus datos al lector local»
- **C6** · Dado el pack de C4 y un gateway doble que rechaza su primera llamada con
  `new Error("El servicio de IA respondió 404")` · Cuando se procesa la operación hasta `pendiente_revision` · Entonces
  hubo 1 sola llamada y `a`, `b` y `c` quedan con `origin: "heuristic"` y la nota «La lectura con IA falló; se usó el
  lector local. Revisa con más cuidado.»
  · **Verifica:** `capabase_core/test/lectura-ia.test.ts` › «C6 · otra falla de la primera llamada no pide grupos»
- **C7** · Dado un `SourceDoc` `largo.txt` cuyo texto `T` tiene 120.000 caracteres en líneas de 100 y termina en
  «Precio: 2.400,00 UF», y otro `corto.txt` de 59.000 caracteres · Cuando se arman `extractionMessages` y
  `draftMessages` con ambos · Entonces el texto del mensaje de usuario no contiene «texto truncado»; `largo.txt` aparece
  en 2 o más bloques `<documento nombre="largo.txt" parte="k de n">` con k de 1 a n, cada contenido de 60.000
  caracteres o menos y su concatenación igual a `T`; y `corto.txt` aparece en un solo bloque `<documento
  nombre="corto.txt">` sin `parte`
  · **Verifica:** `capabase_core/test/lectura-ia.test.ts` › «C7 · un documento largo va entero por partes»
- **C8** · Dado un pack con el campo `precio` (money, 2 decimales), el archivo `largo.txt` de C7 y un gateway doble que
  devuelve `precio` con valor «2.400,00» y cita «Precio: 2.400,00 UF» solo si su mensaje contiene «Precio: 2.400,00 UF»
  (si no, valor `null`) · Cuando se procesa la operación hasta `pendiente_revision` · Entonces `precio` queda con
  `origin: "ai"` y valor distinto de `null`
  · **Verifica:** `capabase_core/test/lectura-ia.test.ts` › «C8 · la lectura encuentra el dato al final de un documento largo»
- **C9** · Dada una operación con `precio` aprobado en `2400` (pack y plantilla como `capabase_core/test/cotejo.test.ts`)
  y un gateway doble que en el cotejo devuelve `found: "2.400,00 UF"` para `precio` solo si su mensaje contiene
  «Precio: 2.400,00 UF» · Cuando se llama `app.compare(session, jobId, "vb", { name: "borrador.txt", data })` con el
  texto `T` de C7 · Entonces el ítem `precio` queda `status: "match"`, hubo 2 o más llamadas de cotejo y ninguna lleva
  más de 60.000 caracteres del documento
  · **Verifica:** `capabase_core/test/lectura-ia.test.ts` › «C9 · el cotejo mira todas las partes»
- **C10** · Dada la operación de C9 con `cliente.rut` aprobado en `1111111-1`, un documento de 120.000 caracteres que
  trae «RUT 11.111.111-1» en sus primeros 1.000 caracteres y no trae el precio, y un gateway doble que devuelve `found`
  solo para lo que ve en su mensaje · Cuando se llama `app.compare(…)` · Entonces la segunda llamada de cotejo no pide
  `cliente.rut` en «Datos a buscar», `cliente.rut` queda `match` y `precio` queda `unreadable`
  · **Verifica:** `capabase_core/test/lectura-ia.test.ts` › «C10 · lo no encontrado en ninguna parte queda para revisar»
- **C11** · Dado un `fetch` que responde primero 400 con
  `{"error":{"message":"Unsupported parameter: 'temperature' is not supported with this model."}}` y después 200 con
  contenido `{}` · Cuando se llama `chat(…, { json: true })` · Entonces resuelve con `{}`, hubo 2 llamadas, el primer
  cuerpo trae `temperature: 0` y el segundo no trae la clave `temperature`; y con un 400 cuyo cuerpo no nombra
  `temperature` ni `response_format`, rechaza tras 1 llamada
  · **Verifica:** `capabase_core/test/lectura-ia.test.ts` › «C11 · reintento sin temperature»
- **C12** · Dado `baseUrl` `https://openrouter.ai/api/v1` (y también `gatewayFromEnv` sin `LLM_BASE_URL`) · Cuando se
  llama `chat` · Entonces cada cuerpo enviado trae `provider` igual a `{ "data_collection": "deny", "zdr": true }`,
  también el segundo cuerpo del reintento de C11; y con `baseUrl` `https://api.openai.com/v1` ningún cuerpo trae la clave
  `provider`
  · **Verifica:** `capabase_core/test/lectura-ia.test.ts` › «C12 · OpenRouter exige cero retención y no entrenar»
- **C13** · Dado `baseUrl` de OpenRouter y un `fetch` que responde 404 con
  `{"error":{"message":"No endpoints found matching your data policy"}}` · Cuando se llama `chat(…, { json: true })` ·
  Entonces rechaza con `message` «El servicio de IA respondió 404» tras 1 sola llamada a `fetch`
  · **Verifica:** `capabase_core/test/lectura-ia.test.ts` › «C13 · sin proveedor que cumpla, falla y no se envía a otro»
- **C14** · Dado un `fetch` que responde 400 con `{"error":{"message":"Comprador Ana Prueba, RUT 11.111.111-1,
  clave-de-prueba"}}` · Cuando se llama `chat` y se captura el error · Entonces su `message` es exactamente «El servicio
  de IA respondió 400» y `util.inspect(error)` no contiene «Ana Prueba», «11.111.111-1» ni «clave-de-prueba»
  · **Verifica:** `capabase_core/test/lectura-ia.test.ts` › «C14 · el error no trae el texto del documento ni la clave»
- **C15** · Dado el caso de C4 con `console.error` y `console.warn` espiados · Cuando se procesa la operación hasta
  `pendiente_revision` · Entonces ninguna llamada a esos espías lleva un argumento cuyo `util.inspect` contenga «Dato A:
  uno» ni el texto de `partial`, y el `message` de la `TruncatedResponseError` no contiene `partial`
  · **Verifica:** `capabase_core/test/lectura-ia.test.ts` › «C15 · la respuesta cortada no llega al registro»
- **C16** · Dado `gatewayFromEnv({ LLM_MODEL: "modelo-prueba" })` (sin `LLM_API_KEY`), un `fetch` espiado y el pack de C8
  con un archivo «Precio: 2.400,00 UF» · Cuando se procesa la operación hasta `pendiente_revision` · Entonces el gateway
  tiene `configured: false`, `fetch` no se llamó, `precio` queda con `origin: "heuristic"` y su `note` no es «La lectura
  con IA falló; se usó el lector local. Revisa con más cuidado.»
  · **Verifica:** `capabase_core/test/lectura-ia.test.ts` › «C16 · sin clave, el lector local como hoy»
- **C17** · Dados los documentos tras el cambio · Cuando se corren `grep -n "LLM_MAX_TOKENS" docs/brain/despliegue.md
  capabase_core/README.md` y `grep -n "zdr" docs/brain/despliegue.md` · Entonces el primero imprime al menos una línea de
  cada archivo y la de `despliegue.md` contiene `32000`; el segundo imprime una línea que contiene también
  `data_collection`
  · **Verifica:** los dos comandos (documentación: no se prueba con vitest)

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado alto:** `capabase_core/src/engine/capabase.ts` está en `capabase_core/src/engine/**`
  (`riesgo.reglas_proyecto` de `factory.config.json` y skill `reglas-proyecto` §Qué mira cada agente: afecta a todos los
  nichos). Sin ese archivo, `ai/**`, el test y los `.md` serían bajo (medio con más de 400 líneas de código); tocar un
  `.env*` también lo dejaría alto (excluido en §3).
- **Riesgo · datos:** sin escrituras nuevas en la base: la lectura sigue guardando `fields` del trabajo en el `update`
  de hoy; ningún orquestador. Las llamadas al proveedor de IA cuestan dinero: una lectura cortada hace como máximo
  1 + 2 × ⌈datos/20⌉ llamadas (13 con los ~119 campos del pack jurídico) y un cotejo, una por parte. Ninguna escritura
  irreversible; en las pruebas no hay red.
- **Riesgo · privacidad:** los documentos de más de 60.000 caracteres ahora se envían enteros (antes se recortaban):
  más texto llega al proveedor. Con OpenRouter queda la exigencia de cero retención; con otro proveedor depende de su
  cuenta (lo acepta el issue: «Con otro proveedor no se agrega ese parámetro»).
- **Riesgo · tamaño:** una solicitud con varios documentos largos o un `max_tokens` de 32000 puede superar lo que admite
  un modelo; el proveedor responde con error y la lectura cae al lector local con el aviso de hoy (C6). Se corrige
  bajando `LLM_MAX_TOKENS` en el panel de Railway (no es secreto; skill `stack-app` §Lo propio). Un modelo que exija
  `max_completion_tokens` queda fuera (§3 NO).
- **S1 ·** `LLM_MAX_TOKENS` vale 32000 por omisión: el pack jurídico declara ~119 claves `{ key: … }`
  (`capausuario_nicho_juridico/lib/pack.ts`), cada dato con valor, archivo, cita, confianza y nota, y el issue pide que
  el valor por omisión alcance para todos más el razonamiento. Fuente: issue #108 «Qué se pide» y «Notas» («el supuesto
  más simple, escrito en la spec»).
- **S2 ·** grupos de 20 datos y 2 intentos por grupo: el issue deja ambos números a la spec («con un máximo de intentos
  escrito en la spec»). La clasificación de los archivos se toma de la primera respuesta completa que la traiga; una
  respuesta cortada no clasifica. Fuente: issue #108 «Notas».
- **S3 ·** el parámetro de OpenRouter es `provider: { data_collection: "deny", zdr: true }` (documentación pública de
  OpenRouter, «Provider Routing»; no hay clave en los ambientes para confirmarlo, issue #108 «Qué pasa»). Si al conectar
  la clave el nombre cambió, se ajusta en un pedido aparte.
- **S4 ·** el «aviso claro» cuando ningún proveedor cumple es el de hoy: en la lectura, la nota «La lectura con IA
  falló; se usó el lector local. Revisa con más cuidado.» (`capabase.ts:2835`); en el borrador, «No pudimos generar el
  documento. Tus datos y archivos están a salvo.» (`mensajeDeFalla`, `capabase.ts:291-294`). Ningún texto nuevo ni nombre
  de proveedor en pantalla (skill `reglas-proyecto` §Mensajes, ADR-013).
- **S5 ·** las partes de un documento se cortan en un salto de línea cuando lo hay dentro de los 60.000 caracteres (para
  no partir un dato a la mitad); sin salto, se corta en 60.000. La concatenación de las partes es siempre el texto
  completo (C7).
- **S6 ·** la tarea sigue sin esperar la reserva de archivos por orden del responsable (smorales-ia, 1-ene-2027, sesión
  de control): comparte `capabase_core/src/engine/capabase.ts` con #95 y #96, y `capabase_core/README.md` con #96. Si
  una de ellas entra antes a `dev`, el conflicto se resuelve con `mezcla.mjs` (reanudador.md §1.3).

## 7. Preguntas abiertas
- P1 · El pedido junta lectura por grupos, documentos por partes y ajustes del gateway (la recepción propuso partirlo
  en dos). Se deja en una tarea porque todo vive en `ai/` y en `extractFields`/`compareRead`, y C7–C10 dependen del
  mismo troceo · **Bloquea:** no · **Se resuelve con:** la recepción de esta tarea, §Dudas; el responsable puede pedir
  partirlo.
- P2 · El issue cita RF-45 («Archivos servidos sin riesgo», Spec §1.11), que no trata de la lectura con IA: ¿se corrige
  el issue a RF-65 y RF-68? · **Bloquea:** no · **Se resuelve con:** Spec §1.11 línea de RF-45.
- P3 · El issue pide que «los `.env.example` explican las variables», pero no existe ninguno en el repo y la skill
  `stack-app` §Doppler dice «Nada de archivos `.env*` en el repo»: gana la skill y se documenta en `despliegue.md` y en
  `capabase_core/README.md` · **Bloquea:** no · **Se resuelve con:** skill `stack-app` §Doppler y
  `capa_estructura_sass/01-diseno-construccion.md` §15 («Se documentan en `capabase_core/README.md` y en
  `docs/brain/despliegue.md`»).

## 8. Fuera de la Spec
- La Spec no tiene una RF del gateway de IA: tope de salida, lectura por grupos, documentos por partes y la exigencia de
  cero retención con OpenRouter salen del issue #108 (pedido por el responsable) y de ADR-013. Quedan dentro del alcance
  como corrección del gateway; convendría una línea en la Spec sobre la privacidad del proveedor de IA (se anota para el
  responsable en la captura de esta etapa).
- `README.md` de la raíz (línea 27) y `ARQUITECTURA.md` (línea 83) hablan de un `.env.example` y del `.env` de cada app,
  que no existen ni se usan con Doppler: no se corrigen aquí.
