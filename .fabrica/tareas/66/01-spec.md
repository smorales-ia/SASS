# Spec · bloque 7/7 · integración (tarea 66)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 7/7 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 66 · INT-1 · Integración de la tanda «cierre 4 · visto bueno, informe final y seguimiento» (bloque 7)

Estado: LISTA

- **Interfaz:** APP (núcleo `capabase_core`, paquete `@capabase/estructura` y nicho jurídico) · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 (tanda, `· solo INT-1`, bloque 7 de 7)
- **Rehecha con las «Respuestas» del issue** (DF-047): INT-1 · P1, P2 y P3 mandan sobre la versión de la fase specs, y
  RF-69 · S2 cambia a quién va la respuesta de un reenvío. Ninguna pregunta de la versión anterior sigue abierta. Une las
  specs hermanas tal como quedaron rehechas el 24-dic-2026.

## 1. Objetivo
Probar juntos, sobre un mismo motor y con el pack jurídico real, los caminos que los bloques 1 a 6 construyen por
separado. Una operación nace y se genera, y recibe el visto bueno por correo: primero de la mutuaria y después reenviado
por la abogada. Se responde y pasa **sola** por sus etapas hasta «Informe final listo», por los hechos que fijó el
responsable. Además avisa sus plazos al responsable asignado, se sigue por enlace sin datos personales, se exporta y se
reporta, deja rastro de quién vio o descargó y al final se borra o se anonimiza llevándose sus correos, enlaces y
archivos. Lo notan los abogados (admin, editor y lector) del nicho jurídico y quien recibe el enlace de seguimiento.

## 2. Contexto (fuentes)
- **Specs de la tanda** (todas `Estado: LISTA`, rehechas con las Respuestas y leídas completas el 24-dic-2026):
  `01-spec-RF-67.md` y `01-spec-RF-71.md` (bloque 1, base), `01-spec-RF-68.md` (2), `01-spec-RF-69.md` y
  `01-spec-RF-70.md` (3), `01-spec-RF-72.md` (4), `01-spec-RF-73.md` (5), `01-spec-RF-74.md` y `01-spec-RF-75.md` (6).
  Cada criterio de abajo cita los que une («RF-xx · Cn»), con la numeración de esas versiones.
- **Spec §1.14** (por el mapa: línea 198, 14 líneas; RF-67 a RF-75 en 202–210, sin ⚠). **Spec §1.13**: RN-11 (nada sale
  sin la aprobación de una persona con rol para aprobar) y RN-12 (solo muestras ficticias). **Spec §1.4** RF-13 (toda
  mutación de trabajos con la cuenta suspendida responde 402). **Spec §1.15** RF-77 («nunca borra ni pisa un archivo que no
  creó»).
- **Respuestas del issue** que aplica esta spec (issue.md §Respuestas):
  - **INT-1 · P1:** la etapa avanza sola por cuatro hechos. Correo de visto bueno cotejado → «En visto bueno». Respuesta
    enviada por una persona → «Visto bueno dado» o «Con reparos», según el tipo que confirmó (no solo por el cotejo).
    Carátula guardada → «En el Conservador». Informe definitivo generado → «Informe final listo». Desde «Con reparos», un
    nuevo correo cotejado vuelve a «En visto bueno». Una persona siempre puede corregir la etapa. Se aplica en C2, C3 y C4.
  - **INT-1 · P2:** «lista exportada», una sola línea por exportación. Se aplica en C6.
  - **INT-1 · P3:** el aviso va al responsable asignado de RF-67 y, si no hay, a quien creó la operación. Se aplica en C2,
    C3 y C7.
  - **RF-69 · S2:** se acepta como remitente a un miembro editor o admin verificado. Su respuesta va al `correoVistoBueno`
    de la mutuaria de la operación, nunca a quien reenvió, y si no lo tiene, `sin_destinatario`. Se aplica en C1 y C3.
  - **RF-74 · P2:** exportar exige editor o admin; **RF-75 · P2:** las vistas repetidas en 10 minutos dejan una línea y
    las descargas siempre. Se aplican en C5, C6 y C11.
- **Lo que las hermanas dejan a esta** (Grep `INT-1` y `→ #66` en `01-spec-RF-*.md`, 24-dic-2026):
  - `01-spec-RF-68.md` §3 NO deja a INT-1 «Mover la etapa de la operación cuando un correo se coteja o se responde». Ese
    código lo construyen RF-69 (§3 SÍ «Hecho de la etapa») y RF-70 (§3 SÍ «hecho de la etapa»), con el mecanismo de RF-67.
    Aquí entra al SÍ como prueba de punta a punta (C2, C3).
  - `01-spec-RF-67.md` §6: «el bloque 3 usa el de aquí y lo prueba INT-1 de punta a punta». `01-spec-RF-70.md` §7 pide
    que INT-1 cite sus C1–C30. `01-spec-RF-69.md` S7 y S8 piden lo mismo para `correo.deMiembro` y
    `compare-inbound:<cotejo>`. Va en C1–C4.
  - `01-spec-RF-73.md` S9 (la etapa real en la vista pública) y `01-spec-RF-74.md` S10 (columnas de etapa, `stage`, vista
    mensual) se prueban aquí si el bloque 1 queda parcial. Van en C6, C8 y C10.
  - `01-spec-RF-75.md` S6 (correos y enlaces de la operación borrados con ella) va en C9 y C10.
  - La unión `ReplyTo`/`References` que la versión anterior de esta spec construía ya está en el SÍ de RF-69 («Datos de
    origen en el cotejo», C10): aquí solo se prueba.
- **Costuras medidas entre specs (FA-48, 24-dic-2026; técnicas, para el director):**
  - `capabase_core/test/solo-lectura.test.ts:222` fija hoy `toHaveLength(29)`. Al cerrar la tanda: 29 + 3 (RF-71 · C14) +
    2 (RF-69 · C23) + 1 (RF-70 · C22) + 1 (RF-72 · C5) + 2 (RF-73 · C22) = **38**. RF-69, RF-70 y RF-73 lo fijan relativo
    a lo anterior, pero **RF-72 · C5 y su §4 dicen «29 → 30»**, y en serie el bloque 4 parte de 35 y debe dejar 36 (§6).
  - RF-72 ya no fija el último lugar de `TAREAS` ni el total del catálogo (su C8 y C12); RF-74 · C11 y C14 fijan
    `resumen_mensual` al final y 25 eventos. No chocan.
  - RF-74 · C4 y RF-75 · C5 ya dicen las dos «lista exportada» (Respuesta INT-1 · P2): sin choque.
  - `enlaces_seguimiento` es por empresa en RF-73 y RF-75 (`COLECCIONES_DE_TRABAJO`, RF-75 · C9): sin choque.
- **Código medido (24-dic-2026; ningún bloque construido):** `capausuario_nicho_juridico/tests/flujo-escritura.test.ts:33-128`
  (operación «Camila Rojas Muñoz», revisión de muestra `:58-72` que cambia `comprador.profesion` de «CONDUCTOR» a
  «empleada», matriz `plantillas/escritura-compraventa-mutuo.docx` vigente `:83-96`) ·
  `capausuario_nicho_juridico/scripts/generar-muestras.mjs:26` (comprador ficticio «CAMILA ANDREA ROJAS MUÑOZ», RUT
  15.678.234-3) · `capausuario_nicho_juridico/tests/cierre3-integracion.test.ts` (arnés: motor con el pack real,
  `createHandlers`, `unstable_doesMiddlewareMatch`) · `capausuario_nicho_juridico/lib/pack.ts:799-800` (cotejo
  `visto-bueno`, nombre «Visto bueno del borrador de notaría») · `capausuario_nicho_juridico/middleware.ts:25` · mensajes
  del núcleo «Tu sesión terminó. Vuelve a entrar.» (`capabase_core/src/api/handler.ts:771`) y «Tu rol no permite esta
  acción» (`capabase_core/src/engine/capabase.ts:737`). El nicho no tiene entorno DOM (sin `jsdom`).
- **Skills:** `reglas-proyecto` (pruebas del núcleo en `capabase_core/test/`; mensajes canónicos; `src/engine/**` y
  `src/api/**` riesgo alto) · `plataforma-datos` (no hay tabla de auditoría propia: el rastro es `job.audit`, la bitácora
  de la empresa, `avisos` y `tareas_corridas`) · `stack-app` (375 px).
- ADR-002 · ADR-009 · ADR-010 · ADR-045 · ADR-050 · RO-99 · RO-106 · RO-110 · RO-118.

## 3. Alcance
**SÍ**
- Dos archivos de prueba de integración: uno nuevo del núcleo (pack de prueba sin términos de un rubro) y uno nuevo del
  nicho jurídico con su pack real.
- **Estados:** C2, C3, C4, C9, C10. **Documentos:** C1, C5, C6, C7, C15. **Permisos:** C8, C11, C12. **Navegación:** C13,
  C14. **Coherencia de la tanda:** C16–C19.
- Probar de punta a punta que el correo cotejado, la respuesta enviada con su tipo, la carátula guardada y el informe
  definitivo mueven solos la etapa. También que un correo nuevo vuelve de «Con reparos» y que una persona la corrige
  (Respuesta INT-1 · P1; lo deja `01-spec-RF-68.md` §3 NO → #66 INT-1; lo construyen RF-67, RF-69, RF-70 y RF-71).
- Probar que un reenvío de un miembro responde a la mutuaria de la operación y nunca a quien reenvió (Respuesta RF-69 ·
  S2) y que el aviso del correo y el de vencimiento van al responsable asignado (Respuesta INT-1 · P3).
- Dejar en 38 la cuenta de mutaciones de `solo-lectura.test.ts` si los bloques no la dejaron así (fila condicional de §4).

**NO**
- Rehacer un bloque o repetir sus criterios uno por uno: cada bloque los prueba en su archivo. Un criterio de aquí que
  falla por un bloque se informa como de ese bloque (S5), salvo la fila condicional de §4.
- Construir aquí los hechos de etapa, el tipo de respuesta, el destinatario de un reenvío o el destinatario de los avisos:
  están en el SÍ de RF-67, RF-69, RF-70, RF-71 y RF-72 (§2). Si faltan, es un pendiente del bloque que los tiene.
- Rutas, textos de pantalla, colecciones, eventos de aviso o dependencias nuevas; cambios en `package.json`, lockfile,
  `middleware.ts`, `next.config.ts` o `railway.json`.
- Pruebas de pantalla con DOM en el nicho (agregar `jsdom` es una dependencia nueva): las pantallas se miden por su fuente
  (C14) y su lógica ya está en los `lib/*.test.ts` de cada bloque.
- El nicho genérico, la carpeta del cliente por conector (RF-77, tanda 5), editar las specs de los bloques o la Spec
  (`docs/_md/`).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/integracion-cierre4.test.ts` | crear | C1, C2 y C17 |
| `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` | crear | C3–C15 |
| `capabase_core/test/solo-lectura.test.ts` | modificar | solo si al llegar aquí no dice `toHaveLength(38)` o le falta en su tabla una de las 9 mutaciones de C17 (S6) |

C16, C18 y C19 se miden con comandos. Si otro archivo hace falta para unir, el constructor lo avisa antes (FA-128).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 (los de toda la tanda) y de la carpeta de la tarea · CE2 ninguna línea agregada con
un secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos del núcleo (C1, C2)**, inventados (RN-12): el entorno, la empresa, las personas (`editor@prueba.test` editor
verificado, `admin@prueba.test`, `lector@prueba.test`), «Operación Prueba» (plantilla `doc`, `assignee` = id del editor,
en `inicio`), `aviso(x)` y el `fetch` simulado de `01-spec-RF-69.md` §5 (dominio `entrada.prueba`, secreto
`"s".repeat(40)`, `BREVO_API_KEY` `"k".repeat(20)`, `CAPABASE_APP_URL` `https://app.prueba`, emisor `vb@emisor.prueba`).
El pack es el de prueba de esa §5 (sin `destinatario` en el cotejo `rev`), con dos disparadores más en sus etapas:
`con_obs` «Con observaciones» con `enters: [{ on: "reply-objected:rev" }]` y `cerrado` «Cerrado» con `enters: [{ on:
"reply-approved:rev" }]`. El correo del motor va inyectado como doble con `proveedor: "brevo"` y `enviar` espiado
(`01-spec-RF-70.md` §5). Nunca hay un envío real. «Envío de respuesta» = llamada a `enviar` cuyo `asunto` no es el de un
aviso del catálogo.

*Núcleo (`capabase_core/test/integracion-cierre4.test.ts`)*
- **C1** · Dado (a) `aviso({ ReplyTo: { Address: "respuestas@emisor.prueba" }, Headers: { References:
  "<hilo-0@emisor.prueba>" } })`, que se coteja solo en «Operación Prueba» (RF-69 · C7), y (b) un segundo aviso con
  `MessageId` `<m2@emisor.prueba>`, `Subject` «RV: Borrador», `From` `{ Address: "editor@prueba.test" }` y `ReplyTo` `{
  Address: "editor@prueba.test" }`, que también se coteja solo (RF-69 · C11) · Cuando el editor pide `GET
  jobs/:id/compare/<cotejo>/reply` de cada cotejo y después `POST jobs/:id/compare/<cotejo>/reply` con `{ "texto": "Texto
  de prueba.", "tipo": "conforme" }` · Entonces:
  - en (a), el `GET` responde 200 con `enviable: true`, `para` «respuestas@emisor.prueba», `asunto` «Re: Borrador»,
    `enCadena: true` y `remitente` «Empresa Prueba». El `POST` responde 200 y `enviar` recibe una sola llamada con `para`
    «respuestas@emisor.prueba», `asunto` «Re: Borrador», `cabeceras` `{ "In-Reply-To": "<m1@emisor.prueba>",
    "References": "<hilo-0@emisor.prueba> <m1@emisor.prueba>" }`, `cc` y `responderA` «editor@prueba.test» y
    `nombreRemitente` «Empresa Prueba»;
  - en (b), el cotejo trae `correo.deMiembro: true` y no trae `correo.responderA`. El `GET` responde 200 con `enviable:
    false`, `motivo: "sin_destinatario"` y `para: null`, y el `POST` responde 409 `{ "error": "No se puede enviar desde la
    app: copia la respuesta o ábrela en tu programa de correo." }`;
  - en total hay un solo envío de respuesta. Ninguna llamada a `enviar` va a «editor@prueba.test» como `para`, y ninguna
    respuesta del servidor contiene `"s".repeat(40)`.

  · **Respuesta:** issue.md §Respuestas RF-69 · S2 («nunca a quien reenvió; si no lo tiene, sin_destinatario»)
  · **Integración:** documentos — une RF-69 · C7, C10 y C11 con RF-70 · C2, C3, C4, C6, C7 y C15 (el correo recibido y
  su respuesta: en la misma cadena si vino de la mutuaria; si lo reenvió un miembro, nunca de vuelta a él)
  · **Verifica:** `capabase_core/test/integracion-cierre4.test.ts` › «C1 · el visto bueno recibido se responde en su cadena y un reenvío nunca vuelve a quien reenvió»
- **C2** · Dado «Operación Prueba» en `inicio` · Cuando, en este orden: (1) llega `aviso({})`; (2) el editor envía la
  respuesta de ese cotejo con `tipo: "observaciones"`; (3) llega otro aviso igual con `MessageId` `<m3@emisor.prueba>`;
  (4) el editor envía la respuesta del cotejo de (3) con `tipo: "conforme"`; (5) llega un tercer aviso con `MessageId`
  `<m4@emisor.prueba>`; (6) el editor hace `PATCH jobs/:id` con `{ "stage": "inicio" }` · Entonces:
  - tras cada paso la etapa es, en orden, `en_rev`, `con_obs`, `en_rev`, `cerrado`, `cerrado` e `inicio`;
  - `stageHistory.map(e => e.stage)` es `["inicio", "en_rev", "con_obs", "en_rev", "cerrado", "inicio"]`, con `by`
    «editor@prueba.test» en la 1.ª y la 6.ª y «sistema» en las otras;
  - las entradas de `job.audit` con `action` «etapa» tienen, en orden, los `detail` «Inicio → En revisión», «En revisión
    → Con observaciones», «Con observaciones → En revisión», «En revisión → Cerrado» y «Cerrado → Inicio»;
  - el trabajo tiene 3 cotejos `rev`: el 1.º con un `envios` de `tipo` «observaciones», el 2.º con uno de `tipo`
    «conforme» y el 3.º sin `envios`;
  - `app.avisos.listar(org, <id del editor>)` trae 3 avisos `trabajo_listo` y la del admin, ninguno.

  · **Respuesta:** issue.md §Respuestas INT-1 · P1 (los dos hechos del correo y la respuesta, la vuelta desde reparos y
  la corrección por una persona) e INT-1 · P3
  · **Integración:** estados — une RF-67 · C7 y C9 con RF-69 · C12 y C13 y RF-70 · C10 (el ciclo de revisión en el
  núcleo, sin términos de un rubro)
  · **Verifica:** `capabase_core/test/integracion-cierre4.test.ts` › «C2 · correo y respuesta llevan la etapa y vuelve desde observaciones»

**Datos del nicho (C3–C15)**, con `capausuario_nicho_juridico/lib/pack.ts` real: `Capabase` con `MemoryStore`,
`LocalStorage` en carpeta temporal, `LocalGateway` (sin IA ni red), el correo doble de arriba y el entorno de C1 con
`vb@mutuaria.prueba` como remitente de la mutuaria.
- **Empresa y personas:** «Empresa Prueba», registrada con `app.register` por su admin `admin@prueba.test`. Se suman
  `editora@prueba.test` (editor, invitación aceptada, correo verificado) y `lector@prueba.test` (lector). Aparte está la
  empresa B «Otra Prueba» con `admin-b@prueba.test`.
- **Mutuaria:** la de la semilla, «Administradora de Mutuos Ejemplo S.A.». El admin le pone `correoVistoBueno`
  «vb@mutuaria.prueba» **antes** de crear operaciones (RF-69 · C26).
- **Matriz:** `plantillas/escritura-compraventa-mutuo.docx`, subida para la mutuaria y dejada `vigente`.
- **Muestras:** los 4 archivos de `muestras/Operación de ejemplo` que no empiezan con «Borrador» ni «Inscripciones».
  **Revisión de muestra** = `tests/flujo-escritura.test.ts:58-72`. **Borrador** = `muestras/Operación de
  ejemplo/Borrador notaría con diferencia - Rojas Muñoz.pdf`. **CBR** = `muestras/Operación de ejemplo/Inscripciones CBR
  ejemplo - Rojas Muñoz.pdf`.
- **Llamadas:** las rutas van por `createHandlers(app)` con la cookie de cada sesión y `Origin`. Sin cookie, una ruta con
  sesión responde 401 `{ "error": "Tu sesión terminó. Vuelve a entrar." }`.

*Nicho jurídico (`capausuario_nicho_juridico/tests/cierre4-integracion.test.ts`; C4 a C9 parten de M como la deja el
criterio anterior; C10 y C11 arman su propio motor con estos mismos datos)*
- **C3** · Dado la matriz vigente · Cuando, en este orden: (1) el admin crea la operación M `escritura` «Camila Rojas
  Muñoz» con la mutuaria y el proyecto de la semilla y hace `PATCH jobs/<M>` `{ "assignee": <id de la editora> }`; (2) la
  editora le agrega las muestras y la procesa hasta `pendiente_revision`; (3) aplica la revisión de muestra y la aprueba
  hasta `generada`; (4) llega `POST entrada/correo/<secreto>` desde `vb@mutuaria.prueba`, con `MessageId`
  `<m1@mutuaria.prueba>`, `Subject` «Borrador Rojas» y el adjunto `borrador.pdf` (el `fetch` de su `DownloadToken`
  responde los bytes del Borrador); (5) la editora envía la respuesta de ese cotejo con `{ "texto": <su reply>, "tipo":
  "observaciones" }`; (6) llega otro aviso con el mismo adjunto, reenviado por la editora (`From` `{ Address:
  "editora@prueba.test" }`, `MessageId` `<m2@prueba.test>`, `Subject` «RV: Borrador Rojas»); (7) la editora envía la
  respuesta del cotejo de (6) con `tipo: "conforme"` · Entonces:
  - **etapa por paso:** tras (1) `stage` es «en_preparacion» con `assignee` = id de la editora; tras (2), «por_revisar»;
    tras (3), «escritura_lista»; tras (4), «en_visto_bueno»; tras (5), «con_reparos»; tras (6), «en_visto_bueno»; tras
    (7), «visto_bueno_dado»;
  - **cotejo de (4):** M tiene 1 cotejo `visto-bueno` con `mailId` y `correo` `{ messageId: "<m1@mutuaria.prueba>",
    asunto: "Borrador Rojas", de: "vb@mutuaria.prueba" }`, sin `deMiembro`. Todas sus claves están en la lista de RF-68 ·
    C10 y `credito.monto` no es `match`. Tras (4), `GET stats` trae `byStage.en_visto_bueno` 1, y `gruposInicio` de
    `lib/etapas.ts` con ese `byStage` da «Vistos buenos pendientes» con 1;
  - **respuesta de (5):** su `GET` da `para` «vb@mutuaria.prueba», `tipo` «observaciones», `asunto` «Re: Borrador Rojas» y
    `enCadena: true`. El envío de respuesta de (5) trae `cabeceras["In-Reply-To"]` «<m1@mutuaria.prueba>» y `cc`
    «editora@prueba.test»;
  - **reenvío de (6) y respuesta de (7):** el cotejo de (6) trae `correo.deMiembro: true`. Su `GET` da `para`
    «vb@mutuaria.prueba», `enCadena: false` y `asuntos.conforme` «Visto bueno del borrador de notaría · Camila Rojas
    Muñoz». El envío de respuesta de (7) va a «vb@mutuaria.prueba», con ese asunto y sin `cabeceras`. M llega a
    «visto_bueno_dado» aunque `credito.monto` del cotejo de (6) no es `match`;
  - **avisos:** `app.avisos.listar(org, <id de la editora>)` trae 2 avisos `trabajo_listo`, cuyo cuerpo termina en
    «/operaciones/<M>/visto-bueno.». La lista del admin, que creó M, no trae ninguno;
  - **bitácora de M:** `job.audit` trae, en este orden entre ellos, un «cotejo» con `by` «correo de entrada», una
    «respuesta enviada» con `by` «editora@prueba.test» y `detail` «Visto bueno del borrador de notaría · con
    observaciones», otro «cotejo» con `by` «correo de entrada» y otra «respuesta enviada» con `detail` «Visto bueno del
    borrador de notaría · conforme»;
  - **carpeta:** `GET jobs/<M>/folder` lista lo mismo tras (7) que tras (3) (RN-11).

  · **Respuesta:** issue.md §Respuestas INT-1 · P1 («según el tipo de respuesta que confirmó, no solo por el cotejo»;
  vuelta desde «Con reparos»), INT-1 · P3 y RF-69 · S2
  · **Integración:** estados — une RF-67 · C2, C12, C17, C18 y C21 con RF-68 · C10 y C13, RF-69 · C25, C26 y C27, y
  RF-70 · C2, C3, C6, C7, C8, C10 y C23 (el servidor decide la etapa por los hechos y la UI la muestra)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C3 · el visto bueno por correo, sus respuestas y el reenvío de la abogada llevan la operación a Visto bueno dado»
- **C4** · Dado M al final de C3 · Cuando, en este orden: (8) la editora guarda con `PATCH jobs/<M>/fields`
  `conservador.caratula` «123456» y `conservador.enlaceSeguimiento` «https://conservador.example/caratula/123456»; (9) sube
  CBR con `POST jobs/<M>/closing/files`, lo lee con `POST jobs/<M>/closing/process` y espera `job.closing.status`
  «pendiente_revision»; (10) completa `informe.fechaOtorgamiento` «12-11-2026», `informe.lugar` «Rancagua» y
  `abogado.nombre` «Abogada de Ejemplo», confirma lo pendiente del cierre y aprueba con `POST jobs/<M>/closing/approve`
  hasta `job.closing.status` «generada» · Entonces:
  - **etapa:** tras (8) `stage` es «en_conservador», `job.status` sigue «generada» y «Informes por cerrar» de
    `gruposInicio` con el `byStage` de `GET stats` da 1. Tras (9) sigue «en_conservador», y el último de `job.comparisons`
    tiene `configId` «inscripciones-cbr», `fileName` el nombre de CBR, y `comprador.nombre`, `comprador.rut` e
    `inmueble.rol` en «match» (lo mismo que `tests/informe-final.test.ts` da a la operación aparte). Tras (10),
    «informe_final_listo»;
  - **historia de etapas:** al final `job.status` es «generada» y `stageHistory.map(e => e.stage)` es `["en_preparacion",
    "por_revisar", "escritura_lista", "en_visto_bueno", "con_reparos", "en_visto_bueno", "visto_bueno_dado",
    "en_conservador", "informe_final_listo"]`, con `by` «admin@prueba.test» en la 1.ª y «sistema» en las otras ocho;
  - **bitácora de M:** las entradas de `job.audit` con `action` «etapa» tienen, en orden, los `detail` «En preparación →
    Por revisar», «Por revisar → Escritura lista», «Escritura lista → En visto bueno», «En visto bueno → Con reparos»,
    «Con reparos → En visto bueno», «En visto bueno → Visto bueno dado», «Visto bueno dado → En el Conservador» y «En el
    Conservador → Informe final listo», todas con `by` «sistema». Hay un evento cuyo `detail` contiene «Informe final
    CAMILA ANDREA ROJAS MUÑOZ (v1)»;
  - **lista y conteos:** `GET jobs?stage=informe_final_listo` trae `total` 1 con M, y `filaOperacion` de ese resumen da
    `etapa` «Informe final listo». `GET stats` trae `byStage.informe_final_listo` 1 y `byStage.en_visto_bueno`,
    `byStage.con_reparos` y `byStage.en_conservador` 0.

  · **Respuesta:** issue.md §Respuestas INT-1 · P1 («carátula guardada, «En el Conservador»; informe definitivo generado,
  «Informe final listo»»)
  · **Integración:** estados — une RF-71 · C10, C18, C19, C20 y C37 con RF-67 · C6, C17, C21, C24 y C25 y RF-68 · C13 (el
  cierre en la misma operación mueve la etapa y su cotejo usa la regla de calce de la tanda)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C4 · la carátula y el informe definitivo llevan la operación a Informe final listo»
- **C5** · Dado M al final de C4 · Cuando la editora pide, en este orden, `GET jobs/<M>/outputs/<id del
  definitivo>?format=docx`, `GET jobs/<M>/outputs/<id del borrador reemplazado>?format=blocks`, la misma vista de bloques
  otra vez y la misma descarga `docx` otra vez; y después el admin pide `GET audit?q=descargado` · Entonces:
  - las cuatro primeras responden 200;
  - la bitácora de la empresa suma exactamente 3 líneas con `jobId` M, en este orden: «documento descargado» con `by`
    «editora@prueba.test» y `detail` «Informe final CAMILA ANDREA ROJAS MUÑOZ.docx»; «documento visto» cuyo `detail`
    empieza con «Informe final (borrador) CAMILA ANDREA ROJAS MUÑOZ»; y otra «documento descargado» igual a la primera;
  - `GET audit?q=descargado` trae esas 2 líneas «documento descargado», cada una con `jobName` «Camila Rojas Muñoz»;
  - `job.updatedAt` y el largo de `job.audit` de M no cambian.

  · **Respuesta:** issue.md §Respuestas RF-75 · P2 (la vista repetida en 10 minutos deja una línea; las descargas siempre)
  · **Integración:** documentos — une RF-71 · C10 y C19 (definitivo y borrador conservados) con RF-75 · C2, C4, C25 y S3
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C5 · ver y descargar el informe final quedan en la bitácora»
- **C6** · Dado M al final de C5 y una segunda operación de la empresa en «escritura_lista» · Cuando la editora pide `GET
  jobs/export?stage=informe_final_listo` y la prueba carga el archivo con `exceljs` · Entonces:
  - responde 200 con un `.xlsx` cuya fila 1 es «Identificador, Comprador, Mutuaria, Proyecto, Etapa, Creada, En
    preparación, Por revisar, Escritura lista, En visto bueno, Con reparos, Visto bueno dado, En el Conservador, Informe
    final listo»;
  - trae una sola fila de datos: «Identificador» = `code` de M, «Comprador» «CAMILA ANDREA ROJAS MUÑOZ», «Mutuaria»
    «Administradora de Mutuos Ejemplo S.A.», «Etapa» «Informe final listo», y cada una de las 8 columnas de etapa con un
    texto `AAAA-MM-DD`;
  - la bitácora de la empresa suma exactamente una línea, sin `jobId`, con `action` «lista exportada», `by`
    «editora@prueba.test» y `detail` «1 fila», y ninguna línea «reporte exportado».

  · **Respuesta:** issue.md §Respuestas INT-1 · P2 («lista exportada», una sola línea por exportación) y RF-74 · P2
  · **Integración:** documentos — une RF-67 · C15 y C25 con RF-74 · C1, C2, C4 y C18 y RF-75 · C5
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C6 · el Excel filtrado por etapa trae la fecha de cada etapa y deja una línea»
- **C7** · Dado M al final de C6 (con `assignee` = la editora) y `ahora` = mediodía de Santiago del día D · Cuando la
  editora guarda con `PUT jobs/<M>/plazos` el tipo del pack cuyo nombre es «Certificados del Conservador», con fecha D + 7
  días, y corre `app.tareas.correr(ahora)` con la tarea `vencimientos` pendiente · Entonces:
  - `avisos` suma 2 registros `vencimiento_proximo` para el `uid` de la editora (canales `app` y `correo`) y ninguno
    para el admin, que creó M;
  - la llamada a `enviar` de ese aviso va a «editora@prueba.test», con asunto «Una fecha de vencimiento se acerca», y su
    texto contiene «Certificados del Conservador», «Camila Rojas Muñoz», «en 7 días» y «https://app.prueba/inicio»;
  - `GET plazos/proximos` del lector trae esa fecha con `dias: 7` y `jobId` M.

  · **Respuesta:** issue.md §Respuestas INT-1 · P3 (al responsable asignado, no a quien creó la operación)
  · **Integración:** documentos — une RF-67 · C12 y C13 con RF-72 · C2, C6, C9, C11 (tercer caso) y C23
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C7 · el vencimiento avisa al responsable asignado»
- **C8** · Dado M al final de C7 · Cuando la editora crea un enlace con `POST jobs/<M>/seguimiento` y alguien sin cookie
  pide `GET seguimiento/<token>` · Entonces:
  - responde 200 con `X-Robots-Tag: noindex, nofollow` y `Cache-Control: no-store`;
  - trae `etapa` «Informe final listo», `proximoPaso` `null`, `operacion` = `code` de M, y `etapas`, cuyo primer
    elemento tiene `etapa` «En preparación», cuyo último tiene «Informe final listo» y entre los que hay uno con «Con
    reparos»;
  - el texto de la respuesta no contiene «Camila», «CAMILA», «Rojas», «ROJAS», «15.678.234-3», «15678234», «1.650», «@»,
    «123456», «conservador.example», «Certificados del Conservador» ni el `id` de M.

  · **Integración:** permisos — une RF-73 · C2, C3 y S3 (lo que ve quien no tiene cuenta) con RF-67 · C17 y S3, RF-71 ·
  C20 (la carátula y el enlace del Conservador no salen) y RF-72 · C2 (los plazos no salen, Respuesta RF-73 · P2)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C8 · el seguimiento público muestra la etapa real sin datos personales ni plazos»
- **C9** · Dado M al final de C8 (con los dos correos asociados de C3 y sus adjuntos guardados, el enlace de C8 y el plazo
  de C7) y, en la misma empresa, un correo `por_asociar` cuyo adjunto `otro.txt` dice «RUT 99.999.999-9» (RF-69 · C14
  (b)) · Cuando la editora hace `DELETE jobs/<M>` · Entonces:
  - responde 200, y `GET jobs/<M>` responde 404;
  - `GET seguimiento/<token>` responde 410 con el mensaje de RF-73 · C5;
  - los dos registros de correo con `jobId` M ya no están en `correos_entrada` y sus `attachmentPath` ya no existen en el
    almacenamiento. El correo `por_asociar` sigue en `GET inbox` y su adjunto sigue;
  - en el almacenamiento ya no existen `orgs/<org>/trabajos/<M>`, ni el archivo del `deliveredTo` de ninguna salida de M,
    ni las copias `folderCopy` de sus insumos;
  - `GET plazos/proximos` ya no trae el plazo de M, y la bitácora de la empresa ya no tiene líneas con `jobId` M.

  · **Integración:** estados — une RF-75 · C6, C8, C9 y S4 con RF-69 · C7, C14 y C19, RF-73 · C5 y C10, RF-72 · C6 y
  RF-71 · C10 (borrar no falla por la copia del borrador que el cierre ya quitó)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C9 · borrar la operación se lleva sus correos, enlaces, plazos, archivos y accesos»
- **C10** · Dado otro motor con solo `Date` simulado en `2027-02-10T15:00:00Z` y, en él:
  - la operación N, creada por el admin, leída, revisada y generada como M en C3 (1)–(3) y llevada a «en_visto_bueno»
    por un correo de `vb@mutuaria.prueba` cotejado solo, como en C3 (4);
  - un plazo agregado a N, «Póliza CAMILA ANDREA ROJAS MUÑOZ», guardado con `PUT jobs/<N>/plazos`, y un enlace de
    seguimiento de N;
  - la empresa con `PATCH settings` `{ "retentionMode": "anonimizar", "retentionDays": 30 }`.

  Cuando el lector pide `GET reports/monthly?month=2027-02`, el reloj pasa a `2027-03-15T12:00:00Z`, corre
  `purgeExpired` y el lector vuelve a pedir el reporte · Entonces:
  - antes de la purga, `corrections` trae `comprador.profesion` con `jobs: 1`;
  - después, `GET jobs/<N>` responde 200 con `name` = `code` de N, `stage` «en_visto_bueno», `stageHistory` de 4 elementos
    con `by: ""`, `anonymizedAt` y `archivedAt`, y sin `assignee`. `JSON.stringify` de N no contiene «CAMILA»,
    «15.678.234-3», «admin@prueba.test» ni «Póliza». `correos_entrada` no tiene registros con `jobId` N y `GET
    seguimiento/<token>` responde 410;
  - el reporte de `2027-02` trae `total` 1 y `byGroup` `[{ group: "Administradora de Mutuos Ejemplo S.A.", total: 1,
    counts }]`, con `counts.en_visto_bueno` 1 y las otras 7 etapas en 0. El elemento de `stageTimes` de `en_visto_bueno`
    trae `jobs: 1`, y `corrections` es `[]`.

  · **Integración:** estados — une RF-75 · C14 y S9 con RF-74 · C7, C8, C9 y S5, RF-69 · C26, RF-72 · C2, RF-73 · C10 y
  RF-67 · C2 (anonimizar conserva lo que el reporte cuenta y nada más)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C10 · la operación anonimizada sigue en el reporte mensual sin datos personales»
- **C11** · Dado, en un motor nuevo con los datos del nicho, una operación M generada como en C3 (1)–(3), un cotejo suyo
  `c` (el Borrador subido a mano con `POST jobs/<M>/compare`), un correo `por_asociar` `i` de la empresa y un enlace
  vigente `e` de M · Cuando se hacen estas llamadas, primero las que deben rechazarse y después las permitidas · Entonces:

  | Llamada | lector | admin de B | sin cookie | permitida |
  |---|---|---|---|---|
  | `PATCH jobs/<M>` `{ "stage": "en_visto_bueno" }` | 403 | 404 | 401 | editora: 200 |
  | `PATCH jobs/<M>` `{ "assignee": <id del lector> }` | 403 | 404 | 401 | admin: 200 |
  | `POST jobs/<M>/closing/process` | 403 | 404 | 401 | — |
  | `POST inbox/<i>/associate` `{ "jobId": <M> }` | 403 | 404 | 401 | — |
  | `DELETE inbox/<i>` | 403 | 404 | 401 | — |
  | `POST jobs/<M>/compare/<c>/reply` `{ "texto": "x", "tipo": "conforme" }` | 403 | 404 | 401 | — |
  | `PUT jobs/<M>/plazos` `{ "plazos": [] }` | 403 | 404 | 401 | editora: 200 |
  | `POST jobs/<M>/seguimiento` | 403 | 404 | 401 | editora: 201 |
  | `DELETE jobs/<M>/seguimiento/<e>` | 403 | 404 | 401 | — |
  | `GET jobs/export` | 403 | 200 sin filas de A | 401 | editora: 200 |
  | `GET audit` | 403 (también la editora) | 200 sin líneas de A | 401 | admin: 200 |
  | `PATCH settings` `{ "diasAvisoVencimiento": [3], "retentionMode": "anonimizar", "retentionDays": 730 }` | 403 (también la editora) | — | 401 | admin: 200 |

  - todo 403 trae `{ "error": "Tu rol no permite esta acción" }`;
  - entre las rechazadas y las permitidas, M tiene el mismo `updatedAt`, `stage`, `assignee`, `plazos` y largo de
    `job.audit`. `GET inbox` trae `i` y `GET jobs/<M>/seguimiento` trae `e`. No hubo envíos de respuesta, y la bitácora de
    la empresa no suma ninguna línea «lista exportada» ni «ajustes cambiados»;
  - el lector recibe 200 en `GET jobs?stage=escritura_lista`, `GET stats`, `GET inbox`, `GET jobs/<M>/compare/<c>/reply`,
    `GET jobs/<M>/plazos`, `GET plazos/proximos`, `GET jobs/<M>/seguimiento` y `GET reports/monthly`.

  · **Respuesta:** issue.md §Respuestas RF-74 · P2 (exportar exige editor o admin)
  · **Integración:** permisos — une RF-67 · C10 y C12, RF-71 · C14, RF-69 · C18 y C22, RF-70 · C5, C12 y C21, RF-72 ·
  C5 y C7, RF-73 · C8 y C9, RF-74 · C5 y C10 y RF-75 · C4 y C11 con RO-118 (rol antes de buscar; lo ajeno, 404)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C11 · roles y empresa en las rutas de la tanda»
- **C12** · Dado `config` y `middleware` de `capausuario_nicho_juridico/middleware.ts` · Cuando se prueban con
  `unstable_doesMiddlewareMatch` las rutas `/seguimiento/abc`, `/operaciones/por-asociar`, `/operaciones/abc/informe-final`,
  `/operaciones/abc/visto-bueno`, `/reportes`, `/inicio` y `/configuracion`, y sin cookie se llama
  `middleware(new NextRequest("http://localhost/reportes"))` · Entonces `/seguimiento/abc` no se intercepta y todas las demás
  sí. La última responde con una `location` de ruta `/entrar` y consulta `volver=/reportes`
  · **Integración:** permisos — une RF-73 · C16 (la única pantalla pública) con las pantallas nuevas de RF-69 · C29,
  RF-71 · C29 y RF-74 · C24
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C12 · solo el seguimiento es público»
- **C13** · Dado `pack` y `stats.byStage` `{ en_visto_bueno: 2, en_conservador: 1 }` · Cuando la prueba sigue cada enlace
  de la tanda:
  - toma el enlace de cada tarjeta de `gruposInicio` (`lib/etapas.ts`), lee su `etapa` con `URLSearchParams` y la pasa a
    los filtros de la lista;
  - toma el enlace del aviso `resumen_mensual` de RF-74 · C12 («https://app.ejemplo.test/reportes?mes=2027-02»);
  - toma el enlace del aviso `trabajo_listo` de C3 y el de `vencimiento_proximo` de C7.

  Entonces:
  - cada `etapa` es un `value` de las opciones del filtro de RF-67 · C23. `consultaOperaciones` con ella trae `stage`
    igual a ese valor, y `consultaExportacion` (`lib/reportes.ts`) con los mismos filtros trae ese `stage` sin `page` ni
    `pageSize`;
  - `mesInicial` con la consulta del enlace del resumen da «2027-02»;
  - el camino del aviso `trabajo_listo` es `pack.inbound.reviewPath` con el id de M, y el del aviso de vencimiento es
    `pack.plazos.enlace`.

  · **Integración:** navegación — une RF-67 · C21, C23, C24 y C29 con RF-74 · C12, C19, C20 y C23, RF-69 · C7 y C25 y
  RF-72 · C9 y C23 (de Inicio a la lista filtrada y a su exportación; de cada correo a su pantalla)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C13 · de Inicio a la lista por etapa y de cada aviso a su pantalla»
- **C14** · Dado la tanda construida · Cuando la prueba lee las fuentes de `capausuario_nicho_juridico/` con `fs` (el
  nicho no tiene entorno DOM) · Entonces:
  - `app/(app)/operaciones/[id]/visto-bueno/page.tsx` contiene «Revísalo tú», «Enviar respuesta», «Tipo de respuesta»,
    «Con reparos» y «decides cuándo sale»;
  - `app/(app)/operaciones/por-asociar/page.tsx` contiene `/visto-bueno`;
  - `components/app/operation-header.tsx` contiene `/informe-final`, `canEdit` y «Responsable», y existe
    `app/(app)/operaciones/[id]/informe-final/page.tsx`;
  - `app/(app)/operaciones/[id]/page.tsx` contiene «Tiempo en cada etapa», «Ir al informe final», `PlazosOperacion` y
    `SeguimientoEnlaces`;
  - `app/(app)/inicio/page.tsx` contiene `gruposInicio` o «Vistos buenos pendientes», y `ProximosVencimientos`, y
    contiene una sola vez «No pudimos cargar el resumen»;
  - `app/(app)/operaciones/page.tsx` contiene `etapa`, `consultaExportacion` y `exportJobs`;
  - `components/app/app-sidebar.tsx` contiene `/operaciones/por-asociar` y `href: "/reportes", label: "Reportes"`;
  - existe `app/(app)/reportes/page.tsx` y contiene `mesInicial`;
  - `components/app/privacidad.tsx` contiene `BitacoraPrivacidad` e `isAdmin`;
  - existe `app/seguimiento/[token]/page.tsx`.

  · **Integración:** navegación — une RF-68 · C15, RF-69 · C29 y C30, RF-70 · C24, C25 y C27, RF-71 · C27 y C34, RF-67 ·
  C27–C30, RF-72 · C23, RF-73 · C19 y C20, RF-74 · C23–C25 y RF-75 · C21 (las pantallas que cambian varios bloques
  conservan lo de cada uno y cada enlace lleva a una pantalla que existe)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C14 · los enlaces de la tanda llevan a pantallas que existen y las pantallas compartidas conservan cada bloque»
- **C15** · Dado `pack` · Cuando se leen juntas sus declaraciones · Entonces trae a la vez:
  - **etapas:** `stages` con los 8 ids de RF-67 · C17; todo `next` es un id de `stages`. En cada `enters`, el argumento
    de un `on` `compare-inbound:`, `reply-approved:` o `reply-objected:` es `pack.inbound.compareId` («visto-bueno»); el
    de `field:` es una clave de `pack.fields`; y cada `templates` es una plantilla del pack;
  - **cotejo `visto-bueno`:** los 25 campos de RF-68 · C10, `fieldsBy` `{ catalog: "mutuarias", field: "datosCotejo" }`
    y `destinatario` «mutuarias.correoVistoBueno» (RF-70 · C23);
  - **mantenedores y correo:** los campos de `mutuarias` de RF-68 · C12; `inbound` de RF-69 · C25, con `senderCatalog` un
    mantenedor del pack y cada `templates` una plantilla;
  - **cierre:** `escritura.closing` de RF-71 · C17, con `templateId`, `replaces` y `compare` que existen;
  - **plazos, reportes y retención:** `plazos` de RF-72 · C23; `reports` de RF-74 · C18, con `groupBy` un mantenedor del
    pack; `defaultRetentionDays` 730 y `anonymizeKeeps` de RF-75 · C20.

  · **Integración:** documentos — une las declaraciones del pack de RF-67, RF-68, RF-69, RF-70, RF-71, RF-72, RF-74 y RF-75
  (ningún bloque pisó lo de otro en `lib/pack.ts` y cada hecho de etapa nombra algo que existe)
  · **Verifica:** `capausuario_nicho_juridico/tests/cierre4-integracion.test.ts` › «C15 · el pack final trae lo de cada bloque y sus referencias existen»

*Coherencia de la tanda*
- **C16** · Dado la tanda construida (en la nube, antes `test -d node_modules || pnpm install --frozen-lockfile`, FA-138) ·
  Cuando se corren desde la raíz `pnpm --filter @capabase/core test`, `pnpm --filter @capabase/core typecheck`,
  `pnpm --filter @capabase/estructura test`, `pnpm --filter @capabase/estructura typecheck`,
  `pnpm --filter capausuario_nicho_juridico test`, `pnpm --filter capausuario_nicho_juridico typecheck`,
  `pnpm --filter capausuario_nicho_generico test` y `pnpm build` · Entonces los ocho terminan con código 0
  · **Integración:** coherencia — une las suites de los bloques 1–6 con los dos archivos de esta spec
  · **Verifica:** los ocho comandos y su código de salida. Diff de la integración para el auditor:
  `git diff origin/dev...HEAD -- capabase_core/test/integracion-cierre4.test.ts capausuario_nicho_juridico/tests/cierre4-integracion.test.ts ':(exclude).fabrica'`
- **C17** · Dado `RUTAS`, `TAREAS` y `catalogoAvisos` con la tanda construida · Cuando la prueba los lee y se corre
  `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts test/solo-lectura.test.ts test/avisos-catalogo.test.ts test/avisos-preferencias.test.ts test/tareas-vencimientos.test.ts test/tareas-resumen-mensual.test.ts` ·
  Entonces:
  - las mutaciones con sesión de `RUTAS` contienen `POST jobs/:id/closing/files`, `POST jobs/:id/closing/process`,
    `POST jobs/:id/closing/approve`, `POST inbox/:id/associate`, `DELETE inbox/:id`, `POST jobs/:id/compare/:cotejo/reply`,
    `PUT jobs/:id/plazos`, `POST jobs/:id/seguimiento` y `DELETE jobs/:id/seguimiento/:enlace`;
  - las rutas sin sesión que suma la tanda son exactamente `POST entrada/correo/:secreto` y `GET seguimiento/:token`;
  - en `TAREAS`, `vencimientos` va después de `respaldo` y el último elemento es `{ nombre: "resumen_mensual", frecuencia:
    "diaria" }`, y `catalogoAvisos` trae `vencimiento_proximo` y `resumen_mensual`;
  - el comando termina con código 0, con «C1 · C8 · cuenta suspendida: toda mutación de trabajos, mantenedores,
    plantillas y equipo responde 402» en verde;
  - `grep -c "toHaveLength(38)" capabase_core/test/solo-lectura.test.ts` imprime `1` (hoy `0`: la línea 222 dice
    `toHaveLength(29)`).

  · **Integración:** coherencia — une RF-71 · C14, RF-69 · C22 y C23, RF-70 · C21 y C22, RF-72 · C5, C8 y C22, RF-73 · C12
  y C22 y RF-74 · C11, C14 y C16 con RF-13 (Spec §1.4) y RO-118 (29 + 3 + 2 + 1 + 1 + 2 = 38)
  · **Verifica:** `capabase_core/test/integracion-cierre4.test.ts` › «C17 · rutas, tareas y avisos finales de la tanda», el comando y el `grep`
- **C18** · Dado la tanda construida · Cuando se corren, cada uno en su propia llamada,
  `git diff origin/dev...HEAD -U0 -- capabase_core/src ':(exclude).fabrica'` y
  `git diff origin/dev...HEAD --stat -- capausuario_nicho_generico ':(exclude).fabrica'` · Entonces:
  - en la salida del primero, las líneas que empiezan con `+` tienen 0 coincidencias, sin distinguir mayúsculas, de
    `visto bueno`, `visto-bueno`, `conservador`, `reparos`, `escritura`, `mutuari`, `informe final`, `comprador`,
    `inmobiliaria`, `notar[ií]a`, `abogad`, `subsidio` y `personer`;
  - el segundo no imprime nada.

  · **Integración:** coherencia — une RF-67 · C31, RF-69 · C21, RF-70 · C30, RF-72 · C21, RF-73 · C11, RF-74 · C17 y RF-75 ·
  C15 sobre todo el núcleo de la tanda, no solo sobre los módulos nuevos (ADR-045)
  · **Verifica:** los dos comandos y su salida
- **C19** · Dado la tanda construida · Cuando se corre
  `git diff origin/dev...HEAD --stat -- capausuario_nicho_juridico/tests/informe-final.test.ts capausuario_nicho_juridico/lib/segundo-comprador.test.ts ':(exclude).fabrica'` ·
  Entonces no imprime nada
  · **Integración:** coherencia — une RF-71 · C22 (las operaciones de informe final aparte siguen abriendo) con RF-68 · C13
  («pasan sin que este bloque los cambie»), medido sobre la tanda entera
  · **Verifica:** el comando y su salida vacía

Comando de la integración: `pnpm --filter @capabase/core exec vitest run test/integracion-cierre4.test.ts` y
`pnpm --filter capausuario_nicho_juridico exec vitest run tests/cierre4-integracion.test.ts`.

Camino de error: C1 (409 sin destinatario), C8 y C9 (410 del enlace), C11 (403, 404 y 401 con los textos del núcleo), C12
(redirección a `/entrar`). Regla D: este bloque no agrega botones; la de cada pantalla la fija su RF.

## 6. Riesgos y supuestos
- **Riesgo de datos:** las pruebas usan `MemoryStore`, carpeta temporal, `LocalGateway`, `fetch` simulado y el correo
  doble, con datos inventados o de `muestras/`. Nunca tocan la base, el bucket, Brevo ni un correo reales. **Lo
  irreversible con código real, en la tanda:**
  - correos a terceros: la respuesta del visto bueno (RF-70), los vencimientos (RF-72), el resumen mensual (RF-74) y el
    aviso del correo recibido (RF-69), según las preferencias;
  - borrados: descartar y la limpieza de 30 días (RF-69), anular (RF-73), la baja, la purga y la anonimización (RF-75) y la
    copia del borrador que quita el cierre (RF-71);
  - cambios de etapa sin persona por los hechos de INT-1 · P1: una persona los corrige (C2).

  Este bloque no escribe nada de eso: solo agrega pruebas. Sin orquestador.
- **Riesgo de seguridad:** C11 fija rol, empresa y sesión en las rutas nuevas, y C12, que solo el seguimiento es
  público. C8 fija que la vista pública no trae datos personales, del Conservador ni plazos. C1 y C3 fijan que el
  destinatario lo decide el servidor, que un reenvío nunca vuelve a quien reenvió y que el secreto de la ruta no vuelve en
  ninguna respuesta.
- **Nivel esperado: alto.** Lo suben, en la tanda:
  - `capabase_core/src/engine/**`, `src/api/**`, `src/tareas/**` y `src/avisos/**` (`riesgo.reglas_proyecto` de
    `factory.config.json`; skill `reglas-proyecto`);
  - `capausuario_nicho_juridico/middleware.ts` (RF-73, middleware de autenticación).

  Este bloque toca solo pruebas (bajo). Sin auto-merge.
- **Reparto entre hermanas (para el director; técnico, no de producto):** `01-spec-RF-72.md` · C5 y su §4 fijan
  «cuenta 30 mutaciones» (29 → 30). Pero los bloques van en serie: el 4 parte de 35 (29 + 3 de RF-71 + 2 de RF-69 + 1 de
  RF-70) y debe dejar 36. El constructor del bloque 4 suma 1 a lo que encuentra, como ya piden RF-69 · C23, RF-70 · C22 y
  RF-73 · C22; si no, el gate del bloque 4 queda rojo. La fila condicional de §4 deja 38 al final.
- **S1** · Las pruebas del núcleo van en `capabase_core/test/` y las del nicho en `tests/` (gana la skill `reglas-proyecto`
  sobre la prueba co-ubicada de `spec-factory`; se reporta), como en la tanda #65.
- **S2** · El rastro de cada paso es `job.audit` (etapas, cotejo, respuesta, cierre, plazos, enlaces), la bitácora de la
  empresa (accesos, exportación, ajustes), `avisos` y `tareas_corridas` (skill `plataforma-datos`: no hay otra tabla).
- **S3** · Los hechos que mueven la etapa son los de la Respuesta INT-1 · P1 con los nombres de `01-spec-RF-67.md` §5:
  `compare-inbound:<cotejo>`, `reply-approved:<cotejo>`, `reply-objected:<cotejo>`, `field:conservador.caratula` y
  `closing:generada`. Si un bloque construido los nombra distinto, C2–C4 miden el mismo comportamiento con los suyos
  (`01-spec-RF-69.md` S8).
- **S4** · M y N salen de las muestras ficticias, coherentes entre sí (`scripts/generar-muestras.mjs`). El Borrador trae
  la diferencia de `credito.monto` (RF-68 · C13) y CBR los datos de inscripción de RF-71 · C18–C19.
- **S5** · Si un bloque quedó parcial o bloqueado, sus criterios de aquí quedan en rojo y se informan como de ese bloque.
  Este bloque solo construye la fila condicional de §4.
- **S6** · La fila condicional de §4 solo corrige la cuenta y la tabla de mutaciones de `solo-lectura.test.ts`. No
  toca otra prueba de un bloque. Si el candado niega tocarla, queda como pendiente para `<responsable>`.
- **S7** · En C10 solo se simula `Date` (los temporizadores siguen reales), para que la lectura y la generación en
  segundo plano terminen.
- **S8** · Los `envios` de RF-70 viven en el cotejo del trabajo: salen con la baja (C9) y con la anonimización
  (`comparisons` vacío, RF-75 · C14).
- **S9** · En C8, `etapas` de la vista pública se mide por su primer y su último elemento y por contener «Con reparos»,
  no por su largo: con la vuelta desde «Con reparos», M entra dos veces a «En visto bueno», y RF-73 no fija si eso da uno o
  dos elementos (su C2 solo prueba una historia sin repetidos). Es técnico y no cambia lo que se muestra.
- **S10** · En C10, `JSON.stringify` de N no se mide contra el correo de la mutuaria: RF-75 · C14 y S9 conservan los
  mantenedores de `anonymizeKeeps` «con su título» y no fijan si la foto de la mutuaria guarda sus otros campos. Es de
  RF-75, no de esta unión.
- **Comandos sin correr:** este redactor no tiene consola en esta pasada. Los `grep` y `git diff` de C16–C19 siguen la
  forma de los que ya usan las specs hermanas (`01-spec-RF-67.md` C31, `01-spec-RF-71.md` C22), y el probador los corre
  antes de construir. Medido con Grep: `toHaveLength(29)` en `solo-lectura.test.ts:222`.

## 7. Preguntas abiertas
Ninguna. INT-1 · P1, P2 y P3 están respondidas en issue.md §Respuestas y aplicadas en C2, C3, C4 (P1), C6 (P2) y C2, C3
y C7 (P3). RF-69 · S2 está en C1 y C3, RF-74 · P2 en C6 y C11, y RF-75 · P2 en C5. La única pregunta abierta de la tanda
es `01-spec-RF-75.md` P1 (textos públicos), de su bloque y sin efecto aquí.

## 8. Fuera de la Spec
- Nada nuevo. Los hechos de etapa caben en RF-67 («hecho registrado») y los fijó el responsable. La línea «lista
  exportada» y el destinatario de los avisos son textos y destinatarios que la Spec no fija y que resolvieron las
  Respuestas.
