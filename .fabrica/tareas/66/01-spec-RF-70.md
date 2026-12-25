# Spec · tarea 66 · RF-70 · Responder el visto bueno

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 · **Bloque:** 3 de 7 (con RF-69) · **Rehecha con:** `issue.md` §Respuestas (RF-69 · S2 e INT-1 · P1), alineada con `01-spec-RF-67.md` y `01-spec-RF-69.md` tal como están el 24-dic-2026 (campo `correo.deMiembro`)

## 1. Objetivo
Quien tiene rol para aprobar (editor o admin) envía desde la pantalla Cotejo la respuesta al visto bueno. Esa respuesta
ya se prepara y se edita hoy. La persona elige si es un visto bueno o si tiene reparos, y confirma con los destinatarios
a la vista. El correo sale con el nombre de la empresa, la respuesta dirigida al correo de la persona y una copia para
ella. Si vino de un correo de la mutuaria, sale en la misma cadena. Si el correo lo reenvió a mano un miembro de la
empresa, la respuesta va a la mutuaria de la operación, nunca a quien reenvió. Cada envío queda registrado con quién,
cuándo, el texto exacto y su tipo, y el tipo mueve la etapa. Sin correo configurado siguen «Copiar respuesta» y «Abrir en
mi correo».

## 2. Contexto (fuentes)
- Spec §1.14 · RF-70 (requisito completo). Spec §1.13 · RN-11 (nada sale sin la aprobación de una persona con rol para
  aprobar). Spec §1.14 · RF-67 (la etapa avanza solo por un hecho registrado o por una persona) y RF-69 (el correo
  recibido). Sin ⚠ en el mapa para RF-70 (recepción, «Sin ⚠»).
- **Respuestas** (`issue.md` §Respuestas, líneas 21 y 33), que mandan sobre la spec de la fase specs:
  - **RF-69 · S2:** se acepta como remitente a un miembro activo de la empresa (correo verificado, rol editor o admin). «En
    ese caso la respuesta de RF-70 va al correoVistoBueno de la mutuaria de la operación, nunca a quien reenvió; si no lo
    tiene, sin_destinatario.» Rehace S1 y se aplica en C3, C4 y C8.
  - **INT-1 · P1:** «respuesta enviada por una persona, "Visto bueno dado" o "Con reparos" según el tipo de respuesta que
    confirmó, no solo por el cotejo». «Una persona siempre puede corregir la etapa.» Agrega el tipo confirmado (C1, C6,
    C14 y C25) y el hecho que mueve la etapa (C10, C11 y C23).
- ADR-010 (nada se envía sin una persona) · ADR-045 (núcleo genérico, sin términos del rubro) · ADR-050 «Correo de visto
  bueno por reenvío» (la respuesta sale con el remitente de la app y respuesta dirigida al abogado).
- `capa_estructura_sass/06-plan-cierre-tandas.md` §4, fila «Respuesta a la mutuaria» (mismo supuesto que ADR-050).
- `capa_estructura_sass/referencias/brevo-correo-entrada.md` §«Por confirmar con la cuenta real» (`POST /v3/smtp/email`
  con `headers` `In-Reply-To`/`References`, `replyTo`, `cc`). La nube no llega a esa documentación, así que lo no
  comprobado va en la tabla «por confirmar» de §6, como pide el issue (issue.md:16).
- RO-118 (`docs/brain/reglas/capa-servidor.md`: fila en `RUTAS`, caso de aislamiento, rol antes de buscar o escribir) ·
  RO-110 (cuerpos acotados; aquí el cuerpo es JSON con sesión, resto conocido de `body()`) · RO-99
  (`docs/brain/reglas/tests.md`: las pruebas que cuentan rutas van listadas en §4).
- Skills de proyecto: `reglas-proyecto` §Mensajes y §Regla D, con `src/engine/**` y `src/api/**` como riesgo alto;
  `stack-app` (componentes existentes, 375 px); `plataforma-datos` (sin tabla de auditoría propia: el rastro es `job.audit`).
- Issue #66, Notas (issue.md:16): «ningún correo sale sin confirmación de una persona», «Lo que la Spec no dice se resuelve
  con el supuesto más simple, escrito en la spec» y «Lo genérico va en el núcleo sin términos del rubro».
- **Specs hermanas** (leídas el 24-dic-2026; Grep `RF-70` y `→ #66` en `.fabrica/tareas/66/01-spec-*.md`):
  - `01-spec-RF-67.md` (bloque 1, base) fija el mecanismo de etapas: `patchJob(ref, mutate, audit?, facts?: string[])`.
    Los hechos explícitos son `reply-approved:<cotejo>` y `reply-objected:<cotejo>`. La regla es avanzar solo hacia
    adelante salvo un `from`, con `by: "sistema"` y el evento `audit` «etapa» en el mismo `update` (§5, «Forma fijada»).
    El pack jurídico declara `con_reparos` con `enters [{ on: "reply-objected:visto-bueno" }]` y `visto_bueno_dado` con
    `enters [{ on: "reply-approved:visto-bueno" }]`, en ese orden (RF-67 · C17). Su §3 NO deja a esta RF, con `→ #66
    RF-70`, «Pasar `reply-approved:<cotejo>` o `reply-objected:<cotejo>` a `patchJob` al enviar la respuesta, según el tipo
    de respuesta que la persona confirmó, y agregar ese tipo a la respuesta». Está en el SÍ de abajo.
  - `01-spec-RF-69.md` (mismo bloque 3) llena `CompareResult.mailId` y `CompareResult.correo = { messageId, asunto, de,
    responderA?, referencias?, deMiembro? }` (su §3 SÍ, «Datos de origen en el cotejo»). `deMiembro: true` indica que el
    remitente autorizado fue un miembro de la empresa; si pasó por el mantenedor, `deMiembro` no viene. Con `deMiembro:
    true` el correo no trae `responderA` (RF-69 · S7). Su §3 NO deja aquí el destinatario de un reenvío, el asunto y las
    cabeceras de cadena (`→ #66 RF-70`, «está en el SÍ y en C3, C4 y C8»). Están en el SÍ de abajo, con esos mismos
    números.
  - `01-spec-INT-1.md` une RF-69 con RF-70. Es la versión de la fase specs y se rehace al final. Fuera de lo dicho, ninguna
    spec deja algo a esta.
- **Premisa medida (FA-48, 24-dic-2026):** preparar y editar ya existe. El borrador sale de `approvalText` si todo calza
  o de las diferencias (`capabase_core/src/engine/capabase.ts:2161-2174`) y se guarda en `CompareResult.reply`
  (`capabase_core/src/types.ts:302-304`). La pantalla lo pone en un `Textarea` editable
  (`capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx:317`) con «Copiar respuesta» y «Abrir en
  mi correo». El segundo es un `mailto` a `selectionSnapshots.mutuarias.correoVistoBueno` con el asunto «Visto bueno · …»
  u «Observaciones · …» (page.tsx:225-227 y 319-336).
  **No existe:** el envío desde la app, el remitente con nombre, `replyTo`, `cc`, las cabeceras de cadena, el tipo de
  respuesta, el registro del envío ni el 4.º parámetro de `patchJob`, que hoy es `(ref, mutate, audit?)`
  (`capabase.ts:1125`) y deja RF-67. `MensajeCorreo` solo tiene `para`, `asunto`, `texto` y `html`
  (`capabase_core/src/avisos/correo.ts:14-19`). El motor acepta un `correo` inyectado (`capabase.ts:125` y `:255`).
  La pantalla dice hoy «…y la envías desde tu correo.» (page.tsx:185) y «Se responde en la misma cadena de correo.»
  (page.tsx:316), y ninguna de las dos se cumple con el envío nuevo. Tras cotejar ya vuelve a leer el trabajo con
  `onJob(await api.getJob(job.id))` (page.tsx:80). `solo-lectura.test.ts:222` fija hoy 29 mutaciones.

## 3. Alcance
**SÍ**
- Núcleo, configuración del cotejo: `CompareConfig` admite `destinatario?`, que es `"<catálogo>.<campo>"` y se lee de
  `job.selectionSnapshots`.
- Núcleo, datos del correo de origen: lee `CompareResult.correo` con la forma de RF-69, `{ messageId, asunto, de,
  responderA?, referencias?, deMiembro? }`. El tipo lo declara RF-69 en `types.ts`, y si el bloque aún no lo trae se
  declara aquí con esos mismos nombres. RF-70 no lo escribe.
- Núcleo, respuesta preparada: `GET jobs/:id/compare/:cotejo/reply` devuelve `{ enviable, motivo, para, cc, responderA,
  remitente, tipo, asunto, asuntos: { conforme, observaciones }, enCadena }`. El destinatario, el asunto y la cadena
  siguen S1, S3 y S5. `tipo` es solo el sugerido: `conforme` si todo calza y `observaciones` si no.
- Núcleo, envío: `POST jobs/:id/compare/:cotejo/reply` con `{ texto, tipo }`, que pide cuenta activa y rol editor antes de
  buscar el trabajo. Envía un solo mensaje con el texto exacto recibido y el asunto de ese tipo. Va a `para`, con `cc` y
  `responderA` iguales al correo de quien confirma y el nombre de la empresa como nombre del remitente. Solo con
  `enCadena` lleva `In-Reply-To` y `References`. Después registra el envío en el cotejo (`envios`, con `tipo`) y en la
  bitácora del trabajo.
- Núcleo, hecho de la etapa (lo deja RF-67 §3 NO): el mismo `patchJob` que registra el envío recibe en su 4.º parámetro
  el hecho `reply-approved:<cotejo>` (tipo `conforme`) o `reply-objected:<cotejo>` (tipo `observaciones`). La regla de
  RF-67 decide si la etapa cambia, y esta RF no declara etapas ni disparadores.
- Núcleo, errores del envío: 403, 404, 400, 409 y 502 con sus textos (C12–C16). Ninguno escribe nada, llama al correo ni
  mueve la etapa.
- Núcleo, adaptador de correo: `MensajeCorreo` admite `cc`, `responderA`, `nombreRemitente` y `cabeceras`. Brevo los
  manda como `cc`, `replyTo`, `sender.name` y `headers`, y el webhook los suma a su JSON firmado. Un mensaje sin ellos
  sale igual que hoy, y la línea de consola no muestra esas direcciones completas.
- SDK: dos métodos en `api` para las dos rutas.
- Pack jurídico: el cotejo `visto-bueno` declara `destinatario: "mutuarias.correoVistoBueno"`.
- Pantalla Cotejo: con `enviable` y rol de edición aparece «Enviar respuesta». El botón abre un diálogo con el tipo de
  respuesta («Visto bueno» o «Con reparos», con el sugerido marcado) y los destinatarios a la vista, y confirmar envía
  (Regla D). Al enviar, la pantalla vuelve a leer el trabajo y muestra el último envío. «Copiar respuesta» y «Abrir en mi
  correo» siguen siempre. Cambia el texto lateral que promete lo que ya no es cierto, y la línea de la cadena se muestra
  solo con `enCadena`.
- Rutas en `RUTAS` con sesión, su caso de aislamiento y la tabla de solo lectura (RO-118, RO-99).

**NO**
- Cambiar cómo se prepara el borrador (texto fijo, diferencias o borrador sugerido, `capabase.ts:2161-2174`), qué se
  coteja o cuándo un dato «calza» (→ #66 RF-68, bloque 2 · Spec §1.14; está en el SÍ de `01-spec-RF-68.md`).
- Recibir el correo, la dirección por empresa, aceptar como remitente a la mutuaria o a un miembro, asociar el adjunto,
  «Por asociar», la limpieza a los 30 días y llenar `CompareResult.correo` (con `deMiembro`) y `mailId` (→ #66 RF-69,
  bloque 3 · Spec §1.14; están en el SÍ de `01-spec-RF-69.md`). Aquí solo se leen.
- El mecanismo de etapas (`stages`, `enters`, `applyStageFacts`, el 4.º parámetro de `patchJob`) y los disparadores
  `reply-approved:visto-bueno` y `reply-objected:visto-bueno` del pack, además del cambio de etapa por una persona
  (→ #66 RF-67, bloque 1 · Spec §1.14; están en el SÍ y en C7 y C17 de `01-spec-RF-67.md`). Aquí solo se emite el hecho.
- Los otros hechos de etapa: correo cotejado y su vuelta desde «Con reparos» (→ #66 RF-69 · Spec §1.14; su §3 SÍ «Hecho de
  la etapa»), y carátula e informe definitivo (→ #66 RF-71 · Spec §1.14).
- Registrar ver, descargar o exportar, y la bitácora en Privacidad (→ #66 RF-75, bloque 6 · Spec §1.14; está en el SÍ de
  `01-spec-RF-75.md`). Los `envios` viven en el cotejo y salen con la operación.
- RF-81, envío a la notaría (Spec §1.15): no es de este issue, que pide RF-67 a RF-75 (issue.md:14).
- Adjuntar documentos a la respuesta, editar o agregar destinatarios, programar el envío o reintentarlo solo.
- Cambiar «Copiar respuesta», «Abrir en mi correo» o su `mailto` (page.tsx:319-338).
- Mostrar en pantalla que el correo llegó reenviado por un miembro (lo deja fuera también `01-spec-RF-69.md` §8).
- Cambiar cómo se elige el proveedor (`correoFromEnv`), agregar variables o tocar el panel de Railway o Doppler
  (`CORREO_REMITENTE` y `BREVO_API_KEY` ya existen).
- Dependencias nuevas, o refactorizar el resto de la pantalla Cotejo o de `capabase.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `CompareConfig.destinatario?`; `CompareResult.envios?` (`por`, `en`, `para`, `cc`, `asunto`, `texto`, `tipo`); tipo de la respuesta preparada; `CompareResult.correo?` con los nombres de RF-69, solo si el bloque aún no lo trae |
| `capabase_core/src/engine/respuesta.ts` | crear | funciones puras: destinatario, asuntos, cabeceras de cadena, respuesta preparada y nombre del hecho (sin términos del rubro) |
| `capabase_core/src/engine/capabase.ts` | modificar | métodos para preparar y enviar la respuesta de un cotejo (cuenta activa, rol, registro con `patchJob` y su hecho de etapa) |
| `capabase_core/src/avisos/correo.ts` | modificar | `MensajeCorreo` con `cc`, `responderA`, `nombreRemitente` y `cabeceras`; Brevo, webhook y consola |
| `capabase_core/src/api/handler.ts` | modificar | `GET` y `POST jobs/:id/compare/:cotejo/reply` |
| `capabase_core/src/api/rutas.ts` | modificar | las dos filas `emp(...)` |
| `capabase_core/src/client.ts` | modificar | dos métodos de `api` para preparar y enviar la respuesta |
| `capabase_core/test/respuesta.test.ts` | crear | C1–C16 y C30 |
| `capabase_core/test/correo.test.ts` | modificar | C17–C20 |
| `capabase_core/test/aislamiento/casos-respuesta.ts` | crear | casos `ajeno` de las dos rutas (C21) |
| `capabase_core/test/solo-lectura.test.ts` | modificar | la tabla y el conteo de mutaciones suman `POST jobs/:id/compare/:cotejo/reply` (C22) |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `destinatario` en el cotejo `visto-bueno` (C23) |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx` | modificar | botón, diálogo con el tipo, último envío, relectura del trabajo y los dos textos (C24–C29) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de todos los casos del núcleo**, inventados (RN-12). Empresa «Estudio Prueba». Editora `editora@prueba.test`
(rol editor), admin `admin@prueba.test` y lector `lector@prueba.test`. Trabajo «Operación Prueba» con
`selectionSnapshots.mutuarias.correoVistoBueno` = `mesa@mutuaria.test`. El pack de prueba tiene:
- un cotejo `vb` con `name` «Visto bueno», `approvalText` «Se da visto bueno.» y `destinatario`
  «mutuarias.correoVistoBueno»;
- otro cotejo `cbr` sin `destinatario`;
- las etapas de RF-67, en este orden: `a` «A»; `b` «B» con `enters: [{ on: "reply-objected:vb" }]`; y `c` «C» con
  `enters: [{ on: "reply-approved:vb" }]`.

El correo va inyectado en el motor como doble con `proveedor: "brevo"` y `enviar` espiado. Nunca hay un envío real.

**Del cambio**

*Respuesta preparada (`GET`)*
- **C1** · Dado un cotejo `vb` donde todo calza, sin `correo` de origen · Cuando la editora llama a `GET
  jobs/<id>/compare/<cotejo>/reply` · Entonces responde 200 con `{ enviable: true, motivo: null, para: "mesa@mutuaria.test", cc:
  "editora@prueba.test", responderA: "editora@prueba.test", remitente: "Estudio Prueba", tipo: "conforme", asunto:
  "Visto bueno · Operación Prueba", asuntos: { conforme: "Visto bueno · Operación Prueba", observaciones: "Observaciones ·
  Operación Prueba" }, enCadena: false }`. Con el mismo cotejo y diferencias, `tipo` es «observaciones» y `asunto` es
  «Observaciones · Operación Prueba».
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 (el tipo lo confirma la persona; el cotejo solo lo sugiere)
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C1 · respuesta preparada sin correo de origen»
- **C2** · Dado un cotejo `vb` con `correo` = `{ messageId: "<vb-1@mutuaria.test>", asunto: "Borrador operación 1", de:
  "mesa@mutuaria.test", responderA: "respuestas@mutuaria.test", referencias: ["<hilo-0@mutuaria.test>"] }` (sin
  `deMiembro`: llegó por el mantenedor) · Cuando la editora llama al `GET` de C1 · Entonces `para` es
  «respuestas@mutuaria.test» (sin `responderA` sería el `de`), `asunto` y los dos `asuntos` son «Re: Borrador operación
  1», y `enCadena` es `true`. Con `asunto` «RE: Borrador operación 1», el asunto queda igual, sin un segundo «Re:».
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C2 · respuesta preparada en la cadena del correo de la mutuaria»
- **C3** · Dado un cotejo `vb` con `correo` = `{ messageId: "<fw-1@prueba.test>", asunto: "RV: Borrador operación 1", de:
  "admin@prueba.test", responderA: "otro@prueba.test", deMiembro: true }` (el `responderA` está para probar que se ignora;
  RF-69 no lo guarda con `deMiembro: true`) · Cuando la editora llama al `GET` de C1 · Entonces responde 200 con
  `enviable: true`, `para` «mesa@mutuaria.test», `enCadena: false` y `asunto` «Visto bueno · Operación Prueba» (el de
  C1, sin «Re:»). Ningún campo de la respuesta contiene «admin@prueba.test» ni «otro@prueba.test».
  · **Respuesta:** issue.md §Respuestas RF-69 · S2 («va al correoVistoBueno de la mutuaria de la operación, nunca a quien
  reenvió»)
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C3 · reenviado por un miembro: responde a la mutuaria de la operación»
- **C4** · Dado (a) un cotejo `cbr` sin `correo` de origen, (b) un cotejo `vb` de un trabajo sin `selectionSnapshots` y
  (c) el cotejo de C3 en un trabajo sin `selectionSnapshots` · Cuando la editora llama al `GET` de C1 en cada caso ·
  Entonces responde 200 con `enviable: false`, `motivo: "sin_destinatario"` y `para: null`.
  · **Respuesta:** issue.md §Respuestas RF-69 · S2 («si no lo tiene, sin_destinatario»), en (c)
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C4 · sin destinatario no se puede enviar»
- **C5** · Dado el motor con un correo de `proveedor: "consola"` y el cotejo de C1 · Cuando la editora llama al `GET` de C1
  · Entonces responde 200 con `enviable: false` y `motivo: "sin_correo"`. Una persona con rol lector recibe 200 con los
  mismos campos.
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C5 · sin correo configurado no se puede enviar»

*Envío (`POST`)*
- **C6** · Dado el cotejo de C1 · Cuando la editora llama a `POST jobs/<id>/compare/<cotejo>/reply` con `{ texto:
  "Estimados:\n\nTexto editado de prueba.\n", tipo: "conforme" }` · Entonces responde 200 y `enviar` se llamó una vez con:
  `para` «mesa@mutuaria.test», `cc` «editora@prueba.test», `responderA` «editora@prueba.test», `nombreRemitente` «Estudio
  Prueba», `asunto` «Visto bueno · Operación Prueba», `texto` idéntico al enviado (con su salto final), `html` =
  `htmlCorreo(asunto, texto)` y sin `cabeceras`. El cotejo guardado tiene un solo elemento en `envios`, `{ por:
  "editora@prueba.test", en: <instante ISO>, para: "mesa@mutuaria.test", cc: "editora@prueba.test", asunto: "Visto bueno ·
  Operación Prueba", texto: <idéntico>, tipo: "conforme" }`, y su `reply` no cambia. La bitácora del trabajo suma `{
  action: "respuesta enviada", by: "editora@prueba.test", detail: "Visto bueno · conforme" }`. Con `tipo:
  "observaciones"`, el `asunto` enviado es «Observaciones · Operación Prueba» y el `detail` es «Visto bueno · con
  observaciones».
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 (queda registrado el tipo que confirmó)
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C6 · enviar con confirmación registra quién, cuándo, el texto y el tipo»
- **C7** · Dado el cotejo de C2 · Cuando la editora llama al `POST` de C6 · Entonces `enviar` recibe `para`
  «respuestas@mutuaria.test», `asunto` «Re: Borrador operación 1» y `cabeceras` = `{ "In-Reply-To":
  "<vb-1@mutuaria.test>", "References": "<hilo-0@mutuaria.test> <vb-1@mutuaria.test>" }`. Sin `referencias`,
  `References` es «<vb-1@mutuaria.test>».
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C7 · la respuesta sale en la misma cadena»
- **C8** · Dado el cotejo de C3 · Cuando la editora llama al `POST` de C6 · Entonces `enviar` se llamó una vez con `para`
  «mesa@mutuaria.test», `cc` y `responderA` «editora@prueba.test», `asunto` «Visto bueno · Operación Prueba» y sin
  `cabeceras`. Ningún campo del mensaje ni del elemento de `envios` contiene «admin@prueba.test» ni «otro@prueba.test».
  · **Respuesta:** issue.md §Respuestas RF-69 · S2
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C8 · reenviado por un miembro: nunca se responde a quien reenvió»
- **C9** · Dado el cotejo de C1 enviado una vez · Cuando la editora llama de nuevo al `POST` con otro texto · Entonces
  `envios` tiene 2 elementos en orden de envío, cada uno con su texto y su tipo.
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C9 · cada envío confirmado queda registrado»

*Etapa (hecho de RF-67)*
- **C10** · Dado un trabajo en la etapa `a` con un cotejo `vb` donde todo calza · Cuando la editora envía tres veces:
  primero con `tipo: "observaciones"`, luego con `tipo: "conforme"` y otra vez con `tipo: "observaciones"` · Entonces:
  - tras el primer envío, `stage` es «b» aunque el cotejo calce, `stageHistory` suma `{ stage: "b", by: "sistema" }` y
    `audit` suma `{ by: "sistema", action: "etapa", detail: "A → B" }` en el mismo trabajo guardado que el evento
    «respuesta enviada»;
  - tras el segundo, `stage` es «c» con `detail` «B → C»;
  - tras el tercero sigue en «c» y no se suma ninguna entrada con `action: "etapa"`, porque un hecho sin `from` no hace
    retroceder la etapa (RF-67 · C5).
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 («según el tipo de respuesta que confirmó, no solo por el cotejo»)
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C10 · el tipo confirmado es el hecho que mueve la etapa»
- **C11** · Dado (a) el cotejo `cbr`, con un `correo` de origen de la mutuaria (sin `deMiembro`), en un trabajo en `a`, y
  (b) el cotejo de C1 con un pack igual pero sin `stages` · Cuando la editora envía con `tipo: "conforme"` · Entonces
  responde 200 y `enviar` se llamó. En (a), `stage` sigue en «a» sin entrada nueva con `action: "etapa"`: ninguna etapa
  declara `reply-approved:cbr`. En (b), el trabajo no tiene `stage` ni `stageHistory`.
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C11 · sin disparador declarado el envío no mueve la etapa»

*Errores*
- **C12** · Dado el cotejo de C1 y el lector · Cuando llama al `POST` de C6 · Entonces responde 403 con `{ error: "Tu rol
  no permite esta acción" }` y `enviar` no se llamó. El trabajo guardado es igual al de antes: sin `envios`, con la misma
  etapa y la bitácora del mismo largo.
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C12 · el rol lector no envía»
- **C13** · Dado un trabajo de la empresa sin el cotejo `cmp_inventado` · Cuando la editora llama al `POST` (y al `GET`)
  con ese cotejo · Entonces responde 404 con `{ error: "El cotejo no existe" }` y `enviar` no se llamó.
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C13 · un cotejo que no existe responde 404»
- **C14** · Dado el cotejo de C1 · Cuando la editora llama al `POST` con (a) `{ texto: "   ", tipo: "conforme" }`, (b)
  `{ tipo: "conforme" }`, (c) `{ texto: "Texto." }` y (d) `{ texto: "Texto.", tipo: "otro" }` · Entonces (a) y (b)
  responden 400 con `{ error: "Escribe el texto de la respuesta." }`, y (c) y (d) responden 400 con `{ error: "Elige el
  tipo de respuesta." }`. En los cuatro casos, `enviar` no se llamó y el trabajo no cambió.
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 (el tipo lo confirma la persona: no se toma por omisión)
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C14 · sin texto o sin tipo no se envía»
- **C15** · Dado (a) el motor con correo `consola` y el cotejo de C1, y (b) el motor `brevo` y el cotejo (a) de C4 · Cuando
  la editora llama al `POST` de C6 · Entonces responde 409 con `{ error: "No se puede enviar desde la app: copia la
  respuesta o ábrela en tu programa de correo." }`, `enviar` no se llamó y el trabajo no cambió.
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C15 · sin correo o sin destinatario responde 409»
- **C16** · Dado el cotejo de C1 en un trabajo en `a`, con `enviar` que rechaza con `Error("Brevo respondió 500")` ·
  Cuando la editora llama al `POST` de C6 · Entonces responde 502 con `{ error: "No pudimos enviar la respuesta. Vuelve a
  intentar en unos minutos." }` y el cuerpo de la respuesta no contiene «Brevo respondió 500». El cotejo sigue sin
  `envios`, la bitácora no tiene «respuesta enviada» y `stage` sigue en «a».
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C16 · si el proveedor falla no queda registro ni cambia la etapa»

*Adaptador de correo*
- **C17** · Dado `correoFromEnv` con Brevo (clave y remitente falsos) · Cuando `enviar` recibe un mensaje con `cc`
  «editora@prueba.test», `responderA` «editora@prueba.test», `nombreRemitente` «Estudio Prueba» y `cabeceras` `{
  "In-Reply-To": "<vb-1@mutuaria.test>", "References": "<vb-1@mutuaria.test>" }` · Entonces el JSON enviado a
  `https://api.brevo.com/v3/smtp/email` trae `sender` = `{ email: <remitente>, name: "Estudio Prueba" }`, `cc` = `[{
  email: "editora@prueba.test" }]`, `replyTo` = `{ email: "editora@prueba.test" }` y `headers` igual a esas `cabeceras`.
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C17 · brevo con copia, respuesta, nombre y cadena»
- **C18** · Dado Brevo · Cuando `enviar` recibe un mensaje solo con `para`, `asunto`, `texto` y `html` · Entonces el JSON
  no tiene las claves `cc`, `replyTo` ni `headers`, y `sender` es exactamente `{ email: <remitente> }`, como hoy.
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C18 · brevo sin campos nuevos envía lo de siempre»
- **C19** · Dado el webhook · Cuando `enviar` recibe el mensaje de C17 · Entonces el JSON firmado trae además `cc`,
  `responderA`, `nombreRemitente` y `cabeceras` con esos valores, y `X-Capabase-Firma` es el HMAC-SHA256 de ese cuerpo.
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C19 · webhook con copia, respuesta, nombre y cadena»
- **C20** · Dado el correo `consola` · Cuando `enviar` recibe el mensaje de C17 con `para` «mesa@mutuaria.test» ·
  Entonces la línea de `console.info` no contiene «editora@prueba.test» ni «mesa@mutuaria.test».
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C20 · consola sin direcciones completas»

*Rutas, solo lectura y pack*
- **C21** · Dado `RUTAS` y la matriz de aislamiento · Cuando corre `capabase_core/test/aislamiento.test.ts` · Entonces
  `GET jobs/:id/compare/:cotejo/reply` y `POST jobs/:id/compare/:cotejo/reply` están en `RUTAS` con `sesion: true`. Cada
  una tiene un caso `ajeno` en `capabase_core/test/aislamiento/casos-respuesta.ts`, y con la sesión de la empresa B sobre
  el trabajo de A ambas responden 404 sin cambiar nada de A.
  · **Verifica:** `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` en verde
- **C22** · Dado una cuenta suspendida · Cuando corre la prueba de solo lectura · Entonces la lista de mutaciones llamadas
  incluye `POST jobs/:id/compare/:cotejo/reply`, que responde 402 con el cuerpo de las demás mutaciones sin llamar a
  `enviar`. La cuenta de la prueba es 1 más que la que dejen los bloques 1 y 2 y RF-69 en este bloque (hoy 29).
  · **Verifica:** `pnpm --filter @capabase/core exec vitest run test/solo-lectura.test.ts` en verde, con la ruta en su tabla
- **C23** · Dado el pack jurídico · Cuando se buscan las declaraciones · Entonces solo el cotejo `visto-bueno` tiene
  `destinatario: "mutuarias.correoVistoBueno"`. El id `visto-bueno` es el mismo de los disparadores
  `reply-approved:visto-bueno` y `reply-objected:visto-bueno` que RF-67 declara en `visto_bueno_dado` y `con_reparos`
  (RF-67 · C17), así que el hecho que emite el envío (C10) mueve esas etapas.
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 («Visto bueno dado» o «Con reparos»)
  · **Verifica:** dos comandos:
    - `rg -n -g '!.fabrica' 'destinatario: "mutuarias.correoVistoBueno"' capausuario_nicho_juridico/lib/pack.ts` da 1
      línea, dentro del objeto con `id: "visto-bueno"`;
    - `rg -c -g '!.fabrica' 'reply-approved:visto-bueno|reply-objected:visto-bueno' capausuario_nicho_juridico/lib/pack.ts`
      da 2 o más (los disparadores que deja el bloque 1).

*Pantalla Cotejo* (el nicho no monta componentes con vitest y no hay `*.test.tsx`, así que se mide por la fuente)
- **C24** · Dado la pantalla Cotejo de un cotejo con `enviable: true` y rol de edición · Cuando la persona pulsa «Enviar
  respuesta» · Entonces se abre un diálogo (`AlertDialog` de `components/ui/alert-dialog.tsx`) titulado «Enviar
  respuesta». El diálogo muestra «Para», «Copia», «Responder a», «Remitente» y «Asunto» con los valores del `GET`, y
  tiene «Cancelar» y «Enviar». Sin `enviable` o con rol lector, el botón «Enviar respuesta» no aparece.
  · **Verifica:** `rg -n -g '!.fabrica' 'Enviar respuesta|Responder a|Remitente|AlertDialog' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx'`
  da las cuatro, y una lectura del archivo muestra el botón condicionado a `enviable` y `canEdit`
- **C25** · Dado el diálogo de C24 · Cuando se abre · Entonces trae un `RadioGroup` (`components/ui/radio-group.tsx`)
  rotulado «Tipo de respuesta», con «Visto bueno» (valor `conforme`) y «Con reparos» (valor `observaciones`), y marcado el
  `tipo` del `GET`. El «Asunto» que muestra es el de `asuntos` del tipo marcado, y «Enviar» manda ese `tipo`.
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `rg -n -g '!.fabrica' 'Tipo de respuesta|"Visto bueno"|Con reparos|RadioGroup|asuntos' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx'`
  da las cinco
- **C26** · Dado el diálogo de C24 · Cuando la persona pulsa «Enviar» · Entonces:
  - mientras el envío está en vuelo, el botón dice «Enviando…» (U+2026) y está deshabilitado, igual que «Cancelar»;
  - si sale bien, el diálogo se cierra, aparece el aviso «Respuesta enviada.» y la página vuelve a leer el trabajo
    (`api.getJob`, para que la cabecera muestre la etapa nueva). La tarjeta muestra «Enviada el <fecha> por <correo>»,
    con los datos del último elemento de `envios`;
  - si falla, el botón vuelve a «Enviar» habilitado y el mensaje del servidor (por ejemplo el de C16) se muestra en un
    `Alert` dentro del diálogo, sin texto técnico (skill `reglas-proyecto` §Regla D y §Mensajes).
  · **Verifica:** `rg -n -g '!.fabrica' 'Enviando…|Respuesta enviada\.|Enviada el|disabled=|api\.getJob\(' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx'`
  da las tres frases, con `disabled=` ligado al estado en vuelo y `api.getJob(` después del envío
- **C27** · Dado la pantalla Cotejo · Cuando se lee el texto lateral · Entonces dice «El sistema no envía nada por su
  cuenta. Tú revisas la respuesta, la ajustas y decides cuándo sale.» y ya no dice «la envías desde tu correo».
  · **Verifica:** `rg -n -g '!.fabrica' 'decides cuándo sale|la envías desde tu correo' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx'`
  da solo la línea con «decides cuándo sale»
- **C28** · Dado un cotejo con `enCadena: false` · Cuando se ve la tarjeta «Respuesta propuesta» · Entonces la frase «Se
  responde en la misma cadena de correo.» no se muestra. Con `enCadena: true`, sí.
  · **Verifica:** lectura de `capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx`: la frase está
  dentro de una condición sobre `enCadena`
- **C29** · Dado cualquier cotejo y cualquier configuración de correo · Cuando se ve la tarjeta «Respuesta propuesta» ·
  Entonces siguen «Copiar respuesta» y «Abrir en mi correo», este último con su `mailto` de hoy. A 375 px la tarjeta y el
  diálogo no se desbordan en horizontal (botones en `flex-wrap`, direcciones con quiebre de línea).
  · **Verifica:** tres pruebas:
    - `rg -n -g '!.fabrica' 'Copiar respuesta|Abrir en mi correo|href=\{mailto\}' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx'`
      da las tres;
    - `git diff origin/dev...HEAD -- 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx' ':(exclude).fabrica'`
      no trae líneas agregadas que calcen con `w-\[\d+px\]|min-w-\[\d+px\]|(bg|text|border)-(red|green|blue|yellow|gray|slate)-\d`;
    - el ancho se mira en las capturas del PR a 375 px.

*Rubro*
- **C30** · Dado el módulo nuevo del núcleo · Cuando la prueba lee la fuente de `capabase_core/src/engine/respuesta.ts` y
  busca `/mutuari|visto bueno|reparos|abogad|notar|conservador|escritura/i` · Entonces no hay coincidencias (ADR-045).
  · **Verifica:** dos comprobaciones:
    - `capabase_core/test/respuesta.test.ts` › «C30 · sin términos del rubro en lo común»;
    - `rg -n -i -g '!.fabrica' 'mutuari|visto bueno|reparos|abogad|notar|conservador|escritura' capabase_core/src/engine/respuesta.ts`
      no da salida.

**Camino de error:** C12–C16 cubren el 403, 404, 400, 409 y 502 con sus textos, sin escribir, sin enviar y sin mover la
etapa. En pantalla está el `Alert` del diálogo (C26). **Regla D:** «Enviando…» con «Enviar» y «Cancelar» deshabilitados.
Lo irreversible pide confirmación en el diálogo (ADR-010).

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** un correo real a un tercero no se deshace. Por eso el envío exige:
  - el `POST` explícito tras el diálogo;
  - el tipo elegido por la persona;
  - rol editor y cuenta activa;
  - que nunca se reintente solo.

  En la base solo escribe el registro del trabajo con un `patchJob`, y solo después de un envío que salió bien. Ese
  registro es `comparisons[].envios`, un evento en `audit` y, si un disparador del pack lo declara, `stage`, `stageHistory`
  y el evento «etapa» de RF-67. No escribe en el orquestador. Si el `patchJob` fallara después de un envío que salió, el
  correo queda enviado sin registro y la persona recibe el 500 genérico. Es el mismo orden que usan hoy los avisos, y se
  cuenta como riesgo conocido. Las pruebas usan un correo doble inyectado (`capabase.ts:255`) y `fetch` simulado, nunca
  Brevo real ni la base de producción.
- **Seguridad:**
  - El destinatario lo decide el servidor (el snapshot del trabajo o el correo de la mutuaria), no la petición, así que
    la app no sirve para escribir a cualquier dirección.
  - Un correo reenviado por un miembro (`deMiembro: true`) nunca devuelve la respuesta a quien reenvió (C3, C8). Como
    RF-69 acepta `From` sin más prueba, quien falsifique a un miembro solo consigue que la respuesta vaya a la mutuaria de
    la operación, y siempre tras la confirmación de una persona.
  - El rol se exige antes de buscar el trabajo (RO-118), lo ajeno responde 404 y la sesión de soporte (lector) queda
    fuera del `POST`.
  - El 502 no devuelve el mensaje del proveedor, y los logs no llevan direcciones completas.
  - El cuerpo es JSON con sesión: es un resto conocido de RO-110 (`body()` sin tope), que esta tarea no cambia.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/**`, `capabase_core/src/api/**` y
  `capabase_core/src/avisos/**`: la skill `reglas-proyecto` los marca como motor común, API y permisos, y
  `riesgo.reglas_proyecto` de `factory.config.json` dice «correos reales a personas». No hay archivo de despliegue ni
  variable nueva. Tocar `correoFromEnv`, `railway.json` o el middleware lo mantendría alto y sería hallazgo (está en el NO).
- **S1 · Destinatario** (rehecho con issue.md §Respuestas RF-69 · S2):
  - si el cotejo trae `correo` sin `deMiembro: true` (llegó por el mantenedor), se responde a su `responderA` o, sin él, a
    su `de`, en la cadena;
  - si trae `correo` con `deMiembro: true`, se responde al valor de `CompareConfig.destinatario` en `selectionSnapshots`,
    fuera de la cadena (S3), y se ignoran `de` y `responderA`;
  - sin `correo`, se responde a ese mismo valor.

  El valor tiene que tener forma de correo. Si no hay ninguno, el motivo es `sin_destinatario`. Es un solo destinatario, a
  la vista y no editable: la Spec pide «destinatarios a la vista» y no pide edición (RF-70). Fuente: RF-70; `pack.ts:549`
  («Correo desde el que piden el visto bueno»); respuesta RF-69 · S2; `01-spec-RF-69.md` §3 SÍ.
- **S2 · Remitente:** el correo de `CORREO_REMITENTE` (el de hoy) con nombre = `s.org.name`, que es el «nombre del
  estudio» en el núcleo genérico. `responderA` y `cc` son el correo de quien confirma, aunque sea el mismo miembro que
  reenvió: la Spec pide «copia para ella», y la respuesta excluye a quien reenvió solo como destinatario. Fuente: RF-70,
  ADR-050, plan §4.
- **S3 · Reenvío de un miembro, fuera de la cadena:** el `messageId` es el del reenvío, que la mutuaria nunca vio, y su
  asunto trae el prefijo del reenvío. Por eso la respuesta sale sin `In-Reply-To`/`References` y con el asunto de un envío
  sin origen. Fuente: issue.md:16 (supuesto más simple); respuesta RF-69 · S2 («nunca a quien reenvió»); `01-spec-RF-69.md`
  S7 («RF-70 los ignora para un reenvío»).
- **S4 · Correo de origen:** los nombres son los que `01-spec-RF-69.md` §3 SÍ fija hoy para el dato que llena, y esta spec
  los usa tal cual: `messageId`, `asunto`, `de`, `responderA?`, `referencias?` y `deMiembro?` (`true` solo para un
  miembro; ausente si pasó por el mantenedor). La versión anterior de esta spec decía `reenviado`; se cambia por
  `deMiembro` para cerrar el cruce entre las dos specs del bloque (cada una remitía a la otra). Lo une INT-1.
- **S5 · Asunto:**
  - con origen de la mutuaria (sin `deMiembro: true`): «Re: » + el asunto, salvo que ya empiece por «re:» (sin importar
    mayúsculas), igual para los dos tipos;
  - sin origen o con reenvío de un miembro: `<CompareConfig.name> · <job.name>` para `conforme` y `Observaciones ·
    <job.name>` para `observaciones`.

  Hoy la pantalla arma «Visto bueno · …» u «Observaciones · …» según el cotejo (page.tsx:226). En el jurídico,
  `<CompareConfig.name>` es «Visto bueno del borrador de notaría» (`pack.ts:800`). Fuente: brevo-correo-entrada.md (fila
  «se envía … con el mismo asunto y `Re:`»), issue.md:16.
- **S6 · Textos nuevos:** la Spec no fija textos para RF-70 y el issue pide el supuesto más simple (issue.md:16). Todos
  van en tuteo y sin exclamaciones (skill `reglas-proyecto` §Mensajes):
  - errores del servidor: «Escribe el texto de la respuesta.», «Elige el tipo de respuesta.», «El cotejo no existe», «No
    se puede enviar desde la app: copia la respuesta o ábrela en tu programa de correo.» y «No pudimos enviar la
    respuesta. Vuelve a intentar en unos minutos.» (mismo molde que `M_ENVIO`, `plataforma/operadores.ts:62`);
  - pantalla: «Enviar respuesta», «Tipo de respuesta», «Enviando…», «Respuesta enviada.», «Enviada el … por …» y el
    texto lateral de C27;
  - bitácora: el `detail` «<nombre del cotejo> · conforme» o «<nombre del cotejo> · con observaciones».

  «Visto bueno» y «Con reparos» salen de la respuesta INT-1 · P1 y de las etapas de RF-67.
- **S7 · Rol:** «rol para aprobar» (RN-11) = editor o admin, el mismo que aprueba (`capabase.ts:1883`) y coteja
  (`capabase.ts:2111`). El `GET` solo pide sesión, porque muestra lo que el lector ya ve del trabajo.
- **S8 · Registro:** en el propio cotejo (`envios`, con el texto exacto sin recortar y su `tipo`) y un evento en la
  bitácora del trabajo, sin el texto ni las direcciones. Se permite más de un envío y cada uno queda registrado. Fuente:
  RF-70 («Queda registrado quién confirmó, cuándo y el texto exacto»), respuesta INT-1 · P1.
- **S9 · Tipo y hecho** (issue.md §Respuestas INT-1 · P1; `01-spec-RF-67.md` §5 «Forma fijada» y §3 NO): el tipo lo elige
  la persona en el diálogo (el cotejo solo lo sugiere) y el `POST` lo exige. El hecho se nombra con el id del cotejo:
  `conforme` → `reply-approved:<cotejo>` y `observaciones` → `reply-objected:<cotejo>`. Va en el 4.º parámetro del mismo
  `patchJob` que registra el envío. Qué etapa mueve lo dice el pack (RF-67 · C17), y la regla «solo hacia adelante» es de
  RF-67:
  - «Con reparos» → «Visto bueno dado» avanza;
  - un envío «con reparos» desde «Visto bueno dado» o más adelante no retrocede, y la corrección queda en manos de una
    persona («Una persona siempre puede corregir la etapa», INT-1 · P1).
- **S10 · Copiar y abrir siguen siempre:** la Spec los pide sin correo configurado y no pide quitarlos con él (RF-70).
- **Orden de construcción:** el bloque 1 (RF-67) deja `patchJob(..., facts)` y los disparadores del pack. Si al construir
  el bloque 3 el bloque 1 quedó PARCIAL sin ese parámetro, C10 y C23 (segunda búsqueda) no se pueden cumplir. Es un pendiente
  del bloque 1, no algo que se rehace aquí. RF-69, en este mismo bloque, llena `correo`: las pruebas de este archivo arman
  el cotejo con `correo` a mano y no dependen de la entrada de correo.
- **Por confirmar con la cuenta real** (issue.md:16; contraste en el PC del responsable, plan §5 C.3):

  | Dato | Supuesto para construir | Si no se cumple |
  |---|---|---|
  | `POST /v3/smtp/email` acepta `headers` con `In-Reply-To` y `References` | sí | se envía sin cabeceras, con «Re: » + asunto (brevo-correo-entrada.md) |
  | Acepta `replyTo` y `cc` | sí | ajuste del adaptador; los criterios del motor no cambian |
  | Acepta `sender.name` distinto por envío con el mismo remitente verificado | sí | el remitente sale sin nombre |
  | `MessageId` del aviso de entrada viene con `<…>` | se usa tal cual | se envuelve en `<…>` al armar las cabeceras |
  | El reenvío automático conserva el `From` de la mutuaria | sí; si no, y el `From` es de un miembro, RF-69 lo marca `deMiembro: true` y la respuesta va al `correoVistoBueno` (S1) | sin cambio aquí |

## 7. Preguntas abiertas
Ninguna. Las dos respuestas que tocan esta RF (RF-69 · S2 e INT-1 · P1) están aplicadas en S1, S3 y S9 y en C1, C3, C4,
C6, C8, C10, C14, C23 y C25. Lo que la Spec no dice va como supuesto S1–S10 (issue.md:16: «no dejes preguntas de producto
salvo que cambien el alcance»). Los cruces con otros bloques están alineados con las specs de RF-67 (el nombre del hecho y
`patchJob`) y RF-69 (los campos de `correo`, con `deMiembro`), y los une INT-1, que se rehace al final y debe citar los C
de esta versión (misma numeración C1–C30 que la anterior).

## 8. Fuera de la Spec
- Adjuntar a la respuesta el borrador o el documento generado: RF-70 no lo pide.
- Elegir o escribir destinatarios a mano, o agregar más copias: la Spec dice «a la vista», no editables.
- Seguir las respuestas que llegan después del envío (lectura, rebote): la Spec no lo pide, y la app no lee la casilla de
  nadie (RF-69, ADR-050).
- Recuperar el `Message-ID` original de la mutuaria dentro de un reenvío manual para responder en su cadena (S3).
