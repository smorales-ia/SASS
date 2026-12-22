# Spec · tarea 64 · RF-50 · Ingreso con Google (tanda «cierre 2», bloque 3)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #64 · **Bloque:** 3/7 (con RF-51)

## 1. Objetivo
Quien entra, crea una cuenta o acepta una invitación puede hacerlo con su cuenta de Google cuando el despliegue
tiene `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`; sin ellas, nada cambia. El cambio vive en el núcleo (rutas,
motor, SDK) y en las pantallas comunes de acceso, así sirve a los dos nichos sin tocarlos (ADR-002).

## 2. Contexto (fuentes)
- Spec §1.11 · **RF-50** (fuente del requisito; sin ⚠ en el mapa). Leída por el mapa, línea 164.
- Spec §1.11 (encabezado, líneas 153–155): lo externo se construye y prueba con respuestas simuladas, queda apagado sin
  sus variables y se confirma con la cuenta real al final. ADR-050 («Lo externo se construye apagado»).
- RN-08 (Spec §1.1): un correo, una cuenta por SaaS. RF-04 (sesión en servidor, 14 días). RF-06 (correo confirmado y
  su texto «Confirma tu correo para continuar»). RF-08 (invitaciones, 409 «Ya existe una cuenta con ese correo»).
  RF-09 (enlaces con `CAPABASE_APP_URL`). RF-36 (pantallas de acceso). RF-11 (prueba al crear cuenta).
- RF-51 (segundo factor, mismo bloque) y RF-55 (aceptar términos, bloque 5): ver §3 NO.
- `capa_estructura_sass/06-plan-cierre-tandas.md` §5 B (las dos variables las crea el responsable en Google Cloud y
  van a Doppler `sass-juridico`).
- Issue #64, «Notas»: respuestas simuladas, una tabla «por confirmar» como `POR_CONFIRMAR_MP`, componentes de
  `@capabase/estructura`, 375 px sin desborde, sin dependencias nuevas (solo la de Sentry, que no es de este RF).
- RO-118 (fila en `RUTAS` y su caso de aislamiento por cada ruta nueva) · RO-110 (cuerpo acotado) · RO-106 (sin
  colección nueva) · RO-99 (lo que solo agrega no rompe pruebas viejas) · RO-86 (sin datos reales).
- Skills: `reglas-proyecto` (§Mensajes, §Regla D; `src/api/**`, `src/auth/**` y `src/engine/**` son riesgo alto),
  `stack-app` (§Innegociables, §Móvil, §Doppler).

## 3. Alcance
**SÍ**
- Un interruptor único del núcleo: el ingreso con Google está activo solo si `GOOGLE_CLIENT_ID` y
  `GOOGLE_CLIENT_SECRET` tienen texto; apagado, las rutas de Google responden 404 y ningún botón aparece.
- `GET auth/google` (pública): inicia OpenID Connect con código, `state`, `nonce` y PKCE (S256) y guarda lo necesario
  para la vuelta en una cookie propia, firmada, `HttpOnly`, de 10 minutos. Acepta `volver` y `invitacion`.
- `GET auth/google/vuelta` (pública): comprueba `state`, cambia el código por el token del ID (con el verificador PKCE),
  valida emisor, audiencia, vencimiento y `nonce`, y exige `email_verified`.
- Correo con cuenta: guarda en la persona el identificador de Google (`sub`) y abre su sesión (la de siempre, 14 días).
- Correo sin cuenta: lleva a una pantalla que pide el nombre de la empresa; `POST auth/google/cuenta` crea la cuenta
  (empresa, prueba, persona admin con el correo ya confirmado) y abre la sesión.
- Invitación vigente aceptada con Google solo si el correo de Google es el de la invitación.
- Ningún token de Google se guarda (ni en la base, ni en una cookie, ni en el log).
- Botón «Continuar con Google» en Entrar, Crear cuenta y la tarjeta de invitación vigente, solo con el ingreso activo.
- Textos de error de la vuelta mostrados en Entrar y en la invitación.
- SDK: `api.googleSignup(orgName)`; las 3 rutas en `RUTAS` y en la lista de públicas de la prueba de aislamiento.
- Tabla `POR_CONFIRMAR_GOOGLE` con lo que se confirma con la cuenta real; variables en el README del núcleo.

**NO**
- Pedir el código del segundo factor tras entrar con Google: lo pide RF-51 («entrar (con contraseña o con Google) pide
  el código», Spec §1.11), spec hermana `01-spec-RF-51.md` del mismo bloque 3. Esta spec no agrega ese paso; la vuelta
  de Google abre la sesión con el mismo `Sesiones.crear` que usa la contraseña, para que RF-51 la intercepte en un solo
  lugar (ver P1).
- Aceptar términos y privacidad al crear la cuenta con Google: lo pide RF-55 («Crear cuenta exige aceptarlos», Spec
  §1.12), spec hermana `01-spec-RF-55.md` del bloque 5, que se construye después de este (ver P2).
- El límite por IP de crear cuenta (5 por hora) aplicado a `POST auth/google/cuenta`: es de RF-47 (bloque 2, Spec
  §1.11); esta spec no lo agrega (ver P3).
- Validar la firma del token del ID con las llaves públicas de Google: el token llega directo del servidor de Google por
  TLS, lo que OpenID Connect admite como validación del emisor (Core §3.1.3.7, punto 6); sin dependencias nuevas.
- Marcar `correoVerificado` en una cuenta existente que entra con Google, quitar o cambiar el enlace con Google desde
  Seguridad, crear contraseña a quien entró solo con Google: la Spec no lo pide (§8).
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
| `capabase_core/src/engine/capabase.ts` | modificar | entrar o enlazar por correo, y crear la cuenta con el correo confirmado sin contraseña |
| `capabase_core/src/cuentas/invitaciones.ts` | modificar | aceptar una invitación con el correo de Google |
| `capabase_core/src/types.ts` | modificar | `User.googleSub?: string` |
| `capabase_core/src/client.ts` | modificar | `api.googleSignup(orgName)` |
| `capabase_core/README.md` | modificar | variables `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y las rutas `auth/google*` |
| `capabase_core/test/google.test.ts` | crear | C1–C17 y C24 |
| `capabase_core/test/aislamiento.test.ts` | modificar | las 3 rutas nuevas en `PUBLICAS_PERMITIDAS` (C25) |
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
| `capa_estructura_sass/src/acceso/google.test.tsx` | crear | C18–C23 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 64`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas de producción).

**Datos de las pruebas** (inventados, RO-86): `GOOGLE_CLIENT_ID=cliente-prueba`, `GOOGLE_CLIENT_SECRET=secreto-prueba`,
`CAPABASE_APP_URL=https://app.prueba.cl`, correo `persona@prueba.cl`, `sub` `sub-1`, empresa «Empresa Prueba». Google
se simula con `fetch` reemplazado en la prueba (nunca una llamada real); el token del ID simulado es
`base64url(cabecera).base64url(datos).firma-prueba`, con datos válidos por omisión: `iss` `https://accounts.google.com`,
`aud` `cliente-prueba`, `exp` una hora adelante, el `nonce` de la cookie, `email` `persona@prueba.cl`, `email_verified`
`true`, `sub` `sub-1`, `name` «Persona Prueba». La respuesta simulada del canje trae además `access_token`
`acceso-prueba-123` y `refresh_token` `refresco-prueba-456`. Se usa `FileStore` en un directorio temporal.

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
- **C4** · Dado un inicio hecho con su cookie · Cuando la vuelta llega con `code=codigo-prueba` y el `state` correcto ·
  Entonces hay un solo `fetch`, un `POST` a la URL de canje de `POR_CONFIRMAR_GOOGLE`, cuyo cuerpo trae
  `grant_type=authorization_code`, `code=codigo-prueba`, `client_id=cliente-prueba`, `client_secret=secreto-prueba`,
  `redirect_uri=https://app.prueba.cl/api/auth/google/vuelta` y un `code_verifier` cuyo SHA-256 en base64url es el
  `code_challenge` del inicio; la llamada lleva `signal`
  · **Verifica:** `capabase_core/test/google.test.ts` › «C4 · canje del código con PKCE»
- **C5** · Dado `persona@prueba.cl` con cuenta creada por `POST /api/auth/register` y sin `googleSub` · Cuando la vuelta
  válida llega tras un inicio con `volver=/operaciones/abc` · Entonces responde 303 a `/operaciones/abc`, con la cookie
  de sesión del pack (`Max-Age=1209600`) y la cookie del inicio borrada (`Max-Age=0`); la persona queda con
  `googleSub` `sub-1`; `GET /api/auth/me` con esa cookie responde 200 con `persona@prueba.cl`; y la bitácora de su empresa
  suma «inicio de sesión»
  · **Verifica:** `capabase_core/test/google.test.ts` › «C5 · correo con cuenta: enlaza y entra»
- **C6** · Dado un inicio hecho · Cuando el token del ID trae, en cinco corridas, `aud` `otro-cliente`, `iss`
  `https://otro.prueba.cl`, `exp` una hora atrás, un `nonce` distinto, o `sub` `sub-2` para `persona@prueba.cl` que ya
  tiene `googleSub` `sub-1` (S5) · Entonces cada vuelta responde 303 a `/entrar?error=google`, sin cookie de sesión, y
  ninguna persona ni empresa cambia
  · **Verifica:** `capabase_core/test/google.test.ts` › «C6 · token del ID que no vale»
- **C7** · Dado un inicio hecho · Cuando el token del ID trae `email_verified` `false` · Entonces la vuelta responde 303
  a `/entrar?error=google_correo`, sin cookie de sesión y sin crear persona ni empresa
  · **Verifica:** `capabase_core/test/google.test.ts` › «C7 · correo no verificado por Google»
- **C8** · Dado un inicio hecho · Cuando el canje responde 500, y en otra corrida `fetch` lanza un error de red ·
  Entonces la vuelta responde 303 a `/entrar?error=google`, sin cookie de sesión, y lo que se escribió con
  `console.error` no contiene `secreto-prueba` ni `codigo-prueba`
  · **Verifica:** `capabase_core/test/google.test.ts` › «C8 · Google falla»
- **C9** · Dado `persona@prueba.cl` sin cuenta · Cuando la vuelta válida llega tras un inicio con `volver=/inicio` ·
  Entonces responde 303 a `/acceso/google?volver=%2Finicio`, con una cookie de alta pendiente `HttpOnly`, `Max-Age=600`,
  sin cookie de sesión, y la base no tiene persona ni empresa nuevas
  · **Verifica:** `capabase_core/test/google.test.ts` › «C9 · correo sin cuenta pide la empresa»
- **C10** · Dado el alta pendiente de C9 · Cuando se llama `POST /api/auth/google/cuenta` con `{"orgName":"Empresa
  Prueba"}` y esa cookie · Entonces responde 201 con la cookie de sesión; existe la empresa «Empresa Prueba» con
  suscripción en `prueba`; existe `persona@prueba.cl` con rol `admin`, `correoVerificado` `true`, `googleSub` `sub-1` y
  nombre «Persona Prueba»; la colección `tokens` no tiene un registro `verificacion` para ese correo; la bitácora de la
  empresa trae «organización creada»; y `POST /api/auth/login` con ese correo y la contraseña `cualquiera123` responde
  401 «El correo o la contraseña no coinciden»
  · **Verifica:** `capabase_core/test/google.test.ts` › «C10 · crea la cuenta con el correo confirmado»
- **C11** · Dado que no hay cookie de alta pendiente, o que pasaron más de 10 minutos, o que su firma fue alterada ·
  Cuando se llama `POST /api/auth/google/cuenta` con `{"orgName":"Empresa Prueba"}` · Entonces responde 400 con
  `{"error":"Algo no salió bien. Inténtalo de nuevo."}` y no crea persona ni empresa
  · **Verifica:** `capabase_core/test/google.test.ts` › «C11 · alta sin cookie vigente»
- **C12** · Dado el alta pendiente de C9 y `CAPABASE_ALLOW_SIGNUP=false` · Cuando se llama `POST /api/auth/google/cuenta`
  · Entonces responde 403 «El registro está cerrado. Pide una invitación a tu administrador.» (el mismo de
  `POST auth/register`) y no crea nada
  · **Verifica:** `capabase_core/test/google.test.ts` › «C12 · registro cerrado»
- **C13** · Dado el alta pendiente de C9 y, después, una cuenta creada con `persona@prueba.cl` por `POST auth/register` ·
  Cuando se llama `POST /api/auth/google/cuenta` · Entonces responde 409 «Ya existe una cuenta con ese correo» (RN-08)
  y hay una sola persona con ese correo
  · **Verifica:** `capabase_core/test/google.test.ts` › «C13 · RN-08 en el alta»
- **C14** · Dado una invitación vigente de «Empresa Prueba» para `persona@prueba.cl` con rol `editor` y sin cuenta con ese
  correo · Cuando se inicia con `GET /api/auth/google?invitacion=<token>&volver=%2Finicio` y la vuelta trae ese correo ·
  Entonces responde 303 a `/inicio` con la cookie de sesión; la persona queda en esa empresa con rol `editor`,
  `correoVerificado` `true` y `googleSub` `sub-1`; y `GET /api/auth/invitation/<token>` responde 410
  · **Verifica:** `capabase_core/test/google.test.ts` › «C14 · acepta la invitación con el mismo correo»
- **C15** · Dado la invitación vigente de C14 · Cuando la vuelta trae el correo `otra@prueba.cl` · Entonces responde 303
  a `/acceso/invitacion?t=<token>&error=google_otro_correo`, sin cookie de sesión, sin persona nueva, y
  `GET /api/auth/invitation/<token>` sigue respondiendo 200
  · **Verifica:** `capabase_core/test/google.test.ts` › «C15 · invitación con otro correo»
- **C16** · Dado una invitación anulada con `DELETE team/invitations/:id` después del inicio · Cuando la vuelta trae su
  correo · Entonces responde 303 a `/acceso/invitacion?t=<token>`, sin cookie de sesión y sin persona nueva
  · **Verifica:** `capabase_core/test/google.test.ts` › «C16 · invitación vencida o anulada»
- **C17** · Dado los recorridos de C5, C10 y C14 terminados · Cuando se lee el contenido de todos los archivos del
  directorio del `FileStore`, las cookies devueltas y lo escrito con `console.log` y `console.error` · Entonces ninguno
  contiene `acceso-prueba-123`, `refresco-prueba-456`, `firma-prueba` ni `secreto-prueba`
  · **Verifica:** `capabase_core/test/google.test.ts` › «C17 · no guarda tokens de Google»
- **C18** · Dado `FormEntrar`, `FormCrearCuenta` y `TarjetaInvitacion` (vigente) con `hrefGoogle="/api/auth/google?x=1"`
  · Cuando se dibujan · Entonces cada uno muestra un enlace con nombre accesible «Continuar con Google» y ese `href`; sin
  `hrefGoogle`, ninguno muestra el texto «Continuar con Google»
  · **Verifica:** `capa_estructura_sass/src/acceso/google.test.tsx` › «C18 · botón solo con hrefGoogle»
- **C19** · Dado `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` con texto en el servidor · Cuando se dibuja la ruta `Entrar`
  con `volver=/operaciones/abc` y `hrefInicio="/inicio"`, la ruta `CrearCuenta` con `hrefInicio="/inicio"` y la ruta
  `Acceso` en `invitacion` con `t=tok-prueba` y una invitación vigente simulada · Entonces el enlace «Continuar con
  Google» apunta a `/api/auth/google?volver=%2Foperaciones%2Fabc`, a `/api/auth/google?volver=%2Finicio` y a una URL
  con `invitacion=tok-prueba` y `volver=%2Finicio`; con cualquiera de las dos variables vacía, ninguna de las tres
  pantallas muestra «Continuar con Google»
  · **Verifica:** `capa_estructura_sass/src/acceso/google.test.tsx` › «C19 · rutas según el interruptor»
- **C20** · Dado la ruta `Entrar` · Cuando llega con `error=google`, con `error=google_correo` y con `error=otro` ·
  Entonces muestra, en la zona de error del formulario, «Algo no salió bien. Inténtalo de nuevo.», «Confirma tu correo
  para continuar» y ningún mensaje, en ese orden
  · **Verifica:** `capa_estructura_sass/src/acceso/google.test.tsx` › «C20 · errores de la vuelta en Entrar»
- **C21** · Dado la ruta `Acceso` en `invitacion` con `t=tok-prueba`, `error=google_otro_correo` y la invitación vigente
  simulada para `persona@prueba.cl` · Cuando se dibuja · Entonces muestra «Esta invitación es para persona@prueba.cl.
  Entra con la cuenta de Google de ese correo.» y el formulario de aceptar sigue disponible
  · **Verifica:** `capa_estructura_sass/src/acceso/google.test.tsx` › «C21 · invitación con otro correo»
- **C22** · Dado la ruta `Acceso` en el tramo `google` con `volver=/operaciones/abc` · Cuando se dibuja y se envía el
  formulario vacío · Entonces, dentro del marco de acceso (`AccesoMarco`), muestra el título «Crea tu cuenta en
  {productName}», el campo «Nombre de la empresa» y el error «Escribe el nombre de tu empresa.», sin llamar a
  `api.googleSignup`
  · **Verifica:** `capa_estructura_sass/src/acceso/google.test.tsx` › «C22 · pide el nombre de la empresa»
- **C23** · Dado la pantalla de C22 con «Empresa Prueba» escrito · Cuando se pulsa «Crear cuenta» · Entonces se llama
  `api.googleSignup("Empresa Prueba")`; mientras está en vuelo el botón está deshabilitado y dice «Creando cuenta…», y
  sigue así tras el éxito hasta `router.replace("/operaciones/abc")`; si la llamada falla con 409 «Ya existe una cuenta
  con ese correo» o sin red («No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.»), ese texto
  aparece junto al formulario y el botón vuelve a «Crear cuenta» habilitado (Regla D)
  · **Verifica:** `capa_estructura_sass/src/acceso/google.test.tsx` › «C23 · crear la cuenta con feedback»
- **C24** · Dado `fetch` simulado · Cuando se llama `api.googleSignup("Empresa Prueba")` · Entonces hace un `POST` a
  `/api/auth/google/cuenta` con el cuerpo `{"orgName":"Empresa Prueba"}`; y `capabase_core/README.md` nombra
  `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`
  · **Verifica:** `capabase_core/test/google.test.ts` › «C24 · SDK y README» (el README, además, con
  `grep -c "GOOGLE_CLIENT_SECRET" capabase_core/README.md` ≥ 1; hoy da 0)
- **C25** · Dado `capabase_core/test/aislamiento.test.ts` con las 3 rutas nuevas en `PUBLICAS_PERMITIDAS` · Cuando se
  corre `pnpm --filter @capabase/core test` · Entonces «C1 · RUTAS contiene las rutas de hoy y ninguna pública fuera de
  la lista» pasa y la suite del núcleo termina sin fallas
  · **Verifica:** `pnpm --filter @capabase/core test` (salida sin `FAIL`)

## 6. Riesgos y supuestos
- **Riesgo de datos:** crea empresas, personas y suscripciones de prueba, y escribe `googleSub` en personas existentes;
  todo dentro del mismo motor de `POST auth/register`. Ninguna escritura al orquestador (no hay). Las pruebas usan un
  `FileStore` temporal; nunca la base de `dev` ni de producción, y nunca Google real.
- **Riesgo de seguridad:** toma de cuenta por correo. Lo frenan `email_verified` (C7), `state` (C3), `nonce`, audiencia
  y `sub` (C6), PKCE (C4). `GOOGLE_CLIENT_SECRET` solo en el servidor (C2, C8, C17). La cookie del inicio y la del alta
  pendiente van firmadas, `HttpOnly`, 10 minutos, `Secure` en producción como la de sesión.
- **Nivel esperado: alto.** Lo suben `capabase_core/src/api/handler.ts` y `rutas.ts` (`src/api/**`),
  `capabase_core/src/auth/google.ts` (`src/auth/**`) y `capabase_core/src/engine/capabase.ts` (skill `reglas-proyecto`).
  Nunca auto-merge; lo revisa el responsable.
- **S1** · Los textos «Algo no salió bien. Inténtalo de nuevo.» (SDK, `capabase_core/src/client.ts:79`), «Confirma tu
  correo para continuar» (RF-06), «Ya existe una cuenta con ese correo» (RN-08, RF-08), «El registro está cerrado…»
  (`handler.ts:217`), «Ruta no encontrada» (`handler.ts:187`), «Crea tu cuenta en {productName}», «Nombre de la
  empresa», «Escribe el nombre de tu empresa.», «Crear cuenta» y «Creando cuenta…» (`form-crear-cuenta.tsx`) son
  literales existentes. El único texto nuevo es el de C21 (ver P4).
- **S2** · `redirect_uri` = `CAPABASE_APP_URL` + `/api/auth/google/vuelta` (RF-09 arma los enlaces con esa variable;
  existe en `dev` y `prd`). El interruptor depende solo de las dos variables de Google (RF-50 lo dice así).
- **S3** · `POR_CONFIRMAR_GOOGLE` parte con: autorización `https://accounts.google.com/o/oauth2/v2/auth`, canje
  `https://oauth2.googleapis.com/token`, emisores `https://accounts.google.com` y `accounts.google.com`, alcance
  `openid email profile`, y la URI de vuelta que se registra en Google Cloud. Se confirman con la cuenta real en la
  etapa 6 (`06-plan-cierre-tandas.md` §5 B y C.3).
- **S4** · La persona creada con Google no tiene contraseña: la huella queda vacía y `verifyPassword` la rechaza
  (`capabase_core/src/auth/auth.ts:14`); puede crear una con «¿Olvidaste tu contraseña?» (RF-07).
- **S5** · Si la persona ya tiene `googleSub` y llega otro `sub` con el mismo correo, no entra (303 a
  `/entrar?error=google`): evita que una cuenta de Google distinta tome la cuenta (C6, quinta corrida).
- **S6** · Con invitación y un correo que ya tiene cuenta, gana «la enlaza y entra» de RF-50: entra a su cuenta y la
  invitación queda pendiente (RN-08 impide aceptarla).
- **S7** · `volver` que no es una ruta relativa del sitio (empieza con `//`, trae `\` o caracteres de control) se
  reemplaza por `/`, la misma regla de `capa_estructura_sass/src/comun/volver.ts`; la pantalla siempre manda uno válido.
- **S8** · Nombre de la persona: `name` de Google; si no viene, el de la invitación; si no, lo anterior a `@` (como
  `invitaciones.ts:105`).
- **S9** · El documento de diseño (`capa_estructura_sass/01-diseno-construccion.md:190` y `:636`) deja Google fuera de
  la v1; la Spec (RF-50, ADR-050) es posterior y manda.
- **S10** · 375 px sin desborde: el botón y la pantalla nueva van dentro de `AccesoMarco`, el mismo marco de Entrar; lo
  mira el robot de capturas del PR (skill `stack-app` §Móvil).

## 7. Preguntas abiertas
- P1 · ¿La spec `01-spec-RF-51.md` pide el código tras la vuelta de Google? Si no lo pide, el bloque de integración
  (INT-1) debe unirlos: la vuelta de Google con segundo factor activo lleva a la pantalla del código en vez de abrir la
  sesión · **Bloquea:** no · **Se resuelve con:** Spec §1.11 RF-51 y `01-spec-RF-51.md`
- P2 · RF-55 (bloque 5) debe agregar la aceptación de términos a la pantalla de empresa de Google
  (`form-empresa-google.tsx`) y a `POST auth/google/cuenta`, como supone la recepción en sus «Dudas» · **Bloquea:** no
  · **Se resuelve con:** Spec §1.12 RF-55 y `01-spec-RF-55.md`
- P3 · ¿El límite de RF-47 «crear cuenta admite 5 por hora por IP» cuenta también las altas con Google? Supuesto: sí, y
  lo une INT-1 · **Bloquea:** no · **Se resuelve con:** Spec §1.11 RF-47
- P4 · Texto de C21 («Esta invitación es para {correo}. Entra con la cuenta de Google de ese correo.»): la Spec no trae
  uno y la skill `reglas-proyecto` pide literales de la Spec; se usa este supuesto y el responsable lo corrige en la
  revisión (`CLAUDE.md`, «Autonomía») · **Bloquea:** no · **Se resuelve con:** Spec §1.11 RF-50
- P5 · Para `email_verified` falso se reutiliza «Confirma tu correo para continuar» (RF-06): ¿basta, o se quiere un texto
  que diga «en Google»? · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-06

## 8. Fuera de la Spec
- Marcar como confirmado el correo de una cuenta existente que entra con Google.
- Quitar el enlace con Google, o ver si una persona lo tiene, desde Seguridad.
- Cambiar la contraseña en Seguridad para quien nunca tuvo una (hoy exige la actual).
- Logo de Google y sus pautas de marca para el botón.
