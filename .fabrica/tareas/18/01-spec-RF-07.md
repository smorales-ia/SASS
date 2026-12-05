# Spec · tarea 18 · RF-07 · Recuperar contraseña (bloque 4 «verificación, recuperación e invitaciones»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-07`)

## 1. Objetivo
Quien olvidó su contraseña pide por la API un enlace de 1 hora (`POST auth/forgot`) y con él crea una contraseña nueva
(`POST auth/reset`). La respuesta del pedido no revela si el correo existe; restablecer cierra todas las sesiones de la
persona y le avisa por correo. Solo núcleo (motor, API y pruebas): las pantallas son de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.3 · **RF-07** (fila 57 de la Spec, leída por el mapa; sin ⚠).
- Spec §1.3 · **RF-09** (tokens de un solo uso: 32 bytes en base64url, solo su SHA-256 guardado, consumo único en un
  `update` atómico, vencido o usado → 410 con un mensaje que ofrece pedir otro, enlaces con `CAPABASE_APP_URL`): lo
  usa esta RF; se construye en el mismo bloque 4.
- Spec §1.3 · **RF-04** (sesiones en servidor; «restablecer la contraseña … revoca sus demás sesiones») · **RF-05**
  (mensaje del login, no cambia) · **RF-06** (correo de verificación, usado solo como dato de partida en C11).
- Spec §1.7 · **RF-25** (`avisos.emitir`) · **RF-26** (adaptador de correo `brevo`, pruebas con `fetch` simulado) ·
  **RF-27** (recuperar contraseña y contraseña cambiada no se apagan) · **RF-30**, tabla «Textos de avisos»: filas
  `recuperar_contrasena` y `contrasena_cambiada` (textos literales; no se copian aquí).
- Spec §1.1 · **RN-06** (textos fijos, español sobrio) · **RN-09** (sin proveedor de correo el sistema funciona igual).
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §2 (recuperación vive en `cuentas/`), §3 (colección `tokens` con `tipo`), §6 (filas «Olvidé mi contraseña» y
  «Restablecer»; enlace `…/acceso/restablecer?t=…`), §13 (pantalla `/acceso/restablecer`), §14 (rutas
  `POST auth/forgot`, `POST auth/reset`).
- `capa_estructura_sass/04-prompts-v0.md` líneas 117–118 (tras restablecer, la pantalla dice «Tu contraseña cambió.
  Cerramos tus demás sesiones.» con botón «Entrar»: no se abre sesión).
- Specs hermanas de la tanda: `01-spec-RF-03.md` (`capabase_core/src/api/rutas.ts` con `RUTAS`; el handler no decide
  rutas fuera de esa tabla, su C2), `01-spec-RF-04.md` (`capabase_core/src/auth/sesiones.ts`, «revocar todas de un
  usuario»; su NO deja aquí «`POST auth/reset` que cierra todas las sesiones»), `01-spec-RF-25.md` (su P1: cuerpo del
  correo con el token), `01-spec-RF-05.md` (su NO deja a RF-07 «sus propios límites»).
- Código medido (FA-48): no existe `auth/forgot` ni `auth/reset` (Grep `forgot|reset` en `capabase_core/src`: solo
  `team/:id/reset-password` y `resetTemplateDocx`). Mensaje de largo mínimo hoy: `capabase.ts:246` y `:304`. 401 de
  sesión: `handler.ts:83`. 401 de login: `capabase.ts:273`. Normalización del correo: `capabase.ts:263`.
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos
  inventados, nunca `idea_base/`).
- Skill `reglas-proyecto`: `src/api/**`, `src/engine/**` (y `src/cuentas/**` en `factory.config.json`) son riesgo alto;
  la prueba del núcleo va en `capabase_core/test/` (gana sobre los tests co-ubicados de `spec-factory`; se reporta).

## 3. Alcance
**SÍ**
- `POST auth/forgot { email }`, sin sesión: responde siempre 200 con el mismo cuerpo, que contiene el texto literal
  de RF-07 «Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva.», exista o no el
  correo, y aunque el correo venga vacío o mal escrito.
- Si el correo (normalizado sin espacios y en minúsculas, como el login) es de una cuenta: crea un token de
  recuperación de 1 hora (RF-09) y emite el aviso `recuperar_contrasena` a esa persona con el enlace
  `<CAPABASE_APP_URL>/acceso/restablecer?t=<token>`. Si no es de una cuenta: no envía nada.
- Máximo 3 enlaces por correo por hora: el 4.º pedido dentro de la hora responde igual y no envía nada.
- El token de recuperación en claro no queda en ningún dato guardado (ni en `tokens` ni en el registro del aviso):
  solo su SHA-256 (RF-09).
- `POST auth/reset { token, password }`, sin sesión: con un token de recuperación vigente y una contraseña de 8
  caracteres o más, guarda la contraseña nueva, consume el token, revoca todas las sesiones de la persona, emite el
  aviso `contrasena_cambiada` y responde 200 sin abrir sesión (sin `Set-Cookie`).
- Contraseña de menos de 8 caracteres: 400 «La contraseña debe tener al menos 8 caracteres»; no cambia nada y el token
  sigue sirviendo.
- Token vencido (más de 1 h), ya usado, inexistente o de otro tipo (p. ej. de verificación): 410 con el mensaje de
  RF-09; la contraseña y las sesiones no cambian.
- Dos `POST auth/reset` simultáneos con el mismo token: uno responde 200 y el otro 410.
- Las dos rutas entran a `RUTAS` (`capabase_core/src/api/rutas.ts`, de RF-03) con `sesion: false`; la lógica vive en
  `capabase_core/src/cuentas/recuperacion.ts` y `handler.ts` / `capabase.ts` solo delegan.

**NO**
- Generar, guardar el SHA-256, consumir de forma atómica y dar el mensaje del 410 de los tokens: el módulo común de
  tokens (→ #18 RF-09 · Spec §1.3 · `issue.md:14`, mismo bloque 4). Aquí solo se usa con el tipo «recuperación».
- La función que revoca las sesiones de un usuario (→ #18 RF-04 · Spec §1.3, bloque 2: su §4 y su SÍ la crean en
  `capabase_core/src/auth/sesiones.ts`). Aquí solo se llama.
- `POST team/:id/reset-link` (el enlace que el admin manda a un miembro) y `auth/verify` (→ #18 RF-08 y RF-06 · Spec
  §1.3 · `issue.md:14`, mismo bloque 4).
- El adaptador de correo, el catálogo y los textos de los eventos (→ #18 RF-26, RF-29, RF-30 · Spec §1.7 ·
  `issue.md:14`, bloque 3) y que estos dos eventos no se puedan apagar (→ #18 RF-27 · Spec §1.7 · `issue.md:14`).
- Los reintentos del correo fallido (→ #18 RF-25 · Spec §1.7: su SÍ tiene `avisos.reintentar`); ver P2.
- Borrar tokens vencidos (tarea `limpieza`, Spec §1.7 RF-28 → tanda B sin número · recepción «Pedidos hermanos»).
- Las pantallas «olvidé mi contraseña» y «crear contraseña nueva» (Spec §1.9 RF-36 → tanda C sin número · recepción
  «Pedidos hermanos»).
- Un límite por IP o de intentos en `auth/reset` (la Spec no lo pide); cambiar los mensajes del login o de RF-05.
- Métodos del SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md`, `app/api/[...path]/route.ts`
  de los nichos, dependencias nuevas y los tests de bloques anteriores.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cuentas/recuperacion.ts` | crear | pedir enlace (respuesta única, límite 3 por correo por hora, aviso `recuperar_contrasena`) y restablecer (largo mínimo, consumo del token de RF-09, revocar todas las sesiones, aviso `contrasena_cambiada`) |
| `capabase_core/src/api/rutas.ts` | modificar | `POST auth/forgot` y `POST auth/reset` con `sesion: false` |
| `capabase_core/src/api/handler.ts` | modificar | las dos rutas públicas delegan en el módulo |
| `capabase_core/src/engine/capabase.ts` | modificar | solo armar o exponer el módulo (sin lógica de recuperación) |
| `capabase_core/src/avisos/avisos.ts` | modificar | solo si hace falta para C5: que el registro del aviso no guarde el enlace con el token en claro |
| `capabase_core/test/recuperacion.test.ts` | crear | pruebas de C1..C13 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/18/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-07). Datos comunes, todos inventados: `Capabase` con `FileStore` en `<tmp>/db` (carpeta
temporal), un pack de prueba y `secret: "s"`; antes de crear el motor, `vi.stubEnv` con
`CAPABASE_APP_URL=https://app.prueba.test`, `CORREO_PROVEEDOR=brevo`, `BREVO_API_KEY=clave-de-prueba` y
`CORREO_REMITENTE=avisos@prueba.test`; `fetch` simulado con `vi.stubGlobal` que responde 201 `{"messageId":"m-1"}` y
anota cada llamada. **Correo de Brevo** = llamada a `https://api.brevo.com/v3/smtp/email`; **correo de recuperación** =
correo de Brevo cuyo cuerpo contiene «Crea una contraseña nueva»; **correo de cambio** = el que contiene «Tu contraseña
cambió»; **ENLACE** = la expresión `https://app\.prueba\.test/acceso/restablecer\?t=([A-Za-z0-9_-]{43})` sobre el
cuerpo del correo (el grupo es el token). Reloj con `vi.useFakeTimers({ toFake: ["Date"] })` y `vi.setSystemTime`, con
T = `2026-12-01T12:00:00.000Z`. Ana se registra con `POST auth/register { orgName: "Estudio Prueba", name: "Ana",
email: "ana@example.com", password: "secreta123" }`; Beto (`beto@example.com`, misma empresa) se inserta directo en
`users` con `hashPassword("secreta456")`. Las llamadas van por `createHandlers(app)` con `Request` estándar, sin cookie
salvo que se diga; «esperar el envío» = `vi.waitFor` sobre el `fetch` simulado (hasta 1 s).

- **C1** · Dado la cuenta de Ana a la hora T · Cuando `POST auth/forgot { email: "ana@example.com" }` · Entonces
  responde 200, el texto de la respuesta contiene «Si el correo está registrado, te enviamos un enlace para crear una
  contraseña nueva.» y, tras esperar el envío, hay exactamente 1 correo de recuperación, cuyo cuerpo contiene
  «ana@example.com», «Vence en 1 hora.» y una coincidencia de ENLACE
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C1 · pedir el enlace envía el correo de recuperación»
- **C2** · Dado la cuenta de Ana y ningún correo de recuperación · Cuando `POST auth/forgot` con
  `{ email: "nadie@example.com" }`, con `{ email: "no-es-correo" }` y con `{}` · Entonces las tres responden 200 con un
  texto de respuesta idéntico, carácter por carácter, al de C1, y tras 1 s no hay ningún correo de recuperación
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C2 · la respuesta no revela si el correo existe»
- **C3** · Dado la cuenta de Ana · Cuando `POST auth/forgot { email: "  ANA@Example.COM " }` · Entonces tras esperar el
  envío hay 1 correo de recuperación y su cuerpo contiene «ana@example.com»
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C3 · el correo se normaliza como en el login»
- **C4** · Dado Ana y Beto · Cuando se pide `POST auth/forgot` para Ana a T, T+10 min, T+20 min y T+30 min, para Beto a
  T+30 min y otra vez para Ana a T+2 h · Entonces las seis responden 200 con el mismo texto de C1; los correos de
  recuperación para «ana@example.com» son 3 tras el pedido de T+30 min y 4 tras el de T+2 h; y hay 1 para
  «beto@example.com»
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C4 · máximo 3 enlaces por correo por hora»
- **C5** · Dado el correo de recuperación de C1 y su token `t` (grupo de ENLACE) · Cuando se leen todos los archivos
  de `<tmp>/db` · Entonces ninguno contiene `t` y al menos uno contiene el SHA-256 en hexadecimal de `t`
  (`createHash("sha256").update(t).digest("hex")`)
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C5 · el token en claro no queda guardado»
- **C6** · Dado Ana con dos sesiones S1 y S2 (dos `POST auth/login` con `secreta123`) y el token `t` de C1 · Cuando
  `POST auth/reset { token: t, password: "clave-nueva-1" }` · Entonces responde 200 sin cabecera `set-cookie`;
  `GET auth/me` con la cookie de S1 y con la de S2 responde 401 «Tu sesión terminó. Vuelve a entrar.»; `POST
  auth/login` con `secreta123` responde 401 «El correo o la contraseña no coinciden» y con `clave-nueva-1` responde 200
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C6 · restablecer cambia la contraseña y cierra todas las sesiones»
- **C7** · Dado el estado de C6 justo antes del `POST auth/reset` y ningún correo de cambio · Cuando se hace ese
  `POST auth/reset` · Entonces tras esperar el envío hay exactamente 1 correo de cambio y su cuerpo contiene
  «ana@example.com» y «Cerramos tus demás sesiones.»
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C7 · restablecer avisa por correo»
- **C8** · Dado Ana con la sesión S1 y el token `t` de C1 · Cuando `POST auth/reset { token: t, password: "corta12" }`
  (7 caracteres) y después `POST auth/reset { token: t, password: "clave-nueva-1" }` · Entonces el primero responde 400
  con `error` = «La contraseña debe tener al menos 8 caracteres» y, entre los dos, `GET auth/me` con S1 responde 200,
  `POST auth/login` con `secreta123` responde 200 y no hay correo de cambio; el segundo responde 200
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C8 · contraseña corta no consume el token»
- **C9** · Dado el estado final de C6 (token `t` ya usado) · Cuando `POST auth/reset { token: t, password:
  "otra-clave-2" }` · Entonces responde 410 con `error` no vacío, y `POST auth/login` con `clave-nueva-1` sigue
  respondiendo 200 y con `otra-clave-2` responde 401
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C9 · un token usado responde 410»
- **C10** · Dado, en dos casos aparte (cada uno con la cuenta de Ana recién creada), el token `t` de un
  `POST auth/forgot` hecho a la hora T · Cuando en el caso A se llama `POST auth/reset { token: t, password:
  "clave-nueva-1" }` a T+60 min+1 s, y en el caso B la misma llamada a T+59 min · Entonces A responde 410 con el mismo
  `error` que C9 y `POST auth/login` con `secreta123` sigue en 200; B responde 200
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C10 · el enlace vence a la hora»
- **C11** · Dado la cuenta de Ana con su sesión S1 y el token de su correo de verificación (el correo de Brevo que
  contiene «Confirma tu correo», grupo de `\?t=([A-Za-z0-9_-]{43})`) · Cuando `POST auth/reset` con ese token y
  `password: "clave-nueva-1"`, y luego con `token: "x".repeat(43)` y la misma contraseña · Entonces ambas responden 410
  con el mismo `error` que C9, `GET auth/me` con S1 sigue en 200 y `POST auth/login` con `secreta123` sigue en 200
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C11 · un token inexistente o de otro tipo no restablece»
- **C12** · Dado un `Capabase` con `new PostgresStore(db)` sobre PGlite, la cuenta de Ana y el token `t` de un
  `POST auth/forgot` · Cuando se envían a la vez (`Promise.all`) `POST auth/reset { token: t, password:
  "clave-nueva-A" }` y `POST auth/reset { token: t, password: "clave-nueva-B" }` · Entonces los estados son exactamente
  un 200 y un 410; `POST auth/login` responde 200 con la contraseña de la llamada que respondió 200 y 401 con la otra; y
  tras esperar el envío hay exactamente 1 correo de cambio
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C12 · el mismo token no sirve dos veces a la vez»
- **C13** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando la prueba busca sus entradas · Entonces trae
  `{ metodo: "POST", patron: "auth/forgot", sesion: false }` y `{ metodo: "POST", patron: "auth/reset", sesion: false }`
  (con esas tres claves y valores), y en C1 y C6 ninguna de las dos rutas respondió 401 sin cookie
  · **Verifica:** `capabase_core/test/recuperacion.test.ts` › «C13 · las rutas de recuperación son públicas»

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base: registros en `tokens` (RF-09), avisos en `avisos`, el `passwordHash` de un
  usuario y la revocación de sus sesiones. Lo irreversible es el correo enviado: las pruebas usan solo `fetch`
  simulado; en `dev`, sin `CORREO_PROVEEDOR`, el adaptador es `consola` y no envía (RF-26, RN-09). Ninguna escritura al
  orquestador.
- **Riesgo de seguridad:** la respuesta única (C2) evita revelar qué correos tienen cuenta; el token en claro solo
  viaja en el correo (C5); el log y Sentry nunca llevan el token ni el correo completo (RF-26, skill `stack-app`).
  Tiempo de respuesta distinto según exista o no el correo: no lo fija la Spec (§8).
- **Nivel esperado: alto.** `capabase_core/src/api/**`, `capabase_core/src/engine/**` y `capabase_core/src/cuentas/**`
  están en `riesgo.reglas_proyecto` de `factory.config.json` (skill `reglas-proyecto` §revisor-riesgo). Ya es el
  máximo; nunca auto-merge.
- **Riesgo de la tanda (ver P1):** el C1 de `01-spec-RF-03.md` exige que las rutas `sesion: false` de `RUTAS` sean
  «exactamente» las 5 de hoy; agregar `auth/forgot` y `auth/reset` (y las públicas de RF-06 y RF-08) lo pone en rojo, y
  los tests del bloque 1 no se tocan después.
- **S1** · El enlace es `<CAPABASE_APP_URL>/acceso/restablecer?t=<token>`: RF-09 fija `CAPABASE_APP_URL`; la ruta sale
  del diseño §6 y de la pantalla `/acceso/restablecer` del diseño §13.
- **S2** · El token tiene 43 caracteres base64url sin relleno (32 bytes, RF-09).
- **S3** · Restablecer no abre sesión: RF-07 no lo pide (RF-08 sí lo dice para aceptar una invitación) y la pantalla
  termina con el botón «Entrar» (`04-prompts-v0.md` línea 118). La respuesta 200 es `{ ok: true }`, como las demás
  acciones de `handler.ts`.
- **S4** · Un token inexistente o de otro tipo responde el mismo 410 que uno usado o vencido (C11): RF-09 da 410 al
  vencido o usado; el diseño §3 separa los tokens por `tipo`, y responder distinto revelaría qué token existe.
- **S5** · Una contraseña corta se rechaza antes de consumir el token (C8): RF-09 consume el token al usarlo y el
  diseño §6 pide «mínimo 8 caracteres, como hoy» (`capabase.ts:246`, mismo literal).
- **S6** · El límite de 3 por hora cuenta los enlaces enviados al correo normalizado en la hora móvil previa; C4 usa
  tiempos que dan lo mismo si se cuentan también los pedidos no enviados.
- **S7** · El aviso de cambio va por `avisos.emitir` (RF-25) con el texto de `contrasena_cambiada` (RF-30), y cada
  pedido de enlace es una ocurrencia propia para la clave de idempotencia (spec de RF-25, S4). El texto dice «Cerramos
  tus demás sesiones.» aunque RF-07 cierra todas: al restablecer sin sesión, todas son «las demás».
- **S8** · RF-09, RF-06 y RF-26/RF-30 están construidos cuando corre esta prueba (mismo bloque 4 y bloque 3 anterior).

## 7. Preguntas abiertas
- P1 · El C1 de `01-spec-RF-03.md` («las de `sesion: false` son exactamente» 5 rutas) choca con toda ruta pública
  nueva del bloque 4 (`auth/forgot`, `auth/reset`, `auth/verify`, `auth/invitation/...`): ¿se reescribe ese C1 a «incluye»
  antes de construir el bloque 1, o lo ajusta INT-1? · **Bloquea:** no (es técnico; si no se corrige, el gate del
  bloque 4 queda en rojo) · **Se resuelve con:** `01-spec-RF-03.md` §5 C1 y Spec §1.2 RF-03 (a), que solo exige casos
  para los endpoints con sesión.
- P2 · Si el correo de recuperación falla, RF-25 lo reintenta, pero sin el token en claro guardado (RF-09, C5) el
  reintento no puede rearmar el mismo enlace: ¿el reintento de este evento emite un token nuevo, o el evento no se
  reintenta y la persona pide otro enlace? · **Bloquea:** no (C1..C13 no lo fijan) · **Se resuelve con:** Spec §1.3
  RF-09 y §1.7 RF-25 (mismo punto que la P1 de `01-spec-RF-25.md`).
- P3 · ¿Pedir un enlace nuevo invalida los anteriores aún vigentes? La Spec no lo dice; esta spec no lo fija · **Bloquea:**
  no · **Se resuelve con:** Spec §1.3 RF-07 y RF-09.
- P4 · El texto literal del 410 («un mensaje que ofrece pedir otro») lo fija la spec de RF-09; C9–C11 solo exigen que
  sea el mismo en todos los casos · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-09 y `04-prompts-v0.md` línea
  113 («Este enlace venció o ya se usó»).

## 8. Fuera de la Spec
- Una entrada en la bitácora de la empresa al restablecer (hoy `updateProfile` anota «contraseña cambiada»): RF-07 no
  la pide.
- Igualar el tiempo de respuesta de `auth/forgot` exista o no el correo.
- Marcar el correo como verificado al restablecer, o liberar el bloqueo de intentos de RF-05: la Spec no lo dice.
- Métodos del SDK y su entrada en `capabase_core/docs/CONTRATO-UI.md` (diseño §14; el issue acota a «API, motor y pruebas»).
