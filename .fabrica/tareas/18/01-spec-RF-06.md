# Spec · tarea 18 · RF-06 · Verificación de correo (bloque 4 «verificación, recuperación e invitaciones»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-06`, bloque 4 de 8)

## 1. Objetivo
Crear una cuenta (`POST auth/register`) pasa a enviar a quien la crea un enlace para confirmar su correo, válido 24 h,
y la deja entrar igual. Mientras no confirme, la persona usa la prueba pero no puede invitar (403 «Confirma tu correo
para continuar»); puede confirmar con `POST auth/verify` y pedir otro enlace con `POST auth/verify/resend` (uno cada
60 s). Quien acepta una invitación queda confirmado. Solo núcleo (motor, API y pruebas): las pantallas son de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.3 · **RF-06** (fila del mapa: línea 56, sin ⚠). Es la fuente de todo el SÍ.
- Spec §1.3 · **RF-09** (tokens de un solo uso: 32 bytes base64url, solo su SHA-256 guardado, consumo atómico, 410 con
  un mensaje que ofrece pedir otro, enlaces con `CAPABASE_APP_URL`) · **RF-08** (`POST team` crea la invitación;
  `POST auth/invitation/:token/accept` «crea el usuario verificado»). Las dos son del mismo bloque 4 y se construyen junto
  con esta.
- Spec §1.3 · **RF-05** (mensaje del límite: «Demasiados intentos. Espera unos minutos y vuelve a intentar.»): ver S3.
- Spec §1.7 · **RF-25** (`avisos.emitir`), **RF-26** (`CapabaseConfig.correo`, doble inyectable: `01-spec-RF-26.md` C14),
  **RF-29** (`verificar_correo`: destinatario `usuario`, solo canal `correo`: `01-spec-RF-29.md` C2, C3), **RF-30** (texto
  de `verificar_correo`: asunto «Confirma tu correo», cuerpo «Hola {nombre}. Para confirmar tu correo en {producto}, usa
  este enlace: {enlace}. Vence en 24 horas.»). Bloque 3, anterior a este. `01-spec-RF-30.md` §3 NO (línea 53) deja a
  RF-06 emitir `verificar_correo`: está en el SÍ de abajo.
- Spec §1.1 · **RN-09** (sin proveedor de correo el sistema funciona igual) · **RN-06** (textos fijos sobrios) ·
  **RN-01** (un dato de otra empresa responde 404).
- Spec §1.2 · **RF-03** y `01-spec-RF-03.md` §3 (tabla `RUTAS` en `capabase_core/src/api/rutas.ts`; cada bloque agrega
  su `capabase_core/test/aislamiento/casos-<bloque>.ts`).
- Spec §1.6 · RF-19…RF-21, RF-24 (contratar y cambiar de plan, tanda B): solo para trazar el NO.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §3 (`users` + `correoVerificado: boolean`; colección `tokens`), §6 (línea 177: enlace `…/acceso/verificar?t=…`;
  línea 182: «Crear cuenta… deja entrar enseguida»), §14 (`POST auth/verify` pública; `POST auth/verify/resend` con sesión).
- Código medido (FA-48): nada de esto existe hoy (Grep de `correoVerificado`, `auth/verify` y «Confirma tu correo» en
  `capabase_core/`: 0 coincidencias). `register` → `createAccount` en `capabase_core/src/engine/capabase.ts:238-255`;
  `invite` en `:321-332`; `publicUser` copia todo salvo `passwordHash` (`:233-236`); `User` en
  `capabase_core/src/types.ts:469-478`; rutas de `auth` en `capabase_core/src/api/handler.ts:65-96`.
- ADR-002 (el cambio va en `capabase_core`) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86
  (datos inventados, nunca `idea_base/`).
- Issue #18, Notas: módulos nuevos en `capabase_core/src/cuentas/`; «capabase.ts delega en ellos y no crece»; «Correo y
  Brevo con fetch simulado»; sin dependencias nuevas.
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre la regla de tests co-ubicados de la
  skill `spec-factory`; se reporta); `src/engine/**`, `src/api/**` y `src/cuentas/**` son riesgo alto.
- Pedido: sin adjuntos. Respuestas: el issue trae la sección vacía.

## 3. Alcance
**SÍ**
- Cada usuario tiene el dato `correoVerificado` (booleano); `GET auth/me` lo devuelve en `user` (diseño §3 · S1).
- `POST auth/register` crea la cuenta con `correoVerificado: false`, responde como hoy (201 con la cookie de sesión: «deja
  entrar») y emite `verificar_correo` a quien crea la cuenta, con un enlace `CAPABASE_APP_URL` + `/acceso/verificar?t=<token>`
  que vence a las 24 h (RF-06 · RF-09 · RF-30 · S4).
- Un correo que no sale no hace fallar el registro (RN-09).
- Sin verificar, la persona usa la prueba: las rutas de hoy siguen respondiendo como antes (RF-06 «usa la prueba»).
- Sin verificar, `POST team` (invitar) responde 403 «Confirma tu correo para continuar» y no crea nada ni envía nada (RF-06).
- Una sola función del núcleo, exportada desde `capabase_core/src/cuentas/verificacion.ts`, `exigirCorreoVerificado(session)`,
  lanza ese 403 si la persona no está verificada; `invite` la usa y queda lista para que contratar un plan la use (RF-06).
- `POST auth/verify { token }` (pública, sin sesión): un token de verificación vigente marca `correoVerificado: true` a su
  dueño; vencido (más de 24 h) o ya usado responde 410 y no cambia nada; un token que no existe o un cuerpo sin token
  responde 4xx y no cambia nada (RF-06 · RF-09).
- `POST auth/verify/resend` (con sesión) emite otro `verificar_correo` a la persona de la sesión con un token nuevo de
  24 h; como mucho uno cada 60 s por persona; la llamada que llega antes responde 429 y no envía (RF-06 · S3).
- Una persona que acepta una invitación por `POST auth/invitation/:token/accept` (RF-08) queda con `correoVerificado: true`
  y puede invitar si es admin (RF-06 «quedan verificadas»).
- `RUTAS` (RF-03) suma `POST auth/verify` con `sesion: false` y `POST auth/verify/resend` con `sesion: true`; la ruta con
  sesión tiene su caso de la matriz de aislamiento en un archivo propio (RF-03 a).
- La lógica vive en `capabase_core/src/cuentas/verificacion.ts`; `capabase.ts` y `handler.ts` delegan (issue #18, Notas).
- Las pruebas existentes que invitan con un admin recién registrado lo dejan verificado antes de invitar, sin cambiar lo
  que afirman (`core.test.ts:345`, `privacidad.test.ts:74`, `:193`, `:260`, `:292`).

**NO**
- La mecánica común de tokens (generar 32 bytes, guardar solo el SHA-256, consumo atómico, el texto del 410, armar
  enlaces con `CAPABASE_APP_URL`): RF-09, mismo bloque 4 · Spec §1.3. RF-06 la usa con su tipo y su vencimiento de 24 h.
- El catálogo y el texto de `verificar_correo`, el registro en `avisos` y el adaptador de correo (RF-25, RF-26, RF-29,
  RF-30, bloque 3 · Spec §1.7). Aquí solo la llamada a `emitir`.
- Construir `POST team` con invitación por enlace, `GET auth/invitation/:token`, `POST auth/invitation/:token/accept`,
  `team/invitations/:id/resend`, `DELETE team/invitations/:id` y `team/:id/reset-link` (RF-08, mismo bloque 4 · Spec §1.3).
  Aquí solo: el 403 al crear la invitación sin verificar (C3) y el resultado `correoVerificado: true` tras aceptar (C12).
- Aplicar el 403 al contratar o cambiar de plan: `POST account/subscribe` y `POST account/change-plan` no existen en esta
  tanda (RF-19…RF-21, RF-24 · Spec §1.6, tanda B sin número · recepción «Pedidos hermanos»); usarán `exigirCorreoVerificado`.
- `POST auth/forgot` y `POST auth/reset` (RF-07, mismo bloque 4 · Spec §1.3).
- La franja «Confirma tu correo» con «Reenviar» y la pantalla `/acceso/verificar` (RF-36, RF-40 · Spec §1.9, tanda C sin
  número · recepción «Pedidos hermanos»).
- Borrar tokens vencidos (tarea `limpieza`, RF-28 · Spec §1.7, tanda B sin número).
- La pantalla de equipo de los nichos y `app/api/[...path]/route.ts` (skill `reglas-proyecto`); lo mínimo de la pantalla de
  equipo es de RF-08 (issue #18, Notas).
- Métodos del SDK (`capabase_core/src/client.ts`) y `capabase_core/docs/CONTRATO-UI.md` (ver §8); entradas de bitácora
  nuevas; cambios a la cuenta de demostración (`cfg.demo`, ver P6); dependencias nuevas; refactor vecino.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cuentas/verificacion.ts` | crear | enviar la verificación (token de 24 h por RF-09 y `avisos.emitir("verificar_correo", …)`), verificar, reenviar con el tope de 60 s, `exigirCorreoVerificado(session)` |
| `capabase_core/src/engine/capabase.ts` | modificar | `register` crea con `correoVerificado: false` y delega el envío; `invite` llama `exigirCorreoVerificado`; métodos de verificar y reenviar que delegan en `cuentas/verificacion.ts` |
| `capabase_core/src/api/handler.ts` | modificar | `POST auth/verify` (pública) y `POST auth/verify/resend` (con sesión) |
| `capabase_core/src/api/rutas.ts` | modificar | (lo crea RF-03 en el bloque 1) dos entradas: `POST auth/verify` `sesion: false`, `POST auth/verify/resend` `sesion: true` |
| `capabase_core/src/types.ts` | modificar | `User.correoVerificado?: boolean` |
| `capabase_core/test/verificacion.test.ts` | crear | pruebas de C1..C13 |
| `capabase_core/test/aislamiento/casos-verificacion.ts` | crear | caso de la matriz de RF-03 para `POST auth/verify/resend` (sesión de B, A queda igual) |
| `capabase_core/test/core.test.ts` | modificar | solo el caso «roles: un lector no puede crear trabajos» (línea 345): el admin queda verificado antes de invitar |
| `capabase_core/test/privacidad.test.ts` | modificar | solo `seedOrg` (líneas 72-78) y los casos de las líneas 193, 260 y 292: el admin queda verificado antes de invitar |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos de prueba comunes (inventados): `Capabase` con `MemoryStore`, `secret: "s"`, un pack de prueba con
`branding.productName: "Producto Prueba"` y una plantilla, y `correo:` un doble de `Correo.enviar` que guarda cada mensaje
`{ para, asunto, texto, html }` (inyección de `01-spec-RF-26.md` C14); `CAPABASE_APP_URL` = `https://app.prueba.test`
(`vi.stubEnv`); reloj fijo con `vi.setSystemTime` en T = `2026-12-01T12:00:00.000Z`. Llamadas por `createHandlers(app)` con
`Request` estándar. «Registrar a Carla» = `POST /api/auth/register { orgName: "Empresa Prueba", name: "Carla", email:
"carla@example.com", password: "secreta789" }` a la hora T; «token de un mensaje» = el valor del parámetro `t` del enlace
que trae su `texto` (`https://app.prueba.test/acceso/verificar?t=…` en la verificación).

- **C1** · Dado ningún usuario · Cuando se registra a Carla · Entonces responde 201 con cabecera `Set-Cookie`; el doble
  guardó exactamente 1 mensaje, con `para` = `carla@example.com`, `asunto` = «Confirma tu correo» y `texto` que contiene
  «Hola Carla. Para confirmar tu correo en Producto Prueba, usa este enlace: https://app.prueba.test/acceso/verificar?t=»
  y «Vence en 24 horas.»; y `GET /api/auth/me` con la cookie responde 200 con `user.correoVerificado` = `false`
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C1 · crear cuenta envía el enlace y deja entrar sin verificar»
- **C2** · Dado Carla registrada y sin verificar · Cuando con su cookie llama `POST /api/jobs { templateId: <id de la
  plantilla del pack>, name: "Trabajo Prueba" }` · Entonces responde 201 (usa la prueba)
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C2 · sin verificar se usa la prueba»
- **C3** · Dado Carla registrada y sin verificar · Cuando con su cookie llama `POST /api/team { email: "dario@example.com",
  role: "editor" }` · Entonces responde 403 con cuerpo `error` = «Confirma tu correo para continuar»; la colección `users`
  no tiene a `dario@example.com` y el doble no guardó ningún mensaje con `para` = `dario@example.com`
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C3 · sin verificar no se puede invitar»
- **C4** · Dado `exigirCorreoVerificado` importada de `capabase_core/src/cuentas/verificacion.ts` y tres sesiones cuyo
  `user` tiene `correoVerificado: false`, `correoVerificado: true` y no tiene el campo · Cuando se llama con cada una ·
  Entonces con la primera y la tercera lanza un `HttpError` con `status` 403 y mensaje «Confirma tu correo para continuar»,
  y con la segunda no lanza
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C4 · una sola regla para lo que exige correo verificado»
- **C5** · Dado Carla registrada y el token del mensaje de C1 · Cuando a T + 1 h se llama `POST /api/auth/verify { token }`
  sin cookie ni `Authorization` · Entonces responde 200; `GET /api/auth/me` con la cookie de Carla trae
  `user.correoVerificado` = `true`; y `POST /api/team { email: "dario@example.com", role: "editor" }` con esa cookie responde 201
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C5 · el enlace confirma el correo y habilita invitar»
- **C6** · Dado Carla y Beto (`beto@example.com`, «Empresa Prueba B») registrados a la hora T, cada uno con el token de su
  mensaje · Cuando a T + 24 h − 1 min se verifica con el token de Carla y a T + 24 h + 1 min con el de Beto · Entonces la
  primera responde 200 y la segunda 410; `GET /api/auth/me` con la cookie de Beto sigue con `user.correoVerificado` = `false`
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C6 · el enlace vence a las 24 horas»
- **C7** · Dado el estado final de C5 · Cuando se llama otra vez `POST /api/auth/verify` con el mismo token, después con
  `{ token: "no-existe" }` y después con `{}` · Entonces la primera responde 410 y las otras dos con un status entre 400 y
  499; ningún registro de `users` cambia (la colección es igual, `toEqual`, a la de antes de las tres llamadas)
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C7 · token usado, inexistente o ausente no verifica»
- **C8** · Dado Carla registrada a la hora T y sin verificar · Cuando a T + 61 s llama con su cookie
  `POST /api/auth/verify/resend` · Entonces responde 200; el doble guardó un 2.º mensaje a `carla@example.com` con
  `asunto` «Confirma tu correo» y un token distinto del de C1; y `POST /api/auth/verify` con ese token nuevo responde 200 y
  deja `user.correoVerificado` = `true`
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C8 · reenviar manda un enlace nuevo que sirve»
- **C9** · Dado Carla registrada a la hora T y sin verificar · Cuando con su cookie llama `POST /api/auth/verify/resend`
  a T + 61 s, a T + 91 s y a T + 122 s · Entonces la primera responde 200, la segunda 429 con cuerpo `error` = «Demasiados
  intentos. Espera unos minutos y vuelve a intentar.» y la tercera 200; el doble guardó 3 mensajes a `carla@example.com` en
  total (el del registro y los de la primera y la tercera llamada)
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C9 · reenviar como mucho una vez cada 60 segundos»
- **C10** · Dado ninguna cookie ni cabecera `Authorization` · Cuando se llama `POST /api/auth/verify/resend` · Entonces
  responde 401 con cuerpo `error` = «Tu sesión terminó. Vuelve a entrar.» y el doble no guarda ningún mensaje
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C10 · reenviar exige sesión»
- **C11** · Dado el doble de correo reemplazado por uno que lanza `Error("falla de prueba")` · Cuando se registra a Carla ·
  Entonces responde 201 con cabecera `Set-Cookie`, y `GET /api/auth/me` con la cookie responde 200 con
  `user.correoVerificado` = `false` (RN-09)
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C11 · un correo que falla no frena el registro»
- **C12** · Dado Carla verificada como en C5 · Cuando con su cookie llama `POST /api/team { email: "dario@example.com",
  role: "admin" }`, se toma el valor de `t` del enlace del mensaje que el doble guardó para `dario@example.com`, se llama
  `POST /api/auth/invitation/<ese valor>/accept { name: "Dario", password: "secreta456" }` (RF-08) y, con la cookie que
  abre, `GET /api/auth/me` y `POST /api/team { email: "elena@example.com", role: "lector" }` · Entonces `GET /api/auth/me`
  trae `user.correoVerificado` = `true` y el `POST /api/team` de Dario responde 201 (no 403)
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C12 · quien acepta una invitación queda verificado»
- **C13** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando la prueba la importa · Entonces tiene una entrada
  `{ metodo: "POST", patron: "auth/verify", sesion: false }` y una `{ metodo: "POST", patron: "auth/verify/resend",
  sesion: true }`
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C13 · las rutas de verificación están en la tabla»
- **C14** · Dado el cambio construido · Cuando corre `pnpm --filter @capabase/core exec vitest run aislamiento` desde la
  raíz · Entonces sale con código 0 (la ruta con sesión `POST auth/verify/resend` tiene su caso en
  `capabase_core/test/aislamiento/casos-verificacion.ts` y la comprobación de completitud de RF-03 no la marca)
  · **Verifica:** ese comando, código de salida 0 (ver P3)
- **C15** · Dado el cambio construido · Cuando se corre desde la raíz `git grep -n "Confirma tu correo para continuar" -- capabase_core/src`
  · Entonces imprime exactamente una línea y es de `capabase_core/src/cuentas/verificacion.ts` (la regla en un solo lugar;
  grep porque es una regla de forma del código; hoy no imprime nada: Grep sobre `capabase_core` sin coincidencias)
  · **Verifica:** ese comando, una sola línea con ese archivo
- **C16** · Dado el cambio construido · Cuando se corren desde la raíz `git grep -n "correoVerificado" -- capabase_core/src/api/handler.ts`
  y `git grep -c "correoVerificado" -- capabase_core/src/engine/capabase.ts` · Entonces el primero no imprime nada y el
  segundo no imprime nada o imprime `capabase_core/src/engine/capabase.ts:1` (a lo más el valor inicial al crear la cuenta):
  leer, marcar y exigir la verificación vive en `cuentas/verificacion.ts` y el motor y el handler delegan (issue #18,
  Notas; hoy ninguno imprime nada)
  · **Verifica:** esos dos comandos, con esas salidas
- **C17** · Dado el cambio construido · Cuando corre `pnpm --filter @capabase/core test` desde la raíz · Entonces sale con
  código 0, con `core.test.ts` y `privacidad.test.ts` en verde
  · **Verifica:** ese comando, código de salida 0

Camino de error y Regla D: el camino de error son el 403 de C3 y C4, el 410 y los 4xx de C6 y C7, el 429 de C9 y el 401
de C10, con sus mensajes. No hay pantalla en esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base el campo `correoVerificado` de `users` y registros de verificación en la
  colección de tokens de RF-09 (reversibles). Lo irreversible es un correo enviado: las pruebas usan solo el doble de
  `Correo.enviar`; en `dev`, sin `CORREO_PROVEEDOR`, el adaptador es `consola` (RF-26) y no envía nada. Sin escrituras al
  orquestador.
- **Riesgo operativo:** al desplegar, toda persona existente queda sin verificar (S2) y no puede invitar hasta confirmar;
  la pantalla `/acceso/verificar` llega con la tanda C, así que entre la tanda A y la C el enlace del correo no abre una
  pantalla de la app (ver P1). El PR debe decirlo.
- **Riesgo de seguridad:** el token viaja solo en el correo (`verificar_correo` va solo por correo: `01-spec-RF-29.md` C3)
  y se guarda solo su SHA-256 (RF-09); `POST auth/verify` es pública pero solo cambia el dato del dueño del token.
- **Nivel esperado: alto.** Toca `capabase_core/src/engine/capabase.ts`, `capabase_core/src/api/handler.ts`,
  `capabase_core/src/api/rutas.ts` y `capabase_core/src/cuentas/verificacion.ts` (`riesgo.reglas_proyecto` de
  `factory.config.json` y skill `reglas-proyecto`). Ya es el máximo; nunca auto-merge.
- **S1** · El campo se llama `correoVerificado` (diseño §3). `GET auth/me` lo devuelve porque `publicUser` copia todo salvo
  `passwordHash` (`capabase.ts:233-236`); la franja de la tanda C (RF-40) lo necesita.
- **S2** · Un usuario sin el campo (creado antes de este cambio, o por la cuenta de demostración) cuenta como sin verificar:
  es la letra de RF-06 («sin verificar»). Puede pedir el enlace con `POST auth/verify/resend`. Ver P1.
- **S3** · La llamada a `resend` antes de 60 s responde 429 con el mensaje de límite que ya existe (RF-05) y no envía: RF-06
  fija «1 cada 60 s» pero no la respuesta. Ver P2.
- **S4** · Ruta del enlace: `/acceso/verificar?t=<token>` (diseño §6 línea 177; Spec RF-35 monta `/acceso/*`).
  `01-spec-RF-30.md` P1 deja la ruta a la RF que emite.
- **S5** · `POST auth/verify` es pública (el enlace puede abrirse en otro navegador) y `resend` va con sesión (diseño §14).
  Ambas responden 200 con `{ ok: true }`, como las demás acciones de `handler.ts`; `verify` no abre sesión.
- **S6** · El 410 lo responde la mecánica de RF-09 con su mensaje; esta spec fija solo el status. Un token de otro tipo
  (recuperación, invitación) no verifica el correo.
- **S7** · La clave de idempotencia de cada `verificar_correo` lleva un `periodo` propio de cada envío (p. ej. el id del
  token): así un reenvío no queda suprimido por RF-25 (`01-spec-RF-25.md` S4).
- **S8** · El tope de 60 s es por persona. Si el correo del registro cuenta para el tope no lo fija la Spec; ningún
  criterio depende de eso (C9 parte en T + 61 s).
- **S9** · Reenviar no anula el enlace anterior: nada en la Spec lo pide; sigue valiendo hasta usarse o vencer.

## 7. Preguntas abiertas
- P1 · ¿Las personas que ya existen al desplegar quedan sin verificar (S2: no pueden invitar hasta confirmar con un enlace
  nuevo) o se consideran verificadas? · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-06 (una línea sobre cuentas
  existentes).
- P2 · ¿Qué responde `POST auth/verify/resend` antes de los 60 s? Esta spec usa 429 con «Demasiados intentos. Espera unos
  minutos y vuelve a intentar.» (S3) · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-06.
- P3 · `01-spec-RF-03.md` C1 exige que las rutas `sesion: false` de `RUTAS` sean «exactamente» las 5 de hoy; RF-06 agrega
  `POST auth/verify` pública (y RF-07 y RF-08 agregan otras), así que esa prueba del bloque 1, que no se toca después
  (referencia §Tanda), fallará en este bloque · **Bloquea:** no (para escribir la spec; sí para el gate del bloque 4 si
  no se resuelve) · **Se resuelve con:** `01-spec-RF-03.md` C1 (que acepte las rutas públicas que agregan los bloques) o
  INT-1; Spec §1.2 RF-03 (a) solo pide la lista de rutas con sesión.
- P4 · `01-spec-RF-30.md` C11 espera que `grep -rln -e "Confirma tu correo" … capabase_core/src` imprima solo
  `capabase_core/src/avisos/textos.ts`; el 403 literal de RF-06 («Confirma tu correo para continuar») vive en
  `capabase_core/src/cuentas/verificacion.ts` (C15) y también coincide · **Bloquea:** no · **Se resuelve con:**
  `01-spec-RF-30.md` C11 (un patrón que no tome el 403, p. ej. el cuerpo completo de `verificar_correo`); Spec §1.3 RF-06.
- P5 · Las pruebas de bloques anteriores que crean un segundo miembro con `POST team` desde un admin recién registrado
  (la matriz de `01-spec-RF-03.md` C6 y C8, si así siembra) recibirán 403 desde este bloque · **Bloquea:** no · **Se
  resuelve con:** `01-spec-RF-03.md` (sembrar con inserción directa, como `01-spec-RF-04.md` S8) o INT-1.
- P6 · La cuenta de demostración (`cfg.demo`, `capausuario_nicho_*/lib/capabase.ts`) nace sin verificar y no puede invitar
  en desarrollo; esta spec no la cambia · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-06.
- P7 · ¿Reenviar una invitación (`POST team/invitations/:id/resend`, RF-08) también exige correo verificado? Esta spec pone
  el 403 solo al crear la invitación (`POST team`) · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-06 y RF-08.
- P8 · ¿Qué responde `resend` si la persona ya está verificada? La Spec no lo dice; ningún criterio lo fija · **Bloquea:**
  no · **Se resuelve con:** Spec §1.3 RF-06.

## 8. Fuera de la Spec
- Métodos del SDK (`capabase_core/src/client.ts`) para `auth/verify` y `auth/verify/resend` y su entrada en
  `capabase_core/docs/CONTRATO-UI.md`: los pide el diseño §14, no la Spec; el issue acota la tanda a «API, motor y pruebas».
- Una entrada de bitácora «correo verificado»: ni la Spec ni el diseño la piden.
