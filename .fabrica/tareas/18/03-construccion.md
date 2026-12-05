# Construcción · tarea 18 · bloque 6/8 (RF-14 operadores y acceso) · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/plataforma/totp.ts | A | `totp`, `verifyTotp` (ventana ±1, rechaza paso ≤ `ultimoPaso`), `base32Encode`/`base32Decode` (RFC 4648), `encryptSecret`/`decryptSecret` (AES-256-GCM, llave de 32 bytes por HKDF-SHA-256 del secreto del motor, iv nuevo en cada cifrado). Solo `node:crypto` |
| capabase_core/src/plataforma/operadores.ts | A | Clase `Operadores`, único que abre `operadores`: arranque (`arrancar`), correo `alta_operador` (`enviarAlta`: `createToken` → `tokenLink` → `armarTexto(TEXTO_ALTA_OPERADOR)` → `htmlCorreo` + `botonCorreo` → `correo.enviar`; si falla, `revokeTokens({ id })` + una línea en `console.error` sin token ni enlace), alta (`datosAlta`, `completarAlta`), dos pasos (`primerPaso`, `segundoPaso`), sesión (`sesion`), IP (`ipPermitida`, `exigirIp`), `listar`, `invitar` (201; `enlace` solo con `consola`; 502 M7) y `desactivar`. Límite propio con `Intentos` de RF-05 y la clave `plataforma:<correo>` |
| capabase_core/src/avisos/textos.ts | M | `TEXTO_ALTA_OPERADOR` (asunto y cuerpo de la respuesta RF-14) fuera de `TEXTOS_AVISOS` |
| capabase_core/src/api/rutas.ts | M | ayudante `opr` y las 8 entradas con `operador: true` (5 con `sesion: false`, 3 con `sesion: true`) |
| capabase_core/src/api/handler.ts | M | rama `plataforma/…`: primero `exigirIp`, luego las públicas del operador o su sesión (`app.operadores.sesion` con la cookie `capabase_op_<pack>`), protección de origen y la acción. `sessionCookie` acepta `SameSite=Strict`; la protección de origen pasa a `exigirMismoOrigen` (la usan las dos ramas, sin cambiar la de empresa). El chequeo tabla↔acciones cubre los 4 mapas |
| capabase_core/src/engine/capabase.ts | M | solo cableado: `readonly operadores = new Operadores({ store, correo, producto, secreto })` y `await this.operadores.arrancar()` en `init()` |
| capabase_core/test/ayudantes/operador.ts | A | `entrarComoOperador(app, handlers, { email, nombre, password?, ip? })` → `{ cookie, id, backupCodes }` por el flujo real (setup GET/POST, login, totp con el código del paso siguiente, lista para el id) |

No se tocó `capabase_core/src/auth/intentos.ts`: `comprobar/fallo/limpiar(email, ip)` ya aceptan una clave propia (la del operador va con el prefijo `plataforma:`), así que el espacio de los usuarios queda igual (§4 lo pedía «solo si»).

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run test/totp.test.ts test/operadores.test.ts` (desde `capabase_core/`) → 2 archivos, 27 casos en verde.
- C1 → capabase_core/test/totp.test.ts › «C1 · vectores del RFC 6238»
- C2 → capabase_core/test/totp.test.ts › «C2 · ventana ±1 y código ya usado»
- C3 → capabase_core/test/totp.test.ts › «C3 · secreto cifrado con AES-256-GCM y HKDF»
- C4 → capabase_core/test/operadores.test.ts › «C4 · al arrancar se envía el enlace de alta»
- C5 → › «C5 · el enlace de alta se manda una sola vez»
- C6 → › «C6 · sin correo el enlace sale una vez en el log»
- C7 → › «C7 · un envío fallido del arranque no rompe y se repite al próximo»
- C8 → › «C8 · datos para inscribir el TOTP»
- C9 → › «C9 · alta del operador»
- C10 → › «C10 · código o contraseña errados no gastan el enlace»
- C11 → › «C11 · un enlace de alta vencido responde 410»
- C12 → › «C12 · primer paso: correo y contraseña»
- C13 → › «C13 · segundo paso con TOTP y cookie estricta»
- C14 → › «C14 · el challenge es de un solo uso y vence a los 5 minutos»
- C15 → › «C15 · código de respaldo de un solo uso»
- C16 → › «C16 · la sesión del operador dura 8 horas»
- C17 → › «C17 · operadores y usuarios no se cruzan»
- C18 → › «C18 · límite de intentos propio del operador»
- C19 → › «C19 · solo desde las IP permitidas»
- C20 → › «C20 · un operador invita a otro»
- C21 → › «C21 · invitar de nuevo anula el enlace anterior»
- C22 → › «C22 · lista de operadores sin datos sensibles»
- C23 → › «C23 · desactivar a otro operador»
- C24 → › «C24 · rutas del operador exigen su sesión»
- C25 → › «C25 · las rutas del operador están en RUTAS con su marca»
- C26 → `grep -rlE "collection(<[^>]*>)?\([\"']operadores[\"']" capabase_core/src` → exactamente `capabase_core/src/plataforma/operadores.ts`
- C27 → `grep -rl "Crea tu contraseña y configura tu app de autenticación" capabase_core/src` → exactamente `capabase_core/src/avisos/textos.ts`; el grep de «Crear mi acceso» entre comillas → exactamente `capabase_core/src/avisos/correo.ts`
- C28 → `pnpm --filter @capabase/core test` (26 archivos, 353 casos, código 0), `pnpm --filter capausuario_nicho_juridico test` (2 archivos, 3 casos, código 0) y el `git diff origin/dev...HEAD` de los 4 tests existentes con `':(exclude).fabrica'`: sin salida
- C29 → › «C29 · si el correo de la invitación falla, 502 y el enlace se anula»
- C30 → › «C30 · con consola la invitación devuelve el enlace en la respuesta»

Además: `pnpm typecheck` sin errores en los 3 proyectos; `pnpm brain:check` con 0 errores (3 avisos de tamaño de agentes, previos); `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/18/01-spec.md` → «SIN PLANTILLAS», salida 0. `entrarComoOperador` se probó con un caso temporal (dos operadores, cookie `capabase_op_demo=`, 8 códigos) que se borró después: no queda en el diff.

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **Secreto TOTP entre el `GET` y el `POST` del alta (S5, lo decide el constructor):** no se guarda en ningún registro; se deriva del token del enlace con HMAC-SHA-256 y una llave propia derivada del secreto del motor (20 bytes). Repetir el `GET` da el mismo y nada queda en claro (C8). Es pseudoaleatorio de un token de 256 bits aleatorios, no `randomBytes(20)` directo; tras el alta se guarda solo cifrado (AES-256-GCM). Si el revisor prefiere `randomBytes`, haría falta una colección de altas pendientes (fuera de §4).
- **Un solo uso del `challenge` (S3):** el `challenge` firmado lleva una huella del último paso TOTP y de los códigos de respaldo; cada ingreso cambia esa huella y deja sin uso todo `challenge` anterior del mismo operador. La comprobación y la marca van en un solo `update`. Un `challenge` vencido, usado o inválido responde 401 «Tu sesión terminó. Vuelve a entrar.» (C14 solo fija el 401).
- **Sesión de operador solo por cookie:** `Authorization: Bearer` no abre rutas del operador (C17 pide 401 con el token de usuario como Bearer; así además la protección de origen aplica siempre a sus mutaciones).
- **Volver a invitar a un desactivado:** `invitar` da 409 solo si hay un operador **activo** con ese correo; el alta de un desactivado reusa su registro (S6: tras rotar el secreto se desactiva y se vuelve a invitar).
- **Cuerpos que la spec deja libres (S14):** `POST plataforma/operators` → `{ ok, email }` (+ `enlace` con `consola`); `GET plataforma/operators` → `{ items }`; `POST plataforma/auth/totp` → `{ ok: true }` y la cookie; `DELETE plataforma/operators/:id` inexistente → 404 «El operador no existe». Códigos de respaldo: 16 caracteres base32 en grupos de 4 (80 bits), guardados con SHA-256. Emisor del `otpauth`: `pack.branding.productName`.
- **`textos.ts`:** además de `TEXTO_ALTA_OPERADOR`, el comentario de `TextoAviso` dice que también sirve a un correo propio.

## Notas fuera de alcance (FA-128)
- `CAPABASE_OPERADOR_EMAIL` y `CAPABASE_OPERADOR_IPS` no están en `capabase_core/README.md` (§8 de la spec).
- La IP sale del primer valor de `x-forwarded-for` (como ya hacía el handler): `CAPABASE_OPERADOR_IPS` solo protege si el proxy del hosting reescribe esa cabecera; conviene confirmarlo en el despliegue.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno.
