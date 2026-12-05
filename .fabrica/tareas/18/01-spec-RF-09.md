# Spec · tarea 18 · RF-09 Tokens de un solo uso (bloque 4 · verificación, recuperación e invitaciones)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-09`)

## 1. Objetivo
Un módulo común del núcleo crea, guarda (solo su SHA-256), lee y consume una sola vez los tokens de los enlaces de
verificación de correo, recuperación de contraseña, invitación y alta de operador, y arma sus enlaces con
`CAPABASE_APP_URL`. Un enlace vencido o ya usado responde 410 con un mensaje que ofrece pedir otro. Es la base sobre la
que RF-06, RF-07, RF-08 (este bloque) y RF-14 (bloque 6) construyen sus flujos. Solo núcleo: motor y pruebas.

## 2. Contexto (fuentes)
- Spec §1.3 · **RF-09** (línea 59 de la Spec, leída por el mapa: fila `| RF-09 |`, «Def.» 59 (§1.3); sin ⚠).
  Ojo: el texto fijo del mapa (`docs/brain/spec-mapa.md` líneas 41–42) atribuye «RF-09» a otro sentido (acceso del
  tasador); manda la fila 59 de la Spec (lo anotó la recepción, Dudas).
- Spec §1.3 · RF-06 (enlace de verificación de 24 h, `POST auth/verify { token }`), RF-07 (enlace de 1 h,
  `POST auth/reset { token, password }`), RF-08 (invitación de 7 días, `GET auth/invitation/:token`,
  `POST auth/invitation/:token/accept { name, password }`): vencimientos por tipo y rutas que consumen el token.
- Spec §1.5 · RF-14 (enlace de alta de operador): solo para trazar el NO.
- Spec §1.7 · RF-25 (P1 de su spec: el cuerpo de un correo de seguridad con el token) y RF-29 (eventos con token solo por correo).
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §3 línea 94 (colección `tokens` global y sus campos), §6 líneas 173–178 (módulo `auth/tokens.ts`, 32 bytes, solo
  SHA-256, `usado` dentro de un `update` atómico, vencimientos, rutas de los enlaces) y línea 183 («Token vencido o
  usado → mensaje claro y botón para pedir otro»), §15 línea 592 (`CAPABASE_APP_URL`, «sí, en producción»).
- Textos de los estados «vencido» de las pantallas de acceso: `capa_estructura_sass/04-prompts-v0.md` líneas 113, 117
  y 121–122 (fuente visual que Spec §1.9 RF-36 nombra como `v0/acceso`). De ahí salen los mensajes del 410 (S1, P1).
- Código actual (FA-48, medido): no existe `capabase_core/src/auth/tokens.ts` ni la colección `tokens` (Grep de
  `["']tokens["']` en `capabase_core` sin resultados); `Collection.update` ya serializa lectura-modificación-escritura
  (`store.ts:14`; `FOR UPDATE` en `postgres-store.ts:181`; cadena serial en `file-store.ts:72-83`); `HttpError(status,
  message, code?)` en `util/misc.ts:76` y el handler lo responde como `{ error, code }` con su status (`handler.ts:228`);
  `sha256()` hex en `util/misc.ts:13`; `randomPassword()` en `auth/auth.ts:54` (la contraseña temporal que RF-08 retira).
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (sin `idea_base/`).
- Skill `reglas-proyecto`: `src/auth/**` es riesgo alto; la prueba del núcleo va en `capabase_core/test/`; código en inglés.
- Issue #18, Notas: «Sin dependencias nuevas: node:crypto y fetch». Pedido sin adjuntos. Respuestas: la sección del issue está vacía.

## 3. Alcance
**SÍ**
- Módulo nuevo `capabase_core/src/auth/tokens.ts`, único lugar que abre la colección global `tokens`.
- `createToken(store, { tipo, email, uid?, oid?, rol?, invitadoPor? })`: genera 32 bytes con `randomBytes` en base64url
  (43 caracteres), inserta en `tokens` un registro `{ id, tipo, hash, email, …, expira, creado }` con `hash` = SHA-256
  del token y devuelve `{ token, record }`. El token en claro no se guarda en ningún campo del registro.
- `tipo` ∈ `verificacion` · `recuperacion` · `invitacion` · `alta_operador`, con vencimiento `expira` = `creado` +
  24 h · 1 h · 7 días · 24 h.
- `consumeToken(store, tipo, token)`: busca por el SHA-256 y, **dentro del `mutate` de un solo `update`**, comprueba que
  no esté usado ni vencido y lo marca `usado`; devuelve el registro. Dos consumos simultáneos del mismo token: solo uno
  sale bien.
- `readToken(store, tipo, token)`: la misma comprobación sin consumir (la usa `GET auth/invitation/:token`).
- Token vencido o usado → `HttpError` 410 con el mensaje de su tipo: «Este enlace venció o ya se usó. Pide un enlace
  nuevo.» (`verificacion`, `recuperacion`, `alta_operador`) o «Esta invitación venció o fue anulada. Pide a quien te
  invitó que la envíe de nuevo.» (`invitacion`) (S1).
- Un token de otro tipo o que no existe se rechaza sin marcar nada como usado.
- `tokenLink(tipo, token)`: `<CAPABASE_APP_URL sin "/" final>` + `/acceso/verificar?t=` · `/acceso/restablecer?t=` ·
  `/acceso/invitacion?t=` · `/plataforma/alta?t=` + token (S3).
- Las rutas de este bloque que reciben un token (`POST auth/verify`, `POST auth/reset`, `GET auth/invitation/:token`,
  `POST auth/invitation/:token/accept`) responden ese 410 con un token vencido o usado, sin efectos.

**NO**
- El camino que sale bien de cada flujo: marcar `correoVerificado`, reenviar con 1 cada 60 s y el 403 «Confirma tu correo
  para continuar» (RF-06), `POST auth/forgot` con su respuesta fija y su límite de 3 por hora, guardar la contraseña y
  cerrar las sesiones en `POST auth/reset` (RF-07), crear, listar, reenviar y anular invitaciones, aceptar una
  invitación, `POST team/:id/reset-link` y quitar `randomPassword` (RF-08): misma tanda, bloque 4, cada una con su
  `01-spec-RF-0x.md`. Esas rutas **usan** las funciones de este módulo; no abren `tokens` por su cuenta (C13).
- Emitir los correos `verificar_correo`, `recuperar_contrasena` e `invitacion` con el enlace (RF-29 y RF-30 · Spec §1.7,
  bloque 3 deja la emisión al bloque 4; la arman RF-06…RF-08 con `tokenLink`).
- Las rutas del alta de operador (`plataforma/auth/setup/:token`) y el enlace que se envía al arrancar (RF-14 · Spec
  §1.5, bloque 6 de esta tanda): ahí se usa `createToken`/`consumeToken` con `tipo: "alta_operador"` de este módulo.
- Borrar tokens vencidos (tarea `limpieza`, Spec §1.7 RF-28 → tanda B sin número · recepción «Pedidos hermanos»).
- Casos de `auth/verify…`, `auth/reset` y `auth/invitation…` en la matriz de aislamiento (RF-03 a): los agrega el
  `casos-<bloque>.ts` de las specs que crean esas rutas (RF-06…RF-08, bloque 4).
- Pantallas (estado «vencido», botón «Enviar un enlace nuevo»: Spec §1.9 RF-36 → tanda C sin número · recepción
  «Pedidos hermanos»), el SDK `capabase_core/src/client.ts`, `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md`.
- Cambiar `auth/auth.ts` (token de sesión: RF-04, bloque 2), `handler.ts` (ya responde `HttpError` con su status) o
  `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`).
- Dependencias nuevas (solo `node:crypto`), un índice nuevo para `hash` en Postgres, refactor de `capabase.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/auth/tokens.ts` | crear | `createToken`, `consumeToken`, `readToken`, `tokenLink`, vencimientos por tipo, los dos mensajes del 410 y el tipo del registro |
| `capabase_core/test/tokens.test.ts` | crear | pruebas de C1..C12 (C13 es un comando) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-09). Datos de prueba comunes: `MemoryStore` salvo donde se dice; hora fijada con
`vi.setSystemTime` en T = `2026-12-01T12:00:00.000Z`; M1 = «Este enlace venció o ya se usó. Pide un enlace nuevo.»;
M2 = «Esta invitación venció o fue anulada. Pide a quien te invitó que la envíe de nuevo.». Para las rutas: `Capabase`
con `MemoryStore`, `secret: "s"`, cuenta registrada «Estudio Prueba» con `ana@example.com` / `secreta123`, llamadas por
`createHandlers(app)` con `Request` estándar (como `capabase_core/test/api.test.ts`). Los tokens de las rutas se crean
con `createToken(app.store, …)`: la prueba no depende del correo.

- **C1** · Dado un `MemoryStore` vacío · Cuando se llama dos veces `createToken(store, { tipo: "verificacion", email: "ana@example.com" })`
  · Entonces cada `token` cumple `/^[A-Za-z0-9_-]{43}$/`, `Buffer.from(token, "base64url").length` = 32 y los dos tokens son distintos
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C1 · 32 bytes aleatorios en base64url»
- **C2** · Dado el `createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_a", rol: "editor", invitadoPor: "usr_a" })` a la hora T
  · Cuando se lee `store.collection("tokens").find()` · Entonces hay exactamente un registro con `tipo` = `"invitacion"`,
  `email` = `"nuevo@example.com"`, `oid` = `"org_a"`, `rol` = `"editor"`, `invitadoPor` = `"usr_a"`, `hash` =
  `createHash("sha256").update(token).digest("hex")`, `new Date(creado).getTime()` = T, sin `usado` verdadero; y
  `JSON.stringify` de la colección completa no contiene el `token`
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C2 · se guarda solo el SHA-256»
- **C3** · Dado un token de cada tipo creado a la hora T · Cuando se leen sus registros · Entonces `new Date(expira).getTime() - T` es
  `86400000` (`verificacion`), `3600000` (`recuperacion`), `604800000` (`invitacion`) y `86400000` (`alta_operador`)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C3 · vencimiento por tipo»
- **C4** · Dado, para cada tipo, dos tokens creados a la hora T · Cuando se llama `consumeToken(store, <tipo>, <primero>)` a T + duración − 1 minuto y
  `consumeToken(store, <tipo>, <segundo>)` a T + duración + 1 minuto · Entonces el primero resuelve con un registro de ese `tipo` y su `email`,
  y el segundo rechaza con `{ status: 410, message: M2 }` si el tipo es `invitacion` y `{ status: 410, message: M1 }` en los otros tres;
  y el registro del segundo sigue sin `usado` verdadero
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C4 · un token vencido responde 410»
- **C5** · Dado un token `recuperacion` creado a la hora T · Cuando se llama `consumeToken(store, "recuperacion", token)` dos veces seguidas a T + 1 minuto
  · Entonces la primera resuelve, el registro en `tokens` queda con `usado` verdadero, y la segunda rechaza con `{ status: 410, message: M1 }`
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C5 · un token usado responde 410»
- **C6** · Dado un token `verificacion` recién creado, en cada store: `MemoryStore`, `FileStore` (carpeta temporal) y `PostgresStore` (PGlite)
  · Cuando se lanzan a la vez dos `consumeToken(store, "verificacion", token)` y se espera con `Promise.allSettled`
  · Entonces exactamente uno queda `fulfilled` y el otro `rejected` con `status` 410, en los tres stores
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C6 · se consume una sola vez dentro de un update atómico»
- **C7** · Dado un token `verificacion` sin usar · Cuando se llama `consumeToken(store, "recuperacion", token)` y después `consumeToken(store, "verificacion", token)`
  · Entonces la primera rechaza con un `HttpError` (status ≥ 400) y la segunda resuelve: un token de otro tipo no se acepta ni se gasta
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C7 · un token de otro tipo no vale»
- **C8** · Dado un `tokens` con un token creado y una copia de `JSON.stringify(await store.collection("tokens").find())` · Cuando se llama
  `consumeToken(store, "verificacion", "A".repeat(43))` · Entonces rechaza con un `HttpError` (status ≥ 400) y el `JSON.stringify` de la colección es igual a la copia
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C8 · un token que no existe no cambia nada»
- **C9** · Dado un token `invitacion` creado a la hora T · Cuando se llama `readToken(store, "invitacion", token)` dos veces a T + 1 hora, luego
  `consumeToken(store, "invitacion", token)` y luego `readToken(store, "invitacion", token)` · Entonces las dos primeras lecturas resuelven con
  `email` y `rol` del registro y lo dejan sin `usado` verdadero, el consumo resuelve, y la última lectura rechaza con `{ status: 410, message: M2 }`;
  un `readToken` de otro token `invitacion` a T + 7 días + 1 minuto también rechaza con `{ status: 410, message: M2 }`
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C9 · leer sin consumir»
- **C10** · Dado `vi.stubEnv("CAPABASE_APP_URL", "https://app.example.com")` y el token `tok_prueba` · Cuando se llama `tokenLink` con cada tipo,
  y luego con `vi.stubEnv("CAPABASE_APP_URL", "https://app.example.com/")` · Entonces devuelve exactamente
  `https://app.example.com/acceso/verificar?t=tok_prueba` (`verificacion`), `https://app.example.com/acceso/restablecer?t=tok_prueba` (`recuperacion`),
  `https://app.example.com/acceso/invitacion?t=tok_prueba` (`invitacion`) y `https://app.example.com/plataforma/alta?t=tok_prueba` (`alta_operador`),
  igual con y sin la barra final
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C10 · enlaces con CAPABASE_APP_URL»
- **C11** · Dado la cuenta de Ana y un token `verificacion` de Ana (`email` y `uid` de Ana) ya consumido con `consumeToken(app.store, "verificacion", token)`,
  y un token `recuperacion` de Ana creado a la hora T · Cuando `POST auth/verify { token: <el de verificación> }` con la cookie de Ana, y
  `POST auth/reset { token: <el de recuperación>, password: "clave-nueva-1" }` sin cookie a T + 61 minutos · Entonces ambas responden 410 con
  cuerpo `error` = M1, y `POST auth/login { email: "ana@example.com", password: "secreta123" }` responde 200 (la contraseña no cambió)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C11 · verificar y restablecer con enlace vencido o usado»
- **C12** · Dado un token `invitacion` (`email: "nuevo@example.com"`, `oid` = empresa de Ana, `rol: "editor"`, `invitadoPor` = id de Ana) ya consumido
  con `consumeToken`, y otro igual creado a la hora T · Cuando `GET auth/invitation/<el consumido>` y, a T + 7 días + 1 minuto,
  `POST auth/invitation/<el otro>/accept { name: "Nuevo Prueba", password: "secreta456" }`, ambas sin cookie · Entonces las dos responden 410
  con cuerpo `error` = M2, y `app.store.collection("users").find()` no trae ningún usuario con `email` = `"nuevo@example.com"`
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C12 · invitación vencida o usada»
- **C13** · Dado el bloque 4 construido · Cuando se corre `grep -rlE "[\"']tokens[\"']" capabase_core/src` desde la raíz · Entonces la salida es
  exactamente la línea `capabase_core/src/auth/tokens.ts` (la colección se abre en un solo módulo; RF-06…RF-08 y luego RF-14 llaman a sus funciones)
  · **Verifica:** el comando, con salida de una sola línea (hoy la búsqueda equivalente con Grep sobre `capabase_core` no da resultados).
  No es vitest porque mide dónde vive el acceso, no un comportamiento.

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base una colección nueva `tokens` (un `insert` por enlace; un `update` que marca
  `usado`, irreversible: un token consumido no vuelve a valer). No borra ni modifica datos existentes. Guarda el correo
  del destinatario (dato personal) mientras el registro exista; su borrado es la tarea `limpieza` de la tanda B (Spec §1.7 RF-28).
- **Seguridad:** el token en claro solo sale en el valor de retorno y en el enlace (C2); el consumo es atómico (C6) y un
  token de otro tipo no abre otro flujo (C7: un enlace de verificación no restablece una contraseña). El token y el
  enlace no van a logs ni a avisos a Sentry (skill `stack-app` §Sentry; el log del correo `consola` lo cuida RF-26). Si
  el cuerpo de un correo de seguridad se guarda en `avisos` para reintentarlo, el token quedaría legible en la base:
  es la P1 de `01-spec-RF-25.md`, abierta (ver P4).
- **Nivel esperado: alto.** Lo sube `capabase_core/src/auth/tokens.ts` (`src/auth/**` en `riesgo.reglas_proyecto` de
  `factory.config.json` y en la skill `reglas-proyecto`). Ya es el máximo; nunca auto-merge.
- **S1** · Mensajes del 410: M2 es literal de `04-prompts-v0.md` líneas 121–122 (estado vencido de la invitación); M1 une
  el estado vencido de verificación («Este enlace venció o ya se usó», línea 113) con «Pedir un enlace nuevo» (línea 117)
  para cumplir «un mensaje que ofrece pedir otro» (RF-09) en el texto de la API. Ver P1.
- **S2** · Vencimientos: 24 h (RF-06), 1 h (RF-07), 7 días (RF-08); el alta de operador, 24 h, sale del diseño §6 línea 176 (RF-14 no lo fija).
- **S3** · Rutas de los enlaces (`/acceso/verificar`, `/acceso/restablecer`, `/acceso/invitacion`, `/plataforma/alta`, parámetro `t`): diseño §6 líneas 177–178.
- **S4** · Campos del registro (`id, tipo, hash, email, oid?, uid?, rol?, invitadoPor?, expira, usado?, creado`): diseño §3
  línea 94. `hash` en hexadecimal como `sha256()` de `util/misc.ts:13` (se reutiliza, FA-125). El formato de fecha
  (ISO o milisegundos) lo elige el constructor; los criterios lo leen con `new Date(...)`.
- **S5** · Nombres de funciones en inglés (`createToken`, `consumeToken`, `readToken`, `tokenLink`), como `signToken` y
  `verifyToken` de `auth/auth.ts` (skill `reglas-proyecto`: código en inglés); los valores de `tipo` y los campos son los
  del diseño §3 en español. Si el constructor ya los nombró de otro modo en RF-06…RF-08, los tests de C1..C12 siguen estos.
- **S6** · `tokens` es global (diseño §3), no una colección por empresa: la lista blanca de RF-03 (b) no la alcanza; C13 la acota a un módulo.
- **S7** · `POST auth/verify` se prueba con la cookie de Ana: vale tanto si RF-06 la deja pública como si exige sesión.
- **S8** · `CAPABASE_APP_URL` se lee de `process.env` cada vez que se arma un enlace (así C10 lo cambia con `vi.stubEnv`).

## 7. Preguntas abiertas
- P1 · ¿El texto del 410 de verificación, recuperación y alta de operador es «Este enlace venció o ya se usó. Pide un enlace nuevo.»?
  RF-09 pide «un mensaje que ofrece pedir otro» sin el literal; esta spec lo arma con los textos de `v0/acceso` (S1) ·
  **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-09 y `capa_estructura_sass/04-prompts-v0.md` líneas 113, 117 y 121–122;
  si `smorales-ia` quiere otro, una línea en la Spec con el literal.
- P2 · Un token que no existe o de otro tipo: ¿responde 410 con el mismo mensaje (no distingue «nunca existió» de «ya se usó») o
  404? Esta spec solo exige que se rechace sin efectos (C7, C8) · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-09
  (solo nombra «vencido o usado») y diseño §16 línea 618 («Enlaces filtrados»).
- P3 · Sin `CAPABASE_APP_URL` (desarrollo), ¿con qué base se arma el enlace? El diseño la pide «sí, en producción» y la Spec no
  dice qué pasa sin ella · **Bloquea:** no · **Se resuelve con:** diseño §15 línea 592 y Spec §1.1 RN-09 (el sistema funciona
  sin proveedor de correo).
- P4 · El token en claro dentro del cuerpo de un correo guardado en `avisos` para reintentarlo choca con «se guarda solo su
  SHA-256». Es la P1 de `01-spec-RF-25.md`, no se repite aquí · **Bloquea:** no (para RF-09) · **Se resuelve con:** Spec §1.3
  RF-09 y §1.7 RF-25.
- P5 · Pedir un enlace nuevo (reenviar verificación, invitación o recuperación), ¿anula los tokens anteriores del mismo correo y
  tipo? · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-06, RF-07 y RF-08 (no lo dicen); sin respuesta, los anteriores
  siguen valiendo hasta vencer.

## 8. Fuera de la Spec
- Variable `CAPABASE_APP_URL` en `capabase_core/README.md` (lista de variables) y su valor por ambiente en Doppler: el
  diseño §15 la lista; la Spec solo la nombra.
- Índice de expresión sobre `hash` en Postgres: RF-02 solo pide los de `orgId` y `email`.
- Qué pasa con el token sin `CAPABASE_APP_URL` (P3) y el status de un token inexistente (P2).
