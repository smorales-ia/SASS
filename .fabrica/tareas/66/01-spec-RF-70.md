# Spec · tarea 66 · RF-70 · Responder el visto bueno

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 · **Bloque:** 3 de 7 (con RF-69)

## 1. Objetivo
Quien tiene rol para aprobar (editor o admin) puede enviar desde la pantalla Cotejo la respuesta al visto bueno, que ya
hoy se prepara y se puede editar: se envía solo después de confirmar, con los destinatarios a la vista, con el nombre de
la empresa como remitente, la respuesta dirigida a su correo, copia para ella y, si el cotejo vino de un correo recibido,
en la misma cadena. Cada envío queda registrado con quién, cuándo y el texto exacto. Sin correo configurado siguen
«Copiar respuesta» y «Abrir en mi correo».

## 2. Contexto (fuentes)
- Spec §1.14 · RF-70 (requisito completo). Spec §1.13 · RN-11 (nada sale de la app sin la aprobación de una persona con
  rol para aprobar). Spec §1.14 · RF-69 (el correo recibido que se responde: lo escribe el bloque 3, ver S4). Sin ⚠ en el
  mapa para RF-70 (`00-recepcion.md`, «Sin ⚠»).
- ADR-010 (nada se envía sin una persona) · ADR-045 (núcleo genérico, sin términos del rubro) · ADR-050 «Correo de visto
  bueno por reenvío» (la respuesta sale con el remitente de la app y respuesta dirigida al abogado).
- `capa_estructura_sass/06-plan-cierre-tandas.md` §4, fila «Respuesta a la mutuaria» (mismo supuesto que ADR-050).
- `capa_estructura_sass/referencias/brevo-correo-entrada.md` §«Por confirmar con la cuenta real» (fila `POST
  /v3/smtp/email` con `headers` `In-Reply-To`/`References`, `replyTo`, `cc`): la nube no llega a esa documentación; lo no
  comprobado va en la tabla «por confirmar» de §6, como pide el issue (issue.md:16).
- RO-118 (`docs/brain/reglas/capa-servidor.md`: fila en `RUTAS`, caso de aislamiento, rol antes de buscar o escribir) ·
  RO-110 (cuerpos acotados; aquí el cuerpo es JSON con sesión, resto conocido de `body()`) · RO-99
  (`docs/brain/reglas/tests.md`: pruebas que cuentan rutas, listadas en §4).
- Skills de proyecto: `reglas-proyecto` §Mensajes y §Regla D; `stack-app` (componentes existentes, 375 px).
- Issue #66, Notas (issue.md:16): «ningún correo sale sin confirmación de una persona»; «Lo que la Spec no dice se
  resuelve con el supuesto más simple, escrito en la spec»; «Lo genérico va en el núcleo sin términos del rubro».
- **Premisa medida (FA-48):** preparar y editar ya existe. El borrador sale de `approvalText` si todo calza o de las
  diferencias (`capabase_core/src/engine/capabase.ts:2162-2174`) y se guarda en `CompareResult.reply`
  (`capabase_core/src/types.ts:302-304`). La pantalla lo pone en un `Textarea` editable
  (`capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx:222,317`) con «Copiar respuesta» y
  «Abrir en mi correo» (`mailto` a `selectionSnapshots.mutuarias.correoVistoBueno`, page.tsx:225-227 y 319-336). **No
  existe:** envío desde la app, remitente con nombre, `replyTo`, `cc`, cabeceras de cadena ni registro del envío.
  `MensajeCorreo` solo tiene `para`, `asunto`, `texto` y `html` (`capabase_core/src/avisos/correo.ts:14-19`). El motor
  acepta un `correo` inyectado (`capabase.ts:255`). La pantalla dice hoy «…y la envías desde tu correo.» (page.tsx:185)
  y «Se responde en la misma cadena de correo.» (page.tsx:316), y ninguna de las dos se cumple con el envío nuevo.

## 3. Alcance
**SÍ**
- Núcleo, configuración del cotejo: `CompareConfig` admite un `destinatario` opcional, `"<catálogo>.<campo>"`, leído de
  `job.selectionSnapshots`. El pack jurídico lo pone solo en el cotejo `visto-bueno`: `"mutuarias.correoVistoBueno"`.
- Núcleo, datos del correo de origen: `CompareResult` admite `correo?` con `messageId`, `asunto`, `de`, `responderA?` y
  `referencias?`. Lo llena RF-69 (S4); RF-70 solo lo lee.
- Núcleo, respuesta preparada: `GET jobs/:id/compare/:cotejo/reply` devuelve `{ enviable, motivo, para, cc, responderA,
  remitente, asunto, enCadena }`, con destinatario, asunto y cadena según S1, S5 y S3.
- Núcleo, envío: `POST jobs/:id/compare/:cotejo/reply` con `{ texto }` pide cuenta activa y rol editor antes de buscar el
  trabajo. Envía un solo mensaje con el texto exacto recibido, a `para`, con `cc` y `responderA` = correo de quien
  confirma, nombre del remitente = nombre de la empresa y, si hay correo de origen, `In-Reply-To` y `References`.
  Después registra el envío en el cotejo (`envios`) y en la bitácora del trabajo.
- Núcleo, errores del envío: 403, 404, 400, 409 y 502 con sus textos (C8–C12). Ninguno escribe nada ni llama al correo,
  y el 502 no deja ningún registro.
- Núcleo, adaptador de correo: `MensajeCorreo` admite `cc`, `responderA`, `nombreRemitente` y `cabeceras`. Brevo los
  manda como `cc`, `replyTo`, `sender.name` y `headers`, y el webhook los suma a su JSON firmado. Un mensaje sin ellos
  sale igual que hoy, y la línea de consola no muestra esas direcciones completas.
- SDK: dos métodos en `api` para las dos rutas.
- Pantalla Cotejo: con `enviable` y rol de edición aparece «Enviar respuesta». Abre un diálogo con los destinatarios a la
  vista y confirmar envía (Regla D). El último envío se muestra, y «Copiar respuesta» y «Abrir en mi correo» siguen
  siempre. Cambia el texto lateral que promete lo que ya no es cierto, y la línea de la cadena se muestra solo con
  `enCadena`.
- Rutas en `RUTAS` con sesión, su caso de aislamiento y la tabla de solo lectura (RO-118, RO-99).

**NO**
- Cambiar cómo se prepara el borrador (texto fijo, diferencias o borrador sugerido, `capabase.ts:2162-2174`) ni qué se
  coteja o cuándo «calza»: eso es RF-68 (bloque 2 de esta tanda, Spec §1.14).
- Recibir el correo, el secreto de la dirección, los remitentes autorizados, asociar el adjunto, «Por asociar» y la
  limpieza a los 30 días: es RF-69 (bloque 3 de esta tanda, Spec §1.14). Aquí solo se lee `CompareResult.correo`.
- Mover la etapa de la operación al enviar («visto bueno dado», «con reparos»): lo decide RF-67 (bloque 1 de esta tanda,
  Spec §1.14), que puede leer `envios` (S8).
- Registrar ver, descargar o exportar, y la bitácora en Privacidad: es RF-75 (bloque 6 de esta tanda, Spec §1.14).
- RF-81, envío a la notaría (Spec §1.15): no es de este issue, que pide RF-67 a RF-75 (issue.md:14).
- Adjuntar documentos a la respuesta, editar o agregar destinatarios, programar o reintentar solo el envío.
- Cambiar «Copiar respuesta», «Abrir en mi correo» o su `mailto` (page.tsx:319-338).
- Cambiar cómo se elige el proveedor (`correoFromEnv`), variables nuevas, el panel de Railway o Doppler
  (`CORREO_REMITENTE` y `BREVO_API_KEY` ya existen).
- Dependencias nuevas o refactorizar el resto de la pantalla Cotejo o de `capabase.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `CompareConfig.destinatario?`, tipo del correo de origen y `CompareResult.correo?`, registro `CompareResult.envios?` (`por`, `en`, `para`, `cc`, `asunto`, `texto`), tipo de la respuesta preparada |
| `capabase_core/src/engine/respuesta.ts` | crear | funciones puras: destinatario, asunto, cabeceras de cadena y respuesta preparada (sin términos del rubro) |
| `capabase_core/src/engine/capabase.ts` | modificar | métodos de preparar y enviar la respuesta de un cotejo (cuenta activa, rol, registro con `patchJob`) |
| `capabase_core/src/avisos/correo.ts` | modificar | `MensajeCorreo` con `cc`, `responderA`, `nombreRemitente` y `cabeceras`; Brevo, webhook y consola |
| `capabase_core/src/api/handler.ts` | modificar | `GET` y `POST jobs/:id/compare/:cotejo/reply` |
| `capabase_core/src/api/rutas.ts` | modificar | las dos filas `emp(...)` |
| `capabase_core/src/client.ts` | modificar | dos métodos de `api` para preparar y enviar la respuesta |
| `capabase_core/test/respuesta.test.ts` | crear | C1–C12 |
| `capabase_core/test/correo.test.ts` | modificar | C13–C16 |
| `capabase_core/test/aislamiento/casos-respuesta.ts` | crear | casos `ajeno` de las dos rutas (C17) |
| `capabase_core/test/solo-lectura.test.ts` | modificar | la tabla y el conteo de mutaciones suman `POST jobs/:id/compare/:cotejo/reply` (C18; hoy fija 29 en la línea 222) |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `destinatario: "mutuarias.correoVistoBueno"` en el cotejo `visto-bueno` (C19) |
| `capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx` | modificar | botón, diálogo, último envío y los dos textos (C20–C24) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/66/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 (si toca una plantilla copia de producción) parte de la vigente
en la rama de integración y no borra elementos que esta spec no nombra (DF-066).

**Del cambio.** Datos de todos los casos del núcleo, inventados (RN-12). Empresa «Estudio Prueba». Editora
`editora@prueba.test`, rol editor. Trabajo «Operación Prueba» con `selectionSnapshots.mutuarias.correoVistoBueno` =
`mesa@mutuaria.test`. Pack de prueba con un cotejo `vb` (`name` «Visto bueno», `approvalText` «Se da visto bueno.»,
`destinatario` «mutuarias.correoVistoBueno») y otro `cbr` sin `destinatario`. Correo inyectado en el motor como doble con
`proveedor: "brevo"` y `enviar` espiado. Nunca un envío real.

- **C1** · Dado un cotejo `vb` todo calza, sin `correo` de origen · Cuando la editora llama a `GET
  jobs/<id>/compare/<cotejo>/reply` · Entonces 200 con `{ enviable: true, para: "mesa@mutuaria.test", cc:
  "editora@prueba.test", responderA: "editora@prueba.test", remitente: "Estudio Prueba", asunto: "Visto bueno · Operación
  Prueba", enCadena: false }`. Con el mismo cotejo y diferencias, `asunto` es «Observaciones · Operación Prueba».
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C1 · respuesta preparada sin correo de origen»
- **C2** · Dado un cotejo `vb` con `correo` = `{ messageId: "<vb-1@mutuaria.test>", asunto: "Borrador operación 1", de:
  "mesa@mutuaria.test", responderA: "respuestas@mutuaria.test", referencias: ["<hilo-0@mutuaria.test>"] }` · Cuando la
  editora llama al `GET` de C1 · Entonces `para` es «respuestas@mutuaria.test» (sin `responderA`, el `de`), `asunto` es
  «Re: Borrador operación 1» y `enCadena` es `true`. Con `asunto` «RE: Borrador operación 1», el asunto queda igual, sin
  un segundo «Re:».
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C2 · respuesta preparada en la cadena del correo recibido»
- **C3** · Dado (a) un cotejo `cbr` sin `correo` de origen y (b) un cotejo `vb` de un trabajo sin `selectionSnapshots` ·
  Cuando la editora llama al `GET` de C1 en cada caso · Entonces 200 con `enviable: false`, `motivo: "sin_destinatario"` y
  `para: null`.
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C3 · sin destinatario no se puede enviar»
- **C4** · Dado el motor con un correo de `proveedor: "consola"` y el cotejo de C1 · Cuando la editora llama al `GET` de C1
  · Entonces 200 con `enviable: false` y `motivo: "sin_correo"`. Una persona con rol lector recibe 200 con los mismos
  campos.
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C4 · sin correo configurado no se puede enviar»
- **C5** · Dado el cotejo de C1 · Cuando la editora llama a `POST jobs/<id>/compare/<cotejo>/reply` con `{ texto:
  "Estimados:\n\nTexto editado de prueba.\n" }` · Entonces 200 y `enviar` se llamó una vez con `para`
  «mesa@mutuaria.test», `cc` «editora@prueba.test», `responderA` «editora@prueba.test», `nombreRemitente` «Estudio
  Prueba», `asunto` «Visto bueno · Operación Prueba», `texto` idéntico al enviado (con su salto final) y `html` =
  `htmlCorreo(asunto, texto)`, sin `cabeceras`. El cotejo guardado tiene un solo elemento en `envios`, `{ por:
  "editora@prueba.test", en: <instante ISO>, para: "mesa@mutuaria.test", cc: "editora@prueba.test", asunto: "Visto bueno ·
  Operación Prueba", texto: <idéntico> }`, y su `reply` no cambia. La bitácora del trabajo suma un evento `{ action:
  "respuesta enviada", by: "editora@prueba.test", detail: "Visto bueno" }`.
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C5 · enviar con confirmación registra quién, cuándo y el texto»
- **C6** · Dado el cotejo de C2 · Cuando la editora llama al `POST` de C5 · Entonces `enviar` recibe `para`
  «respuestas@mutuaria.test», `asunto` «Re: Borrador operación 1» y `cabeceras` = `{ "In-Reply-To":
  "<vb-1@mutuaria.test>", "References": "<hilo-0@mutuaria.test> <vb-1@mutuaria.test>" }`. Sin `referencias`,
  `References` es «<vb-1@mutuaria.test>».
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C6 · la respuesta sale en la misma cadena»
- **C7** · Dado el cotejo de C1 enviado una vez · Cuando la editora llama de nuevo al `POST` con otro texto · Entonces
  `envios` tiene 2 elementos en orden de envío, cada uno con su texto.
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C7 · cada envío confirmado queda registrado»
- **C8** · Dado el cotejo de C1 y una persona con rol lector · Cuando llama al `POST` de C5 · Entonces 403 con `{ error:
  "Tu rol no permite esta acción" }`, `enviar` no se llamó, y el trabajo guardado es igual al de antes (sin `envios` y con
  la bitácora del mismo largo).
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C8 · el rol lector no envía»
- **C9** · Dado un trabajo de la empresa sin cotejo `cmp_inventado` · Cuando la editora llama al `POST` (y al `GET`) con
  ese cotejo · Entonces 404 con `{ error: "El cotejo no existe" }` y `enviar` no se llamó.
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C9 · un cotejo que no existe responde 404»
- **C10** · Dado el cotejo de C1 · Cuando la editora llama al `POST` con `{ texto: "   " }` (o sin `texto`) · Entonces 400
  con `{ error: "Escribe el texto de la respuesta." }`, `enviar` no se llamó y el trabajo no cambió.
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C10 · sin texto no se envía»
- **C11** · Dado (a) el motor con correo `consola` y el cotejo de C1, y (b) el motor `brevo` y el cotejo (a) de C3 ·
  Cuando la editora llama al `POST` de C5 · Entonces 409 con `{ error: "No se puede enviar desde la app: copia la respuesta
  o ábrela en tu programa de correo." }`, `enviar` no se llamó y el trabajo no cambió.
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C11 · sin correo o sin destinatario responde 409»
- **C12** · Dado el cotejo de C1 y `enviar` que rechaza con `Error("Brevo respondió 500")` · Cuando la editora llama al
  `POST` de C5 · Entonces 502 con `{ error: "No pudimos enviar la respuesta. Vuelve a intentar en unos minutos." }`, el
  cuerpo de la respuesta no contiene «Brevo respondió 500», el cotejo sigue sin `envios` y la bitácora no tiene «respuesta
  enviada».
  · **Verifica:** `capabase_core/test/respuesta.test.ts` › «C12 · si el proveedor falla no queda registro»
- **C13** · Dado `correoFromEnv` con Brevo (clave y remitente falsos) · Cuando `enviar` recibe un mensaje con `cc`
  «editora@prueba.test», `responderA` «editora@prueba.test», `nombreRemitente` «Estudio Prueba» y `cabeceras` `{
  "In-Reply-To": "<vb-1@mutuaria.test>", "References": "<vb-1@mutuaria.test>" }` · Entonces el JSON enviado a
  `https://api.brevo.com/v3/smtp/email` trae `sender` = `{ email: <remitente>, name: "Estudio Prueba" }`, `cc` = `[{
  email: "editora@prueba.test" }]`, `replyTo` = `{ email: "editora@prueba.test" }` y `headers` igual a esas `cabeceras`.
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C13 · brevo con copia, respuesta, nombre y cadena»
- **C14** · Dado Brevo · Cuando `enviar` recibe un mensaje solo con `para`, `asunto`, `texto` y `html` · Entonces el JSON
  no tiene las claves `cc`, `replyTo` ni `headers`, y `sender` es exactamente `{ email: <remitente> }`, como hoy.
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C14 · brevo sin campos nuevos envía lo de siempre»
- **C15** · Dado el webhook · Cuando `enviar` recibe el mensaje de C13 · Entonces el JSON firmado trae además `cc`,
  `responderA`, `nombreRemitente` y `cabeceras` con esos valores, y `X-Capabase-Firma` es el HMAC-SHA256 de ese cuerpo.
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C15 · webhook con copia, respuesta, nombre y cadena»
- **C16** · Dado el correo `consola` · Cuando `enviar` recibe el mensaje de C13 con `para` «mesa@mutuaria.test» ·
  Entonces la línea de `console.info` no contiene «editora@prueba.test» ni «mesa@mutuaria.test».
  · **Verifica:** `capabase_core/test/correo.test.ts` › «C16 · consola sin direcciones completas»
- **C17** · Dado `RUTAS` y la matriz de aislamiento · Cuando corre `capabase_core/test/aislamiento.test.ts` · Entonces
  `GET jobs/:id/compare/:cotejo/reply` y `POST jobs/:id/compare/:cotejo/reply` están en `RUTAS` con `sesion: true`, cada
  una con un caso `ajeno` en `capabase_core/test/aislamiento/casos-respuesta.ts`, y con la sesión de la empresa B sobre el
  trabajo de A ambas responden 404 sin cambiar nada de A.
  · **Verifica:** `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` en verde, más
  `capabase_core/test/respuesta.test.ts` › «C17 · las dos rutas están en RUTAS con sesión»
- **C18** · Dado una cuenta suspendida · Cuando corre la prueba de solo lectura · Entonces la lista de mutaciones llamadas
  incluye `POST jobs/:id/compare/:cotejo/reply` y responde 402 con el cuerpo de hoy, sin llamar a `enviar`.
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C1 · C8 · cuenta suspendida: toda mutación de trabajos,
  mantenedores, plantillas y equipo responde 402» en verde, con la ruta en su tabla
- **C19** · Dado el pack jurídico · Cuando se busca el destinatario de los cotejos · Entonces solo `visto-bueno` lo tiene.
  · **Verifica:** `rg -n -g '!.fabrica' 'destinatario: "mutuarias.correoVistoBueno"' capausuario_nicho_juridico/lib/pack.ts`
  → exactamente 1 línea, dentro del objeto con `id: "visto-bueno"`
- **C20** · Dado la pantalla Cotejo de un cotejo con `enviable: true` y rol de edición · Cuando la persona pulsa «Enviar
  respuesta» · Entonces se abre un diálogo (`AlertDialog` de `components/ui/alert-dialog.tsx`) titulado «Enviar
  respuesta». Muestra «Para», «Copia», «Responder a», «Remitente» y «Asunto» con los valores del `GET`, y tiene «Cancelar»
  y «Enviar». Sin `enviable` o con rol lector, el botón «Enviar respuesta» no aparece.
  · **Verifica:** `rg -n -g '!.fabrica' 'Enviar respuesta|Responder a|Remitente|AlertDialog' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx'`
  → aparecen las cuatro, y una lectura del archivo muestra el botón condicionado a `enviable` y `canEdit` (vitest no
  monta componentes en este nicho: no hay `*.test.tsx`)
- **C21** · Dado el diálogo de C20 · Cuando la persona pulsa «Enviar» · Entonces mientras el envío está en vuelo el botón
  dice «Enviando…» (U+2026) y está deshabilitado, al igual que «Cancelar». Si sale bien, el diálogo se cierra, aparece el
  aviso «Respuesta enviada.» y la tarjeta muestra «Enviada el <fecha> por <correo>» del último elemento de `envios`. Si
  falla, el botón vuelve a «Enviar» habilitado y el mensaje del servidor (p. ej. el de C12) se muestra en un `Alert`
  dentro del diálogo, sin texto técnico (skill `reglas-proyecto` §Regla D y §Mensajes).
  · **Verifica:** `rg -n -g '!.fabrica' 'Enviando…|Respuesta enviada\.|Enviada el|disabled=' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx'`
  → aparecen las tres frases y `disabled=` ligado al estado en vuelo
- **C22** · Dado la pantalla Cotejo · Cuando se lee el texto lateral · Entonces dice «El sistema no envía nada por su
  cuenta. Tú revisas la respuesta, la ajustas y decides cuándo sale.» y ya no dice «la envías desde tu correo».
  · **Verifica:** `rg -n -g '!.fabrica' 'decides cuándo sale|la envías desde tu correo' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx'`
  → solo la línea con «decides cuándo sale»
- **C23** · Dado un cotejo con `enCadena: false` · Cuando se ve la tarjeta «Respuesta propuesta» · Entonces la frase «Se
  responde en la misma cadena de correo.» no se muestra. Con `enCadena: true`, sí.
  · **Verifica:** lectura de `capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx`: la frase está
  dentro de una condición sobre `enCadena`
- **C24** · Dado cualquier cotejo y cualquier configuración de correo · Cuando se ve la tarjeta «Respuesta propuesta» ·
  Entonces siguen «Copiar respuesta» y «Abrir en mi correo» con su `mailto` de hoy. A 375 px la tarjeta y el diálogo no se
  desbordan en horizontal (botones en `flex-wrap`, direcciones con quiebre de línea).
  · **Verifica:** `rg -n -g '!.fabrica' 'Copiar respuesta|Abrir en mi correo|href=\{mailto\}' 'capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx'`
  → las tres siguen; el ancho se mira en las capturas del PR a 375 px
- **C25** · Dado el módulo nuevo del núcleo · Cuando se buscan términos del rubro · Entonces no hay ninguno (ADR-045).
  · **Verifica:** `rg -n -i -g '!.fabrica' 'mutuari|visto bueno|abogad|notar|conservador|escritura' capabase_core/src/engine/respuesta.ts`
  → sin salida

## 6. Riesgos y supuestos
- **Riesgo de datos (irreversible):** un correo real a un tercero no se deshace. Por eso el envío exige el `POST` explícito
  tras el diálogo, rol editor y cuenta activa, y nunca se reintenta solo. En la base solo escribe el registro del trabajo
  (`comparisons[].envios` y un evento en `audit`, con `patchJob`), después de un envío que salió bien. Las pruebas usan un
  correo doble inyectado (`capabase.ts:255`) y `fetch` simulado; nunca Brevo real ni la base de producción.
- **Seguridad:** el destinatario lo decide el servidor (snapshot del trabajo o correo de origen), no la petición, así que
  la app no sirve para escribir a cualquier dirección. El rol se exige antes de buscar el trabajo (RO-118), lo ajeno
  responde 404, y la sesión de soporte (lector) queda fuera del `POST`. El 502 no devuelve el mensaje del proveedor, y
  los logs no llevan direcciones completas. El cuerpo es JSON con sesión: resto conocido de RO-110 (`body()` sin tope),
  que esta tarea no cambia.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/**`, `capabase_core/src/api/**` y
  `capabase_core/src/avisos/**` (`riesgo.reglas_proyecto` de `factory.config.json`: motor común, API y permisos, «correos
  reales a personas»). Ningún archivo de despliegue ni variable nueva.
- **S1 · Destinatario:** si el cotejo trae `correo` de origen, se responde a su `responderA` o, sin él, a su `de`. Si no,
  al valor de `CompareConfig.destinatario` en `selectionSnapshots` cuando tiene forma de correo. Sin ninguno,
  `sin_destinatario`. Un solo destinatario, a la vista y no editable: la Spec pide «destinatarios a la vista» y no
  edición (RF-70). Fuente: RF-70, `pack.ts:549` («Correo desde el que piden el visto bueno»), issue.md:16 (supuesto más
  simple).
- **S2 · Remitente:** correo de `CORREO_REMITENTE` (el de hoy) con nombre = `s.org.name` («nombre del estudio» en el
  núcleo genérico). `responderA` y `cc` = correo de quien confirma. Fuente: RF-70, ADR-050, plan §4.
- **S3 · «Sin correo configurado»** = el adaptador quedó en `consola` (`correo.ts:34-46`). Fuente: `correo.ts:1-5`.
- **S4 · Correo de origen (RF-69, mismo bloque 3):** RF-69 guarda en el cotejo que asocia `correo = { messageId, asunto,
  de, responderA?, referencias? }`, con `messageId` tal como llega (`MessageId` de Brevo) y `referencias` desde la
  cabecera `References` del aviso. Si la spec de RF-69 los nombra distinto, el bloque 3 usa los nombres de RF-69 y estos
  criterios miden el mismo comportamiento. INT-1 lo une. Fuente: `brevo-correo-entrada.md` §«Lo que llega».
- **S5 · Asunto:** con origen, «Re: » + asunto, salvo que ya empiece por «re:» (sin importar mayúsculas). Sin origen,
  `<CompareConfig.name> · <job.name>` si todo calza y `Observaciones · <job.name>` si no (hoy la pantalla arma «Visto
  bueno · …» / «Observaciones · …», page.tsx:226). Fuente: brevo-correo-entrada.md (fila «se envía … con el mismo asunto
  y `Re:`»), issue.md:16.
- **S6 · Textos nuevos:** «Escribe el texto de la respuesta.», «El cotejo no existe», «No se puede enviar desde la app:
  copia la respuesta o ábrela en tu programa de correo.», «No pudimos enviar la respuesta. Vuelve a intentar en unos
  minutos.» (mismo molde que `M_ENVIO`, `plataforma/operadores.ts:62`), «Enviar respuesta», «Enviando…», «Respuesta
  enviada.», «Enviada el … por …» y el texto lateral de C22. La Spec no fija textos para RF-70 y el issue pide el
  supuesto más simple (issue.md:16). Tuteo, sin exclamaciones (skill `reglas-proyecto` §Mensajes).
- **S7 · Rol:** «rol para aprobar» (RN-11) = editor o admin, el mismo que aprueba (`capabase.ts:1883`) y coteja
  (`capabase.ts:2111`). El `GET` solo pide sesión, porque muestra lo que el lector ya ve del trabajo.
- **S8 · Registro:** en el propio cotejo (`envios`, texto exacto, sin recortar) y un evento en la bitácora del trabajo,
  sin el texto ni las direcciones. Se permite más de un envío y cada uno queda registrado. RF-67 puede leer `envios` como
  «hecho registrado» para la etapa. Fuente: RF-70 («Queda registrado quién confirmó, cuándo y el texto exacto»).
- **S9 · Copiar y abrir siguen siempre:** la Spec los pide sin correo configurado y no pide quitarlos con él (RF-70).
- **Por confirmar con la cuenta real** (issue.md:16; contraste en el PC del responsable, plan §5 C.3):

  | Dato | Supuesto para construir | Si no se cumple |
  |---|---|---|
  | `POST /v3/smtp/email` acepta `headers` con `In-Reply-To` y `References` | sí | se envía sin cabeceras, con «Re: » + asunto (brevo-correo-entrada.md) |
  | Acepta `replyTo` y `cc` | sí | ajuste del adaptador; los criterios del motor no cambian |
  | Acepta `sender.name` distinto por envío con el mismo remitente verificado | sí | el remitente sale sin nombre |
  | `MessageId` del aviso de entrada viene con `<…>` | se usa tal cual | se envuelve en `<…>` al armar las cabeceras |
  | El reenvío del cliente conserva el `From` de quien pidió el visto bueno | sí (RF-69 acepta remitentes autorizados) | la respuesta iría a quien reenvió; se corrige en RF-69 |

## 7. Preguntas abiertas
Ninguna. Lo que la Spec no dice va como supuesto S1–S9 (issue.md:16: «no dejes preguntas de producto salvo que cambien el
alcance»). Los dos cruces con otros bloques (S4 con RF-69 y S8 con RF-67) son técnicos y los une INT-1.

## 8. Fuera de la Spec
- Adjuntar a la respuesta el borrador o el documento generado: RF-70 no lo pide.
- Elegir o escribir destinatarios a mano, o agregar más copias: la Spec dice «a la vista», no editables.
- Seguir las respuestas que llegan después del envío (lectura, rebote): no lo pide la Spec, y la app no lee la casilla de
  nadie (RF-69, ADR-050).
