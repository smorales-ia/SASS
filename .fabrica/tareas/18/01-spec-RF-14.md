BLOQUEADO: decisión de producto — ¿Qué asunto y cuerpo lleva el correo con el enlace de alta de operador (RF-14 lo pide y la tabla de RF-30 no lo trae), qué mensaje responde un código TOTP errado y qué responde una IP fuera de CAPABASE_OPERADOR_IPS?

# Spec · tarea 18 · RF-14 Operadores y acceso (bloque 6 · operadores y acceso)

Estado: BLOQUEADO (ver primera línea). En la tanda esto no frena a las demás RF; el bloque 6 espera la respuesta.

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-14`)

## Por qué se bloquea
RF-14 exige que «al arrancar se envía un enlace de alta» y que «un operador puede invitar» a otro (Spec §1.5 RF-14), pero
la tabla «Textos de avisos» de Spec §1.7 RF-30 no tiene un evento para ese correo (filas `bienvenida` … `operador_pago_manual`,
líneas 106–121 de la Spec) y RN-06 exige textos fijos. El diseño de apoyo tampoco trae el texto (`capa_estructura_sass/01-diseno-construccion.md`
§8.2, §10, §14; `04-prompts-v0.md` §7). Lo mismo con dos respuestas de la API: el código de segundo factor errado y la IP no
permitida (Spec RF-14 y diseño §8.2 solo dicen «código ya usado rechazado» y «solo esas IP»). Inventarlos sería un requisito
sin cita (skill `spec-factory` §Bloquear).

## Propuesta para responder (texto para la Spec, §1.7 tabla RF-30 y §1.5 RF-14)
- **Correo `alta_operador`** · a quién: el correo invitado · Asunto: «Tu acceso a la consola de {producto}» · Cuerpo: «Te dieron
  acceso a la consola de {producto}. Crea tu contraseña y configura tu app de autenticación en {enlace}. Vence en 24 horas.»
  (24 h: diseño §6 línea 176 y `01-spec-RF-09.md` S2). Sirve igual para el primer operador y para una invitación.
- **Código errado** (alta, segundo paso de entrada o código de respaldo usado): 401 (400 en el alta) «El código no es válido.
  Revisa tu app de autenticación y vuelve a intentar.»
- **IP fuera de `CAPABASE_OPERADOR_IPS`**: 404 «Ruta no encontrada» en toda ruta `plataforma/…` (no revela que la consola existe;
  es el literal actual de `handler.ts:226`).

Con un «sí» o con los textos que prefiera `smorales-ia` en «Respuestas» del issue, esta spec se reescribe con ellos (DF-047) y
pasa a LISTA. Lo de abajo es el borrador medido para esa vuelta: M3, M4 y el correo quedan como marcadores.

## 1. Objetivo
Nace el operador de la plataforma: una persona del equipo que vende el SaaS, separada de los usuarios de las empresas, que
se da de alta con un enlace, inscribe un segundo factor TOTP obligatorio, entra en dos pasos por `plataforma/…` con su propia
cookie de 8 h y puede invitar y desactivar a otros operadores. Es la base de acceso de la consola (RF-15…RF-17, bloque 7).
Solo núcleo: motor, API y pruebas.

## 2. Contexto (fuentes)
- Spec §1.5 · **RF-14** (fila 74 de la Spec, leída por el mapa: `| RF-14 |` «Def.» 74 (§1.5); sin ⚠).
- Spec §1.1 · RN-06 (textos fijos, sin exclamaciones ni proveedores de IA) · RN-09 (sin proveedor de correo, el sistema funciona igual).
- Spec §1.3 · RF-09 (tokens de un solo uso, incluye «alta de operador») · RF-05 (límite de intentos y su mensaje) · RF-04
  (sesiones de usuario: lo que el operador NO usa) · Spec §1.5 · RF-16 (lista `GET/POST plataforma/operators`, `DELETE plataforma/operators/:id`).
- Spec §1.7 · RF-26 (`Correo.enviar`, proveedor `consola` que no muestra el token) · RF-30 (tabla de textos: sin fila para el alta).
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §3 línea 100 (campos de `operadores`), §5 líneas 158 y 164–165 (8 h, cookie `capabase_op_<pack>` `sameSite=strict`),
  §6 líneas 176–178 (alta 24 h, enlace `/plataforma/alta?t=`), §8.1–§8.2 líneas 242–255 (quién es, alta, TOTP, límite de
  intentos propio, IP), §14 líneas 568–581 (rutas con sesión de operador), §15 líneas 593–594 (variables), §16 líneas 617–621.
- `capa_estructura_sass/04-prompts-v0.md` §7 líneas 251–256 y 276 (entrar en dos pasos con «Usar un código de respaldo»; alta con
  QR, clave en texto, 8 códigos de respaldo; lista de operadores con «Invitar» y «Desactivar», «tu fila sin acciones»).
- Specs hermanas de esta tanda: `01-spec-RF-09.md` (`createToken`, `readToken`, `consumeToken`, `tokenLink` con
  `tipo: "alta_operador"`; su NO deja aquí `plataforma/auth/setup/:token` y el enlace de arranque) · `01-spec-RF-05.md` (su NO deja
  aquí el «límite de intentos propio de los operadores»; módulo `capabase_core/src/auth/intentos.ts`) · `01-spec-RF-04.md` (su NO
  deja aquí la sesión de operador de 8 h y su cookie `sameSite=strict`) · `01-spec-RF-26.md` (`app.correo`, `CapabaseConfig.correo`)
  · `01-spec-RF-03.md` (tabla `RUTAS` en `capabase_core/src/api/rutas.ts`).
- Código actual medido (FA-48): no hay nada de operadores (Grep de `plataforma`, `CAPABASE_OPERADOR` y de
  `collection(...)("operadores")` en `capabase_core` sin resultados). El secreto del motor sale de `cfg.secret ?? SESSION_SECRET ??
  .data/secret.key` (`capabase.ts:166`); cookie de usuario `cb_session_<pack>` con `SameSite=Lax` (`handler.ts:31-34`,
  `index.ts:13`); IP del primer valor de `x-forwarded-for` (`handler.ts:60`); protección de origen en mutaciones con cookie
  (`handler.ts:85-89`); `signToken`/`verifyToken`/`hashPassword`/`verifyPassword` en `auth/auth.ts`; literales reutilizables en
  `capabase.ts:245-246, 273, 325, 359` y `handler.ts:83, 88, 226`.
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · RO-26 · RO-86. Skill `reglas-proyecto` (`src/auth/**`,
  `src/api/**`, `src/engine/**` riesgo alto; prueba del núcleo en `capabase_core/test/`; código en inglés) · skill `stack-app`
  §Doppler (nunca imprimir un secreto). Issue #18, Notas: «Sin dependencias nuevas: node:crypto y fetch» · «El TOTP se prueba
  con los vectores del RFC 6238» · «Solo backend». Sin adjuntos. Respuestas: la sección del issue está vacía.

## 3. Alcance
**SÍ**
- TOTP (RFC 6238): SHA-1, 6 dígitos, paso de 30 s, ventana ±1 paso; se rechaza un código de un paso igual o anterior al último
  aceptado (`totpUltimoPaso`); secreto de 20 bytes aleatorios mostrado en base32.
- El secreto TOTP se guarda cifrado con AES-256-GCM, con llave de 32 bytes derivada por HKDF (SHA-256) del secreto de sesión del
  motor (`SESSION_SECRET`); `node:crypto`, sin dependencias.
- Colección `operadores` (plataforma), abierta en un solo módulo; ningún operador es un `users` ni entra por `auth/login`.
- Arranque: si `operadores` no tiene ninguno y existe `CAPABASE_OPERADOR_EMAIL`, se crea un token `alta_operador` (RF-09) y se
  envía el enlace por `app.correo` (RF-26) con el texto que fije la respuesta; con el proveedor `consola`, el enlace sale **una
  vez** en el log en una línea. Mientras haya un token de alta vigente sin usar para ese correo, un nuevo arranque no crea otro ni
  repite el log.
- `GET plataforma/auth/setup/:token`: datos para inscribir el TOTP (`email`, `secret` en base32, `otpauth`); repetirlo devuelve el
  mismo secreto; no consume el token.
- `POST plataforma/auth/setup/:token { name, password, code }`: con un código válido del secreto inscrito y contraseña de 8 o más,
  consume el token, crea el operador activo y responde los 8 códigos de respaldo (de un solo uso, guardados solo con hash). Un
  código errado o una contraseña corta no consumen el token.
- Entrar en dos pasos: `POST plataforma/auth/login { email, password }` → `{ challenge }` sin cookie;
  `POST plataforma/auth/totp { challenge, code }` (código TOTP o de respaldo) → cookie `capabase_op_<pack>` (`HttpOnly`,
  `SameSite=Strict`, `Path=/`, `Max-Age=28800`, `Secure` en producción) con una sesión de 8 h. `POST plataforma/auth/logout` la borra.
- Límite de intentos propio: los fallos de los dos pasos cuentan en `intentos` (módulo de RF-05) con una clave distinta de la de
  los usuarios; 8 fallos en 15 minutos bloquean 15 minutos con el 429 de RF-05.
- Con `CAPABASE_OPERADOR_IPS` (lista separada por comas), toda ruta `plataforma/…` desde otra IP responde M4.
- Con sesión de operador: `GET plataforma/operators` (lista sin datos sensibles), `POST plataforma/operators { email }` (invita:
  token `alta_operador` y correo con el enlace, mismo alta), `DELETE plataforma/operators/:id` (desactiva: `activo: false`, su
  sesión deja de valer al tiro; no se borra el registro).
- Las 8 rutas entran a `RUTAS` (`capabase_core/src/api/rutas.ts`, de RF-03) con `sesion: false` (no usan la sesión de usuario).
- La lógica vive en `capabase_core/src/plataforma/`; `capabase.ts` solo llama al arranque y `handler.ts` delega.

**NO**
- El resto de la consola: `plataforma/summary`, `orgs…`, `plans…`, `payments…`, `notifications…`, `audit` y entrar como soporte
  (→ #18 RF-15, RF-16, RF-17 · Spec §1.5 · `issue.md:14`, bloque 7; sin spec aún). Ver S1 por las tres rutas de `operators`.
- Bitácora de plataforma (`bitacora_plataforma`) y motivo obligatorio: RN-04 es para acciones sobre una empresa (→ #18 RF-16 ·
  Spec §1.5 · `issue.md:14`).
- Crear, leer o consumir tokens por fuera de `capabase_core/src/auth/tokens.ts` (RF-09, bloque 4): aquí solo se llaman sus funciones.
- Pantallas `/plataforma/**` (entrar, alta con QR, operadores) (Spec §1.9 RF-41 → tanda C sin número · recepción «Pedidos
  hermanos»); el SVG del QR (sin dependencias, el núcleo solo entrega `otpauth`).
- Sesiones de usuario, su cookie y `auth/sessions…` (RF-04); el límite de intentos de `auth/login` (RF-05); el adaptador de correo
  (RF-26); el catálogo de avisos (RF-29): no se cambian.
- Segundo factor para usuarios de las empresas (diseño §6 línea 190, fuera de la v1).
- El SDK `capabase_core/src/client.ts`, `capabase_core/docs/CONTRATO-UI.md`, `capabase_core/README.md`,
  `capausuario_nicho_*/app/api/[...path]/route.ts`, dependencias nuevas, refactor de `capabase.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/totp.ts` | crear | `totp`, `verifyTotp`, `base32Encode`, `base32Decode`, `encryptSecret`, `decryptSecret` (HKDF + AES-256-GCM) |
| `capabase_core/src/plataforma/operadores.ts` | crear | colección `operadores`; arranque; alta (setup); entrar en dos pasos; sesión de 8 h; IP; intentos; invitar, listar y desactivar |
| `capabase_core/src/api/handler.ts` | modificar | rutas `plataforma/auth/…` y `plataforma/operators…` con la cookie del operador; delega en `plataforma/operadores.ts` |
| `capabase_core/src/api/rutas.ts` | modificar | (lo crea RF-03, bloque 1) las 8 rutas con `sesion: false` |
| `capabase_core/src/engine/capabase.ts` | modificar | `init()` llama al arranque de operadores; nada más |
| `capabase_core/test/totp.test.ts` | crear | pruebas de C1..C3 |
| `capabase_core/test/operadores.test.ts` | crear | pruebas de C4..C20 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-14). Datos comunes: `Capabase` con `MemoryStore`, `secret: "s"` y `correo` = doble
`{ proveedor: "brevo", enviar: vi.fn().mockResolvedValue(undefined) }` (salvo C6); `vi.stubEnv("CAPABASE_APP_URL",
"https://app.example.com")` y `vi.stubEnv("CAPABASE_OPERADOR_EMAIL", "op@example.com")`; hora fijada en T =
`2026-12-01T12:00:00.000Z`; llamadas por `createHandlers(app)` con `Request` estándar y `x-forwarded-for: 203.0.113.7`.
«Alta de Op» = `GET` y `POST plataforma/auth/setup/<token>` con `{ name: "Operador Prueba", password: "clave-op-123",
code: totp(base32Decode(secret), ahora) }`; el token se crea con `createToken(app.store, { tipo: "alta_operador", email })`.
«Entrar como Op» = `POST plataforma/auth/login { email: "op@example.com", password: "clave-op-123" }` y `POST plataforma/auth/totp
{ challenge, code }`. M1 = «Este enlace venció o ya se usó. Pide un enlace nuevo.» (RF-09); M2 = «El correo o la contraseña no
coinciden»; M3 = mensaje del código errado y M4 = respuesta de IP no permitida, **según la respuesta** al bloqueo; M5 = «Tu sesión
terminó. Vuelve a entrar.»; M6 = «Demasiados intentos. Espera unos minutos y vuelve a intentar.».

- **C1** · Dado el secreto `Buffer.from("12345678901234567890")` (vector del RFC 6238, SHA-1) · Cuando se llama `totp(secreto, s)`
  con s = 59, 1111111109, 1111111111, 1234567890, 2000000000 y 20000000000, y `base32Encode(secreto)` · Entonces devuelve
  `"287082"`, `"081804"`, `"050471"`, `"005924"`, `"279037"` y `"353130"` (los 6 últimos dígitos de los vectores de 8), y
  `"GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ"`; `base32Decode` de ese texto vuelve al mismo `Buffer`
  · **Verifica:** `capabase_core/test/totp.test.ts` › «C1 · vectores del RFC 6238»
- **C2** · Dado el secreto de C1 y s = 1111111111 (paso P = 37037037) · Cuando se llama `verifyTotp(secreto, <código>, s)` con los
  códigos de los pasos P−2, P−1, P, P+1 y P+2, y luego `verifyTotp(secreto, <código>, s, P)` con los de P−1, P y P+1 · Entonces la
  primera tanda acepta P−1, P y P+1 (devuelve ese paso) y rechaza P−2 y P+2 (devuelve `null`); la segunda rechaza P−1 y P (código ya
  usado) y acepta P+1
  · **Verifica:** `capabase_core/test/totp.test.ts` › «C2 · ventana ±1 y código ya usado»
- **C3** · Dado un secreto de 20 bytes `randomBytes(20)` · Cuando se cifra dos veces con `encryptSecret(secreto, "s")` y se descifra
  · Entonces `decryptSecret(c, "s")` devuelve el mismo `Buffer`; los dos cifrados son distintos; ninguno contiene el hex, el base64 ni
  el base32 del secreto; `decryptSecret(c, "otra")` lanza; y `grep -ciE "aes-256-gcm|hkdf" capabase_core/src/plataforma/totp.ts`
  imprime 2 o más
  · **Verifica:** `capabase_core/test/totp.test.ts` › «C3 · secreto cifrado con AES-256-GCM y HKDF» (el grep, en la misma prueba con `fs`)
- **C4** · Dado `operadores` vacío · Cuando `await app.whenReady()` · Entonces el doble `enviar` recibió una sola llamada con
  `para` = `"op@example.com"`, el asunto y el cuerpo de la respuesta, y `texto` que contiene `https://app.example.com/plataforma/alta?t=`;
  `tokens` tiene un registro `tipo: "alta_operador"`, `email: "op@example.com"`
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C4 · al arrancar se envía el enlace de alta»
- **C5** · Dado el arranque de C4 · Cuando se crea a T + 1 hora un segundo `Capabase` sobre el mismo store y otro doble, y luego otro
  `Capabase` con un operador ya dado de alta · Entonces ninguno llama a `enviar` ni agrega registros a `tokens`; y sin
  `CAPABASE_OPERADOR_EMAIL` (`vi.stubEnv(…, "")`) y `operadores` vacío tampoco
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C5 · el enlace de alta se manda una sola vez»
- **C6** · Dado `correo` = `{ proveedor: "consola", enviar: vi.fn() }`, `operadores` vacío y `vi.spyOn(console, "log")` ·
  Cuando arranca y luego arranca un segundo `Capabase` sobre el mismo store · Entonces entre los dos hay exactamente una línea de
  log que contiene `https://app.example.com/plataforma/alta?t=` seguida del token
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C6 · sin correo el enlace sale una vez en el log»
- **C7** · Dado un token `alta_operador` de `op@example.com` · Cuando `GET plataforma/auth/setup/<token>` dos veces · Entonces ambas
  responden 200 con el mismo `secret` (`/^[A-Z2-7]{32}$/`, 20 bytes al decodificar), `email` = `"op@example.com"` y `otpauth` que
  empieza con `otpauth://totp/` y contiene `secret=<secret>`, `algorithm=SHA1`, `digits=6` y `period=30`; el token sigue sin usar
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C7 · datos para inscribir el TOTP»
- **C8** · Dado el `secret` de C7 · Cuando `POST plataforma/auth/setup/<token>` con Alta de Op · Entonces responde 200 con
  `backupCodes`: 8 textos distintos; `operadores` tiene un registro con `email` = `"op@example.com"`, `nombre` = `"Operador Prueba"`
  y `activo: true`, y su `JSON.stringify` no contiene `clave-op-123`, el `secret` ni ningún código de respaldo; `users` no tiene
  `op@example.com`; un segundo `POST` igual responde 410 con `error` = M1
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C8 · alta del operador»
- **C9** · Dado el token y el `secret` de C7 · Cuando `POST plataforma/auth/setup/<token>` con `code: "000000"` (distinto del vigente)
  y luego con `password: "corta"` y el código bueno · Entonces responden 400 con `error` = M3 y 400 «La contraseña debe tener al menos
  8 caracteres»; `operadores` sigue vacía y un `POST` siguiente con Alta de Op responde 200
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C9 · código o contraseña errados no gastan el enlace»
- **C10** · Dado Op dado de alta · Cuando `POST plataforma/auth/login` con la contraseña buena, con `password: "mala"` y con
  `email: "nadie@example.com"` · Entonces la primera responde 200 con `challenge` (texto) y sin `set-cookie`; las otras dos, 401
  con `error` = M2
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C10 · primer paso: correo y contraseña»
- **C11** · Dado un `challenge` de C10 a la hora T + 2 minutos · Cuando `POST plataforma/auth/totp` con el código del paso actual ·
  Entonces responde 200 con `set-cookie` que empieza con `capabase_op_<pack.id>=` y contiene `HttpOnly`, `SameSite=Strict`, `Path=/`
  y `Max-Age=28800`; con esa cookie `GET plataforma/operators` responde 200; un segundo login con un `challenge` nuevo y el **mismo**
  código responde 401 con `error` = M3 y sin `set-cookie`
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C11 · segundo paso con TOTP y cookie estricta»
- **C12** · Dado Op con sus 8 `backupCodes` · Cuando entra con `code` = el primer código de respaldo y después intenta otra vez con
  ese mismo código y un `challenge` nuevo · Entonces el primero responde 200 con la cookie y el segundo 401 con `error` = M3
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C12 · código de respaldo de un solo uso»
- **C13** · Dado Op que entró a la hora T · Cuando `GET plataforma/operators` con su cookie a T + 7 h 59 min y a T + 8 h 1 min ·
  Entonces la primera responde 200 y la segunda 401 con `error` = M5
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C13 · la sesión del operador dura 8 horas»
- **C14** · Dado Op con su cookie y una cuenta de usuario «Estudio Prueba» (`ana@example.com` / `secreta123`) con su cookie ·
  Cuando `GET auth/me` con la cookie de Op (como `cb_session_<pack>` y como `Authorization: Bearer`), `GET plataforma/operators` con
  la cookie de Ana (como `capabase_op_<pack>`) y `POST auth/login { email: "op@example.com", password: "clave-op-123" }` · Entonces
  las dos primeras responden 401 con `error` = M5 y la tercera 401 con `error` = M2
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C14 · operadores y usuarios no se cruzan»
- **C15** · Dado Op y un usuario de empresa con el mismo correo `op@example.com` / `secreta123` insertado en `users` · Cuando hay 8
  `POST plataforma/auth/login` con `password: "mala"` y luego uno con la contraseña buena; y, aparte, con el contador limpio, 8
  `POST plataforma/auth/totp` con `challenge` válidos y `code: "000000"` y luego uno con el código bueno · Entonces el 9.º de cada
  serie responde 429 con `error` = M6 y sin `set-cookie`; y `POST auth/login { email: "op@example.com", password: "secreta123" }` desde
  la misma IP responde 200 (el límite es propio)
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C15 · límite de intentos propio del operador»
- **C16** · Dado `vi.stubEnv("CAPABASE_OPERADOR_IPS", "203.0.113.7, 198.51.100.9")` y Op con su cookie · Cuando
  `POST plataforma/auth/login` y `GET plataforma/operators` (con la cookie) desde `x-forwarded-for: 192.0.2.1`, y los mismos desde
  `198.51.100.9` · Entonces las de `192.0.2.1` responden M4 y no tocan `intentos`; las de `198.51.100.9` responden 200; sin la
  variable, desde `192.0.2.1` responden 200
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C16 · solo desde las IP permitidas»
- **C17** · Dado Op con su cookie · Cuando `POST plataforma/operators { email: "otro@example.com" }`, luego
  `{ email: "no-es-correo" }` y `{ email: "op@example.com" }` · Entonces la primera responde 201, `tokens` tiene un `alta_operador`
  de `otro@example.com` y `enviar` recibió una llamada con `para` = `"otro@example.com"` y `texto` con
  `https://app.example.com/plataforma/alta?t=`; un Alta con ese token crea el segundo operador; la segunda responde 400 «Revisa el
  correo: no parece válido» y la tercera 409 «Ya existe una cuenta con ese correo», sin token ni envío nuevos
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C17 · un operador invita a otro»
- **C18** · Dado Op y Otro dados de alta · Cuando `GET plataforma/operators` con la cookie de Op · Entonces responde 200 con 2 ítems,
  cada uno con exactamente las claves `activo`, `creado`, `email`, `id`, `nombre`
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C18 · lista de operadores sin datos sensibles»
- **C19** · Dado Op y Otro, cada uno con su cookie · Cuando Op llama `DELETE plataforma/operators/<id de Otro>`,
  `DELETE plataforma/operators/<id de Op>` y `DELETE plataforma/operators/opr_no_existe` · Entonces la primera responde 200 y después
  `GET plataforma/operators` con la cookie de Otro responde 401 con `error` = M5, el login de Otro responde 401 con `error` = M2 y
  su registro sigue en `operadores` con `activo: false`; la segunda responde 400 «No puedes quitarte a ti mismo» y la tercera 404
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C19 · desactivar a otro operador»
- **C20** · Dado ninguna cookie de operador · Cuando `GET plataforma/operators`, `POST plataforma/operators { email: "x@example.com" }`
  y `DELETE plataforma/operators/opr_x` · Entonces las tres responden 401 con `error` = M5; y con la cookie de Op, `POST
  plataforma/operators` con cabecera `origin: https://otro.example.net` responde 403 «Origen no permitido»; `POST plataforma/auth/logout`
  responde 200 con `set-cookie` que contiene `capabase_op_` y `Max-Age=0`
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C20 · rutas del operador exigen su sesión»
- **C21** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando la prueba la importa · Entonces trae, con `sesion: false`,
  `GET plataforma/auth/setup/:token`, `POST plataforma/auth/setup/:token`, `POST plataforma/auth/login`, `POST plataforma/auth/totp`,
  `POST plataforma/auth/logout`, `GET plataforma/operators`, `POST plataforma/operators` y `DELETE plataforma/operators/:id`
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C21 · las rutas del operador están en RUTAS»
- **C22** · Dado el bloque construido · Cuando se corre `grep -rlE "collection(<[^>]*>)?\([\"']operadores[\"']" capabase_core/src`
  desde la raíz · Entonces la salida es exactamente `capabase_core/src/plataforma/operadores.ts`
  · **Verifica:** el comando (hoy, con Grep sobre `capabase_core`, sin coincidencias). No es vitest: mide dónde vive el acceso.
- **C23** · Dado el bloque construido · Cuando se corre `pnpm --filter @capabase/core test` · Entonces sale con código 0 y
  `git diff origin/dev...HEAD --name-only -- 'capabase_core/test/' ':(exclude).fabrica'` no lista archivos de bloques anteriores
  modificados por este bloque (solo agrega `totp.test.ts` y `operadores.test.ts`)
  · **Verifica:** los dos comandos

## 6. Riesgos y supuestos
- **Riesgo de datos:** colección nueva `operadores` (insert en el alta, update de `totpUltimoPaso`, de los códigos de respaldo y
  de `activo`); tokens `alta_operador` en `tokens` (RF-09); registros en `intentos`. Desactivar no borra. Consumir un código o un
  token es irreversible. Sin escrituras en datos de empresas ni en el orquestador; un correo real solo con `brevo`/`webhook`
  configurados (en pruebas, doble).
- **Seguridad:** el enlace de alta en el log (proveedor `consola`) lleva el token en claro: lo pide RF-14 («sale una vez en el
  log») y choca con skill `stack-app` §Doppler y con RF-26 (consola sin token); gana la Spec en este único caso y queda en P2. El
  secreto TOTP, la contraseña y los códigos no se guardan en claro (C3, C8). La cookie de operador es `SameSite=Strict` y la
  protección de origen sigue (C20). Un token de usuario no abre la consola ni al revés (C14).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/plataforma/**`, `capabase_core/src/api/**` y
  `capabase_core/src/engine/**` (`riesgo.reglas_proyecto` de `factory.config.json`; skill `reglas-proyecto`). Ya es el máximo.
- **S1** · `GET/POST plataforma/operators` y `DELETE plataforma/operators/:id` los lista RF-16, pero RF-14 pide «Un operador puede
  invitar y desactivar a otros» y el bloque 6 va antes del 7: se construyen aquí; la spec de RF-16 (aún sin escribir) los encuentra
  hechos y no los repite (P1).
- **S2** · Sesión de operador = token firmado con el secreto del motor que lleva el id del operador y vence a las 8 h; vale solo si
  el operador existe y está `activo` (así desactivar corta al tiro, C19). No usa `sesiones` (RF-04 la define para usuarios). Salir
  borra la cookie (P3).
- **S3** · `challenge` del primer paso: firmado, de un solo uso al entrar, válido 5 minutos (la Spec y el diseño no dan el plazo; P4).
- **S4** · Nombre de la cookie `capabase_op_<pack.id>` con la misma limpieza de `sessionCookieName` (diseño §5 línea 165).
- **S5** · Campos de `operadores`: diseño §3 línea 100 (`id, email, nombre, passwordHash, totpSecretoCifrado, totpUltimoPaso,
  codigosRespaldo[] (hash), activo, creado`); el formato del código de respaldo y del `otpauth` (emisor = `pack.branding.productName`)
  los elige el constructor dentro de C7 y C8.
- **S6** · Llave AES: HKDF del secreto con el que el motor firma (`cfg.secret ?? SESSION_SECRET ?? .data/secret.key`, `capabase.ts:166`);
  en producción es `SESSION_SECRET`. Rotar ese secreto deja ilegibles los TOTP inscritos (P5).
- **S7** · Literales reutilizados: M2 (`capabase.ts:273`), M5 (`handler.ts:83`), M6 (RF-05), «La contraseña debe tener al menos 8
  caracteres» (`capabase.ts:246`), «Revisa el correo: no parece válido» (`:245`), «Ya existe una cuenta con ese correo» (`:325`),
  «No puedes quitarte a ti mismo» (`:359`; v0 §7 línea 276: «tu fila sin acciones»), «Origen no permitido» (`handler.ts:88`).
- **S8** · Límite propio: mismos valores que RF-05 (el diseño §8.2 dice «propio» sin cifras); cuentan los fallos de contraseña y de
  código (el segundo factor es lo que protege de la fuerza bruta, diseño §16 línea 617).
- **S9** · `intentos`, `tokens` y `operadores` son colecciones globales o de plataforma: la lista blanca de RF-03 (b) no las alcanza.

## 7. Preguntas abiertas
- P1 · La spec de RF-16 (bloque 7, aún sin escribir) ¿acepta que `GET/POST plataforma/operators` y `DELETE plataforma/operators/:id`
  queden construidos en el bloque 6? · **Bloquea:** no · **Se resuelve con:** Spec §1.5 RF-14 («puede invitar y desactivar») y RF-16 (los lista).
- P2 · El enlace de alta en el log trae el token en claro (RF-14) y RF-26 pide que `consola` no lo muestre · **Bloquea:** no ·
  **Se resuelve con:** Spec §1.5 RF-14 y §1.7 RF-26; esta spec sigue a RF-14 solo en el arranque.
- P3 · ¿La sesión de operador debe ser revocable en el servidor (salir la anula aunque alguien copió la cookie)? RF-14 solo dice
  «sesión de 8 h» · **Bloquea:** no · **Se resuelve con:** Spec §1.5 RF-14 y diseño §5 línea 158.
- P4 · Plazo del `challenge` entre los dos pasos (S3: 5 minutos) · **Bloquea:** no · **Se resuelve con:** Spec §1.5 RF-14.
- P5 · Cambiar `SESSION_SECRET` deja sin segundo factor a todos los operadores: ¿hay un camino para volver a inscribirlo? ·
  **Bloquea:** no · **Se resuelve con:** Spec §1.5 RF-14 (no lo dice); hoy, otro operador lo desactiva y lo invita de nuevo (C19, C17).
- P6 · `01-spec-RF-03.md` C1 exige que las rutas `sesion: false` de `RUTAS` sean exactamente las 5 de hoy; RF-14 agrega 8 (como
  RF-06, RF-07, RF-08 y RF-10 en sus P) · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-03.md` y la spec INT-1 de esta tanda.

## 8. Fuera de la Spec
- El SVG del código QR que pide `04-prompts-v0.md` §7 línea 254 (`qrSvg`): sin dependencias, el núcleo entrega `otpauth` y la
  pantalla (tanda C) lo dibuja.
- Un endpoint del «operador actual» para el pie de la barra lateral (v0 §7 línea 249): no está en la Spec ni en el diseño §14.
- `CAPABASE_OPERADOR_EMAIL` y `CAPABASE_OPERADOR_IPS` en `capabase_core/README.md` y en Doppler (diseño §15): la Spec solo las nombra.
