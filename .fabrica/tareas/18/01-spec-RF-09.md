# Spec · tarea 18 · RF-09 Tokens de un solo uso (bloque 4 · verificación, recuperación e invitaciones)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-09`, bloque 4 de 8 · reescrita con las dos rondas de «Respuestas» del issue)

## 1. Objetivo
Un módulo común del núcleo crea, guarda (solo su SHA-256), lee, lista, cuenta, anula, borra y consume una sola vez los
tokens de los enlaces de verificación de correo, recuperación de contraseña, invitación y alta de operador, y arma sus
enlaces con `CAPABASE_APP_URL`. Pedir un enlace nuevo deja un solo token vigente por tipo y correo (la invitación, además,
por empresa); un enlace vencido, usado, anulado o que no existe responde 410 con un mensaje que ofrece pedir otro; la baja
de una empresa borra sus tokens. Es la base de RF-06, RF-07, RF-08 (este bloque) y RF-14 (bloque 6). Solo núcleo.

## 2. Contexto (fuentes)
- Spec §1.3 · **RF-09** (línea 59 de la Spec, leída por el mapa: fila `| RF-09 |`, «Def.» 59 (§1.3); sin ⚠).
  Ojo: el texto fijo del mapa (`docs/brain/spec-mapa.md` líneas 41–42) atribuye «RF-09» a otro sentido (acceso del
  tasador); manda la fila 59 de la Spec (lo anotó la recepción, Dudas).
- Spec §1.3 · RF-06 (enlace de 24 h, `POST auth/verify { token }`), RF-07 (enlace de 1 h, «máximo 3 por correo por
  hora», `POST auth/reset { token, password }`), RF-08 (invitación de 7 días, `GET team` con invitaciones pendientes,
  `DELETE team/invitations/:id`, `GET auth/invitation/:token`, `POST auth/invitation/:token/accept`; 409 por RN-08):
  vencimientos por tipo y quién consume el token. Spec §1.1 · RN-08 (un correo, una cuenta).
- Spec §1.5 · RF-14 (enlace de alta de operador): solo para trazar el NO.
- Spec §1.7 · RF-25 (registro de avisos y reintentos) y RF-29 (eventos con token solo por correo): para trazar el NO.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §3 línea 94 (colección `tokens` global y sus campos), §6 líneas 173–178 («Base común: tokens de un solo uso
  (`auth/tokens.ts`)», 32 bytes, solo SHA-256, `usado` dentro de un `update` atómico, vencimientos, rutas de los
  enlaces) y línea 183 («Token vencido o usado → mensaje claro y botón para pedir otro»), §15 línea 592
  (`CAPABASE_APP_URL`, «sí, en producción»).
- Textos de los estados «vencido» de las pantallas de acceso: `capa_estructura_sass/04-prompts-v0.md` líneas 113, 117
  y 121–122 (fuente visual que Spec §1.9 RF-36 nombra como `v0/acceso`). De ahí salen los mensajes del 410 (S1).
- Código actual (FA-48, medido otra vez el 5-dic-2026, tras la segunda ronda): no existe `capabase_core/src/auth/tokens.ts`
  ni la colección `tokens` (Grep de `["']tokens["']` en `capabase_core`: sin resultados); `Collection.update` serializa
  lectura-modificación-escritura (`store.ts:15`; `FOR UPDATE` en `postgres-store.ts`; cadena serial en `file-store.ts`);
  `Collection.remove(id)` en `store.ts:16`; `HttpError(status, message, code?)` en `util/misc.ts:76` y el handler lo
  responde como `{ error, code }` con su status; `sha256()` hex en `util/misc.ts:13`; la baja de la empresa es
  `deleteOrg` en `capabase_core/src/engine/capabase.ts:1363` y hoy no conoce `tokens`. Pruebas del núcleo en
  `capabase_core/test/` (`api.test.ts`, `core.test.ts`, `postgres-store.test.ts`…).
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (sin `idea_base/`).
- Skill `reglas-proyecto`: `src/auth/**` y `src/engine/**` son riesgo alto; la prueba del núcleo va en
  `capabase_core/test/` (gana sobre los tests co-ubicados de la skill `spec-factory`; se reporta); código en inglés.
- Issue #18, Notas (`issue.md:16`): «Sin dependencias nuevas: node:crypto y fetch» · «capabase.ts delega … y no crece».
  Pedido sin adjuntos.
- Specs hermanas leídas (versión anterior a la segunda ronda; se reescriben en paralelo): `01-spec-RF-06.md` (S6 y S9
  esperan de este módulo el 410 y la anulación al crear), `01-spec-RF-07.md` (S4: un token inexistente o de otro tipo
  responde el mismo 410 que uno usado; §4 lo deja modificar `tokens.ts`), `01-spec-RF-08.md` (S1: la invitación es un
  registro de `tokens`; S14 y P1, que la segunda ronda responde), `01-spec-RF-02.md` (S5: búsquedas con filtro, no con
  predicado), `01-spec-RF-14.md` (NO: no abre `tokens` por fuera de este módulo; usa `listTokens` y `revokeTokens`),
  `01-spec-RF-25.md` (deja a RF-09 los `tokens` en la baja). Grep `→ #18 RF-09` en las demás specs: RF-07 (§3 NO, la
  mecánica del token), RF-08 (§3 NO, el módulo), RF-11 (§3 NO, tokens e invitaciones en la baja), RF-25 (§3 NO, tokens
  en la baja), RF-26 (§3 NO, armar los enlaces): todo está en el SÍ de abajo.
- **Respuestas** (`issue.md` §Respuestas) que esta spec aplica:
  - RF-09 · P5 (`issue.md:31`): pedir un enlace nuevo del mismo tipo para el mismo correo anula los anteriores; queda un
    solo token vigente → C14.
  - RF-08 · P1 (`issue.md:44`, segunda ronda, «precisa RF-09 · P5» y «corrige su S11»): para `invitacion`, crear un token
    anula solo los vigentes con el mismo correo y la misma empresa (`oid`); una invitación de otra empresa nunca anula ni
    cambia la de A; los demás tipos siguen anulando por tipo y correo → C18 y S11 reescrito.
  - RF-07 · P1 (`issue.md:43`, segunda ronda): el máximo de 3 por correo por hora cuenta los tokens `recuperacion` creados
    para ese correo en la hora móvil previa, sea cual sea el resultado (enviado, `fallido` o anulado después) → C19
    (`countTokens`, para que RF-07 cuente sin abrir `tokens`, C13).
  - RF-14 · P2 (`issue.md:46`, segunda ronda): si el correo de alta de operador falla, se anula el token recién creado →
    lo cubre `revokeTokens` por `id` (C15); la ruta es de RF-14 (S15).
  - INT-1 · P7 (`issue.md:28`): los correos con token no guardan el enlace ni el token en `avisos` y no se reintentan;
    del token se guarda solo su SHA-256 → C2 aquí; lo de `avisos` va al NO.
  - RF-25 · P2 (`issue.md:34`): dar de baja la empresa borra también sus `tokens` e invitaciones → C16, C17.
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado → C17 y §4 (una llamada en `deleteOrg`).
  - «Todas las demás preguntas: se acepta el supuesto» (`issue.md:35` y `issue.md:49`): la primera ronda acepta S1
    (mensajes M1 y M2), S9 (inexistente o de otro tipo: el mismo 410) en C7, C8, y S8; RF-09 no tenía preguntas en la
    segunda ronda.

## 3. Alcance
**SÍ**
- Módulo nuevo `capabase_core/src/auth/tokens.ts`, único lugar del núcleo que abre la colección global `tokens`.
- `createToken(store, { tipo, email, uid?, oid?, rol?, invitadoPor? })`: genera 32 bytes con `randomBytes` en base64url
  (43 caracteres), inserta en `tokens` un registro `{ id, tipo, hash, email, …, expira, creado }` con `hash` = SHA-256
  hex del token y devuelve `{ token, record }`. El token en claro no se guarda en ningún campo del registro.
- `tipo` ∈ `verificacion` · `recuperacion` · `invitacion` · `alta_operador`, con `expira` = `creado` + 24 h · 1 h ·
  7 días · 24 h.
- Un solo token vigente: al crear, `createToken` anula los tokens vigentes (sin usar, sin anular, sin vencer) con el
  mismo `tipo` y el mismo `email`; si el `tipo` es `invitacion`, solo los que además tienen el mismo `oid`. Un anulado
  queda en `tokens` con `anulado` verdadero y responde como uno usado. Los de otro tipo, otro correo o (invitación) otra
  empresa no cambian (Respuestas RF-09 · P5 y RF-08 · P1).
- `consumeToken(store, tipo, token)`: busca por el SHA-256 y, **dentro del `mutate` de un solo `update`**, comprueba que
  no esté usado, anulado ni vencido y lo marca `usado`; devuelve el registro. Dos consumos simultáneos del mismo token:
  solo uno sale bien.
- `readToken(store, tipo, token)`: la misma comprobación sin consumir (la usa `GET auth/invitation/:token`).
- Token vencido, usado, anulado, de otro tipo o que no existe → `HttpError` 410 con el mensaje del `tipo` pedido:
  M1 «Este enlace venció o ya se usó. Pide un enlace nuevo.» (`verificacion`, `recuperacion`, `alta_operador`) o
  M2 «Esta invitación venció o fue anulada. Pide a quien te invitó que la envíe de nuevo.» (`invitacion`) (S1, S9); sin
  marcar nada como usado.
- `listTokens(store, filtro)`: los registros vigentes que cumplen un filtro de igualdad (p. ej. `{ tipo: "invitacion",
  oid }`, para las invitaciones pendientes de RF-08 y RF-12) sin el campo `hash`.
- `countTokens(store, filtro, desde)`: cuántos registros cumplen el filtro de igualdad y se crearon en `desde` o después,
  estén vigentes, usados, anulados o vencidos (para el máximo de 3 por hora de RF-07; Respuesta RF-07 · P1). No cambia nada.
- `revokeTokens(store, filtro)`: anula los vigentes que cumplen el filtro (p. ej. `{ id }`, para
  `DELETE team/invitations/:id` de RF-08 y para el token recién creado cuyo correo falló en RF-14) y devuelve cuántos anuló.
- `deleteOrgTokens(store, oid, uids)`: borra de `tokens` todo registro con `oid` = esa empresa o con `uid` en `uids`.
- La baja de la empresa (`DELETE org`, `deleteOrg` del motor) llama a `deleteOrgTokens` con la empresa y los ids de
  sus personas, antes de borrarlas (Respuesta RF-25 · P2); la llamada es la única línea que este cambio agrega a
  `capabase.ts` (Respuesta INT-1 · P8).
- `tokenLink(tipo, token)`: `<CAPABASE_APP_URL sin "/" final>` + `/acceso/verificar?t=` · `/acceso/restablecer?t=` ·
  `/acceso/invitacion?t=` · `/plataforma/alta?t=` + token (S3).
- Las rutas de este bloque que reciben un token (`POST auth/verify`, `POST auth/reset`, `GET auth/invitation/:token`,
  `POST auth/invitation/:token/accept`) responden ese 410 con un token vencido o usado, sin efectos.

**NO**
- El camino que sale bien de cada flujo: marcar `correoVerificado`, reenviar con 1 cada 60 s y el 403 «Confirma tu correo
  para continuar» (→ #18 RF-06 · Spec §1.3, `01-spec-RF-06.md` SÍ), `POST auth/forgot` con su respuesta fija y la
  aplicación del límite de 3 por hora con `countTokens`, guardar la contraseña y cerrar las sesiones en `POST auth/reset`
  (→ #18 RF-07 · Spec §1.3, `01-spec-RF-07.md` SÍ), crear, listar, reenviar y anular invitaciones con sus rutas, aceptar
  una invitación (y su 409 si el correo ya tiene cuenta, Respuesta RF-08 · P1) y `POST team/:id/reset-link` (→ #18 RF-08
  · Spec §1.3, `01-spec-RF-08.md` SÍ): misma tanda, bloque 4. Esas rutas **usan** las funciones de este módulo; no abren
  `tokens` (C13).
- Emitir los correos `verificar_correo`, `recuperar_contrasena` e `invitacion` con el enlace: los arman RF-06…RF-08 con
  `tokenLink` (Spec §1.3; `01-spec-RF-06.md` SÍ, «emite `verificar_correo`»).
- Que el registro del aviso en `avisos` no guarde el enlace ni el token y que esos correos no se reintenten (→ #18 RF-25 ·
  Spec §1.7 · Respuesta INT-1 · P7, `issue.md:28`; `01-spec-RF-25.md` SÍ, línea 83). Este módulo solo no entrega el
  token a nadie más que a quien llama `createToken` (C2).
- Borrar `sesiones`, `avisos`, la suscripción y los demás datos de la baja (Respuesta RF-25 · P2: cada uno con la RF que
  crea su colección, RF-04, RF-25 y RF-11 de esta tanda). Aquí solo `tokens`, que incluye las invitaciones (`01-spec-RF-08.md` S1).
- `capabase_core/docs/PRIVACIDAD.md` (enlaces de un solo uso en vez de contraseñas temporales; solo el SHA-256): lo
  corrige RF-08 en su §4 (→ #18 RF-08 · Spec §1.3; el issue lo pide con palabras, `issue.md:40`).
- Las rutas del alta de operador (`plataforma/auth/setup/:token`, `POST plataforma/operators` con su 502 si el correo falla
  y el campo `enlace` con el proveedor `consola`) y el enlace que se envía al arrancar (→ #18 RF-14 · Spec §1.5, bloque 6,
  `01-spec-RF-14.md` SÍ; Respuestas RF-14 · P2 y P3, `issue.md:46-47`): ahí se usan `createToken`, `consumeToken`,
  `listTokens` y `revokeTokens` con `tipo: "alta_operador"` de este módulo.
- Borrar tokens vencidos (tarea `limpieza`, Spec §1.7 RF-28 → tanda B sin número · recepción «Pedidos hermanos»).
- Casos de `auth/verify…`, `auth/reset` y `auth/invitation…` en la matriz de aislamiento (RF-03 a) y en su lista de
  rutas públicas (Respuesta INT-1 · P1): los agregan las specs que crean esas rutas (RF-06…RF-08, bloque 4). Este módulo
  no agrega rutas.
- Pantallas (estado «vencido», botón «Enviar un enlace nuevo»: Spec §1.9 RF-36 → tanda C sin número · recepción
  «Pedidos hermanos»), el SDK `capabase_core/src/client.ts`, `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md`.
- Cambiar `auth/auth.ts` (token de sesión: RF-04, bloque 2), `handler.ts` (ya responde `HttpError` con su status), otra
  función de `capabase.ts` que no sea `deleteOrg`, o `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`).
- Normalizar el correo (minúsculas, espacios): lo hace quien llama (RF-07 «correo normalizado», Respuesta RF-07 · P1);
  este módulo compara el `email` tal como lo recibe.
- Dependencias nuevas (solo `node:crypto`), un índice nuevo para `hash` en Postgres (`01-spec-RF-02.md` NO).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/auth/tokens.ts` | crear | `createToken` (con la anulación de los anteriores: por tipo y correo; la invitación, además por `oid`), `consumeToken`, `readToken`, `listTokens`, `countTokens`, `revokeTokens`, `deleteOrgTokens`, `tokenLink`, vencimientos por tipo, M1 y M2 y el tipo del registro |
| `capabase_core/src/engine/capabase.ts` | modificar | solo `deleteOrg`: una llamada a `deleteOrgTokens(…)` con la empresa y los ids de sus personas, antes de borrarlas |
| `capabase_core/test/tokens.test.ts` | crear | pruebas de C1..C12 y C14..C19 (C13 es un comando) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-09). Datos de prueba comunes (inventados): `MemoryStore` salvo donde se dice; hora fijada con
`vi.setSystemTime` en T = `2026-12-01T12:00:00.000Z`; M1 = «Este enlace venció o ya se usó. Pide un enlace nuevo.»;
M2 = «Esta invitación venció o fue anulada. Pide a quien te invitó que la envíe de nuevo.». Cada token de un mismo
criterio que no debe anular a otro lleva un correo distinto (C14 y C18 miden la anulación). Para las rutas: `Capabase` con
`MemoryStore`, `secret: "s"`, cuenta registrada «Estudio Prueba» con `ana@example.com` / `secreta123` (y, donde se dice,
«Estudio Otro» con `beto@example.com` / `secreta456`), llamadas por `createHandlers(app)` con `Request` estándar (como
`capabase_core/test/api.test.ts`); el id de una persona y de su empresa se leen de `GET auth/me`. Los tokens de las
rutas se crean con `createToken(app.store, …)`: la prueba no depende del correo.

- **C1** · Dado un `MemoryStore` vacío · Cuando se llama `createToken(store, { tipo: "verificacion", email: "ana@example.com" })`
  y `createToken(store, { tipo: "verificacion", email: "beto@example.com" })` · Entonces cada `token` cumple
  `/^[A-Za-z0-9_-]{43}$/`, `Buffer.from(token, "base64url").length` = 32 y los dos tokens son distintos
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C1 · 32 bytes aleatorios en base64url»
- **C2** · Dado el `createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_a", rol: "editor", invitadoPor: "usr_a" })` a la hora T
  · Cuando se lee `store.collection("tokens").find()` · Entonces hay exactamente un registro con `tipo` = `"invitacion"`,
  `email` = `"nuevo@example.com"`, `oid` = `"org_a"`, `rol` = `"editor"`, `invitadoPor` = `"usr_a"`, `hash` =
  `createHash("sha256").update(token).digest("hex")`, `new Date(creado).getTime()` = T, sin `usado` ni `anulado` verdaderos;
  y ni `JSON.stringify` de la colección completa ni el del `record` devuelto contienen el `token`
  · **Respuesta:** issue.md §Respuestas INT-1 · P7 («del token se guarda solo su SHA-256»)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C2 · se guarda solo el SHA-256»
- **C3** · Dado un token de cada tipo creado a la hora T · Cuando se leen sus registros · Entonces `new Date(expira).getTime() - T` es
  `86400000` (`verificacion`), `3600000` (`recuperacion`), `604800000` (`invitacion`) y `86400000` (`alta_operador`)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C3 · vencimiento por tipo»
- **C4** · Dado, para cada tipo, dos tokens creados a la hora T, uno para `uno@example.com` y otro para `dos@example.com` ·
  Cuando se llama `consumeToken(store, <tipo>, <el de uno>)` a T + duración − 1 minuto y `consumeToken(store, <tipo>, <el de dos>)`
  a T + duración + 1 minuto · Entonces el primero resuelve con un registro de ese `tipo` y su `email`, y el segundo rechaza con
  `{ status: 410, message: M2 }` si el tipo es `invitacion` y `{ status: 410, message: M1 }` en los otros tres; y el
  registro del segundo sigue sin `usado` verdadero
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C4 · un token vencido responde 410»
- **C5** · Dado un token `recuperacion` creado a la hora T · Cuando se llama `consumeToken(store, "recuperacion", token)` dos veces seguidas a T + 1 minuto
  · Entonces la primera resuelve, el registro en `tokens` queda con `usado` verdadero, y la segunda rechaza con `{ status: 410, message: M1 }`
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C5 · un token usado responde 410»
- **C6** · Dado un token `verificacion` recién creado, en cada store: `MemoryStore`, `FileStore` (carpeta temporal) y `PostgresStore` (PGlite)
  · Cuando se lanzan a la vez dos `consumeToken(store, "verificacion", token)` y se espera con `Promise.allSettled`
  · Entonces exactamente uno queda `fulfilled` y el otro `rejected` con `status` 410, en los tres stores
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C6 · se consume una sola vez dentro de un update atómico»
- **C7** · Dado un token `verificacion` sin usar · Cuando se llama `consumeToken(store, "recuperacion", token)`, luego
  `readToken(store, "invitacion", token)` y después `consumeToken(store, "verificacion", token)` · Entonces la primera
  rechaza con `{ status: 410, message: M1 }`, la segunda con `{ status: 410, message: M2 }` y la tercera resuelve: un
  token de otro tipo no se acepta ni se gasta
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta el supuesto; RF-09 · P2 de la primera ronda, con `01-spec-RF-07.md` S4)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C7 · un token de otro tipo no vale»
- **C8** · Dado un `tokens` con un token creado y una copia de `JSON.stringify(await store.collection("tokens").find())` · Cuando se llama
  `consumeToken(store, "verificacion", "A".repeat(43))` · Entonces rechaza con `{ status: 410, message: M1 }` y el
  `JSON.stringify` de la colección es igual a la copia
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta el supuesto; RF-09 · P2 de la primera ronda, con `01-spec-RF-07.md` S4)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C8 · un token que no existe no cambia nada»
- **C9** · Dado un token `invitacion` para `uno@example.com` creado a la hora T · Cuando se llama `readToken(store, "invitacion", token)`
  dos veces a T + 1 hora, luego `consumeToken(store, "invitacion", token)` y luego `readToken(store, "invitacion", token)` ·
  Entonces las dos primeras lecturas resuelven con `email` y `rol` del registro y lo dejan sin `usado` verdadero, el
  consumo resuelve, y la última lectura rechaza con `{ status: 410, message: M2 }`; un `readToken` de otro token
  `invitacion` (para `dos@example.com`, creado a T) a T + 7 días + 1 minuto también rechaza con `{ status: 410, message: M2 }`
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C9 · leer sin consumir»
- **C10** · Dado `vi.stubEnv("CAPABASE_APP_URL", "https://app.example.com")` y el token `tok_prueba` · Cuando se llama `tokenLink` con cada tipo,
  y luego con `vi.stubEnv("CAPABASE_APP_URL", "https://app.example.com/")` · Entonces devuelve exactamente
  `https://app.example.com/acceso/verificar?t=tok_prueba` (`verificacion`), `https://app.example.com/acceso/restablecer?t=tok_prueba` (`recuperacion`),
  `https://app.example.com/acceso/invitacion?t=tok_prueba` (`invitacion`) y `https://app.example.com/plataforma/alta?t=tok_prueba` (`alta_operador`),
  igual con y sin la barra final
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C10 · enlaces con CAPABASE_APP_URL»
- **C11** · Dado la cuenta de Ana, un token `verificacion` de Ana (`email`, `uid` y `oid` de Ana) ya consumido con
  `consumeToken(app.store, "verificacion", token)`, y un token `recuperacion` de Ana creado a la hora T · Cuando
  `POST auth/verify { token: <el de verificación> }` con la cookie de Ana, y `POST auth/reset { token: <el de recuperación>,
  password: "clave-nueva-1" }` sin cookie a T + 61 minutos · Entonces ambas responden 410 con cuerpo `error` = M1, y
  `POST auth/login { email: "ana@example.com", password: "secreta123" }` responde 200 (la contraseña no cambió)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C11 · verificar y restablecer con enlace vencido o usado»
- **C12** · Dado un token `invitacion` (`email: "nuevo@example.com"`, `oid` = empresa de Ana, `rol: "editor"`, `invitadoPor` = id de Ana) ya consumido
  con `consumeToken`, y otro con `email: "otro@example.com"` y los mismos `oid`, `rol` e `invitadoPor` creado a la hora T ·
  Cuando `GET auth/invitation/<el consumido>` y, a T + 7 días + 1 minuto, `POST auth/invitation/<el otro>/accept { name:
  "Otro Prueba", password: "secreta456" }`, ambas sin cookie · Entonces las dos responden 410 con cuerpo `error` = M2, y
  `app.store.collection("users").find()` no trae ningún usuario con `email` = `"nuevo@example.com"` ni `"otro@example.com"`
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C12 · invitación vencida o usada»
- **C13** · Dado el bloque 4 construido · Cuando se corre `grep -rlE "[\"']tokens[\"']" capabase_core/src` desde la raíz · Entonces la salida es
  exactamente la línea `capabase_core/src/auth/tokens.ts` (la colección se abre en un solo módulo; RF-06…RF-08, la baja y
  luego RF-14 llaman a sus funciones)
  · **Verifica:** el comando, con salida de una sola línea (hoy la búsqueda equivalente con Grep sobre `capabase_core` no da
  resultados). No es vitest porque mide dónde vive el acceso, no un comportamiento.
- **C14** · Dado, a la hora T, `a1 = createToken(store, { tipo: "verificacion", email: "ana@example.com" })`,
  `b1 = createToken(store, { tipo: "verificacion", email: "beto@example.com" })`,
  `r1 = createToken(store, { tipo: "recuperacion", email: "ana@example.com" })` e
  `i1 = createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_a" })` · Cuando a T + 1 minuto se
  crean `a2 = createToken(store, { tipo: "verificacion", email: "ana@example.com" })` e
  `i2 = createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_a" })` y después se consumen, en este
  orden, `a1`, `i1`, `a2`, `i2`, `b1` y `r1` con su tipo · Entonces `a1` rechaza con `{ status: 410, message: M1 }`, `i1`
  con `{ status: 410, message: M2 }` y los otros cuatro resuelven; antes de esos consumos, los registros de `a1` e `i1`
  siguen en `tokens` con `anulado` verdadero y sin `usado` verdadero, y los de `b1` y `r1` sin `anulado` verdadero
  · **Respuesta:** issue.md §Respuestas RF-09 · P5
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C14 · un enlace nuevo anula los anteriores del mismo tipo y correo»
- **C15** · Dado, a la hora T, tres tokens `invitacion` de `oid: "org_a"` (para `uno@`, `dos@` y `tres@example.com`), uno de
  `oid: "org_b"` (`cuatro@example.com`) y uno `recuperacion` de `oid: "org_a"` (`cinco@example.com`), con el de `uno@` ya
  consumido · Cuando a T + 1 minuto se llama `listTokens(store, { tipo: "invitacion", oid: "org_a" })`, luego
  `revokeTokens(store, { id: <id del de dos@> })` y otra vez `listTokens` con el mismo filtro, y a T + 7 días + 1 minuto
  una tercera vez · Entonces la primera lista trae solo los `email` `dos@` y `tres@example.com` y ninguno de sus registros
  tiene el campo `hash`; `revokeTokens` devuelve 1; la segunda lista trae solo `tres@example.com`;
  `readToken(store, "invitacion", <el de dos@>)` rechaza con `{ status: 410, message: M2 }`; y la tercera lista es `[]`
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C15 · listar los vigentes y anular a mano»
- **C16** · Dado un `tokens` con: `invitacion` `{ email: "uno@example.com", oid: "org_a" }`, `verificacion`
  `{ email: "ana@example.com", uid: "usr_a" }` (sin `oid`), `recuperacion` `{ email: "carla@example.com", uid: "usr_c",
  oid: "org_a" }`, `invitacion` `{ email: "dos@example.com", oid: "org_b" }` y `verificacion` `{ email: "beto@example.com",
  uid: "usr_b", oid: "org_b" }` · Cuando se llama `deleteOrgTokens(store, "org_a", ["usr_a"])` · Entonces `tokens` queda con
  exactamente 2 registros, los de `dos@example.com` y `beto@example.com`
  · **Respuesta:** issue.md §Respuestas RF-25 · P2
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C16 · borrar los tokens de una empresa»
- **C17** · Dado las cuentas de Ana («Estudio Prueba») y de Beto («Estudio Otro») y, creados con `createToken(app.store, …)`,
  un `invitacion` `{ email: "nuevo@example.com", oid: <empresa de Ana>, rol: "editor", invitadoPor: <id de Ana> }`, un
  `recuperacion` `{ email: "ana@example.com", uid: <id de Ana>, oid: <empresa de Ana> }` y un `invitacion`
  `{ email: "otro@example.com", oid: <empresa de Beto>, rol: "lector", invitadoPor: <id de Beto> }` · Cuando Ana llama con
  su cookie `DELETE /api/org { confirmacion: "Estudio Prueba" }` · Entonces responde 200; `app.store.collection("tokens").find()`
  no trae ningún registro con `oid` = empresa de Ana ni `uid` = id de Ana; el `invitacion` de `otro@example.com` sigue ahí
  con el mismo `id`; y `GET auth/invitation/<el de nuevo@>` sin cookie responde 410 con cuerpo `error` = M2
  · **Respuesta:** issue.md §Respuestas RF-25 · P2 e INT-1 · P8
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C17 · la baja de la empresa borra sus tokens»
- **C18** · Dado, a la hora T, `iA = createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_a" })` y
  `rA = createToken(store, { tipo: "recuperacion", email: "carla@example.com", uid: "usr_c", oid: "org_a" })` · Cuando a
  T + 1 minuto se crean `iB = createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_b" })` y
  `rB = createToken(store, { tipo: "recuperacion", email: "carla@example.com", uid: "usr_c2", oid: "org_b" })` · Entonces
  el registro de `iA` sigue sin `anulado` ni `usado` verdaderos y con los mismos `id`, `oid`, `expira` y `hash` que antes;
  el de `rA` queda con `anulado` verdadero; `listTokens(store, { tipo: "invitacion", oid: "org_a" })` trae un solo
  registro, el de `iA`; `consumeToken(store, "invitacion", iB)` resuelve con `oid` = `"org_b"` y después
  `readToken(store, "invitacion", iA)` resuelve con `oid` = `"org_a"`; `consumeToken(store, "recuperacion", rA)` rechaza
  con `{ status: 410, message: M1 }` y `consumeToken(store, "recuperacion", rB)` resuelve
  · **Respuesta:** issue.md §Respuestas RF-08 · P1 (segunda ronda: la invitación anula solo dentro de la misma empresa; los
  demás tipos, por tipo y correo)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C18 · una invitación de otra empresa no anula la de A»
- **C19** · Dado, con `carla@example.com`: `r1` `recuperacion` creado a T, `r2` `recuperacion` creado a T + 10 minutos (anula
  `r1`) y consumido a T + 11 minutos, `r3` `recuperacion` creado a T + 20 minutos; y además, a T + 20 minutos, un
  `recuperacion` para `otra@example.com` y un `verificacion` para `carla@example.com`, y una copia de
  `JSON.stringify(await store.collection("tokens").find())` · Cuando se llama
  `countTokens(store, { tipo: "recuperacion", email: "carla@example.com" }, new Date(Date.now() - 3600000))` a T + 30
  minutos y otra vez a T + 65 minutos, y a T + 65 minutos con `email: "otra@example.com"` · Entonces devuelve 3, luego 2
  (`r1`, creado antes de T + 5 minutos, ya no cuenta) y luego 1; y el `JSON.stringify` de la colección sigue igual a la copia
  · **Respuesta:** issue.md §Respuestas RF-07 · P1 (cuenta los creados en la hora móvil previa, sea cual sea su resultado)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C19 · contar los tokens creados desde una hora»

Camino de error: el 410 con M1 o M2 de C4, C5, C7, C8, C9, C11, C12, C14, C15, C17 y C18 (vencido, usado, de otro tipo,
que no existe, anulado o de una empresa dada de baja), siempre sin efectos. No hay pantalla en esta RF: la Regla D no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base una colección nueva `tokens` (un `insert` por enlace; un `update` que marca
  `usado` o `anulado`, irreversible: un token consumido o anulado no vuelve a valer). Borra registros de `tokens` en la
  baja de una empresa, que ya es irreversible hoy (`deleteOrg`). No modifica datos existentes de otras colecciones.
  Guarda el correo del destinatario (dato personal) mientras el registro exista; su borrado por vencimiento es la tarea
  `limpieza` de la tanda B (Spec §1.7 RF-28). Sin escrituras al orquestador.
- **Seguridad:** el token en claro solo sale en el valor de retorno y en el enlace (C2); el consumo es atómico (C6); un
  token de otro tipo no abre otro flujo y no revela si existe (C7, C8: el mismo 410); un enlace nuevo deja sin valor
  los anteriores (C14), así que un correo viejo filtrado no sirve; una empresa no puede anular la invitación de otra (C18).
  El token y el enlace no van a logs ni a avisos a Sentry (skill `stack-app` §Sentry). Que el registro de `avisos` no
  guarde el enlace es de RF-25 (Respuesta INT-1 · P7, `01-spec-RF-25.md` SÍ).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/auth/tokens.ts` (`src/auth/**`) y `capabase_core/src/engine/capabase.ts`
  (`src/engine/**`), ambos en `riesgo.reglas_proyecto` de `factory.config.json` y en la skill `reglas-proyecto`. Ya es el
  máximo; nunca auto-merge.
- **S1** · Mensajes del 410: M2 es literal de `04-prompts-v0.md` líneas 121–122 (estado vencido de la invitación); M1 une
  el estado vencido de verificación («Este enlace venció o ya se usó», línea 113) con «Pedir un enlace nuevo» (línea 117)
  para cumplir «un mensaje que ofrece pedir otro» (RF-09) en el texto de la API (aceptado, `issue.md:35`).
- **S2** · Vencimientos: 24 h (RF-06), 1 h (RF-07), 7 días (RF-08); el alta de operador, 24 h, sale del diseño §6 línea 176
  (RF-14 no lo fija; la Respuesta RF-14 · BLOQUEADA, `issue.md:21`, dice «Vence en 24 horas» en el correo de alta).
- **S3** · Rutas de los enlaces (`/acceso/verificar`, `/acceso/restablecer`, `/acceso/invitacion`, `/plataforma/alta`, parámetro `t`): diseño §6 líneas 177–178.
- **S4** · Campos del registro (`id, tipo, hash, email, oid?, uid?, rol?, invitadoPor?, expira, usado?, creado`): diseño §3
  línea 94, más `anulado?` para la anulación (Respuesta RF-09 · P5; el diseño no la tenía). `hash` en hexadecimal con
  `sha256()` de `util/misc.ts:13` (se reutiliza, FA-125). El formato de fecha (ISO o milisegundos) lo elige el
  constructor; los criterios lo leen con `new Date(...)`.
- **S5** · Nombres de funciones en inglés (`createToken`, `consumeToken`, `readToken`, `listTokens`, `countTokens`,
  `revokeTokens`, `deleteOrgTokens`, `tokenLink`), como `signToken` y `verifyToken` de `auth/auth.ts` (skill
  `reglas-proyecto`: código en inglés); los valores de `tipo` y los campos son los del diseño §3 en español.
- **S6** · `tokens` es global (diseño §3), no una colección por empresa: la lista blanca de RF-03 (b) no la alcanza
  (`01-spec-RF-03.md` S1 nombra `jobs`, `catalog_items`, `org_audit`); C13 la acota a un módulo. Por eso `listTokens`,
  `countTokens`, `revokeTokens` y `deleteOrgTokens` viven aquí: RF-07 (contar), RF-08 (pendientes y anular), RF-12
  (contar pendientes), RF-14 (anular el recién creado) y la baja no abren la colección (diseño §6: «Base común … `auth/tokens.ts`»).
- **S7** · Quien crea un token `verificacion` o `recuperacion` pasa el `uid` y el `oid` de la persona (RF-06, RF-07 y
  `reset-link` de RF-08 lo crean para una persona que ya existe); `invitacion` lleva `oid`. Así `deleteOrgTokens` alcanza
  todos los tokens de la empresa: por `oid`, y por `uid` los que no lo traigan (C16).
- **S8** · `CAPABASE_APP_URL` se lee de `process.env` cada vez que se arma un enlace (así C10 lo cambia con `vi.stubEnv`).
  Sin la variable, la Spec no fija la base del enlace y ningún criterio la mide (aceptado, `issue.md:35`; ver §8).
- **S9** · Un token que no existe o de otro tipo responde el mismo 410 con el mensaje del `tipo` pedido, sin efectos:
  así lo espera `01-spec-RF-07.md` S4 (aceptado, `issue.md:35`), no revela qué tokens existen y cabe en el «4xx» de
  `01-spec-RF-06.md` C19.
- **S10** · Las búsquedas por `email` y `oid` (anular al crear), por `oid`/`uid` (baja) y por `tipo`/`email` (contar) van
  con el filtro de igualdad de RF-02 (`find({ tipo, email })`), no con un predicado `(t) => t.email === …`: lo exige
  `01-spec-RF-02.md` S5 y su C11 lo mide sobre todo `capabase_core/src`. La búsqueda por `hash` también puede ir con
  filtro; la condición de fecha de `countTokens` se aplica sobre lo que devuelve el filtro.
- **S11** · (Corregido por la Respuesta RF-08 · P1, `issue.md:44`.) La anulación al crear una `invitacion` mira el correo y
  el `oid`: dos invitaciones al mismo correo desde empresas distintas siguen vigentes las dos, y la segunda que se acepte
  responde 409 en la ruta de RF-08 (RN-08). `verificacion`, `recuperacion` y `alta_operador` anulan por tipo y correo,
  aunque traigan otro `oid` (C18, `rA` y `rB`).
- **S12** · `POST auth/verify` se prueba con la cookie de Ana: vale tanto si RF-06 la deja pública como si exige sesión.
- **S13** · Si la reescritura de `01-spec-RF-08.md` también toma las invitaciones en la baja (Respuesta RF-25 · P2), es la
  misma llamada a `deleteOrgTokens` de C17: el constructor del bloque 4 deja una sola.
- **S14** · `countTokens` recibe `desde` como `Date` y cuenta `creado` ≥ `desde`; RF-07 lo llama con su hora móvil
  (`Date.now() − 1 h`) y decide el 3. Si la reescritura de `01-spec-RF-07.md` en paralelo nombra otra función o firma para
  contar, el constructor del bloque 4 deja una sola en `auth/tokens.ts` (sin abrir `tokens` desde `cuentas/`, C13) y C19
  se cumple con ella.
- **S15** · El 502 de `POST plataforma/operators` cuando el correo falla (Respuesta RF-14 · P2, `issue.md:46`) anula el
  token recién creado con `revokeTokens(store, { id })` (C15); no hace falta otra función.

## 7. Preguntas abiertas
Ninguna. Las cinco de la primera versión quedaron respondidas en `issue.md` §Respuestas (P4 por INT-1 · P7; P5 por
RF-09 · P5; P1, P2 y P3 aceptando el supuesto: S1, S9 y S8). La segunda ronda precisó P5 (RF-08 · P1 → C18, S11) y sumó
el conteo de RF-07 · P1 (C19, S14).

## 8. Fuera de la Spec
- Variable `CAPABASE_APP_URL` en `capabase_core/README.md` (lista de variables) y su valor por ambiente en Doppler: el
  diseño §15 la lista; la Spec solo la nombra.
- Qué base usa el enlace sin `CAPABASE_APP_URL` (desarrollo): ni la Spec ni el diseño lo dicen (S8).
- Índice de expresión sobre `hash` en Postgres: RF-02 solo pide los de `orgId` y `email`.
- La anulación al crear un enlace nuevo (Respuestas RF-09 · P5 y RF-08 · P1: por tipo y correo; la invitación, además por
  empresa), el 410 de un token inexistente y el conteo por hora que incluye los anulados y fallidos (Respuesta RF-07 · P1)
  son decisiones de `smorales-ia` en el issue, todavía sin línea en Spec §1.3 RF-07 / RF-09: conviene sumarlas a la Spec
  (no lo hace esta tarea).
