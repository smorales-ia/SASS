# Spec · tarea 66 · RF-69 · Correo de visto bueno (bloque 3 de la tanda «Visto bueno, informe final y seguimiento»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #66 · **Bloque:** 3 «correo de visto bueno y respuesta» (con RF-70)

## 1. Objetivo
Cada empresa del nicho jurídico recibe una dirección de correo propia e imposible de adivinar, a la que reenvía los
correos de visto bueno de las mutuarias. La app recibe ese reenvío por un aviso del proveedor de correo (nunca lee la
casilla de nadie), acepta solo remitentes autorizados en el mantenedor, asocia el borrador adjunto a su operación y lo
coteja solo cuando la coincidencia es única; lo demás queda en «Por asociar» para que una persona (editor o admin) decida.
Sin las variables, todo sigue como hoy: el PDF se sube a mano en el cotejo.

## 2. Contexto (fuentes)
- Spec §1.14 · **RF-69** (por el mapa: línea 204, sin ⚠). Sus partes: (a) con `CORREO_ENTRADA_DOMINIO` y
  `CORREO_ENTRADA_SECRETO`, una dirección propia e imposible de adivinar por empresa; la app no lee la casilla de nadie;
  (b) `POST entrada/correo/:secreto` acepta solo remitentes autorizados por mutuaria, con tope de tamaño y sin repetir un
  mismo mensaje; (c) el borrador adjunto se asocia por RUT, nombre u operación; con una sola coincidencia se coteja y se
  avisa antes de 15 minutos; (d) sin adjunto, sin coincidencia o con varias, queda en «Por asociar» y la persona decide;
  (e) los no asociados se borran a los 30 días; (f) sin las variables se sigue subiendo el PDF a mano.
- Spec §1.14 · RF-68 (cotejo por mutuaria, bloque 2 de esta tanda: este bloque usa el cotejo tal como lo deje) · RF-70
  (responder en la misma cadena, mismo bloque: usa el `messageId` que este guarda) · RF-62 (identificador corto de la
  operación: los 8 últimos caracteres del `id`, `JobSummary.code`) · RF-28 (tarea diaria `limpieza`) · RF-29/RF-30
  (avisos; el evento `trabajo_listo` ya existe en `capabase_core/src/avisos/textos.ts:81-84` y hoy nadie lo emite).
- Spec §1.13 · RN-11 (nada llega a la carpeta del cliente sin aprobación) · RN-12 (solo muestras ficticias).
- ADR-050 (correo de visto bueno por reenvío; lo externo se construye apagado y se prueba con respuestas simuladas) ·
  ADR-045 (núcleo sin términos del rubro) · ADR-010 (nada sale sin persona; lo irreversible pide confirmación) · ADR-002.
- RO-106 (idempotencia con id determinista y lectura que confirma, probada en los tres almacenes), RO-110 (cuerpo acotado
  antes de leerlo, con `bytesConTope`), RO-118 (fila en `RUTAS`, caso de aislamiento, rol antes de escribir) en
  `docs/brain/reglas/capa-servidor.md`.
- Referencia del proveedor (no se edita): `capa_estructura_sass/referencias/brevo-correo-entrada.md` (forma del aviso
  `{ items: [...] }`, campos y su tabla «Por confirmar»). Plan: `capa_estructura_sass/06-plan-cierre-tandas.md` §4
  («el abogado reenvía a una dirección propia; la app no entra a su casilla») y §5 B (las variables las pone `<responsable>`
  en Doppler).
- Issue #66, notas (`issue.md:16`): «la app no se conecta a la casilla del abogado; recibe lo que él reenvía» · «lo no
  comprobado queda en una tabla "por confirmar"» · «Lo que la Spec no dice se resuelve con el supuesto más simple, escrito
  en la spec» · «Lo genérico va en el núcleo sin términos del rubro» · «Solo muestras ficticias» · «Pantallas con los
  componentes existentes, a 375 px sin desborde». Sin «Respuestas» (`issue.md:18-19` vacío).
- Skills de proyecto: `reglas-proyecto` (§Mensajes, §Regla D; `src/engine/**` y `src/api/**` son riesgo alto), `stack-app`
  (tarjetas a 375 px, etiqueta en cada campo, diálogos con título), `plataforma-datos` (sin tabla de auditoría propia).
- Código medido (FA-48, 24-dic-2026). **RF-69 no está hecho**: Grep `CORREO_ENTRADA|Por asociar|entrada/correo` fuera de
  `docs/`, `capa_estructura_sass/` y `.fabrica/` no da resultados.
  - `capabase_core/src/api/rutas.ts`: tabla `RUTAS` (públicas `pub`, de empresa `emp`); no hay ruta de entrada de correo.
  - `capabase_core/src/api/handler.ts`: `bytesConTope` (`:141`), `TOPE_NOTIFICACION`/`NOTIFICACION_GRANDE` (`:134-135`),
    `ALGO_NO_SALIO` (`:77`), la notificación de cobro como modelo de aviso público (`:432-441`: tope antes de validar; un
    error que no es `HttpError` sale 500 sin efectos para que el proveedor reintente), el 500 avisa con la ruta como patrón
    (`:735-787`).
  - `capabase_core/src/engine/capabase.ts:2109-2178` `compare(s, id, configId, file)`: exige cuenta activa, rol editor y
    datos aprobados (409 «Este trabajo todavía no tiene datos aprobados para cotejar»), lee con `readDocument`, guarda el
    resultado en `job.comparisons` con el evento «cotejo» de la bitácora de la operación. `deleteOrg` en `:2330-2359`.
    La tarea `limpieza` llama además `contactos.borrarViejos` en `:301-305` (mismo patrón para los correos).
  - `capabase_core/src/tareas/tareas.ts`: `exigirSecretoCron` compara en tiempo constante sobre huellas SHA-256 (`:80-85`).
  - `capabase_core/src/avisos/avisos.ts:137` `emitir(evento, { orgId, uid, periodo, ... })`; `:305` `listar`.
  - `capabase_core/src/avisos/correo.ts`: el envío por Brevo usa `BREVO_API_KEY` (`:37`).
  - `capausuario_nicho_juridico/lib/pack.ts:549`: el mantenedor `mutuarias` ya tiene `correoVistoBueno` («Correo desde el
    que piden el visto bueno», tipo `email`); `compare` `visto-bueno` en `:797-805`; plantilla `escritura` en `:640-667`.
  - `capausuario_nicho_juridico/middleware.ts:25`: el matcher deja fuera `/api`, así que la ruta pública no toca el
    middleware.
  - `capausuario_nicho_juridico/components/app/app-sidebar.tsx:23-38`: `WORK_LINKS` e `isActive` (hoy `/operaciones/…`
    marcaría también «Operaciones»).
  - `capabase_core/test/aislamiento.test.ts:41` `POR_EMPRESA` y `:375-384` `PUBLICAS_PERMITIDAS`;
    `capabase_core/test/solo-lectura.test.ts:222` cuenta hoy 29 mutaciones.
  - El nicho no tiene entorno DOM de pruebas: la lógica de pantalla va a `lib/por-asociar.ts` con prueba y la página se
    mide con grep (como en las specs de la tanda #65).
- Specs hermanas: ninguna spec de esta tanda está escrita aún (`tanda.md`, fase specs). Grep `→ #66` en las specs de las
  tareas: solo `.fabrica/tareas/64/01-spec-RF-56.md:90` (deja RF-71 a esta tanda, no RF-69).

## 3. Alcance
**SÍ**
- Núcleo, genérico: el pack puede declarar `inbound?: { compareId, templates, senderCatalog, senderField, matchFields,
  reviewPath }` (id del cotejo que corre, plantillas cuyas operaciones se pueden asociar, mantenedor y campo con el correo
  autorizado, claves de campo que identifican la operación, y ruta de la pantalla del cotejo con `{id}`). Sin `inbound`,
  o sin cualquiera de las dos variables (leídas en cada petición), las rutas de este bloque responden 404.
- Dirección por empresa: `<token>@<CORREO_ENTRADA_DOMINIO>`, con un token aleatorio de al menos 16 bytes (`crypto`)
  escrito en minúsculas y dígitos; se crea la primera vez que se pide y después es siempre la misma; dos empresas nunca
  comparten dirección.
- Ruta pública `POST entrada/correo/:secreto`, en este orden y antes de cualquier escritura: (1) el secreto de la ruta
  igual a `CORREO_ENTRADA_SECRETO` en tiempo constante, si no 404 «Ruta no encontrada»; (2) tope del cuerpo de 1 MB
  (1.048.576 bytes) con `bytesConTope`, si no 413 «La notificación es demasiado grande»; (3) JSON con `items` lista, si
  no 400 «Algo no salió bien. Inténtalo de nuevo.». Por cada elemento: (4) la empresa sale de la dirección de
  `Recipients`, `To` o `Cc` (texto o `{ Address }`) con el dominio configurado; (5) `From.Address` igual, sin distinguir
  mayúsculas, al campo `senderField` de un ítem de `senderCatalog` de esa empresa; (6) `MessageId` no recibido antes en
  esa empresa; (7) la cuenta de la empresa activa. Un elemento que no pasa (4) a (7), o sin `MessageId`, se ignora sin
  escribir nada. Con cuerpo válido responde 200 `{ "ok": true }`.
- Adjunto: el primero cuyo nombre admite el cotejo (`isSupported`, el mismo de `POST jobs/:id/compare`), con
  `ContentLength` no mayor que `app.maxFileBytes`; se baja con su `DownloadToken` de
  `https://api.brevo.com/v3/inbound/attachments/{DownloadToken}` con la cabecera `api-key` = `BREVO_API_KEY`, cortando
  la descarga al pasar `maxFileBytes`, y se guarda en el almacenamiento interno de la empresa. Sin adjunto admitido, más
  grande que el tope o sin `BREVO_API_KEY`, el correo cuenta como «sin adjunto». Una descarga que falla (red o status no
  2xx) responde 500 sin escribir nada, para que el proveedor reintente.
- Asociación: candidatas = operaciones de la empresa no archivadas, de una plantilla de `inbound.templates` y con datos
  aprobados. Una candidata coincide si su identificador (RF-62) aparece como palabra en el asunto, el cuerpo de texto o el
  texto del adjunto, o si el valor aprobado de alguna clave de `matchFields` aparece en el texto del adjunto (un RUT por su
  forma limpia, `cleanRut`; un texto completo con `normalizeText`). Con exactamente una: se coteja con `compareId`
  (bitácora de la operación con `by` «correo de entrada»), el resultado lleva `mailId`, el correo queda «asociado» a esa
  operación y se emite `trabajo_listo` a quien creó la operación con `trabajo` = nombre de la operación y `enlace` =
  `enlaceApp(reviewPath)`, todo antes de responder. Sin adjunto, sin coincidencia o con varias: el correo queda en «Por
  asociar» con su motivo `sin_adjunto`, `sin_coincidencia` o `varias`.
- Cada correo guardado tiene: empresa, `messageId`, `inReplyTo` (si viene), asunto, remitente (dirección y nombre),
  fecha de recepción, nombre del adjunto guardado y su ruta interna, estado (`por_asociar` | `asociado`), motivo y
  `jobId` (si se asoció). El cuerpo del correo no se guarda. La colección es por empresa (`paraEmpresa`).
- Rutas con sesión: `GET inbox` (todo rol: `{ address, items }`, solo los `por_asociar`, el más nuevo primero);
  `POST inbox/:id/associate` con `{ jobId }` (editor, cuenta activa: con adjunto coteja como la persona y responde
  `{ jobId, comparison }`; sin adjunto solo asocia y responde `{ jobId, comparison: null }`); `DELETE inbox/:id`
  (editor, cuenta activa: borra el registro y su adjunto). Lo ajeno o lo ya asociado, 404. SDK, fila en
  `CONTRATO-UI.md`, filas en `RUTAS`, casos de aislamiento y líneas en la prueba de solo lectura.
- Tarea diaria `limpieza`: borra los `por_asociar` con más de 30 días desde su recepción, con su adjunto. `deleteOrg`
  borra los correos de la empresa y su dirección.
- Nicho jurídico: `lib/pack.ts` declara `inbound` con `compareId: "visto-bueno"`, `templates: ["escritura"]`,
  `senderCatalog: "mutuarias"`, `senderField: "correoVistoBueno"`, `matchFields: ["comprador.rut", "comprador.nombre"]`
  y `reviewPath: "/operaciones/{id}/visto-bueno"`.
- Pantalla nueva `/operaciones/por-asociar` («Por asociar») y su entrada en la barra lateral, con la lógica de textos en
  `lib/por-asociar.ts`.

**NO**
- Leer o conectarse a una casilla (IMAP, Graph, Gmail), ni reenviar o responder correos: responder es RF-70 (mismo
  bloque de esta tanda, `01-spec-RF-70.md`).
- Cambiar las reglas de «calza» del cotejo: RF-68 (bloque 2 de esta tanda, `01-spec-RF-68.md`).
- Borrar los correos asociados al eliminar una operación y registrar ver o descargar en la bitácora: RF-75 (bloque 6 de
  esta tanda, `01-spec-RF-75.md`).
- «Vistos buenos pendientes» en Inicio y las etapas «en visto bueno» o «con reparos»: RF-67 (bloque 1 de esta tanda).
- Crear la cuenta de Brevo, el subdominio, los registros MX o el aviso de entrada, o poner las variables en Doppler o
  Railway: lo hace `<responsable>` (plan §5 B).
- Un campo nuevo o varios correos por mutuaria en el mantenedor (`correoVistoBueno` no cambia; S2).
- Usar `SpamScore`, filtrar por spam, o guardar el cuerpo del correo.
- Tocar el middleware, `railway.json`, el nicho genérico, `capa_estructura_sass/`, un `package.json` o agregar una
  dependencia; refactor de `compare` más allá de poder llamarlo sin sesión de persona.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/types.ts` | modificar | `Pack.inbound?` (`InboundMailConfig`), `InboxItem`, `CompareResult.mailId?` |
| `capabase_core/src/entrada/brevo.ts` | crear | leer el aviso (`Recipients`/`To`/`Cc` como texto u objeto, `Headers` lista u objeto) y bajar un adjunto con tope y `fetch` |
| `capabase_core/src/entrada/correo-entrada.ts` | crear | config desde el entorno, dirección por empresa, recibir, asociar, listar, asociar a mano, descartar, `borrarViejos`, `borrarDeEmpresa` |
| `capabase_core/src/engine/capabase.ts` | modificar | instancia `correoEntrada`; cotejo del correo sin sesión de persona; `limpieza` llama `borrarViejos`; `deleteOrg` borra correos y dirección |
| `capabase_core/src/api/rutas.ts` | modificar | `pub("POST", "entrada/correo/:secreto")`, `emp("GET", "inbox")`, `emp("POST", "inbox/:id/associate")`, `emp("DELETE", "inbox/:id")` |
| `capabase_core/src/api/handler.ts` | modificar | las cuatro acciones y el lector con tope de 1 MB |
| `capabase_core/src/client.ts` | modificar | `inbox()`, `associateInboxMail(id, jobId)`, `discardInboxMail(id)` |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | filas de las tres rutas con sesión |
| `capabase_core/test/correo-entrada.test.ts` | crear | C1–C16 |
| `capabase_core/test/aislamiento/casos-correo-entrada.ts` | crear | casos de las tres rutas con sesión (C17) |
| `capabase_core/test/aislamiento.test.ts` | modificar | `POST entrada/correo/:secreto` en `PUBLICAS_PERMITIDAS`; `correos_entrada` en `POR_EMPRESA` |
| `capabase_core/test/solo-lectura.test.ts` | modificar | las dos mutaciones nuevas en `peticiones`; la cuenta sube en 2 (C18) |
| `capausuario_nicho_juridico/lib/pack.ts` | modificar | `inbound` |
| `capausuario_nicho_juridico/tests/correo-entrada.test.ts` | crear | C19–C20 |
| `capausuario_nicho_juridico/lib/por-asociar.ts` | crear | textos de motivo, botón y estado en vuelo |
| `capausuario_nicho_juridico/lib/por-asociar.test.ts` | crear | C21 |
| `capausuario_nicho_juridico/app/(app)/operaciones/por-asociar/page.tsx` | crear | pantalla «Por asociar» |
| `capausuario_nicho_juridico/components/app/app-sidebar.tsx` | modificar | entrada «Por asociar»; `isActive` de «Operaciones» la excluye |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 66`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos de las pruebas del núcleo (C1–C18, inventados):** `MemoryStore` (C7 también `FileStore` y `PostgresStore` con
PGlite), `LocalStorage` en carpeta temporal, `LocalGateway`, `fetch` simulado con `vi.stubGlobal` (ninguna llamada a la
red). Entorno con `vi.stubEnv`: `CORREO_ENTRADA_DOMINIO` = `entrada.prueba`, `CORREO_ENTRADA_SECRETO` = `"s".repeat(40)`,
`BREVO_API_KEY` = `"k".repeat(20)`, `CAPABASE_APP_URL` = `https://app.prueba`. Pack de prueba sin términos de un rubro:
campos `cliente.nombre` (text) y `cliente.rut` (rut); mantenedor `emisores` (campos `nombre` text, `correo` email);
plantillas `doc` y `otra`; un `compare` `rev` con los dos campos; `inbound: { compareId: "rev", templates: ["doc"],
senderCatalog: "emisores", senderField: "correo", matchFields: ["cliente.rut", "cliente.nombre"], reviewPath:
"/x/{id}/rev" }`. Empresa «Empresa Prueba» con admin, editor y lector; ítem «Emisor Uno» con `correo`
`vb@emisor.prueba`. Operación «Operación Prueba» de plantilla `doc`, creada por el editor, con datos aprobados
`cliente.nombre` = «Persona Prueba Uno» y `cliente.rut` = «12.345.678-5» (sembrados en `jobs` de la empresa).
`aviso(x)` = `{ items: [x] }` con `MessageId` `<m1@emisor.prueba>`, `From` `{ Address: "vb@emisor.prueba", Name: "Emisor
Uno" }`, `Recipients` `[<dirección de la empresa>]`, `Subject` «Borrador», `RawTextBody` «Adjunto borrador» y
`Attachments` `[{ Name: "borrador.txt", ContentType: "text/plain", ContentLength: 80, DownloadToken: "tok-1" }]`, más lo que
cambie cada caso; el `fetch` de `tok-1` responde 200 con «Comprador Persona Prueba Uno, RUT 12.345.678-5». Las rutas se
llaman por el handler; las de sesión, con cookie y `Origin`.

*Núcleo: dirección y apagado*
- **C1** · Dado la empresa con las dos variables · Cuando el lector llama dos veces `GET inbox` y el admin de una segunda
  empresa lo llama una vez · Entonces las tres responden 200; las dos del lector traen la misma `address`, que calza con
  `^[a-z0-9]{26,}@entrada\.prueba$`, e `items` `[]`; la de la segunda empresa trae otra `address`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C1 · cada empresa tiene una dirección propia y estable»
- **C2** · Dado (a) sin `CORREO_ENTRADA_DOMINIO`, (b) sin `CORREO_ENTRADA_SECRETO`, (c) con las dos variables y un pack sin
  `inbound` · Cuando se llama `GET inbox` con sesión y `POST entrada/correo/<secreto>` con `aviso({})` · Entonces las seis
  responden 404 `{ "error": "Ruta no encontrada" }`, `fetch` no se llamó y `POST jobs/:id/compare` con `borrador.txt`
  sigue respondiendo 200 con su `CompareResult`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C2 · sin las variables o sin inbound no existe y el cotejo a mano sigue»

*Núcleo: la ruta pública, en su orden*
- **C3** · Dado la empresa de los datos · Cuando se hace `POST entrada/correo/otro-secreto` con `aviso({})`; y otro con el
  secreto bueno y `content-length` 1.048.577; y otro con el secreto bueno, sin `content-length` y 1.100.000 bytes por
  trozos; y otro con el secreto bueno y el cuerpo `no es json` · Entonces responden 404 «Ruta no encontrada», 413 `{
  "error": "La notificación es demasiado grande" }`, 413 igual y 400 `{ "error": "Algo no salió bien. Inténtalo de
  nuevo." }`; `fetch` no se llamó y la colección `correos_entrada` de la empresa sigue vacía
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C3 · secreto, tope y JSON antes de escribir»
- **C4** · Dado lo de C3 · Cuando se hace `POST entrada/correo/<secreto>` con un cuerpo de tres elementos: (a) `Recipients`
  `["nadie@entrada.prueba"]`; (b) `From.Address` `otro@ajeno.prueba`; (c) sin `MessageId` · Entonces responde 200 `{
  "ok": true }`, `fetch` no se llamó, `correos_entrada` sigue vacía y `job.comparisons` sigue con 0
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C4 · destinatario desconocido, remitente no autorizado o sin MessageId: no se escribe nada»
- **C5** · Dado lo de C3 · Cuando se hace el POST con `aviso({ From: { Address: "VB@Emisor.Prueba" }, Recipients: [],
  To: [{ Address: <dirección en mayúsculas> }] })` · Entonces responde 200 y la operación tiene 1 cotejo (remitente y
  destinatario se comparan sin distinguir mayúsculas y la dirección también se toma de `To`)
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C5 · mayúsculas y dirección en To»
- **C6** · Dado la empresa con la cuenta suspendida · Cuando se hace el POST con `aviso({})` · Entonces responde 200,
  `fetch` no se llamó y `correos_entrada` sigue vacía
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C6 · cuenta suspendida: se ignora»

*Núcleo: una sola coincidencia*
- **C7** · Dado la empresa de los datos, en cada uno de `MemoryStore`, `FileStore` y `PostgresStore` · Cuando se hace el
  POST con `aviso({})` y después el mismo cuerpo otra vez · Entonces las dos responden 200; `fetch` se llamó una sola
  vez, con la URL `https://api.brevo.com/v3/inbound/attachments/tok-1` y la cabecera `api-key` igual a `BREVO_API_KEY`;
  la operación tiene 1 cotejo con `configId` «rev», `fileName` «borrador.txt» y `mailId` igual al `id` del único registro
  de `correos_entrada`, que está `asociado` con `jobId` de la operación, `messageId` `<m1@emisor.prueba>`, asunto
  «Borrador» y sin el cuerpo del correo; la bitácora de la operación trae un evento «cotejo» con `by` «correo de
  entrada»; y `app.avisos.listar(org, editorId)` trae 1 aviso `trabajo_listo` con asunto «Un documento espera tu
  revisión» y cuerpo «El trabajo «Operación Prueba» está listo para revisar en https://app.prueba/x/<jobId>/rev.» (todo
  esto ya está al volver el primer POST)
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C7 · coincidencia única: coteja, asocia y avisa una sola vez»
- **C8** · Dado lo de C7 sin enviar nada aún · Cuando se hacen tres POST con `MessageId` distintos: (a) el adjunto dice solo
  «RUT 12345678-5»; (b) el adjunto dice solo «persona prueba uno»; (c) el adjunto dice «sin datos» y `Subject` trae el
  identificador de la operación (8 últimos caracteres del `id`, en mayúsculas) · Entonces la operación tiene 3 cotejos y
  los tres correos quedan `asociado`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C8 · se asocia por RUT, por nombre o por identificador»
- **C9** · Dado lo de C7 · Cuando la descarga del adjunto responde 500 · Entonces el POST responde 500, `correos_entrada`
  sigue vacía, la operación sigue con 0 cotejos y ningún `console.error`/`console.info` ni la llamada a `reportarError`
  contiene el valor de `CORREO_ENTRADA_SECRETO` (la ruta del aviso es `entrada/correo/:secreto`)
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C9 · descarga fallida: 500 sin escribir y sin el secreto en el log»

*Núcleo: «Por asociar»*
- **C10** · Dado lo de C7 más una segunda operación «Operación Prueba Dos» de `doc` con el mismo `cliente.rut`, y una
  operación archivada y otra de plantilla `otra`, ambas con `cliente.rut` «22.222.222-2» · Cuando se hacen cuatro POST con
  `MessageId` distintos: (a) sin `Attachments`; (b) con adjunto «RUT 99.999.999-9»; (c) con adjunto «RUT 12.345.678-5»;
  (d) con adjunto «RUT 22.222.222-2»; y (e) uno con un adjunto `datos.zip`; y (f) uno con `ContentLength` mayor que
  `maxFileBytes` · Entonces ninguna operación recibe cotejos ni avisos y `GET inbox` del lector trae 6 `items` con
  `reason`, en el orden de llegada inverso: (f) `sin_adjunto`, (e) `sin_adjunto`, (d) `sin_coincidencia`, (c) `varias`,
  (b) `sin_coincidencia`, (a) `sin_adjunto`; cada uno con `id`, `from` «vb@emisor.prueba», `subject`, `receivedAt` y
  `attachmentName` («borrador.txt» en b, c y d; `null` en a, e y f); `fetch` no se llamó para (e) ni para (f)
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C10 · sin adjunto, sin coincidencia o con varias: Por asociar»
- **C11** · Dado lo de C10 sin `BREVO_API_KEY` · Cuando se hace un POST con `aviso({ MessageId: "<m9@emisor.prueba>" })` ·
  Entonces responde 200, `fetch` no se llamó y el correo queda en `GET inbox` con `reason` `sin_adjunto`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C11 · sin clave del proveedor no se baja el adjunto»
- **C12** · Dado el ítem (c) de C10 · Cuando el editor hace `POST inbox/<id>/associate` con `{ jobId: <Operación Prueba> }` ·
  Entonces responde 200 `{ jobId, comparison }` con `comparison.mailId` = `<id>` y `fileName` «borrador.txt»; la
  operación tiene 1 cotejo cuyo evento «cotejo» de bitácora tiene `by` = correo del editor; y `GET inbox` ya no trae ese
  ítem
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C12 · asociar a mano coteja como la persona»
- **C13** · Dado el ítem (a) de C10 · Cuando el editor lo asocia a «Operación Prueba» · Entonces responde 200 `{ jobId,
  comparison: null }`, la operación sigue con 0 cotejos y el registro queda `asociado` con ese `jobId`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C13 · asociar sin adjunto solo vincula»
- **C14** · Dado los ítems de C10 · Cuando (a) el lector hace `POST inbox/<id>/associate`; (b) el lector hace `DELETE
  inbox/<id>`; (c) el editor asocia a un `jobId` inexistente; (d) el editor asocia el ítem ya asociado en C12; (e) el
  editor asocia el ítem (b) a una operación sin datos aprobados · Entonces responden 403 `{ "error": "Tu rol no permite
  esta acción" }`, 403 igual, 404, 404 y 409 `{ "error": "Este trabajo todavía no tiene datos aprobados para cotejar" }`;
  y en (e) el ítem sigue en `GET inbox`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C14 · rol, operación inexistente, ya asociado y sin datos»
- **C15** · Dado el ítem (b) de C10, con su adjunto guardado · Cuando el editor hace `DELETE inbox/<id>` · Entonces responde
  200 `{ "ok": true }`, el registro ya no está en `correos_entrada` y el archivo del adjunto ya no existe en el
  almacenamiento
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C15 · descartar borra el correo y su adjunto»
- **C16** · Dado tres correos de la empresa: `por_asociar` recibido hace 31 días (con adjunto guardado), `por_asociar` de
  hace 29 días y `asociado` de hace 40 días · Cuando corre `app.tareas.correr(ahora)` con la tarea `limpieza` pendiente;
  y después la empresa se da de baja con `DELETE org` · Entonces tras la tarea queda solo el de 29 días y el asociado, y el
  adjunto del de 31 días ya no existe; tras la baja `correos_entrada` de esa empresa está vacía y un POST a su antigua
  dirección responde 200 sin escribir nada
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C16 · los no asociados se borran a los 30 días y con la baja de la empresa»

*Núcleo: tabla de rutas, solo lectura, contrato y rubro*
- **C17** · Dado `RUTAS` · Cuando corre la prueba de aislamiento · Entonces `RUTAS` trae `{ metodo: "POST", patron:
  "entrada/correo/:secreto", sesion: false }` (y está en `PUBLICAS_PERMITIDAS`), y `GET inbox`, `POST
  inbox/:id/associate` y `DELETE inbox/:id` con `sesion: true` y sus casos en
  `capabase_core/test/aislamiento/casos-correo-entrada.ts` (la sesión de B no ve, asocia ni borra un correo de A: 404);
  `POR_EMPRESA` trae `correos_entrada`
  · **Verifica:** `pnpm --filter @capabase/core test aislamiento` termina sin fallas
- **C18** · Dado una empresa en solo lectura · Cuando corre la prueba de solo lectura · Entonces `peticiones` trae `POST
  inbox/:id/associate` y `DELETE inbox/:id`, ambas responden 402 con el mismo cuerpo que las demás mutaciones, y la
  cuenta de la prueba es 2 más que la que dejen los bloques 1 y 2 de esta tanda (hoy 29)
  · **Verifica:** `pnpm --filter @capabase/core test solo-lectura` termina sin fallas
- **C19** · Dado los archivos nuevos del núcleo · Cuando la prueba lee la fuente de `capabase_core/src/entrada/brevo.ts` y
  `capabase_core/src/entrada/correo-entrada.ts` y busca `/mutuari|comprador|escritura|notar[ií]a|visto bueno|\bode\b/i` ·
  Entonces no hay coincidencias (ADR-045); y `capabase_core/docs/CONTRATO-UI.md` trae una línea con `GET inbox` e
  `inbox(`, otra con `POST inbox/:id/associate`, `associateInboxMail` y `editor`, y otra con `DELETE inbox/:id`,
  `discardInboxMail` y `editor`
  · **Verifica:** `capabase_core/test/correo-entrada.test.ts` › «C19 · sin términos del rubro en lo común» y
  `rg -n -g '!.fabrica' 'inbox' capabase_core/docs/CONTRATO-UI.md` da al menos 3 líneas (hoy 0)

*Nicho jurídico* (app con el pack del nicho, `MemoryStore`, `LocalStorage` temporal, `LocalGateway`, `fetch` simulado,
la semilla «Administradora de Mutuos Ejemplo S.A.» con `correoVistoBueno` `vb@mutuaria.prueba` puesto en la prueba y una
operación `escritura` con `comprador.nombre` «Persona Prueba» y `comprador.rut` «11.111.111-1» aprobados)
- **C20** · Dado `capausuario_nicho_juridico/lib/pack.ts` · Cuando se importa `pack` · Entonces `pack.inbound` es `{
  compareId: "visto-bueno", templates: ["escritura"], senderCatalog: "mutuarias", senderField: "correoVistoBueno",
  matchFields: ["comprador.rut", "comprador.nombre"], reviewPath: "/operaciones/{id}/visto-bueno" }` y los campos de
  `mutuarias` siguen siendo los de hoy (`lib/insumos.test.ts:105` en verde)
  · **Verifica:** `capausuario_nicho_juridico/tests/correo-entrada.test.ts` › «C20 · el pack declara el correo de entrada»
- **C21** · Dado lo de arriba · Cuando se hace `POST entrada/correo/<secreto>` desde `vb@mutuaria.prueba` con un adjunto
  `borrador.txt` = «Comprador Persona Prueba, RUT 11.111.111-1» · Entonces la operación tiene 1 cotejo con `configId`
  «visto-bueno» y `mailId`, el aviso `trabajo_listo` va a quien la creó con el enlace que termina en
  `/operaciones/<jobId>/visto-bueno`, y `GET jobs/:id/folder` lista lo mismo que antes del POST (RN-11: el adjunto no va a
  la carpeta de entrega)
  · **Verifica:** `capausuario_nicho_juridico/tests/correo-entrada.test.ts` › «C21 · un visto bueno reenviado se coteja en su operación»

*Nicho jurídico: pantalla* (sin entorno DOM: lógica en `lib/por-asociar.ts`, página por grep)
- **C22** · Dado `lib/por-asociar.ts` · Cuando se llaman sus funciones · Entonces `textoMotivo("sin_adjunto")` es «Llegó
  sin un borrador adjunto.», `textoMotivo("sin_coincidencia")` «No encontramos la operación a la que corresponde.»,
  `textoMotivo("varias")` «Coincide con más de una operación.»; `textoBotonAsociar(true)` «Asociar y cotejar» y
  `textoBotonAsociar(false)` «Asociar»; `textoAsociando(true)` «Cotejando…» y `textoAsociando(false)` «Asociando…»
  · **Verifica:** `capausuario_nicho_juridico/lib/por-asociar.test.ts` › «C22 · textos de Por asociar»
- **C23** · Dado `/operaciones/por-asociar` con sesión · Cuando carga · Entonces llama `api.inbox()`; con 404 muestra «El
  correo de entrada no está activo. Sube el borrador en el cotejo de cada operación.»; con otro error muestra un
  `ErrorState` «No pudimos cargar los correos por asociar» con reintento y nunca «No hay correos por asociar.»; con la
  lista vacía muestra «No hay correos por asociar.»; arriba, «Reenvía a esta dirección los correos de visto bueno:», la
  dirección y «Copiar dirección» (avisa «Dirección copiada.» o «No pudimos copiar. Selecciona el texto y cópialo a
  mano.»); cada correo va en una tarjeta con remitente, asunto, fecha (`formatDateTime`), nombre del adjunto o «Sin
  adjunto» y `textoMotivo`; para editor y admin: campo «Buscar la operación» que llama `api.listJobs`, selector
  «Operación», botón `textoBotonAsociar` que llama `api.associateInboxMail` y queda deshabilitado con `textoAsociando`
  (con adjunto sigue en vuelo hasta pasar a `/operaciones/<jobId>/visto-bueno`; sin adjunto avisa «Correo asociado a la
  operación.» y quita la tarjeta; con error se rehabilita y muestra `errorMessage(e)` junto al botón); botón «Descartar»
  que abre un diálogo «¿Descartar este correo?» con «Se borra el correo y su adjunto. No se puede deshacer.», «Cancelar»
  y «Descartar», que llama `api.discardInboxMail` y queda «Descartando…» en vuelo; un lector ve «Tu rol es de solo
  lectura: puedes ver estos correos, pero no asociarlos ni descartarlos.» y ningún botón de asociar ni descartar
  · **Verifica:** `rg -n -g '!.fabrica' 'api\.inbox\(|El correo de entrada no está activo|No pudimos cargar los correos por asociar|No hay correos por asociar\.|Reenvía a esta dirección los correos de visto bueno|Copiar dirección|Dirección copiada\.|Sin adjunto|textoMotivo\(|Buscar la operación|api\.listJobs\(|textoBotonAsociar\(|api\.associateInboxMail\(|textoAsociando\(|/visto-bueno|Correo asociado a la operación\.|errorMessage\(|¿Descartar este correo\?|Se borra el correo y su adjunto|api\.discardInboxMail\(|Descartando…|Tu rol es de solo lectura' 'capausuario_nicho_juridico/app/(app)/operaciones/por-asociar/page.tsx'`
  da al menos una línea por cada patrón (hoy el archivo no existe)
- **C24** · Dado la barra lateral y la página · Cuando se revisan · Entonces `app-sidebar.tsx` trae la entrada
  `/operaciones/por-asociar` con la etiqueta «Por asociar» e `isActive` de `/operaciones` excluye `/operaciones/por-asociar`;
  la página no usa `<Table` (tarjetas apiladas para 375 px) y ninguna línea agregada en las dos trae un ancho fijo en px
  ni una clase de color fuera del tema
  · **Verifica:** `rg -n -g '!.fabrica' '/operaciones/por-asociar|Por asociar|por-asociar' capausuario_nicho_juridico/components/app/app-sidebar.tsx`
  da al menos 2 líneas; `rg -c -g '!.fabrica' '<Table' 'capausuario_nicho_juridico/app/(app)/operaciones/por-asociar/page.tsx'`
  no imprime nada; y `git diff origin/dev...HEAD -- 'capausuario_nicho_juridico/app/(app)/operaciones/por-asociar/page.tsx' capausuario_nicho_juridico/components/app/app-sidebar.tsx ':(exclude).fabrica'`
  no trae líneas agregadas que calcen con `w-\[\d+px\]|min-w-\[\d+px\]|(bg|text|border)-(red|green|blue|yellow|gray|slate)-\d`

Camino de error: C3, C9, C14 (mensajes del núcleo: «Ruta no encontrada», «La notificación es demasiado grande», «Algo no
salió bien. Inténtalo de nuevo.», «Tu rol no permite esta acción», el 409 de `compare`) y en pantalla `errorMessage` junto
al botón (C23). Regla D: «Cotejando…» (sigue en vuelo hasta cambiar de pantalla), «Asociando…» y «Descartando…» con el
botón deshabilitado; descartar pide confirmación (ADR-010).

## 6. Riesgos y supuestos
- **Riesgo de datos:** escrituras nuevas en la base (`correos_entrada`, la dirección de cada empresa, `job.comparisons`,
  la bitácora de la operación y `avisos`, que también manda correo según las preferencias) y en el almacenamiento interno
  (adjuntos). Descartar y la limpieza de 30 días borran sin vuelta atrás (descartar pide confirmación). No hay escritura
  en el orquestador. La única llamada externa es la descarga del adjunto (GET, simulada en las pruebas). Los correos
  guardan remitente y asunto, que son datos personales: no se guarda el cuerpo y se borran con la baja de la empresa.
- **Riesgo de seguridad:** ruta pública por diseño. Defensa: secreto de 40+ caracteres comparado en tiempo constante y
  nunca escrito en el log (C9), tope de 1 MB antes de leer (RO-110), remitente autorizado por el mantenedor y empresa por
  una dirección aleatoria, adjunto con tope y descargado solo del proveedor fijo. `From` se puede falsificar: la lista de
  remitentes reduce el ruido pero no autentica; el daño máximo es un cotejo extra o un correo en «Por asociar», nunca un
  envío (RF-70 exige confirmación). `CORREO_ENTRADA_SECRETO` y `BREVO_API_KEY` solo en Doppler.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/engine/capabase.ts`, `capabase_core/src/api/handler.ts` y
  `capabase_core/src/api/rutas.ts` (skill `reglas-proyecto`). No toca el middleware ni `railway.json`; si el constructor
  los tocara, seguiría alto y sería hallazgo (están en §3 NO).
- **Mismos archivos que otros bloques:** `capabase.ts` (`compare`, que cambia RF-68 en el bloque 2), `types.ts`,
  `handler.ts`, `rutas.ts`, `client.ts`, `CONTRATO-UI.md`, `solo-lectura.test.ts`, `aislamiento.test.ts` y `lib/pack.ts`.
  Los bloques van en serie: este parte de lo que dejen el 1 y el 2. RF-70 (mismo bloque) usa `messageId`, `inReplyTo` y
  `mailId`.
- **S1 · Procesar en la misma petición:** asociar, cotejar y avisar ocurren antes de responder al aviso, así «antes de 15
  minutos» se cumple sin cola. Fuente: RF-69; ADR-050 («sin servicio nuevo»). Si el proveedor corta por tiempo, ver «Por
  confirmar».
- **S2 · Remitente autorizado = `From.Address` igual al `correoVistoBueno` de alguna mutuaria de la empresa**, un correo
  por mutuaria, sin campo nuevo. Un reenvío manual (donde `From` es el abogado y no la mutuaria) se ignora; el reenvío
  automático que conserva el remitente original es el previsto. Fuente: RF-69 literal («acepta solo remitentes
  autorizados por mutuaria»); plan §4. Se corrige en la revisión si el cliente reenvía a mano.
- **S3 · Asociación:** sin limitar las candidatas a la mutuaria del remitente; RUT por forma limpia, nombre completo
  normalizado, identificador de RF-62 como palabra. El cotejo corre solo con una coincidencia exacta de candidata. Fuente:
  RF-69 («por RUT, nombre u operación»); issue «supuesto más simple».
- **S4 · Adjunto:** el primero que el cotejo admite; uno grande, de otro formato, o sin clave para bajarlo cuenta como «sin
  adjunto» y la persona lo sube a mano. Una descarga fallida responde 500 para que el proveedor reintente (como la
  notificación de cobro). Fuente: RF-69 («con tope de tamaño»; «sin adjunto… queda en Por asociar»).
- **S5 · Lo que se ignora** (destinatario desconocido, remitente no autorizado, sin `MessageId`, cuenta no activa) responde
  200 sin escribir, para que el proveedor no reintente. Fuente: RF-69 («acepta solo»); issue «supuesto más simple».
- **S6 · Aviso:** se reutiliza `trabajo_listo` (texto existente de RF-30), a quien creó la operación, para no inventar un
  texto de aviso que la Spec no trae. Fuente: RF-69 («se avisa»); `reglas-proyecto` §Mensajes.
- **S7 · Textos nuevos de pantalla** (C22, C23) y `by` «correo de entrada» en la bitácora: la Spec solo fija «Por
  asociar»; se corrigen en la revisión. Fuente: issue «supuesto más simple».
- **S8 · Tope del aviso 1 MB:** el aviso trae el cuerpo HTML pero no los adjuntos; 64 KB de la notificación de cobro no
  alcanza para un reenvío con historial. Fuente: referencia Brevo «Lo que llega»; RO-110.
- **Por confirmar con la cuenta real** (pedido del issue; ADR-050; `<responsable>` lo contrasta en `dev`, plan §5 C.3):

| Dato | Supuesto para construir |
|---|---|
| Ruta de descarga del adjunto | `GET https://api.brevo.com/v3/inbound/attachments/{DownloadToken}` con cabecera `api-key` |
| Permiso de `BREVO_API_KEY` | hoy solo «Emails transaccionales»: puede hacer falta otra clave; sin permiso, la descarga falla (500 y reintento) |
| Autenticación del aviso | no documentada: el secreto va en la ruta |
| Reintentos del proveedor | puede repetir: `MessageId` evita procesar dos veces |
| Tiempo máximo de respuesta del aviso | desconocido; con el cotejo local alcanza; con lectura con IA podría pasarse (S1) |
| Forma de `Recipients`, `To`, `Cc` | se aceptan textos y objetos `{ Address }` |
| `Headers` y `Spam.Score` / `SpamScore` | se aceptan las dos formas; el spam no se usa |
| Tamaño máximo y plan exigido | tope propio de la app (`maxFileBytes` para el adjunto, 1 MB el aviso) |
| El reenvío automático conserva `From` | supuesto de S2 |

## 7. Preguntas abiertas
- Ninguna que bloquee. S2 (reenvío manual ignorado) es la que más puede cambiar el uso real: la corrige `<responsable>`
  en la revisión si el cliente no usa reenvío automático (plan §5 D: «desde qué correos le llega»).

## 8. Fuera de la Spec
- Avisar a alguien cuando un correo queda en «Por asociar» (RF-69 solo dice que queda ahí y la persona decide).
- Mostrar en «Por asociar» las operaciones candidatas cuando coinciden varias.
- Incluir los correos de entrada en la exportación de datos de la empresa.
