# Spec · tarea 64 · RF-50 · Ingreso con Google (tanda «cierre 2», bloque 3)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 · **Bloque:** 3/7 (con RF-51)
- **Respuestas aplicadas** (`issue.md` §Respuestas, 22-dic-2026): RF-50 · P1 a P6 e INT-1 · P2. Esta spec se rehízo entera
  con ellas; ninguna sigue abierta en §7.

## 1. Objetivo
Quien entra, crea una cuenta o acepta una invitación puede hacerlo con su cuenta de Google cuando el despliegue
tiene `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`; sin ellas, nada cambia. Enlazar Google a una cuenta cuyo correo
aún no se confirmó deja fuera a quien la hubiera creado con ese correo. El cambio vive en el núcleo (rutas, motor, SDK)
y en las pantallas comunes de acceso, así sirve a los dos nichos sin tocarlos (ADR-002).

## 2. Contexto (fuentes)
- Spec §1.11 · **RF-50** (fuente del requisito; sin ⚠ en el mapa). Leída por el mapa, línea 164.
- Spec §1.11 (encabezado, líneas 153–155): lo externo se construye y prueba con respuestas simuladas, queda apagado sin
  sus variables y se confirma con la cuenta real al final. ADR-050 («Lo externo se construye apagado»).
- RN-08 (Spec §1.1): un correo, una cuenta por SaaS. RF-04 (sesión en servidor, 14 días). RF-06 (correo confirmado).
  RF-07 (recuperar contraseña: `POST auth/forgot` y `POST auth/reset`). RF-08 (invitaciones, 409 «Ya existe una cuenta
  con ese correo»). RF-09 (enlaces con `CAPABASE_APP_URL`; tokens de un solo uso). RF-36 (pantallas de acceso). RF-11
  (prueba al crear cuenta).
- RF-51 (segundo factor, mismo bloque), RF-47 (límite por IP, bloque 2) y RF-55 (términos, bloque 5): ver §3 NO.
- **Respuestas** (`issue.md` §Respuestas): RF-50 · P1 (la vuelta con segundo factor pasa por el paso de RF-51; lo une
  INT-1) · P2 (términos al crear cuenta con Google: los toma RF-55) · P3 (el alta con Google suma al límite por IP; lo une
  INT-1) · P4 (texto de la invitación con otro correo aceptado) · P5 (texto propio del correo no verificado por Google) ·
  P6 (enlazar una cuenta con el correo sin confirmar la limpia antes de abrir la sesión) · INT-1 · P2
  (`integracion-cobro.test.ts` e `integracion-cuentas.test.ts` entran al §4).
- Specs hermanas leídas: `01-spec-RF-51.md` (§3 NO, 1.ª línea, deja la vuelta de Google a RF-50 / INT-1),
  `01-spec-INT-1.md` (§3 SÍ «Estados»: C1, C2 y C6; «Lo mínimo para unir»), `01-spec-RF-55.md` (§3 SÍ: casilla y
  `aceptaTerminos` en `POST auth/google/cuenta`; S6: sin `pack.legal` no se exige nada), `01-spec-RF-47.md` (P1).
- `capa_estructura_sass/06-plan-cierre-tandas.md` §5 B (las dos variables las crea el responsable en Google Cloud y
  van a Doppler `sass-juridico`).
- Issue #64, «Notas»: respuestas simuladas, una tabla «por confirmar» como `POR_CONFIRMAR_MP`, componentes de
  `@capabase/estructura`, 375 px sin desborde, sin dependencias nuevas (solo la de Sentry, que no es de este RF).
- RO-118 (fila en `RUTAS` y su caso de aislamiento por cada ruta nueva) · RO-110 (cuerpo acotado) · RO-106 (sin
  colección nueva) · RO-99 (lo que solo agrega no rompe pruebas viejas) · RO-86 (sin datos reales).
- Código medido (FA-48, 22-dic-2026): no existe nada de Google en `capabase_core/` ni en `capa_estructura_sass/src/`
  (Grep `google`, solo un comentario de `capabase_core/src/storage/storage.ts`). `createAccount` deja
  `correoVerificado: false` (`capabase_core/src/engine/capabase.ts:413`); `verifyPassword` rechaza una huella vacía
  (`capabase_core/src/auth/auth.ts:12-14`); `Sesiones.revocarTodas` (`capabase_core/src/auth/sesiones.ts:138`) y
  `revokeTokens` (`capabase_core/src/auth/tokens.ts:172`) ya existen. Las listas exactas de rutas públicas están en
  `capabase_core/test/integracion-cobro.test.ts:616-634` y `capabase_core/test/integracion-cuentas.test.ts:502-509`.
- Skills: `reglas-proyecto` (§Mensajes, §Regla D; `src/api/**`, `src/auth/**` y `src/engine/**` son riesgo alto; la
  prueba del núcleo va en `capabase_core/test/`), `stack-app` (§Innegociables, §Móvil, §Doppler).

## 3. Alcance
**SÍ**
- Un interruptor único del núcleo: el ingreso con Google está activo solo si `GOOGLE_CLIENT_ID` y
  `GOOGLE_CLIENT_SECRET` tienen texto; apagado, las rutas de Google responden 404 y ningún botón aparece.
- `GET auth/google` (pública): inicia OpenID Connect con código, `state`, `nonce` y PKCE (S256) y guarda lo necesario
  para la vuelta en una cookie propia, firmada, `HttpOnly`, de 10 minutos. Acepta `volver` e `invitacion`.
- `GET auth/google/vuelta` (pública): comprueba `state`, cambia el código por el token del ID (con el verificador PKCE),
  valida emisor, audiencia, vencimiento y `nonce`, y exige `email_verified`.
- Correo con cuenta y correo ya confirmado: guarda en la persona el identificador de Google (`sub`) y abre su sesión (la
  de siempre, 14 días), sin tocar sus sesiones, contraseña, enlaces ni segundo factor.
- Correo con cuenta y correo sin confirmar (`correoVerificado` en `false`): antes de abrir la sesión nueva cierra todas
  las sesiones anteriores de esa persona, anula su contraseña y sus enlaces vigentes de verificación y de recuperación,
  borra su segundo factor (activo o por confirmar), deja el correo confirmado y guarda el `sub` (Respuesta RF-50 · P6).
- Correo sin cuenta: lleva a una pantalla que pide el nombre de la empresa; `POST auth/google/cuenta` crea la cuenta
  (empresa, prueba, persona admin con el correo ya confirmado) y abre la sesión.
- Invitación vigente aceptada con Google solo si el correo de Google es el de la invitación.
- Ningún token de Google se guarda (ni en la base, ni en una cookie, ni en el log).
- Botón «Continuar con Google» en Entrar, Crear cuenta y la tarjeta de invitación vigente, solo con el ingreso activo.
- Textos de error de la vuelta mostrados en Entrar y en la invitación (Respuestas RF-50 · P4 y P5).
- SDK: `api.googleSignup(orgName)`; las 3 rutas en `RUTAS`, en la lista de públicas de la prueba de aislamiento y en las
  listas exactas de `integracion-cobro.test.ts` e `integracion-cuentas.test.ts` (Respuesta INT-1 · P2).
- Tabla `POR_CONFIRMAR_GOOGLE` con lo que se confirma con la cuenta real; variables en el README del núcleo.

**NO**
- Que la vuelta de Google con el segundo factor activo, o exigido por la empresa, no abra la sesión y pase al paso de
  RF-51 (fragmento que la página borra al leerlo) (→ #64 INT-1 · Spec §1.11 RF-51; `01-spec-INT-1.md` §3 SÍ «Estados»,
  C1 y C2 · Respuesta RF-50 · P1). En este bloque la vuelta abre la sesión con el mismo `Sesiones.crear` de la contraseña.
- Aceptar términos y privacidad al crear la cuenta con Google, casilla incluida (→ #64 RF-55 · Spec §1.12;
  `01-spec-RF-55.md` §3 SÍ, C8 y C19 · Respuesta RF-50 · P2).
- Que `POST auth/google/cuenta` cuente en los 5 por hora por IP de crear cuenta (→ #64 INT-1 · Spec §1.11 RF-47;
  `01-spec-INT-1.md` §3 SÍ «Estados», C6 · Respuesta RF-50 · P3).
- Validar la firma del token del ID con las llaves públicas de Google: el token llega directo del servidor de Google por
  TLS, lo que OpenID Connect admite como validación del emisor (Core §3.1.3.7, punto 6); sin dependencias nuevas.
- Quitar o cambiar el enlace con Google desde Seguridad; crear una contraseña desde Seguridad a quien no tiene una (la
  crea con «¿Olvidaste tu contraseña?», RF-07). La Spec no lo pide (§8).
- Una acción nueva de bitácora o un aviso por la limpieza de P6: la respuesta no los pide (S11).
- Tocar los nichos (`capausuario_nicho_*`), su `middleware.ts` o `app/api/[...path]/route.ts`: el middleware ya deja
  pasar `/acceso/*` y `/api/*`, y las rutas de las pantallas comunes reciben lo que necesitan.
- Logo o colores de Google: el botón usa las primitivas y el tema de `capa_estructura_sass/src/ui/` (skill `stack-app`).
- Microsoft u otro proveedor; Google One Tap.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/auth/google.ts` | crear | OIDC con Google: URL de autorización, PKCE S256, canje del código con `fetch` y tiempo máximo, validación de los datos del token del ID, `POR_CONFIRMAR_GOOGLE` |
| `capabase_core/src/index.ts` | modificar | `ingresoGoogleActivo(env)`: función pura que dice si las dos variables tienen texto (la usan el núcleo y las pantallas) |
| `capabase_core/src/api/rutas.ts` | modificar | 3 filas públicas: `GET auth/google`, `GET auth/google/vuelta`, `POST auth/google/cuenta` |
| `capabase_core/src/api/handler.ts` | modificar | las 3 acciones, sus cookies y redirecciones |
| `capabase_core/src/engine/capabase.ts` | modificar | entrar o enlazar por correo (con la limpieza de P6 si el correo no está confirmado) y crear la cuenta con el correo confirmado sin contraseña |
| `capabase_core/src/auth/segundo-factor.ts` | modificar | solo si hace falta exportar el borrado del factor activo y del pendiente (lo crea RF-51 en este bloque) |
| `capabase_core/src/cuentas/invitaciones.ts` | modificar | aceptar una invitación con el correo de Google |
| `capabase_core/src/types.ts` | modificar | `User.googleSub?: string` (no sale en `PublicUser`) |
| `capabase_core/src/client.ts` | modificar | `api.googleSignup(orgName)` |
| `capabase_core/README.md` | modificar | variables `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y las rutas `auth/google*` |
| `capabase_core/test/google.test.ts` | crear | C1–C18 y C25 |
| `capabase_core/test/aislamiento.test.ts` | modificar | las 3 rutas nuevas en `PUBLICAS_PERMITIDAS` (C26) |
| `capabase_core/test/integracion-cobro.test.ts` | modificar | las 3 rutas en la lista exacta de «C8 · RUTAS final y rutas de máquina» (C27) |
| `capabase_core/test/integracion-cuentas.test.ts` | modificar | las 3 rutas en la lista exacta de «C10 · RUTAS trae las rutas de toda la tanda con su marca» (C27) |
| `capa_estructura_sass/src/acceso/boton-google.tsx` | crear | enlace «Continuar con Google» |
| `capa_estructura_sass/src/acceso/form-empresa-google.tsx` | crear | pantalla que pide el nombre de la empresa |
| `capa_estructura_sass/src/acceso/form-entrar.tsx` | modificar | prop opcional `hrefGoogle` |
| `capa_estructura_sass/src/acceso/form-crear-cuenta.tsx` | modificar | prop opcional `hrefGoogle` |
| `capa_estructura_sass/src/acceso/tarjeta-invitacion.tsx` | modificar | prop opcional `hrefGoogle` y error de otro correo |
| `capa_estructura_sass/src/acceso/paginas.tsx` | modificar | pasar `hrefGoogle`, mostrar `error`, `PaginaGoogle` |
| `capa_estructura_sass/src/acceso/index.ts` | modificar | exportar lo nuevo |
| `capa_estructura_sass/src/rutas/entrar.tsx` | modificar | leer el interruptor y `error` en el servidor |
| `capa_estructura_sass/src/rutas/crear-cuenta.tsx` | modificar | leer el interruptor en el servidor |
| `capa_estructura_sass/src/rutas/acceso.tsx` | modificar | tramo `google`; interruptor y `error` para la invitación |
| `capa_estructura_sass/src/acceso/google.test.tsx` | crear | C19–C24 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Datos de las pruebas** (inventados, RO-86): `GOOGLE_CLIENT_ID=cliente-prueba`, `GOOGLE_CLIENT_SECRET=secreto-prueba`,
`CAPABASE_APP_URL=https://app.prueba.cl`, correo `persona@prueba.cl`, contraseña `clave-prueba-1`, `sub` `sub-1`, empresa
«Empresa Prueba». Google se simula con `fetch` reemplazado en la prueba (nunca una llamada real); el token del ID simulado
es `base64url(cabecera).base64url(datos).firma-prueba`, con datos válidos por omisión: `iss` `https://accounts.google.com`,
`aud` `cliente-prueba`, `exp` una hora adelante, el `nonce` de la cookie, `email` `persona@prueba.cl`, `email_verified`
`true`, `sub` `sub-1`, `name` «Persona Prueba». La respuesta simulada del canje trae además `access_token`
`acceso-prueba-123` y `refresh_token` `refresco-prueba-456`. Se usa `FileStore` en un directorio temporal, un pack de
prueba sin `legal` (S12) y un doble de correo que anota los enlaces enviados. «Vuelta válida» = `GET
/api/auth/google/vuelta?code=codigo-prueba&state=<state del inicio>` con la cookie del inicio. «Código» del segundo
factor = `totp` de `capabase_core/src/plataforma/totp.ts` sobre el secreto recibido.

**Del cambio**
- **C1** · Dado `GOOGLE_CLIENT_SECRET` vacío (y, en otra corrida, `GOOGLE_CLIENT_ID` vacío) · Cuando se llama
  `GET /api/auth/google`, `GET /api/auth/google/vuelta?code=c&state=s` y `POST /api/auth/google/cuenta` · Entonces las
  tres responden 404 con `{"error":"Ruta no encontrada"}`, `fetch` no se llamó y `ingresoGoogleActivo` da `false`; con
  las dos variables da `true`
  · **Verifica:** `capabase_core/test/google.test.ts` › «C1 · apagado sin las dos variables»
- **C2** · Dado el ingreso activo · Cuando se llama `GET /api/auth/google?volver=%2Foperaciones%2Fabc` · Entonces
  responde 302 o 303 con `Location` que empieza con la URL de autorización de `POR_CONFIRMAR_GOOGLE` y trae
  `response_type=code`, `client_id=cliente-prueba`, `redirect_uri=https://app.prueba.cl/api/auth/google/vuelta`, `scope`
  con `openid` y `email`, `state`, `nonce`, `code_challenge` y `code_challenge_method=S256`; trae una `Set-Cookie`
  `HttpOnly`, `SameSite=Lax`, `Max-Age=600`; ni el `Location` ni la cookie contienen `secreto-prueba`; y dos llamadas
  seguidas dan `state`, `nonce` y `code_challenge` distintos
  · **Verifica:** `capabase_core/test/google.test.ts` › «C2 · inicio con state, nonce y PKCE»
- **C3** · Dado un inicio hecho (C2) · Cuando la vuelta llega con un `state` distinto al de la cookie, o sin la cookie
  · Entonces responde 303 a `/entrar?error=google`, `fetch` no se llamó y no hay cookie de sesión
  · **Verifica:** `capabase_core/test/google.test.ts` › «C3 · state que no calza»
- **C4** · Dado un inicio hecho con su cookie · Cuando llega la vuelta válida · Entonces hay un solo `fetch`, un `POST` a
  la URL de canje de `POR_CONFIRMAR_GOOGLE`, cuyo cuerpo trae `grant_type=authorization_code`, `code=codigo-prueba`,
  `client_id=cliente-prueba`, `client_secret=secreto-prueba`, `redirect_uri=https://app.prueba.cl/api/auth/google/vuelta`
  y un `code_verifier` cuyo SHA-256 en base64url es el `code_challenge` del inicio; la llamada lleva `signal`
  · **Verifica:** `capabase_core/test/google.test.ts` › «C4 · canje del código con PKCE»
- **C5** · Dado `persona@prueba.cl` con cuenta creada por `POST /api/auth/register` con `clave-prueba-1`, su correo
  confirmado con `POST /api/auth/verify` y el token del enlace que anotó el doble de correo, sin `googleSub`, y la cookie
  de sesión A del registro · Cuando llega la vuelta válida tras un inicio con `volver=/operaciones/abc` · Entonces:
  - responde 303 a `/operaciones/abc`, con la cookie de sesión del pack (`Max-Age=1209600`) y la cookie del inicio
    borrada (`Max-Age=0`);
  - la persona queda con `googleSub` `sub-1` y `GET /api/auth/me` con la cookie nueva responde 200 con `persona@prueba.cl`;
  - la bitácora de su empresa suma «inicio de sesión»;
  - `GET /api/auth/me` con la sesión A sigue respondiendo 200 y `POST /api/auth/login` con `clave-prueba-1` responde 200
    con `Set-Cookie` de sesión.

  · **Respuesta:** issue.md §Respuestas RF-50 · P6 («Con el correo ya confirmado se enlaza como dice C5, sin tocar nada de eso»)
  · **Verifica:** `capabase_core/test/google.test.ts` › «C5 · correo con cuenta confirmada: enlaza y entra»
- **C6** · Dado `persona@prueba.cl` con cuenta creada por `POST /api/auth/register` con `clave-prueba-1` y sin confirmar
  (`correoVerificado` `false`), la cookie de sesión A del registro, el token V del enlace de verificación y el token R de
  un `POST /api/auth/forgot` (los dos anotados por el doble de correo), y su segundo factor: activo con
  `POST auth/totp/setup` y `POST auth/totp/enable` hechos con la sesión A (primera corrida) o solo con
  `POST auth/totp/setup` (secreto P pendiente, segunda corrida) · Cuando llega la vuelta válida tras un inicio con
  `volver=/inicio` · Entonces, en las dos corridas:
  - la vuelta responde 303 a `/inicio` con la cookie de sesión del pack, y la persona queda con `googleSub` `sub-1`;
  - `GET /api/auth/me` con la sesión A responde 401;
  - `POST /api/auth/login` con `clave-prueba-1` responde 401 «El correo o la contraseña no coinciden»;
  - `POST /api/auth/verify` con `{ "token": V }` y `POST /api/auth/reset` con `{ "token": R, "password": "clave-nueva-1" }`
    responden 410 «Este enlace venció o ya se usó. Pide un enlace nuevo.»;
  - `GET /api/auth/me` con la cookie nueva responde 200 con `correoVerificado: true` y `segundoFactor: false`;
  - en la segunda corrida, `POST /api/auth/totp/enable` con la cookie nueva y un código de P responde 400 «El código no es
    válido. Revisa tu app de autenticación y vuelve a intentar.»;
  - después, un `POST /api/auth/forgot` nuevo y `POST /api/auth/reset` con su token y `clave-nueva-1` responden 200, y
    `POST /api/auth/login` con `clave-nueva-1` responde 200 con `Set-Cookie` de sesión.

  · **Respuesta:** issue.md §Respuestas RF-50 · P6
  · **Verifica:** `capabase_core/test/google.test.ts` › «C6 · correo sin confirmar: cierra lo anterior antes de enlazar»
- **C7** · Dado un inicio hecho · Cuando el token del ID trae, en cinco corridas, `aud` `otro-cliente`, `iss`
  `https://otro.prueba.cl`, `exp` una hora atrás, un `nonce` distinto, o `sub` `sub-2` para `persona@prueba.cl` que ya
  tiene `googleSub` `sub-1` (S5) · Entonces cada vuelta responde 303 a `/entrar?error=google`, sin cookie de sesión, y
  ninguna persona ni empresa cambia
  · **Verifica:** `capabase_core/test/google.test.ts` › «C7 · token del ID que no vale»
- **C8** · Dado un inicio hecho y `persona@prueba.cl` con cuenta sin confirmar · Cuando el token del ID trae
  `email_verified` `false` · Entonces la vuelta responde 303 a `/entrar?error=google_correo`, sin cookie de sesión, sin
  crear persona ni empresa, y la persona sigue sin `googleSub`, con `correoVerificado` `false` y su contraseña vale
  (`POST /api/auth/login` con `clave-prueba-1` responde 200)
  · **Verifica:** `capabase_core/test/google.test.ts` › «C8 · correo no verificado por Google»
- **C9** · Dado un inicio hecho · Cuando el canje responde 500, y en otra corrida `fetch` lanza un error de red ·
  Entonces la vuelta responde 303 a `/entrar?error=google`, sin cookie de sesión, y lo que se escribió con
  `console.error` no contiene `secreto-prueba` ni `codigo-prueba`
  · **Verifica:** `capabase_core/test/google.test.ts` › «C9 · Google falla»
- **C10** · Dado `persona@prueba.cl` sin cuenta · Cuando la vuelta válida llega tras un inicio con `volver=/inicio` ·
  Entonces responde 303 a `/acceso/google?volver=%2Finicio`, con una cookie de alta pendiente `HttpOnly`, `Max-Age=600`,
  sin cookie de sesión, y la base no tiene persona ni empresa nuevas
  · **Verifica:** `capabase_core/test/google.test.ts` › «C10 · correo sin cuenta pide la empresa»
- **C11** · Dado el alta pendiente de C10 · Cuando se llama `POST /api/auth/google/cuenta` con `{"orgName":"Empresa
  Prueba"}` y esa cookie · Entonces responde 201 con la cookie de sesión; existe la empresa «Empresa Prueba» con
  suscripción en `prueba`; existe `persona@prueba.cl` con rol `admin`, `correoVerificado` `true`, `googleSub` `sub-1` y
  nombre «Persona Prueba»; la colección `tokens` no tiene un registro `verificacion` para ese correo; la bitácora de la
  empresa trae «organización creada»; y `POST /api/auth/login` con ese correo y la contraseña `cualquiera123` responde
  401 «El correo o la contraseña no coinciden»
  · **Verifica:** `capabase_core/test/google.test.ts` › «C11 · crea la cuenta con el correo confirmado»
- **C12** · Dado que no hay cookie de alta pendiente, o que pasaron más de 10 minutos, o que su firma fue alterada ·
  Cuando se llama `POST /api/auth/google/cuenta` con `{"orgName":"Empresa Prueba"}` · Entonces responde 400 con
  `{"error":"Algo no salió bien. Inténtalo de nuevo."}` y no crea persona ni empresa
  · **Verifica:** `capabase_core/test/google.test.ts` › «C12 · alta sin cookie vigente»
- **C13** · Dado el alta pendiente de C10 y `CAPABASE_ALLOW_SIGNUP=false` · Cuando se llama `POST /api/auth/google/cuenta`
  · Entonces responde 403 «El registro está cerrado. Pide una invitación a tu administrador.» (el mismo de
  `POST auth/register`) y no crea nada
  · **Verifica:** `capabase_core/test/google.test.ts` › «C13 · registro cerrado»
- **C14** · Dado el alta pendiente de C10 y, después, una cuenta creada con `persona@prueba.cl` por `POST auth/register` ·
  Cuando se llama `POST /api/auth/google/cuenta` · Entonces responde 409 «Ya existe una cuenta con ese correo» (RN-08)
  y hay una sola persona con ese correo
  · **Verifica:** `capabase_core/test/google.test.ts` › «C14 · RN-08 en el alta»
- **C15** · Dado una invitación vigente de «Empresa Prueba» para `persona@prueba.cl` con rol `editor` y sin cuenta con ese
  correo · Cuando se inicia con `GET /api/auth/google?invitacion=<token>&volver=%2Finicio` y la vuelta trae ese correo ·
  Entonces responde 303 a `/inicio` con la cookie de sesión; la persona queda en esa empresa con rol `editor`,
  `correoVerificado` `true` y `googleSub` `sub-1`; y `GET /api/auth/invitation/<token>` responde 410
  · **Verifica:** `capabase_core/test/google.test.ts` › «C15 · acepta la invitación con el mismo correo»
- **C16** · Dado la invitación vigente de C15 · Cuando la vuelta trae el correo `otra@prueba.cl` · Entonces responde 303
  a `/acceso/invitacion?t=<token>&error=google_otro_correo`, sin cookie de sesión, sin persona nueva, y
  `GET /api/auth/invitation/<token>` sigue respondiendo 200
  · **Verifica:** `capabase_core/test/google.test.ts` › «C16 · invitación con otro correo»
- **C17** · Dado una invitación anulada con `DELETE team/invitations/:id` después del inicio · Cuando la vuelta trae su
  correo · Entonces responde 303 a `/acceso/invitacion?t=<token>`, sin cookie de sesión y sin persona nueva
  · **Verifica:** `capabase_core/test/google.test.ts` › «C17 · invitación vencida o anulada»
- **C18** · Dado los recorridos de C5, C6, C11 y C15 terminados · Cuando se lee el contenido de todos los archivos del
  directorio del `FileStore`, las cookies devueltas y lo escrito con `console.log` y `console.error` · Entonces ninguno
  contiene `acceso-prueba-123`, `refresco-prueba-456`, `firma-prueba` ni `secreto-prueba`
  · **Verifica:** `capabase_core/test/google.test.ts` › «C18 · no guarda tokens de Google»
- **C19** · Dado `FormEntrar`, `FormCrearCuenta` y `TarjetaInvitacion` (vigente) con `hrefGoogle="/api/auth/google?x=1"`
  · Cuando se dibujan · Entonces cada uno muestra un enlace con nombre accesible «Continuar con Google» y ese `href`; sin
  `hrefGoogle`, ninguno muestra el texto «Continuar con Google»
  · **Verifica:** `capa_estructura_sass/src/acceso/google.test.tsx` › «C19 · botón solo con hrefGoogle»
- **C20** · Dado `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` con texto en el servidor · Cuando se dibuja la ruta `Entrar`
  con `volver=/operaciones/abc` y `hrefInicio="/inicio"`, la ruta `CrearCuenta` con `hrefInicio="/inicio"` y la ruta
  `Acceso` en `invitacion` con `t=tok-prueba` y una invitación vigente simulada · Entonces el enlace «Continuar con
  Google» apunta a `/api/auth/google?volver=%2Foperaciones%2Fabc`, a `/api/auth/google?volver=%2Finicio` y a una URL
  con `invitacion=tok-prueba` y `volver=%2Finicio`; con cualquiera de las dos variables vacía, ninguna de las tres
  pantallas muestra «Continuar con Google»
  · **Verifica:** `capa_estructura_sass/src/acceso/google.test.tsx` › «C20 · rutas según el interruptor»
- **C21** · Dado la ruta `Entrar` · Cuando llega con `error=google`, con `error=google_correo` y con `error=otro` ·
  Entonces muestra, en la zona de error del formulario, «Algo no salió bien. Inténtalo de nuevo.», «Google no ha
  verificado ese correo. Verifícalo en tu cuenta de Google y vuelve a intentar.» y ningún mensaje, en ese orden; con
  `error=google_correo` no aparece «Confirma tu correo para continuar»
  · **Respuesta:** issue.md §Respuestas RF-50 · P5
  · **Verifica:** `capa_estructura_sass/src/acceso/google.test.tsx` › «C21 · errores de la vuelta en Entrar»
- **C22** · Dado la ruta `Acceso` en `invitacion` con `t=tok-prueba`, `error=google_otro_correo` y la invitación vigente
  simulada para `persona@prueba.cl` · Cuando se dibuja · Entonces muestra «Esta invitación es para persona@prueba.cl.
  Entra con la cuenta de Google de ese correo.» y el formulario de aceptar sigue disponible
  · **Respuesta:** issue.md §Respuestas RF-50 · P4
  · **Verifica:** `capa_estructura_sass/src/acceso/google.test.tsx` › «C22 · invitación con otro correo»
- **C23** · Dado la ruta `Acceso` en el tramo `google` con `volver=/operaciones/abc` · Cuando se dibuja y se envía el
  formulario vacío · Entonces, dentro del marco de acceso (`AccesoMarco`), muestra el título «Crea tu cuenta en
  {productName}», el campo «Nombre de la empresa» y el error «Escribe el nombre de tu empresa.», sin llamar a
  `api.googleSignup`
  · **Verifica:** `capa_estructura_sass/src/acceso/google.test.tsx` › «C23 · pide el nombre de la empresa»
- **C24** · Dado la pantalla de C23 con «Empresa Prueba» escrito · Cuando se pulsa «Crear cuenta» · Entonces se llama
  `api.googleSignup("Empresa Prueba")`; mientras está en vuelo el botón está deshabilitado y dice «Creando cuenta…», y
  sigue así tras el éxito hasta `router.replace("/operaciones/abc")`; si la llamada falla con 409 «Ya existe una cuenta
  con ese correo» o sin red («No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.»), ese texto
  aparece junto al formulario y el botón vuelve a «Crear cuenta» habilitado (Regla D)
  · **Verifica:** `capa_estructura_sass/src/acceso/google.test.tsx` › «C24 · crear la cuenta con feedback»
- **C25** · Dado `fetch` simulado · Cuando se llama `api.googleSignup("Empresa Prueba")` · Entonces hace un `POST` a
  `/api/auth/google/cuenta` con el cuerpo `{"orgName":"Empresa Prueba"}`; y `capabase_core/README.md` nombra
  `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`
  · **Verifica:** `capabase_core/test/google.test.ts` › «C25 · SDK y README» (el README, además, con
  `grep -c GOOGLE_CLIENT_SECRET capabase_core/README.md` ≥ 1; hoy da 0)
- **C26** · Dado `capabase_core/test/aislamiento.test.ts` con las 3 rutas nuevas en `PUBLICAS_PERMITIDAS` · Cuando se
  corre `pnpm --filter @capabase/core exec vitest run test/aislamiento.test.ts` · Entonces «C1 · RUTAS contiene las rutas
  de hoy y ninguna pública fuera de la lista» pasa y el comando termina con código 0
  · **Verifica:** el comando citado (salida sin `FAIL`)
- **C27** · Dado el bloque 3 construido · Cuando se corre
  `pnpm --filter @capabase/core exec vitest run test/integracion-cobro.test.ts test/integracion-cuentas.test.ts` y, en
  cada uno de esos dos archivos, `grep -c -F "auth/google/vuelta" capabase_core/test/integracion-cobro.test.ts` y
  `grep -c -F "auth/google/vuelta" capabase_core/test/integracion-cuentas.test.ts` · Entonces el `vitest` termina con
  código 0, «C8 · RUTAS final y rutas de máquina» y «C10 · RUTAS trae las rutas de toda la tanda con su marca» pasan, cada
  `grep` imprime 1 o más (hoy 0), y la lista exacta de públicas de cada archivo contiene `"GET auth/google"`,
  `"GET auth/google/vuelta"` y `"POST auth/google/cuenta"`
  · **Respuesta:** issue.md §Respuestas INT-1 · P2
  · **Verifica:** el comando y los dos `grep` citados (RO-99)

## 6. Riesgos y supuestos
- **Riesgo de datos:** crea empresas, personas y suscripciones de prueba y escribe `googleSub` en personas existentes,
  todo dentro del mismo motor de `POST auth/register`. **Irreversible (C6):** con el correo sin confirmar, el enlace
  borra la huella de la contraseña y el segundo factor de esa persona, revoca sus sesiones y anula sus enlaces de
  verificación y de recuperación; la persona solo recupera una contraseña con «¿Olvidaste tu contraseña?» (RF-07).
  Ninguna escritura al orquestador (no hay). Las pruebas usan un `FileStore` temporal; nunca la base de `dev` ni de
  producción, y nunca Google real.
- **Riesgo de seguridad:** toma de cuenta por correo. Lo frenan `email_verified` (C8), `state` (C3), `nonce`, audiencia
  y `sub` (C7), PKCE (C4) y, para una cuenta que alguien creó con un correo ajeno sin confirmarlo, la limpieza de C6
  (Respuesta RF-50 · P6). `GOOGLE_CLIENT_SECRET` solo en el servidor (C2, C9, C18). La cookie del inicio y la del alta
  pendiente van firmadas, `HttpOnly`, 10 minutos, `Secure` en producción como la de sesión. Hasta que INT-1 una la vuelta
  con el paso de RF-51, la vuelta de Google de quien tiene el factor activo y el correo confirmado abre la sesión sin
  código: el mismo PR lo cierra (`01-spec-INT-1.md` C1 y C2); si INT-1 queda parcial, el PR no debe llegar a `dev`.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/handler.ts` y `rutas.ts` (`src/api/**`),
  `capabase_core/src/auth/google.ts` y `auth/segundo-factor.ts` (`src/auth/**`) y `capabase_core/src/engine/capabase.ts`
  (skill `reglas-proyecto`). Nunca auto-merge; lo revisa el responsable.
- **Choque con `01-spec-INT-1.md` (técnico, se reporta):** sus C1, C2, C3 y C5 crean a Persona con `POST auth/register`
  y no confirman el correo; con la Respuesta RF-50 · P6, la vuelta de Google borra su factor y abre la sesión sin el paso
  de RF-51, así que esos casos necesitan a Persona con el correo confirmado (`POST auth/verify`) antes de activar el factor.
  Lo corrige la reescritura de INT-1 con las respuestas; esta spec no la edita.
- **S1** · Los textos «Algo no salió bien. Inténtalo de nuevo.» (SDK, `capabase_core/src/client.ts:79`), «Ya existe una
  cuenta con ese correo» (RN-08, RF-08), «El registro está cerrado…» (`handler.ts:217`), «Ruta no encontrada»
  (`handler.ts:187`), «El correo o la contraseña no coinciden» (`capabase.ts:430`), «Este enlace venció o ya se usó. Pide
  un enlace nuevo.» (`auth/tokens.ts:69`), «El código no es válido. Revisa tu app de autenticación y vuelve a intentar.»
  (`01-spec-RF-51.md` C3), «Crea tu cuenta en {productName}», «Nombre de la empresa», «Escribe el nombre de tu empresa.»,
  «Crear cuenta» y «Creando cuenta…» (`form-crear-cuenta.tsx`) son literales existentes o del mismo bloque. Los dos
  textos nuevos vienen de las Respuestas RF-50 · P4 (C22) y P5 (C21).
- **S2** · `redirect_uri` = `CAPABASE_APP_URL` + `/api/auth/google/vuelta` (RF-09 arma los enlaces con esa variable;
  existe en `dev` y `prd`). El interruptor depende solo de las dos variables de Google (RF-50 lo dice así).
- **S3** · `POR_CONFIRMAR_GOOGLE` parte con: autorización `https://accounts.google.com/o/oauth2/v2/auth`, canje
  `https://oauth2.googleapis.com/token`, emisores `https://accounts.google.com` y `accounts.google.com`, alcance
  `openid email profile`, y la URI de vuelta que se registra en Google Cloud. Se confirman con la cuenta real en la
  etapa 6 (`06-plan-cierre-tandas.md` §5 B y C.3).
- **S4** · La persona creada con Google, y la de C6, quedan sin contraseña: la huella vacía la rechaza `verifyPassword`
  (`capabase_core/src/auth/auth.ts:12-14`); crea una con «¿Olvidaste tu contraseña?» (RF-07 · Respuesta RF-50 · P6).
- **S5** · Si la persona ya tiene `googleSub` y llega otro `sub` con el mismo correo, no entra (303 a
  `/entrar?error=google`): evita que una cuenta de Google distinta tome la cuenta (C7, quinta corrida).
- **S6** · Con invitación y un correo que ya tiene cuenta, gana «la enlaza y entra» de RF-50: entra a su cuenta (con la
  limpieza de C6 si su correo no estaba confirmado) y la invitación queda pendiente (RN-08 impide aceptarla).
- **S7** · `volver` que no es una ruta relativa del sitio (empieza con `//`, trae `\` o caracteres de control) se
  reemplaza por `/`, la misma regla de `capa_estructura_sass/src/comun/volver.ts`; la pantalla siempre manda uno válido.
- **S8** · Nombre de la persona: `name` de Google; si no viene, el de la invitación; si no, lo anterior a `@` (como
  `invitaciones.ts:105`).
- **S9** · El documento de diseño (`capa_estructura_sass/01-diseno-construccion.md:190` y `:636`) deja Google fuera de
  la v1; la Spec (RF-50, ADR-050) es posterior y manda.
- **S10** · 375 px sin desborde: el botón y la pantalla nueva van dentro de `AccesoMarco`, el mismo marco de Entrar; lo
  mira el robot de capturas del PR (skill `stack-app` §Móvil).
- **S11** · La limpieza de C6 va antes de decidir el paso de la sesión: primero limpia, después INT-1 decide si hay paso
  de segundo factor (con el factor ya borrado, solo si la empresa lo exige). No agrega acción de bitácora ni aviso: la
  respuesta no los pide; la bitácora suma «inicio de sesión» como cualquier entrada. Fuente: Respuesta RF-50 · P6 («antes
  de abrir la sesión nueva»).
- **S12** · El pack de prueba de `google.test.ts` no trae `legal`, así RF-55 (bloque 5) no exige `aceptaTerminos` en C11
  y esta prueba sigue en verde (`01-spec-RF-55.md` S6, RO-99).
- **S13** · Las pruebas del núcleo van en `capabase_core/test/` y no co-ubicadas (gana la skill `reglas-proyecto` sobre
  `spec-factory`; se reporta).

## 7. Preguntas abiertas
Sin preguntas abiertas: las seis de la vuelta anterior (P1–P5 y la P6 que agregó el equipo) y la INT-1 · P2 quedaron
respondidas en `issue.md` §Respuestas y aplicadas en §3, C5, C6, C21, C22 y C27.

## 8. Fuera de la Spec
- Quitar el enlace con Google, o ver si una persona lo tiene, desde Seguridad.
- Cambiar la contraseña en Seguridad para quien nunca tuvo una (hoy exige la actual).
- Logo de Google y sus pautas de marca para el botón.
- La limpieza de C6 y los textos de C21 y C22 no están en la Spec: vienen de las Respuestas RF-50 · P4, P5 y P6, que
  mandan sobre esta spec; el responsable puede llevarlos a la Spec (RF-50) cuando la versione.
