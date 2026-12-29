# Spec · bloque 5/8 · envío a notaría y correcciones (tarea 67)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-81 · C1». -->

- **Bloque:** 5/8 · **RF:** RF-81, RF-82 · **Base:** no

---

<!-- 01-spec-RF-81.md -->
# Spec · tarea 67 · RF-81 · Envío a la notaría

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 · **Bloque:** 5 de 8 (con RF-82)

## 1. Objetivo
Quien tiene rol para aprobar (editor o admin) envía por correo, desde la pantalla de la operación, la escritura ya
aprobada y generada a una notaría del mantenedor nuevo «Notarías». Parte de un texto fijo que puede editar, ve a quién va
y confirma. Cada envío queda registrado como en RF-70: quién confirmó, cuándo y el texto exacto. El núcleo lo resuelve
de forma genérica: una plantilla declara a qué mantenedor se envía su documento. El nicho jurídico lo declara para la
escritura.

## 2. Contexto (fuentes)
- Spec §1.15 · RF-81 (requisito completo). Spec §1.13 · RN-11 (ningún documento sale de la app sin la aprobación de una
  persona con rol para aprobar). Spec §1.14 · RF-70 (el registro: «quién confirmó, cuándo y el texto exacto»; «Nada se
  envía solo»). Spec §1.1 · RF-13 (cuenta suspendida, solo lectura) y RF-01 (acceso filtrado por empresa). Sin ⚠ en el
  mapa para RF-81 (recepción, «Sin ⚠»).
- **Respuestas de `smorales-ia`** (issue.md §Respuestas, líneas 30-31), que mandan sobre la spec anterior:
  - RF-81 · P1: «no. Solo nombre y correo, como en S1.» El mantenedor Notarías lleva solo `nombre` y `correo` (C20).
  - RF-81 · P2: «en Word, como en S2.» La escritura se adjunta en Word, `.docx` (C1, C4, C8, C21).
  - Las demás respuestas del issue no tocan RF-81. RF-82 · P2 suma rutas «Quitar» en el mismo bloque: solo cambia el
    conteo relativo de C19, que ya se escribe contra lo que dejen las demás.
- El «mantenedor Notarías» solo aparece en RF-81: RF-61 no lo crea, y su spec lo deja aquí
  (`.fabrica/tareas/65/01-spec-RF-61.md:116`, «Mantenedor Notarías (RF-81, Spec §1.15): no es de RF-61»).
- ADR-010 (nada se envía sin una persona) · ADR-045 (núcleo genérico, sin términos del rubro) · ADR-050 «Correo de visto
  bueno por reenvío» (el correo sale con el remitente de la app y la respuesta va dirigida a la persona) y «Lo externo se
  construye apagado».
- `capa_estructura_sass/referencias/brevo-correo-entrada.md:41` (`POST /v3/smtp/email` acepta `attachment`, por
  confirmar). La nube no llega a esa documentación, así que lo no comprobado va en la tabla «por confirmar» de §6
  (issue.md:16).
- RO-118 (fila en `RUTAS`, caso de aislamiento, rol antes de buscar o escribir) · RO-110 (cuerpo JSON con sesión: resto
  conocido de `body()`) · RO-99 (las pruebas que fijan rutas o listas van en §4).
- Skills de proyecto: `reglas-proyecto` §Mensajes, §Regla D y riesgo alto de `src/engine/**` y `src/api/**`; `stack-app`
  (primitivas existentes, 375 px); `plataforma-datos` (no hay tabla de auditoría propia: el rastro es `job.audit`).
- Issue #67, Notas (issue.md:16): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec»,
  «Sin dependencias nuevas», «Lo genérico va en el núcleo sin términos del rubro (ADR-045)».
- **Specs hermanas:**
  - `01-spec-RF-82.md` (mismo bloque) toca `types.ts`, `capabase.ts`, `handler.ts`, `rutas.ts`, `client.ts`,
    `CONTRATO-UI.md` y `solo-lectura.test.ts`; los dos conteos de C19 se escriben uno contra el otro.
  - `01-spec-INT-1.md` usa de esta spec S3 (vista previa nocturna), S4 (texto fijo), C1, C2, C4, C8, C10, C12, C15,
    C17-C25: esos números y supuestos se mantienen.
  - Grep `→ #67` en `.fabrica/tareas/` (26-dic-2026): solo los de `01-spec-RF-79.md` (RF-76, RF-78 y RF-80). Ninguno
    deja algo a RF-81.
  - La de RF-70 (`.fabrica/tareas/66/01-spec-RF-70.md`) es la base del registro y del sobre del correo, y está
    construida en `dev`.
- **Premisa medida (FA-48, 25 y 26-dic-2026):**
  - No existe ningún mantenedor de notarías: `capausuario_nicho_juridico/lib/pack.ts:544-649` declara `mutuarias`,
    `proyectos`, `bancos-alzantes` y `apoderados`.
  - No existe envío de un documento generado. Sí existe el envío de la respuesta de un cotejo (RF-70):
    - `capabase_core/src/engine/respuesta.ts`, con `prepareReply`, `replyMessage` y `pareceCorreo`;
    - `capabase.ts:2821-2863`, con `prepareCompareReply` y `sendCompareReply` (cuenta activa, rol editor, envío y después
      `patchJob`).
  - `MensajeCorreo` (`capabase_core/src/avisos/correo.ts:14`) no tiene adjuntos.
  - La escritura generada se lee con `renderOutput(..., "docx")` (`capabase.ts:2721-2729`; `latest` es la última salida
    de `job.templateId`).
  - «Aprobada y generada» es `status === "generada"`. Corregir un dato la devuelve a `pendiente_revision`
    (`capabase.ts:2273`), y aprobar pasa por `generando` hasta `generada` (`capabase.ts:2526-2597`).
  - `mantenedores-completos.test.ts:50` fija la lista exacta de mantenedores, y `:160` fija `requires` de la escritura en
    `["mutuarias", "proyectos"]`.
  - `solo-lectura.test.ts:239` fija 38 mutaciones.
  - La pantalla de la operación tiene la tarjeta «Escritura generada» (`app/(app)/operaciones/[id]/page.tsx:195`) y lee
    `canEdit` de `useSession()` (`:178`).
  - Los casos de aislamiento `capabase_core/test/aislamiento/casos-*.ts` se descubren solos
    (`aislamiento.test.ts:200`): no hace falta tocar `aislamiento.test.ts`.
  - La anonimización (`engine/retencion.ts:55-89`) arma el trabajo con una lista cerrada de campos, así que un campo
    nuevo del trabajo se descarta solo.

## 3. Alcance
**SÍ**
- Núcleo, configuración: `OutputTemplate.send?` = `{ catalog, emailField, text }`, que nombra el mantenedor de los
  destinatarios, el campo con su correo y el texto fijo. `packInfo()` expone `send` de cada plantilla que lo declara.
- Núcleo, envío preparado: `GET jobs/:id/send` (solo sesión) devuelve
  `{ enviable, motivo, destinatarios, cc, responderA, remitente, asunto, texto, adjunto }`:
  - `destinatarios` son los ítems del mantenedor con correo válido, cada uno `{ id, nombre, correo }`, en el orden de
    `listCatalog`;
  - `motivo` es `sin_aprobar`, `sin_correo`, `sin_destinatarios` o `null` (S2).
- Núcleo, envío: `POST jobs/:id/send` con `{ destinoId, texto }`. Pide cuenta activa y rol editor antes de buscar el
  trabajo. El destinatario sale del ítem del mantenedor, nunca de la petición. Envía un solo correo:
  - con el texto exacto y la escritura en Word (`.docx`) adjunta (Respuesta RF-81 · P2);
  - con el nombre de la empresa como remitente, y copia y «responder a» al correo de quien confirma.

  Si el correo salió, registra el envío en `job.envios` y un evento en la bitácora del trabajo, en un solo `patchJob`.
- Núcleo, errores: 403, 404, 409, 400 y 502, con sus textos (C10–C14). Ninguno escribe ni llama al correo.
- Núcleo, adaptador de correo: `MensajeCorreo.adjuntos?` = `Array<{ nombre, contenido: Buffer }>`. Brevo los manda en
  `attachment` (`name`, `content` en base64) y el webhook los suma a su JSON firmado (`nombre`, `contenido` en base64).
  La consola no imprime su contenido. Un mensaje sin adjuntos sale igual que hoy.
- SDK: `api.prepareSend(id)` y `api.sendOutput(id, { destinoId, texto })`. `capabase_core/docs/CONTRATO-UI.md` suma las
  dos filas.
- Pack jurídico:
  - mantenedor nuevo `notarias` («Notarías», singular «Notaría», título `nombre`), con solo dos campos (Respuesta RF-81
    · P1): `nombre` («Notaría», texto, obligatorio) y `correo` («Correo de la notaría», correo, obligatorio). Sin
    semilla;
  - la plantilla `escritura` declara `send` con `catalog: "notarias"`, `emailField: "correo"` y el texto fijo de S4;
  - `requires` de la escritura no cambia.
- Pantalla de la operación (jurídico), en la tarjeta «Escritura generada»:
  - el botón «Enviar a la notaría» aparece con rol de edición, plantilla con `send` y `status === "generada"`;
  - abre un diálogo con la notaría a elegir, el texto editable y el sobre a la vista, y confirmar envía (Regla D);
  - la tarjeta muestra el último envío.
- Rutas en `RUTAS` con sesión, su caso de aislamiento y la tabla de solo lectura (RO-118, RO-99).

**NO**
- Cambiar la respuesta de un cotejo, su registro (`CompareResult.envios`) o sus rutas (RF-70, ya en `dev`). Las funciones
  de `respuesta.ts` se reutilizan, pero no se cambian.
- Mover la etapa de la operación al enviar a la notaría: RF-81 no nombra un hecho de etapa y el pack no lo declara
  (RF-67, en `dev`).
- Más campos en el mantenedor Notarías (notario, dirección, teléfono): la Respuesta RF-81 · P1 los descarta.
- Elegir la notaría al crear la operación o agregarla a `requires`, y proponerla desde el dato leído `notario.nombre`.
- Enviar en otro formato (PDF, descartado por la Respuesta RF-81 · P2), adjuntar otras salidas (informe final) o
  insumos, o enviar una versión anterior.
- Programar el envío, reintentarlo solo, o escribir a mano una dirección o agregar copias.
- La vista previa nocturna y su marca «Borrador sin revisar» (→ #67 RF-80, bloque 4 · Spec §1.15 RF-80). Aquí solo vale
  la condición `generada` (S3).
- Cambiar cómo se elige el proveedor (`correoFromEnv`), agregar variables o tocar Railway o Doppler.
- Dependencias nuevas, o refactorizar `capabase.ts`, la pantalla de la operación o la de Mantenedores (que ya pinta todo
  mantenedor del pack).
- Tocar el nicho genérico: su pack no declara `send`.
- Tocar `capabase_core/test/aislamiento.test.ts`: descubre `casos-envio.ts` solo.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `OutputTemplate.send?`; `send` en `PackInfo.templates`; `JobSend` (`por`, `en`, `para`, `cc`, `asunto`, `texto`, `destinoId`, `destinoNombre`, `salidaId`, `adjunto`); `Job.envios?`; `PreparedSend` |
| `capabase_core/src/engine/envio.ts` | crear | funciones puras: destinatarios del mantenedor, motivo, asunto, mensaje y texto de la bitácora (sin términos del rubro) |
| `capabase_core/src/engine/capabase.ts` | modificar | `prepareSend` y `sendOutput`; `send` en `packInfo()` |
| `capabase_core/src/avisos/correo.ts` | modificar | `MensajeCorreo.adjuntos?`; Brevo (`attachment`), webhook y consola |
| `capabase_core/src/api/handler.ts` | modificar | `GET` y `POST jobs/:id/send` |
| `capabase_core/src/api/rutas.ts` | modificar | las dos filas `emp(...)` |
| `capabase_core/src/client.ts` | modificar | `api.prepareSend` y `api.sendOutput` |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | las dos filas de las rutas nuevas |
| `capabase_core/test/envio-documento.test.ts` | crear | C1–C14 y C22 |
| `capabase_core/test/correo.test.ts` | modificar | C15–C17 |
| `capabase_core/test/aislamiento/casos-envio.ts` | crear | casos `ajeno` de las dos rutas (C18) |
| `capabase_core/test/solo-lectura.test.ts` | modificar | la tabla y el conteo suman `POST jobs/:id/send` (C19) |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | mantenedor `notarias` y `send` en la plantilla `escritura` (C20) |
| `capausuario_nicho_juridico/tests/envio-notaria.test.ts` | crear | C20 y C21 |
| `capausuario_nicho_juridico/tests/mantenedores-completos.test.ts` | modificar | la lista exacta de su caso «C10» suma `notarias` al final (RO-99) |
| `capausuario_nicho_juridico/components/app/enviar-documento.tsx` | crear | botón, diálogo y último envío (C23–C26) |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx` | modificar | monta `enviar-documento.tsx` en la tarjeta «Escritura generada» (C23) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 67`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de todos los casos del núcleo**, inventados (RN-12):
- Empresa «Estudio Prueba», con la editora `editora@prueba.test` (rol editor), una admin y el lector
  `lector@prueba.test`.
- El pack de prueba tiene el mantenedor `contactos` (título `nombre`, campo `correo` de tipo correo y no obligatorio),
  con tres ítems:
  - «Contacto Uno», con `uno@destino.test`;
  - «Contacto Dos», con `dos@destino.test`;
  - «Sin Correo», con `correo` vacío.
- La plantilla fija `doc` declara `send: { catalog: "contactos", emailField: "correo", text: "Texto fijo de prueba." }`.
  La plantilla `sin-envio` no declara `send`.
- El trabajo «Operación Prueba» de `doc` está en `generada`, con una salida `docx` de `doc`. «Su salida» es la última de
  `doc` en `outputs`.
- El correo va inyectado en el motor como doble con `proveedor: "brevo"` y `enviar` espiado. Nunca hay un envío real.

**Del cambio**

*Envío preparado (`GET`)*
- **C1** · Dado el trabajo de los datos · Cuando la editora llama a `GET jobs/<id>/send` · Entonces responde 200 con:
  - `enviable: true` y `motivo: null`;
  - `destinatarios` = `[{ id: <id de Contacto Dos>, nombre: "Contacto Dos", correo: "dos@destino.test" }, { id: <id de
    Contacto Uno>, nombre: "Contacto Uno", correo: "uno@destino.test" }]` en el orden de `listCatalog`, sin «Sin Correo»;
  - `cc` y `responderA` = «editora@prueba.test» y `remitente` = «Estudio Prueba»;
  - `asunto` = el `name` de su salida, `texto` = «Texto fijo de prueba.» y `adjunto` = `<name de su salida>.docx`.

  El lector recibe 200 con los mismos `destinatarios`.
  · **Respuesta:** issue.md §Respuestas RF-81 · P2 (adjunto en Word)
  · **Verifica:** `capabase_core/test/envio-documento.test.ts` › «C1 · envío preparado con destinatarios del mantenedor»
- **C2** · Dado el trabajo en (a) `pendiente_revision` con salida, (b) `generando`, y (c) `generada` sin salidas de
  `doc` · Cuando la editora llama al `GET` de C1 · Entonces responde 200 con `enviable: false`, `motivo: "sin_aprobar"` y
  `adjunto: null`.
  · **Verifica:** `capabase_core/test/envio-documento.test.ts` › «C2 · sin escritura aprobada y generada no se envía (RN-11)»
- **C3** · Dado (a) el motor con un correo `proveedor: "consola"`, y (b) el mantenedor `contactos` solo con «Sin Correo» ·
  Cuando la editora llama al `GET` de C1 · Entonces (a) responde `enviable: false` y `motivo: "sin_correo"`, y (b)
  responde `enviable: false`, `motivo: "sin_destinatarios"` y `destinatarios: []`.
  · **Verifica:** `capabase_core/test/envio-documento.test.ts` › «C3 · sin correo configurado o sin destinatarios»

*Envío (`POST`)*
- **C4** · Dado el trabajo de los datos · Cuando la editora llama a `POST jobs/<id>/send` con `{ destinoId: <id de Contacto
  Uno>, texto: "Estimados:\n\nTexto editado de prueba.\n" }` · Entonces responde 200 y `enviar` se llamó una vez con:
  - `para` «uno@destino.test», `cc` y `responderA` «editora@prueba.test» y `nombreRemitente` «Estudio Prueba»;
  - `asunto` = el `name` de su salida, `texto` idéntico al enviado (con su salto final) y `html` =
    `htmlCorreo(asunto, texto)`;
  - sin `cabeceras`, y `adjuntos` = `[{ nombre: "<name de su salida>.docx", contenido }]`, donde `contenido` es igual,
    byte a byte, a `renderOutput(s, id, <id de su salida>, "docx").data`.
  · **Respuesta:** issue.md §Respuestas RF-81 · P2 (adjunto en Word)
  · **Verifica:** `capabase_core/test/envio-documento.test.ts` › «C4 · envía la escritura con el texto exacto y el sobre de RF-70»
- **C5** · Dado el envío de C4 · Cuando se lee el trabajo guardado · Entonces:
  - `envios` tiene un solo elemento: `{ por: "editora@prueba.test", en: <instante ISO>, para: "uno@destino.test", cc:
    "editora@prueba.test", asunto: <name de su salida>, texto: <idéntico>, destinoId: <id de Contacto Uno>,
    destinoNombre: "Contacto Uno", salidaId: <id de su salida>, adjunto: "<name de su salida>.docx" }`;
  - la bitácora suma `{ action: "documento enviado", by: "editora@prueba.test", detail: "Contacto Uno · <name de su
    salida> (v<versión>)" }`, sin el texto ni ninguna dirección;
  - `status`, `stage` y `outputs` no cambian.
  · **Verifica:** `capabase_core/test/envio-documento.test.ts` › «C5 · el envío queda registrado como en RF-70»
- **C6** · Dado el trabajo con un envío · Cuando la editora envía de nuevo, a Contacto Dos y con otro texto · Entonces
  `envios` tiene 2 elementos en orden de envío, cada uno con su destinatario y su texto.
  · **Verifica:** `capabase_core/test/envio-documento.test.ts` › «C6 · cada envío confirmado queda registrado»
- **C7** · Dado el trabajo de los datos y el ítem «Contacto Uno» editado a `nuevo@destino.test` después de llamar al
  `GET` · Cuando la editora llama al `POST` de C4 · Entonces `enviar` recibe `para` «nuevo@destino.test»: el destinatario
  sale de la versión actual del ítem al enviar, nunca de la petición.
  · **Verifica:** `capabase_core/test/envio-documento.test.ts` › «C7 · el destinatario lo decide el servidor»
- **C8** · Dado la plantilla con su `docxPath` fija · Cuando se envía dos veces sin cambiar los datos · Entonces los dos
  `adjuntos[0].contenido` tienen el mismo sha256 que el `hash` de su salida (`GeneratedOutput.hash`), y los dos
  `adjuntos[0].nombre` terminan en «.docx»: se adjunta la salida Word guardada, sin volver a generar.
  · **Respuesta:** issue.md §Respuestas RF-81 · P2 (adjunto en Word)
  · **Verifica:** `capabase_core/test/envio-documento.test.ts` › «C8 · se adjunta la salida guardada, sin regenerar»
- **C9** · Dado la admin de la empresa · Cuando llama al `POST` de C4 · Entonces responde 200 y `envios[0].por` es su correo.
  · **Verifica:** `capabase_core/test/envio-documento.test.ts` › «C9 · la admin también envía»

*Errores* (en todos: `enviar` no se llamó y el trabajo guardado es igual al de antes, sin `envios` y con la bitácora del
mismo largo)
- **C10** · Dado el lector · Cuando llama al `POST` de C4 · Entonces responde 403 con `{ error: "Tu rol no permite esta
  acción" }`.
  · **Verifica:** `capabase_core/test/envio-documento.test.ts` › «C10 · el rol lector no envía»
- **C11** · Dado un trabajo de `sin-envio` en `generada` · Cuando la editora llama al `GET` o al `POST` · Entonces los
  dos responden 404 con `{ error: "Este documento no se envía desde la app" }`.
  · **Verifica:** `capabase_core/test/envio-documento.test.ts` › «C11 · una plantilla sin envío responde 404»
- **C12** · Dado (a) el trabajo en `pendiente_revision` con salida, y (b) el motor con correo `consola` · Cuando la
  editora llama al `POST` de C4 · Entonces responde 409:
  - (a) con `{ error: "Aprueba los datos y genera el documento antes de enviarlo." }`;
  - (b) con `{ error: "No se puede enviar desde la app porque el correo no está configurado. Descarga el documento y
    envíalo desde tu correo." }`.
  · **Verifica:** `capabase_core/test/envio-documento.test.ts` › «C12 · sin aprobar o sin correo responde 409»
- **C13** · Dado el trabajo de los datos · Cuando la editora llama al `POST` con:
  - (a) `{ destinoId: <Contacto Uno>, texto: "   " }`;
  - (b) `{ destinoId: <Contacto Uno> }`;
  - (c) `{ texto: "Texto." }`;
  - (d) `destinoId` de «Sin Correo»;
  - (e) `destinoId: "cat_inventado"`;
  - (f) el id de un ítem de `contactos` de otra empresa.

  · Entonces (a) y (b) responden 400 con `{ error: "Escribe el texto del correo." }`, y (c) a (f) responden 400 con
  `{ error: "Elige un destinatario de la lista." }`.
  · **Verifica:** `capabase_core/test/envio-documento.test.ts` › «C13 · sin texto o sin destinatario válido no se envía»
- **C14** · Dado `enviar` que rechaza con `Error("Brevo respondió 500")` · Cuando la editora llama al `POST` de C4 ·
  Entonces responde 502 con `{ error: "No pudimos enviar el correo. Vuelve a intentar en unos minutos." }`, y el cuerpo
  no contiene «Brevo respondió 500».
  · **Verifica:** `capabase_core/test/envio-documento.test.ts` › «C14 · si el proveedor falla no queda registro»

*Adaptador de correo*
- **C15** · Dado `correoFromEnv` con Brevo (clave y remitente falsos) y `fetch` simulado · Cuando `enviar` recibe un
  mensaje con `adjuntos: [{ nombre: "Documento Prueba.docx", contenido: Buffer.from("contenido de prueba") }]` ·
  Entonces el JSON enviado a `https://api.brevo.com/v3/smtp/email` trae `attachment` = `[{ name: "Documento
  Prueba.docx", content: "Y29udGVuaWRvIGRlIHBydWViYQ==" }]`. Sin `adjuntos`, el JSON no tiene la clave `attachment`.
  · **Verifica:** `capabase_core/test/correo.test.ts` › «RF-81 · C15 · brevo con adjunto»
- **C16** · Dado el webhook · Cuando `enviar` recibe el mensaje de C15 · Entonces el JSON firmado trae `adjuntos` =
  `[{ nombre: "Documento Prueba.docx", contenido: "Y29udGVuaWRvIGRlIHBydWViYQ==" }]`, y `X-Capabase-Firma` es el
  HMAC-SHA256 de ese cuerpo.
  · **Verifica:** `capabase_core/test/correo.test.ts` › «RF-81 · C16 · webhook con adjunto»
- **C17** · Dado el correo `consola` · Cuando `enviar` recibe el mensaje de C15 · Entonces la línea de `console.info` no
  contiene «contenido de prueba» ni «Y29udGVuaWRvIGRlIHBydWViYQ==».
  · **Verifica:** `capabase_core/test/correo.test.ts` › «RF-81 · C17 · consola sin el contenido del adjunto»

*Rutas y solo lectura*
- **C18** · Dado `RUTAS` y la matriz de aislamiento · Cuando corre `capabase_core/test/aislamiento.test.ts` · Entonces:
  - `GET jobs/:id/send` y `POST jobs/:id/send` están en `RUTAS` con `sesion: true`;
  - cada una tiene un caso `ajeno` en `capabase_core/test/aislamiento/casos-envio.ts`;
  - con la sesión de la empresa B sobre el trabajo de A, ambas responden 404 sin cambiar nada de A.
  · **Verifica:** `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` en verde
- **C19** · Dado una cuenta suspendida · Cuando corre la prueba de solo lectura · Entonces la lista de mutaciones llamadas
  incluye `POST jobs/:id/send`, que responde 402 con el cuerpo de las demás mutaciones sin llamar a `enviar`. El conteo de
  la prueba es 1 más que el que dejen los bloques 1 a 4 y RF-82 (hoy 38).
  · **Verifica:** `pnpm --filter @capabase/core exec vitest run test/solo-lectura.test.ts` en verde, con la ruta en su tabla

*Pack jurídico*
- **C20** · Dado el pack jurídico · Cuando la prueba lo lee · Entonces:
  - los ids de `catalogs` son, en orden, `["mutuarias", "proyectos", "bancos-alzantes", "apoderados", "notarias"]`;
  - `notarias` tiene nombre «Notarías», singular «Notaría», título `nombre` y no tiene semilla;
  - sus campos (clave, rótulo, tipo, obligatorio) son exactamente `[["nombre", "Notaría", "text", true], ["correo",
    "Correo de la notaría", "email", true]]`, sin ningún otro campo;
  - la plantilla `escritura` tiene `send` = `{ catalog: "notarias", emailField: "correo", text: <el texto de S4> }` y su
    `requires` sigue en `["mutuarias", "proyectos"]`;
  - ninguna otra plantilla declara `send`.

  `mantenedores-completos.test.ts` › «C10» espera la misma lista de ids.
  · **Respuesta:** issue.md §Respuestas RF-81 · P1 (solo nombre y correo)
  · **Verifica:** `capausuario_nicho_juridico/tests/envio-notaria.test.ts` › «C20 · mantenedor Notarías y envío de la escritura»
- **C21** · Dado la app con el pack jurídico, una notaría «Notaría Prueba» con correo `notaria@destino.test` y una
  operación de escritura de muestra (`muestras/`) aprobada y generada · Cuando la editora llama a `sendOutput` con esa
  notaría y el texto del `GET` · Entonces `enviar` (doble) recibe `para` «notaria@destino.test», un adjunto cuyo nombre
  termina en «.docx» y el texto de S4. La operación suma un elemento en `envios` con `destinoNombre` «Notaría Prueba».
  · **Respuesta:** issue.md §Respuestas RF-81 · P2 (adjunto en Word)
  · **Verifica:** `capausuario_nicho_juridico/tests/envio-notaria.test.ts` › «C21 · la escritura aprobada se envía a la notaría»

*Rubro*
- **C22** · Dado el módulo nuevo del núcleo · Cuando la prueba lee la fuente de `capabase_core/src/engine/envio.ts` y
  busca `/notar|escritura|mutuari|conservador|abogad/i` · Entonces no hay coincidencias (ADR-045).
  · **Verifica:** `capabase_core/test/envio-documento.test.ts` › «C22 · sin términos del rubro en lo común», y
  `rg -n -i -g '!.fabrica' 'notar|escritura|mutuari|conservador|abogad' capabase_core/src/engine/envio.ts` sin salida

*Pantalla de la operación* (el nicho no monta componentes con vitest, así que se mide por la fuente y las capturas)
- **C23** · Dado la operación con `status: "generada"`, rol de edición y una plantilla con `send` · Cuando se ve la tarjeta
  «Escritura generada» · Entonces aparece el botón «Enviar a la notaría». El botón no aparece en estos casos:
  - con rol lector;
  - con otro estado;
  - con `motivo` `sin_correo` o `sin_aprobar` en el `GET`.
  · **Verifica:** `rg -n -g '!.fabrica' 'Enviar a la notaría|prepareSend|canEdit' capausuario_nicho_juridico/components/app/enviar-documento.tsx`
  da las tres; `rg -n -g '!.fabrica' 'enviar-documento' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/page.tsx'`
  da al menos 1; una lectura muestra el botón condicionado a `canEdit`, `status === "generada"` y el `motivo`
- **C24** · Dado el botón de C23 · Cuando la persona lo pulsa · Entonces se abre un `AlertDialog`
  (`components/ui/alert-dialog.tsx`) titulado «Enviar a la notaría», con:
  - un `Select` rotulado «Notaría», con cada destinatario como «<nombre> · <correo>»;
  - un `Textarea` rotulado «Texto del correo», con el `texto` del `GET`, editable;
  - «Copia», «Responder a», «Remitente», «Asunto» y «Adjunto» con los valores del `GET`;
  - «Cancelar» y «Enviar». «Enviar» queda deshabilitado sin una notaría elegida o con el texto vacío.

  Con `motivo: "sin_destinatarios"`, en vez del selector aparece «No hay notarías con correo. Agrega una en
  Mantenedores.», con un enlace a `/mantenedores`, y «Enviar» queda deshabilitado.
  · **Verifica:** `rg -n -g '!.fabrica' 'AlertDialog|Select|Textarea|Texto del correo|Responder a|Remitente|Adjunto|No hay notarías con correo|/mantenedores' capausuario_nicho_juridico/components/app/enviar-documento.tsx`
  da los nueve patrones
- **C25** · Dado el diálogo con una notaría elegida · Cuando la persona pulsa «Enviar» · Entonces:
  - mientras el envío está en vuelo, el botón dice «Enviando…» (U+2026) y está deshabilitado, igual que «Cancelar»;
  - si sale bien, el diálogo se cierra, aparece el aviso «Correo enviado a la notaría.» y la página vuelve a leer la
    operación (`api.getJob`);
  - si falla, el botón vuelve a «Enviar» habilitado y el mensaje del servidor (por ejemplo el de C14) se muestra en un
    `Alert` dentro del diálogo, sin texto técnico (`errorMessage`; skill `reglas-proyecto` §Regla D y §Mensajes).
  · **Verifica:** `rg -n -g '!.fabrica' 'Enviando…|Correo enviado a la notaría\.|api\.getJob\(|errorMessage|disabled=' capausuario_nicho_juridico/components/app/enviar-documento.tsx`
  da los cinco patrones, con `disabled=` ligado al estado en vuelo
- **C26** · Dado una operación con `envios` · Cuando se ve la tarjeta · Entonces muestra «Enviada a <destinoNombre> el
  <fecha> por <por>», con el último elemento de `envios`. A 375 px el diálogo y la tarjeta no se desbordan en horizontal:
  botones en `flex-wrap`, y correos y nombres con quiebre de línea.
  · **Verifica:** `rg -n -g '!.fabrica' 'Enviada a|envios' capausuario_nicho_juridico/components/app/enviar-documento.tsx`
  da los dos; `git diff origin/dev...HEAD -- capausuario_nicho_juridico/components/app/enviar-documento.tsx ':(exclude).fabrica'`
  no trae líneas que calcen con `w-\[\d+px\]|min-w-\[\d+px\]|(bg|text|border)-(red|green|blue|yellow|gray|slate)-\d`;
  el ancho se mira en las capturas del PR a 375 px

**Camino de error:** C10–C14 cubren el 403, 404, 409, 400 y 502 con sus textos, sin escribir y sin enviar. En pantalla
está el `Alert` del diálogo (C25). **Regla D:** «Enviando…» con «Enviar» y «Cancelar» deshabilitados. Lo irreversible
pide confirmación en el diálogo (ADR-010).

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** un correo real con la escritura (datos personales de compradores) a un tercero no se
  deshace. Por eso el envío exige:
  - el `POST` explícito tras el diálogo;
  - rol editor o admin y cuenta activa;
  - la escritura en `generada` (RN-11);
  - un destinatario que sale del mantenedor de la empresa, nunca de la petición;
  - que nunca se reintente solo.

  En la base solo escribe un `patchJob`, después de un envío que salió: `envios` y un evento en `audit`. No escribe en el
  orquestador. Si el `patchJob` fallara tras un envío que salió, el correo queda sin registro y la persona recibe el 500
  genérico. Es el mismo orden que RF-70 y se cuenta como riesgo conocido. La anonimización de RF-75 descarta `envios` sola,
  porque arma el trabajo con una lista cerrada de campos (`retencion.ts:55-89`). Las pruebas usan un correo doble y
  `fetch` simulado, nunca Brevo real ni la base de producción. El trabajo de muestra (RF-32) también se puede enviar,
  porque sus datos son ficticios.
- **Seguridad:**
  - rol antes de buscar el trabajo (RO-118), y lo ajeno responde 404;
  - un `destinoId` de otra empresa responde 400 sin revelar si existe (`paraEmpresa`);
  - el 502 no devuelve el mensaje del proveedor, y la consola no imprime direcciones completas ni el adjunto;
  - el cuerpo es JSON con sesión: es un resto conocido de RO-110, que esta tarea no cambia.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/**`, `capabase_core/src/api/**` y
  `capabase_core/src/avisos/**` (`riesgo.reglas_proyecto` de `factory.config.json`: «motor común», «API y permisos»,
  «correos reales a personas»; skill `reglas-proyecto` §Qué mira cada agente). No hay archivo de despliegue ni variable
  nueva. Tocar `correoFromEnv`, `railway.json` o el middleware lo mantendría alto y sería un hallazgo.
- **Decidido por `smorales-ia`** (issue.md §Respuestas; ya no son supuestos):
  - **S1 · Mantenedor Notarías** (Respuesta RF-81 · P1): solo `nombre` y `correo`, los dos obligatorios. Sin semilla:
    no hay notarías de ejemplo y no cambia el conteo de ítems de una empresa nueva (C20).
  - **Formato del adjunto** (Respuesta RF-81 · P2): Word, `.docx`, la salida que la plantilla fija ya guarda
    (`capabase.ts:2727`) (C1, C4, C8, C21).
- **S2 · «Escritura aprobada»** = trabajo en `generada` con al menos una salida de `job.templateId`. Se envía la última
  (`renderOutput` con `latest`). Corregir un dato la devuelve a `pendiente_revision` (`capabase.ts:2273`), así que no se
  envía una versión vieja de datos ya cambiados. Los motivos se evalúan en este orden: `sin_aprobar`, `sin_correo`,
  `sin_destinatarios`.
- **S3 · Vista previa nocturna (RF-80, bloque 4):** si ese bloque guarda su vista previa, no la deja en `outputs` con el
  trabajo en `generada`. Si lo hiciera, este envío podría sacarla de la app contra RN-11. Lo debe comprobar INT-1: un
  trabajo con solo la vista previa nocturna responde `sin_aprobar` y 409.
- **S4 · Texto fijo del jurídico** (la Spec dice «texto fijo editable» sin el texto; issue.md:16):
  «Estimados:\n\nAdjuntamos la escritura de esta operación para su revisión.\n\nSaludos cordiales.». Es formal hacia un
  tercero y sin exclamaciones, y la persona lo edita antes de enviar.
- **S5 · Sobre del correo:** es el de RF-70 (ADR-050): el remitente configurado con el nombre de la empresa (`s.org.name`),
  y copia y «responder a» al correo de quien confirma, para que la notaría conteste a la persona. El asunto es el nombre
  de la salida (`GeneratedOutput.name`, p. ej. «Compraventa <comprador>»), sin cadena ni cabeceras.
- **S6 · Registro:** «con el registro de RF-70» = quién confirmó, cuándo y el texto exacto, más a quién y qué documento.
  Vive en el trabajo (`envios`) porque no es de un cotejo, y suma un evento en `audit` sin texto ni direcciones, como RF-70
  S8. Se permite más de un envío.
- **S7 · Textos nuevos** (la Spec no los fija; tuteo y sin exclamaciones, skill `reglas-proyecto` §Mensajes):
  - errores: «Este documento no se envía desde la app», «Aprueba los datos y genera el documento antes de enviarlo.», «No
    se puede enviar desde la app porque el correo no está configurado. Descarga el documento y envíalo desde tu
    correo.», «Escribe el texto del correo.», «Elige un destinatario de la lista.» y «No pudimos enviar el correo. Vuelve
    a intentar en unos minutos.» (mismo molde que RF-70);
  - pantalla: «Enviar a la notaría», «Notaría», «Texto del correo», «Adjunto», «Enviando…», «Correo enviado a la
    notaría.», «Enviada a … el … por …» y «No hay notarías con correo. Agrega una en Mantenedores.»;
  - bitácora: «documento enviado».

  Los textos con «notaría» viven solo en el nicho.
- **S8 · Rol:** «rol para aprobar» (RN-11) = editor o admin, igual que aprobar (`capabase.ts:2516`) y RF-70 S7. El `GET`
  pide solo sesión, porque muestra el mantenedor que el lector ya ve.
- **S9 · Sin copiar ni abrir el programa de correo:** RF-81 no pide la alternativa sin correo configurado (sí la pide
  RF-70). Sin correo, el botón no aparece y el documento se descarga como hoy.
- **Por confirmar con la cuenta real** (issue.md:16; contraste en el PC del responsable):

  | Dato | Supuesto para construir | Si no se cumple |
  |---|---|---|
  | `POST /v3/smtp/email` acepta `attachment: [{ name, content }]` con `content` en base64 | sí (brevo-correo-entrada.md:41) | ajuste del adaptador; los criterios del motor no cambian |
  | Tope de tamaño del adjunto en Brevo | una escritura en Word pesa bastante menos que el tope | si se pasa, Brevo responde error y la persona ve el 502 de C14 |
  | Acepta un `.docx` como adjunto sin restricción de tipo | sí | se avisa a `smorales-ia`: la Respuesta RF-81 · P2 fija Word, así que cambiar de formato es una decisión suya |

## 7. Preguntas abiertas
Ninguna. Las dos de la spec anterior (P1 campos de Notarías, P2 formato del adjunto) las contestó `smorales-ia` en
issue.md §Respuestas y quedan aplicadas en C1, C4, C8, C20 y C21.

## 8. Fuera de la Spec
- Proponer la notaría desde el dato leído `notario.nombre` o guardarla en la operación.
- Mover la etapa al enviar a la notaría (p. ej. a «en visto bueno»).
- Copiar el texto o abrir el programa de correo cuando no hay correo configurado.
- Seguir la respuesta de la notaría: la app no lee la casilla de nadie (ADR-050).
- La política de privacidad (`capausuario_nicho_juridico/components/app/privacidad.tsx`) no nombra el envío de
  documentos por correo a un tercero que la persona elige; tampoco lo nombra para la respuesta de un cotejo (RF-70). Su
  única mención de terceros (`:57`) es de la lectura asistida, así que no promete algo que este envío contradiga. Sumar
  una frase queda para `smorales-ia`; no entra al alcance.

---

<!-- 01-spec-RF-82.md -->
# Spec · tarea 67 · RF-82 · Correcciones que se repiten

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #67 · **Bloque:** 5 de 8 (con RF-81)

## 1. Objetivo
Cuando una misma persona corrige tres veces, en la revisión de datos, el mismo valor leído de un campo por el mismo valor
nuevo, la app le propone guardarlo como equivalencia de la empresa. Si la acepta, las lecturas futuras de la empresa
aplican ese reemplazo con origen «equivalencia», que se ve en la revisión y se puede corregir. En Configuración, el editor
o el admin ve las equivalencias guardadas y puede quitar una. El núcleo lo resuelve de forma genérica: excluye por tipo
RUT, montos, fechas, números y porcentajes, y el pack nombra los demás campos excluidos (nombres, deslindes,
superficies e identificadores). El nicho jurídico declara su lista y muestra la propuesta, el origen y la lista guardada.

## 2. Contexto (fuentes)
- Spec §1.15 · RF-82 (requisito completo). Spec §1.14 · RF-75 (retención de la empresa: plazo, indefinida o anonimizar).
  Spec §1.13 · RN-12 (solo datos ficticios en las pruebas). Spec §1.1 · RF-13 (cuenta suspendida, solo lectura) y RF-01
  (acceso filtrado por empresa). Spec §1.13 · RF-65 (origen y confianza por dato: la equivalencia conserva la cita del
  dato leído). Sin ⚠ en el mapa para RF-82 (`docs/brain/spec-mapa.md:135`; recepción, «Sin ⚠»).
- **Respuestas de `smorales-ia`** (issue.md §Respuestas, líneas 32-34), que mandan sobre la spec anterior:
  - RF-82 · P1: «sí. Se excluyen también números, porcentajes e identificadores (plazo, tasa, rol de avalúo, número de
    operación y similares).» El núcleo suma `number` y `percent` a los tipos excluidos, y el pack jurídico suma sus
    identificadores a `equivalences.exclude` (C3, C15, C16; S3).
  - RF-82 · P2: «sí, mínima: una lista en Configuración con el dato, el valor leído y el valor nuevo de cada equivalencia
    aceptada, y el botón «Quitar» con confirmación, para editor o admin. Quitarla no cambia las operaciones ya leídas. Sin
    edición: para cambiarla se quita y se acepta otra.» Fija los textos «Equivalencias guardadas», «No hay equivalencias
    guardadas.», «Quitar», «Quitando…» y «Se dejará de aplicar en las próximas lecturas.» (C12, C22-C24, C26-C28; S5,
    S11).
  - RF-82 · P3: «las aceptadas se conservan hasta que alguien las quite o se dé de baja la empresa. Las que están
    contando, propuestas o descartadas se borran al vencer el plazo de retención de la empresa.» (C13, C25; S12).
  - Las demás respuestas del issue no tocan RF-82.
- ADR-045 (núcleo sin términos del rubro) · ADR-010 (nada se aprueba sin una persona: la equivalencia no confirma ni
  aprueba nada; lo que no se deshace pide confirmación: «Quitar»).
- RO-106 (los tres almacenes cumplen el mismo contrato) · RO-118 (fila en `RUTAS`, caso de aislamiento, rol antes de
  buscar o escribir) · RO-110 (cuerpo JSON con sesión: resto conocido de `body()`) · RO-99 (las pruebas que fijan rutas o
  listas van en §4).
- Skills de proyecto: `reglas-proyecto` §Mensajes, §Regla D y riesgo alto de `src/engine/**` y `src/api/**`; `stack-app`
  (primitivas existentes, variables de tema, 375 px, diálogos con título); `plataforma-datos` (no hay tabla de auditoría
  propia: el rastro es `org_audit`).
- Issue #67, Notas (issue.md:16): «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito en la spec»,
  «Sin dependencias nuevas», «Lo genérico va en el núcleo sin términos del rubro (ADR-045)».
- **Specs hermanas:**
  - `01-spec-RF-81.md` (mismo bloque) toca `types.ts`, `capabase.ts`, `handler.ts`, `rutas.ts`, `client.ts`,
    `CONTRATO-UI.md` y `solo-lectura.test.ts`. Su C19 cuenta «1 más que el que dejen los bloques 1 a 4 y RF-82»; esta
    spec suma 3 (C12). Su §2 ya prevé las rutas de «Quitar» (`01-spec-RF-81.md:22-23`).
  - `01-spec-RF-80.md` toca la página de revisión (vista previa nocturna); esta spec solo monta un bloque en ella.
  - `01-spec-INT-1.md` usa de esta spec C1, C4, C5, C11-C14 y C16-C19: esos números conservan su sentido. Su C15 fija
    14 rutas y su §2 un total de 42 mutaciones: con esta spec son 16 rutas y 43 (ver §6, «Efecto en INT-1»).
  - Grep `→ #67` en `.fabrica/tareas/` (26-dic-2026): solo los de `01-spec-RF-79.md` y `01-spec-RF-80.md`, ninguno
    para RF-82.
- **Premisa medida (FA-48, 25 y 26-dic-2026):** no existe nada de RF-82.
  - Tipos de campo: `text`, `longtext`, `number`, `money`, `percent`, `date`, `rut`, `email`, `enum` y `boolean`
    (`capabase_core/src/types.ts:12-22`). Orígenes: `FieldOrigin = "ai" | "heuristic" | "catalog" | "user" | "default"`
    (`types.ts:64`).
  - Una corrección pasa por `reviewFields` (`capabase_core/src/engine/capabase.ts:2239`). Pide cuenta activa y rol
    editor. Al cambiar un valor guarda `history` y deja `origin: "user"` (`:2255`). La respuesta es el `Job`
    (`PATCH jobs/:id/fields`).
  - Toda lectura, la principal y la del cierre, pasa por `extractFields` (`capabase.ts:2116`, `:2391`, cuerpo desde
    `:2150`). `provenance` calcula página y nivel del dato leído (`:2202`).
  - Las colecciones de empresa se abren con `this.store.paraEmpresa(orgId).collection(...)` (`capabase.ts:405-413`) y la
    bitácora se escribe con `logOrg` (`:419-424`). Postgres guarda toda colección en una sola tabla genérica
    (`capabase_core/src/store/postgres-store.ts:75-86`): una colección nueva no cambia los almacenes.
  - `deleteOrg` borra colección por colección (`capabase.ts:3066-3097`). `purgeExpired` recorre las empresas, salta las de
    `retentionDays` 0 y calcula el límite desde `retentionDays` (`capabase.ts:3100-3124`).
  - `rutas.ts` admite `DELETE` (`capabase_core/src/api/rutas.ts:6`, p. ej. `emp("DELETE", "auth/sessions/:id")` en `:67`).
  - `aislamiento.test.ts` lista las colecciones por empresa (`POR_EMPRESA`) y las rutas con sesión (`CON_SESION`); los
    casos se cargan de `test/aislamiento/casos-*.ts`.
  - `solo-lectura.test.ts:227` solo cuenta los grupos `jobs`, `catalogs`, `templates`, `team` e `inbox`, y `:239` fija 38
    mutaciones; un `DELETE` del grupo también cuenta (`:234`).
  - Jurídico: la revisión guarda con `api.reviewFields` (`capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx:148`);
    `OriginBadge` no tiene caso para un origen nuevo (`components/review/field-row.tsx:37-78`). Configuración tiene la
    entrada propia «Documentos» (`app/(app)/configuracion/layout.tsx:5`), cuya página es un `<form>` con una tarjeta
    (`app/(app)/configuracion/documentos/page.tsx:43-108`). `useSession()` da `canEdit` (rol distinto de lector) e
    `isAdmin` (`components/session-provider.tsx:116-117`). El patrón de confirmación es `AlertDialog`
    (`components/app/seguimiento-enlaces.tsx:154-193`, con «Cancelar» de `lib/seguimiento.ts:25`).
  - Identificadores del pack jurídico, todos `text`: `operacion.numero` (`lib/pack.ts:84`), `inmueble.unidad`, `inmueble.rol`,
    `inmueble.estacionamiento` y `inmueble.bodega` (`:116-121`), `credito.tablaDesarrollo` (`:142`), `resolucion.numero`
    (`:147`), las 12 claves `cbr.<inscripción>.<fojas|numero|anio>` (`:189-201`) y `conservador.caratula` y
    `conservador.enlaceSeguimiento` (`:207-208`). `credito.plazo` es `number` (`:135`); `credito.tasa` y `credito.cae`,
    `percent` (`:136-137`). `pack.fields` = `[...fields, ...informeFields]` (`:532`).
  - El pack genérico no tiene campos (`capausuario_nicho_generico/lib/pack.ts:22`, `fields: []`).

## 3. Alcance
**SÍ**
- Núcleo, configuración: `Pack.equivalences?` = `{ exclude: string[] }`. Sin el campo, no se cuenta, no se propone ni se
  aplica nada. Con él, un campo es elegible si su tipo no es `rut`, `money`, `date`, `number` ni `percent` y su clave no
  está en `exclude`.
- Núcleo, conteo: en `reviewFields`, un cambio cuenta si:
  - el campo es elegible;
  - el valor anterior es leído (`origin` `ai` o `heuristic`) y no nulo;
  - el valor nuevo no es nulo y es distinto del anterior.

  Cada cambio que cuenta suma el trabajo, sin repetir, al registro de la colección de empresa `equivalencias` con la
  clave persona, campo, valor leído y valor nuevo. Al llegar a 3 trabajos, el registro pasa de `contando` a `propuesta`.
  La respuesta de `PATCH jobs/:id/fields` no cambia.
- Núcleo, propuestas:
  - `GET equivalences` (solo sesión) devuelve `{ proposals }` con las de la persona de la sesión en `propuesta`, cuyo
    campo sigue elegible y sin una `aceptada` igual (S6);
  - `POST equivalences/:id/accept` y `POST equivalences/:id/dismiss` piden cuenta activa y rol editor antes de buscar.
    Dejan el registro en `aceptada` o `descartada` y escriben una línea en la bitácora de la empresa, sin valores.
- Núcleo, aplicación: en `extractFields`, un dato leído no nulo de un campo elegible, igual al valor leído de una
  equivalencia `aceptada` de la empresa para ese campo, toma el valor nuevo con `origin: "equivalence"` y
  `equivalence: { id, from }`. Conserva la cita, el archivo, la página y el nivel de la lectura. Una corrección de la
  persona sigue prevaleciendo.
- Núcleo, equivalencias guardadas (Respuesta P2):
  - `GET equivalences/accepted` (solo sesión) devuelve `{ equivalences }` con todas las `aceptada` de la empresa, cada
    una `{ id, field, label, from, to }`;
  - `DELETE equivalences/:id` pide cuenta activa y rol editor antes de buscar. Borra el registro `aceptada` de la empresa
    (lo haya aceptado quien sea) y escribe una línea en la bitácora, sin valores. No toca los trabajos ya leídos.
- Núcleo, retención (Respuesta P3): `purgeExpired` borra los registros de `equivalencias` en `contando`, `propuesta` o
  `descartada` cuyo `updatedAt` es anterior al límite de retención de la empresa. Las `aceptada` se quedan. Con
  retención indefinida (`retentionDays` 0) no se borra ninguno.
- Núcleo, errores: 403, 404 y 409, con sus textos (C10, C24). Ninguno escribe.
- Núcleo, baja de la empresa: `deleteOrg` borra también sus `equivalencias`.
- SDK: `api.equivalenceProposals()`, `api.acceptEquivalence(id)`, `api.dismissEquivalence(id)`,
  `api.savedEquivalences()` y `api.removeEquivalence(id)`. `capabase_core/docs/CONTRATO-UI.md` suma las cinco filas.
- Pack jurídico: `equivalences.exclude` con los nombres, los deslindes, las superficies y los identificadores (S3).
- Revisión de datos (jurídico):
  - el bloque «Correcciones que se repiten» muestra las propuestas, con «Guardar equivalencia» y «Descartar» (Regla D);
  - un dato con origen equivalencia muestra la insignia «Equivalencia de la empresa» y el valor que se leyó.
- Configuración › Documentos (jurídico): el bloque «Equivalencias guardadas» lista el dato, el valor leído y el valor
  nuevo de cada una, con «Quitar» y confirmación para editor o admin (Regla D).
- Rutas en `RUTAS` con sesión, su caso de aislamiento y la tabla de solo lectura (RO-118, RO-99).

**NO**
- Editar una equivalencia guardada: para cambiarla se quita y se acepta otra (Respuesta P2).
- Volver a leer o cambiar los trabajos ya leídos al aceptar o al quitar una equivalencia (Respuesta P2: «Quitarla no
  cambia las operaciones ya leídas»).
- Sumar las equivalencias a `GET org/export` o cambiar los textos de Privacidad o de la política de privacidad.
- Comparar valores parecidos (mayúsculas, tildes, espacios): solo valores canónicos iguales (S2).
- Contar correcciones de valores que vienen de un mantenedor, de un valor por defecto, de otra corrección o de una
  equivalencia (S2).
- Cambiar la respuesta de `PATCH jobs/:id/fields`, el reporte mensual de correcciones (`MonthlyReport.corrections`,
  RF-74, en `dev`), las reglas de confirmación y aprobación, o la purga de trabajos y de `org_audit` de `purgeExpired`.
- La lectura nocturna (RF-80, bloque 4 de esta tanda · Spec §1.15) y la cola (RF-79, bloque 1 de esta tanda · Spec §1.15):
  aquí solo se toca `extractFields`, por donde pasan las dos.
- Tocar el nicho genérico o las pantallas comunes de `capa_estructura_sass/`: el pack genérico no tiene campos ni
  declara `equivalences`.
- Dependencias nuevas, cambios a los almacenes (`store/**`) o refactorizar `capabase.ts`, la pantalla de revisión o la
  página de Documentos.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `FieldOrigin` suma `"equivalence"`; `FieldState.equivalence?`; `Pack.equivalences?`; `FieldEquivalence` (registro), `EquivalenceProposal` y `SavedEquivalence` |
| `capabase_core/src/engine/equivalencias.ts` | crear | funciones puras: umbral 3, tipos excluidos, campo elegible, id del registro, cambio que cuenta, aplicación a un estado y registro vencido por retención (sin términos del rubro) |
| `capabase_core/src/engine/capabase.ts` | modificar | conteo en `reviewFields`; aplicación en `extractFields`; `equivalenceProposals`, `acceptEquivalence`, `dismissEquivalence`, `savedEquivalences` y `removeEquivalence`; borrado en `deleteOrg`; vencimiento en `purgeExpired` |
| `capabase_core/src/api/handler.ts` | modificar | `GET equivalences`, `POST equivalences/:id/accept`, `POST equivalences/:id/dismiss`, `GET equivalences/accepted` y `DELETE equivalences/:id` |
| `capabase_core/src/api/rutas.ts` | modificar | las cinco filas `emp(...)` |
| `capabase_core/src/client.ts` | modificar | `api.equivalenceProposals`, `api.acceptEquivalence`, `api.dismissEquivalence`, `api.savedEquivalences` y `api.removeEquivalence` |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | las cinco filas de las rutas nuevas |
| `capabase_core/test/equivalencias.test.ts` | crear | C1–C10, C13, C14 y C22–C25 |
| `capabase_core/test/aislamiento/casos-equivalencias.ts` | crear | casos `propio` de los dos `GET`, casos `ajeno` de las tres rutas de escritura, `sembrar` y `fotoA` (C11) |
| `capabase_core/test/aislamiento.test.ts` | modificar | `POR_EMPRESA` suma `equivalencias` y `CON_SESION` suma las cinco rutas (C11, RO-99) |
| `capabase_core/test/solo-lectura.test.ts` | modificar | `GRUPOS` suma `equivalences`; la tabla y el conteo suman las tres rutas de escritura (C12) |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `equivalences: { exclude: [...] }` (C15) |
| `capausuario_nicho_juridico/tests/equivalencias.test.ts` | crear | C15 y C16 |
| `capausuario_nicho_juridico/components/review/field-row.tsx` | modificar | caso `"equivalence"` de `OriginBadge` y la línea del valor leído (C17) |
| `capausuario_nicho_juridico/components/review/equivalence-proposals.tsx` | crear | bloque de propuestas con sus botones (C18–C20) |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx` | modificar | monta `equivalence-proposals.tsx` y lo vuelve a leer tras guardar una corrección (C18) |
| `capausuario_nicho_juridico/components/app/equivalencias-guardadas.tsx` | crear | bloque «Equivalencias guardadas» con «Quitar» y su diálogo (C26–C28) |
| `capausuario_nicho_juridico/app/(app)/configuracion/documentos/page.tsx` | modificar | monta `equivalencias-guardadas.tsx` debajo de la tarjeta de preferencias, fuera del `<form>` (C28) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 67`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de todos los casos del núcleo**, inventados (RN-12):
- Empresa «Estudio Prueba», con:
  - la editora `editora@prueba.test` (rol editor);
  - el editor `editor2@prueba.test` (rol editor);
  - la admin `admin@prueba.test`;
  - el lector `lector@prueba.test`.
- El pack de prueba tiene estos campos, todos con alias para el lector local, y la plantilla fija `doc` con revisión
  obligatoria que los lee:
  - `cliente.profesion` («Profesión», `text`, alias «Profesión»);
  - `cliente.nombre` («Nombre», `text`, alias «Nombre»);
  - `cliente.folio` («Folio», `text`, alias «Folio»);
  - `cliente.rut` («RUT», `rut`, alias «RUT»);
  - `precio` («Precio», `money`, alias «Precio»);
  - `fecha` («Fecha», `date`, alias «Fecha»);
  - `plazo` («Plazo», `number`, alias «Plazo»);
  - `tasa` («Tasa», `percent`, alias «Tasa»).

  El pack declara `equivalences: { exclude: ["cliente.nombre", "cliente.folio"] }`.
- «Un trabajo leído» es un trabajo nuevo de `doc` con el archivo `ficha.txt`, con las líneas «Profesión: ING
  COMERCIAL», «Nombre: Persona Inventada», «Folio: F-100», «RUT: 11.111.111-1», «Precio: 2400», «Fecha: 01-02-2026»,
  «Plazo: 240» y «Tasa: 4.5». Se procesa con el lector local (sin IA configurada) y queda en `pendiente_revision`, con
  `cliente.profesion` = «ING COMERCIAL» y `origin: "heuristic"`.
- «Corregir» es `reviewFields(<sesión>, <trabajo>, { "cliente.profesion": { value: "Ingeniero comercial" } })`.

**Del cambio**

*Conteo y propuesta*
- **C1** · Dado tres trabajos leídos · Cuando la editora corrige en el primero, en el segundo y en el tercero ·
  Entonces:
  - tras la primera y la segunda corrección, `GET equivalences` con su sesión responde 200 con `{ proposals: [] }`;
  - tras la tercera, responde 200 con `{ proposals: [{ id, field: "cliente.profesion", label: "Profesión", from: "ING
    COMERCIAL", to: "Ingeniero comercial" }] }`;
  - la colección de empresa `equivalencias` tiene un solo registro, con `status: "propuesta"`, el `userId` de la editora
    y `jobIds` = los ids de los tres trabajos en orden de corrección.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C1 · tres correcciones iguales proponen la equivalencia»
- **C2** · Dado tres trabajos leídos · Cuando se corrige en cada uno, con una variante por caso:
  - (a) la editora corrige en el primero y el segundo, y `editor2` en el tercero;
  - (b) la tercera corrección de la editora pone «Ing. comercial»;
  - (c) en el tercero, la editora primero pone «Contador» y luego «Ingeniero comercial»;
  - (d) en el tercero, el archivo no trae «Profesión:» (valor leído nulo) y la editora escribe «Ingeniero comercial».

  · Entonces `GET equivalences` de la editora y de `editor2` responde `{ proposals: [] }` en los cuatro casos, y ningún
  registro de `equivalencias` queda en `propuesta`.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C2 · solo cuenta la misma persona, desde el valor leído y hacia el mismo valor nuevo»
- **C3** · Dado tres trabajos leídos, en los que la prueba comprueba primero que `cliente.nombre`, `cliente.folio`,
  `cliente.rut`, `precio`, `fecha`, `plazo` y `tasa` quedaron con valor no nulo y `origin: "heuristic"` · Cuando la
  editora corrige en cada uno `cliente.rut` a «22.222.222-2», `precio` a «2500», `fecha` a «2026-03-01», `plazo` a «300»,
  `tasa` a «5.1», `cliente.nombre` a «Otra Persona» y `cliente.folio` a «F-200» · Entonces `equivalencias` no tiene
  ningún registro con esos campos y `GET equivalences` responde `{ proposals: [] }`. Con un pack igual pero sin
  `equivalences`, tres correcciones de `cliente.profesion` no dejan ningún registro en `equivalencias`.
  · **Respuesta:** issue.md §Respuestas RF-82 · P1 (números y porcentajes por tipo; identificadores por la lista del pack)
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C3 · RUT, montos, fechas, números, porcentajes y campos excluidos nunca cuentan»

*Aceptar y aplicar*
- **C4** · Dado la propuesta de C1 · Cuando la editora llama a `POST equivalences/<id>/accept` · Entonces:
  - responde 200 con `{ id: <id>, status: "aceptada" }`;
  - el registro queda con `status: "aceptada"`, `decidedBy: "editora@prueba.test"` y `decidedAt` (instante ISO);
  - la bitácora de la empresa (`org_audit`) suma `{ by: "editora@prueba.test", action: "equivalencia guardada",
    detail: "Profesión" }`, sin «ING COMERCIAL» ni «Ingeniero comercial»;
  - `GET equivalences` responde `{ proposals: [] }`.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C4 · aceptar guarda la equivalencia de la empresa»
- **C5** · Dado la equivalencia aceptada de C4 · Cuando se lee un trabajo nuevo · Entonces `fields["cliente.profesion"]`
  queda así:
  - `value: "Ingeniero comercial"`, `origin: "equivalence"` y `equivalence: { id: <id>, from: "ING COMERCIAL" }`;
  - `sourceFileId` es el de `ficha.txt` y `quote` contiene «ING COMERCIAL».

  Además:
  - un trabajo leído con «Profesión: CONTADOR» queda con `value: "CONTADOR"` y `origin: "heuristic"`;
  - el trabajo leído antes de aceptar conserva su valor hasta que se vuelve a procesar;
  - al volver a procesarlo, toma la equivalencia, salvo si su `cliente.profesion` ya tenía `origin: "user"`, que se
    conserva.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C5 · las lecturas futuras aplican la equivalencia con su origen»
- **C6** · Dado un trabajo con el dato de C5 · Cuando la editora corrige `cliente.profesion` a «Ingeniera comercial» ·
  Entonces el dato queda con `origin: "user"` y `history` suma `{ from: "Ingeniero comercial", to: "Ingeniera
  comercial" }`. Esa corrección no crea ni suma ningún registro en `equivalencias`, porque el valor anterior no es leído.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C6 · el dato con equivalencia se corrige como cualquier otro»
- **C7** · Dado la equivalencia aceptada de C4 · Cuando un dato aplicado queda dudoso según la regla de hoy (confianza bajo
  0,7 o nivel «bajo») · Entonces `requiresConfirmation` es `true` y `confirmed` es `false`. La equivalencia no confirma
  ni aprueba nada (ADR-010).
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C7 · la equivalencia no confirma el dato»

*Descartar y reemplazar*
- **C8** · Dado la propuesta de C1 · Cuando la editora llama a `POST equivalences/<id>/dismiss` · Entonces:
  - responde 200 con `{ id: <id>, status: "descartada" }`;
  - `org_audit` suma `{ action: "equivalencia descartada", detail: "Profesión" }`;
  - `GET equivalences` responde `{ proposals: [] }`;
  - un trabajo leído después conserva «ING COMERCIAL» con `origin: "heuristic"`.

  Tres correcciones más iguales de la editora en trabajos nuevos no vuelven a proponerla: el registro sigue en
  `descartada`.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C8 · una propuesta descartada no vuelve»
- **C9** · Dado la equivalencia aceptada de C4 y una propuesta de `editor2` de «ING COMERCIAL» a «Ingeniera comercial»
  en `cliente.profesion` · Cuando `editor2` la acepta · Entonces su registro queda `aceptada`, el de C4 queda `descartada`,
  y el siguiente trabajo leído toma «Ingeniera comercial». Además, una propuesta de `editor2` igual a la aceptada de C4
  (mismo campo, valor leído y valor nuevo) no aparece en su `GET equivalences`.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C9 · una sola equivalencia aceptada por campo y valor leído»

*Errores de propuestas* (en todos: los registros de `equivalencias` y `org_audit` quedan iguales a los de antes)
- **C10** · Dado la propuesta de C1 · Cuando se llama a `POST equivalences/<id>/accept`:
  - (a) con el lector;
  - (b) con `editor2`, de la misma empresa, sobre la propuesta de la editora;
  - (c) con la editora, con `eqv_inventada`;
  - (d) con la editora, sobre la misma propuesta ya aceptada o ya descartada.

  · Entonces:
  - (a) responde 403 con `{ error: "Tu rol no permite esta acción" }`;
  - (b) y (c) responden 404 con `{ error: "No encontramos lo que buscas" }`;
  - (d) responde 409 con `{ error: "Esta propuesta ya se respondió." }`.

  `POST equivalences/<id>/dismiss` responde igual en los cuatro casos. El lector recibe 200 con `{ proposals: [] }` en
  `GET equivalences`.
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C10 · rol, propuesta ajena, inexistente o ya respondida»

*Rutas, solo lectura, baja y rubro*
- **C11** · Dado `RUTAS` y la matriz de aislamiento · Cuando corre `capabase_core/test/aislamiento.test.ts` · Entonces:
  - `GET equivalences`, `POST equivalences/:id/accept`, `POST equivalences/:id/dismiss`, `GET equivalences/accepted` y
    `DELETE equivalences/:id` están en `RUTAS` y en `CON_SESION` con `sesion: true`;
  - `capabase_core/test/aislamiento/casos-equivalencias.ts` trae un caso `propio` de lectura para cada `GET` y un caso
    `ajeno` para cada una de las tres rutas de escritura;
  - con la sesión de la empresa B, los dos `POST` sobre la propuesta sembrada de A y el `DELETE` sobre la equivalencia
    aceptada sembrada de A responden 404, y la foto de A (con sus `equivalencias`) no cambia;
  - `GET equivalences/accepted` con la sesión de B no trae la equivalencia de A;
  - `POR_EMPRESA` incluye `equivalencias`.
  · **Verifica:** `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` en verde
- **C12** · Dado una cuenta suspendida · Cuando corre la prueba de solo lectura · Entonces la lista de mutaciones llamadas
  incluye `POST equivalences/:id/accept`, `POST equivalences/:id/dismiss` y `DELETE equivalences/:id`, con id
  `eqv_inventada`. Las tres responden 402 con el cuerpo de las demás mutaciones y no escriben. El conteo es 3 más que el
  que dejen los bloques 1 a 4 y RF-81 (hoy 38).
  · **Respuesta:** issue.md §Respuestas RF-82 · P2 (la ruta de «Quitar» es una mutación más)
  · **Verifica:** `pnpm --filter @capabase/core exec vitest run test/solo-lectura.test.ts` en verde, con `equivalences`
  en `GRUPOS` y las tres rutas en su tabla
- **C13** · Dado dos empresas, cada una con un registro `aceptada` y uno `propuesta` en `equivalencias` · Cuando la admin
  de la primera da de baja su empresa (`deleteOrg`) · Entonces `equivalencias` ya no tiene registros de la primera y
  conserva los dos de la segunda.
  · **Respuesta:** issue.md §Respuestas RF-82 · P3 («o se dé de baja la empresa»)
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C13 · la baja de la empresa borra sus equivalencias»
- **C14** · Dado el módulo nuevo del núcleo · Cuando la prueba lee la fuente de `capabase_core/src/engine/equivalencias.ts`
  y busca `/notar|escritura|mutuari|conservador|abogad|comprador|deslinde|superficie|profesi|avalu|avalú/i` · Entonces no
  hay coincidencias (ADR-045).
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C14 · sin términos del rubro en lo común», y
  `rg -n -i -g '!.fabrica' 'notar|escritura|mutuari|conservador|abogad|comprador|deslinde|superficie|profesi|avalu|avalú' capabase_core/src/engine/equivalencias.ts`
  sin salida

*Pack jurídico*
- **C15** · Dado el pack jurídico · Cuando la prueba lo lee · Entonces `equivalences.exclude`, ordenado, es igual a la
  lista ordenada de S3. Además:
  - cada clave de la lista existe en `pack.fields`;
  - `comprador.profesion`, `comprador2.profesion` y `fiador.profesion` no están en la lista, y su tipo no es `rut`,
    `money`, `date`, `number` ni `percent`;
  - `credito.plazo` tiene tipo `number`, y `credito.tasa` y `credito.cae`, tipo `percent` (los excluye el núcleo).
  · **Respuesta:** issue.md §Respuestas RF-82 · P1
  · **Verifica:** `capausuario_nicho_juridico/tests/equivalencias.test.ts` › «C15 · nombres, deslindes, superficies e identificadores excluidos»
- **C16** · Dado la app con el pack jurídico y tres operaciones de escritura leídas con el lector local, cada una con un
  insumo inventado `orden.txt` con las líneas «Profesión: ING. COMERCIAL», «Nombre: Persona Inventada» y «N° Operación:
  OP-1» · Cuando la editora corrige en cada una:
  - `comprador.profesion` a «ingeniero comercial»;
  - `comprador.nombre` a «Persona Corregida»;
  - `operacion.numero` a «OP-2».

  · Entonces:
  - `GET equivalences` trae una sola propuesta, la de `comprador.profesion` con `label` «Profesión u oficio»;
  - tras aceptarla, una cuarta operación leída queda con `comprador.profesion` = «ingeniero comercial» y
    `origin: "equivalence"`, `comprador.nombre` sigue leído («Persona Inventada») y `operacion.numero` sigue leído
    («OP-1»).
  · **Respuesta:** issue.md §Respuestas RF-82 · P1 (número de operación)
  · **Verifica:** `capausuario_nicho_juridico/tests/equivalencias.test.ts` › «C16 · la profesión corregida tres veces se vuelve equivalencia»

*Revisión de datos (jurídico)* (el nicho no monta componentes con vitest: no hay `*.test.tsx` en
`capausuario_nicho_juridico/`; se mide por la fuente y las capturas del PR)
- **C17** · Dado un dato con `origin: "equivalence"` · Cuando se ve su fila en la revisión · Entonces muestra la insignia
  «Equivalencia de la empresa» y la línea «Se leyó «<equivalence.from>» y se aplicó la equivalencia de la empresa.». La
  fila sigue editable con rol de edición y conserva «Ver cita».
  · **Verifica:** `rg -n -g '!.fabrica' 'case "equivalence"|Equivalencia de la empresa|se aplicó la equivalencia de la empresa' capausuario_nicho_juridico/components/review/field-row.tsx`
  da los tres patrones
- **C18** · Dado la revisión de una operación con rol de edición y una propuesta en `GET equivalences` · Cuando se abre la
  página, o se guarda una corrección de valor · Entonces el componente llama a `api.equivalenceProposals()` y muestra el
  bloque «Correcciones que se repiten». Cada propuesta dice:
  - «Corregiste tres veces «<from>» por «<to>» en <label>.»;
  - «Guárdalo como equivalencia de la empresa y se aplicará en las próximas lecturas.»;
  - los botones «Guardar equivalencia» y «Descartar».

  Sin propuestas, con rol lector o si la lectura falla, el bloque no aparece, y nunca dice que no hay propuestas.
  · **Verifica:** `rg -n -g '!.fabrica' 'Correcciones que se repiten|Corregiste tres veces|Guárdalo como equivalencia de la empresa|Guardar equivalencia|Descartar|equivalenceProposals' capausuario_nicho_juridico/components/review/equivalence-proposals.tsx`
  da los seis patrones; `rg -n -g '!.fabrica' 'equivalence-proposals' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/revision/page.tsx'`
  da al menos 1; una lectura muestra que la página lo vuelve a leer tras un `api.reviewFields` con `value` que terminó
  bien
- **C19** · Dado una propuesta a la vista · Cuando la persona pulsa «Guardar equivalencia» o «Descartar» · Entonces:
  - en vuelo, el botón pulsado dice «Guardando…» o «Descartando…» (U+2026), y los dos botones quedan deshabilitados;
  - si sale bien, la propuesta desaparece y aparece el aviso «Equivalencia guardada. Se aplicará en las próximas
    lecturas.» o «Propuesta descartada.»;
  - si falla, los botones vuelven a su texto habilitados y el mensaje del servidor (por ejemplo el 409 de C10) se muestra
    en un `Alert` junto a la propuesta, sin texto técnico (`errorMessage`; skill `reglas-proyecto` §Regla D y
    §Mensajes).
  · **Verifica:** `rg -n -g '!.fabrica' 'Guardando…|Descartando…|Equivalencia guardada\. Se aplicará en las próximas lecturas\.|Propuesta descartada\.|acceptEquivalence|dismissEquivalence|errorMessage|Alert|disabled=' capausuario_nicho_juridico/components/review/equivalence-proposals.tsx`
  da los nueve patrones, con `disabled=` ligado al estado en vuelo
- **C20** · Dado el bloque de C18 a 375 px · Cuando se mira · Entonces no se desborda en horizontal: botones en
  `flex-wrap` y valores con quiebre de línea (`break-words`). Usa solo las primitivas de `components/ui/` y los colores
  del tema.
  · **Verifica:** `rg -n -g '!.fabrica' 'flex-wrap|break-words' capausuario_nicho_juridico/components/review/equivalence-proposals.tsx`
  da los dos; `git diff origin/dev...HEAD -- capausuario_nicho_juridico/components/review/equivalence-proposals.tsx capausuario_nicho_juridico/components/review/field-row.tsx ':(exclude).fabrica'`
  no trae líneas agregadas que calcen con `w-\[\d+px\]|min-w-\[\d+px\]|(bg|text|border)-(red|green|blue|yellow|gray|slate)-\d`;
  el ancho se mira en las capturas del PR a 375 px

*SDK y contrato*
- **C21** · Dado el SDK y el contrato de la interfaz · Cuando se leen · Entonces `client.ts` define
  `equivalenceProposals`, `acceptEquivalence`, `dismissEquivalence`, `savedEquivalences` y `removeEquivalence`, contra
  `GET /equivalences`, `POST /equivalences/<id>/accept`, `POST /equivalences/<id>/dismiss`, `GET /equivalences/accepted`
  y `DELETE /equivalences/<id>`. `CONTRATO-UI.md` tiene una fila por cada una de las cinco rutas, con su rol.
  · **Verifica:** `rg -n -g '!.fabrica' 'equivalenceProposals|acceptEquivalence|dismissEquivalence|savedEquivalences|removeEquivalence' capabase_core/src/client.ts`
  da los cinco; `rg -n -g '!.fabrica' 'equivalences' capabase_core/docs/CONTRATO-UI.md` da al menos 5 líneas

*Equivalencias guardadas y retención, núcleo* (Respuestas P2 y P3)
- **C22** · Dado la equivalencia aceptada de C4 y una propuesta sin responder de `editor2` · Cuando la admin, la editora,
  `editor2` y el lector llaman cada uno a `GET equivalences/accepted` · Entonces los cuatro reciben 200 con
  `{ equivalences: [{ id: <id de C4>, field: "cliente.profesion", label: "Profesión", from: "ING COMERCIAL", to:
  "Ingeniero comercial" }] }`: la propuesta de `editor2` no aparece. Sin ninguna `aceptada`, responde 200 con
  `{ equivalences: [] }`.
  · **Respuesta:** issue.md §Respuestas RF-82 · P2 («una lista … con el dato, el valor leído y el valor nuevo de cada
  equivalencia aceptada»)
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C22 · la empresa ve sus equivalencias guardadas»
- **C23** · Dado la equivalencia aceptada de C4 (de la editora) y el trabajo T leído después de aceptarla, con
  `cliente.profesion` en `origin: "equivalence"` · Cuando `editor2` llama a `DELETE equivalences/<id>` · Entonces:
  - responde 200 con `{ ok: true }`;
  - `equivalencias` ya no tiene el registro;
  - `org_audit` suma `{ by: "editor2@prueba.test", action: "equivalencia quitada", detail: "Profesión" }`, sin «ING
    COMERCIAL» ni «Ingeniero comercial»;
  - `GET equivalences/accepted` responde `{ equivalences: [] }`;
  - T conserva `value: "Ingeniero comercial"`, `origin: "equivalence"` y su `equivalence`, igual que antes;
  - un trabajo leído después queda con «ING COMERCIAL» y `origin: "heuristic"`.
  · **Respuesta:** issue.md §Respuestas RF-82 · P2 («Quitarla no cambia las operaciones ya leídas»)
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C23 · quitar una equivalencia la deja de aplicar sin tocar lo leído»
- **C24** · Dado la equivalencia aceptada de C4 y la propuesta sin responder de `editor2` · Cuando se llama a
  `DELETE equivalences/<id>`:
  - (a) con el lector, sobre la aceptada;
  - (b) con la editora, con `eqv_inventada`;
  - (c) con `editor2`, sobre su propia propuesta (no aceptada);
  - (d) con la editora, sobre la aceptada ya quitada.

  · Entonces (a) responde 403 con `{ error: "Tu rol no permite esta acción" }`, y (b), (c) y (d) responden 404 con
  `{ error: "No encontramos lo que buscas" }`. En los cuatro, `equivalencias` y `org_audit` quedan iguales a los de antes.
  · **Respuesta:** issue.md §Respuestas RF-82 · P2 («para editor o admin»)
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C24 · quitar pide rol de edición y una equivalencia aceptada de la empresa»
- **C25** · Dado «Estudio Prueba» con `retentionDays: 30` y estos registros en `equivalencias`, puestos directo en la
  colección de empresa con su `updatedAt`:
  - uno `contando`, uno `propuesta` y uno `descartada`, con `updatedAt` de hace 31 días;
  - uno `aceptada`, con `updatedAt` de hace 31 días;
  - uno `propuesta`, con `updatedAt` de hace 29 días.

  · Cuando corre `purgeExpired()` · Entonces quedan solo el `aceptada` y el `propuesta` de hace 29 días. Con
  `retentionMode: "anonimizar"` queda lo mismo. Con `retentionDays: 0`, quedan los cinco.
  · **Respuesta:** issue.md §Respuestas RF-82 · P3 («las que están contando, propuestas o descartadas se borran al vencer
  el plazo de retención de la empresa»)
  · **Verifica:** `capabase_core/test/equivalencias.test.ts` › «C25 · la retención borra lo no aceptado y conserva las aceptadas»

*Configuración › Documentos (jurídico)* (se mide por la fuente y las capturas del PR, como C17-C20)
- **C26** · Dado Configuración › Documentos con la sesión de cualquier rol · Cuando la página carga · Entonces el
  componente llama a `api.savedEquivalences()` y muestra el bloque con el título «Equivalencias guardadas». Cada
  equivalencia muestra los rótulos «Dato», «Valor leído» y «Valor nuevo» con su `label`, su `from` y su `to`. Sin
  equivalencias, dice «No hay equivalencias guardadas.». Si la lectura falla, muestra un `Alert` con `errorMessage` y no
  dice «No hay equivalencias guardadas.» (skill `reglas-proyecto` §Mensajes); mientras carga, no muestra ninguno de los
  dos.
  · **Respuesta:** issue.md §Respuestas RF-82 · P2 (textos «Equivalencias guardadas» y «No hay equivalencias guardadas.»;
  «el dato, el valor leído y el valor nuevo»)
  · **Verifica:** `rg -n -g '!.fabrica' 'Equivalencias guardadas|No hay equivalencias guardadas\.|Valor leído|Valor nuevo|savedEquivalences|errorMessage|Alert' capausuario_nicho_juridico/components/app/equivalencias-guardadas.tsx`
  da los siete patrones; una lectura muestra que el texto vacío solo sale tras una lectura que terminó bien con lista vacía
- **C27** · Dado una equivalencia en la lista · Cuando una persona con rol de edición (`canEdit`) pulsa «Quitar» ·
  Entonces se abre un `AlertDialog` con el título «Quitar», la descripción «Se dejará de aplicar en las próximas
  lecturas.» y los botones «Cancelar» y «Quitar». Al confirmar:
  - en vuelo, el botón de confirmar dice «Quitando…» (U+2026) y los dos botones del diálogo quedan deshabilitados;
  - si sale bien (`api.removeEquivalence`), el diálogo se cierra y la equivalencia sale de la lista;
  - si falla, el botón vuelve a «Quitar» habilitado y el mensaje del servidor (por ejemplo el 404 de C24) se muestra en
    un `Alert` dentro del diálogo, con `errorMessage`.

  Con rol lector, la lista se ve y no hay botón «Quitar».
  · **Respuesta:** issue.md §Respuestas RF-82 · P2 («el botón «Quitar» con confirmación, para editor o admin»; textos
  «Quitar», «Quitando…» y «Se dejará de aplicar en las próximas lecturas.»)
  · **Verifica:** `rg -n -g '!.fabrica' 'AlertDialog|Quitar|Quitando…|Se dejará de aplicar en las próximas lecturas\.|Cancelar|removeEquivalence|canEdit|disabled=' capausuario_nicho_juridico/components/app/equivalencias-guardadas.tsx`
  da los ocho patrones, con `disabled=` ligado al estado en vuelo
- **C28** · Dado la página `configuracion/documentos` y el bloque de C26 a 375 px · Cuando se lee la página y se mira el
  bloque · Entonces la página importa y monta `equivalencias-guardadas` fuera del `<form>` de preferencias (un botón del
  bloque no envía el formulario), y el bloque no se desborda en horizontal: cada equivalencia apilada, valores con
  `break-words` y botones con `flex-wrap`. Solo primitivas de `components/ui/` y colores del tema.
  · **Verifica:** `rg -n -g '!.fabrica' 'equivalencias-guardadas' 'capausuario_nicho_juridico/app/(app)/configuracion/documentos/page.tsx'`
  da al menos 1 y una lectura muestra el bloque después del cierre `</form>`; `rg -n -g '!.fabrica' 'flex-wrap|break-words' capausuario_nicho_juridico/components/app/equivalencias-guardadas.tsx`
  da los dos; `git diff origin/dev...HEAD -- capausuario_nicho_juridico/components/app/equivalencias-guardadas.tsx 'capausuario_nicho_juridico/app/(app)/configuracion/documentos/page.tsx' ':(exclude).fabrica'`
  no trae líneas agregadas que calcen con `w-\[\d+px\]|min-w-\[\d+px\]|(bg|text|border)-(red|green|blue|yellow|gray|slate)-\d`;
  el ancho se mira en las capturas del PR a 375 px

**Camino de error:** C10 cubre el 403, el 404 y el 409 de las propuestas, y C24 el 403 y el 404 de «Quitar», sin
escribir. C12 cubre el 402 con la cuenta suspendida. En pantalla están el `Alert` de la propuesta (C19), el del diálogo
de «Quitar» (C27) y el de la lista (C26); una lectura fallida no inventa un resumen (C18, C26). **Regla D:**
«Guardando…», «Descartando…» y «Quitando…», con los botones deshabilitados en vuelo. «Quitar» pide confirmación antes
(ADR-010). Aceptar no envía ni aprueba nada, y el dato aplicado queda visible y corregible (C5–C7): no pide un diálogo
aparte.

## 6. Riesgos y supuestos
- **Riesgo de datos:**
  - Escribe en la base:
    - un registro de `equivalencias` por cada corrección que cuenta (alta o suma de un trabajo);
    - el cambio de estado al aceptar o descartar, con su línea en `org_audit`;
    - el borrado de un registro al quitarlo, con su línea en `org_audit` (irreversible: la confirmación lo acota);
    - el borrado de los registros no aceptados vencidos en `purgeExpired` (irreversible);
    - el valor aplicado en los datos del trabajo al leer.

    No escribe en el orquestador ni envía nada.
  - Una equivalencia aceptada cambia los valores de las lecturas futuras de toda la empresa. Lo acotan cinco cosas:
    - el origen y el valor leído quedan a la vista (C17);
    - el dato se corrige como cualquier otro (C6);
    - las reglas de confirmación no cambian (C7);
    - se puede quitar desde Configuración (C23, C27);
    - nada se genera sin la aprobación de RN-11.
  - Un registro guarda el valor leído y el valor nuevo, por ejemplo un domicilio, porque la Spec no lo excluye. Nunca
    guarda nombres, RUT, montos, fechas, números, porcentajes, deslindes, superficies ni identificadores, por tipo o por
    la lista del pack. Los no aceptados vencen con la retención de la empresa (C25); los aceptados viven hasta que se
    quitan (C23) o hasta la baja de la empresa (C13).
  - Dos correcciones simultáneas de la misma clave pueden leer el registro a la vez. El id del registro sale de la clave
    (empresa, persona, campo, valor leído y valor nuevo), así que las dos apuntan al mismo registro. Es un riesgo
    conocido y menor: a lo más se pierde una suma y la propuesta llega una corrección más tarde.
  - La purga borra uno por uno con `remove`: un error en un registro se registra con `console.error` y la purga sigue,
    como con los trabajos (`capabase.ts:3118-3121`).
  - Las pruebas usan almacenes de prueba, datos inventados y el lector local, nunca la base de producción.
- **Seguridad:**
  - rol antes de buscar el registro (RO-118);
  - lo de otra empresa, y en las propuestas lo de otra persona de la misma empresa, responde 404 sin revelar si existe
    (`paraEmpresa`);
  - la bitácora y los errores no llevan valores;
  - el cuerpo de los `POST` y del `DELETE` es vacío.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/**` y `capabase_core/src/api/**` (skill
  `reglas-proyecto` §Qué mira cada agente; `riesgo.reglas_proyecto` de `factory.config.json`). No hay archivo de
  despliegue ni variable nueva. Tocar `store/**`, `railway.json` o el middleware lo mantendría alto y sería un hallazgo.
- **Efecto en INT-1** (para el director): `01-spec-INT-1.md` C15 fija 14 rutas con sesión y su §2 y §6 cuentan 42
  mutaciones en `solo-lectura.test.ts`. Con esta spec, `RUTAS` suma `GET equivalences/accepted` y
  `DELETE equivalences/:id` (16 rutas) y el conteo llega a 43 (38 + 1 de RF-76 + 1 de RF-81 + 3 de RF-82). Hay que rehacer
  INT-1 con esas cifras; esta spec no la toca.
- **S1 · «Una persona corrige tres veces»** = la misma persona (`userId`) en tres trabajos distintos de la empresa. Es la
  lectura literal de RF-82 y el supuesto más simple (issue.md:16). Correcciones de personas distintas no se suman
  (C2 a).
- **S2 · «El mismo valor leído … por el mismo valor nuevo»:**
  - el valor anterior tiene `origin` `ai` o `heuristic` y no es nulo;
  - el nuevo no es nulo;
  - los dos se comparan como valores canónicos (`normalizeValue`), con igualdad exacta.

  No cuentan los valores que vienen de un mantenedor (`catalog`), de un valor por defecto (`default`), de una
  corrección (`user`) ni de una equivalencia (`equivalence`). Dentro de un mismo trabajo, la primera corrección deja el
  dato en `user`, así que cada trabajo suma a lo más una vez (C2 c).
- **S3 · Campos excluidos** (Spec RF-82 y Respuesta P1). El núcleo excluye por tipo `rut` («RUT»), `money` («montos»),
  `date` («fechas»), `number` («números»: plazo, superficies) y `percent` («porcentajes»: tasa). El pack jurídico excluye
  por clave «nombres, deslindes ni superficies» y los identificadores:
  - nombres de personas: `comprador.nombre`, `comprador.conyuge`, `comprador2.nombre`, `comprador2.conyuge`,
    `fiador.nombre`, `fiador.conyuge`, `mandatario.nombre`, `notario.nombre`, `abogado.nombre`,
    `mutuaria.representante` y `proyecto.representanteVendedor`;
  - nombres de entidades: `vendedor.nombre`, `mutuaria.nombre`, `proyecto.nombre`, `proyecto.conservador` y
    `bancoAlzante`;
  - deslindes: `inmueble.deslindes`;
  - superficies: `inmueble.superficieTerreno` e `inmueble.superficieConstruida` (también `number`, se listan igual);
  - identificadores: `operacion.numero`, `inmueble.rol`, `inmueble.unidad`, `inmueble.estacionamiento`,
    `inmueble.bodega`, `credito.tablaDesarrollo`, `resolucion.numero`, `conservador.caratula`,
    `conservador.enlaceSeguimiento` y las 12 claves `cbr.<dominio|hipoteca|prohibicionAcreedor|prohibicionServiu>.<fojas|numero|anio>`.

  Claves medidas en `capausuario_nicho_juridico/lib/pack.ts:27-209`. Varias vienen de un mantenedor o son manuales y
  nunca se leen, pero se listan igual para que la exclusión no dependa de eso. «Y similares» de la respuesta se lee como
  los campos `text` del pack que identifican una unidad, un registro o un trámite; ninguna otra clave del pack lo es.
- **S4 · Encendido por el pack:** sin `Pack.equivalences` no se cuenta ni se aplica nada. El pack genérico no tiene
  campos (`capausuario_nicho_generico/lib/pack.ts:22`), así que no lo declara.
- **S5 · «Visible y editable»:** el dato aplicado muestra su origen y el valor que se leyó (C17), y se corrige como
  cualquier dato (C6). La equivalencia guardada se ve y se quita en Configuración, sin edición (Respuesta P2; C26, C27).
- **S6 · Decidir una propuesta:**
  - se acepta o se descarta;
  - una descartada no se vuelve a proponer para la misma persona, campo, valor leído y valor nuevo, mientras el registro
    exista (la retención puede borrarlo: C25);
  - hay a lo más una `aceptada` por campo y valor leído: aceptar otra deja la anterior en `descartada` (C9);
  - una propuesta igual a una `aceptada` no se lista.
- **S7 · Rol:** aceptar, descartar y quitar piden rol editor o admin y cuenta activa, igual que corregir
  (`capabase.ts:2239`). `GET equivalences` pide solo sesión y devuelve las propuestas de la persona de la sesión. El lector
  no corrige, así que no tiene propuestas.
- **S8 · Dónde se aplica:** en `extractFields`, por donde pasan la lectura principal y la del cierre (`capabase.ts:2116`,
  `:2391`), y también la de la cola (RF-79) y la nocturna (RF-80). Va después de `provenance`, para conservar la cita,
  la página y el nivel de lo leído, y antes de las validaciones y los cruces. Los trabajos ya leídos no cambian hasta
  que se vuelven a leer.
- **S9 · Almacén:** la colección de empresa `equivalencias` se abre con `paraEmpresa`. Los tres almacenes la guardan
  sin cambios: Postgres usa una sola tabla genérica (`postgres-store.ts:75-86`, RO-106). Un registro (`FieldEquivalence`)
  tiene `{ id, orgId, userId, field, from, to, jobIds, status: "contando" | "propuesta" | "aceptada" | "descartada",
  createdAt, updatedAt, decidedBy?, decidedAt? }`.
- **S10 · Textos nuevos** (la Spec no los fija; tuteo y sin exclamaciones, skill `reglas-proyecto` §Mensajes):
  - error: «Esta propuesta ya se respondió.»; el 403 y el 404 son los textos que el núcleo ya usa;
  - bitácora: «equivalencia guardada», «equivalencia descartada» y «equivalencia quitada»;
  - revisión: «Correcciones que se repiten», «Corregiste tres veces «…» por «…» en ….», «Guárdalo como equivalencia de
    la empresa y se aplicará en las próximas lecturas.», «Guardar equivalencia», «Descartar», «Guardando…»,
    «Descartando…», «Equivalencia guardada. Se aplicará en las próximas lecturas.», «Propuesta descartada.»,
    «Equivalencia de la empresa» y «Se leyó «…» y se aplicó la equivalencia de la empresa.»;
  - Configuración: los de la Respuesta P2 («Equivalencias guardadas», «No hay equivalencias guardadas.», «Quitar»,
    «Quitando…» y «Se dejará de aplicar en las próximas lecturas.»), los rótulos «Dato», «Valor leído» y «Valor nuevo»
    (las palabras de la misma respuesta) y «Cancelar» (el que ya usa el nicho, `lib/seguimiento.ts:25`).

  En código, el origen se llama `"equivalence"` (código en inglés), y en pantalla dice «Equivalencia».
- **S11 · Lista y «Quitar»** (Respuesta P2): la lista es de la empresa (todas las `aceptada`, las haya aceptado quien
  sea) y la ve cualquier rol con sesión, como la página de Documentos, que el lector ya ve sin poder cambiar
  (`configuracion/documentos/page.tsx:48`); «Quitar» es solo para editor o admin. Quitar borra el registro (no lo deja
  en otro estado), así que la misma persona puede volver a contar desde cero. El diálogo usa como título «Quitar» y
  como descripción la frase de la respuesta, que no fija otro título; sin aviso de éxito aparte: la fila desaparece.
- **S12 · Retención** (Respuesta P3): el plazo se cuenta desde `updatedAt` del registro (la última corrección que sumó o
  la decisión), igual que los trabajos se cuentan desde su última modificación (`capabase.ts:3112`). Vale con
  `retentionMode` `borrar` y `anonimizar`, porque la respuesta no distingue el modo. Con retención indefinida no se borra.

## 7. Preguntas abiertas
Ninguna. Las tres de la spec anterior (P1 exclusiones, P2 pantalla de equivalencias guardadas, P3 vencimiento) las
contestó `smorales-ia` en issue.md §Respuestas (líneas 32-34) y están aplicadas en C3, C12, C13, C15, C16 y C22-C28, y
en S3, S5, S11 y S12.

## 8. Fuera de la Spec
- Editar una equivalencia guardada (la respuesta P2 la excluye: se quita y se acepta otra).
- Comparar valores parecidos (mayúsculas, tildes, abreviaturas) para contar una corrección como igual.
- Exportar las equivalencias con los datos de la empresa (`GET org/export`).
- Contar como corrección repetida el cambio de un valor que propuso un mantenedor.
