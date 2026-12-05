# Spec · tarea 18 · RF-07 · Recuperar contraseña (bloque 4 «verificación, recuperación e invitaciones»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-07`,
  reescrita con `· respuestas: issue.md`)

## 1. Objetivo
Quien olvidó su contraseña pide por la API un enlace de 1 hora (`POST auth/forgot`) y con él crea una contraseña nueva
(`POST auth/reset`). La respuesta del pedido no revela si el correo existe; un enlace nuevo anula los anteriores;
restablecer cierra todas las sesiones de la persona y le avisa por correo. Solo núcleo (motor, API y pruebas): las
pantallas son de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.3 · **RF-07** (fila 57 de la Spec, leída por el mapa; sin ⚠).
- Spec §1.3 · **RF-09** (tokens de un solo uso: 32 bytes en base64url, solo su SHA-256 guardado, consumo único en un
  `update` atómico, vencido o usado → 410 con un mensaje que ofrece pedir otro, enlaces con `CAPABASE_APP_URL`): lo usa
  esta RF; lo construye `01-spec-RF-09.md` en el mismo bloque 4 (`createToken`, `consumeToken`, `tokenLink`, mensaje M1).
- Spec §1.3 · **RF-04** (sesiones en servidor; «restablecer la contraseña … revoca sus demás sesiones»; la función que
  revoca todas las de un usuario la crea `01-spec-RF-04.md` en `capabase_core/src/auth/sesiones.ts`) · **RF-05**
  (mensaje del login, no cambia) · **RF-06** (correo de verificación, solo dato de partida en C11).
- Spec §1.7 · **RF-25** (`avisos.emitir`, registro y reintentos) · **RF-26** (adaptador `brevo`, pruebas con `fetch`
  simulado) · **RF-27** (recuperar contraseña y contraseña cambiada no se apagan) · **RF-29** (catálogo:
  `recuperar_contrasena` solo por correo, `contrasena_cambiada` por app y correo, destinatario `usuario`) · **RF-30**,
  tabla «Textos de avisos»: filas `recuperar_contrasena` y `contrasena_cambiada` (líneas 109–110 de la Spec; los textos
  no se copian aquí salvo los fragmentos que miden los criterios).
- Spec §1.1 · **RN-06** (textos fijos, español sobrio) · **RN-09** (sin proveedor de correo el sistema funciona igual).
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`), cada una manda sobre lo que traía la spec anterior:
  - INT-1 · P1 (`issue.md:22`, responde RF-07 P1): RF-03 C1 pasa a «contiene»; cada bloque que agrega una ruta pública
    la suma a la lista permitida de esa prueba en su mismo bloque → C15 y la fila de `aislamiento.test.ts` en §4.
  - INT-1 · P4 (`issue.md:25`): RF-30 C11 busca los cuerpos completos de los avisos en `avisos/textos.ts`; este módulo
    no los copia (NO).
  - INT-1 · P6 (`issue.md:27`): el botón del correo `recuperar_contrasena` dice «Crear contraseña nueva» → C1.
  - INT-1 · P7 (`issue.md:28`, responde RF-07 P2): los correos con token no guardan el enlace ni el token en `avisos` y
    no se reintentan; si fallan quedan `fallido` y la persona pide otro enlace; del token se guarda solo su SHA-256 → C5, C14.
  - INT-1 · P8 (`issue.md:29`): `capabase.ts` crece solo con cableado (crear o pasar módulos y delegar) → §4.
  - RF-09 · P5 (`issue.md:31`, responde RF-07 P3): pedir un enlace nuevo del mismo tipo para el mismo correo anula los
    anteriores; queda un solo token vigente → C13.
  - `issue.md:35` («se acepta el supuesto»): RF-07 P4 y RF-09 P1 (el 410 de recuperación es M1 = «Este enlace venció o
    ya se usó. Pide un enlace nuevo.», `01-spec-RF-09.md` S1) → C9–C11; RF-09 P2 y RF-07 S4 (token inexistente o de
    otro tipo → el mismo 410) → C11.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §2 (recuperación vive en `cuentas/`), §3 (colección `tokens` con `tipo`), §6 (filas «Olvidé mi contraseña» y
  «Restablecer»; enlace `…/acceso/restablecer?t=…`), §14 (rutas `POST auth/forgot`, `POST auth/reset`).
- `capa_estructura_sass/04-prompts-v0.md` líneas 117–118 (tras restablecer, la pantalla dice «Tu contraseña cambió.
  Cerramos tus demás sesiones.» con botón «Entrar»: no se abre sesión).
- Specs hermanas leídas: `01-spec-RF-03.md` (`RUTAS` en `capabase_core/src/api/rutas.ts`; `PUBLICAS_PERMITIDAS` en
  `capabase_core/test/aislamiento.test.ts`, su §3 y C1), `01-spec-RF-04.md` (su NO deja aquí «`POST auth/reset` que
  cierra todas las sesiones»), `01-spec-RF-05.md` (su NO deja a RF-07 su propio límite), `01-spec-RF-09.md` (su NO deja
  aquí `POST auth/forgot` con su respuesta fija y su límite, y guardar la contraseña y cerrar las sesiones),
  `01-spec-RF-25.md` (`avisos.reintentar`, S2: el primer envío ocurre al emitir), `01-spec-RF-29.md` (C2, C3),
  `01-spec-RF-30.md` (su NO deja aquí emitir `recuperar_contrasena` y el aviso tras `POST auth/reset`),
  `01-spec-RF-08.md` (S5: `reset-link` usa el mismo token de recuperación y lo consume `POST auth/reset`),
  `01-spec-INT-1.md` (C3, C4: campos `to[0].email`, `subject`, `textContent` y `htmlContent` del correo de Brevo).
- Código medido (FA-48): no existen `auth/forgot`, `auth/reset` ni `capabase_core/src/cuentas/` (Grep `forgot|auth/reset|recuperacion`
  en `capabase_core`: sin resultados). Mensaje de largo mínimo hoy: `capabase.ts:246` y `:304`. 401 de sesión:
  `handler.ts:83`. 401 de login: `capabase.ts:273`. Normalización del correo en el login: `capabase.ts:263`.
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos
  inventados, nunca `idea_base/`).
- Skill `reglas-proyecto`: `src/api/**`, `src/engine/**` y `src/auth/**` (y `src/cuentas/**` en `factory.config.json`)
  son riesgo alto; la prueba del núcleo va en `capabase_core/test/` (gana sobre los tests co-ubicados de `spec-factory`;
  se reporta).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- `POST auth/forgot { email }`, sin sesión: responde siempre 200 con el mismo cuerpo, que contiene el texto literal de
  RF-07 «Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva.», exista o no el correo, y
  aunque el correo venga vacío o mal escrito.
- Si el correo (normalizado sin espacios y en minúsculas, como el login) es de una cuenta: crea un token de recuperación
  de 1 hora (RF-09) y emite el aviso `recuperar_contrasena` a esa persona con el enlace
  `<CAPABASE_APP_URL>/acceso/restablecer?t=<token>`. Si no es de una cuenta: no envía nada.
- Un enlace de recuperación nuevo para el mismo correo anula los tokens de recuperación anteriores aún vigentes: queda
  uno solo (respuesta RF-09 · P5).
- Máximo 3 enlaces por correo por hora: el 4.º pedido dentro de la hora responde igual y no envía nada.
- El token en claro no queda en ningún dato guardado (ni en `tokens` ni en `avisos`): solo su SHA-256 (RF-09). El
  registro del aviso `recuperar_contrasena` no guarda el enlace.
- Si el correo de recuperación falla, su aviso queda `fallido` y no se reintenta; un pedido nuevo envía otro enlace
  (respuesta INT-1 · P7).
- `POST auth/reset { token, password }`, sin sesión: con un token de recuperación vigente y una contraseña de 8 caracteres
  o más, guarda la contraseña nueva, consume el token, revoca todas las sesiones de la persona, emite el aviso
  `contrasena_cambiada` y responde 200 sin abrir sesión (sin `Set-Cookie`).
- Contraseña de menos de 8 caracteres: 400 «La contraseña debe tener al menos 8 caracteres»; no cambia nada y el token
  sigue sirviendo.
- Token vencido (más de 1 h), ya usado, anulado, inexistente o de otro tipo (p. ej. de verificación): 410 con M1; la
  contraseña y las sesiones no cambian.
- Dos `POST auth/reset` simultáneos con el mismo token: uno responde 200 y el otro 410.
- Las dos rutas entran a `RUTAS` (`capabase_core/src/api/rutas.ts`, de RF-03) con `sesion: false` y sin `operador`, y se
  suman a `PUBLICAS_PERMITIDAS` de `capabase_core/test/aislamiento.test.ts` (respuesta INT-1 · P1). La lógica vive en
  `capabase_core/src/cuentas/recuperacion.ts`; `handler.ts` y `capabase.ts` solo delegan o cablean.

**NO**
- Generar el token, guardar su SHA-256, consumirlo de forma atómica, `tokenLink` y el texto M1 del 410: el módulo común
  `capabase_core/src/auth/tokens.ts` (→ #18 RF-09 · Spec §1.3, mismo bloque 4; está en su SÍ). Aquí solo se usa con el
  tipo `recuperacion`; si al construir RF-09 no trae la anulación de los anteriores (C13), se agrega en ese mismo
  módulo (§4), nunca abriendo `tokens` desde `cuentas/` (`01-spec-RF-09.md` C13).
- La función que revoca las sesiones de un usuario (→ #18 RF-04 · Spec §1.3, bloque 2: su §4 la crea en
  `capabase_core/src/auth/sesiones.ts`). Aquí solo se llama.
- `POST team/:id/reset-link` (el enlace que el admin manda a un miembro) (→ #18 RF-08 · Spec §1.3, mismo bloque 4) y
  `POST auth/verify` (→ #18 RF-06 · Spec §1.3, mismo bloque 4): ambos en el SÍ de sus specs.
- El adaptador de correo y `htmlCorreo` (→ #18 RF-26 · Spec §1.7, bloque 3), el catálogo con canales y destinatarios
  (→ #18 RF-29 · Spec §1.7, bloque 3), los textos de los eventos (→ #18 RF-30 · Spec §1.7, bloque 3) y que estos dos
  eventos no se puedan apagar (→ #18 RF-27 · Spec §1.7, bloque 3). Este módulo no copia ningún cuerpo de aviso: los
  textos salen del catálogo al emitir (respuesta INT-1 · P4).
- El registro, la idempotencia y los reintentos genéricos de `avisos` (→ #18 RF-25 · Spec §1.7, bloque 3). Aquí solo que
  `recuperar_contrasena` no se guarde con su enlace ni se reintente (C14); si RF-25 ya lo trae para los correos con
  token, no se toca `avisos.ts`.
- Borrar tokens vencidos (tarea `limpieza`, Spec §1.7 RF-28 → tanda B sin número · recepción «Pedidos hermanos»).
- Las pantallas «olvidé mi contraseña» y «crear contraseña nueva» (Spec §1.9 RF-36 → tanda C sin número · recepción
  «Pedidos hermanos»).
- Un límite por IP o de intentos en `auth/reset` (la Spec no lo pide); cambiar los mensajes del login o de RF-05.
- De `capabase_core/test/aislamiento.test.ts`, todo lo que no sean las 2 claves nuevas de `PUBLICAS_PERMITIDAS`; los
  demás tests de bloques anteriores.
- Métodos del SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md`, `app/api/[...path]/route.ts`
  de los nichos y dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cuentas/recuperacion.ts` | crear | pedir enlace (respuesta única, normalización, límite 3 por correo por hora, aviso `recuperar_contrasena` con `tokenLink`) y restablecer (largo mínimo antes de consumir, `consumeToken` de RF-09, guardar el hash de la contraseña, revocar todas las sesiones, aviso `contrasena_cambiada`) |
| `capabase_core/src/api/rutas.ts` | modificar | `POST auth/forgot` y `POST auth/reset` con `sesion: false` |
| `capabase_core/src/api/handler.ts` | modificar | las dos rutas públicas delegan en el módulo |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: crear o pasar el módulo y delegar (respuesta INT-1 · P8); sin lógica de recuperación |
| `capabase_core/src/auth/tokens.ts` | modificar | (lo crea RF-09 en este bloque) solo si no lo trae ya: al crear un token, anular los vigentes del mismo `tipo` y `email` (C13) |
| `capabase_core/src/avisos/avisos.ts` | modificar | (lo crea RF-25 en el bloque 3) solo si no lo trae ya: un correo con token no guarda el enlace ni se reintenta; si falla queda `fallido` (C5, C14) |
| `capabase_core/test/aislamiento.test.ts` | modificar | sumar `"POST auth/forgot"` y `"POST auth/reset"` a `PUBLICAS_PERMITIDAS`; nada más (C15) |
| `capabase_core/test/recuperacion.test.ts` | crear | pruebas de C1..C15 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-07). Datos comunes, todos inventados: `Capabase` con `FileStore` en `<tmp>/db` (carpeta
temporal), un pack de prueba con `branding.productName` = «Producto Prueba» y `secret: "s"`; antes de crear el motor,
`vi.stubEnv` con `CAPABASE_APP_URL=https://app.prueba.test`, `CORREO_PROVEEDOR=brevo`, `BREVO_API_KEY=clave-falsa-de-prueba`
y `CORREO_REMITENTE=avisos@prueba.test`; `fetch` simulado con `vi.stubGlobal` que responde 201 `{"messageId":"m-1"}`
salvo donde se dice, y anota cada llamada. **Correo** = llamada a `https://api.brevo.com/v3/smtp/email`, con su cuerpo
leído con `JSON.parse`. **Correo de recuperación** = correo con `subject` = «Crea una contraseña nueva»; **correo de
cambio** = correo con `subject` = «Tu contraseña cambió». **ENLACE** = la expresión
`https://app\.prueba\.test/acceso/restablecer\?t=([A-Za-z0-9_-]{43})` sobre `textContent` (el grupo es el token).
**M1** = «Este enlace venció o ya se usó. Pide un enlace nuevo.» (`01-spec-RF-09.md`). Reloj con
`vi.useFakeTimers({ toFake: ["Date"] })` y `vi.setSystemTime`, con T = `2026-12-01T12:00:00.000Z`. Ana se registra a la
hora T con `POST auth/register { orgName: "Estudio Prueba", name: "Ana", email: "ana@example.com", password: "secreta123" }`;
Beto (`beto@example.com`, misma empresa) se inserta directo en `users` con `hashPassword("secreta456")`. Las llamadas van
por `createHandlers(app)` con `Request` estándar, sin cookie salvo que se diga; «esperar el envío» = `vi.waitFor` sobre el
`fetch` simulado (hasta 1 s).

- **C1** · Dado la cuenta de Ana a la hora T · Cuando `POST auth/forgot { email: "ana@example.com" }` · Entonces
  responde 200, el texto de la respuesta contiene «Si el correo está registrado, te enviamos un enlace para crear una
  contraseña nueva.» y, tras esperar el envío, hay exactamente 1 correo de recuperación, con `to[0].email` =
  `ana@example.com`, `textContent` que contiene «Vence en 1 hora.» y una coincidencia de ENLACE, y `htmlContent` que
  contiene «Crear contraseña nueva»
  · **Respuesta:** issue.md §Respuestas INT-1 · P6 (texto del botón)
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C1 · pedir el enlace envía el correo de recuperación»
- **C2** · Dado la cuenta de Ana y ningún correo de recuperación · Cuando `POST auth/forgot` con
  `{ email: "nadie@example.com" }`, con `{ email: "no-es-correo" }` y con `{}` · Entonces las tres responden 200 con un
  texto de respuesta idéntico, carácter por carácter, al de C1, y tras 1 s no hay ningún correo de recuperación
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C2 · la respuesta no revela si el correo existe»
- **C3** · Dado la cuenta de Ana · Cuando `POST auth/forgot { email: "  ANA@Example.COM " }` · Entonces tras esperar el
  envío hay 1 correo de recuperación con `to[0].email` = `ana@example.com`
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C3 · el correo se normaliza como en el login»
- **C4** · Dado Ana y Beto · Cuando se pide `POST auth/forgot` para Ana a T, T+10 min, T+20 min y T+30 min, para Beto a
  T+30 min y otra vez para Ana a T+2 h · Entonces las seis responden 200 con el mismo texto de C1; los correos de
  recuperación con `to[0].email` = `ana@example.com` son 3 tras el pedido de T+30 min y 4 tras el de T+2 h; y hay 1 con
  `to[0].email` = `beto@example.com`
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C4 · máximo 3 enlaces por correo por hora»
- **C5** · Dado el correo de recuperación de C1 y su token `t` (grupo de ENLACE) · Cuando se leen todos los archivos de
  `<tmp>/db` · Entonces ninguno contiene `t` ni `acceso/restablecer`, y al menos uno contiene el SHA-256 en hexadecimal de
  `t` (`createHash("sha256").update(t).digest("hex")`)
  · **Respuesta:** issue.md §Respuestas INT-1 · P7 (ni el enlace ni el token en `avisos`)
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C5 · ni el token ni el enlace quedan guardados»
- **C6** · Dado Ana con dos sesiones S1 y S2 (dos `POST auth/login` con `secreta123`) y el token `t` de C1 · Cuando
  `POST auth/reset { token: t, password: "clave-nueva-1" }` · Entonces responde 200 sin cabecera `set-cookie`;
  `GET auth/me` con la cookie de S1 y con la de S2 responde 401 con `error` = «Tu sesión terminó. Vuelve a entrar.»;
  `POST auth/login` con `secreta123` responde 401 con `error` = «El correo o la contraseña no coinciden» y con
  `clave-nueva-1` responde 200
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C6 · restablecer cambia la contraseña y cierra todas las sesiones»
- **C7** · Dado el estado de C6 justo antes del `POST auth/reset` y ningún correo de cambio · Cuando se hace ese
  `POST auth/reset` · Entonces tras esperar el envío hay exactamente 1 correo de cambio, con `to[0].email` =
  `ana@example.com` y `textContent` que contiene «Cerramos tus demás sesiones.»; y la colección `avisos`
  (`app.store.collection("avisos").find()`) tiene un registro con `evento: "contrasena_cambiada"`, `canal: "app"` y el
  `uid` de Ana
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C7 · restablecer avisa por correo y en la app»
- **C8** · Dado Ana con la sesión S1 y el token `t` de C1 · Cuando `POST auth/reset { token: t, password: "corta12" }`
  (7 caracteres) y después `POST auth/reset { token: t, password: "clave-nueva-1" }` · Entonces el primero responde 400
  con `error` = «La contraseña debe tener al menos 8 caracteres» y, entre los dos, `GET auth/me` con S1 responde 200,
  `POST auth/login` con `secreta123` responde 200 y no hay correo de cambio; el segundo responde 200
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C8 · contraseña corta no consume el token»
- **C9** · Dado el estado final de C6 (token `t` ya usado) · Cuando `POST auth/reset { token: t, password:
  "otra-clave-2" }` · Entonces responde 410 con `error` = M1, y `POST auth/login` con `clave-nueva-1` sigue respondiendo
  200 y con `otra-clave-2` responde 401
  · **Respuesta:** issue.md §Respuestas (línea «se acepta el supuesto»: RF-07 P4 y RF-09 P1 → M1)
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C9 · un token usado responde 410»
- **C10** · Dado, en dos casos aparte (cada uno con la cuenta de Ana recién creada), el token `t` de un
  `POST auth/forgot` hecho a la hora T · Cuando en el caso A se llama `POST auth/reset { token: t, password:
  "clave-nueva-1" }` a T+60 min+1 s, y en el caso B la misma llamada a T+59 min · Entonces A responde 410 con `error` = M1
  y `POST auth/login` con `secreta123` sigue en 200; B responde 200
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C10 · el enlace vence a la hora»
- **C11** · Dado la cuenta de Ana con su sesión S1 y el token de su correo de verificación (el correo con `subject` =
  «Confirma tu correo», grupo de `\?t=([A-Za-z0-9_-]{43})` sobre su `textContent`) · Cuando `POST auth/reset` con ese
  token y `password: "clave-nueva-1"`, y luego con `token: "x".repeat(43)` y la misma contraseña · Entonces ambas
  responden 410 con `error` = M1, `GET auth/me` con S1 sigue en 200 y `POST auth/login` con `secreta123` sigue en 200
  · **Respuesta:** issue.md §Respuestas (línea «se acepta el supuesto»: RF-07 S4 y RF-09 P2)
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C11 · un token inexistente o de otro tipo no restablece»
- **C12** · Dado un `Capabase` con `new PostgresStore(db)` sobre PGlite, la cuenta de Ana y el token `t` de un
  `POST auth/forgot` · Cuando se envían a la vez (`Promise.all`) `POST auth/reset { token: t, password:
  "clave-nueva-A" }` y `POST auth/reset { token: t, password: "clave-nueva-B" }` · Entonces los estados son exactamente
  un 200 y un 410; `POST auth/login` responde 200 con la contraseña de la llamada que respondió 200 y 401 con la otra; y
  tras esperar el envío hay exactamente 1 correo de cambio
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C12 · el mismo token no sirve dos veces a la vez»
- **C13** · Dado la cuenta de Ana, el token `t1` de un `POST auth/forgot` a la hora T y el token `t2` de otro
  `POST auth/forgot` para el mismo correo a T+5 min · Cuando a T+6 min se llama `POST auth/reset { token: t1, password:
  "clave-nueva-1" }` y después `POST auth/reset { token: t2, password: "clave-nueva-2" }` · Entonces `t1` ≠ `t2`; la
  primera responde 410 con `error` = M1 y, entre las dos, `POST auth/login` con `secreta123` responde 200; la segunda
  responde 200 y `POST auth/login` con `clave-nueva-2` responde 200
  · **Respuesta:** issue.md §Respuestas RF-09 · P5
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C13 · un enlace nuevo anula los anteriores»
- **C14** · Dado la cuenta de Ana y el `fetch` simulado respondiendo 500 a toda llamada · Cuando `POST auth/forgot
  { email: "ana@example.com" }` a la hora T; después el `fetch` pasa a responder 201 y se llama
  `await app.avisos.reintentar(<T + 2 h>)` (en el tipo de fecha que fija `01-spec-RF-25.md`); y a T+2 h+1 min otro
  `POST auth/forgot` para el mismo correo · Entonces el primer pedido responde 200 con el texto de C1; antes del
  reintento la colección `avisos` tiene exactamente 1 registro con `evento: "recuperar_contrasena"`, con
  `estado: "fallido"`, y su `JSON.stringify` no contiene `acceso/restablecer` ni el token del primer correo de
  recuperación (grupo de ENLACE de esa llamada al `fetch`); el reintento no agrega ninguna llamada al `fetch`; y el
  segundo pedido agrega exactamente 1 correo de recuperación cuyo token es distinto del primero y con el que
  `POST auth/reset { token, password: "clave-nueva-1" }` responde 200
  · **Respuesta:** issue.md §Respuestas INT-1 · P7
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C14 · un correo de recuperación fallido no se reintenta»
- **C15** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` y `PUBLICAS_PERMITIDAS` de
  `capabase_core/test/aislamiento.test.ts` · Cuando la prueba busca en `RUTAS` y se corre la prueba de aislamiento ·
  Entonces `RUTAS` trae `{ metodo: "POST", patron: "auth/forgot", sesion: false }` y `{ metodo: "POST", patron:
  "auth/reset", sesion: false }`, ninguna de las dos con `operador: true`; en C1 y C6 ninguna de las dos respondió 401
  sin cookie; y `capabase_core/test/aislamiento.test.ts` › «C1 · RUTAS contiene las rutas de hoy y ninguna pública
  fuera de la lista» pasa en verde en sus dos variantes (FileStore y PostgresStore)
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C15 · las rutas de recuperación son públicas y están en la lista permitida»
  y `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` con código de salida 0

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base registros en `tokens` (RF-09; anular un token vigente es irreversible),
  avisos en `avisos`, el `passwordHash` de un usuario y la revocación de sus sesiones. Lo irreversible es el correo
  enviado: las pruebas usan solo `fetch` simulado; en `dev`, sin `CORREO_PROVEEDOR`, el adaptador es `consola` y no envía
  (RF-26, RN-09). Ninguna escritura al orquestador.
- **Riesgo de seguridad:** la respuesta única (C2) evita revelar qué correos tienen cuenta; el token en claro solo viaja
  en el correo (C5, C14); un enlace filtrado deja de valer al pedir otro (C13); el log y Sentry nunca llevan el token ni
  el correo completo (RF-26, skill `stack-app` §Sentry). Tiempo de respuesta distinto según exista o no el correo: no lo
  fija la Spec (§8).
- **Nivel esperado: alto.** `capabase_core/src/api/**`, `capabase_core/src/engine/**`, `capabase_core/src/auth/**` y
  `capabase_core/src/cuentas/**` están en `riesgo.reglas_proyecto` de `factory.config.json` (skill `reglas-proyecto`
  §revisor-riesgo). Ya es el máximo; nunca auto-merge.
- **S1** · El enlace es `<CAPABASE_APP_URL>/acceso/restablecer?t=<token>`: RF-09 fija `CAPABASE_APP_URL`; la ruta sale del
  diseño §6 y de `tokenLink` de `01-spec-RF-09.md` (C10).
- **S2** · El token tiene 43 caracteres base64url sin relleno (32 bytes, RF-09).
- **S3** · Restablecer no abre sesión: RF-07 no lo pide (RF-08 sí lo dice para aceptar una invitación) y la pantalla
  termina con el botón «Entrar» (`04-prompts-v0.md` línea 118). La respuesta 200 es `{ ok: true }`, como las demás
  acciones de `handler.ts`.
- **S4** · Una contraseña corta se rechaza antes de consumir el token (C8): RF-09 consume el token al usarlo y el diseño §6
  pide «mínimo 8 caracteres, como hoy» (`capabase.ts:246`, mismo literal).
- **S5** · El límite de 3 por hora cuenta los enlaces enviados al correo normalizado en la hora móvil previa; C4 y C14
  usan tiempos que dan lo mismo si se cuentan también los pedidos no enviados o los fallidos.
- **S6** · El aviso de cambio va por `avisos.emitir` (RF-25) con el texto de `contrasena_cambiada` (RF-30) y los canales
  del catálogo (RF-29 C3: app y correo); cada pedido de enlace es una ocurrencia propia para la clave de idempotencia
  (`01-spec-RF-25.md`). El texto dice «Cerramos tus demás sesiones.» aunque RF-07 cierra todas: al restablecer sin
  sesión, todas son «las demás».
- **S7** · RF-09, RF-06 (mismo bloque 4) y RF-25, RF-26, RF-29 y RF-30 (bloque 3) están construidos cuando corre esta
  prueba; `app.avisos` existe en el motor (`01-spec-RF-29.md` C11).
- **S8** · La anulación de C13 vale por `tipo` y `email`: también anula un token de recuperación que haya enviado
  `POST team/:id/reset-link` (RF-08 S5) al mismo correo, porque es el mismo tipo (respuesta RF-09 · P5: «mismo tipo para
  el mismo correo»).

## 7. Preguntas abiertas
- P1 · ¿Un correo de recuperación que falló cuenta para el máximo de 3 por correo por hora? Ningún criterio lo fija
  (S5) · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-07 («envía un enlace … máximo 3 por correo por hora») y la
  respuesta INT-1 · P7.

## 8. Fuera de la Spec
- Una entrada en la bitácora de la empresa al restablecer (hoy `updateProfile` anota «contraseña cambiada»): RF-07 no la
  pide.
- Igualar el tiempo de respuesta de `auth/forgot` exista o no el correo.
- Marcar el correo como verificado al restablecer, o liberar el bloqueo de intentos de RF-05: la Spec no lo dice.
- Métodos del SDK y su entrada en `capabase_core/docs/CONTRATO-UI.md` (diseño §14; el issue acota a «API, motor y pruebas»).
