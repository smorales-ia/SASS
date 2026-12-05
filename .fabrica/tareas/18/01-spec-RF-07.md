# Spec · tarea 18 · RF-07 · Recuperar contraseña (bloque 4 «verificación, recuperación e invitaciones»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-07`,
  reescrita entera con `· respuestas: issue.md`, primera y segunda ronda). La numeración C1..C15 de la versión anterior
  se conserva (`01-spec-INT-1.md` cita RF-07 C5, C6, C7 y C15); la segunda ronda suma C16 y C17.

## 1. Objetivo
Quien olvidó su contraseña pide por la API un enlace de 1 hora (`POST auth/forgot`) y con él crea una contraseña nueva
(`POST auth/reset`). La respuesta del pedido no revela si el correo existe; hay como mucho 3 enlaces por correo por hora;
un enlace nuevo anula los anteriores; restablecer cierra todas las sesiones de la persona y le avisa por correo. Solo
núcleo (motor, API y pruebas): las pantallas son de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.3 · **RF-07** (fila 57 de la Spec, leída por el mapa; sin ⚠).
- Spec §1.3 · **RF-09** (tokens de un solo uso: 32 bytes en base64url, solo su SHA-256 guardado, consumo único en un
  `update` atómico, vencido o usado → 410 con un mensaje que ofrece pedir otro, enlaces con `CAPABASE_APP_URL`): lo usa
  esta RF; lo construye `01-spec-RF-09.md` en el mismo bloque 4 (`createToken` con la anulación de los anteriores,
  `consumeToken`, `tokenLink`, mensaje M1; su C13: solo `capabase_core/src/auth/tokens.ts` abre la colección `tokens`).
- Spec §1.3 · **RF-04** (sesiones en servidor; «restablecer la contraseña … revoca sus demás sesiones»; la función que
  revoca todas las de un usuario la crea `01-spec-RF-04.md` §4 en `capabase_core/src/auth/sesiones.ts`) · **RF-05**
  (mensaje del login, no cambia) · **RF-06** (correo de verificación, solo dato de partida en C11).
- Spec §1.7 · **RF-25** (`avisos.emitir`, registro y reintentos) · **RF-26** (adaptador `brevo`, `htmlCorreo` y
  `botonCorreo`, pruebas con `fetch` simulado) · **RF-27** (recuperar contraseña y contraseña cambiada no se apagan) ·
  **RF-29** (catálogo: `recuperar_contrasena` solo por correo, `contrasena_cambiada` por app y correo) · **RF-30**, tabla
  «Textos de avisos»: filas `recuperar_contrasena` y `contrasena_cambiada` (líneas 109–110 de la Spec; aquí solo los
  fragmentos que miden los criterios).
- Spec §1.1 · **RN-06** (textos fijos, español sobrio) · **RN-08** (un correo, una sola cuenta) · **RN-09** (sin
  proveedor de correo el sistema funciona igual).
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`); cada una manda sobre lo que traía la spec anterior:
  - Segunda ronda · **RF-07 · P1** (`issue.md:43`): el máximo de 3 por correo por hora cuenta los tokens `recuperacion`
    creados para ese correo normalizado en la hora móvil previa, sea cual sea el resultado del envío (enviado, `fallido`
    o anulado después); no cuentan los pedidos que el propio límite rechaza ni los de correos sin cuenta → C16, C17 y la
    fila de `tokens.ts` en §4; reemplaza el S5 anterior y la P1 anterior sale de §7.
  - Segunda ronda · RF-08 · P1 (`issue.md:44`): `recuperacion` sigue anulando por tipo y correo (solo `invitacion` mira
    además la empresa) → C13 y S8.
  - Segunda ronda · RF-26 · P1 (`issue.md:41`): `htmlCorreo(asunto, cuerpo, boton?, producto?)`; `emitir` pasa siempre
    `pack.branding.productName`; los textos del botón viven en `botonCorreo` de `avisos/correo.ts` → C1 y el NO.
  - INT-1 · P1 (`issue.md:22`): RF-03 C1 pasa a «contiene»; cada bloque que agrega una ruta pública la suma a la lista
    permitida de esa prueba en su mismo bloque → C15 y la fila de `aislamiento.test.ts` en §4.
  - INT-1 · P4 (`issue.md:25`): los cuerpos completos de los avisos viven solo en `avisos/textos.ts` → NO.
  - INT-1 · P6 (`issue.md:27`): el botón del correo `recuperar_contrasena` dice «Crear contraseña nueva» → C1.
  - INT-1 · P7 (`issue.md:28`): los correos con token no guardan el enlace ni el token en `avisos` y no se reintentan; si
    fallan quedan `fallido` y la persona pide otro enlace; del token se guarda solo su SHA-256 → C5, C14.
  - INT-1 · P8 (`issue.md:29`): `capabase.ts` crece solo con cableado → §4.
  - RF-25 · P2 (`issue.md:34`): la baja de la empresa borra sus `tokens` → C5 (el token lleva `uid` y `oid`).
  - RF-09 · P5 (`issue.md:31`): pedir un enlace nuevo del mismo tipo para el mismo correo anula los anteriores; queda un
    solo token vigente → C13.
  - `issue.md:35` y `issue.md:49` («se acepta el supuesto»): M1 como texto del 410 (RF-09 S1) → C9–C11; token
    inexistente o de otro tipo → el mismo 410 (RF-09 S9) → C11; los demás supuestos de §6.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §2 (recuperación vive en `cuentas/`), §3 (colección `tokens` con `tipo` y `creado`), §6 (filas «Olvidé mi contraseña» y
  «Restablecer»; enlace `…/acceso/restablecer?t=…`), §14 (rutas `POST auth/forgot`, `POST auth/reset`).
- `capa_estructura_sass/04-prompts-v0.md` líneas 117–118 (tras restablecer, la pantalla dice «Tu contraseña cambió.
  Cerramos tus demás sesiones.» con botón «Entrar»: no se abre sesión).
- Specs hermanas leídas (5-dic-2026, tras la segunda ronda): `01-spec-RF-03.md` (SÍ: `PUBLICAS_PERMITIDAS` en
  `capabase_core/test/aislamiento.test.ts`, C1; NO deja a RF-07 sus rutas públicas), `01-spec-RF-04.md` (NO deja aquí
  «`POST auth/reset` que cierra todas las sesiones»; §4: «revocar todas de un usuario»), `01-spec-RF-05.md` (NO deja a
  RF-07 su propio límite), `01-spec-RF-09.md` (NO deja aquí `POST auth/forgot` con su respuesta fija y su límite, y
  guardar la contraseña y cerrar las sesiones; C13, C14; S7), `01-spec-RF-02.md` (S5: el conteo de RF-07 · P1 va con el
  filtro `{ tipo, email }` y la hora móvil en el predicado), `01-spec-RF-25.md` (SÍ y C17, C18: un correo con token no
  guarda el enlace y no se reintenta; `avisos.reintentar(ahora: Date)`; S2), `01-spec-RF-26.md` (`botonCorreo`; su grep
  de la línea 226: el texto del botón solo en `correo.ts`), `01-spec-RF-29.md` (C2, C3), `01-spec-RF-30.md` (NO deja aquí
  emitir `recuperar_contrasena` y el aviso tras `POST auth/reset`), `01-spec-RF-08.md` (S5: `reset-link` crea un token
  `recuperacion` y lo consume `POST auth/reset`), `01-spec-INT-1.md` (C3, C4: campos `to[0].email`, `subject`,
  `textContent` y `htmlContent` del correo de Brevo). Lo que las demás specs dejan a RF-07 está en el SÍ.
- Código medido (FA-48, 5-dic-2026): no existen `auth/forgot`, `auth/reset`, `capabase_core/src/cuentas/`,
  `capabase_core/src/auth/tokens.ts` ni `capabase_core/src/api/rutas.ts` (Grep `forgot|auth/reset|recuperacion` en
  `capabase_core`: sin resultados). Mensaje de largo mínimo hoy: `capabase.ts:246` y `:304`. 401 de sesión:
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
  RF-07 «Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva.», exista o no el correo,
  aunque el correo venga vacío o mal escrito y aunque el límite rechace el pedido.
- Si el correo (normalizado sin espacios y en minúsculas, como el login) es de una cuenta y el límite lo permite: crea un
  token `recuperacion` de 1 hora (RF-09) con el `uid` y el `oid` de la persona, y emite el aviso `recuperar_contrasena` a
  esa persona con el enlace `<CAPABASE_APP_URL>/acceso/restablecer?t=<token>`. Si no es de una cuenta: no crea token ni
  envía nada.
- Límite: si para ese correo normalizado ya hay 3 o más tokens `recuperacion` con `creado` dentro de la hora móvil
  previa, sean vigentes, usados, anulados o vencidos, y cualquiera haya sido el resultado de su envío, el pedido
  responde igual, no crea token y no envía nada (respuesta RF-07 · P1). Un pedido rechazado no deja rastro que cuente.
- El conteo se hace con una función de `capabase_core/src/auth/tokens.ts` (único módulo que abre `tokens`, RF-09 C13),
  con el filtro de igualdad `{ tipo, email }` de RF-02 y la hora en el predicado (`01-spec-RF-02.md` S5).
- Un enlace de recuperación nuevo para el mismo correo anula los tokens `recuperacion` anteriores aún vigentes: queda uno
  solo (respuesta RF-09 · P5; lo hace `createToken` de RF-09).
- El token en claro no queda en ningún dato guardado (ni en `tokens` ni en `avisos`): solo su SHA-256. El registro del
  aviso `recuperar_contrasena` no guarda el enlace.
- Si el correo de recuperación falla, su aviso queda `fallido` y no se reintenta; un pedido nuevo (si el límite lo
  permite) envía otro enlace (respuesta INT-1 · P7).
- `POST auth/reset { token, password }`, sin sesión: con un token `recuperacion` vigente y una contraseña de 8 caracteres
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
- Generar el token, guardar su SHA-256, anular los anteriores al crear, consumirlo de forma atómica, `tokenLink` y el
  texto M1 del 410: `capabase_core/src/auth/tokens.ts` (→ #18 RF-09 · Spec §1.3, mismo bloque 4; está en su SÍ). De ese
  módulo, esta RF solo suma la función de conteo (§4) y no abre `tokens` desde `cuentas/`.
- La función que revoca las sesiones de un usuario (→ #18 RF-04 · Spec §1.3, bloque 2: su §4 la crea en
  `capabase_core/src/auth/sesiones.ts`). Aquí solo se llama.
- `POST team/:id/reset-link` (el enlace que el admin manda a un miembro) (→ #18 RF-08 · Spec §1.3, mismo bloque 4) y
  `POST auth/verify` (→ #18 RF-06 · Spec §1.3, mismo bloque 4): ambos en el SÍ de sus specs.
- El adaptador de correo, `htmlCorreo` y `botonCorreo` (→ #18 RF-26 · Spec §1.7, bloque 3), el catálogo con canales y
  destinatarios (→ #18 RF-29 · Spec §1.7, bloque 3), los textos de los eventos (→ #18 RF-30 · Spec §1.7, bloque 3) y que
  estos dos eventos no se puedan apagar (→ #18 RF-27 · Spec §1.7, bloque 3). Este módulo no copia ningún cuerpo de aviso
  ni el texto del botón (respuestas INT-1 · P4 y RF-26 · P1).
- El registro de `avisos`, que un correo con token no guarde su enlace ni se reintente, y los reintentos genéricos
  (→ #18 RF-25 · Spec §1.7, bloque 3; su SÍ y sus C17, C18). Aquí no se toca `capabase_core/src/avisos/avisos.ts`.
- Borrar los tokens de una empresa dada de baja (→ #18 RF-09 · Spec §1.3, su C16, C17) y borrar tokens vencidos (tarea
  `limpieza`, Spec §1.7 RF-28 → tanda B sin número · recepción «Pedidos hermanos»).
- Las pantallas «olvidé mi contraseña» y «crear contraseña nueva» (Spec §1.9 RF-36 → tanda C sin número · recepción
  «Pedidos hermanos»).
- Un límite por IP o de intentos en `auth/reset` (la Spec no lo pide); cambiar los mensajes del login o de RF-05.
- De `capabase_core/test/aislamiento.test.ts`, todo lo que no sean las 2 claves nuevas de `PUBLICAS_PERMITIDAS`; los
  demás tests de bloques anteriores.
- Métodos del SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md`,
  `capabase_core/docs/PRIVACIDAD.md`, `app/api/[...path]/route.ts` de los nichos y dependencias nuevas.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cuentas/recuperacion.ts` | crear | pedir enlace (respuesta única, normalización, límite de 3 por correo por hora con la función de conteo, token con `uid` y `oid`, aviso `recuperar_contrasena` con `tokenLink`) y restablecer (largo mínimo antes de consumir, `consumeToken` de RF-09, guardar el hash de la contraseña, revocar todas las sesiones, aviso `contrasena_cambiada`) |
| `capabase_core/src/auth/tokens.ts` | modificar | (lo crea RF-09 en este bloque) sumar una función que cuenta los tokens de un `tipo` y un `email` con `creado` posterior a una hora dada, sin mirar `usado`, `anulado` ni `expira` (respuesta RF-07 · P1) |
| `capabase_core/src/api/rutas.ts` | modificar | `POST auth/forgot` y `POST auth/reset` con `sesion: false` |
| `capabase_core/src/api/handler.ts` | modificar | las dos rutas públicas delegan en el módulo |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: crear o pasar el módulo y delegar (respuesta INT-1 · P8); sin lógica de recuperación |
| `capabase_core/test/aislamiento.test.ts` | modificar | sumar `"POST auth/forgot"` y `"POST auth/reset"` a `PUBLICAS_PERMITIDAS`; nada más (C15) |
| `capabase_core/test/recuperacion.test.ts` | crear | pruebas de C1..C17 |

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
**M1** = «Este enlace venció o ya se usó. Pide un enlace nuevo.» (`01-spec-RF-09.md`). **TEXTO** = el texto de la
respuesta 200 de C1. **Tokens de X** = los registros de `app.store.collection("tokens").find()` con `tipo:
"recuperacion"` y `email` = X. Reloj con `vi.useFakeTimers({ toFake: ["Date"] })` y `vi.setSystemTime`, con T =
`2026-12-01T12:00:00.000Z`. Ana se registra a la hora T con `POST auth/register { orgName: "Estudio Prueba", name: "Ana",
email: "ana@example.com", password: "secreta123" }`; Beto (`beto@example.com`, misma empresa) se inserta directo en
`users` con `hashPassword("secreta456")`. Las llamadas van por `createHandlers(app)` con `Request` estándar, sin cookie
salvo que se diga; «esperar el envío» = `vi.waitFor` sobre el `fetch` simulado (hasta 1 s).

- **C1** · Dado la cuenta de Ana a la hora T · Cuando `POST auth/forgot { email: "ana@example.com" }` · Entonces
  responde 200, el texto de la respuesta contiene «Si el correo está registrado, te enviamos un enlace para crear una
  contraseña nueva.» y, tras esperar el envío, hay exactamente 1 correo de recuperación, con `to[0].email` =
  `ana@example.com`, `textContent` que contiene «Vence en 1 hora.» y una coincidencia de ENLACE, y `htmlContent` que
  contiene «Crear contraseña nueva» y «Producto Prueba»
  · **Respuesta:** issue.md §Respuestas INT-1 · P6 (texto del botón) y RF-26 · P1 (producto en el HTML)
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C1 · pedir el enlace envía el correo de recuperación»
- **C2** · Dado la cuenta de Ana y ningún correo de recuperación · Cuando `POST auth/forgot` con
  `{ email: "nadie@example.com" }`, con `{ email: "no-es-correo" }` y con `{}` · Entonces las tres responden 200 con un
  texto de respuesta idéntico, carácter por carácter, a TEXTO; tras 1 s no hay ningún correo de recuperación; y los
  tokens de `nadie@example.com` son 0
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C2 · la respuesta no revela si el correo existe»
- **C3** · Dado la cuenta de Ana · Cuando `POST auth/forgot { email: "  ANA@Example.COM " }` · Entonces tras esperar el
  envío hay 1 correo de recuperación con `to[0].email` = `ana@example.com`
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C3 · el correo se normaliza como en el login»
- **C4** · Dado Ana y Beto · Cuando se pide `POST auth/forgot` para Ana a T, T+10 min, T+20 min y T+30 min, para Beto a
  T+30 min y otra vez para Ana a T+2 h · Entonces las seis responden 200 con TEXTO; los correos de recuperación con
  `to[0].email` = `ana@example.com` son 3 tras el pedido de T+30 min y 4 tras el de T+2 h; y hay 1 con `to[0].email` =
  `beto@example.com`
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C4 · máximo 3 enlaces por correo por hora»
- **C5** · Dado el correo de recuperación de C1 y su token `t` (grupo de ENLACE) · Cuando se leen todos los archivos de
  `<tmp>/db` y los tokens de `ana@example.com` · Entonces ningún archivo contiene `t` ni `acceso/restablecer`; al menos
  uno contiene el SHA-256 en hexadecimal de `t` (`createHash("sha256").update(t).digest("hex")`); y hay exactamente 1
  token de `ana@example.com`, con `uid` = el `id` de Ana y `oid` = su empresa (los de `GET auth/me` con su cookie)
  · **Respuesta:** issue.md §Respuestas INT-1 · P7 (ni el enlace ni el token en `avisos`) y RF-25 · P2 (`uid` y `oid`
  para la baja)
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
  · **Respuesta:** issue.md §Respuestas (línea «se acepta el supuesto»: M1 de `01-spec-RF-09.md` S1)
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
  · **Respuesta:** issue.md §Respuestas (línea «se acepta el supuesto»: `01-spec-RF-09.md` S9)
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
  · **Respuesta:** issue.md §Respuestas RF-09 · P5 y RF-08 · P1 (segunda ronda: `recuperacion` anula por tipo y correo)
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C13 · un enlace nuevo anula los anteriores»
- **C14** · Dado la cuenta de Ana y el `fetch` simulado respondiendo 500 a toda llamada · Cuando `POST auth/forgot
  { email: "ana@example.com" }` a la hora T; después el `fetch` pasa a responder 201 y se llama
  `await app.avisos.reintentar(new Date(<T + 2 h>))`; y a T+2 h+1 min otro `POST auth/forgot` para el mismo correo ·
  Entonces el primer pedido responde 200 con TEXTO; antes del reintento la colección `avisos` tiene exactamente 1 registro
  con `evento: "recuperar_contrasena"`, con `estado: "fallido"`, y su `JSON.stringify` no contiene `acceso/restablecer`
  ni el token del primer correo de recuperación (grupo de ENLACE de esa llamada al `fetch`); el reintento no agrega
  ninguna llamada al `fetch`; y el segundo pedido agrega exactamente 1 correo de recuperación cuyo token es distinto del
  primero y con el que `POST auth/reset { token, password: "clave-nueva-1" }` responde 200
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
- **C16** · Dado la cuenta de Ana y el `fetch` simulado que responde 500 al primer correo de recuperación y 201 a todo lo
  demás · Cuando se pide `POST auth/forgot { email: "ana@example.com" }` a T (su correo falla), T+10 min, T+20 min,
  T+30 min, T+50 min y T+60 min+1 s · Entonces las seis responden 200 con TEXTO; tras esperar el envío de cada una, el
  `fetch` suma un correo de recuperación por cada pedido de T, T+10 min, T+20 min y T+60 min+1 s, y ninguno por los de
  T+30 min y T+50 min (4 correos de recuperación en total, contando el que falló); justo después del pedido de T+50 min
  los tokens de `ana@example.com` son exactamente 3 (los de T y T+10 min con `anulado` verdadero); y el token del correo
  de T+60 min+1 s responde 200 en `POST auth/reset { token, password: "clave-nueva-1" }`
  · **Respuesta:** issue.md §Respuestas RF-07 · P1 (segunda ronda: cuentan el fallido y los anulados; no cuentan los
  pedidos que el límite rechaza)
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C16 · el límite cuenta los tokens creados en la hora, también fallidos y anulados»
- **C17** · Dado la cuenta de Ana y ninguna cuenta con `carla@example.com` · Cuando se pide `POST auth/forgot { email:
  "carla@example.com" }` a T, T+1 min y T+2 min; a T+5 min se registra `POST auth/register { orgName: "Estudio Otro",
  name: "Carla", email: "carla@example.com", password: "secreta789" }`; y se pide otra vez `POST auth/forgot` para
  `carla@example.com` a T+10 min, T+15 min y T+20 min · Entonces los seis pedidos responden 200 con TEXTO; antes del
  registro no hay ningún correo de recuperación y los tokens de `carla@example.com` son 0; y tras esperar el envío de los
  tres últimos hay exactamente 3 correos de recuperación con `to[0].email` = `carla@example.com`
  · **Respuesta:** issue.md §Respuestas RF-07 · P1 (segunda ronda: los pedidos de correos sin cuenta no crean token y no
  cuentan)
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C17 · los pedidos para un correo sin cuenta no cuentan»

Camino de error: el 400 de C8 y el 410 con M1 de C9, C10, C11, C12 y C13, siempre sin cambiar la contraseña ni las
sesiones; el correo que falla de C14 y C16 no cambia la respuesta. No hay pantalla en esta RF: la Regla D no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base registros en `tokens` (RF-09; anular un token vigente es irreversible),
  avisos en `avisos`, el `passwordHash` de un usuario y la revocación de sus sesiones (irreversible: la persona vuelve a
  entrar). Lo irreversible fuera de la base es el correo enviado: las pruebas usan solo `fetch` simulado; en `dev`, sin
  `CORREO_PROVEEDOR`, el adaptador es `consola` y no envía (RF-26, RN-09). Ninguna escritura al orquestador.
- **Riesgo de seguridad:** la respuesta única (C2, C16, C17) evita revelar qué correos tienen cuenta y cuándo se llegó
  al límite; el token en claro solo viaja en el correo (C5, C14); un enlace filtrado deja de valer al pedir otro (C13);
  el límite de C16 frena el envío masivo a una casilla; el log y Sentry nunca llevan el token ni el correo completo
  (RF-26, skill `stack-app` §Sentry). Tiempo de respuesta distinto según exista o no el correo: no lo fija la Spec (§8).
- **Nivel esperado: alto.** `capabase_core/src/api/**`, `capabase_core/src/engine/**`, `capabase_core/src/auth/**` y
  `capabase_core/src/cuentas/**` están en `riesgo.reglas_proyecto` de `factory.config.json` (skill `reglas-proyecto`
  §revisor-riesgo). Ya es el máximo; nunca auto-merge.
- **S1** · El enlace es `<CAPABASE_APP_URL>/acceso/restablecer?t=<token>`: RF-09 fija `CAPABASE_APP_URL`; la ruta sale del
  diseño §6 y de `tokenLink` de `01-spec-RF-09.md` (C10). Fuente: `issue.md:35`.
- **S2** · El token tiene 43 caracteres base64url sin relleno (32 bytes, RF-09).
- **S3** · Restablecer no abre sesión: RF-07 no lo pide (RF-08 sí lo dice para aceptar una invitación) y la pantalla
  termina con el botón «Entrar» (`04-prompts-v0.md` línea 118). La respuesta 200 es `{ ok: true }`, como las demás
  acciones de `handler.ts`. Fuente: `issue.md:35`.
- **S4** · Una contraseña corta se rechaza antes de consumir el token (C8): RF-09 consume el token al usarlo y el diseño §6
  pide «mínimo 8 caracteres, como hoy» (`capabase.ts:246`, mismo literal). Fuente: `issue.md:35`.
- **S5** · «Hora móvil previa» = `creado` estrictamente posterior a ahora − 1 h. C16 no mide el borde exacto (usa
  T+60 min+1 s). Fuente: respuesta RF-07 · P1 (`issue.md:43`).
- **S6** · El aviso de cambio va por `avisos.emitir` (RF-25) con el texto de `contrasena_cambiada` (RF-30) y los canales
  del catálogo (RF-29 C3: app y correo); cada pedido de enlace es una ocurrencia propia para la clave de idempotencia
  (`01-spec-RF-25.md`). El texto dice «Cerramos tus demás sesiones.» aunque RF-07 cierra todas: al restablecer sin
  sesión, todas son «las demás». Fuente: `issue.md:35`.
- **S7** · RF-09, RF-06 (mismo bloque 4) y RF-25, RF-26, RF-29 y RF-30 (bloque 3) están construidos cuando corre esta
  prueba; `app.avisos` existe en el motor (`01-spec-RF-29.md` C11) y `avisos.reintentar` recibe un `Date`
  (`01-spec-RF-25.md` SÍ).
- **S8** · La anulación de C13 vale por `tipo` y `email`: también anula un token `recuperacion` que haya enviado
  `POST team/:id/reset-link` (`01-spec-RF-08.md` S5) al mismo correo. Fuente: respuestas RF-09 · P5 y RF-08 · P1
  (segunda ronda: «los demás tipos … siguen anulando por tipo y correo»).
- **S9** · Por la letra de la respuesta RF-07 · P1 («los tokens `recuperacion` creados para ese correo»), los tokens
  `recuperacion` que crea `POST team/:id/reset-link` (RF-08) para ese correo también cuentan para el máximo de 3 por
  hora de `POST auth/forgot`. Ningún criterio de esta spec lo mide; `reset-link` no consulta este límite (la Spec no lo
  pide en RF-08). Fuente: `issue.md:43`.

## 7. Preguntas abiertas
Ninguna. La P1 de la versión anterior (¿cuenta un correo fallido para el límite?) quedó respondida por RF-07 · P1 de la
segunda ronda (`issue.md:43`) y aplicada en C16, C17 y S5; las de la primera ronda, en C1, C5, C9–C11, C13–C15.

## 8. Fuera de la Spec
- Una entrada en la bitácora de la empresa al restablecer (hoy `updateProfile` anota «contraseña cambiada»): RF-07 no la
  pide.
- Igualar el tiempo de respuesta de `auth/forgot` exista o no el correo.
- Marcar el correo como verificado al restablecer, o liberar el bloqueo de intentos de RF-05: la Spec no lo dice.
- Métodos del SDK y su entrada en `capabase_core/docs/CONTRATO-UI.md` (diseño §14; el issue acota a «API, motor y pruebas»).
- Las reglas que fijaron las Respuestas y aún no están en Spec §1.3 RF-07 (qué cuenta para el máximo de 3 por hora,
  RF-07 · P1; la anulación del enlace anterior, RF-09 · P5): conviene sumarlas a la Spec (no lo hace esta tarea).
