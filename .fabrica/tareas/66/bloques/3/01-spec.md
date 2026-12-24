# Spec · bloque 3/7 · correo de visto bueno y respuesta (tarea 66)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-69 · C1». -->

- **Bloque:** 3/7 · **RF:** RF-69, RF-70 · **Base:** no

---

<!-- 01-spec-RF-69.md -->
# Spec · tarea 66 · RF-69 · Correo de visto bueno (bloque 3 de la tanda «Visto bueno, informe final y seguimiento»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 · **Bloque:** 3 «correo de visto bueno y respuesta» (con RF-70)
- **Rehecha con las «Respuestas» del issue** (`issue.md:18-35`, DF-047): RF-69 · S2, INT-1 · P1 (el hecho que toca a este
  bloque) e INT-1 · P3; y alineada con las specs hermanas rehechas en la misma pasada (`01-spec-RF-67.md`: hecho
  `compare-inbound:<cotejo>` y `responsibleUserId`; `01-spec-RF-70.md`: `correo.deMiembro` y el destinatario de un reenvío).

## 1. Objetivo
Cada empresa del nicho jurídico recibe una dirección de correo propia e imposible de adivinar, a la que se reenvían los
correos de visto bueno. La app recibe ese reenvío por un aviso del proveedor de correo (nunca lee la casilla de nadie),
acepta solo remitentes autorizados (el correo de la mutuaria o un miembro editor o admin verificado que reenvía a mano),
asocia el borrador adjunto a su operación, lo coteja cuando la coincidencia es única, registra el hecho que lleva la
operación a «En visto bueno» y avisa a su responsable; lo demás queda en «Por asociar» para que una persona (editor o
admin) decida. Sin las variables, todo sigue como hoy: el PDF se sube a mano en el cotejo.

## 2. Contexto (fuentes)
- Spec §1.14 · **RF-69** (por el mapa: línea 204, sin ⚠). Sus partes: (a) con `CORREO_ENTRADA_DOMINIO` y
  `CORREO_ENTRADA_SECRETO`, una dirección propia e imposible de adivinar por empresa; la app no lee la casilla de nadie;
  (b) `POST entrada/correo/:secreto` acepta solo remitentes autorizados por mutuaria, con tope de tamaño y sin repetir un
  mismo mensaje; (c) el borrador adjunto se asocia por RUT, nombre u operación; con una sola coincidencia se coteja y se
  avisa antes de 15 minutos; (d) sin adjunto, sin coincidencia o con varias, queda en «Por asociar» y la persona decide;
  (e) los no asociados se borran a los 30 días; (f) sin las variables se sigue subiendo el PDF a mano.
- **Respuestas** (`issue.md` §Respuestas, mandan sobre la spec anterior):
  - **RF-69 · S2** (`issue.md:21`): además del correo de la mutuaria, es remitente autorizado un miembro activo de la
    empresa con correo verificado y rol editor o admin («el abogado reenvía a mano»). En ese caso la respuesta de RF-70 va
    al `correoVistoBueno` de la mutuaria de la operación, nunca a quien reenvió; si no lo tiene, `sin_destinatario`.
  - **INT-1 · P1** (`issue.md:33`): «correo de visto bueno cotejado, "En visto bueno"» y «Desde "Con reparos", un nuevo
    correo cotejado vuelve a "En visto bueno". Una persona siempre puede corregir la etapa». Los otros hechos (respuesta
    enviada, carátula, informe definitivo) no son de este bloque.
  - **INT-1 · P3** (`issue.md:35`): el aviso del visto bueno recibido va «al responsable asignado de RF-67; si no hay, a
    quien creó la operación».
- Spec §1.14 · RF-67 (etapas, responsable, «la etapa solo avanza por un hecho registrado o por una persona»; bloque 1,
  base) · RF-68 (cotejo por mutuaria, bloque 2: el cotejo se usa tal como lo deje) · RF-70 (responder, mismo bloque 3: lee
  `CompareResult.correo`, que llena este) · RF-62 (identificador corto: 8 últimos caracteres del `id`, `JobSummary.code`)
  · RF-28 (tarea diaria `limpieza`) · RF-29/RF-30 (avisos; `trabajo_listo` en `capabase_core/src/avisos/textos.ts:81-84`:
  asunto «Un documento espera tu revisión», cuerpo «El trabajo «{trabajo}» está listo para revisar en {enlace}.»; hoy
  nadie lo emite).
- Spec §1.13 · RN-11 (nada llega a la carpeta del cliente sin aprobación) · RN-12 (solo muestras ficticias).
- ADR-050 (correo de visto bueno por reenvío; lo externo se construye apagado y se prueba con respuestas simuladas) ·
  ADR-045 (núcleo sin términos del rubro) · ADR-010 (nada sale sin persona; lo irreversible pide confirmación) · ADR-002.
- RO-106 (idempotencia probada en los tres almacenes), RO-110 (cuerpo acotado antes de leerlo, con `bytesConTope`),
  RO-118 (fila en `RUTAS`, caso de aislamiento, rol antes de escribir) en `docs/brain/reglas/capa-servidor.md`.
- Referencia del proveedor (no se edita): `capa_estructura_sass/referencias/brevo-correo-entrada.md` §«Lo que llega»
  (`{ items: [...] }`; `MessageId`, `InReplyTo`, `From`, `ReplyTo`, `To`, `Cc`, `Recipients`, `Attachments` con
  `DownloadToken`, `Headers` lista u objeto) y §«Por confirmar». Plan: `capa_estructura_sass/06-plan-cierre-tandas.md` §4
  y §5 B (las variables las pone `<responsable>` en Doppler).
- Issue #66, Notas (`issue.md:16`): «la app no se conecta a la casilla del abogado; recibe lo que él reenvía» · «lo no
  comprobado queda en una tabla "por confirmar"» · «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito
  en la spec» · «Lo genérico va en el núcleo sin términos del rubro» · «Solo muestras ficticias» · «375 px sin desborde».
- Skills de proyecto: `reglas-proyecto` (§Mensajes, §Regla D; `src/engine/**` y `src/api/**` riesgo alto), `stack-app`
  (tarjetas a 375 px, etiqueta en cada campo, diálogos con título), `plataforma-datos` (sin tabla de auditoría propia: el
  rastro es `job.audit`, `avisos` y `tareas_corridas`).
- **Lo que las hermanas dejan a esta** (Grep `RF-69` y `→ #66` en `.fabrica/tareas/66/01-spec-*.md`, 24-dic-2026, specs
  rehechas con las Respuestas):
  - `01-spec-RF-67.md` §3 NO: «Pasar el hecho `compare-inbound:<cotejo>` a `patchJob` cuando un correo recibido queda
    cotejado en una operación (→ #66 RF-69 …)» y «el aviso del correo recibido (→ #66 RF-69 …): usan la función de
    responsable de aquí» (`responsibleUserId`). Su §5 fija `patchJob(ref, mutate, audit?, facts?: string[])` y, en el pack
    jurídico (C17), `en_visto_bueno` con `enters: [{ on: "compare-inbound:visto-bueno", from: ["con_reparos"] }]`.
  - `01-spec-RF-70.md` §3 SÍ y S4: `CompareResult.correo = { messageId, asunto, de, responderA?, referencias?,
    deMiembro? }`, «Lo llena RF-69»; su S1, C3, C4 y C8 ya hacen que un cotejo con `deMiembro: true` responda al
    `correoVistoBueno` de la operación o dé `sin_destinatario`.
  - `01-spec-RF-75.md` C10 y S6: `correos_entrada` por empresa, con `jobId` y el campo con la ruta interna del adjunto,
    entra a `COLECCIONES_DE_TRABAJO` (lo borra RF-75 con la operación).
  - `01-spec-INT-1.md` §3 SÍ (versión de la fase specs; se rehace al final): el cotejo del correo lleva `ReplyTo` y
    `References`. Fuera de la tanda, Grep `→ #66` solo da `.fabrica/tareas/64/01-spec-RF-56.md:90` (deja RF-71).
- **Código medido (FA-48, 24-dic-2026). RF-69 no está hecho**: Grep `CORREO_ENTRADA|entrada/correo|correos_entrada` en
  `capabase_core/src` no da resultados; ningún bloque de la tanda está construido (tampoco `stages` ni
  `responsibleUserId`).
  - `capabase_core/src/api/rutas.ts`: tabla `RUTAS` (`pub`, `emp`); sin ruta de entrada de correo.
  - `capabase_core/src/api/handler.ts`: `bytesConTope`, `TOPE_NOTIFICACION`/`NOTIFICACION_GRANDE`, `ALGO_NO_SALIO`, la
    notificación de cobro como modelo de aviso público, el 500 con la ruta como patrón; importa `enlaceApp` de
    `plataforma/acciones` (`handler.ts:19`).
  - `capabase_core/src/engine/capabase.ts:2109` `compare(s, id, configId, file)` (cuenta activa, rol editor, 409 «Este
    trabajo todavía no tiene datos aprobados para cotejar», `job.comparisons` y evento «cotejo» con `by: s.user.email`,
    `:2176`); `patchJob(ref, mutate, audit?)` en `:1125`; `removeMember` en `:872` (borra a la persona de `users`);
    `deleteOrg` en `:2330`; la tarea `limpieza` llama `contactos.borrarViejos` en `:303`.
  - `capabase_core/src/types.ts`: `Role = "admin" | "editor" | "lector"`; `User.correoVerificado`: `false` = sin
    confirmar, ausente = verificado (`capabase_core/src/cuentas/verificacion.ts`, `conCorreoVerificado`).
  - `capabase_core/src/tareas/tareas.ts` `exigirSecretoCron`: comparación en tiempo constante sobre SHA-256.
  - `capausuario_nicho_juridico/lib/pack.ts:549`: el mantenedor `mutuarias` ya tiene `correoVistoBueno` (tipo `email`).
  - `capausuario_nicho_juridico/components/app/app-sidebar.tsx:23-38`: `WORK_LINKS` e `isActive`.
  - `capabase_core/test/aislamiento.test.ts:41` `POR_EMPRESA` y `:375` `PUBLICAS_PERMITIDAS`;
    `capabase_core/test/solo-lectura.test.ts:210` `GRUPOS = ["jobs", "catalogs", "templates", "team"]` (filtra `RUTAS`
    por el primer tramo del patrón: sin `inbox` en `GRUPOS`, las rutas de aquí no entran) y `:222` `toHaveLength(29)`.
  - El nicho no tiene entorno DOM de pruebas: la lógica de pantalla va a `lib/por-asociar.ts` con prueba y la página se
    mide con grep. `errorMessage` y `formatDateTime` en `lib/format.ts`; `ErrorState` en `components/app/states.tsx`.

## 3. Alcance
**SÍ**
- Núcleo, genérico: el pack puede declarar `inbound?: { compareId, templates, senderCatalog, senderField, matchFields,
  reviewPath }` (cotejo que corre; plantillas cuyas operaciones se pueden asociar; mantenedor y campo con el correo
  autorizado; claves de campo que identifican la operación; ruta de la pantalla del cotejo con `{id}`). Sin `inbound`, o
  sin cualquiera de las dos variables (leídas en cada petición), las rutas de este bloque responden 404.
- Dirección por empresa: `<token>@<CORREO_ENTRADA_DOMINIO>`, con un token aleatorio de al menos 16 bytes (`crypto`) en
  minúsculas y dígitos; se crea la primera vez que se pide y después es siempre la misma; dos empresas nunca la comparten.
- Ruta pública `POST entrada/correo/:secreto`, en este orden y antes de cualquier escritura: (1) secreto igual a
  `CORREO_ENTRADA_SECRETO` en tiempo constante, si no 404 «Ruta no encontrada»; (2) tope del cuerpo de 1 MB (1.048.576
  bytes) con `bytesConTope`, si no 413 «La notificación es demasiado grande»; (3) JSON con `items` lista, si no 400 «Algo
  no salió bien. Inténtalo de nuevo.». Por cada elemento: (4) la empresa sale de la dirección de `Recipients`, `To` o `Cc`
  (texto o `{ Address }`) con el dominio configurado; (5) **remitente autorizado**, sin distinguir mayúsculas:
  `From.Address` igual al campo `senderField` de un ítem de `senderCatalog` de esa empresa, **o** igual al `email` de una
  persona de `users` de esa empresa con `role` `editor` o `admin` y `correoVerificado` distinto de `false`
  (**Respuesta:** RF-69 · S2); (6) `MessageId` no recibido antes en esa empresa; (7) la cuenta de la empresa activa. Un
  elemento que no pasa (4) a (7), o sin `MessageId`, se ignora sin escribir nada. Con cuerpo válido responde 200
  `{ "ok": true }`.
- Adjunto: el primero cuyo nombre admite el cotejo (`isSupported`), con `ContentLength` no mayor que `app.maxFileBytes`; se
  baja de `https://api.brevo.com/v3/inbound/attachments/{DownloadToken}` con la cabecera `api-key` = `BREVO_API_KEY`,
  cortando al pasar `maxFileBytes`, y se guarda en el almacenamiento interno de la empresa. Sin adjunto admitido, más
  grande que el tope o sin `BREVO_API_KEY`, cuenta como «sin adjunto». Una descarga que falla (red o status no 2xx)
  responde 500 sin escribir nada, para que el proveedor reintente.
- Asociación: candidatas = operaciones de la empresa no archivadas, de una plantilla de `inbound.templates` y con datos
  aprobados. Una candidata coincide si su identificador (RF-62) aparece como palabra en el asunto, el cuerpo de texto o el
  texto del adjunto, o si el valor aprobado de alguna clave de `matchFields` aparece en el texto del adjunto (RUT por
  `cleanRut`; texto completo con `normalizeText`). Con exactamente una: se coteja con `compareId` (evento «cotejo» de la
  bitácora del trabajo con `by` «correo de entrada»), el correo queda «asociado» a esa operación, se registra el hecho de
  la etapa y se emite el aviso, todo antes de responder. Sin adjunto, sin coincidencia o con varias: queda en «Por
  asociar» con su motivo `sin_adjunto`, `sin_coincidencia` o `varias`.
- **Datos de origen en el cotejo** (lo dejan `01-spec-RF-70.md` §3 SÍ y S4; INT-1 §3 SÍ): todo cotejo nacido de un correo
  (solo o asociado a mano) lleva `mailId` (id del registro) y `correo = { messageId, asunto, de, responderA?,
  referencias?, deMiembro? }`: `messageId` y `asunto` tal como llegan; `de` = `From.Address` tal como llega; `deMiembro:
  true` solo si el remitente pasó (5) por ser miembro de la empresa (ausente si pasó por el mantenedor); `responderA` =
  `ReplyTo.Address` solo sin `deMiembro`; `referencias` = la cabecera `References` (de `Headers` objeto o lista) partida
  por espacios, si viene. Los nombres son los de RF-70, que los lee.
- **Hecho de la etapa** (**Respuesta:** INT-1 · P1; lo deja `01-spec-RF-67.md` §3 NO): el cotejo nacido de un correo (solo
  o asociado a mano con adjunto) se guarda con `patchJob` pasando el hecho explícito `compare-inbound:<compareId>` (4.º
  parámetro `facts` de RF-67), en el mismo `update` que el cotejo. Qué etapa mueve y desde dónde vuelve lo declara el pack
  en `stages[].enters` y lo aplica la regla de RF-67; este bloque no declara etapas en `inbound`. Un cotejo subido a mano
  por `POST jobs/:id/compare` no emite el hecho, y asociar sin adjunto tampoco.
- **Aviso** (**Respuesta:** INT-1 · P3): `trabajo_listo` con `trabajo` = nombre de la operación y `enlace` =
  `enlaceApp(reviewPath)` con `{id}` reemplazado, al usuario `responsibleUserId(job)` de RF-67 (el asignado o, si no hay,
  quien la creó), solo cuando el cotejo nace solo de un correo (no al asociar a mano: lo hace la persona que lo ve).
- Cada correo guardado tiene: empresa, `messageId`, `inReplyTo` (si viene), asunto, remitente (dirección y nombre),
  `deMiembro`, fecha de recepción, nombre del adjunto y su ruta interna (`attachmentPath`), estado (`por_asociar` |
  `asociado`), motivo y `jobId` (si se asoció). El cuerpo del correo no se guarda. Colección por empresa `correos_entrada`
  (`paraEmpresa`).
- Rutas con sesión: `GET inbox` (todo rol: `{ address, items }`, solo los `por_asociar`, el más nuevo primero);
  `POST inbox/:id/associate` con `{ jobId }` (editor, cuenta activa: con adjunto coteja como la persona y responde
  `{ jobId, comparison }`; sin adjunto solo asocia y responde `{ jobId, comparison: null }`); `DELETE inbox/:id` (editor,
  cuenta activa: borra el registro y su adjunto). Lo ajeno o lo ya asociado, 404. SDK, fila en `CONTRATO-UI.md`, filas en
  `RUTAS`, casos de aislamiento y la prueba de solo lectura (con `inbox` en `GRUPOS`).
- Tarea diaria `limpieza`: borra los `por_asociar` con más de 30 días desde su recepción, con su adjunto. `deleteOrg`
  borra los correos de la empresa y su dirección.
- Nicho jurídico: `lib/pack.ts` declara `inbound` con `compareId: "visto-bueno"`, `templates: ["escritura"]`,
  `senderCatalog: "mutuarias"`, `senderField: "correoVistoBueno"`, `matchFields: ["comprador.rut", "comprador.nombre"]`
  y `reviewPath: "/operaciones/{id}/visto-bueno"`.
- Pantalla nueva `/operaciones/por-asociar` («Por asociar») y su entrada en la barra lateral, con la lógica de textos en
  `lib/por-asociar.ts`.

**NO**
- Leer o conectarse a una casilla (IMAP, Graph, Gmail), ni reenviar correos.
- Preparar o enviar la respuesta, su destinatario (también el de un reenvío de un miembro: `correoVistoBueno` o
  `sin_destinatario`), asunto y cabeceras de cadena (→ #66 RF-70, bloque 3 · Spec §1.14; está en el SÍ y en C3, C4 y C8
  de `01-spec-RF-70.md`). Aquí solo se llena `correo` con `deMiembro`.
- Declarar las etapas, sus disparadores (`compare-inbound:visto-bueno` con `from: ["con_reparos"]`), la regla de avance,
  `responsibleUserId` y el cambio de etapa por una persona (→ #66 RF-67, bloque 1 · Spec §1.14; está en el SÍ y en C7,
  C9, C13 y C17 de `01-spec-RF-67.md`). Los otros hechos de INT-1 · P1 (respuesta enviada → RF-70; carátula e informe
  definitivo → RF-71 y RF-67).
- Cambiar las reglas de «calza» del cotejo (→ #66 RF-68, bloque 2 · Spec §1.14; está en el SÍ de `01-spec-RF-68.md`).
- Borrar los correos asociados al eliminar una operación y registrar ver o descargar en la bitácora (→ #66 RF-75, bloque 6
  · Spec §1.14; está en el SÍ y en C9 y C10 de `01-spec-RF-75.md`).
- «Vistos buenos pendientes» en Inicio (→ #66 RF-67, bloque 1 · Spec §1.14; C21 y C28 de `01-spec-RF-67.md`).
- Crear la cuenta de Brevo, el subdominio, los MX o el aviso de entrada, o poner las variables en Doppler o Railway: lo
  hace `<responsable>` (plan §5 B).
- Un campo nuevo o varios correos por mutuaria en el mantenedor (`correoVistoBueno` no cambia), o una lista propia de
  remitentes autorizados (los miembros salen de `users`).
- Usar `SpamScore`, filtrar por spam, o guardar el cuerpo del correo.
- Tocar el middleware, `railway.json`, el nicho genérico, `capa_estructura_sass/`, un `package.json` o agregar una
  dependencia; refactor de `compare` más allá de poder llamarlo sin sesión de persona, con los datos de origen y con el
  hecho de la etapa.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `Pack.inbound?` (`InboundMailConfig`), `InboxItem`, `CompareResult.mailId?`; los campos de `CompareResult.correo?` los fija RF-70 (si el bloque aún no los tiene, se agregan aquí con esos nombres) |
| `capabase_core/src/entrada/brevo.ts` | crear | leer el aviso (`Recipients`/`To`/`Cc` como texto u objeto, `ReplyTo`, `Headers` lista u objeto) y bajar un adjunto con tope y `fetch` |
| `capabase_core/src/entrada/correo-entrada.ts` | crear | config desde el entorno, dirección por empresa, remitente autorizado (mantenedor o miembro), recibir, asociar, listar, asociar a mano, descartar, `borrarViejos`, `borrarDeEmpresa` |
| `capabase_core/src/engine/capabase.ts` | modificar | instancia `correoEntrada`; cotejo del correo sin sesión de persona, con datos de origen y el hecho `compare-inbound:<cotejo>` en `patchJob`; aviso a `responsibleUserId`; `limpieza` llama `borrarViejos`; `deleteOrg` borra correos y dirección |
| `capabase_core/src/api/rutas.ts` | modificar | `pub("POST", "entrada/correo/:secreto")`, `emp("GET", "inbox")`, `emp("POST", "inbox/:id/associate")`, `emp("DELETE", "inbox/:id")` |
| `capabase_core/src/api/handler.ts` | modificar | las cuatro acciones y el lector con tope de 1 MB |
| `capabase_core/src/client.ts` | modificar | `inbox()`, `associateInboxMail(id, jobId)`, `discardInboxMail(id)` |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | filas de las tres rutas con sesión |
| `capabase_core/test/correo-entrada.test.ts` | crear | C1–C21 |
| `capabase_core/test/aislamiento/casos-correo-entrada.ts` | crear | casos de las tres rutas con sesión (C22) |
| `capabase_core/test/aislamiento.test.ts` | modificar | `POST entrada/correo/:secreto` en `PUBLICAS_PERMITIDAS`; `correos_entrada` en `POR_EMPRESA` |
| `capabase_core/test/solo-lectura.test.ts` | modificar | `inbox` en `GRUPOS`; las dos mutaciones nuevas en `peticiones`; la cuenta sube en 2 (C23) |
| `capabase_core/test/integracion-acceso-venta.test.ts` | modificar | fila sumada tras la aprobación del bloque 3 (CE1): la lista fija de rutas públicas suma `POST entrada/correo/:secreto` |
| `capabase_core/test/integracion-cobro.test.ts` | modificar | fila sumada tras la aprobación del bloque 3 (CE1): la lista fija de rutas públicas suma `POST entrada/correo/:secreto` |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | fila sumada tras la aprobación del bloque 3 (CE1): la lista fija de rutas públicas suma `POST entrada/correo/:secreto` |
| `capabase_core/src/ingreso/propuesta.ts` | modificar | fila sumada tras la aprobación de la vuelta 2 del bloque 3 (CE1): exporta `rutsInText` para el correo de entrada (sin duplicar el extractor) |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `inbound` |
| `capausuario_nicho_juridico/tests/correo-entrada.test.ts` | crear | C25–C27 |
| `capausuario_nicho_juridico/lib/por-asociar.ts` | crear | textos de motivo, botón y estado en vuelo |
| `capausuario_nicho_juridico/lib/por-asociar.test.ts` | crear | C28 |
| `capausuario_nicho_juridico/app/(app)/operaciones/por-asociar/page.tsx` | crear | pantalla «Por asociar» |
| `capausuario_nicho_juridico/components/app/app-sidebar.tsx` | modificar | entrada «Por asociar»; `isActive` de «Operaciones» la excluye |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de las pruebas del núcleo (C1–C24, inventados):** `MemoryStore` (C7 también `FileStore` y `PostgresStore` con
PGlite), `LocalStorage` en carpeta temporal, `LocalGateway`, `fetch` simulado con `vi.stubGlobal` (ninguna llamada a la
red). Entorno con `vi.stubEnv`: `CORREO_ENTRADA_DOMINIO` = `entrada.prueba`, `CORREO_ENTRADA_SECRETO` = `"s".repeat(40)`,
`BREVO_API_KEY` = `"k".repeat(20)`, `CAPABASE_APP_URL` = `https://app.prueba`. Pack de prueba sin términos de un rubro:
campos `cliente.nombre` (text) y `cliente.rut` (rut); mantenedor `emisores` (campos `nombre` text, `correo` email);
plantillas `doc` y `otra`; un `compare` `rev` con los dos campos; etapas (forma de RF-67), en este orden: `inicio`
«Inicio»; `en_rev` «En revisión» con `enters: [{ on: "compare-inbound:rev", from: ["con_obs"] }]`; `con_obs` «Con
observaciones»; `cerrado` «Cerrado»; `inbound: { compareId: "rev", templates: ["doc"], senderCatalog: "emisores",
senderField: "correo", matchFields: ["cliente.rut", "cliente.nombre"], reviewPath: "/x/{id}/rev" }`. Empresa «Empresa
Prueba» con `admin@prueba.test` (admin, sin `correoVerificado`), `editor@prueba.test` (editor, `correoVerificado: true`),
`lector@prueba.test` (lector) y `nuevo@prueba.test` (editor, `correoVerificado: false`); empresa B «Otra Prueba» con
`admin-b@prueba.test`. Ítem «Emisor Uno» con `correo` `vb@emisor.prueba`. Operación «Operación Prueba» de plantilla `doc`,
creada por el editor, en etapa `inicio`, con `assignee` = id del editor y datos aprobados `cliente.nombre` = «Persona
Prueba Uno» y `cliente.rut` = «12.345.678-5». `aviso(x)` = `{ items: [x] }` con `MessageId` `<m1@emisor.prueba>`, `From`
`{ Address: "vb@emisor.prueba", Name: "Emisor Uno" }`, `Recipients` `[<dirección de la empresa>]`, `Subject` «Borrador»,
`RawTextBody` «Adjunto borrador» y `Attachments` `[{ Name: "borrador.txt", ContentType: "text/plain", ContentLength: 80,
DownloadToken: "tok-1" }]`, más lo que cambie cada caso; el `fetch` de `tok-1` responde 200 con «Comprador Persona Prueba
Uno, RUT 12.345.678-5». Las rutas se llaman por el handler; las de sesión, con cookie y `Origin`.

*Núcleo: dirección y apagado*
- **C1** · Dado la empresa con las dos variables · Cuando el lector llama dos veces `GET inbox` y el admin de B lo llama una
  vez · Entonces las tres responden 200; las dos del lector traen la misma `address`, que calza con
  `^[a-z0-9]{26,}@entrada\.prueba$`, e `items` `[]`; la de B trae otra `address`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C1 · cada empresa tiene una dirección propia y estable»
- **C2** · Dado (a) sin `CORREO_ENTRADA_DOMINIO`, (b) sin `CORREO_ENTRADA_SECRETO`, (c) con las dos variables y un pack sin
  `inbound` · Cuando se llama `GET inbox` con sesión y `POST entrada/correo/<secreto>` con `aviso({})` · Entonces las seis
  responden 404 `{ "error": "Ruta no encontrada" }`, `fetch` no se llamó y `POST jobs/:id/compare` con `borrador.txt`
  sigue respondiendo 200 con su `CompareResult`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C2 · sin las variables o sin inbound no existe y el cotejo a mano sigue»

*Núcleo: la ruta pública, en su orden*
- **C3** · Dado la empresa de los datos · Cuando se hace `POST entrada/correo/otro-secreto` con `aviso({})`; otro con el
  secreto bueno y `content-length` 1.048.577; otro con el secreto bueno, sin `content-length` y 1.100.000 bytes por trozos;
  y otro con el secreto bueno y el cuerpo `no es json` · Entonces responden 404 «Ruta no encontrada», 413 `{ "error": "La
  notificación es demasiado grande" }`, 413 igual y 400 `{ "error": "Algo no salió bien. Inténtalo de nuevo." }`; `fetch`
  no se llamó y `correos_entrada` de la empresa sigue vacía
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C3 · secreto, tope y JSON antes de escribir»
- **C4** · Dado lo de C3 · Cuando se hace `POST entrada/correo/<secreto>` con un cuerpo de seis elementos, cada uno con
  otro `MessageId`: (a) `Recipients` `["nadie@entrada.prueba"]`; (b) `From.Address` `otro@ajeno.prueba`; (c) sin
  `MessageId`; (d) `From.Address` `lector@prueba.test`; (e) `From.Address` `nuevo@prueba.test`; (f) `From.Address`
  `admin-b@prueba.test` · Entonces responde 200 `{ "ok": true }`, `fetch` no se llamó, `correos_entrada` sigue vacía y la
  operación sigue con 0 cotejos · **Respuesta:** issue.md §Respuestas RF-69 · S2 (lector, correo sin verificar y miembro
  de otra empresa no son remitentes autorizados)
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C4 · destinatario desconocido, remitente no autorizado o sin MessageId: no se escribe nada»
- **C5** · Dado lo de C3 · Cuando se hace el POST con `aviso({ From: { Address: "VB@Emisor.Prueba" }, Recipients: [],
  To: [{ Address: <dirección en mayúsculas> }] })` · Entonces responde 200 y la operación tiene 1 cotejo
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C5 · mayúsculas y dirección en To»
- **C6** · Dado la empresa con la cuenta suspendida · Cuando se hace el POST con `aviso({})` · Entonces responde 200,
  `fetch` no se llamó y `correos_entrada` sigue vacía
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C6 · cuenta suspendida: se ignora»

*Núcleo: una sola coincidencia*
- **C7** · Dado la empresa de los datos, en cada uno de `MemoryStore`, `FileStore` y `PostgresStore` · Cuando se hace el
  POST con `aviso({})` y después el mismo cuerpo otra vez · Entonces las dos responden 200; `fetch` se llamó una sola vez,
  con la URL `https://api.brevo.com/v3/inbound/attachments/tok-1` y la cabecera `api-key` igual a `BREVO_API_KEY`; la
  operación tiene 1 cotejo con `configId` «rev», `fileName` «borrador.txt», `mailId` igual al `id` del único registro de
  `correos_entrada` y `correo` igual a `{ messageId: "<m1@emisor.prueba>", asunto: "Borrador", de: "vb@emisor.prueba" }`
  (sin `deMiembro`); el registro está `asociado` con `jobId` de la operación, `deMiembro: false` y sin el cuerpo del
  correo; la bitácora del trabajo trae un evento «cotejo» con `by` «correo de entrada»; y `app.avisos.listar(org,
  editorId)` trae 1 aviso `trabajo_listo` con asunto «Un documento espera tu revisión» y cuerpo «El trabajo «Operación
  Prueba» está listo para revisar en https://app.prueba/x/<jobId>/rev.» (todo esto ya está al volver el primer POST)
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C7 · coincidencia única: coteja, asocia y avisa una sola vez»
- **C8** · Dado lo de C7 sin enviar nada aún · Cuando se hacen tres POST con `MessageId` distintos: (a) el adjunto dice solo
  «RUT 12345678-5»; (b) el adjunto dice solo «persona prueba uno»; (c) el adjunto dice «sin datos» y `Subject` trae el
  identificador de la operación (8 últimos caracteres del `id`, en mayúsculas) · Entonces la operación tiene 3 cotejos y
  los tres correos quedan `asociado`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C8 · se asocia por RUT, por nombre o por identificador»
- **C9** · Dado lo de C7 · Cuando la descarga del adjunto responde 500 · Entonces el POST responde 500, `correos_entrada`
  sigue vacía, la operación sigue con 0 cotejos y en `inicio`, y ningún `console.error`/`console.info` ni la llamada a
  `reportarError` contiene el valor de `CORREO_ENTRADA_SECRETO` (la ruta del aviso es `entrada/correo/:secreto`)
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C9 · descarga fallida: 500 sin escribir y sin el secreto en el log»
- **C10** · Dado lo de C7 · Cuando se hace el POST con `aviso({ ReplyTo: { Address: "respuestas@emisor.prueba" }, Headers:
  { References: "<hilo-0@emisor.prueba> <hilo-1@emisor.prueba>" } })` y otro, con otro `MessageId`, con `Headers` en
  lista `[{ Name: "References", Value: "<hilo-0@emisor.prueba>" }]` · Entonces el primer cotejo trae `correo.responderA`
  «respuestas@emisor.prueba» y `correo.referencias` `["<hilo-0@emisor.prueba>", "<hilo-1@emisor.prueba>"]`, y el segundo
  `correo.referencias` `["<hilo-0@emisor.prueba>"]`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C10 · el cotejo lleva ReplyTo y References del correo»

*Núcleo: reenvío de un miembro (Respuesta RF-69 · S2)*
- **C11** · Dado lo de C7 sin enviar nada aún · Cuando se hacen dos POST con `MessageId` distintos: (a) `From` `{ Address:
  "Editor@Prueba.test" }` y `ReplyTo` `{ Address: "editor@prueba.test" }`; (b) `From` `{ Address: "admin@prueba.test" }`
  (el `admin` sin `correoVerificado`, persona anterior a la verificación) · Entonces los dos responden 200, la operación
  tiene 2 cotejos y los dos traen `correo.deMiembro: true`, `correo.de` igual a la dirección recibida y sin
  `correo.responderA`; los dos registros quedan `asociado` con `deMiembro: true` · **Respuesta:** issue.md §Respuestas
  RF-69 · S2 (el destinatario de la respuesta para estos cotejos lo miden C3, C4 y C8 de `01-spec-RF-70.md`)
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C11 · un editor o admin verificado puede reenviar»

*Núcleo: etapa y aviso (Respuestas INT-1 · P1 y P3)*
- **C12** · Dado cuatro operaciones como la de los datos, cada una con un RUT propio, en etapa (a) `inicio`, (b) `con_obs`,
  (c) `cerrado` y (d) `en_rev`, y una quinta (e) en `inicio` · Cuando llega un correo cotejado para cada una de (a) a (d),
  y el editor sube a (e) `borrador.txt` con `POST jobs/:id/compare` · Entonces (a) queda en `en_rev` con una entrada nueva
  `{ stage: "en_rev", by: "sistema" }` en `stageHistory` y un evento de `audit` `{ by: "sistema", action: "etapa", detail:
  "Inicio → En revisión" }`; (b) queda en `en_rev` con `detail` «Con observaciones → En revisión»; (c) sigue en `cerrado`,
  (d) en `en_rev` y (e) en `inicio`, ninguna de las tres con entradas nuevas en `stageHistory` ni eventos `etapa`
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C12 · un correo cotejado lleva a la etapa de revisión y vuelve desde observaciones»
- **C13** · Dado (a) la operación de los datos con `assignee` cambiado al admin por `PATCH jobs/:id` y (b) otra igual
  guardada directo en el almacén sin `assignee`, creada por el editor · Cuando llega un correo cotejado para cada una ·
  Entonces el aviso `trabajo_listo` de (a) está en `app.avisos.listar(org, adminId)` y no en la del editor, y el de (b) en
  la del editor (quien la creó)
  · **Respuesta:** issue.md §Respuestas INT-1 · P3
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C13 · el aviso va al responsable o, sin él, a quien creó la operación»

*Núcleo: «Por asociar»*
- **C14** · Dado lo de C7 más una segunda operación «Operación Prueba Dos» de `doc` con el mismo `cliente.rut`, y una
  archivada y otra de plantilla `otra`, ambas con `cliente.rut` «22.222.222-2» · Cuando se hacen seis POST con `MessageId`
  distintos: (a) sin `Attachments`; (b) adjunto «RUT 99.999.999-9»; (c) adjunto «RUT 12.345.678-5»; (d) adjunto «RUT
  22.222.222-2»; (e) adjunto `datos.zip`; (f) `ContentLength` mayor que `maxFileBytes` · Entonces ninguna operación recibe
  cotejos, avisos ni cambios de etapa y `GET inbox` del lector trae 6 `items` en orden de llegada inverso con `reason`: (f)
  `sin_adjunto`, (e) `sin_adjunto`, (d) `sin_coincidencia`, (c) `varias`, (b) `sin_coincidencia`, (a) `sin_adjunto`; cada
  uno con `id`, `from` «vb@emisor.prueba», `subject`, `receivedAt` y `attachmentName` («borrador.txt» en b, c y d; `null`
  en a, e y f); `fetch` no se llamó para (e) ni para (f)
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C14 · sin adjunto, sin coincidencia o con varias: Por asociar»
- **C15** · Dado lo de C14 sin `BREVO_API_KEY` · Cuando se hace un POST con `aviso({ MessageId: "<m9@emisor.prueba>" })` ·
  Entonces responde 200, `fetch` no se llamó y el correo queda en `GET inbox` con `reason` `sin_adjunto`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C15 · sin clave del proveedor no se baja el adjunto»
- **C16** · Dado el ítem (c) de C14 · Cuando el editor hace `POST inbox/<id>/associate` con `{ jobId: <Operación Prueba> }`
  · Entonces responde 200 `{ jobId, comparison }` con `comparison.mailId` = `<id>`, `fileName` «borrador.txt» y
  `comparison.correo.messageId` el del ítem; el evento «cotejo» de bitácora tiene `by` = correo del editor; la operación
  pasa de `inicio` a `en_rev` con `stageHistory` `{ stage: "en_rev", by: "sistema" }`; no se emite un aviso
  `trabajo_listo` nuevo; y `GET inbox` ya no trae ese ítem · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C16 · asociar a mano coteja como la persona»
- **C17** · Dado el ítem (a) de C14 · Cuando el editor lo asocia a «Operación Prueba» · Entonces responde 200 `{ jobId,
  comparison: null }`, la operación sigue con 0 cotejos y en `inicio`, y el registro queda `asociado` con ese `jobId`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C17 · asociar sin adjunto solo vincula»
- **C18** · Dado los ítems de C14 · Cuando (a) el lector hace `POST inbox/<id>/associate`; (b) el lector hace `DELETE
  inbox/<id>`; (c) el editor asocia a un `jobId` inexistente; (d) el editor asocia el ítem ya asociado en C16; (e) el
  editor asocia el ítem (b) a una operación sin datos aprobados · Entonces responden 403 `{ "error": "Tu rol no permite
  esta acción" }`, 403 igual, 404, 404 y 409 `{ "error": "Este trabajo todavía no tiene datos aprobados para cotejar" }`;
  y en (e) el ítem sigue en `GET inbox`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C18 · rol, operación inexistente, ya asociado y sin datos»
- **C19** · Dado el ítem (b) de C14, con su adjunto guardado · Cuando el editor hace `DELETE inbox/<id>` · Entonces responde
  200 `{ "ok": true }`, el registro ya no está en `correos_entrada` y el archivo de `attachmentPath` ya no existe
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C19 · descartar borra el correo y su adjunto»
- **C20** · Dado tres correos de la empresa: `por_asociar` de hace 31 días (con adjunto), `por_asociar` de hace 29 días y
  `asociado` de hace 40 días · Cuando corre `app.tareas.correr(ahora)` con la tarea `limpieza` pendiente; y después la
  empresa se da de baja con `DELETE org` · Entonces tras la tarea quedan solo el de 29 días y el asociado, y el adjunto del
  de 31 días ya no existe; tras la baja `correos_entrada` de esa empresa está vacía y un POST a su antigua dirección
  responde 200 sin escribir nada
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C20 · los no asociados se borran a los 30 días y con la baja de la empresa»
- **C21** · Dado los archivos nuevos del núcleo · Cuando la prueba lee la fuente de `capabase_core/src/entrada/brevo.ts` y
  `capabase_core/src/entrada/correo-entrada.ts` y busca `/mutuari|comprador|escritura|notar[ií]a|visto bueno|abogad|\bode\b/i`
  · Entonces no hay coincidencias (ADR-045)
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C21 · sin términos del rubro en lo común»

*Núcleo: tabla de rutas, solo lectura y contrato*
- **C22** · Dado `RUTAS` · Cuando corre la prueba de aislamiento · Entonces `RUTAS` trae `{ metodo: "POST", patron:
  "entrada/correo/:secreto", sesion: false }` (y está en `PUBLICAS_PERMITIDAS`), y `GET inbox`, `POST inbox/:id/associate`
  y `DELETE inbox/:id` con `sesion: true` y sus casos en `capabase_core/test/aislamiento/casos-correo-entrada.ts` (la sesión
  de B no ve, asocia ni borra un correo de A: 404); `POR_EMPRESA` trae `correos_entrada`
  · **Verifica:** `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` termina sin fallas
- **C23** · Dado una empresa en solo lectura · Cuando corre la prueba de solo lectura · Entonces `GRUPOS` trae `inbox`,
  `peticiones` trae `POST inbox/:id/associate` y `DELETE inbox/:id`, ambas responden 402 con el mismo cuerpo que las demás
  mutaciones, y la cuenta es 2 más que la que dejen los bloques 1 y 2 de esta tanda (hoy 29)
  · **Verifica:** `pnpm --filter @capabase/core exec vitest run test/solo-lectura.test.ts` termina sin fallas
- **C24** · Dado `capabase_core/docs/CONTRATO-UI.md` · Cuando se busca `inbox` · Entonces hay una línea con `GET inbox` e
  `inbox(`, otra con `POST inbox/:id/associate`, `associateInboxMail` y `editor`, y otra con `DELETE inbox/:id`,
  `discardInboxMail` y `editor`
  · **Verifica:** `rg -n -g '!.fabrica' 'inbox' capabase_core/docs/CONTRATO-UI.md` da al menos 3 líneas (hoy 0)

*Nicho jurídico* (app con el pack del nicho, `MemoryStore`, `LocalStorage` temporal, `LocalGateway`, `fetch` simulado, la
semilla «Administradora de Mutuos Ejemplo S.A.» con `correoVistoBueno` `vb@mutuaria.prueba` puesto en la prueba, un admin
recién registrado con `app.register` (`correoVerificado: false`), `editora@prueba.test` con invitación aceptada (editor,
verificada) y una operación `escritura` de esa mutuaria en etapa `escritura_lista`, con `assignee` = id de la editora y
`comprador.nombre` «Persona Prueba» y `comprador.rut` «11.111.111-1» aprobados)
- **C25** · Dado `capausuario_nicho_juridico/lib/pack.ts` · Cuando se importa `pack` · Entonces `pack.inbound` es `{
  compareId: "visto-bueno", templates: ["escritura"], senderCatalog: "mutuarias", senderField: "correoVistoBueno",
  matchFields: ["comprador.rut", "comprador.nombre"], reviewPath: "/operaciones/{id}/visto-bueno" }`; la etapa
  `en_visto_bueno` de `pack.stages` tiene un disparador con `on` = `"compare-inbound:" + pack.inbound.compareId`; y los
  campos de `mutuarias` siguen siendo los de hoy (`lib/insumos.test.ts:105` en verde)
  · **Verifica:** `capausuario_nicho_juridico/tests/correo-entrada.test.ts` › «C25 · el pack declara el correo de entrada»
- **C26** · Dado lo de arriba · Cuando se hace `POST entrada/correo/<secreto>` desde `vb@mutuaria.prueba` con un adjunto
  `borrador.txt` = «Comprador Persona Prueba, RUT 11.111.111-1» · Entonces la operación tiene 1 cotejo con `configId`
  «visto-bueno», `mailId` y `correo` sin `deMiembro`; queda en etapa `en_visto_bueno`; el aviso `trabajo_listo` está en
  `app.avisos.listar` de la editora (su `assignee`) con el enlace que termina en `/operaciones/<jobId>/visto-bueno`; y
  `GET jobs/:id/folder` lista lo mismo que antes del POST (RN-11) · **Respuesta:** issue.md §Respuestas INT-1 · P1 e
  INT-1 · P3
  · **Verifica:** `capausuario_nicho_juridico/tests/correo-entrada.test.ts` › «C26 · un visto bueno de la mutuaria se coteja en su operación»
- **C27** · Dado la operación de C26 pasada a `con_reparos` por `PATCH jobs/:id` · Cuando llegan dos POST con `MessageId`
  distintos y el mismo adjunto: (a) desde el correo del admin sin verificar; (b) desde `editora@prueba.test` · Entonces (a)
  no agrega cotejo ni cambia la etapa; (b) agrega 1 cotejo con `correo.deMiembro: true` y la operación vuelve a
  `en_visto_bueno` · **Respuesta:** issue.md §Respuestas RF-69 · S2 e INT-1 · P1
  · **Verifica:** `capausuario_nicho_juridico/tests/correo-entrada.test.ts` › «C27 · el reenvío de la editora vuelve a En visto bueno»

*Nicho jurídico: pantalla* (sin entorno DOM: lógica en `lib/por-asociar.ts`, página por grep)
- **C28** · Dado `lib/por-asociar.ts` · Cuando se llaman sus funciones · Entonces `textoMotivo("sin_adjunto")` es «Llegó
  sin un borrador adjunto.», `textoMotivo("sin_coincidencia")` «No encontramos la operación a la que corresponde.»,
  `textoMotivo("varias")` «Coincide con más de una operación.»; `textoBotonAsociar(true)` «Asociar y cotejar» y
  `textoBotonAsociar(false)` «Asociar»; `textoAsociando(true)` «Cotejando…» y `textoAsociando(false)` «Asociando…»
  · **Verifica:** `capausuario_nicho_juridico/lib/por-asociar.test.ts` › «C28 · textos de Por asociar»
- **C29** · Dado `/operaciones/por-asociar` con sesión · Cuando carga · Entonces llama `api.inbox()`; con 404 muestra «El
  correo de entrada no está activo. Sube el borrador en el cotejo de cada operación.»; con otro error muestra un
  `ErrorState` «No pudimos cargar los correos por asociar» con reintento y nunca «No hay correos por asociar.»; con la
  lista vacía muestra «No hay correos por asociar.»; arriba, «Reenvía a esta dirección los correos de visto bueno:», la
  dirección y «Copiar dirección» (avisa «Dirección copiada.» o «No pudimos copiar. Selecciona el texto y cópialo a
  mano.»); cada correo va en una tarjeta con remitente, asunto, fecha (`formatDateTime`), nombre del adjunto o «Sin
  adjunto» y `textoMotivo`; para editor y admin: campo «Buscar la operación» que llama `api.listJobs`, selector
  «Operación», botón `textoBotonAsociar` que llama `api.associateInboxMail` y queda deshabilitado con `textoAsociando`
  (con adjunto sigue en vuelo hasta pasar a `/operaciones/<jobId>/visto-bueno`; sin adjunto avisa «Correo asociado a la
  operación.» y quita la tarjeta; con error se rehabilita y muestra `errorMessage(e)` junto al botón); botón «Descartar»
  que abre un diálogo «¿Descartar este correo?» con «Se borra el correo y su adjunto. No se puede deshacer.», «Cancelar» y
  «Descartar», que llama `api.discardInboxMail` y queda «Descartando…» en vuelo; un lector ve «Tu rol es de solo lectura:
  puedes ver estos correos, pero no asociarlos ni descartarlos.» y ningún botón de asociar ni descartar
  · **Verifica:** `rg -n -g '!.fabrica' 'api\.inbox\(|El correo de entrada no está activo|No pudimos cargar los correos por asociar|No hay correos por asociar\.|Reenvía a esta dirección los correos de visto bueno|Copiar dirección|Dirección copiada\.|Sin adjunto|textoMotivo\(|Buscar la operación|api\.listJobs\(|textoBotonAsociar\(|api\.associateInboxMail\(|textoAsociando\(|/visto-bueno|Correo asociado a la operación\.|errorMessage\(|¿Descartar este correo\?|Se borra el correo y su adjunto|api\.discardInboxMail\(|Descartando…|Tu rol es de solo lectura' 'capausuario_nicho_juridico/app/(app)/operaciones/por-asociar/page.tsx'`
  da al menos una línea por cada patrón (hoy el archivo no existe)
- **C30** · Dado la barra lateral y la página · Cuando se revisan · Entonces `app-sidebar.tsx` trae la entrada
  `/operaciones/por-asociar` con la etiqueta «Por asociar» e `isActive` de `/operaciones` excluye `/operaciones/por-asociar`;
  la página no usa `<Table` (tarjetas apiladas para 375 px) y ninguna línea agregada en las dos trae un ancho fijo en px ni
  una clase de color fuera del tema
  · **Verifica:** `rg -n -g '!.fabrica' '/operaciones/por-asociar|Por asociar|por-asociar' capausuario_nicho_juridico/components/app/app-sidebar.tsx`
  da al menos 2 líneas; `rg -c -g '!.fabrica' '<Table' 'capausuario_nicho_juridico/app/(app)/operaciones/por-asociar/page.tsx'`
  no imprime nada; y `git diff origin/dev...HEAD -- 'capausuario_nicho_juridico/app/(app)/operaciones/por-asociar/page.tsx' capausuario_nicho_juridico/components/app/app-sidebar.tsx ':(exclude).fabrica'`
  no trae líneas agregadas que calcen con `w-\[\d+px\]|min-w-\[\d+px\]|(bg|text|border)-(red|green|blue|yellow|gray|slate)-\d`

Camino de error: C3, C9, C18 (mensajes del núcleo: «Ruta no encontrada», «La notificación es demasiado grande», «Algo no
salió bien. Inténtalo de nuevo.», «Tu rol no permite esta acción», el 409 de `compare`) y en pantalla `errorMessage` junto
al botón (C29). Regla D: «Cotejando…» (sigue en vuelo hasta cambiar de pantalla), «Asociando…» y «Descartando…» con el
botón deshabilitado; descartar pide confirmación (ADR-010).

## 6. Riesgos y supuestos
- **Riesgo de datos:** escrituras nuevas en la base (`correos_entrada`, la dirección de cada empresa, `job.comparisons`,
  `job.stage`/`stageHistory` por el hecho, la bitácora del trabajo y `avisos`, que también manda correo según las
  preferencias) y en el almacenamiento interno (adjuntos). Descartar y la limpieza de 30 días borran sin vuelta atrás
  (descartar pide confirmación). Sin escritura en el orquestador. La única llamada externa es la descarga del adjunto
  (GET, simulada en las pruebas). Los correos guardan remitente y asunto (datos personales): no se guarda el cuerpo y se
  borran con la baja.
- **Riesgo de seguridad:** ruta pública por diseño. Defensa: secreto de 40+ caracteres comparado en tiempo constante y
  nunca en el log (C9), tope de 1 MB antes de leer (RO-110), remitente autorizado y empresa por una dirección aleatoria,
  adjunto con tope y solo del proveedor fijo. `From` se puede falsificar: aceptar también a los miembros (Respuesta RF-69
  · S2) amplía quién puede disparar un cotejo, pero el daño máximo sigue siendo un cotejo extra, un cambio de etapa que
  una persona corrige (INT-1 · P1) o un correo en «Por asociar»; nunca un envío (RF-70 exige confirmación) y la respuesta
  de un reenvío nunca va a quien reenvió (`01-spec-RF-70.md` C3 y C8, que leen el `deMiembro` de aquí, C11).
  `CORREO_ENTRADA_SECRETO` y `BREVO_API_KEY` solo en Doppler.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts`, `capabase_core/src/api/handler.ts` y
  `capabase_core/src/api/rutas.ts` (skill `reglas-proyecto`; `riesgo.reglas_proyecto`). No toca el middleware ni
  `railway.json`; si el constructor los tocara, seguiría alto y sería hallazgo (§3 NO).
- **Mismos archivos que otros bloques:** `capabase.ts`, `types.ts`, `handler.ts`, `rutas.ts`, `client.ts`,
  `CONTRATO-UI.md`, `solo-lectura.test.ts`, `aislamiento.test.ts`, `lib/pack.ts` y `app-sidebar.tsx` (RF-74 suma
  «Reportes»). Los bloques van en serie: este parte de lo que dejen el 1 (`stages`, `patchJob` con `facts`,
  `responsibleUserId`) y el 2 (cotejo). Con RF-70, en el mismo bloque, comparte `CompareResult.correo`.
- **Choque Spec / Respuesta (se reporta, no bloquea):** RF-69 dice «acepta solo remitentes autorizados por mutuaria»; la
  Respuesta RF-69 · S2 suma a los miembros editor o admin verificados. Se lee como la definición de «autorizado» que da
  `<responsable>` (el miembro reenvía el correo de la mutuaria), y se aplica; el texto de la Spec no lo recoge todavía.
- **S1 · Procesar en la misma petición:** asociar, cotejar, registrar el hecho y avisar ocurren antes de responder al
  aviso, así «antes de 15 minutos» se cumple sin cola. Fuente: RF-69; ADR-050.
- **S2 · Miembro activo** = una persona que existe en `users` con el `orgId` de la empresa (quitarla la borra,
  `capabase.ts:872`), con `role` `editor` o `admin` y `correoVerificado` distinto de `false` (ausente = verificada,
  `verificacion.ts`). Fuente: **Respuesta** RF-69 · S2; código medido.
- **S3 · Asociación:** sin limitar las candidatas a la mutuaria del remitente (un miembro no tiene mutuaria); RUT por forma
  limpia, nombre completo normalizado, identificador de RF-62 como palabra; el cotejo corre solo con una coincidencia.
  Fuente: RF-69 («por RUT, nombre u operación»); issue, Notas («supuesto más simple»).
- **S4 · Adjunto:** el primero que el cotejo admite; uno grande, de otro formato o sin clave para bajarlo cuenta como «sin
  adjunto». Una descarga fallida responde 500 para que el proveedor reintente. Fuente: RF-69.
- **S5 · Lo que se ignora** (destinatario desconocido, remitente no autorizado, sin `MessageId`, cuenta no activa)
  responde 200 sin escribir. Fuente: RF-69 («acepta solo»); issue, Notas.
- **S6 · Aviso:** se reutiliza `trabajo_listo` (texto de RF-30) para no inventar uno; destinatario según la **Respuesta**
  INT-1 · P3 con `responsibleUserId` de RF-67. Al asociar a mano no se avisa: lo hace una persona que ya está mirando
  (RF-69: «se avisa» va con «si hay una sola coincidencia se coteja»). Fuente: RF-69; `reglas-proyecto` §Mensajes.
- **S7 · Datos de origen de un reenvío:** `responderA` se omite con `deMiembro: true` (el `ReplyTo` de un reenvío manual
  es de quien reenvía). Asunto y cadena del reenvío se guardan tal como llegan; RF-70 los ignora para un reenvío
  (`01-spec-RF-70.md` S3). Si RF-70 construido nombra distinto los campos de `correo`, se usan los suyos y C7, C10, C11,
  C16, C26 y C27 miden el mismo comportamiento.
- **S8 · Hecho de la etapa:** se emite con el nombre que fija RF-67 (`compare-inbound:<compareId>`). Si el bloque 1
  construido lo nombra distinto, se usa el suyo y C12, C16, C26 y C27 miden lo mismo. La vuelta desde «Con reparos» la
  declara el pack en el `from` del disparador (RF-67 C7 y C17), no este bloque.
- **S9 · Textos nuevos de pantalla** (C28, C29) y `by` «correo de entrada»: la Spec solo fija «Por asociar». Fuente: issue,
  Notas («supuesto más simple»).
- **S10 · Tope del aviso 1 MB:** el aviso trae el cuerpo HTML pero no los adjuntos; 64 KB de la notificación de cobro no
  alcanza para un reenvío con historial. Fuente: referencia Brevo «Lo que llega»; RO-110.
- **Por confirmar con la cuenta real** (issue, Notas; ADR-050; `<responsable>` lo contrasta en `dev`, plan §5 C.3):

| Dato | Supuesto para construir |
|---|---|
| Ruta de descarga del adjunto | `GET https://api.brevo.com/v3/inbound/attachments/{DownloadToken}` con cabecera `api-key` |
| Permiso de `BREVO_API_KEY` | hoy solo «Emails transaccionales»: puede hacer falta otra clave; sin permiso, la descarga falla (500 y reintento) |
| Autenticación del aviso | no documentada: el secreto va en la ruta |
| Reintentos del proveedor | puede repetir: `MessageId` evita procesar dos veces |
| Tiempo máximo de respuesta del aviso | desconocido; con el cotejo local alcanza; con lectura con IA podría pasarse (S1) |
| Forma de `Recipients`, `To`, `Cc` | se aceptan textos y objetos `{ Address }` |
| `Headers` y `Spam.Score` / `SpamScore` | `Headers` objeto o lista `{ Name, Value }`; el spam no se usa |
| Tamaño máximo y plan exigido | tope propio de la app (`maxFileBytes` para el adjunto, 1 MB el aviso) |
| Un reenvío manual conserva el adjunto del borrador | sí; si llega sin adjunto, queda «Por asociar» con `sin_adjunto` |

## 7. Preguntas abiertas
- Ninguna. La Respuesta RF-69 · S2 está aplicada en C4, C11 y C27 (y su destinatario, en RF-70); INT-1 · P1, en lo que
  toca a este bloque, en C12, C16, C26 y C27; INT-1 · P3 en C7, C13 y C26. El choque de redacción con la Spec (remitentes
  «por mutuaria») va en §6 y no bloquea: lo decidió `<responsable>`.

## 8. Fuera de la Spec
- Avisar a alguien cuando un correo queda en «Por asociar» (RF-69 solo dice que queda ahí y la persona decide).
- Mostrar en «Por asociar» las operaciones candidatas cuando coinciden varias.
- Incluir los correos de entrada en la exportación de datos de la empresa.
- Mostrar en pantalla que un correo llegó reenviado por un miembro.

---

<!-- 01-spec-RF-70.md -->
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
