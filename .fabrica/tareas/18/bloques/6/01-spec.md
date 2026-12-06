# Spec · bloque 6/8 · operadores y acceso (tarea 18)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-14 · C1». -->

- **Bloque:** 6/8 · **RF:** RF-14 · **Base:** no

---

<!-- 01-spec-RF-14.md -->
# Spec · tarea 18 · RF-14 · Operadores y acceso (bloque 6 «operadores y acceso»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-14`, bloque 6 de 8 · reescrita con `issue.md` §Respuestas, primera y segunda ronda)

## 1. Objetivo
Nace el operador de la plataforma: una persona del equipo que vende el SaaS, separada de los usuarios de las empresas,
que se da de alta con un enlace de un solo uso, inscribe un segundo factor TOTP obligatorio, entra en dos pasos por
`plataforma/auth/…` con su propia cookie estricta de 8 h, solo desde las IP permitidas, y puede listar, invitar y
desactivar a otros operadores. Es la puerta de la consola (RF-15…RF-17, bloque 7). Solo núcleo: motor, API y pruebas.

## 2. Contexto (fuentes)
- Spec §1.5 · **RF-14** (fila 74 de la Spec, leída por el mapa: `| RF-14 |` «Def.» 74 (§1.5); sin ⚠). Fuente de todo el SÍ.
- Spec §1.1 · RN-06 (textos fijos sobrios, sin exclamaciones ni proveedores de IA) · RN-09 (sin proveedor de correo el
  sistema funciona igual).
- Spec §1.3 · RF-09 (tokens de un solo uso, incluye «alta de operador»; `01-spec-RF-09.md` §3: `createToken`,
  `readToken`, `consumeToken`, `listTokens`, `revokeTokens`, `tokenLink` con `/plataforma/alta?t=`, M1 del 410, un solo
  token vigente por tipo y correo; su S15 deja aquí el 502 con `revokeTokens(store, { id })`) · RF-05 (límite de intentos y
  su mensaje; `01-spec-RF-05.md` §3 NO deja aquí el límite propio de los operadores, con el módulo
  `capabase_core/src/auth/intentos.ts`) · RF-04 (sesiones de usuario; `01-spec-RF-04.md` §3 NO deja aquí la sesión de
  operador de 8 h y su cookie `sameSite=strict`; su S10 deja `verifyToken` genérico).
- Spec §1.2 · RF-03 (`RUTAS` en `capabase_core/src/api/rutas.ts`, entradas `{ metodo, patron, sesion, operador? }`;
  `01-spec-RF-03.md` §3 NO deja aquí la marca `operador: true` y cómo el handler atiende `plataforma/…`).
- Spec §1.7 · RF-26 (`Correo` con `proveedor` y `enviar({ para, asunto, texto, html })`, que rechaza si el envío falla;
  `htmlCorreo(asunto, cuerpo, boton?, producto?)` y `botonCorreo(evento, enlace, producto)` en
  `capabase_core/src/avisos/correo.ts`; `app.correo`; `01-spec-RF-26.md` §3 NO deja aquí «asunto, cuerpo, envío, error 502
  y enlace en la respuesta del correo `alta_operador`») · RF-30 (textos en `capabase_core/src/avisos/textos.ts`;
  `01-spec-RF-30.md` §3 NO deja aquí el asunto y el cuerpo de `alta_operador` en una exportación propia, fuera de
  `TEXTOS_AVISOS`) · RF-25 y RF-29 (`avisos` es por empresa: `01-spec-RF-25.md` y `01-spec-RF-29.md` §3 NO dejan aquí el
  correo `alta_operador`, que no pasa por `avisos`).
- Spec §1.5 · RF-16 (lista `GET/POST plataforma/operators` y `DELETE plataforma/operators/:id`; `01-spec-RF-16.md` §3 NO
  las deja a esta RF y solo les suma la fila de bitácora) · RF-15 y RF-17 (usan la sesión de operador de aquí:
  `01-spec-RF-15.md` y `01-spec-RF-17.md` §3 NO) · `01-spec-INT-1.md` (§3 NO: usa el ayudante `entrarComoOperador` de aquí;
  cita C8, C17, C20, C25, C26 y C28 de esta spec por número).
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §3 línea 100 (campos de `operadores`), §5 líneas 158 y 164–165 (8 h, cookie `capabase_op_<pack>` `sameSite=strict`),
  §6 líneas 176–178 (alta 24 h, enlace `/plataforma/alta?t=`), §8.1–§8.2 líneas 242–255 (alta, TOTP, límite propio, IP),
  §14 líneas 568–581 (rutas), §15 líneas 593–594 (variables), §16 líneas 617–621. `capa_estructura_sass/04-prompts-v0.md`
  §7 líneas 251–256 y 276 (dos pasos con código de respaldo; alta con clave en texto y 8 códigos; «tu fila sin acciones»).
- Código medido (FA-48, esta vuelta): nada de operadores existe. Grep de `plataforma|operador` en `capabase_core/src`: sin
  resultados en código; no existen `capabase_core/src/plataforma/`, `avisos/`, `api/rutas.ts` ni `auth/tokens.ts` (los
  crean los bloques 1–5). Secreto del motor: `cfg.secret ?? SESSION_SECRET ?? .data/secret.key`
  (`capabase_core/src/engine/capabase.ts:166`); cookie de usuario con `SameSite=Lax` (`capabase_core/src/api/handler.ts:31-34`);
  IP = primer valor de `x-forwarded-for` (`handler.ts:60`); protección de origen en mutaciones con cookie
  (`handler.ts:85-89`); el prefijo `/api` del camino es opcional (`handler.ts:57`); literales reutilizados en
  `capabase.ts:245-247, 273, 359` y `handler.ts:83, 88, 226`.
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos inventados).
  Skill `reglas-proyecto` (`src/auth/**`, `src/api/**`, `src/engine/**` riesgo alto; prueba del núcleo en
  `capabase_core/test/`, gana sobre los tests co-ubicados de la skill `spec-factory`; se reporta; código en inglés) · skill
  `stack-app` §Doppler (no imprimir secretos: ver §6) y §Sentry (un servicio caído se informa sin el cuerpo). Issue #18,
  Notas (`issue.md:16`): «Sin dependencias nuevas: node:crypto y fetch», «El TOTP se prueba con los vectores del RFC
  6238», «Solo backend», «capabase.ts delega … y no crece». Pedido: sin adjuntos.
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`) que esta spec aplica:
  - RF-14 · BLOQUEADA (`issue.md:21`): sí a la propuesta. Correo `alta_operador`: asunto «Tu acceso a la consola de
    {producto}», cuerpo «Te dieron acceso a la consola de {producto}. Crea tu contraseña y configura tu app de
    autenticación en {enlace}. Vence en 24 horas.» → C4, C20, C27. Código errado: 401 (400 en el alta) «El código no es
    válido. Revisa tu app de autenticación y vuelve a intentar.» → C10, C13, C15. IP fuera de `CAPABASE_OPERADOR_IPS`: 404
    «Ruta no encontrada» en toda ruta `plataforma/…` → C19.
  - INT-1 · P1 (`issue.md:22`) e INT-1 · P3 (`issue.md:24`): las rutas del operador llevan `operador: true` en `RUTAS`; no
    son públicas ni de sesión de empresa, la matriz de RF-03 no las cubre y no van a `PUBLICAS_PERMITIDAS` → C25.
  - INT-1 · P6 (`issue.md:27`): el correo `alta_operador` lleva el botón «Crear mi acceso» → C4, C20.
  - INT-1 · P7 (`issue.md:28`): los correos con token (incluido el alta de operador) no guardan el enlace ni el token en
    `avisos` y no se reintentan; del token se guarda solo su SHA-256 → C4, C7, C20, C29, C30.
  - INT-1 · P8 (`issue.md:29`): `capabase.ts` crece solo con cableado → §4.
  - RF-09 · P5 (`issue.md:31`) y RF-08 · P1 (`issue.md:44`): un enlace nuevo de `alta_operador` para el mismo correo anula
    los anteriores (este tipo anula por tipo y correo) → C21, C29.
  - RF-26 · P1 (`issue.md:41`): `htmlCorreo(asunto, cuerpo, boton?, producto?)`; el correo `alta_operador` lo llama
    siempre con `producto` = `pack.branding.productName`; el texto del botón vive en `botonCorreo` de `avisos/correo.ts` →
    C4, C20, C27.
  - RF-14 · P1 (`issue.md:45`): se confirma S1; las 3 rutas de `plataforma/operators` se construyen aquí y RF-16 solo les
    suma la fila de bitácora → §3, C20–C24.
  - RF-14 · P2 (`issue.md:46`): `POST plataforma/operators` espera el envío; si `Correo.enviar` lanza, anula el token recién
    creado, no deja nada en `avisos`, escribe una línea en `console.error` sin el token ni el enlace y responde 502 «No
    pudimos enviar el correo de acceso. Vuelve a intentar en unos minutos.»; invitar de nuevo crea un enlace nuevo; con
    envío correcto, 201. Corrige S11 → C29.
  - RF-14 · P3 (`issue.md:47`): con el proveedor `consola`, `POST plataforma/operators` responde 201 con el campo `enlace`;
    con `brevo` o `webhook` el cuerpo nunca lo trae; la línea de log de `consola` sigue sin token ni enlace; del enlace se
    guarda solo su SHA-256 → C20, C30.
  - «Se acepta el supuesto» (`issue.md:35` y `issue.md:49`): S2, S3, S5, S6 y S10 (antiguas P2–P5).

## 3. Alcance
**SÍ**
- TOTP (RFC 6238): SHA-1, 6 dígitos, paso de 30 s, ventana ±1 paso; se rechaza un código de un paso igual o anterior al
  último aceptado (`totpUltimoPaso`); secreto de 20 bytes aleatorios, mostrado en base32 (RF-14).
- El secreto TOTP se guarda solo cifrado con AES-256-GCM, con llave de 32 bytes derivada por HKDF (SHA-256) del secreto con
  que firma el motor (`SESSION_SECRET` en producción, S6); `node:crypto`, sin dependencias (RF-14 · issue, Notas).
- Colección global `operadores`, abierta en un solo módulo; ningún operador es un `users` ni entra por `auth/login` (RF-14).
- El correo `alta_operador` (arranque e invitación) se arma igual en los dos casos: asunto y cuerpo de la respuesta RF-14
  con `{producto}` = `pack.branding.productName` y `{enlace}` = `tokenLink("alta_operador", token)`; `html` =
  `htmlCorreo(asunto, cuerpo, botonCorreo("alta_operador", enlace, producto), producto)`; se envía con `app.correo.enviar`.
  Ni el token ni el enlace se guardan en `avisos` ni en otro registro (solo el SHA-256 en `tokens`, RF-09) y el correo no
  se reintenta (Respuestas RF-14, INT-1 · P6, INT-1 · P7, RF-26 · P1).
- Arranque: si `operadores` no tiene ninguno, existe `CAPABASE_OPERADOR_EMAIL` y no hay un token `alta_operador` vigente
  para ese correo, se crea uno (RF-09) y se envía el correo. Con el proveedor `consola`, el enlace sale **una vez** en el
  log, en una línea propia (RF-14 «sin correo, sale una vez en el log» · S10). Si el envío falla, el arranque no falla, el
  token se anula (`revokeTokens`) y queda una línea en `console.error` sin el token ni el enlace: el próximo arranque envía
  uno nuevo (Respuesta INT-1 · P7 · RN-09 · S11).
- `GET plataforma/auth/setup/:token` (sin sesión): `{ email, secret, otpauth }` para inscribir el TOTP; repetirlo devuelve el
  mismo `secret`; no consume el token (RF-14 · S5).
- `POST plataforma/auth/setup/:token { name, password, code }` (sin sesión): con un código válido del secreto inscrito y una
  contraseña de 8 o más caracteres consume el token, crea el operador activo y responde 8 códigos de respaldo de un solo uso,
  guardados solo con hash. Código errado: 400 «El código no es válido. Revisa tu app de autenticación y vuelve a intentar.»;
  contraseña corta: 400; ninguno de los dos consume el token. Token vencido, usado o anulado: 410 M1 (RF-14 · RF-09 ·
  Respuesta RF-14).
- Entrar en dos pasos: `POST plataforma/auth/login { email, password }` → `{ challenge }` sin cookie;
  `POST plataforma/auth/totp { challenge, code }` (código TOTP o de respaldo) → cookie `capabase_op_<pack>` (`HttpOnly`,
  `SameSite=Strict`, `Path=/`, `Max-Age=28800`, `Secure` en producción) con una sesión de 8 h. Código errado o ya usado:
  401 con el mensaje de la respuesta. `POST plataforma/auth/logout` borra la cookie (RF-14 · Respuesta RF-14 · S2 · S3).
- Límite de intentos propio: los fallos de los dos pasos cuentan en `intentos` (módulo de RF-05) con una clave distinta de
  la de los usuarios; 8 fallos en 15 minutos bloquean 15 minutos con el 429 de RF-05 (RF-14 · diseño §8.2 · S8).
- Con `CAPABASE_OPERADOR_IPS` (lista separada por comas), toda ruta `plataforma/…` pedida desde otra IP responde 404
  «Ruta no encontrada», antes de mirar la ruta, la sesión o los intentos (RF-14 · Respuesta RF-14).
- Una sola función de `capabase_core/src/plataforma/operadores.ts` resuelve la sesión de operador de una petición (cookie
  firmada, no vencida, de un operador que existe y está `activo`) o lanza 401 «Tu sesión terminó. Vuelve a entrar.»; toda
  ruta con `operador: true` y `sesion: true` la usa (RF-15…RF-17 la reutilizan) (RF-14 · S2).
- Con sesión de operador: `GET plataforma/operators` (lista sin datos sensibles) y `DELETE plataforma/operators/:id`
  (desactiva: `activo: false`, su sesión deja de valer al tiro; no se borra el registro; a sí mismo, 400) (RF-14 «puede
  invitar y desactivar» · Respuesta RF-14 · P1).
- `POST plataforma/operators { email }` con sesión de operador: crea un token `alta_operador` (anula el vigente del mismo
  correo) y **espera** el envío del correo. Envío correcto: 201; con `app.correo.proveedor === "consola"` el cuerpo trae
  `enlace` (el enlace de alta), con cualquier otro proveedor nunca. Si `enviar` rechaza: anula el token recién creado
  (`revokeTokens(store, { id })`), no deja nada en `avisos`, escribe una línea en `console.error` sin el token ni el enlace
  y responde 502 «No pudimos enviar el correo de acceso. Vuelve a intentar en unos minutos.» (Respuestas RF-14 · P1, P2 y P3).
- Las 8 rutas entran a `RUTAS` con `operador: true`: las 5 de `plataforma/auth/…` con `sesion: false` y las 3 de
  `plataforma/operators…` con `sesion: true` (Respuestas INT-1 · P1 y P3).
- Un ayudante de prueba deja la cookie de un operador dado de alta, para las pruebas de este bloque, del 7 y de INT-1.
- La lógica vive en `capabase_core/src/plataforma/`; `capabase.ts` solo llama al arranque y `handler.ts` delega (issue #18,
  Notas · Respuesta INT-1 · P8).

**NO**
- La fila de `bitacora_plataforma` al invitar o desactivar un operador y la bitácora de plataforma en general
  (→ #18 RF-16 · Spec §1.5; `01-spec-RF-16.md` §3 SÍ «También dejan fila … invitar y desactivar un operador por las rutas
  de RF-14» · Respuesta RF-14 · P1). Aquí no se crea esa colección.
- El resto de la consola: `plataforma/summary`, `orgs…` (→ #18 RF-15 · Spec §1.5), las acciones, `plans…`, `payments…`,
  `notifications…`, `audit` (→ #18 RF-16 · Spec §1.5) y entrar como soporte (→ #18 RF-17 · Spec §1.5), bloque 7.
- Crear, leer, anular o consumir tokens por fuera de `capabase_core/src/auth/tokens.ts` (RF-09, bloque 4): aquí solo se
  llaman sus funciones; el texto M1 del 410 es el de RF-09.
- Agregar `alta_operador` a `TEXTOS_AVISOS` o al catálogo de avisos (RF-29 y RF-30 fijan exactamente 17 eventos: su texto
  va en el mismo `textos.ts`, fuera de `TEXTOS_AVISOS`) y pasar el correo por `avisos.emitir` (por empresa, RF-25).
- Escribir el texto «Crear mi acceso» fuera de `botonCorreo` o cambiar `htmlCorreo`, `botonCorreo` o los adaptadores de
  correo (→ #18 RF-26 · Spec §1.7, bloque 3; Respuesta RF-26 · P1): aquí solo se llaman.
- Pantallas `/plataforma/**` (entrar, alta con QR, operadores) (Spec §1.9 RF-41 → tanda C sin número · recepción «Pedidos
  hermanos») y el SVG del QR (el núcleo solo entrega `otpauth`).
- Sesiones de usuario, su cookie y `auth/sessions…` (RF-04); el límite de intentos de `auth/login` (RF-05); el catálogo de
  avisos (RF-29): se usan sin cambiar su comportamiento.
- Segundo factor para usuarios de las empresas (diseño §6 línea 190, fuera de la v1).
- Tocar `capabase_core/test/aislamiento.test.ts` o `casos-*.ts` (las rutas con `operador: true` no van a la matriz ni a
  `PUBLICAS_PERMITIDAS`), los tests de bloques anteriores y los existentes (`api`, `plantillas`, `postgres-store`,
  `s3-storage`).
- `capabase_core/docs/PRIVACIDAD.md` (S13), el SDK `capabase_core/src/client.ts`, `capabase_core/docs/CONTRATO-UI.md`,
  `capabase_core/README.md`, `capausuario_nicho_*/app/api/[...path]/route.ts`, dependencias nuevas, refactor de
  `capabase.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/totp.ts` | crear | `totp`, `verifyTotp`, `base32Encode`, `base32Decode`, `encryptSecret`, `decryptSecret` (HKDF + AES-256-GCM) |
| `capabase_core/src/plataforma/operadores.ts` | crear | colección `operadores`; arranque y correo de alta; alta; dos pasos; sesión de 8 h; IP permitidas; intentos; listar, invitar (201, `enlace` con `consola`, 502 si el envío falla) y desactivar |
| `capabase_core/src/avisos/textos.ts` | modificar | (lo crea RF-30) el asunto y el cuerpo de `alta_operador` en una exportación propia, fuera de `TEXTOS_AVISOS` |
| `capabase_core/src/auth/intentos.ts` | modificar | (lo crea RF-05) solo si sus funciones no aceptan ya una clave propia: el espacio de clave del operador; sin cambiar el de los usuarios |
| `capabase_core/src/api/handler.ts` | modificar | el corte por IP de `plataforma/…`; las 8 rutas con la cookie del operador; delega en `plataforma/operadores.ts` |
| `capabase_core/src/api/rutas.ts` | modificar | (lo crea RF-03) las 8 entradas con `operador: true` |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: `init()` llama al arranque de operadores |
| `capabase_core/test/totp.test.ts` | crear | pruebas de C1..C3 |
| `capabase_core/test/operadores.test.ts` | crear | pruebas de C4..C25, C29 y C30 |
| `capabase_core/test/ayudantes/operador.ts` | crear | `entrarComoOperador(app, handlers, { email, nombre })` → `{ cookie, id, backupCodes }` por el flujo real (alta, login, totp) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-14). Datos comunes (inventados): `Capabase` con `MemoryStore`, `secret: "s"`, pack de prueba con
`branding.productName: "Producto Prueba"` y `correo` = doble `{ proveedor: "brevo", enviar: vi.fn().mockResolvedValue(undefined) }`
que recibe `{ para, asunto, texto, html }` (salvo C6, C7, C29 y C30); `vi.stubEnv("CAPABASE_APP_URL", "https://app.example.com")` y
`vi.stubEnv("CAPABASE_OPERADOR_EMAIL", "op@example.com")`; reloj fijo con `vi.setSystemTime` en T = `2026-12-01T12:00:00.000Z`;
llamadas por `createHandlers(app)` con `Request` estándar y `x-forwarded-for: 203.0.113.7`. «Alta de Op» = `GET` y `POST
plataforma/auth/setup/<token>` con `{ name: "Operador Prueba", password: "clave-op-123", code: totp(base32Decode(secret), ahora) }`;
el token sale de `createToken(app.store, { tipo: "alta_operador", email })` (RF-09). «Entrar como Op» = `POST plataforma/auth/login
{ email: "op@example.com", password: "clave-op-123" }` y `POST plataforma/auth/totp { challenge, code }`. «Op» = el operador
`op@example.com` dado de alta y con su cookie (o `entrarComoOperador`). «Enlace» = `https://app.example.com/plataforma/alta?t=<token>`;
«el token de un envío» = el valor de `t` del Enlace que trae el `texto` de esa llamada a `enviar`. M1 = «Este enlace venció o ya se
usó. Pide un enlace nuevo.» (RF-09); M2 = «El correo o la contraseña no coinciden»; M3 = «El código no es válido. Revisa tu app de
autenticación y vuelve a intentar.»; M4 = cuerpo `{"error":"Ruta no encontrada"}`; M5 = «Tu sesión terminó. Vuelve a entrar.»;
M6 = «Demasiados intentos. Espera unos minutos y vuelve a intentar.»; M7 = «No pudimos enviar el correo de acceso. Vuelve a
intentar en unos minutos.».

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
  el base32 del secreto; `decryptSecret(c, "otra")` lanza; y el texto de `capabase_core/src/plataforma/totp.ts` contiene
  `aes-256-gcm` y `hkdf` (sin distinguir mayúsculas)
  · **Verifica:** `capabase_core/test/totp.test.ts` › «C3 · secreto cifrado con AES-256-GCM y HKDF» (el texto del archivo se lee con `fs`)
- **C4** · Dado `operadores` y `tokens` vacíos · Cuando `await app.whenReady()` · Entonces el doble `enviar` recibió una sola
  llamada con `para` = `"op@example.com"`, `asunto` = «Tu acceso a la consola de Producto Prueba», `texto` = «Te dieron acceso a
  la consola de Producto Prueba. Crea tu contraseña y configura tu app de autenticación en <Enlace>. Vence en 24 horas.» y `html`
  que contiene «Producto Prueba», «Crear mi acceso» y `href="<Enlace>"`; `tokens` tiene un registro `tipo: "alta_operador"`,
  `email: "op@example.com"`; ni ese registro ni `app.store.collection("avisos").find()` contienen el token ni el texto
  `plataforma/alta?t=`
  · **Respuesta:** issue.md §Respuestas RF-14 (texto), INT-1 · P6 (botón), INT-1 · P7 (nada en `avisos`) y RF-26 · P1 (producto en el HTML)
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C4 · al arrancar se envía el enlace de alta»
- **C5** · Dado el arranque de C4 · Cuando se crea a T + 1 hora un segundo `Capabase` sobre el mismo store y otro doble; luego otro
  `Capabase` con un operador ya dado de alta; y luego, con `vi.stubEnv("CAPABASE_OPERADOR_EMAIL", "")` y `operadores` vacío, otro
  más · Entonces ninguno de los tres llama a su `enviar` ni agrega registros a `tokens`
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C5 · el enlace de alta se manda una sola vez»
- **C6** · Dado `correo` = `{ proveedor: "consola", enviar: vi.fn().mockResolvedValue(undefined) }`, `operadores` vacío y
  `vi.spyOn(console, "log")` e `vi.spyOn(console, "info")` · Cuando arranca y luego arranca un segundo `Capabase` sobre el mismo
  store · Entonces entre los dos hay exactamente una línea de log que contiene `https://app.example.com/plataforma/alta?t=`
  seguida del token del registro de `tokens`
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta el supuesto S10)
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C6 · sin correo el enlace sale una vez en el log»
- **C7** · Dado `correo` = `{ proveedor: "brevo", enviar: vi.fn().mockRejectedValueOnce(new Error("falla de prueba")).mockResolvedValue(undefined) }`,
  `operadores` vacío y `vi.spyOn(console, "error")` · Cuando `await app.whenReady()` y después arranca un segundo `Capabase` sobre
  el mismo store con el mismo doble · Entonces el primer `whenReady` se cumple sin lanzar; ninguna llamada a `console.error`
  contiene el token del primer envío ni `plataforma/alta?t=`; tras el primero, `listTokens(app.store, { tipo: "alta_operador", email: "op@example.com" })`
  devuelve `[]`; el segundo arranque llama a `enviar` una vez más (2 en total) con un Enlace cuyo token es distinto del primero;
  y `app.store.collection("avisos").find()` sigue vacía
  · **Respuesta:** issue.md §Respuestas INT-1 · P7 (no se reintenta ni se guarda)
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C7 · un envío fallido del arranque no rompe y se repite al próximo»
- **C8** · Dado un token `alta_operador` de `op@example.com` · Cuando `GET plataforma/auth/setup/<token>` dos veces · Entonces ambas
  responden 200 con el mismo `secret` (`/^[A-Z2-7]{32}$/`, 20 bytes al decodificar), `email` = `"op@example.com"` y `otpauth` que
  empieza con `otpauth://totp/` y contiene `secret=<secret>`, `algorithm=SHA1`, `digits=6` y `period=30`; el registro del token
  sigue sin `usado`; y el `JSON.stringify` de `tokens` y de `operadores` no contiene `<secret>`
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C8 · datos para inscribir el TOTP»
- **C9** · Dado el `secret` de C8 · Cuando `POST plataforma/auth/setup/<token>` con Alta de Op · Entonces responde 200 con
  `backupCodes`: 8 textos distintos; `operadores` tiene un registro con `email` = `"op@example.com"`, `nombre` = `"Operador Prueba"`
  y `activo: true`, y su `JSON.stringify` no contiene `clave-op-123`, el `secret` ni ningún código de respaldo; `users` no tiene
  `op@example.com`; un segundo `POST` igual responde 410 con `error` = M1
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C9 · alta del operador»
- **C10** · Dado el token y el `secret` de C8 · Cuando `POST plataforma/auth/setup/<token>` con `code: "000000"` (distinto del
  vigente) y luego con `password: "corta"` y el código bueno · Entonces responden 400 con `error` = M3 y 400 con `error` = «La
  contraseña debe tener al menos 8 caracteres»; `operadores` sigue vacía y un `POST` siguiente con Alta de Op responde 200
  · **Respuesta:** issue.md §Respuestas RF-14 (400 en el alta)
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C10 · código o contraseña errados no gastan el enlace»
- **C11** · Dado un token `alta_operador` creado a la hora T · Cuando a T + 24 h + 1 s se llama `GET plataforma/auth/setup/<token>`
  y `POST plataforma/auth/setup/<token>` con un cuerpo válido · Entonces ambas responden 410 con `error` = M1 y `operadores` sigue vacía
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C11 · un enlace de alta vencido responde 410»
- **C12** · Dado Op dado de alta · Cuando `POST plataforma/auth/login` con la contraseña buena, con `password: "mala"` y con
  `email: "nadie@example.com"` · Entonces la primera responde 200 con `challenge` (texto no vacío) y sin `set-cookie`; las otras
  dos, 401 con `error` = M2
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C12 · primer paso: correo y contraseña»
- **C13** · Dado un `challenge` de C12 a la hora T + 2 minutos · Cuando `POST plataforma/auth/totp` con el código del paso actual ·
  Entonces responde 200 con `set-cookie` que empieza con `capabase_op_<pack.id>=` y contiene `HttpOnly`, `SameSite=Strict`, `Path=/`
  y `Max-Age=28800`; con esa cookie `GET plataforma/operators` responde 200; y un segundo login con un `challenge` nuevo y el
  **mismo** código responde 401 con `error` = M3 y sin `set-cookie`
  · **Respuesta:** issue.md §Respuestas RF-14 (401 en el segundo paso)
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C13 · segundo paso con TOTP y cookie estricta»
- **C14** · Dado Op y un `challenge` obtenido a la hora T · Cuando (caso 1) se usa para entrar a T con el código de ese paso y,
  a T + 30 s, se vuelve a usar el mismo `challenge` con el código del paso nuevo; y (caso 2, otro `Capabase` igual, reloj de
  nuevo en T) se pide un `challenge` a T y se usa a T + 5 min + 1 s con el código de ese momento · Entonces la primera llamada
  del caso 1 responde 200, y la segunda del caso 1 y la del caso 2 responden 401 sin `set-cookie`
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta S3, un solo uso y 5 minutos)
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C14 · el challenge es de un solo uso y vence a los 5 minutos»
- **C15** · Dado Op con sus 8 `backupCodes` · Cuando entra con `code` = el primer código de respaldo y después intenta otra vez con
  ese mismo código y un `challenge` nuevo · Entonces el primero responde 200 con la cookie y el segundo 401 con `error` = M3
  · **Respuesta:** issue.md §Respuestas RF-14
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C15 · código de respaldo de un solo uso»
- **C16** · Dado Op que entró a la hora T · Cuando `GET plataforma/operators` con su cookie a T + 7 h 59 min y a T + 8 h 1 min ·
  Entonces la primera responde 200 y la segunda 401 con `error` = M5
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C16 · la sesión del operador dura 8 horas»
- **C17** · Dado Op con su cookie y una cuenta de usuario «Estudio Prueba» (`ana@example.com` / `secreta123`, por
  `POST auth/register`) con su cookie · Cuando `GET auth/me` con el valor de la cookie de Op (como `cb_session_<pack>` y como
  `Authorization: Bearer`), `GET plataforma/operators` con el valor de la cookie de Ana (como `capabase_op_<pack>` y como
  `Authorization: Bearer`) y `POST auth/login { email: "op@example.com", password: "clave-op-123" }` · Entonces las cuatro primeras
  responden 401 con `error` = M5 y la última 401 con `error` = M2
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C17 · operadores y usuarios no se cruzan»
- **C18** · Dado Op y un usuario de empresa con el mismo correo `op@example.com` / `secreta123` insertado en `users` · Cuando (serie
  1) hay 8 `POST plataforma/auth/login` con `password: "mala"` y luego uno con la contraseña buena; y (serie 2, otro `Capabase`
  igual con su propio `MemoryStore`) 8 `POST plataforma/auth/totp` con `challenge` válidos y `code: "000000"` y luego uno con el
  código bueno · Entonces el 9.º de cada serie responde 429 con `error` = M6 y sin `set-cookie`; y, tras la serie 1,
  `POST auth/login { email: "op@example.com", password: "secreta123" }` desde la misma IP responde 200 (el límite del operador es
  propio)
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C18 · límite de intentos propio del operador»
- **C19** · Dado `vi.stubEnv("CAPABASE_OPERADOR_IPS", "203.0.113.7, 198.51.100.9")`, Op con su cookie y un token `alta_operador`
  vigente de `otro@example.com` · Cuando desde `x-forwarded-for: 192.0.2.1` se llaman `POST plataforma/auth/login` con
  `password: "mala"`, `GET plataforma/auth/setup/<token>`, `GET plataforma/operators` (con la cookie) y `GET plataforma/no-existe`;
  después desde `198.51.100.9` `POST plataforma/auth/login` con la contraseña buena, `GET plataforma/auth/setup/<token>` y
  `GET plataforma/operators` (con la cookie); y por último, sin la variable (`vi.stubEnv("CAPABASE_OPERADOR_IPS", "")`),
  `GET plataforma/operators` (con la cookie) desde `192.0.2.1` · Entonces las cuatro de `192.0.2.1` responden 404 con cuerpo M4 y
  la colección `intentos` queda igual que antes de ellas; las tres de `198.51.100.9` responden 200; y la última responde 200
  · **Respuesta:** issue.md §Respuestas RF-14 (404 «Ruta no encontrada» en toda ruta `plataforma/…`)
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C19 · solo desde las IP permitidas»
- **C20** · Dado Op con su cookie (proveedor `brevo`, datos comunes) · Cuando `POST plataforma/operators { email: "otro@example.com" }`,
  luego `{ email: "no-es-correo" }` y `{ email: "op@example.com" }` · Entonces la primera responde 201, `tokens` tiene un
  `alta_operador` de `otro@example.com` y `enviar` recibió una llamada con `para` = `"otro@example.com"`, `asunto` = «Tu acceso a
  la consola de Producto Prueba», `texto` con el Enlace de ese token y `html` que contiene «Producto Prueba» y «Crear mi acceso»;
  el cuerpo de la respuesta no trae la clave `enlace` y su texto no contiene el token de ese envío; una Alta con ese token crea el
  segundo operador; la segunda responde 400 con `error` = «Revisa el correo: no parece válido» y la tercera 409 con `error` = «Ya
  existe una cuenta con ese correo», sin token ni envío nuevos; y `app.store.collection("avisos").find()` sigue vacía
  · **Respuesta:** issue.md §Respuestas RF-14, RF-14 · P1, RF-14 · P3 (sin `enlace` con `brevo`), INT-1 · P6, INT-1 · P7 y RF-26 · P1
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C20 · un operador invita a otro»
- **C21** · Dado Op con su cookie · Cuando `POST plataforma/operators { email: "otro@example.com" }` dos veces y luego
  `GET plataforma/auth/setup/<token del primer envío>` y `GET plataforma/auth/setup/<token del segundo envío>` · Entonces las dos
  invitaciones responden 201; el primer enlace responde 410 con `error` = M1 y el segundo 200
  · **Respuesta:** issue.md §Respuestas RF-09 · P5 y RF-08 · P1 (`alta_operador` anula por tipo y correo)
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C21 · invitar de nuevo anula el enlace anterior»
- **C22** · Dado Op y Otro dados de alta · Cuando `GET plataforma/operators` con la cookie de Op · Entonces responde 200 con 2 ítems,
  cada uno con `Object.keys(item).sort()` igual a `["activo", "creado", "email", "id", "nombre"]`, y el texto de la respuesta no
  contiene `passwordHash` ni `totp`
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C22 · lista de operadores sin datos sensibles»
- **C23** · Dado Op y Otro, cada uno con su cookie · Cuando Op llama `DELETE plataforma/operators/<id de Otro>`,
  `DELETE plataforma/operators/<id de Op>` y `DELETE plataforma/operators/opr_no_existe` · Entonces la primera responde 200 y
  después `GET plataforma/operators` con la cookie de Otro responde 401 con `error` = M5, el login de Otro responde 401 con
  `error` = M2 y su registro sigue en `operadores` con `activo: false`; la segunda responde 400 con `error` = «No puedes quitarte
  a ti mismo» y Op sigue `activo: true`; la tercera responde 404
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C23 · desactivar a otro operador»
- **C24** · Dado ninguna cookie de operador · Cuando `GET plataforma/operators`, `POST plataforma/operators { email: "x@example.com" }`
  y `DELETE plataforma/operators/opr_x` · Entonces las tres responden 401 con `error` = M5; con la cookie de Op,
  `POST plataforma/operators` con cabecera `origin: https://otro.example.net` responde 403 con `error` = «Origen no permitido» y
  no crea token; y `POST plataforma/auth/logout` responde 200 con `set-cookie` que contiene `capabase_op_` y `Max-Age=0`
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C24 · rutas del operador exigen su sesión»
- **C25** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando la prueba la importa · Entonces trae, cada una una sola vez y
  con `operador: true`, `GET plataforma/auth/setup/:token`, `POST plataforma/auth/setup/:token`, `POST plataforma/auth/login`,
  `POST plataforma/auth/totp` y `POST plataforma/auth/logout` con `sesion: false`, y `GET plataforma/operators`,
  `POST plataforma/operators` y `DELETE plataforma/operators/:id` con `sesion: true`; y ninguna entrada cuyo `patron` empieza con
  `plataforma/` carece de `operador: true`
  · **Respuesta:** issue.md §Respuestas INT-1 · P1 y P3
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C25 · las rutas del operador están en RUTAS con su marca»
- **C26** · Dado el bloque construido · Cuando se corre desde la raíz
  `grep -rlE "collection(<[^>]*>)?\([\"']operadores[\"']" capabase_core/src` · Entonces la salida es exactamente la línea
  `capabase_core/src/plataforma/operadores.ts`
  · **Verifica:** ese comando (hoy, con Grep sobre `capabase_core/src`, sin coincidencias). Grep y no vitest: mide dónde se abre la colección.
- **C27** · Dado el bloque construido · Cuando se corren desde la raíz
  `grep -rl "Crea tu contraseña y configura tu app de autenticación" capabase_core/src` y
  `` grep -rlE "[\"'\`]Crear mi acceso[\"'\`]" capabase_core/src `` · Entonces la salida del primero es exactamente la línea
  `capabase_core/src/avisos/textos.ts` y la del segundo exactamente la línea `capabase_core/src/avisos/correo.ts` (el botón
  sale de `botonCorreo`, no de `operadores.ts`)
  · **Respuesta:** issue.md §Respuestas RF-14, INT-1 · P4 (los cuerpos completos viven en `textos.ts`) y RF-26 · P1 (los textos
  del botón viven en `botonCorreo` de `avisos/correo.ts`)
  · **Verifica:** esos dos comandos (hoy, con Grep sobre `capabase_core/src`, ninguno de los dos textos tiene coincidencias). Grep
  y no vitest: mide dónde vive el texto fijo (RN-06).
- **C28** · Dado el bloque construido · Cuando se corren desde la raíz `pnpm --filter @capabase/core test`,
  `pnpm --filter capausuario_nicho_juridico test` y
  `git diff origin/dev...HEAD -- capabase_core/test/api.test.ts capabase_core/test/plantillas.test.ts capabase_core/test/postgres-store.test.ts capabase_core/test/s3-storage.test.ts ':(exclude).fabrica'`
  · Entonces los dos primeros salen con código 0 (incluidas la matriz y la lista blanca de RF-03 y la lista de `RUTAS`) y el
  tercero no imprime nada
  · **Verifica:** los tres comandos (antes, `test -d node_modules || pnpm install --frozen-lockfile`)
- **C29** · Dado Op con su cookie, `correo` = `{ proveedor: "brevo", enviar: vi.fn() }` que rechaza con `new Error("falla de prueba")`
  en su primera llamada posterior al alta de Op y se cumple en las siguientes, y `vi.spyOn(console, "error")` limpiado tras el
  alta · Cuando `POST plataforma/operators { email: "otro@example.com" }` y después otra vez el mismo `POST` · Entonces la primera
  responde 502 con `error` = M7 y su texto no contiene el token de ese envío; justo después
  `listTokens(app.store, { tipo: "alta_operador", email: "otro@example.com" })` devuelve `[]`, `app.store.collection("avisos").find()`
  está vacía y `console.error` tiene exactamente una llamada, que no contiene ese token ni `plataforma/alta?t=`; la segunda
  responde 201, el token de su envío es distinto del primero, `GET plataforma/auth/setup/<token del primer envío>` responde 410
  con `error` = M1 y `GET plataforma/auth/setup/<token del segundo envío>` responde 200
  · **Respuesta:** issue.md §Respuestas RF-14 · P2
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C29 · si el correo de la invitación falla, 502 y el enlace se anula»
- **C30** · Dado Op con su cookie en un `Capabase` cuyo `correo` es el adaptador `consola` real de RF-26 (`correoFromEnv({})`,
  con `vi.spyOn(correo, "enviar")`) y espías en `console.log`, `console.info`, `console.warn` y `console.error` limpiados tras el
  alta de Op; y, en un segundo `Capabase`, Op con `correo` = `{ proveedor: "webhook", enviar: vi.fn().mockResolvedValue(undefined) }`
  · Cuando en cada uno se llama `POST plataforma/operators { email: "otro@example.com" }` · Entonces en el primero responde 201
  con `enlace` que empieza con `https://app.example.com/plataforma/alta?t=`; con `t` = el token de ese `enlace`, el registro
  `alta_operador` de `otro@example.com` en `tokens` tiene `hash` = SHA-256 hex de `t`, el `JSON.stringify` de `tokens` y de
  `avisos` no contiene `t`, `GET plataforma/auth/setup/<t>` responde 200 con `email: "otro@example.com"`, `enviar` recibió una
  llamada y ninguna llamada a los cuatro espías hecha desde el `POST` contiene `t` ni `plataforma/alta?t=`; en el segundo responde
  201 sin la clave `enlace` en el cuerpo
  · **Respuesta:** issue.md §Respuestas RF-14 · P3 e INT-1 · P7 (del token se guarda solo su SHA-256)
  · **Verifica:** `capabase_core/test/operadores.test.ts` › «C30 · con consola la invitación devuelve el enlace en la respuesta»

Camino de error y Regla D: los caminos de error son los 400, 401, 403, 404, 409, 410, 429 y 502 de C7, C9–C15, C17–C21, C23,
C24 y C29, con los literales de las respuestas (M3, M4, M7) y los que ya existen (M1, M2, M5, M6, «Revisa el correo: no parece
válido», «Ya existe una cuenta con ese correo», «No puedes quitarte a ti mismo», «Origen no permitido»). No hay pantalla en esta
RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** colección nueva `operadores` (insert en el alta; update de `totpUltimoPaso`, de los códigos de respaldo y de
  `activo`); tokens `alta_operador` en `tokens` (RF-09); registros en `intentos`. Desactivar no borra. Consumir un código o un token
  es irreversible. Lo irreversible de verdad son los **correos**: el arranque y la invitación envían correo real si
  `CORREO_PROVEEDOR` está configurado (en `dev`, sin él, el adaptador es `consola`, RF-26). Sin escrituras en datos de empresas
  ni en un orquestador. Las pruebas usan `MemoryStore`, el doble de correo o el adaptador `consola` (que no llama a `fetch`) y
  datos inventados (RO-86).
- **Seguridad:** el enlace de alta lleva el token en claro en dos sitios pedidos a propósito: la línea de log del arranque con
  `consola` (Spec RF-14 «sale una vez en el log», S10) y el cuerpo 201 de `POST plataforma/operators` con `consola` (Respuesta
  RF-14 · P3). Choca con la skill `stack-app` §Doppler («nunca se imprime un secreto») y con RF-26 (consola sin token): gana
  la Spec y la respuesta en estos dos casos; el revisor de seguridad lo verá: es intencional, vale 24 h y un solo uso, y la
  respuesta solo llega a un operador con sesión, IP permitida y TOTP. Con `brevo` o `webhook` el enlace nunca sale en la
  respuesta (C20, C30) y el log del 502 no lo lleva (C29). El secreto TOTP, la contraseña y los códigos no se guardan en claro
  (C3, C8, C9). La cookie de operador es `SameSite=Strict` y la protección de origen sigue (C24). Un token de usuario no abre la
  consola ni al revés (C17). Fuera de las IP permitidas la consola no se revela (C19).
- **Disponibilidad:** `POST plataforma/operators` espera el envío (Respuesta RF-14 · P2): un proveedor que no responde deja la
  petición esperando; el tiempo máximo es del adaptador (`01-spec-RF-26.md` §6, `AbortSignal.timeout` opcional).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/plataforma/**`, `capabase_core/src/api/**`, `capabase_core/src/engine/**`
  y, si se toca, `capabase_core/src/auth/**` (`riesgo.reglas_proyecto` de `factory.config.json`; skill `reglas-proyecto`). Ya es
  el máximo; nunca auto-merge.
- **Dependencia de bloques:** usa `RUTAS` y su marca `operador` (RF-03, bloque 1), `intentos` (RF-05, bloque 2), `app.correo`,
  `htmlCorreo`, `botonCorreo` y `textos.ts` (RF-26, RF-30, bloque 3) y `tokens.ts` (RF-09, bloque 4).
- **S1** · `GET/POST plataforma/operators` y `DELETE plataforma/operators/:id` se construyen en este bloque; RF-16 (bloque 7) los
  encuentra hechos y les suma la fila de bitácora (`01-spec-RF-16.md` §3 NO y C24). Fuente: Spec §1.5 RF-14 y RF-16;
  confirmado en `issue.md:45` (Respuesta RF-14 · P1).
- **S2** · Sesión de operador = token firmado con el secreto del motor que lleva el id del operador y vence a las 8 h; vale solo si
  el operador existe y está `activo` (así desactivar corta al tiro, C23). No usa `sesiones` (RF-04 la define para usuarios). Salir
  borra la cookie; no hay revocación en el servidor. Aceptado en `issue.md:35`.
- **S3** · `challenge` del primer paso: firmado, de un solo uso al entrar, válido 5 minutos (C14). Aceptado en `issue.md:35`.
- **S4** · Cookie `capabase_op_<pack.id>` con la misma limpieza de caracteres de `sessionCookieName` (diseño §5 línea 165).
- **S5** · Campos de `operadores`: diseño §3 línea 100 (`id, email, nombre, passwordHash, totpSecretoCifrado, totpUltimoPaso,
  codigosRespaldo[] (hash), activo, creado`). El secreto mostrado en `GET setup` es el mismo hasta el alta; cómo se conserva entre
  `GET` y `POST` lo decide el constructor, sin dejarlo en claro en ningún registro (C8). Formato del código de respaldo y emisor
  del `otpauth` (`pack.branding.productName`): del constructor, dentro de C8 y C9. Aceptado en `issue.md:35`.
- **S6** · Llave AES: HKDF del secreto con el que firma el motor (`cfg.secret ?? SESSION_SECRET ?? .data/secret.key`,
  `capabase.ts:166`); en producción es `SESSION_SECRET`. Rotarlo deja ilegibles los TOTP inscritos: otro operador desactiva y
  vuelve a invitar (C23, C20). Aceptado en `issue.md:35`.
- **S7** · Literales reutilizados: M2 (`capabase.ts:273`), M5 (`handler.ts:83`), M6 (RF-05), «La contraseña debe tener al menos 8
  caracteres» (`capabase.ts:246`), «Revisa el correo: no parece válido» (`:245`), «Ya existe una cuenta con ese correo» (`:247`),
  «No puedes quitarte a ti mismo» (`:359`; v0 §7 línea 276: «tu fila sin acciones»), «Origen no permitido» (`handler.ts:88`).
  M7 es literal de la Respuesta RF-14 · P2 (`issue.md:46`).
- **S8** · Límite propio: mismos valores que RF-05 (el diseño §8.2 dice «propio» sin cifras); cuentan los fallos de contraseña y
  de código (el segundo factor es lo que frena la fuerza bruta, diseño §16 línea 617). Clave: correo normalizado + IP en un
  espacio distinto del de los usuarios.
- **S9** · `intentos`, `tokens` y `operadores` son colecciones globales: la lista blanca de RF-03 (b) no las alcanza.
- **S10** · Con `consola`, el arranque escribe una línea propia con el Enlace (la línea del adaptador `consola` de RF-26 sigue sin
  token). Spec RF-14; aceptado en `issue.md:35`.
- **S11** · (Corregido por la Respuesta RF-14 · P2, `issue.md:46`.) Un correo de alta que falla no deja rastro en `avisos` ni se
  reintenta (INT-1 · P7). En `POST plataforma/operators` la respuesta es 502 M7 y el token recién creado se anula (C29); en el
  arranque no hay a quién responder: el arranque sigue, el token se anula y el próximo arranque manda otro (C7, RN-09).
- **S12** · El texto de `alta_operador` vive en `capabase_core/src/avisos/textos.ts` con los demás (RN-06, respuesta INT-1 · P4),
  pero fuera de `TEXTOS_AVISOS`: `01-spec-RF-30.md` C1 y `01-spec-RF-29.md` §3 fijan exactamente 17 eventos.
- **S13** · `capabase_core/docs/PRIVACIDAD.md` no cambia en este bloque: trata los datos de las empresas clientes, y las respuestas
  que nombran quién lo edita en esta tanda (RF-05 · P1 y «RF-08 · PRIVACIDAD», `issue.md:39-40`; RF-16 · P1, `issue.md:48`) no
  nombran a RF-14. Los operadores son personal del dueño del SaaS. Ver §8.
- **S14** · El cuerpo del 201 de `POST plataforma/operators` fuera de `enlace` lo elige el constructor (la respuesta solo fija el
  código, `enlace` con `consola` y que nunca traiga el token con otro proveedor; C20, C30).

## 7. Preguntas abiertas
Ninguna. Las tres de la versión anterior las respondió `smorales-ia` en la segunda ronda: P1 en `issue.md:45` (S1), P2 en
`issue.md:46` (C29, S11) y P3 en `issue.md:47` (C30).

## 8. Fuera de la Spec
- El SVG del código QR que pide `capa_estructura_sass/04-prompts-v0.md` §7 línea 254 (`qrSvg`): sin dependencias, el núcleo entrega
  `otpauth` y la pantalla (tanda C) lo dibuja.
- Un endpoint del «operador actual» para el pie de la barra lateral (v0 §7 línea 249): no está en la Spec ni en el diseño §14.
- `CAPABASE_OPERADOR_EMAIL` y `CAPABASE_OPERADOR_IPS` en `capabase_core/README.md` y en Doppler (diseño §15): la Spec solo las nombra.
- Listar y anular invitaciones de operador pendientes: ni RF-14 ni RF-16 las nombran.
- El texto de `alta_operador`, el 502 M7 y el campo `enlace` con `consola` salen de las respuestas (`issue.md:21`, `:46`, `:47`),
  no de la tabla de Spec §1.7 ni de RF-14: subirlos a la Spec es de `smorales-ia` (esta tarea no toca `docs/_md/`).
- Una línea sobre los datos de los operadores (correo, nombre, hash de contraseña, TOTP cifrado) en
  `capabase_core/docs/PRIVACIDAD.md` §2: ni la Spec ni las respuestas la piden (S13).
