# Spec · tarea 18 · RF-26 · Adaptador de correo (consola, Brevo, webhook) y HTML mínimo

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 3 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30) · **Reescrita con:** `issue.md` §Respuestas (primera y segunda ronda)

## 1. Objetivo
El núcleo gana un adaptador de correo `Correo.enviar({ para, asunto, texto, html })` que se elige por variables de
entorno (`consola` por omisión, `brevo` o `webhook`), el armador del HTML mínimo
`htmlCorreo(asunto, cuerpo, boton?, producto?)` y `botonCorreo`, dueño del texto del botón de cada evento. Es el canal
por el que RF-25, RF-14 y RF-16 envían todo correo de esta tanda; sin proveedor configurado el sistema sigue funcionando
(solo API y motor, sin pantallas).

## 2. Contexto (fuentes)
- Spec §1.7 · **RF-26** (fila del mapa: línea 96, sin ⚠): adaptador, tres proveedores y «HTML mínimo: nombre del producto,
  párrafos y un botón con el enlace; sin imágenes remotas ni seguimiento».
- Spec §1.1 · **RN-09** (sin proveedor de correo configurado, el sistema funciona igual) · **RN-06** (textos fijos en
  español sobrio, sin signos de exclamación).
- Vecinas del mismo bloque (se construyen juntas): **RF-25** (`avisos.emitir` y `reintentar` llaman a `Correo.enviar` con
  `htmlCorreo`; su §3 NO deja a esta RF «el adaptador de correo (`consola`, `brevo`, `webhook`), su log y el cuerpo de
  `htmlCorreo`») · **RF-29** (`{producto}` = `pack.branding.productName`) · **RF-30** (asunto y cuerpo de cada evento; su
  §3 NO deja aquí «el HTML del correo, su botón con el enlace y el escape de caracteres», con `botonCorreo` y `htmlCorreo`).
- Otras specs que usan este adaptador: `01-spec-RF-14.md` (correo `alta_operador` con `htmlCorreo`; con `consola`, el
  enlace va en la respuesta) · `01-spec-RF-16.md` (reintento de un `fallido` desde la consola con `htmlCorreo`).
- Spec §1.6 · RF-18 (analogía: «sin sus variables se usa `manual`»), citada solo para S2.
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto): `capa_estructura_sass/01-diseno-construccion.md` §10
  (canal correo: los tres adaptadores, «elegido por variables como el almacenamiento») y su tabla de variables
  (`CORREO_PROVEEDOR`, `BREVO_API_KEY`, `CORREO_REMITENTE`, `CORREO_WEBHOOK_URL`, `CORREO_WEBHOOK_SECRETO`).
- Código que se reutiliza como patrón (FA-125): `capabase_core/src/storage/storage-env.ts` (`s3StorageFromEnv`),
  `capabase_core/src/ai/gateway.ts` (`gatewayFromEnv`) y `capabase_core/src/storage/s3-storage.ts` (`fetch` sin
  dependencias, credenciales no enumerables, error sin credenciales). Medido el 05-12 (FA-48): `capabase_core/src/avisos/`
  no existe y `capabase.ts` no tiene nada de correo (`CapabaseConfig` en la línea 58, `whenReady()` en la 161).
- Issue #18, «Notas»: «Sin dependencias nuevas: node:crypto y fetch» · «Correo y Brevo con fetch simulado».
- ADR-002 (el cambio va en `capabase_core`) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86
  (datos inventados en las pruebas).
- Skill `stack-app` §Doppler (un secreto nunca se imprime ni va a un log) y §Sentry (un servicio caído se informa con su
  status; nunca el cuerpo de la respuesta). Skill `reglas-proyecto`: la prueba del núcleo va en `capabase_core/test/`
  (gana sobre la regla de tests co-ubicados de la skill `spec-factory`; se reporta).
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`):
  - RF-26 · P1, segunda ronda (`issue.md:41`): se confirma `htmlCorreo(asunto, cuerpo, boton?, producto?)`: conserva los
    tres parámetros de INT-1 · P6 y suma un 4.º opcional, `producto`, que sale escapado en todo HTML; quien llama lo pasa
    siempre con `pack.branding.productName` (`emitir` y `reintentar` de RF-25, el reintento desde la consola de RF-16 y el
    correo `alta_operador` de RF-14); así `pago_recibido` y `soporte_ingreso` llevan el nombre del producto (C11). Los
    textos del botón viven en `botonCorreo` de `avisos/correo.ts`: RF-26 es la dueña → C11, C13, C15, C16, C17.
  - INT-1 · P6 (`issue.md:27`): RF-26 exporta `htmlCorreo` y RF-25 lo llama al enviar todo correo. Texto del botón:
    `verificar_correo` «Confirmar mi correo»; `recuperar_contrasena` «Crear contraseña nueva»; `invitacion` «Aceptar
    invitación»; `alta_operador` «Crear mi acceso»; todo otro evento con enlace «Abrir {producto}»; sin enlace, sin botón
    → C11, C12, C15, C16.
  - INT-1 · P7 (`issue.md:28`): los correos con token no guardan el enlace ni el token en `avisos` y no se reintentan (es
    de RF-25; aquí refuerza que el log de `consola` no lleve el enlace, C4).
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado.
  - RF-14 · P2 (`issue.md:46`): si `Correo.enviar` lanza, `POST plataforma/operators` responde 502. Lo construye RF-14;
    aquí fija que `enviar` rechaza cuando el envío falla (C6, C7, C9).
  - RF-14 · P3 (`issue.md:47`): con el proveedor `consola`, `POST plataforma/operators` devuelve el enlace en el cuerpo.
    Lo construye RF-14; aquí fija que el adaptador del motor dice cuál quedó (`proveedor`, C1, C2, C3, C14).
  - `issue.md:35` y `issue.md:49` («se acepta el supuesto»): RF-26 · P2 de la primera ronda → S2 (proveedor incompleto
    cae en `consola`, C3).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Tipo `Correo` con `proveedor` (`"consola"`, `"brevo"` o `"webhook"`) y `enviar({ para, asunto, texto, html })`, que se
  cumple si el envío salió y rechaza con un `Error` si no (contrato que usan RF-25 y RF-14) (RF-26 · respuesta RF-14 · P2).
- `correoFromEnv(env)`: con `CORREO_PROVEEDOR` sin definir o vacío devuelve `consola`; con `brevo` y sus variables, el de
  Brevo; con `webhook` y sus variables, el de webhook; con un proveedor al que le faltan variables o un valor desconocido,
  `consola` sin lanzar (RF-26 «por omisión» · RN-09 · S2, aceptado en `issue.md:35`).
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
- `htmlCorreo(asunto, cuerpo, boton?, producto?)` exportada desde `capabase_core/src/avisos/correo.ts`: HTML mínimo con el
  nombre del producto, el asunto, un `<p>` por cada línea no vacía del cuerpo y, si llega `boton = { texto, enlace }`, un
  solo `<a>` con ese enlace y ese texto; sin `boton`, ningún `<a>`; sin imágenes remotas, recursos externos ni
  seguimiento; todo texto recibido, `producto` incluido, se escapa (RF-26 · respuestas INT-1 · P6 y RF-26 · P1).
- `botonCorreo(evento, enlace, producto)` exportada desde el mismo archivo, único lugar de los textos del botón: devuelve
  `{ texto, enlace }` con el texto de la respuesta INT-1 · P6 para cada evento («Abrir {producto}» con `{producto}`
  reemplazado, para todo evento fuera de los cuatro nombrados), o `undefined` si el enlace falta o es vacío (respuestas
  INT-1 · P6 y RF-26 · P1 · RN-06).
- El motor tiene un correo: `CapabaseConfig.correo` manda; sin él, `correoFromEnv(process.env)`; queda en `app.correo`
  (con su `proveedor`) para que RF-25, RF-14 y RF-16 lo usen. Sin variables de correo, el motor arranca igual (RN-09). En
  `capabase.ts` solo cableado (respuesta INT-1 · P8).

**NO**
- Llamar a `htmlCorreo` y a `botonCorreo` al emitir y al reintentar cada aviso, pasando siempre `producto` =
  `pack.branding.productName` (→ #18 RF-25 · Spec §1.7, mismo bloque 3; su SÍ: «Todo correo sale con `html` armado por
  `htmlCorreo` de RF-26» y el módulo «armado con … el producto reales»; respuesta RF-26 · P1, `issue.md:41`).
- Asunto, cuerpo, envío, error 502 y enlace en la respuesta del correo `alta_operador`, con `htmlCorreo` y `producto`
  (→ #18 RF-14 · Spec §1.5, bloque 6; respuestas RF-14 · P2 y P3, `issue.md:46-47`); aquí solo su texto de botón.
- Ver y reintentar los correos `fallido` desde la consola, con `htmlCorreo` (→ #18 RF-16 · Spec §1.5, bloque 7; respuesta
  RF-26 · P1, `issue.md:41`).
- Registrar el aviso, el primer envío desde `emitir`, el estado `enviado`/`pendiente`/`fallido`, los reintentos y no
  guardar el enlace de los correos con token (→ #18 RF-25 · Spec §1.7, mismo bloque 3; respuesta INT-1 · P7): este
  adaptador no escribe en la base.
- Armar el asunto y el cuerpo de cada evento y decidir a quién va (→ #18 RF-29 y RF-30 · Spec §1.7, mismo bloque); aquí
  solo el armador genérico del HTML y el texto del botón.
- Preferencias de cada persona (→ #18 RF-27 · Spec §1.7, mismo bloque).
- Armar los enlaces con `CAPABASE_APP_URL` y los tokens (→ #18 RF-09 · Spec §1.3, bloque 4 de esta tanda).
- Pantallas y cambios a `capabase_core/docs/CONTRATO-UI.md` o al SDK `capabase_core/src/client.ts` (issue #18: «Solo
  backend»).
- Exportar el adaptador desde `capabase_core/src/server.ts` o `index.ts`, otros proveedores (SMTP, Resend…), adjuntos,
  copia oculta, plantillas de Brevo (`templateId`), reintentos dentro del adaptador y dependencias nuevas (issue #18,
  «Notas»).
- Textos del botón en `avisos/textos.ts` o en otro archivo que no sea `avisos/correo.ts` (respuesta RF-26 · P1).
- Lógica de correo en `capabase.ts` o refactor fuera de las líneas que agregan el correo (respuesta INT-1 · P8).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/avisos/correo.ts` | crear | tipo `Correo`, adaptadores `consola`, `brevo` y `webhook`, `correoFromEnv(env)`, `htmlCorreo(asunto, cuerpo, boton?, producto?)` y `botonCorreo(evento, enlace, producto)` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: `CapabaseConfig.correo?: Correo` y `readonly correo` = `cfg.correo ?? correoFromEnv(process.env)`; nada más (la parte de `app.avisos` es de RF-25) |
| `capabase_core/test/correo.test.ts` | crear | pruebas de C1..C16, con `fetch` simulado (C17 es un grep) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto ·
CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas).

**Del cambio** (datos inventados: destinatario `persona.prueba@ejemplo.test`, remitente `avisos@ejemplo.test`, clave de
Brevo `clave-falsa-de-prueba`, secreto del webhook `firma-falsa-de-prueba`, URL del webhook
`https://webhook.ejemplo.test/correo`, enlace `https://app.ejemplo.test/verificar?token=zzfalso`; «el mensaje de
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
  · **Respuesta:** `issue.md` §Respuestas, línea 35 (RF-26 · P2 de la primera ronda: se acepta S2)
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C3 · proveedor incompleto o desconocido cae en consola»
- **C4** · Dado el adaptador `consola` y espías en `console.log`, `console.info`, `console.warn` y `console.error` ·
  Cuando se llama `await correo.enviar(<el mensaje de prueba>)` · Entonces la promesa se cumple, el doble de `fetch` no
  se llamó, la suma de llamadas de los cuatro espías es exactamente 1 y el texto de esa llamada (sus argumentos unidos)
  no contiene `persona.prueba@ejemplo.test`, ni `zzfalso`, ni `https://app.ejemplo.test/verificar`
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
- **C11** · Dado `asunto = "Confirma tu correo"`, `cuerpo = "Hola Persona Prueba.\nVence en 24 horas."`, `boton = { texto:
  "Confirmar mi correo", enlace: "https://app.ejemplo.test/acceso/verificar?t=zzfalso&origen=correo" }` y `producto =
  "Producto Prueba"` · Cuando se llama `htmlCorreo(asunto, cuerpo, boton, producto)` · Entonces el resultado es un
  `string` que contiene `Producto Prueba`, `Confirma tu correo`, `<p>Hola Persona Prueba.</p>` y
  `<p>Vence en 24 horas.</p>`, y tiene exactamente un `<a ` con
  `href="https://app.ejemplo.test/acceso/verificar?t=zzfalso&amp;origen=correo"` cuyo texto es `Confirmar mi correo`
  · **Respuesta:** `issue.md` §Respuestas RF-26 · P1 (`htmlCorreo(asunto, cuerpo, boton?, producto?)`) e INT-1 · P6
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C11 · HTML con producto, asunto, párrafos y un botón»
- **C12** · Dado el resultado de C11 y el de `htmlCorreo("Tu contraseña cambió", "Sin enlace.", undefined, "Producto
  Prueba")` · Cuando se buscan en ellos (sin distinguir mayúsculas) `<img`, `<script`, `<link`, `<iframe`, `url(` y
  `src=`, y se extraen todas las URL que empiezan con `http://` o `https://` · Entonces ninguna de esas seis cadenas
  aparece; en el primero toda URL extraída empieza con `https://app.ejemplo.test/acceso/verificar`; en el segundo no hay
  ninguna URL ni ningún `<a `
  · **Respuesta:** `issue.md` §Respuestas INT-1 · P6 («sin enlace, sin botón»)
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C12 · sin imágenes remotas, recursos externos ni seguimiento»
- **C13** · Dado `asunto = "Asunto <marca-a>"`, `cuerpo = "Empresa <img src=\"https://x.ejemplo.test/p.png\"> & Cía"`,
  `boton = { texto: "Abrir <marca-b>", enlace: "https://app.ejemplo.test/inicio" }` y `producto = "Producto <marca-c>"`,
  y en un segundo caso los mismos `asunto`, `cuerpo` y `producto` sin `boton` · Cuando se llama
  `htmlCorreo(asunto, cuerpo, boton, producto)` y `htmlCorreo(asunto, cuerpo, undefined, producto)` · Entonces el
  primero contiene `Asunto &lt;marca-a&gt;`, `&lt;img`, `&amp; Cía`, `Abrir &lt;marca-b&gt;` y
  `Producto &lt;marca-c&gt;`; el segundo contiene `Producto &lt;marca-c&gt;`; y ninguno de los dos contiene `<img` ni
  `<marca-`
  · **Respuesta:** `issue.md` §Respuestas RF-26 · P1 («`producto`, que sale escapado en todo HTML»)
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C13 · el texto recibido y el producto se escapan»
- **C14** · Dado `CORREO_PROVEEDOR` vacío en el entorno (`vi.stubEnv`), un pack de prueba y una carpeta temporal ·
  Cuando se crea `new Capabase({ pack, dataDir })` sin `correo` y se espera `whenReady()`, y en un segundo caso
  `new Capabase({ pack, dataDir, correo: doble })` · Entonces en el primero `whenReady()` se cumple y
  `app.correo.proveedor === "consola"`, y en el segundo `app.correo === doble`
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C14 · el motor arranca sin proveedor de correo y acepta uno inyectado»
- **C15** · Dado `enlace = "https://app.ejemplo.test/x"` y `producto = "Producto Prueba"` · Cuando se llama
  `botonCorreo(evento, enlace, producto)` con cada evento de esta lista · Entonces devuelve `{ texto, enlace }` con
  `enlace` = el dado y `texto` exactamente: `verificar_correo` → `Confirmar mi correo`; `recuperar_contrasena` →
  `Crear contraseña nueva`; `invitacion` → `Aceptar invitación`; `alta_operador` → `Crear mi acceso`;
  `prueba_terminada` → `Abrir Producto Prueba`; `pago_fallido` → `Abrir Producto Prueba`; y ningún `texto` contiene `!`
  ni `¡`
  · **Respuesta:** `issue.md` §Respuestas INT-1 · P6 (texto del botón por evento) y RF-26 · P1 (`botonCorreo` en
  `avisos/correo.ts`)
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C15 · texto del botón de cada evento»
- **C16** · Dado `producto = "Producto Prueba"` · Cuando se llama `botonCorreo("contrasena_cambiada", undefined,
  producto)`, `botonCorreo("verificar_correo", "", producto)` y `botonCorreo("pago_recibido", undefined, producto)`, y
  se pasa cada resultado como `boton` a `htmlCorreo("Asunto Prueba", "Cuerpo Prueba.", <resultado>, producto)` ·
  Entonces las tres llamadas a `botonCorreo` devuelven `undefined`, ninguno de los tres HTML contiene `<a ` y los tres
  contienen `Producto Prueba`
  · **Respuesta:** `issue.md` §Respuestas INT-1 · P6 («sin enlace, sin botón») y RF-26 · P1 («así `pago_recibido` y
  `soporte_ingreso` llevan el nombre del producto»)
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C16 · sin enlace no hay botón y sí el producto»
- **C17** · Dado el repositorio con el cambio · Cuando se corre en bash, desde la raíz,
  `` grep -rlE "[\"'\`](Confirmar mi correo|Crear contraseña nueva|Aceptar invitación|Crear mi acceso)[\"'\`]" capabase_core/src ``
  (los cuatro textos como literal de cadena entre comillas dobles, simples o invertidas; un comentario sin comillas no
  cuenta) · Entonces la salida es exactamente una línea: `capabase_core/src/avisos/correo.ts`
  · **Respuesta:** `issue.md` §Respuestas RF-26 · P1 («los textos del botón viven en `botonCorreo` de
  `avisos/correo.ts`»)
  · **Verifica:** el comando de arriba (es un grep porque mide dónde vive un texto en el código, no un comportamiento que
  vitest observe). Medido el 05-12 con la búsqueda de los cuatro textos, sin comillas, en `capabase_core/src`: hoy no hay
  ninguna coincidencia (salida vacía)

## 6. Riesgos y supuestos
- **Riesgo · nivel esperado: alto.** Toca `capabase_core/src/engine/capabase.ts` (`engine/**` es alto en
  `riesgo.reglas_proyecto` de `factory.config.json` y en la skill `reglas-proyecto`). `capabase_core/src/avisos/**` no
  está en esa lista. En la tanda ya es alto por `api/**`, `auth/**` y las carpetas nuevas de los otros bloques.
- **Riesgo de datos (irreversible):** un correo enviado no se recupera. Las pruebas solo usan el doble de `fetch` (nunca
  Brevo ni un webhook real). En `dev` no hay aún `BREVO_API_KEY` (llega a Doppler después de la tanda A, diseño
  «pendientes del responsable»): sin `CORREO_PROVEEDOR` el adaptador es `consola` y no envía nada. Si un día `dev` recibe
  `CORREO_PROVEEDOR=brevo`, los correos de las pruebas manuales en `dev` salen de verdad. Este adaptador no escribe en la
  base ni en un orquestador.
- **Riesgo de seguridad:** la clave de Brevo y el secreto del webhook solo por Doppler (skill `stack-app`); el log y los
  errores sin destinatario completo, token ni cuerpo (C4, C6, C7, C9, C10). El `href` del botón lleva el token de los
  correos de seguridad: va solo en el `html` que se entrega a `enviar`, nunca al log (C4). El seguimiento de aperturas y
  clics de Brevo se configura en la cuenta de Brevo, fuera del código: el HTML no lo agrega (C12), pero la cuenta podría.
  `producto` viene del pack, pero se escapa igual (C13).
- **Riesgo de disponibilidad:** un `fetch` que no responde deja esperando a `emitir` (RF-25) y a `POST
  plataforma/operators`, que espera el envío (respuesta RF-14 · P2). La Spec no fija un tiempo máximo; el constructor puede
  usar `AbortSignal.timeout` como `S3Storage` (sin criterio propio).
- **Dependencia del contrato:** RF-25, RF-14 y RF-16 llaman a `htmlCorreo` con los cuatro parámetros y a `botonCorreo`;
  si una de sus specs aún nombra la firma de tres parámetros, manda la respuesta RF-26 · P1 (`issue.md:41`), que obliga a
  quien llama a pasar `producto`.
- **S1** · «guarda» en la línea de `consola` de RF-26 es el registro del aviso que hace RF-25 (con `asunto` y `cuerpo`,
  y sin el enlace en los correos con token, respuesta INT-1 · P7); el adaptador no escribe en la base (diseño §10).
- **S2** · Un proveedor elegido al que le faltan sus variables, o un valor desconocido de `CORREO_PROVEEDOR`, cuenta como
  «sin proveedor configurado» y cae en `consola` sin impedir el arranque (RN-09; misma salida que RF-18 da al cobro sin
  sus variables). Aceptado por `smorales-ia` (`issue.md:35`). El constructor puede dejar un aviso en el log al elegir,
  sin valores de variables.
- **S3** · El adaptador expone `proveedor` para saber cuál quedó (como `S3Storage.kind` y `gateway.provider`); RF-14 lo lee
  para decidir si devuelve el enlace (respuesta RF-14 · P3, `issue.md:47`).
- **S4** · Cuerpo a Brevo con los campos de su API de correo transaccional (`sender`, `to`, `subject`, `textContent`,
  `htmlContent`); `CORREO_REMITENTE` es una dirección simple. El nombre visible del remitente no lo fija la Spec y no
  tiene criterio.
- **S5** · El webhook recibe `{ para, asunto, texto, html }` (la misma forma que `enviar`, diseño §10) y la firma va en
  hexadecimal, como la de Mercado Pago en RF-21; el cuerpo firmado es exactamente el texto enviado.
- **S6** · El éxito es una respuesta 2xx (Brevo responde 201); el adaptador no reintenta: los reintentos son de RF-25.
- **S7** · `boton` es `{ texto, enlace }`: las respuestas INT-1 · P6 y RF-26 · P1 nombran el parámetro sin su forma; es la
  mínima que lleva el texto y el enlace del botón que pide RF-26.
- **S8** · En el HTML, el asunto va como título y cada línea no vacía de `cuerpo` es un `<p>` («párrafos», RF-26). Los
  cuerpos de la tabla de RF-30 son de una línea: dan un solo `<p>`. Estilos en línea permitidos en el `<a>`; ningún
  recurso externo (C12).
- **S9** · Sin `producto` (el 4.º parámetro es opcional), el HTML sale sin la línea del producto y sin lanzar. Ningún
  llamador de esta tanda lo omite (respuesta RF-26 · P1: «quien llama lo pasa siempre»), así que no tiene criterio.

## 7. Preguntas abiertas
Ninguna. La P1 de la versión anterior (producto en el HTML) la respondió `smorales-ia` en `issue.md:41` (RF-26 · P1) y
quedó en C11, C13, C16 y C17; la P2 de la primera ronda quedó en S2 (`issue.md:35`).

## 8. Fuera de la Spec
- Un tiempo máximo por envío y un aviso a Sentry cuando un correo falla: la Spec no los pide (ver §6).
- Las variables nuevas en la ficha de Doppler y en la config del proyecto (skill `stack-app` §Doppler: «un secreto nuevo:
  su nombre en la ficha de la herramienta que lo usa y en la config del proyecto»): lo hace `<responsable>` al cargar
  `BREVO_API_KEY` y `CORREO_REMITENTE` después de la tanda A.
- Los textos de los botones y el 4.º parámetro `producto` salen de las respuestas INT-1 · P6 y RF-26 · P1, no de la Spec:
  conviene sumar los textos a la tabla «Textos de avisos (RF-30)» de Spec §1.7 (lo hace `<responsable>`; esta tarea no
  toca `docs/_md/`).
