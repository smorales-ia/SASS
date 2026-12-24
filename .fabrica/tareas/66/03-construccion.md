# Construcción · tarea 66 · bloque 3/7 (RF-69, RF-70) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/types.ts | M | `CompareConfig.destinatario?`; `CompareResult.mailId?`, `correo?` (`CompareMailOrigin`, nombres de RF-69/RF-70) y `envios?` (`ReplySend`); `ReplyKind`, `PreparedReply`; `InboundMailConfig`, `Pack.inbound?`, `InboxReason`, `InboxItem` |
| capabase_core/src/entrada/brevo.ts | A | lee el aviso `{ items }` (direcciones como texto, «Nombre <dir>» o `{ Address }`; `Headers` objeto o lista) y baja el adjunto de `https://api.brevo.com/v3/inbound/attachments/{token}` con `api-key`, cortando al pasar `maxFileBytes` (→ `null` = sin adjunto); red o status no 2xx lanza sin clave ni token |
| capabase_core/src/entrada/correo-entrada.ts | A | config desde el pack y el entorno en cada llamada; secreto en tiempo constante (SHA-256 + `timingSafeEqual`); dirección por empresa (colección global `direcciones_entrada`, `id` = empresa, token `randomBytes(16)` hex); remitente autorizado (mantenedor o miembro editor/admin con correo no `false`); id determinista por empresa + `MessageId` (RO-106); candidatas y coincidencia (identificador RF-62 como palabra en asunto, cuerpo o adjunto; RUT por `cleanRut`; texto por `normalizeText`); listar, asociar a mano, descartar, `borrarViejos` (30 días) y `borrarDeEmpresa`. Sin términos del rubro (C21) |
| capabase_core/src/engine/respuesta.ts | A | puras de RF-70: destinatario (origen en la cadena o `destinatario` del snapshot; un reenvío de miembro nunca vuelve a quien reenvió), asuntos («Re: » sin duplicar), cabeceras `In-Reply-To`/`References`, hecho `reply-approved`/`reply-objected`, detalle de bitácora, respuesta preparada y el mensaje (`htmlCorreo` vive aquí: `integracion-cuentas` C17 prohíbe `htmlCorreo` en `capabase.ts`) |
| capabase_core/src/engine/capabase.ts | M | `compare` delega en `compareFile` (sin sesión de persona, con datos de origen y `facts` en el mismo `patchJob`); `compareInbound` (hecho `compare-inbound:<cotejo>`, `by` «correo de entrada» y aviso `trabajo_listo` a `responsibleUserId` solo sin persona); `inbox`, `associateInboxMail`, `discardInboxMail` (cuenta activa y rol editor antes de buscar); `prepareCompareReply`, `sendCompareReply` (cuenta, rol, 404 cotejo, 400 texto/tipo, 409, 502 sin registro; registro + bitácora + hecho en un `patchJob`); `limpieza` llama `borrarViejos`; `deleteOrg` llama `borrarDeEmpresa` |
| capabase_core/src/avisos/correo.ts | M | `MensajeCorreo` con `cc`, `responderA`, `nombreRemitente`, `cabeceras`; Brevo los manda como `cc`, `replyTo`, `sender.name`, `headers`; el webhook los suma al JSON firmado; sin ellos, igual que antes |
| capabase_core/src/api/rutas.ts | M | `pub POST entrada/correo/:secreto`; `emp GET/POST jobs/:id/compare/:cotejo/reply`; `emp GET inbox`, `POST inbox/:id/associate`, `DELETE inbox/:id` |
| capabase_core/src/api/handler.ts | M | las seis acciones; el aviso en orden secreto (404) → tope 1 MB con `bytesConTope` (413) → JSON con `items` (400) → `recibir` |
| capabase_core/src/client.ts | M | `inbox()`, `associateInboxMail(id, jobId)`, `discardInboxMail(id)`, `compareReply(id, cotejo)`, `sendCompareReply(id, cotejo, { texto, tipo })` (solo tipos importados: el SDK no arrastra `node:*`) |
| capabase_core/docs/CONTRATO-UI.md | M | filas de `GET inbox`, `POST inbox/:id/associate`, `DELETE inbox/:id` y de las dos rutas de respuesta |
| capausuario_nicho_juridico/lib/pack.ts | M | `inbound` (C25) y `destinatario: "mutuarias.correoVistoBueno"` en el cotejo `visto-bueno` (RF-70 · C23) |
| capausuario_nicho_juridico/lib/por-asociar.ts | A | `textoMotivo`, `textoBotonAsociar`, `textoAsociando` (C28) |
| capausuario_nicho_juridico/app/(app)/operaciones/por-asociar/page.tsx | A | pantalla «Por asociar» (C29): dirección y copiar, 404 = correo inactivo, error con reintento, vacío, tarjetas, buscar y elegir la operación, asociar (con adjunto sigue en vuelo hasta pasar al cotejo), descartar con diálogo y «Descartando…», nota del lector |
| capausuario_nicho_juridico/components/app/app-sidebar.tsx | M | entrada «Por asociar»; `isActive("/operaciones")` excluye `/operaciones/por-asociar` (C30) |
| capausuario_nicho_juridico/app/(app)/operaciones/[id]/visto-bueno/page.tsx | M | `compareReply` por resultado; «Enviar respuesta» solo con `enviable` y `canEdit`; `AlertDialog` con `RadioGroup` «Tipo de respuesta» (sugerido marcado), Para/Copia/Responder a/Remitente/Asunto (`asuntos[tipo]`), «Enviando…» con Enviar y Cancelar deshabilitados, `Alert` con el error; al enviar «Respuesta enviada.» y `api.getJob`; «Enviada el … por …»; texto lateral nuevo; «Se responde en la misma cadena» solo con `enCadena`; copiar y `mailto` sin cambios |

## Criterios → test que lo cubre
- RF-69 · C1–C21 → `capabase_core/test/correo-entrada.test.ts` (21 casos, C7 en los tres almacenes): **verde** (`pnpm --filter @capabase/core exec vitest run test/correo-entrada.test.ts`).
- RF-69 · C22 y RF-70 · C21 → `capabase_core/test/aislamiento.test.ts`: **verde** (con «C22 · el correo de A está sembrado»).
- RF-69 · C23 y RF-70 · C22 → `capabase_core/test/solo-lectura.test.ts` (35 rutas): **verde**.
- RF-69 · C24 → `rg -n 'inbox' capabase_core/docs/CONTRATO-UI.md`: 3 líneas.
- RF-69 · C25–C27 y RF-70 · C23 → `capausuario_nicho_juridico/tests/correo-entrada.test.ts`: **verde**; `lib/insumos.test.ts` sigue verde.
- RF-69 · C28 → `capausuario_nicho_juridico/lib/por-asociar.test.ts`: **verde**.
- RF-69 · C29 → el `rg` de la spec da al menos una línea por patrón (comprobado patrón por patrón).
- RF-69 · C30 → sidebar 2 líneas; `rg -c '<Table'` sin salida; sin anchos en px ni colores fuera del tema en lo agregado.
- RF-70 · C1–C16 → `capabase_core/test/respuesta.test.ts`: **10 de 14 en rojo por la prueba** (ver «Tests que creo mal»); con el espía limpio tras el registro, los 14 casos pasan (copia temporal, ya borrada). C2, C3, C4, C5, C9, C10 y C30 verdes tal cual.
- RF-70 · C17–C20 → `capabase_core/test/correo.test.ts`: **verde**.
- RF-70 · C24–C29 → `rg` de la spec sobre `visto-bueno/page.tsx`: todos los patrones presentes; «decides cuándo sale» es la única de las dos frases; la frase de la cadena está dentro de `lista?.enCadena`.
- `pnpm typecheck` verde; `pnpm --filter capausuario_nicho_juridico build` compila (`/operaciones/por-asociar` y `/operaciones/[id]/visto-bueno`); lint del jurídico sin errores; `alcance.mjs verificar 66` CUMPLE; `base-vigente.mjs revisar` sale 0 (sin plantillas).

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- No se crean `capabase_core/test/aislamiento/casos-correo-entrada.ts` ni `casos-respuesta.ts` (§4): los casos ya están en `aislamiento.test.ts`, como dice `02-pruebas.md`.
- `htmlCorreo` se usa en `engine/respuesta.ts` y no en `capabase.ts`: `integracion-cuentas.test.ts` C17 prohíbe ese nombre en el motor.
- Supuestos propios (la spec no los fija): un adjunto que el cotejo no puede leer (HttpError de `compare`) deja el correo «Por asociar» con `sin_coincidencia`; el registro guarda además `replyTo` y `references` (los necesita el cotejo al asociar a mano); textos no fijados en pantalla: «Elige la operación» (marcador del selector), descripción de la cabecera de «Por asociar» y del diálogo de envío; el buscador de operaciones filtra por la plantilla `escritura`.
- Un aviso `trabajo_listo` que no se puede crear (p. ej. el responsable ya no existe) no deshace el cotejo: queda en el log con el id del trabajo.

## Notas fuera de alcance (FA-128)
- **Tres pruebas viejas fijan a mano la lista de rutas públicas** y se rompen con `POST entrada/correo/:secreto`, que la spec exige: `capabase_core/test/integracion-acceso-venta.test.ts` › «C9 · RUTAS final de la tanda», `integracion-cobro.test.ts` › «C8 · RUTAS final y rutas de máquina» e `integracion-cuentas.test.ts` › «C10 · RUTAS trae las rutas de toda la tanda con su marca». No están en §4 ni en el candado de este bloque (RO-99: la spec debía listarlas), así que no las toqué. Arreglo propuesto: sumar `"POST entrada/correo/:secreto"` a la lista esperada de cada una (o pasarlas a `arrayContaining`).

## Tests que creo mal (no los toqué: decide el aprobador)
- `capabase_core/test/respuesta.test.ts` › C1, C6, C7, C8, C11, C12, C13, C14, C15, C16 · `armar()` registra la empresa por `auth/register` con el correo doble inyectado, y el registro ya manda dos correos por ese mismo `enviar` (confirmar correo y bienvenida, lógica existente de RF-06 y RF-33). Así «`enviar` no se llamó», «se llamó 1 vez» y `mock.calls[0]` miden esos correos y no la respuesta. RO-99 (`docs/brain/reglas/tests.md`): «un espía se limpia después de preparar el caso y antes de medir» y «un correo se busca por asunto y destinatario, nunca por posición». Propuesta: `enviar.mockClear()` al final de `armar()` (después de `app.login`). Con ese único cambio, en una copia temporal, los 14 casos de RF-70 pasan.
