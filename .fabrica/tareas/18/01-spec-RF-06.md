# Spec · tarea 18 · RF-06 · Verificación de correo (bloque 4 «verificación, recuperación e invitaciones»)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-06`, bloque 4 de 8 · reescrita entera con las dos rondas de «Respuestas» del issue)

## 1. Objetivo
Crear una cuenta (`POST auth/register`) pasa a enviar a quien la crea un enlace para confirmar su correo, válido 24 h,
y la deja entrar igual. Mientras no confirme, la persona usa la prueba pero no puede invitar (403 «Confirma tu correo
para continuar»); confirma con `POST auth/verify` y pide otro enlace con `POST auth/verify/resend` (uno cada 60 s; el
nuevo anula el anterior). Quien acepta una invitación queda confirmado y las personas que ya existen al desplegar quedan
verificadas. Solo núcleo (motor, API y pruebas): las pantallas son de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.3 · **RF-06** (fila del mapa: línea 56, sin ⚠). Es la fuente de todo el SÍ.
- Spec §1.3 · **RF-09** (tokens de un solo uso: 32 bytes base64url, solo su SHA-256 guardado, consumo atómico, 410 con
  un mensaje que ofrece pedir otro, enlaces con `CAPABASE_APP_URL`). Módulo `capabase_core/src/auth/tokens.ts` de
  `01-spec-RF-09.md` §3: `createToken` (anula los vigentes del mismo tipo y correo), `consumeToken`, `tokenLink`; 410 con
  M1 «Este enlace venció o ya se usó. Pide un enlace nuevo.» para `verificacion`, también para un token que no existe
  o de otro tipo (su S9). · **RF-08** (`POST team` crea la invitación; `POST auth/invitation/:token/accept` «crea el
  usuario verificado»; `01-spec-RF-08.md` §4: `invite` del motor cablea con `cuentas/invitaciones.ts`). Las dos son del
  mismo bloque 4.
- Spec §1.3 · **RF-05** (mensaje del límite: «Demasiados intentos. Espera unos minutos y vuelve a intentar.»): ver S3.
- Spec §1.7 · **RF-25** (`app.avisos.emitir(evento, datos)` con `datos` = `{ orgId, uid, nombre, enlace, periodo }` para
  `verificar_correo`, `app.avisos.reintentar(ahora)`: `01-spec-RF-25.md` §3 y C8), **RF-26** (`CapabaseConfig.correo`,
  doble inyectable con `enviar({ para, asunto, texto, html })`: `01-spec-RF-26.md` §3 y C14; `htmlCorreo` y `botonCorreo`),
  **RF-29** (`verificar_correo`: destinatario `usuario`, solo canal `correo`, `apagable: false`: `01-spec-RF-29.md` C2, C3,
  C4), **RF-30** (texto de `verificar_correo`, tabla de Spec §1.7 línea 107: asunto «Confirma tu correo», cuerpo «Hola
  {nombre}. Para confirmar tu correo en {producto}, usa este enlace: {enlace}. Vence en 24 horas.»). Bloque 3, anterior a
  este. `01-spec-RF-30.md` §3 NO (línea 86) deja a RF-06 emitir `verificar_correo`: está en el SÍ.
- Spec §1.1 · **RN-09** (sin proveedor de correo el sistema funciona igual) · **RN-06** (textos fijos sobrios).
- Spec §1.2 · **RF-03** y `01-spec-RF-03.md` §3, C1, C4 y S6 (tabla `RUTAS` en `capabase_core/src/api/rutas.ts`; lista
  `PUBLICAS_PERMITIDAS` en `capabase_core/test/aislamiento.test.ts`; cada bloque agrega su
  `capabase_core/test/aislamiento/casos-<bloque>.ts`; el editor de cada empresa se siembra con inserción directa, no con
  `POST team`).
- Spec §1.6 · RF-19…RF-21, RF-24 (contratar y cambiar de plan, tanda B): solo para trazar el NO.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §3 (`users` + `correoVerificado: boolean`; colección `tokens`), §6 (línea 177: enlace `…/acceso/verificar?t=…`;
  línea 182: «Crear cuenta… deja entrar enseguida»), §14 (`POST auth/verify` pública; `POST auth/verify/resend` con sesión).
- Código medido (FA-48, esta vuelta): nada de esto existe hoy (Grep de `correoVerificado`, `auth/verify`, «Confirma tu
  correo» y `cuentas/` en `capabase_core/src`: 0 coincidencias; no existen `capabase_core/src/cuentas/`, `avisos/` ni
  `auth/tokens.ts`). `register` → `createAccount` en `capabase_core/src/engine/capabase.ts:238-255`; la cuenta de
  demostración también pasa por `createAccount` (`:175-178`); `invite` en `:321-332`; `publicUser` copia todo salvo
  `passwordHash` (`:233-236`); `whenReady()` en `:161`; `MemoryStore` en `capabase_core/src/store/file-store.ts:122`;
  `CapabaseConfig.store` en `capabase.ts:63`. Pruebas de hoy que invitan: `core.test.ts:345`, `privacidad.test.ts:74`,
  `:193`, `:260` y `:292`.
- ADR-002 (el cambio va en `capabase_core`) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86
  (datos inventados, nunca `idea_base/`).
- Issue #18, Notas: módulos nuevos en `capabase_core/src/cuentas/`; «capabase.ts delega en ellos y no crece»; «Correo y
  Brevo con fetch simulado»; sin dependencias nuevas.
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre la regla de tests co-ubicados de la
  skill `spec-factory`; se reporta); `src/engine/**` y `src/api/**` son riesgo alto.
- Pedido: sin adjuntos.
- **Respuestas** (`issue.md` §Respuestas) que esta spec aplica. Primera ronda:
  - RF-06 · P1: las personas que ya existen al desplegar quedan verificadas; solo las cuentas nuevas nacen sin verificar → C4, C18.
  - RF-09 · P5: pedir un enlace nuevo del mismo tipo para el mismo correo anula los anteriores → C19.
  - INT-1 · P1: RF-03 C1 pasa a «contiene»; cada bloque que agrega una ruta pública la suma a la lista permitida de esa
    prueba en su mismo bloque; toda ruta con sesión de empresa necesita su caso → C14 y §4.
  - INT-1 · P4: RF-30 C11 busca solo cuerpos completos de los avisos → C15.
  - INT-1 · P5: RF-06 cambia `core.test.ts` y `privacidad.test.ts` a propósito; basta con que pasen en verde → C17.
  - INT-1 · P6: botón del correo `verificar_correo`: «Confirmar mi correo» → C21.
  - INT-1 · P7: los correos con token no guardan el enlace ni el token en `avisos` y no se reintentan; si fallan quedan
    `fallido` y la persona pide otro enlace → C11, C20.
  - INT-1 · P8: desde el bloque 2, `capabase.ts` crece solo con cableado (líneas que crean o pasan módulos y delegan) → C16.
  - INT-1 · P9 y RF-27 · P1 (segunda ronda): `verificar_correo` no se puede apagar (`apagable: false`) → S14 (lo construye RF-29).
  - «Todas las demás preguntas: se acepta el supuesto»: S3, S10, S11, S12 y S13.
  
  Segunda ronda:
  - RF-08 · P1: los tipos distintos de `invitacion` (entre ellos `verificacion`) siguen anulando por tipo y correo → C19, S9.
  - RF-26 · P1: `htmlCorreo(asunto, cuerpo, boton?, producto?)`; quien emite pasa siempre `pack.branding.productName`;
    los textos del botón viven en `botonCorreo` → C21.
  - Ninguna otra respuesta de la segunda ronda nombra a RF-06; esta spec no tenía preguntas abiertas.

## 3. Alcance
**SÍ**
- Cada usuario tiene el dato `correoVerificado` (booleano); `GET auth/me` lo devuelve en `user` (diseño §3 · S1).
- `POST auth/register` crea la cuenta con `correoVerificado: false`, responde como hoy (201 con la cookie de sesión: «deja
  entrar») y emite `verificar_correo` a quien crea la cuenta, con un enlace `CAPABASE_APP_URL` + `/acceso/verificar?t=<token>`
  que vence a las 24 h (RF-06 · RF-09 · RF-30 · S4).
- El correo lleva un botón «Confirmar mi correo» con el enlace y el nombre del producto en su HTML (Respuestas INT-1 · P6
  y RF-26 · P1).
- Ni el token ni el enlace quedan en la colección `avisos`; si el correo falla, el registro de correo queda `fallido`, no
  se reintenta y el registro de la cuenta no falla (Respuesta INT-1 · P7 · RN-09).
- Sin verificar, la persona usa la prueba: las rutas de hoy siguen respondiendo como antes (RF-06 «usa la prueba»).
- Sin verificar, `POST team` (invitar) responde 403 «Confirma tu correo para continuar» y no crea nada ni envía nada (RF-06).
- Una sola función del núcleo, exportada desde `capabase_core/src/cuentas/verificacion.ts`, `exigirCorreoVerificado(session)`,
  lanza ese 403 solo si `user.correoVerificado` es `false`; `invite` del motor la llama antes de crear la invitación y
  queda lista para que contratar un plan la use (RF-06 · Respuesta RF-06 · P1).
- Una persona que ya existía al desplegar (su registro en `users` no trae el campo) queda verificada: `GET auth/me` la
  devuelve con `correoVerificado: true` y puede invitar si es admin (Respuesta RF-06 · P1).
- `POST auth/verify { token }` (pública, sin sesión): un token de verificación vigente marca `correoVerificado: true` a su
  dueño; vencido (más de 24 h) o ya usado responde 410 con M1 y no cambia nada; un token que no existe o un cuerpo sin
  token responde 4xx y no cambia nada (RF-06 · RF-09).
- `POST auth/verify/resend` (con sesión) emite otro `verificar_correo` a la persona de la sesión con un token nuevo de
  24 h y deja sin valor los enlaces de verificación anteriores de esa persona; como mucho uno cada 60 s por persona; la
  llamada que llega antes responde 429 y no envía (RF-06 · Respuestas RF-09 · P5 y RF-08 · P1 · S3).
- Una persona que acepta una invitación por `POST auth/invitation/:token/accept` (RF-08) queda con `correoVerificado: true`
  y puede invitar si es admin (RF-06 «quedan verificadas»).
- `RUTAS` (RF-03) suma `POST auth/verify` con `sesion: false` y `POST auth/verify/resend` con `sesion: true`; la ruta con
  sesión tiene su caso de la matriz de aislamiento en un archivo propio (RF-03 a); `POST auth/verify` entra en
  `PUBLICAS_PERMITIDAS` de `capabase_core/test/aislamiento.test.ts` (Respuesta INT-1 · P1).
- La lógica vive en `capabase_core/src/cuentas/verificacion.ts`; `capabase.ts` y `handler.ts` solo delegan (issue #18,
  Notas · Respuesta INT-1 · P8).
- Las pruebas existentes que invitan con un admin recién registrado lo dejan verificado antes de invitar, sin cambiar lo
  que afirman (`core.test.ts:345`, `privacidad.test.ts:74`, `:193`, `:260`, `:292`; y la siembra o el caso `POST team` de
  la matriz de RF-03 si dependen de que el admin pueda invitar) (Respuesta INT-1 · P5 · S10).

**NO**
- La mecánica común de tokens (generar 32 bytes, guardar solo el SHA-256, consumo atómico, el texto del 410, armar
  enlaces con `CAPABASE_APP_URL`, anular los anteriores del mismo tipo y correo): → #18 RF-09 · Spec §1.3, mismo bloque 4,
  `01-spec-RF-09.md` §3 SÍ (`capabase_core/src/auth/tokens.ts`). RF-06 la usa con su tipo `verificacion`.
- El catálogo de `verificar_correo` (destinatario, canal, `apagable`), su texto, el registro en `avisos`, la regla de no
  guardar el token ni reintentar los correos con token, `htmlCorreo`, `botonCorreo` y el adaptador de correo (→ #18 RF-25,
  RF-26, RF-29, RF-30 · Spec §1.7, bloque 3). Aquí solo la llamada a `app.avisos.emitir` y los criterios que miden el
  resultado de este evento (C1, C11, C20, C21).
- Construir `POST team` con invitación por enlace, `GET auth/invitation/:token`, `POST auth/invitation/:token/accept`,
  `team/invitations/:id/resend`, `DELETE team/invitations/:id` y `team/:id/reset-link` (→ #18 RF-08 · Spec §1.3, mismo
  bloque 4, `01-spec-RF-08.md` §3 SÍ). Aquí solo: el 403 al crear la invitación sin verificar (C3) y el resultado
  `correoVerificado: true` tras aceptar (C12).
- Aplicar el 403 al contratar o cambiar de plan: `POST account/subscribe` y `POST account/change-plan` no existen en esta
  tanda (RF-19…RF-21, RF-24 · Spec §1.6, tanda B sin número · recepción «Pedidos hermanos»); usarán `exigirCorreoVerificado`.
- `POST auth/forgot` y `POST auth/reset` (→ #18 RF-07 · Spec §1.3, mismo bloque 4).
- La franja «Confirma tu correo» de `GET account` (→ #18 RF-11 · Spec §1.4, bloque 5, `01-spec-RF-11.md` §3 SÍ); la franja
  con «Reenviar» en pantalla y la pantalla `/acceso/verificar` (RF-36, RF-40 · Spec §1.9, tanda C sin número · recepción
  «Pedidos hermanos»).
- Borrar tokens vencidos (tarea `limpieza`, RF-28 · Spec §1.7, tanda B sin número).
- La pantalla de equipo de los nichos y `app/api/[...path]/route.ts` (skill `reglas-proyecto`); lo mínimo de la pantalla de
  equipo es de RF-08 (issue #18, Notas).
- Métodos del SDK (`capabase_core/src/client.ts`), `capabase_core/docs/CONTRATO-UI.md`, `capabase_core/docs/PRIVACIDAD.md`
  y `capabase_core/README.md` (ver §8); entradas de bitácora nuevas; cambios a la cuenta de demostración (`cfg.demo`,
  S11); dependencias nuevas; refactor vecino.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cuentas/verificacion.ts` | crear | enviar la verificación (`createToken` tipo `verificacion` de RF-09 con `uid` y `oid`, `tokenLink` y `app.avisos.emitir("verificar_correo", …)`), verificar, reenviar con el tope de 60 s, `exigirCorreoVerificado(session)` y dar por verificada a la persona sin el campo |
| `capabase_core/src/engine/capabase.ts` | modificar | solo cableado: `register` crea con `correoVerificado: false` y delega el envío; `invite` llama `exigirCorreoVerificado` antes de crear; métodos de verificar y reenviar que delegan en `cuentas/verificacion.ts` |
| `capabase_core/src/api/handler.ts` | modificar | `POST auth/verify` (pública) y `POST auth/verify/resend` (con sesión), delegando en el motor |
| `capabase_core/src/api/rutas.ts` | modificar | (lo crea RF-03 en el bloque 1) dos entradas: `POST auth/verify` `sesion: false`, `POST auth/verify/resend` `sesion: true` |
| `capabase_core/src/types.ts` | modificar | `User.correoVerificado?: boolean` |
| `capabase_core/test/verificacion.test.ts` | crear | pruebas de C1..C13 y C18..C21 |
| `capabase_core/test/aislamiento/casos-verificacion.ts` | crear | caso de la matriz de RF-03 para `POST auth/verify/resend` (sesión de B, A queda igual) |
| `capabase_core/test/aislamiento.test.ts` | modificar | (lo crea RF-03) solo sumar `"POST auth/verify"` a `PUBLICAS_PERMITIDAS`, y dejar verificado al admin si su siembra lo necesita para invitar |
| `capabase_core/test/aislamiento/casos-base.ts` | modificar | (lo crea RF-03) solo si su siembra o su caso `POST team` dependen de que el admin pueda invitar: el admin queda verificado; nada más |
| `capabase_core/test/core.test.ts` | modificar | solo el caso «roles: un lector no puede crear trabajos» (línea 345): el admin queda verificado antes de invitar |
| `capabase_core/test/privacidad.test.ts` | modificar | solo `seedOrg` (líneas 72-78) y los casos de las líneas 193, 260 y 292: el admin queda verificado antes de invitar |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Datos de prueba comunes (inventados): `Capabase` con `store: new MemoryStore()`, `secret: "s"`, un pack de
prueba con `branding.productName: "Producto Prueba"` y una plantilla, y `correo:` un doble de `Correo` (`proveedor:
"consola"`) cuyo `enviar` guarda cada mensaje `{ para, asunto, texto, html }` (inyección de `01-spec-RF-26.md` C14);
`CAPABASE_APP_URL` = `https://app.prueba.test` (`vi.stubEnv`); reloj fijo con `vi.setSystemTime` en
T = `2026-12-01T12:00:00.000Z`. Llamadas por `createHandlers(app)` con `Request` estándar. «Registrar a Carla» =
`POST /api/auth/register { orgName: "Empresa Prueba", name: "Carla", email: "carla@example.com", password: "secreta789" }`
a la hora T; «token de un mensaje» = el valor del parámetro `t` del enlace que trae su `texto`
(`https://app.prueba.test/acceso/verificar?t=…` en la verificación). M1 = «Este enlace venció o ya se usó. Pide un
enlace nuevo.» (`01-spec-RF-09.md` §3).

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
  no tiene a `dario@example.com`, la colección `tokens` no tiene ningún registro con `email` = `dario@example.com` y el
  doble no guardó ningún mensaje con `para` = `dario@example.com`
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C3 · sin verificar no se puede invitar»
- **C4** · Dado `exigirCorreoVerificado` importada de `capabase_core/src/cuentas/verificacion.ts` y tres sesiones cuyo
  `user` tiene `correoVerificado: false`, `correoVerificado: true` y no tiene el campo · Cuando se llama con cada una ·
  Entonces con la primera lanza un `HttpError` con `status` 403 y mensaje «Confirma tu correo para continuar», y con la
  segunda y la tercera no lanza · **Respuesta:** issue.md §Respuestas RF-06 · P1
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C4 · una sola regla para lo que exige correo verificado»
- **C5** · Dado Carla registrada y el token del mensaje de C1 · Cuando a T + 1 h se llama `POST /api/auth/verify { token }`
  sin cookie ni `Authorization` · Entonces responde 200; `GET /api/auth/me` con la cookie de Carla trae
  `user.correoVerificado` = `true`; y `POST /api/team { email: "dario@example.com", role: "editor" }` con esa cookie responde 201
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C5 · el enlace confirma el correo y habilita invitar»
- **C6** · Dado Carla y Beto (`beto@example.com`, «Empresa Prueba B») registrados a la hora T, cada uno con el token de su
  mensaje · Cuando a T + 24 h − 1 min se verifica con el token de Carla y a T + 24 h + 1 min con el de Beto · Entonces la
  primera responde 200 y la segunda 410 con cuerpo `error` = M1; `GET /api/auth/me` con la cookie de Beto sigue con
  `user.correoVerificado` = `false`
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C6 · el enlace vence a las 24 horas»
- **C7** · Dado el estado final de C5 · Cuando se llama otra vez `POST /api/auth/verify` con el mismo token, después con
  `{ token: "no-existe" }` y después con `{}` · Entonces la primera responde 410 con cuerpo `error` = M1 y las otras dos con
  un status entre 400 y 499; ningún registro de `users` cambia (la colección es igual, `toEqual`, a la de antes de las tres
  llamadas)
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
- **C11** · Dado el doble de correo reemplazado por uno que lanza `Error("falla de prueba")` y cuenta sus llamadas ·
  Cuando se registra a Carla y después se llama `await app.avisos.reintentar(new Date(T + 2 h))` · Entonces el registro
  responde 201 con cabecera `Set-Cookie`; `GET /api/auth/me` con la cookie responde 200 con `user.correoVerificado` =
  `false` (RN-09); la colección `avisos` tiene exactamente un registro cuyo `evento` es `"verificar_correo"`, y ese
  registro tiene `canal` = `"correo"` y `estado` = `"fallido"`; y el doble recibió 1 llamada en total (el reintento no lo
  llamó) · **Respuesta:** issue.md §Respuestas INT-1 · P7
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C11 · un correo que falla no frena el registro ni se reintenta»
- **C12** · Dado Carla verificada como en C5 · Cuando con su cookie llama `POST /api/team { email: "dario@example.com",
  role: "admin" }`, se toma el valor de `t` del enlace del mensaje que el doble guardó para `dario@example.com`, se llama
  `POST /api/auth/invitation/<ese valor>/accept { name: "Dario", password: "secreta456" }` (RF-08) y, con la cookie que
  abre, `GET /api/auth/me` y `POST /api/team { email: "elena@example.com", role: "lector" }` · Entonces `GET /api/auth/me`
  trae `user.correoVerificado` = `true` y el `POST /api/team` de Dario responde 201 (no 403)
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C12 · quien acepta una invitación queda verificado»
- **C13** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` · Cuando la prueba la importa · Entonces tiene una entrada
  `{ metodo: "POST", patron: "auth/verify", sesion: false }` y una `{ metodo: "POST", patron: "auth/verify/resend",
  sesion: true }`, ninguna de las dos con `operador: true`
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C13 · las rutas de verificación están en la tabla»
- **C14** · Dado el cambio construido · Cuando corre `pnpm --filter @capabase/core exec vitest run aislamiento` desde la
  raíz · Entonces sale con código 0: el C1 de RF-03 acepta `POST auth/verify` como ruta pública (está en
  `PUBLICAS_PERMITIDAS`) y la ruta con sesión `POST auth/verify/resend` tiene su caso en
  `capabase_core/test/aislamiento/casos-verificacion.ts`, así que la completitud de RF-03 (su C4) no la marca
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** ese comando, código de salida 0
- **C15** · Dado el cambio construido · Cuando se corre desde la raíz `git grep -n "Confirma tu correo para continuar" -- capabase_core/src`
  · Entonces imprime exactamente una línea y es de `capabase_core/src/cuentas/verificacion.ts` (la regla en un solo lugar;
  grep porque es una regla de forma del código; hoy no imprime nada: Grep sobre `capabase_core/src` sin coincidencias)
  · **Respuesta:** issue.md §Respuestas INT-1 · P4 (el C11 de RF-30 busca solo cuerpos completos y no choca con esta línea)
  · **Verifica:** ese comando, una sola línea con ese archivo
- **C16** · Dado el cambio construido · Cuando se corren desde la raíz `git grep -n "correoVerificado" -- capabase_core/src/api/handler.ts`
  y `git grep -c "correoVerificado" -- capabase_core/src/engine/capabase.ts` · Entonces el primero no imprime nada y el
  segundo no imprime nada o imprime `capabase_core/src/engine/capabase.ts:1` (a lo más el valor inicial al crear la cuenta):
  leer, marcar y exigir la verificación vive en `cuentas/verificacion.ts` y el motor y el handler solo delegan (issue #18,
  Notas; hoy ninguno imprime nada; la búsqueda distingue mayúsculas, así que `exigirCorreoVerificado` no cuenta)
  · **Respuesta:** issue.md §Respuestas INT-1 · P8
  · **Verifica:** esos dos comandos, con esas salidas
- **C17** · Dado el cambio construido · Cuando corre `pnpm --filter @capabase/core test` desde la raíz · Entonces sale con
  código 0, con `core.test.ts` y `privacidad.test.ts` en verde · **Respuesta:** issue.md §Respuestas INT-1 · P5
  · **Verifica:** ese comando, código de salida 0
- **C18** · Dado un `store = new MemoryStore()`, una primera `Capabase` con ese `store` (datos comunes) en la que se
  registró a Carla, y después quitado el campo de su registro con
  `store.collection("users").update(<id de Carla>, (u) => { delete u.correoVerificado })` (cuenta creada antes del
  cambio) · Cuando se crea una segunda `Capabase` con el mismo `store` y los mismos datos comunes, se espera su
  `whenReady()` y, por su handler, se entra con `POST /api/auth/login { email: "carla@example.com", password: "secreta789" }`
  y con esa cookie se llaman `GET /api/auth/me` y `POST /api/team { email: "dario@example.com", role: "editor" }` ·
  Entonces `GET /api/auth/me` trae `user.correoVerificado` = `true` y el `POST /api/team` responde 201 (no 403)
  · **Respuesta:** issue.md §Respuestas RF-06 · P1
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C18 · quien ya existía al desplegar queda verificado»
- **C19** · Dado Carla registrada a la hora T, sin verificar, con el token del mensaje de C1 (el primero) · Cuando a
  T + 61 s llama con su cookie `POST /api/auth/verify/resend` y después se llama `POST /api/auth/verify` con el primer
  token y luego con el token del mensaje nuevo · Entonces la llamada con el primer token responde con un status entre 400
  y 499 y, justo después, `GET /api/auth/me` sigue con `user.correoVerificado` = `false`; la llamada con el token nuevo
  responde 200 · **Respuesta:** issue.md §Respuestas RF-09 · P5 y RF-08 · P1 (`verificacion` anula por tipo y correo)
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C19 · reenviar anula el enlace anterior»
- **C20** · Dado el estado final de C1 · Cuando se lee `JSON.stringify(await app.store.collection("avisos").find())` ·
  Entonces no contiene el token del mensaje de C1 ni el texto `/acceso/verificar?t=`
  · **Respuesta:** issue.md §Respuestas INT-1 · P7
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C20 · el enlace con token no queda en avisos»
- **C21** · Dado el estado final de C1 · Cuando se lee el `html` del mensaje que guardó el doble · Entonces contiene los
  textos «Confirmar mi correo» y «Producto Prueba» y tiene exactamente un `<a ` cuyo `href` es el mismo enlace
  `https://app.prueba.test/acceso/verificar?t=<token>` que trae el `texto`
  · **Respuesta:** issue.md §Respuestas INT-1 · P6 (texto del botón) y RF-26 · P1 (el HTML lleva el producto)
  · **Verifica:** `capabase_core/test/verificacion.test.ts` › «C21 · el correo trae el botón Confirmar mi correo»

Camino de error y Regla D: el camino de error son el 403 de C3 y C4, el 410 con M1 y los 4xx de C6, C7 y C19, el 429 de
C9, el 401 de C10 y el correo fallido de C11, con sus mensajes. No hay pantalla en esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base el campo `correoVerificado` de `users` y registros de verificación en la
  colección `tokens` de RF-09 (reversibles). Si el constructor resuelve C18 escribiendo `correoVerificado: true` a los
  usuarios sin el campo al arrancar, esa escritura toca a todas las personas existentes de todas las empresas en el primer
  arranque: es idempotente, pero el PR lo dice. Lo irreversible es un correo enviado: las pruebas usan solo el doble de
  `Correo.enviar`; en `dev`, sin `CORREO_PROVEEDOR`, el adaptador es `consola` (RF-26) y no envía nada. Sin escrituras al
  orquestador.
- **Riesgo operativo:** la pantalla `/acceso/verificar` llega con la tanda C, así que entre la tanda A y la C el enlace del
  correo no abre una pantalla de la app: las cuentas nuevas no pueden confirmar desde el navegador y no pueden invitar.
  Las personas que ya existían quedan verificadas (Respuesta RF-06 · P1). El PR debe decirlo.
- **Riesgo de seguridad:** el token viaja solo en el correo (`verificar_correo` va solo por correo: `01-spec-RF-29.md` C3),
  se guarda solo su SHA-256 (RF-09) y no queda en `avisos` (C20); `POST auth/verify` es pública pero solo cambia el dato
  del dueño del token; reenviar deja un solo enlace vigente (C19).
- **Nivel esperado: alto.** Toca `capabase_core/src/engine/capabase.ts`, `capabase_core/src/api/handler.ts`,
  `capabase_core/src/api/rutas.ts` y `capabase_core/src/cuentas/verificacion.ts` (`riesgo.reglas_proyecto` de
  `factory.config.json` y skill `reglas-proyecto`). Ya es el máximo; nunca auto-merge.
- **S1** · El campo se llama `correoVerificado` (diseño §3). `GET auth/me` lo devuelve porque `publicUser` copia todo salvo
  `passwordHash` (`capabase.ts:233-236`); la franja de RF-11 (bloque 5, `01-spec-RF-11.md` C8 y S5) y la de la tanda C
  (RF-40) lo leen.
- **S2** · Cómo queda verificada una persona sin el campo (leerlo como `true` al servirlo, o escribir `true` al arrancar)
  lo elige el constructor dentro de `cuentas/verificacion.ts`; C4 y C18 miden el resultado con las dos formas. Toda cuenta
  nueva nace con `correoVerificado: false` explícito (Respuesta RF-06 · P1).
- **S3** · La llamada a `resend` antes de 60 s responde 429 con el mensaje de límite que ya existe (RF-05) y no envía: RF-06
  fija «1 cada 60 s» pero no la respuesta (Respuesta: se acepta el supuesto). `01-spec-RF-05.md` §3 NO deja este límite a RF-06.
- **S4** · Ruta del enlace: `/acceso/verificar?t=<token>` (diseño §6 línea 177; `tokenLink("verificacion", …)` de
  `01-spec-RF-09.md` C10).
- **S5** · `POST auth/verify` es pública (el enlace puede abrirse en otro navegador) y `resend` va con sesión (diseño §14).
  Ambas responden 200 con `{ ok: true }`, como las demás acciones de `handler.ts`; `verify` no abre sesión.
- **S6** · El 410 lo responde la mecánica de RF-09 con M1; un token de otro tipo (recuperación, invitación) no verifica el
  correo. Un token anulado por un reenvío responde como uno usado (`01-spec-RF-09.md` §3); C19 acepta cualquier 4xx y C7
  acepta cualquier 4xx para un token que no existe o un cuerpo sin token (el handler puede rechazarlos antes con 400).
- **S7** · La clave de idempotencia de cada `verificar_correo` lleva un `periodo` propio de cada envío (p. ej. el id del
  token): así un reenvío no queda suprimido por RF-25 (`01-spec-RF-25.md` S4).
- **S8** · El tope de 60 s es por persona. Si el correo del registro cuenta para el tope no lo fija la Spec; ningún
  criterio depende de eso (C8, C9 y C19 parten en T + 61 s). Dónde se guarda el instante del último envío (p. ej. el
  `creado` del último token `verificacion`) lo elige el constructor.
- **S9** · La anulación de los enlaces anteriores al reenviar la hace `createToken` de RF-09 al crear el token nuevo
  (Respuestas RF-09 · P5 y RF-08 · P1: fuera de `invitacion`, un solo token vigente por tipo y correo); RF-06 la usa.
- **S10** · Si la siembra o un caso de la matriz de RF-03, u otra prueba de un bloque anterior, crea miembros con
  `POST team` desde un admin recién registrado, ese admin se deja verificado antes de invitar (§4); lo que afirman esas
  pruebas no cambia (Respuesta: se acepta el supuesto). Hoy RF-03 siembra al editor con inserción directa
  (`01-spec-RF-03.md` S6), así que probablemente basta con sumar `POST auth/verify` a `PUBLICAS_PERMITIDAS`.
- **S11** · La cuenta de demostración (`cfg.demo`, creada por `createAccount`) es una cuenta nueva: nace sin verificar y
  no puede invitar en desarrollo; esta spec no la cambia y ningún criterio la mide (Respuesta: se acepta el supuesto).
- **S12** · El 403 de correo sin verificar va solo al crear la invitación (`POST team`), no al reenviarla
  (`POST team/invitations/:id/resend`, RF-08) (Respuesta: se acepta el supuesto).
- **S13** · Qué responde `resend` si la persona ya está verificada no lo fija la Spec; ningún criterio lo mide (Respuesta:
  se acepta el supuesto).
- **S14** · `verificar_correo` no se puede apagar en las preferencias (`apagable: false`, Respuestas INT-1 · P9 y RF-27 ·
  P1); lo construye y lo mide RF-29 (`01-spec-RF-29.md` C4) en el bloque 3. Aquí ningún criterio lo repite.
- **S15** · El orden entre el 403 de esta RF y el 403 de rol (`requireRole`) de un no admin sin verificar no lo fija la
  Spec; ningún criterio lo mide (C3 usa a la admin). RF-12 tampoco fija su orden frente al 402 (`01-spec-RF-12.md` S6).

## 7. Preguntas abiertas
Ninguna: las ocho de la primera versión quedaron respondidas en `issue.md` §Respuestas (RF-06 · P1, INT-1 · P1 y P4, y
las demás aceptando su supuesto: S3, S10, S11, S12, S13), y la segunda ronda no trae preguntas de RF-06; sus respuestas
RF-08 · P1 y RF-26 · P1 están aplicadas en C19 y C21.

## 8. Fuera de la Spec
- Métodos del SDK (`capabase_core/src/client.ts`) para `auth/verify` y `auth/verify/resend` y su entrada en
  `capabase_core/docs/CONTRATO-UI.md`: los pide el diseño §14, no la Spec; el issue acota la tanda a «API, motor y pruebas».
- Una entrada de bitácora «correo verificado»: ni la Spec ni el diseño la piden.
- Que las personas existentes queden verificadas (Respuesta RF-06 · P1) y que reenviar anule el enlace anterior
  (Respuestas RF-09 · P5 y RF-08 · P1) son decisiones del responsable escritas en el issue, todavía sin línea en Spec §1.3
  RF-06 / RF-09: conviene sumarlas a la Spec (no lo hace esta tarea).
