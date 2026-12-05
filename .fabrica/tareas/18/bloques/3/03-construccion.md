# Construcción · tarea 18 · bloque 3/8 «avisos y correo» (RF-25, RF-26, RF-27, RF-29, RF-30) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/avisos/correo.ts | A | RF-26: tipo `Correo { proveedor, enviar }`; `correoFromEnv(env)` (`consola` por omisión; `brevo` y `webhook` solo con todas sus variables, si no `consola` sin lanzar ni escribir en el log); `consola` deja una sola línea con el asunto y el destinatario enmascarado («pe***@dominio»), sin enlace; `brevo` y `webhook` por `fetch` con `AbortSignal.timeout(15 s)`, la firma HMAC-SHA256 en hex sobre el cuerpo exacto; un error dice «<quién> respondió <status>» (o «no respondió»), nunca la clave, el destinatario ni el cuerpo de la respuesta; la clave y el secreto viven solo en el cierre de `enviar` (no son propiedades: ni `JSON.stringify` ni `inspect` los ven). `htmlCorreo(asunto, cuerpo, boton?, producto?)`: producto, asunto como título, un `<p>` por línea no vacía, a lo más un `<a>` (solo `http(s)`), todo escapado, sin recursos externos. `botonCorreo(evento, enlace, producto)`: único lugar de los 4 textos de botón; «Abrir <producto>» para los demás; `undefined` sin enlace |
| capabase_core/src/avisos/textos.ts | A | RF-30: `TEXTOS_AVISOS` (los 17 eventos literales de la tabla de Spec §1.7, `cuota_80`/`cuota_100` comparten texto), `armarTexto(plantilla, vars)` (una sola pasada: un valor con `{…}` queda literal; ausente, `null` o vacío → `______`) y `textoAviso(evento, vars)` (lanza con el nombre del evento si no está) |
| capabase_core/src/avisos/catalogo.ts | A | RF-29: `catalogoAvisos` con los 17 eventos en el orden de la tabla: `destinatarios`, `canales` (solo `correo` en los 3 con token y en `operador_pago_manual`), `apagable` (regla única de la respuesta RF-27 · P1) y `asunto`/`cuerpo` tomados de `TEXTOS_AVISOS` con spread (no copiados) |
| capabase_core/src/avisos/preferencias.ts | A | RF-27: `eventosConPreferencia` (con correo y no de operadores: 16), `recibeCorreo` (un evento no apagable sale siempre), clase `Preferencias` con `listar(uid)` → `{ items: [{ evento, correo, bloqueado }] }` y `guardar(uid, cuerpo)` (solo eventos de la lista, apagables y con booleano; lo demás se ignora y responde 200) sobre `users.preferenciasAvisos` |
| capabase_core/src/avisos/avisos.ts | A | RF-25 (+ RF-27, RF-29): clase `Avisos({ store, correo, catalogo, producto })`. `emitir`: rechaza evento fuera del catálogo, falta de `orgId`/`periodo` o un `uid` de otra empresa sin crear nada; resuelve `admins`/`usuario`/`invitado` (`operadores` aún sin destinatarios, RF-14); un registro por destinatario y canal con id determinista (hash de clave + canal) para no duplicar ni con dos emisiones simultáneas (`get` + `insert` que da «Duplicado» en FileStore y Postgres); el `{producto}` del módulo manda sobre el de `datos`; correo con token: guarda el cuerpo con `{enlace}` y sin enlace, si falla queda `fallido`; correo sin token con enlace guarda `enlace` para el botón del reintento. `enviarRegistro`: la única función que arma `htmlCorreo` + `botonCorreo` con el producto y envía (la usan `emitir` y `reintentar`; RF-16 la puede reutilizar, S15). `reintentar(ahora)`: recorre `orgs`, `paraEmpresa` + filtro `{ canal: "correo", estado: "pendiente" }`, esperas 1, 2, 4, 8 y 16 h (`proximoIntento`), `fallido` al 6.º intento. Canal app: `listar` (más nuevo primero, `unread`), `marcarLeido` (404 si es de otra persona, de otra empresa o no es de app; nada se escribe), `marcarTodosLeidos`, `borrarDeEmpresa`. `avisos` solo por `paraEmpresa(orgId).collection<Aviso>(AVISOS)` |
| capabase_core/src/avisos/contrasena.ts | A | RF-30: `avisarContrasenaCambiada(avisos, persona)` emite `contrasena_cambiada` con `fecha` = día en America/Santiago con `formatDateLong` y `periodo` = instante ISO; un error se registra con `console.error` (id interno, sin correo ni contraseña) y no frena el cambio |
| capabase_core/src/engine/capabase.ts | M | Solo cableado (+16 líneas): imports; `CapabaseConfig.correo?`; `readonly correo` = `cfg.correo ?? correoFromEnv(process.env)`; `readonly avisos` = `new Avisos({ store, correo, catalogoAvisos, pack.branding.productName })`; `publicUser` omite `preferenciasAvisos`; `changePassword` llama `avisarContrasenaCambiada` tras revocar las demás sesiones; `deleteOrg` llama `avisos.borrarDeEmpresa` |
| capabase_core/src/api/handler.ts | M | 5 acciones con sesión que delegan en `app.avisos`: `GET notifications`, `POST notifications/:id/read`, `POST notifications/read-all`, `GET` y `PUT notifications/preferences` |
| capabase_core/src/api/rutas.ts | M | Las 5 rutas con `sesion: true` (sin `operador`) |
| capabase_core/src/types.ts | M | `User.preferenciasAvisos?: Record<string, boolean>`; `PublicUser` sin ese campo. `Aviso` vive en `avisos.ts` |
| capabase_core/docs/PRIVACIDAD.md | M | §2: la fila Personas nombra los avisos que la persona apagó; fila nueva «Avisos · colección `avisos`» (sin el enlace de un solo uso ni el correo del invitado); §7 paso 3: la baja borra los avisos |
| capabase_core/test/aislamiento/casos-notificaciones.ts | A | Matriz RF-03 de las 3 rutas de avisos: `sembrar` inserta un aviso de app en A y otro en B; `POST notifications/:id/read` ajeno con el de A; `fotoA` deja los avisos de A en la foto de C8 y comprueba que `listar` de B no trae ninguno (con gemelo de presencia) |
| capabase_core/test/aislamiento/casos-preferencias.ts | A | Matriz RF-03 de las 2 rutas de preferencias (RF-27 C12): `sembrar` apaga `trabajo_listo` de la admin de A; el `PUT` de B lleva `{ trabajo_listo: true, cuota_80: false }`; `fotoA` deja la preferencia de A (sigue apagada) en la foto; `users` de A ya entra en la foto base |

## Criterios → test que lo cubre
Verde en local: `pnpm --filter @capabase/core exec vitest run test/correo.test.ts test/avisos-registro.test.ts test/avisos-preferencias.test.ts test/avisos-catalogo.test.ts test/avisos-textos.test.ts` → 5 archivos, 71/71.
- RF-25 · C1–C14, C16–C20, C24 → `capabase_core/test/avisos-registro.test.ts` › «Cn · …» (C3 con FileStore y PostgresStore sobre PGlite)
- RF-25 · C15 → el grep de `collection(…avisos…)` fuera de `datos/`: salida vacía
- RF-25 · C21 y RF-27 · C12 → `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose` → 18/18 (FileStore y PostgresStore), código 0; C4 (`rutasSinCaso`) verde con las 5 rutas nuevas
- RF-25 · C22 → `grep -cE "htmlCorreo|botonCorreo|…|\.reintentar\(" capabase_core/src/engine/capabase.ts` → `0`
- RF-25 · C23 → `git grep -n "colección .avisos." -- capabase_core/docs/PRIVACIDAD.md` → líneas 32 y 123; `awk '/^## 7\./,/^## 8\./' … | grep -c avisos` → `2`
- RF-25 · C25 → textos de botón en `avisos.ts`: `0`; `botonCorreo|htmlCorreo`: `2`
- RF-26 · C1–C16 → `capabase_core/test/correo.test.ts` › «Cn · …» (`fetch` doble, sin red)
- RF-26 · C17 → el grep de los 4 textos de botón entre comillas → una línea: `capabase_core/src/avisos/correo.ts`
- RF-27 · C1–C11, C13, C14 → `capabase_core/test/avisos-preferencias.test.ts` › «Cn · …»
- RF-27 · C15 → `grep -rlE "apagable" capabase_core/src --include=*.ts` → `avisos/preferencias.ts` y `avisos/catalogo.ts` (ni `capabase.ts` ni `handler.ts`)
- RF-29 · C1–C11 → `capabase_core/test/avisos-catalogo.test.ts` › «Cn · …»
- RF-29 · C12 → el grep de asignaciones de `apagable` fuera de `catalogo.ts`: salida vacía
- RF-30 · C1–C11 → `capabase_core/test/avisos-textos.test.ts` › «Cn · …»
- RF-30 · C12 → el grep de las tres oraciones → una línea: `capabase_core/src/avisos/textos.ts`
- RF-30 · C13 → `grep -n -e "contrasena_cambiada" -e "formatDateLong" capabase_core/src/engine/capabase.ts`: salida vacía
- Además: `pnpm typecheck` (3 proyectos `Done`), `pnpm test` (núcleo 16 archivos / 205 pruebas, jurídico 3), `pnpm brain:check` sin errores (solo avisos de tamaño ya existentes en `.claude/agents/`), `node scripts/fabrica/alcance.mjs verificar 18` → CE1–CE3 OK (carril `sin-ui`), `base-vigente.mjs revisar --spec …` → sin plantillas, código 0.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- RF-30 §4 pide «una llamada tras el cambio de `updateProfile` y tras el de `POST auth/password`»: desde el bloque 2 `updateProfile` delega el cambio en `changePassword`, así que una sola llamada en `changePassword` cubre las dos rutas (C8 lo mide con ambas) y no duplica el aviso.
- RF-27 · C12 y el archivo de casos: se llama `casos-preferencias.ts` (como dice §4 de RF-27; RF-25 §3 lo nombraba `casos-avisos.ts`). La matriz junta todo `casos-*.ts`.
- `emitir` exige `periodo` además de `orgId` (rechaza sin crear nada): sin período la clave de idempotencia se tragaría toda emisión siguiente del mismo evento a la misma persona. Todas las pruebas y la spec (S4) lo pasan.
- `textos.ts` exporta además `armarTexto(plantilla, vars)`, el relleno genérico que usa `textoAviso`: `emitir` arma el texto con el asunto y el cuerpo de la entrada del catálogo que recibe (contrato de `02-pruebas.md`: la prueba de RF-25 usa un evento que no está en `TEXTOS_AVISOS`). No es un segundo `textoAviso`.
- Un correo con token que quedó `pendiente` sin su primer envío (p. ej. el proceso cayó entre el registro y el envío) no se puede reenviar porque el enlace no se guarda: `reintentar` lo deja `fallido`. Un correo cuyo `uid` ya no está en la empresa también queda `fallido`.
- El aviso de app nace con `estado: "enviado"` (S1 solo pide que no sea `leido`).

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.

## Notas fuera de alcance (FA-128)
- Destinatarios `operadores`: `emitir` no crea registros (devuelve sin destinatarios) hasta que RF-14 (bloque 6) cree la colección `operadores`; RF-20 (tanda B) es quien emite `operador_pago_manual`.
- `publicUser` omite `preferenciasAvisos` (S7 de RF-27): tampoco sale en `GET auth/me`, login, registro ni en `personas.json` de `GET org/export`.
- La línea de `consola` lleva el asunto del aviso (puede traer nombres de persona o empresa, nunca enlace ni token) y el destinatario enmascarado: RF-26 solo prohíbe el token y el correo completo.
- Las 5 rutas nuevas no están en el SDK (`client.ts`) ni en `CONTRATO-UI.md` (§8 de RF-25 y RF-27: tanda C).
