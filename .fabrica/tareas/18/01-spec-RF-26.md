# Spec · tarea 18 · RF-26 · Adaptador de correo (consola, Brevo, webhook) y HTML mínimo

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 3 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30)

## 1. Objetivo
El núcleo gana un adaptador de correo `Correo.enviar({ para, asunto, texto, html })` que se elige por variables de
entorno (`consola` por omisión, `brevo` o `webhook`) y un armador del HTML mínimo de cada correo. Es el canal por el que
los avisos de RF-25 envían los correos de verificación, recuperación e invitación de esta tanda; sin proveedor
configurado el sistema sigue funcionando (solo API y motor, sin pantallas).

## 2. Contexto (fuentes)
- Spec §1.7 · **RF-26** (fila del mapa: línea 96, sin ⚠).
- Spec §1.1 · **RN-09** (sin proveedor de correo configurado, los avisos quedan en la app y el sistema funciona igual) ·
  **RN-06** (textos fijos en español sobrio, sin signos de exclamación).
- Vecinas del mismo bloque (se construyen juntas): **RF-25** (`avisos.emitir` llama a `Correo.enviar`; su spec
  `01-spec-RF-25.md` deja a esta RF «el adaptador de correo (`consola`, `brevo`, `webhook`), su HTML y su log» y usa un
  doble de `Correo.enviar` que lanza un `Error` cuando el envío falla) · **RF-29** (`{producto}` =
  `pack.branding.productName`) · **RF-30** (textos de asunto y cuerpo).
- Spec §1.6 · RF-18 (analogía: «sin sus variables se usa `manual`»), citada solo para el supuesto S2.
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto): `capa_estructura_sass/01-diseno-construccion.md` §10
  (canal correo: los tres adaptadores, «elegido por variables como el almacenamiento», `consola` «guarda el correo en
  `avisos`») y la tabla de variables (`CORREO_PROVEEDOR`, `BREVO_API_KEY`, `CORREO_REMITENTE`, `CORREO_WEBHOOK_URL`,
  `CORREO_WEBHOOK_SECRETO`).
- Código que se reutiliza como patrón (FA-125): `capabase_core/src/storage/storage-env.ts` (`s3StorageFromEnv`),
  `capabase_core/src/ai/gateway.ts` (`gatewayFromEnv`, elegir por variables) y `capabase_core/src/storage/s3-storage.ts`
  (`fetch` sin dependencias, credenciales no enumerables, error sin credenciales).
- Issue #18, «Notas»: «Sin dependencias nuevas: node:crypto y fetch» · «Correo y Brevo con fetch simulado».
- ADR-002 (el cambio va en `capabase_core`) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86
  (datos inventados en las pruebas).
- Skill `stack-app` §Doppler (un secreto nunca se imprime ni va a un log) y §Sentry (un servicio caído se informa con su
  status: «<servicio> respondió <status>»; nunca el cuerpo de la respuesta). Skill `reglas-proyecto`: prueba del núcleo en
  `capabase_core/test/` (gana sobre la regla de tests co-ubicados de la skill `spec-factory`; se reporta).

## 3. Alcance
**SÍ**
- Tipo `Correo` con `proveedor` (`"consola"`, `"brevo"` o `"webhook"`) y `enviar({ para, asunto, texto, html })`, que se
  cumple si el envío salió y rechaza con un `Error` si no (contrato que usa RF-25) (RF-26).
- `correoFromEnv(env)`: con `CORREO_PROVEEDOR` sin definir o vacío devuelve `consola`; con `brevo` y sus variables, el de
  Brevo; con `webhook` y sus variables, el de webhook; con un proveedor al que le faltan variables o un valor desconocido,
  `consola` sin lanzar (RF-26 «por omisión» · RN-09 · S2).
- `consola`: no envía (no llama a `fetch`), se cumple y deja una sola línea en el log sin el token, sin el enlace y sin la
  dirección completa del destinatario (RF-26).
- `brevo`: `POST https://api.brevo.com/v3/smtp/email` con cabecera `api-key` = `BREVO_API_KEY` y remitente
  `CORREO_REMITENTE` (RF-26).
- `webhook`: `POST` JSON a `CORREO_WEBHOOK_URL` con cabecera `X-Capabase-Firma` = HMAC-SHA256 del cuerpo con
  `CORREO_WEBHOOK_SECRETO` (RF-26).
- Un envío que falla (respuesta no 2xx o error de red) rechaza con un mensaje que dice el status y no trae la clave, el
  secreto, el destinatario ni el cuerpo de la respuesta (RF-26 · skill `stack-app` §Doppler y §Sentry).
- La clave de Brevo y el secreto del webhook no aparecen al serializar o imprimir el adaptador (skill `stack-app`
  §Doppler, mismo cuidado que `S3Storage`).
- `htmlCorreo({ producto, parrafos, enlace?, textoBoton? })`: HTML mínimo con el nombre del producto, un `<p>` por párrafo
  y, si hay enlace, un solo botón (`<a>`) con él; sin imágenes remotas ni recursos externos ni seguimiento; el texto
  recibido se escapa (RF-26).
- El motor tiene un correo: `CapabaseConfig.correo` manda; sin él, `correoFromEnv(process.env)`; queda en `app.correo`
  para que RF-25 lo use. Sin variables de correo, el motor arranca igual (RN-09).

**NO**
- Registrar el aviso, el primer envío desde `emitir`, el estado `enviado`/`pendiente`/`fallido` y los reintentos (RF-25 ·
  Spec §1.7, mismo bloque 3 de esta tanda): este adaptador no escribe en la base.
- Armar el asunto, el texto y los párrafos de cada evento, decidir a quién va y con qué etiqueta de botón (RF-29 y RF-30 ·
  Spec §1.7, mismo bloque); aquí solo el armador genérico del HTML.
- Preferencias de cada persona (RF-27 · Spec §1.7, mismo bloque).
- Armar los enlaces con `CAPABASE_APP_URL` y los tokens (RF-09 · Spec §1.3, bloque 4 de esta tanda).
- Ver y reintentar los correos `fallido` desde la consola (RF-16 · Spec §1.5, bloque 7 de esta tanda).
- Pantallas y cambios a `capabase_core/docs/CONTRATO-UI.md` o al SDK `capabase_core/src/client.ts` (issue #18: «Solo
  backend»).
- Exportar el adaptador desde `capabase_core/src/server.ts` o `index.ts`, otros proveedores (SMTP, Resend…), adjuntos,
  copia oculta, plantillas de Brevo (`templateId`), reintentos dentro del adaptador y dependencias nuevas (issue #18,
  «Notas»).
- Refactor de `capabase.ts` fuera de las líneas que agregan el correo.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/avisos/correo.ts` | crear | tipo `Correo`, adaptadores `consola`, `brevo` y `webhook`, `correoFromEnv(env)` y `htmlCorreo(...)` |
| `capabase_core/src/engine/capabase.ts` | modificar | `CapabaseConfig.correo?: Correo` y `readonly correo` = `cfg.correo ?? correoFromEnv()`; nada más (la parte de `app.avisos` es de RF-25) |
| `capabase_core/test/correo.test.ts` | crear | pruebas de C1..C14, con `fetch` simulado |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio** (datos inventados: destinatario `persona.prueba@ejemplo.test`, remitente `avisos@ejemplo.test`, clave de
Brevo `clave-falsa-de-prueba`, secreto del webhook `firma-falsa-de-prueba`, URL del webhook
`https://webhook.ejemplo.test/correo`, enlace `https://app.ejemplo.test/verificar?token=TOKENFALSO123`; «el mensaje de
prueba» = `{ para: "persona.prueba@ejemplo.test", asunto: "Confirma tu correo", texto: "Usa este enlace: <enlace>",
html: "<p>Usa este enlace: <enlace></p>" }`; `fetch` es un doble puesto en `globalThis.fetch` que guarda sus llamadas;
nunca hay red):

- **C1** · Dado `env = {}` y, en un segundo caso, `env = { CORREO_PROVEEDOR: "" }` · Cuando se llama `correoFromEnv(env)` ·
  Entonces devuelve un adaptador con `proveedor === "consola"` en ambos casos
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C1 · sin proveedor, consola por omisión»
- **C2** · Dado `env = { CORREO_PROVEEDOR: "brevo", BREVO_API_KEY: "clave-falsa-de-prueba", CORREO_REMITENTE:
  "avisos@ejemplo.test" }` y, en un segundo caso, `env = { CORREO_PROVEEDOR: "webhook", CORREO_WEBHOOK_URL:
  "https://webhook.ejemplo.test/correo", CORREO_WEBHOOK_SECRETO: "firma-falsa-de-prueba" }` · Cuando se llama
  `correoFromEnv(env)` · Entonces el primero devuelve `proveedor === "brevo"` y el segundo `proveedor === "webhook"`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C2 · elige brevo o webhook por variables»
- **C3** · Dado cuatro entornos: `brevo` sin `BREVO_API_KEY`; `brevo` sin `CORREO_REMITENTE`; `webhook` sin
  `CORREO_WEBHOOK_SECRETO`; `CORREO_PROVEEDOR: "otro"` · Cuando se llama `correoFromEnv(env)` con cada uno · Entonces
  ninguna llamada lanza y las cuatro devuelven `proveedor === "consola"`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C3 · proveedor incompleto o desconocido cae en consola»
- **C4** · Dado el adaptador `consola` y espías en `console.log`, `console.info`, `console.warn` y `console.error` ·
  Cuando se llama `await correo.enviar(<el mensaje de prueba>)` · Entonces la promesa se cumple, el doble de `fetch` no
  se llamó, la suma de llamadas de los cuatro espías es exactamente 1 y el texto de esa llamada (sus argumentos unidos)
  no contiene `persona.prueba@ejemplo.test`, ni `TOKENFALSO123`, ni `https://app.ejemplo.test/verificar`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C4 · consola no envía y deja una línea sin datos sensibles»
- **C5** · Dado el adaptador `brevo` del primer entorno de C2 y el doble de `fetch` que responde 201 · Cuando se llama
  `await correo.enviar(<el mensaje de prueba>)` · Entonces la promesa se cumple y el doble recibió una sola llamada:
  URL `https://api.brevo.com/v3/smtp/email`, método `POST`, cabecera `api-key` = `clave-falsa-de-prueba`, cabecera
  `content-type` que empieza con `application/json`, y un cuerpo JSON con `sender.email` = `avisos@ejemplo.test`,
  `to` = `[{ email: "persona.prueba@ejemplo.test" }]` (puede traer más campos por elemento), `subject` =
  `Confirma tu correo`, `textContent` = el `texto` y `htmlContent` = el `html` del mensaje
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C5 · brevo llama a la API de Brevo con clave y remitente»
- **C6** · Dado el adaptador `brevo` de C5 y el doble de `fetch` que responde 400 con cuerpo `{"message":"detalle-del-proveedor"}` ·
  Cuando se llama `correo.enviar(<el mensaje de prueba>)` · Entonces la promesa rechaza con un `Error` cuyo mensaje
  contiene `respondió 400` y no contiene `clave-falsa-de-prueba`, `persona.prueba@ejemplo.test` ni
  `detalle-del-proveedor`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C6 · brevo con error rechaza con el status y sin datos»
- **C7** · Dado el adaptador `brevo` de C5 y el doble de `fetch` que rechaza con `TypeError("fetch failed")` · Cuando se
  llama `correo.enviar(<el mensaje de prueba>)` · Entonces la promesa rechaza con un `Error` cuyo mensaje no contiene
  `clave-falsa-de-prueba` ni `persona.prueba@ejemplo.test`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C7 · brevo sin red rechaza sin la clave»
- **C8** · Dado el adaptador `webhook` del segundo entorno de C2 y el doble de `fetch` que responde 200 · Cuando se llama
  `await correo.enviar(<el mensaje de prueba>)` · Entonces la promesa se cumple y el doble recibió una sola llamada: URL
  `https://webhook.ejemplo.test/correo`, método `POST`, `content-type` que empieza con `application/json`, un cuerpo que
  al parsearlo da `{ para, asunto, texto, html }` iguales a los del mensaje, y cabecera `X-Capabase-Firma` igual a
  `createHmac("sha256", "firma-falsa-de-prueba").update(<el cuerpo exacto enviado>).digest("hex")`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C8 · webhook envía JSON firmado con HMAC-SHA256»
- **C9** · Dado el adaptador `webhook` de C8 y el doble de `fetch` que responde 500 · Cuando se llama
  `correo.enviar(<el mensaje de prueba>)` · Entonces la promesa rechaza con un `Error` cuyo mensaje contiene
  `respondió 500` y no contiene `firma-falsa-de-prueba` ni `persona.prueba@ejemplo.test`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C9 · webhook con error rechaza con el status y sin el secreto»
- **C10** · Dado los adaptadores `brevo` y `webhook` de C2 · Cuando se calcula `JSON.stringify(correo)` y
  `inspect(correo)` (de `node:util`) de cada uno · Entonces ninguno de los cuatro textos contiene `clave-falsa-de-prueba`
  ni `firma-falsa-de-prueba`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C10 · imprimir el adaptador no muestra la clave ni el secreto»
- **C11** · Dado `{ producto: "Producto Prueba", parrafos: ["Hola Persona Prueba.", "Vence en 24 horas."], enlace:
  "https://app.ejemplo.test/verificar?token=TOKENFALSO123", textoBoton: "Abrir enlace" }` · Cuando se llama
  `htmlCorreo(...)` · Entonces el resultado contiene `Producto Prueba`, contiene `<p>Hola Persona Prueba.</p>` y
  `<p>Vence en 24 horas.</p>`, tiene exactamente un `<a ` cuyo `href` es el enlace dado (con `&` escrito `&amp;` si lo
  hubiera) y cuyo texto es `Abrir enlace`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C11 · HTML con producto, párrafos y un botón»
- **C12** · Dado el resultado de C11 y el de `htmlCorreo({ producto: "Producto Prueba", parrafos: ["Sin enlace."] })` ·
  Cuando se buscan en ellos (sin distinguir mayúsculas) `<img`, `<script`, `<link`, `<iframe`, `url(` y `src=`, y se
  extraen todas las URL que empiezan con `http://` o `https://` · Entonces ninguna de esas seis cadenas aparece, en el
  primero la única URL es el enlace dado y en el segundo no hay ninguna URL ni ningún `<a `
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C12 · sin imágenes remotas, recursos externos ni seguimiento»
- **C13** · Dado `parrafos: ["Empresa <img src=\"https://x.ejemplo.test/p.png\"> & Cía"]` y `producto: "Producto <b>"` ·
  Cuando se llama `htmlCorreo(...)` sin enlace · Entonces el resultado contiene `&lt;img`, `&amp; Cía` y
  `Producto &lt;b&gt;`, y no contiene `<img` ni `<b>`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C13 · el texto recibido se escapa»
- **C14** · Dado `CORREO_PROVEEDOR` vacío en el entorno (`vi.stubEnv`), un pack de prueba y una carpeta temporal ·
  Cuando se crea `new Capabase({ pack, dataDir })` sin `correo` y se espera `whenReady()`, y en un segundo caso
  `new Capabase({ pack, dataDir, correo: doble })` · Entonces en el primero `whenReady()` se cumple y
  `app.correo.proveedor === "consola"`, y en el segundo `app.correo === doble`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C14 · el motor arranca sin proveedor de correo y acepta uno inyectado»

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/engine/capabase.ts` (`engine/**` es alto en
  `riesgo.reglas_proyecto` de `factory.config.json` y en la skill `reglas-proyecto`). `capabase_core/src/avisos/**` no
  está en esa lista. En la tanda ya es alto por `api/**`, `auth/**` y las carpetas nuevas de los otros bloques.
- **Riesgo de datos (irreversible):** un correo enviado no se recupera. Las pruebas solo usan el doble de `fetch` (nunca
  Brevo ni un webhook real). En `dev` no hay aún `BREVO_API_KEY` (llega a Doppler después de la tanda A, diseño
  «pendientes del responsable»): sin `CORREO_PROVEEDOR` el adaptador es `consola` y no envía nada. Si un día `dev` recibe
  `CORREO_PROVEEDOR=brevo`, los correos de las pruebas manuales en `dev` salen de verdad.
- **Riesgo de seguridad:** la clave de Brevo y el secreto del webhook solo por Doppler (skill `stack-app`); el log y los
  errores sin destinatario completo, token ni cuerpo (C4, C6, C7, C9, C10). El seguimiento de aperturas y clics de Brevo
  se configura en la cuenta de Brevo, fuera del código: el HTML no lo agrega (C12), pero la cuenta podría hacerlo.
- **Riesgo de disponibilidad:** un `fetch` que no responde deja esperando a `emitir` (RF-25 S2). La Spec no fija un tiempo
  máximo; el constructor puede usar `AbortSignal.timeout` como `S3Storage` (sin criterio propio).
- **S1** · «guarda» en la línea de `consola` de RF-26 es el registro del aviso que hace RF-25 (con `asunto` y `cuerpo`);
  el adaptador no escribe en la base (diseño §10: «guarda el correo en `avisos`»).
- **S2** · Un proveedor elegido al que le faltan sus variables, o un valor desconocido de `CORREO_PROVEEDOR`, cuenta como
  «sin proveedor configurado» y cae en `consola` sin impedir el arranque (RN-09; misma salida que RF-18 da al cobro sin
  sus variables). El constructor puede dejar un aviso en el log al elegir, sin valores de variables.
- **S3** · El adaptador expone `proveedor` para saber cuál quedó (como `S3Storage.kind` y `gateway.provider`).
- **S4** · Cuerpo a Brevo con los campos de su API de correo transaccional (`sender`, `to`, `subject`, `textContent`,
  `htmlContent`); `CORREO_REMITENTE` es una dirección simple. El nombre visible del remitente no lo fija la Spec y no
  tiene criterio.
- **S5** · El webhook recibe `{ para, asunto, texto, html }` (la misma forma que `enviar`, diseño §10) y la firma va en
  hexadecimal, como la de Mercado Pago en RF-21; el cuerpo firmado es exactamente el texto enviado.
- **S6** · El éxito es una respuesta 2xx (Brevo responde 201); el adaptador no reintenta: los reintentos son de RF-25.
- **S7** · `htmlCorreo` recibe el producto, los párrafos, el enlace y la etiqueta del botón; quien los da es el catálogo de
  RF-29 (con `{producto}` = `pack.branding.productName`). Ver P1.

## 7. Preguntas abiertas
- P1 · ¿Qué texto lleva el botón del correo de cada evento? RF-26 pide «un botón con el enlace» y la tabla de RF-30 solo
  trae asunto y cuerpo · **Bloquea:** no (para RF-26 la etiqueta es un parámetro de `htmlCorreo`; la decide la spec de
  RF-29/RF-30 o `<responsable>`) · **Se resuelve con:** Spec §1.7 RF-26 y tabla «Textos de avisos (RF-30)».
- P2 · Con `CORREO_PROVEEDOR=brevo` y sin `BREVO_API_KEY`, ¿cae en `consola` (S2) o el servidor no arranca, como
  `STORAGE_S3_BUCKET` sin credenciales en `storage-env.ts`? Esta spec sigue RN-09 · **Bloquea:** no · **Se resuelve
  con:** Spec §1.1 RN-09 y §1.6 RF-18.

## 8. Fuera de la Spec
- Un tiempo máximo por envío y un aviso a Sentry cuando un correo falla: la Spec no los pide (ver §6).
- Las variables nuevas en la ficha de Doppler y en la config del proyecto (skill `stack-app` §Doppler: «un secreto nuevo:
  su nombre en la ficha de la herramienta que lo usa y en la config del proyecto»): lo hace `<responsable>` al cargar
  `BREVO_API_KEY` y `CORREO_REMITENTE` después de la tanda A.
