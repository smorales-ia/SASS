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
