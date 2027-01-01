# Contrato para las capas de usuario (UI)

Todo lo que una interfaz necesita para conectarse a `capabase_core`, sea la de un nicho existente o una nueva.
La UI **no** implementa lógica de negocio: muestra el estado que devuelve la API y llama a sus acciones.

## 1. Qué conserva una UI nueva al reemplazar la actual

En `capausuario_nicho_<nombre>/` la UI puede reemplazar todo `app/` (salvo la API) y `components/`. Se conservan:

| Archivo | Para qué | Se edita |
|---|---|---|
| `lib/pack.ts` | Dominio del nicho: campos, tipos de documento, plantillas, mantenedores, validaciones, cotejos | sí, es el negocio |
| `lib/capabase.ts` | Crea el motor con el pack (uno por proceso) | no |
| `app/api/[...path]/route.ts` | Monta **toda** la API REST bajo `/api` | no |
| `middleware.ts` | Redirige a `/` sin la cookie de sesión del nicho (`sessionCookieName("<pack.id>")`) | solo las rutas protegidas |
| `next.config.ts` | `transpilePackages: ["@capabase/core"]` y `serverExternalPackages` de las librerías de documentos | no |
| `railway.json`, `.env.example` | Despliegue y variables | no |

Cualquier framework que hable HTTP sirve: la API usa `Request`/`Response` estándar y JSON.

## 2. Cómo llamar a la API

- **SDK tipado (recomendado):** `import { api, ApiError } from "@capabase/core/client"`. Cada función devuelve el JSON
  tipado o lanza `ApiError { status, message, code? }` con un mensaje en español listo para mostrar.
- **Tipos y utilidades puras:** `import { STATUS_LABELS, displayValue, isFieldActive, formatNumber, formatRut, formatDateLong, sessionCookieName } from "@capabase/core"`
  (sirven en el navegador). Tipos: `Job`, `JobSummary`, `JobStatus`, `FieldState`, `FieldDef`, `Issue`, `PackInfo`,
  `DocBlock`, `CompareResult`, `CatalogItem`, `Stats`, `Session`, `Org`, `PublicUser` (ver `src/types.ts`).
- **Sesión:** cookie `HttpOnly` `cb_session_<pack.id>` (14 días) que pone `login`/`register` y borra `logout`. El
  navegador la envía sola (`credentials: "same-origin"`). Para integraciones de servidor: `Authorization: Bearer <token>`.
- **401:** el SDK emite en `window` el evento `capabase:unauthorized` con `detail.code`, el `code` del error (o
  `undefined`), salvo en las rutas `/auth/*`; la UI vuelve al ingreso. Una sesión cerrada por inactividad (RF-52)
  responde `{ "error": "Tu sesión se cerró por inactividad.", "code": "sesion_inactiva" }`, y ese 401 se emite en
  cualquier ruta, también en `/auth/me`: la UI lo manda a `/entrar?volver=<ruta>&motivo=inactividad`
  (`entradaPorInactividad` de `@capabase/estructura/marco`).
- **CSRF:** las mutaciones con cookie deben venir del mismo origen (cabecera `Origin`), que el navegador pone sola.
- **Errores:** siempre `{ "error": "<mensaje en español>", "code"?: "<código>" }` con su status HTTP (400 datos,
  401 sesión, 403 rol u origen, 404 no existe, 409 estado incompatible, 422 no se pudo leer, 429 demasiados intentos).

## 3. Endpoints (prefijo `/api`)

| Método y ruta | SDK | Rol mínimo | Devuelve |
|---|---|---|---|
| `GET health` | `api.health()` | público | `{ ok, pack, ai }` |
| `GET pack` | `api.pack()` | público | `PackInfo`: plantillas, campos, tipos de documento, mantenedores, cotejos, `ai.configured` |
| `POST auth/login` `{email,password}` | `api.login` | público | `Session` + cookie |
| `POST auth/register` `{orgName,name,email,password}` | `api.register` | público (si `CAPABASE_ALLOW_SIGNUP` ≠ `false`) | `Session` + cookie |
| `POST auth/logout` | `api.logout` | — | `{ok}` |
| `POST contacto` `{nombre,correo,empresa,telefono?,mensaje,sitio?}` | `api.contact` | público (mismo origen, cuerpo ≤ 16 KB, 5 por hora por IP) | `{ mensaje }`; guarda el mensaje y avisa por correo a los operadores; `sitio` es un campo trampa que una persona deja vacío; 400 con el texto del campo que falta, 413 si el cuerpo pasa el tope, 429 al pasar el límite |
| `GET auth/me` | `api.me` | lector | `Session` |
| `PATCH auth/profile` `{name?,password?,currentPassword?}` | `api.updateProfile` | lector | `PublicUser` |
| `POST auth/verify/resend` | `api.resendVerification` | lector | `{ ok: true }`; envía otro enlace de confirmación del correo |
| `POST auth/password` `{current,next}` | `api.changePassword(current, next)` | lector | `{ ok: true }`; la nueva con 8 caracteres o más; cierra las demás sesiones de la persona |
| `GET auth/sessions` · `DELETE auth/sessions/:id` · `POST auth/sessions/close-others` | `sessions` · `closeSession` · `closeOtherSessions` | lector | `SesionActiva[]` (`{ id, dispositivo, ip, ultimoUso, actual }`) · `{ ok: true }` · `{ ok: true }` |
| `GET account` | `api.account` | lector | `Cuenta` (estado, plan, uso, límites, franjas) |
| `GET account/billing-profile` · `PUT` `{razonSocial,rut,giro,direccion,comuna,correoFacturacion}` | `billingProfile` · `saveBillingProfile` | admin | `PerfilFacturacion` (campo sin dato: `""`) |
| `GET notifications/preferences` · `PUT` `{correo:{evento:boolean}}` | `notificationPreferences` · `saveNotificationPreferences(correo)` | lector | `{ items: PreferenciaAviso[] }` (`{ evento, correo, bloqueado }`; los bloqueados no se apagan) |
| `GET stats` | `api.stats` | lector | `Stats` (total, generated, inProgress, pendingReview, thisMonth, errors; sin las archivadas). Con un pack con etapas, `byStage` con el conteo de cada una (#66 RF-67) |
| `GET jobs?q&status&template&from&to&sel.<catálogo>&archived&page&pageSize` | `api.listJobs` (`selections`, `archived`) | lector | `{ items: JobSummary[], total, page, pageSize }`. `q` busca en el nombre, `code`, `id`, títulos de los mantenedores elegidos y `pack.searchFields`, sin mayúsculas, tildes, puntos, guiones ni espacios; `sel.<catálogo>=<itemId>` filtra por el ítem elegido (se combinan con «y»); sin `archived=1` quedan fuera las archivadas y con él, solo ellas. `JobSummary` trae `code`, `selectionTitles`, `listValues` (`pack.listFields`) y `archivedAt?` (RF-62) |
| `POST jobs` `{templateId,name?,selections?,params?}` | `api.createJob` | editor | `Job` (si su carpeta de entrega ya existe, `folderSuffix` = su `code` y la carpeta es «{carpeta} ({code})», RF-62) |
| `GET jobs/:id` · `PATCH` · `DELETE` | `getJob` · `updateJob` · `deleteJob` | lector · editor · editor | `Job` |
| `PATCH jobs/:id` `{archived: true\|false}` | `updateJob(id, { archived })` | editor | `Job`: archiva (`archivedAt`, evento «archivada») o recupera (evento «recuperada»); igual al estado actual no cambia nada. Sigue contando en el cupo del mes (RF-62) |
| `PATCH jobs/:id` `{stage?, assignee?}` | `updateJob(id, { stage, assignee })` | editor | `Job` (#66 RF-67): una persona cambia la etapa a cualquiera de `pack.stages` (evento «etapa» y entrada en `stageHistory`) o el responsable a un miembro de su empresa (evento «responsable»); igual a lo actual no cambia nada. Etapa que no existe: 400 «Etapa: la opción elegida no existe»; responsable ajeno o inventado: 400 «Responsable: la opción elegida no existe». `GET jobs?stage=a,b` filtra por etapa y `JobSummary` trae `stage?` y `assignee?` |
| `POST jobs/:id/files` (multipart `files`, ≤25 MB c/u) | `uploadFiles` · `uploadFileWithProgress` | editor | `{ job, rejected[] }` |
| `GET jobs/:id/files/:fileId[?download=1]` · `DELETE` | `fileUrl` · `removeFile` | lector · editor | archivo · `Job` |
| `GET jobs/:id/files/:fileId/text` | `fileText` | lector | `{ text, status }` (para el visor de revisión) |
| `PATCH jobs/:id/files/:fileId {documentType}` | `setFileType` | editor | `Job` (el tipo queda elegido por la persona: la lectura y la IA no lo cambian) |
| `POST jobs/:id/files/:fileId/confirm-identity {reason}` | `confirmFileIdentity` | editor | `Job` (RF-64: el insumo de otra persona queda confirmado con su motivo, hasta 500 caracteres, y deja de bloquear; motivo vacío 400) |
| `GET jobs/:id/folder` · `POST jobs/:id/folder/import {paths}` | `folderListing` · `importFromFolder` | lector · editor | archivos de la carpeta de entrega · `Job` |
| `POST jobs/:id/process` | `process` | editor | `Job` (estado `extrayendo`) |
| `PATCH jobs/:id/fields {changes:{clave:{value?,confirmed?}}}` | `reviewFields` | editor | `Job` (recalcula avisos). Con una salida de su plantilla, acepta también las claves propias del cierre (las de `closing.templateId` que la plantilla no tiene, #66 RF-71): solas no cambian `status`, crean `job.closing` en `borrador` si no existía, recalculan `job.closing.issues` y dejan un cierre `generada` o `error_generacion` en `pendiente_revision`. Ningún texto se corta (#93): un valor nuevo de un campo `longtext` de más de 30.000 caracteres o de un `text` de más de 300 responde 400 «{rótulo}: el texto tiene {largo} caracteres y el máximo es {máximo}. Acórtalo y vuelve a guardar.» (el primero en el orden de la petición) y no guarda nada de esa petición; la UI deja lo escrito en el campo y el mensaje junto al dato. Lo leído o tomado del mantenedor que se pasa queda entero, con `requiresConfirmation: true` y la `note` «El texto leído tiene {largo} caracteres, más que el máximo de {máximo}. Revísalo completo antes de confirmar.» |
| `POST jobs/:id/closing/files` (multipart `files`, un archivo por petición, mismas reglas que `POST jobs/:id/files`) | `uploadClosingFile(id, file)` | editor | `{ job, rejected[] }`: los archivos quedan en `job.files` con `closing: true` y el cierre en `documentos_cargados` (#66 RF-71). Plantilla sin `closing`: 409 «Este trabajo no tiene cierre.»; documento principal sin generar o con correcciones sin aprobar: 409 «Primero aprueba los datos y genera el documento.» |
| `POST jobs/:id/closing/process` | `processClosing(id)` | editor | `Job` (`closing.status` `extrayendo`): lee solo los archivos del cierre y solo sus campos propios, corre las validaciones del cierre en `closing.issues` y el cotejo `closing.compare` con cada archivo (en `comparisons`). Sin archivos del cierre: 400 «Agrega al menos un archivo»; los mismos 409 que subir |
| `POST jobs/:id/closing/approve` | `approveClosing(id)` | editor | `Job` (`closing.status` `generando`) o 409 `revision_incompleta`: genera la salida de la plantilla de cierre, quita de la carpeta la copia de `closing.replaces` si la app la dejó igual y la marca `replacedBy`; las salidas anteriores siguen en `outputs`. Los mismos 409 que subir |
| `POST jobs/:id/approve` | `approve` | editor | `Job` (estado `generando`) o 409 `revision_incompleta`. Con `requiredPeople` en la plantilla (#93), compara con la matriz vigente de ese momento: una persona presente (su campo activo y con valor) cuya etiqueta la matriz no trae responde 409 `revision_incompleta` con el mensaje que fija el pack y deja ese aviso de nivel `error` en `job.issues` (también al terminar la lectura y al guardar en la revisión); al generar, el mismo caso termina en `error_generacion` con ese mensaje y sin salida. Sin matriz vigente manda el error de RF-58 |
| `POST jobs/:id/regenerate {params?}` | `regenerate` | editor | `Job` |
| `POST jobs/:id/cancel` | `cancel` | editor | `Job` |
| `POST jobs/:id/feedback {rating:"up"\|"down",comment?}` | `feedback` | lector | `Job` |
| `POST jobs/:id/compare` (multipart `file`, `configId`) | `compare` | editor | `CompareResult` |
| `GET jobs/:id/compare/:cotejo/reply` | `compareReply(id, cotejo)` | lector | `PreparedReply` `{ enviable, motivo, para, cc, responderA, remitente, tipo, asunto, asuntos, enCadena }` (#66 RF-70): `tipo` es el sugerido; `motivo` `sin_destinatario` o `sin_correo` cuando no se puede enviar desde la app; cotejo que no existe, 404 «El cotejo no existe» |
| `POST jobs/:id/compare/:cotejo/reply` `{texto,tipo:"conforme"\|"observaciones"}` | `sendCompareReply(id, cotejo, { texto, tipo })` | editor | `CompareResult` con el envío en `envios` (#66 RF-70): un solo correo con el texto exacto, copia y «responder a» de quien confirma; el tipo es el hecho de etapa. 400 sin texto o sin tipo, 409 si no se puede enviar desde la app, 502 si el proveedor falla (sin registro) |
| `GET inbox` | `inbox()` | lector | `{ address, items: InboxItem[] }` (#66 RF-69): la dirección de correo de entrada de la empresa y los correos «Por asociar» (`{ id, from, subject, receivedAt, attachmentName, reason }`), del más nuevo al más viejo. Sin el correo de entrada configurado, 404 |
| `POST inbox/:id/associate` `{jobId}` | `associateInboxMail(id, jobId)` | editor | `{ jobId, comparison }` (#66 RF-69): con adjunto coteja como la persona; sin adjunto, `comparison: null`. Lo ajeno o ya asociado, 404; trabajo sin datos aprobados, 409 |
| `DELETE inbox/:id` | `discardInboxMail(id)` | editor | `{ ok: true }` (#66 RF-69): borra el correo y su adjunto, sin vuelta atrás. Lo ajeno o ya asociado, 404 |
| `GET jobs/:id/send` | `prepareSend(id)` | lector | `PreparedSend` `{ enviable, motivo, destinatarios, cc, responderA, remitente, asunto, texto, adjunto }` (#67 RF-81): `destinatarios` = ítems del mantenedor de `send.catalog` con correo válido (`{ id, nombre, correo }`, en el orden de `listCatalog`); `motivo` `sin_aprobar`, `sin_correo` o `sin_destinatarios`; `texto` = el fijo de la plantilla; `adjunto` = `<salida>.docx` o `null`. Plantilla sin `send`, 404 «Este documento no se envía desde la app» |
| `POST jobs/:id/send` `{destinoId,texto}` | `sendOutput(id, { destinoId, texto })` | editor | `JobSend` (#67 RF-81): un solo correo al ítem elegido (su correo actual, nunca el de la petición), con el texto exacto, la salida Word adjunta, y copia y «responder a» de quien confirma; queda en `job.envios` y en la bitácora del trabajo. 404 sin `send`, 409 sin escritura aprobada y generada o sin correo configurado, 400 sin texto o sin destinatario válido, 502 si el proveedor falla (sin registro) |
| `GET equivalences` | `equivalenceProposals()` | lector | `{ proposals: EquivalenceProposal[] }` (#67 RF-82): las propuestas de la persona de la sesión (`{ id, field, label, from, to }`), tras corregir 3 veces el mismo valor leído por el mismo valor nuevo; sin `pack.equivalences`, vacía |
| `POST equivalences/:id/accept` | `acceptEquivalence(id)` | editor | `{ id, status: "aceptada" }` (#67 RF-82): las próximas lecturas de la empresa aplican el reemplazo con origen `equivalence`; otra aceptada del mismo campo y valor leído queda descartada. De otra persona o empresa, 404; ya respondida, 409 «Esta propuesta ya se respondió.» |
| `POST equivalences/:id/dismiss` | `dismissEquivalence(id)` | editor | `{ id, status: "descartada" }` (#67 RF-82): no se vuelve a proponer. Los mismos 404 y 409 que aceptar |
| `GET equivalences/accepted` | `savedEquivalences()` | lector | `{ equivalences: SavedEquivalence[] }` (#67 RF-82): todas las aceptadas de la empresa (`{ id, field, label, from, to }`) |
| `DELETE equivalences/:id` | `removeEquivalence(id)` | editor | `{ ok: true }` (#67 RF-82): borra la equivalencia aceptada de la empresa; deja de aplicarse en las próximas lecturas y no cambia lo ya leído. Una que no existe o no está aceptada, 404 |
| `GET jobs/:id/outputs/:outputId?format=docx\|pdf\|md\|html\|blocks[&download=1]` | `outputUrl` · `outputBlocks` | lector | archivo o `DocBlock[]` (`outputId` puede ser `latest`) |
| `GET catalogs/:catalogId` · `POST` · `PATCH :itemId` · `DELETE :itemId` | `listCatalog` · `createCatalogItem` · `updateCatalogItem` · `deleteCatalogItem` | lector · editor | `CatalogItem[]` / `CatalogItem`. Ningún texto se corta (#93): un valor nuevo de un campo `longtext` de más de 30.000 caracteres, de un `text` de más de 300 o de una columna `text` de una lista `rows` de más de 300 responde 400 «{rótulo}: el texto tiene {largo} caracteres y el máximo es {máximo}. Acórtalo y vuelve a guardar.» y no crea ni cambia el ítem; lo que el ítem ya tenía guardado no se vuelve a medir |
| `GET templates` · `GET/PUT/DELETE templates/:id/docx` | `listTemplates` · `templateDocxUrl` · `uploadTemplateDocx` · `resetTemplateDocx` | lector · admin para subir/restaurar | plantillas Word propias de la organización |
| `GET templates/:id/matrices` · `POST templates/:id/matrices` (multipart `file` y el id del ítem de cada mantenedor de `matrixBy`) · `PATCH templates/:id/matrices/:matrizId {status:"vigente"\|"retirada"}` | `listMatrices` · `uploadMatrix` · `setMatrixStatus` | lector · admin para subir y cambiar el estado | `Matrix[]` / `Matrix` (RF-58: matrices Word de una plantilla con `matrixBy`; subir deja `borrador` y trae `missingTags` y `extraTags`; dejar una `vigente` retira la anterior de la misma combinación) |
| `POST templates/:id/intake` (multipart `file`, un archivo) | `proposeFromFile` | editor | `IntakeProposal` `{ fileName, group, title, selections, unmatched? }` (RF-66: en una plantilla con `intake`, propone el nombre, el RUT que agrupa y el único ítem de cada mantenedor de `requires` que el documento nombra; solo con el lector local y sin escribir nada; `group` `null` con `unmatched` `unreadable`, `missing` o `ambiguous`; plantilla sin `intake` 400) |
| `GET folder?path=` | `browseFolder` | lector | árbol de la carpeta de la organización |
| `GET team` · `POST team {email,name?,role}` · `PATCH team/:id {role}` · `DELETE team/:id` · `POST team/:id/reset-link` | `team` · `invite` · `setRole` · `removeMember` · `sendResetLink` | lector · admin | `{ miembros, invitaciones }`; `invite` devuelve la invitación `{ id, email, rol, enviada, vence }` y envía el enlace por correo; `reset-link` envía al miembro un enlace para crear una contraseña nueva (`{ ok: true }`) |
| `POST team/invitations/:id/resend` · `DELETE team/invitations/:id` | `resendInvitation` · `cancelInvitation` | admin | `{ ok: true }`; anular deja sin efecto el enlace |
| `GET settings` · `PATCH settings` | `settings` · `updateSettings` | lector · admin | `Org` (language, defaultFormat, defaultLevel, notifyByEmail, retentionDays, orgName) |

Roles: `lector` < `editor` < `admin`. La UI puede ocultar acciones según `session.user.role`, pero la API las valida igual.

## 4. Flujo de un trabajo y qué mostrar

```
borrador → documentos_cargados → extrayendo → pendiente_revision → generando → generada
                                     └→ error_extraccion            error_generacion ←┘      cancelada
```

1. **Crear:** `createJob({ templateId, name, selections })`. `selections` solo si la plantilla trae `requires`
   (mantenedores a elegir; `PackInfo.templates[].requires`).
2. **Insumos:** subir (`uploadFileWithProgress` da progreso por archivo) o tomar de la carpeta (`folderListing` +
   `importFromFolder`). `rejected[]` trae el motivo en español por archivo.
3. **Procesar:** `process(id)` y consultar `getJob(id)` cada 1–2 s mientras el estado sea `extrayendo` o `generando`.
   `job.steps` (4 pasos con `pendiente|en_curso|hecho|error`) y `job.progress` (0–100) alimentan la barra; `job.error`
   trae el motivo en lenguaje humano.
4. **Revisión** (plantillas `review: "required"` → estado `pendiente_revision`): por cada campo de `PackInfo.fields`
   activo (`isFieldActive(field, valores)`) mostrar `job.fields[clave]`:
   `value` · `origin` (ai, heuristic, catalog, user, default) · `confidence` · `sourceName` + `quote` (de dónde salió) ·
   `requiresConfirmation` / `confirmed` · `note` · `history`. Los `humanReview` siempre piden confirmación explícita.
   Un dato leído (origen `ai` o `heuristic`, con valor) trae además (RF-65) `sourceFileId`, `page` (la página de la cita,
   de la marca `[Página N]` del PDF; una imagen es la 1; sin página en Word, planillas o texto) y `level` (`alto`,
   `medio` o `bajo`: cuántas de tres reglas cumple, cita literal en el texto, formato válido y acuerdo entre documentos).
   Un `level` «bajo» deja el dato activo con `requiresConfirmation: true` aunque su `confidence` sea 0,7 o más. Se
   calculan al leer; un registro anterior no los trae y abre igual. Conviene mostrar primero los de nivel bajo.
   Guardar con `reviewFields`; avisos en `job.issues` (`error` bloquea, `warning` informa).
   Si el pack declara `crossCheck` (RF-64), `job.crossChecks[]` trae cada dato que los documentos no dicen igual
   (`field`, `values[]` con `value`, `fileId`, `fileName` y `quote` por documento; `chosen` cuando alguien eligió):
   guardar un valor de ese dato con `reviewFields` lo elige. Cada diferencia sin elegir es un aviso `error` con código
   `cruce`; un archivo cuyo RUT (`files[].identityValue`) no es de la operación, un aviso `error` con código
   `otra-persona` y su `fileId`: se quita (`removeFile`) o se confirma con motivo (`confirmFileIdentity`).
   `approve` responde 409 con el detalle si falta confirmar algo o hay errores.
5. **Resultado:** `job.outputs` (la plantilla principal y sus acompañantes). Vista previa con `outputBlocks` (render de
   `DocBlock`: heading, paragraph con runs bold/italic, list, table, notice, pagebreak); descarga con `outputUrl`.
   `deliveredTo` = ruta donde quedó en la carpeta de la organización. Las plantillas `mode: "dynamic"` traen un aviso
   de borrador que la UI debe mantener visible.
6. **Cotejo** (si el pack trae `compare`): subir el documento externo; mostrar `items[]` (expected, found, status
   `match|mismatch|unreadable`) y `reply` editable (`replyMode: "dynamic"` = borrador sugerido). El núcleo **nunca envía**
   nada: la UI ofrece copiar o abrir el correo.

Reglas que la UI no puede romper: nunca ofrecer «redactar con IA» en una plantilla `mode: "fixed"`; no nombrar modelos
ni proveedores de IA (los niveles son Rápido, Equilibrado y Máxima precisión); textos en español sin signos de
exclamación; todo resultado se presenta como borrador que requiere revisión humana.

## 5. Mantenedores y formularios dinámicos

`PackInfo.catalogs[]` describe cada mantenedor (`fields` con `type`, `required`, `options`, `decimals`). La UI puede
generar los formularios a partir de esas definiciones. `CatalogItem.version` sube con cada cambio; los trabajos
ya procesados conservan la versión con que se hicieron.

## 6. Usuario de prueba y datos

En desarrollo el motor crea un usuario demo (`DEMO_EMAIL`/`DEMO_PASSWORD`, ver `.env.example` de cada app; se apaga con
`DEMO_DISABLED=true`). Los datos van a `.data/` de cada app (archivos) o a Postgres si hay `DATABASE_URL`.
