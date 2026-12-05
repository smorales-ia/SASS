# Spec · bloque 4/8 · verificación, recuperación e invitaciones (tarea 18)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-06 · C1». -->

- **Bloque:** 4/8 · **RF:** RF-06, RF-07, RF-08, RF-09 · **Base:** no

---

<!-- 01-spec-RF-06.md -->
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

---

<!-- 01-spec-RF-07.md -->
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

---

<!-- 01-spec-RF-08.md -->
# Spec · tarea 18 · RF-08 Invitaciones por enlace (bloque 4 · verificación, recuperación e invitaciones)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-08`)
- **Reescrita con las Respuestas del issue, primera y segunda ronda** (`issue.md:18-49`). Lo que cambia frente a la
  versión anterior: RF-08 · P1 (`issue.md:44`: la anulación de invitaciones vale solo dentro de la misma empresa → §3,
  C25, C29, C30, S14; la antigua P1 sale de §7) y RF-08 · PRIVACIDAD (`issue.md:40`: `capabase_core/docs/PRIVACIDAD.md`
  entra a §4 → §3, C31). El resto sigue igual, con las citas de la segunda ronda que lo confirman (RF-26 · P1, RF-27 · P1,
  RF-07 · P1).

## 1. Objetivo
Invitar a una persona deja de crear su usuario con una contraseña temporal: el admin crea una invitación de 7 días, el
núcleo envía el enlace por correo y la persona invitada lo abre, ve empresa, quién invita, rol y correo, y al aceptar
crea su usuario verificado con su propia contraseña y entra. El admin ve, reenvía y anula invitaciones pendientes, y
«restablecer acceso» pasa a enviar un enlace. Núcleo (motor, API, pruebas y el aviso de privacidad) y lo mínimo de la
pantalla de equipo de cada nicho para que no se rompa.

## 2. Contexto (fuentes)
- Spec §1.3 · **RF-08** (fila del mapa: línea 58, 1 línea; sin ⚠).
- Spec §1.1 · **RN-08** (un correo pertenece a una sola cuenta por SaaS) · **RN-01** (dato de otra empresa: 404 como si
  no existiera) · **RN-06** (textos fijos, sobrios, sin signos de exclamación) · **RN-09** (sin proveedor de correo el
  sistema funciona igual).
- Spec §1.3 · **RF-09** (tokens de un solo uso, solo su SHA-256, 410 vencido o usado, enlaces con `CAPABASE_APP_URL`) ·
  **RF-06** («las personas que aceptan una invitación quedan verificadas»; sin verificar no se puede invitar) · **RF-07**
  (recuperación: token de 1 h y `POST auth/reset`) · **RF-04** (sesión en servidor: aceptar abre una sesión). RF-06, RF-07
  y RF-09 son del mismo bloque 4; RF-04 del bloque 2.
- Spec §1.7 · **RF-30** tabla «Textos de avisos», filas `invitacion` (línea 108 de la Spec: asunto «{invitador} te invitó
  a {empresa}», cuerpo con «Vence en 7 días.») y `recuperar_contrasena` (línea 109: asunto «Crea una contraseña nueva») ·
  **RF-25** (`avisos.emitir`, `avisos.reintentar`, expuesto como `app.avisos`) · **RF-26** (`Correo.enviar({ para, asunto,
  texto, html })`, inyectable por `CapabaseConfig.correo`; `htmlCorreo` y `botonCorreo`). Bloque 3.
- Specs hermanas que dejan algo a esta (Grep `→ #18` y `RF-08` en `01-spec-*.md`): `01-spec-RF-30.md` §3 NO (emitir
  `invitacion` → RF-08) · `01-spec-RF-07.md` §3 NO (`POST team/:id/reset-link` → RF-08) · `01-spec-RF-04.md` §3 NO (no toca
  `team/:id/reset-password` ni `POST team`; y el punto de `PRIVACIDAD.md` §3 sobre contraseñas temporales → RF-08) ·
  `01-spec-RF-09.md` §3 NO (crear, listar, reenviar y anular invitaciones, aceptar, `reset-link`) · `01-spec-RF-06.md` §3
  NO (construir `POST team` por enlace y las rutas de invitación; la pantalla de equipo mínima) · `01-spec-RF-25.md` §3 NO
  (borrar en la baja `tokens` e invitaciones → RF-09 y RF-08) · `01-spec-RF-16.md` §3 NO (que los correos con token no
  guarden el enlace ni se reintenten → RF-08 y RF-25). Todo está en el SÍ.
- `01-spec-RF-09.md`: el módulo `capabase_core/src/auth/tokens.ts` (`createToken`, `consumeToken`, `readToken`,
  `listTokens`, `revokeTokens`, `deleteOrgTokens`, `tokenLink`) es el único que abre la colección `tokens` (su C13); los
  enlaces `…/acceso/invitacion?t=` y `…/acceso/restablecer?t=` los arma `tokenLink` (su C10). Su S11 (anular sin mirar la
  empresa) lo corrige su reescritura por la Respuesta RF-08 · P1 (`issue.md:44`).
- `01-spec-RF-25.md` §3 SÍ (líneas 82-83): los correos con token (`verificar_correo`, `recuperar_contrasena`,
  `invitacion`) no guardan el enlace ni el token en `avisos`; si fallan quedan `fallido` sin reintento.
- `01-spec-RF-02.md` S5: la anulación de invitaciones vigentes va con un filtro de igualdad con `tipo`, `email` y `oid`
  (Respuesta RF-08 · P1).
- `01-spec-RF-03.md`: `RUTAS` en `capabase_core/src/api/rutas.ts`, `PUBLICAS_PERMITIDAS` y la lista de 43 rutas con sesión
  en `capabase_core/test/aislamiento.test.ts` (C1), casos en `capabase_core/test/aislamiento/casos-*.ts` con `casos`,
  `sembrar` y `fotoA`, y completitud (C4). Su S3 ya prevé que esta spec quite `POST team/:id/reset-password` de C1 y de
  `casos-base.ts`.
- `01-spec-RF-04.md` §4 y C24: RF-04 reescribe en `PRIVACIDAD.md` §3 solo el punto «Tokens de sesión» (bloque 2); el
  punto «Contraseñas en claro» queda para esta spec.
- `01-spec-RF-12.md` S7 (`Capabase.invite` sigue siendo la entrada de `POST team`) y `01-spec-RF-13.md` §4 (ruta
  `capabase_core/src/cuentas/invitaciones.ts`).
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §2 (`cuentas/` lleva las invitaciones), §3 (colección global `tokens`, tipo `invitacion`), §6 (enlaces y tablas
  «Invitar», «Aceptar invitación», «Restablecer el acceso de un miembro»), §14 (rutas; línea 558: `POST team/:id/reset-link`
  reemplaza `reset-password`).
- `capa_estructura_sass/04-prompts-v0.md` línea 74 (`Invitacion { id, email, rol, enviada, vence }`) y línea 81
  (`DatosInvitacion { empresa, invitador, rol, email }`).
- `capa_estructura_sass/02-plan-construccion-tandas.md` §4 «Tanda A», líneas 88–90: la pantalla de equipo muestra
  «Invitación enviada» en vez de la contraseña.
- Código medido (FA-48, 5-dic-2026): no existen `capabase_core/src/cuentas/` ni `capabase_core/src/auth/tokens.ts`; la
  contraseña temporal sigue en `capabase.ts:321-331` (`invite`) y `:346-354` (`resetMemberPassword`), `auth.ts:54`
  (`randomPassword`), `handler.ts:102` (`reset-password`), `client.ts:170` y `:173`, `CONTRATO-UI.md:65`,
  `PRIVACIDAD.md:47-48`, `team-tab.tsx:79-80` y `:283`, `configuracion/page.tsx:216`, `:240-241`, `:402-430` y `:458`; y en
  las pruebas `core.test.ts:345-346` y `privacidad.test.ts:74-77`, `:117`, `:180` (`app.team(...)` leído como lista),
  `:193-197`, `:227-228`, `:260`, `:292-294` y `:314`.
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · ADR-010 (nada se envía sin una persona: el correo lo
  dispara el admin) · RO-26 · RO-86.
- Skill `reglas-proyecto`: `src/engine/**`, `src/auth/**`, `src/api/**` son riesgo alto; la prueba del núcleo va en
  `capabase_core/test/` (gana sobre los tests co-ubicados de la skill `spec-factory`; se reporta).
- Issue #18, Notas: «de las pantallas actuales, solo lo mínimo para que la invitación sin contraseña temporal no rompa la
  pantalla de equipo de cada nicho» · «Sin dependencias nuevas».
- **Respuestas** (`issue.md` §Respuestas, de `smorales-ia`):
  - Primera ronda:
    - INT-1 · P1 (`issue.md:22`): RF-03 C1 pasa a «contiene»; este bloque suma sus rutas públicas a la lista permitida
      de esa prueba; toda ruta con sesión de empresa sigue con su caso en la matriz → §3, C20.
    - INT-1 · P5 (`issue.md:26`): `core.test.ts` y `privacidad.test.ts` los cambia RF-08 a propósito → §3, C24.
    - INT-1 · P6 (`issue.md:27`): botón `invitacion` «Aceptar invitación», `recuperar_contrasena` «Crear contraseña
      nueva» → C2, C17.
    - INT-1 · P7 (`issue.md:28`): los correos con token no guardan el enlace ni el token en `avisos` y no se reintentan:
      si fallan quedan `fallido` y el admin reenvía la invitación; del token se guarda solo su SHA-256 → C3, C26.
    - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado → §3, §4.
    - RF-09 · P5 (`issue.md:31`): un enlace nuevo del mismo tipo para el mismo correo anula los anteriores → C13, C25,
      C28; para `invitacion` lo precisa RF-08 · P1 de la segunda ronda.
    - RF-27 · P3 (`issue.md:33`): `GET team` no devuelve `preferenciasAvisos` de nadie → C12.
    - RF-25 · P2 (`issue.md:34`): dar de baja la empresa borra también sus tokens e invitaciones → C27.
    - `issue.md:35` («se acepta el supuesto»): S8 (`GET team` a todo rol) y S11 (textos provisorios de las pantallas).
  - Segunda ronda:
    - RF-08 · PRIVACIDAD (`issue.md:40`): `PRIVACIDAD.md` entra a §4; de §3 sale lo de las contraseñas temporales que
      «se muestran una sola vez al admin»: ahora son enlaces de un solo uso que solo recibe la persona por correo y de los
      que se guarda solo el SHA-256 → §3, §4, C31.
    - RF-08 · P1 (`issue.md:44`): para `invitacion`, crear un token anula solo los vigentes con el mismo correo y la misma
      empresa (`oid`); una invitación de otra empresa nunca anula ni cambia la de A; aceptada una, aceptar la otra
      responde 409 «Ya existe una cuenta con ese correo» (RN-08); los demás tipos siguen anulando por tipo y correo →
      §3, C25, C29, C30, S14.
    - RF-26 · P1 (`issue.md:41`): los textos del botón viven en `botonCorreo` de `avisos/correo.ts` y quien emite pasa
      `producto`; aquí no se escribe ningún texto de botón → §3 NO, S10.
    - RF-27 · P1 (`issue.md:42`): `invitacion` y `recuperar_contrasena` son `apagable: false` → S16.
    - RF-07 · P1 (`issue.md:43`): el máximo de 3 por hora de `POST auth/forgot` cuenta los tokens `recuperacion` creados
      para ese correo → S17.
    - `issue.md:49` («se acepta el supuesto»): esta spec no tenía preguntas abiertas en la segunda ronda fuera de P1.
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- `POST team { email, name?, role }` (solo admin) crea una invitación que vence a los 7 días, envía el enlace por correo
  y responde 201 con la invitación; no crea usuario ni devuelve contraseña temporal. Deja en la bitácora «persona
  invitada» con `<correo> (<rol>)`, como hoy.
- El correo es el evento `invitacion` de RF-30 (asunto y cuerpo de su fila), emitido por `avisos.emitir`, con el enlace
  `<CAPABASE_APP_URL>/acceso/invitacion?t=<token>` armado con `tokenLink` de RF-09; su HTML lleva el botón «Aceptar
  invitación» (Respuestas INT-1 · P6 y RF-26 · P1).
- El token en claro y el enlace no quedan guardados en ningún registro del store, tampoco en `avisos` (RF-09; Respuesta
  INT-1 · P7).
- Un correo de invitación que falla queda `fallido`, no se reintenta y la invitación sigue pendiente para reenviarla
  (Respuesta INT-1 · P7).
- Invitar de nuevo, desde la misma empresa, un correo con una invitación pendiente de esa empresa, o reenviarla, anula el
  enlace anterior: queda un solo enlace vigente y una sola invitación pendiente de ese correo en esa empresa (Respuestas
  RF-09 · P5 y RF-08 · P1).
- Una invitación de otra empresa al mismo correo no anula ni cambia la de A: el enlace de A sigue respondiendo 200 y A la
  sigue viendo en `GET team`. Aceptada una de las dos, aceptar la otra responde 409 «Ya existe una cuenta con ese correo»
  (Respuesta RF-08 · P1 · RN-08).
- `POST team` con un correo que ya tiene cuenta en esta base (de cualquier empresa) responde 409 «Ya existe una cuenta
  con ese correo» sin crear invitación ni enviar correo (RN-08). Correo inválido y rol inválido: los 400 de hoy.
- `GET team` responde `{ miembros, invitaciones }`: los miembros como hoy, sin `passwordHash` ni `preferenciasAvisos`
  (Respuesta RF-27 · P3), y las invitaciones pendientes (no aceptadas, no anuladas, no vencidas) de la empresa.
- `POST team/invitations/:id/resend` (solo admin): envía un enlace nuevo, anula el anterior y la invitación vence 7 días
  después del reenvío.
- `DELETE team/invitations/:id` (solo admin): anula la invitación; su enlace deja de valer (410).
- `GET auth/invitation/:token` (sin sesión) responde `{ empresa, invitador, rol, email }`.
- `POST auth/invitation/:token/accept { name, password }` (sin sesión) crea el usuario en la empresa y con el rol de la
  invitación, con el correo verificado, abre su sesión (cookie, registro en `sesiones`) y consume el token: un segundo
  uso, un enlace vencido o anulado responden 410 sin crear usuario. Contraseña de menos de 8 caracteres: 400 y el token
  sigue sirviendo. Si el correo ya tiene cuenta al aceptar: 409 «Ya existe una cuenta con ese correo» (RN-08).
- `POST team/:id/reset-link` (solo admin) reemplaza a `POST team/:id/reset-password`: envía al miembro el correo
  `recuperar_contrasena` de RF-30 con `<CAPABASE_APP_URL>/acceso/restablecer?t=<token>` y el botón «Crear contraseña
  nueva», no cambia su contraseña, anula el enlace de restablecimiento anterior de ese correo y deja «acceso
  restablecido» en la bitácora, como hoy. `POST team/:id/reset-password` deja de existir (404).
- Rol distinto de admin en las cuatro rutas de admin: 403 «Tu rol no permite esta acción». Invitación o miembro de otra
  empresa: 404 y nada cambia (RN-01).
- Dar de baja la empresa (`DELETE org`) borra también sus invitaciones y los tokens de sus personas (Respuesta RF-25 · P2);
  los de otras empresas quedan.
- La lógica vive en `capabase_core/src/cuentas/invitaciones.ts`; `capabase.ts` y `handler.ts` solo cablean (Respuesta
  INT-1 · P8). La colección `tokens` se sigue abriendo solo en `capabase_core/src/auth/tokens.ts` (RF-09 C13): lo que
  falte (anular las invitaciones vigentes por `tipo`, `email` y `oid`; listar, anular, borrar por empresa) se agrega ahí.
- `randomPassword` sale de `capabase_core/src/auth/auth.ts` (queda sin uso; `01-spec-RF-09.md` §3 NO lo deja a RF-08).
- `RUTAS` gana las 5 rutas nuevas y pierde `POST team/:id/reset-password`; las 2 públicas se suman a
  `PUBLICAS_PERMITIDAS` y `POST team/:id/reset-password` sale de la lista de rutas con sesión de RF-03 C1 (Respuesta
  INT-1 · P1; `01-spec-RF-03.md` S3); los casos de las 3 rutas nuevas con sesión van en un archivo nuevo
  `casos-invitaciones.ts`.
- SDK (`capabase_core/src/client.ts`): `team` con la forma nueva, `invite` sin contraseña temporal y `resetMemberPassword`
  reemplazado por un método que llama a `reset-link` (lo usan las dos pantallas de equipo).
- Pantalla de equipo de cada nicho, solo lo mínimo: lee `miembros` de la respuesta nueva; tras invitar cierra el diálogo
  y muestra «Invitación enviada» (sin contraseña); «restablecer» llama al método nuevo y avisa que se envió el enlace; los
  textos que hablan de contraseña temporal en el diálogo de invitar y en el de restablecer se reemplazan (S11) y los
  diálogos que muestran la contraseña temporal se quitan.
- Las pruebas existentes que entraban con la contraseña temporal (`core.test.ts`, `privacidad.test.ts`) pasan a entrar
  con una invitación aceptada, conservando sus aserciones de bitácora, exportación y baja; la de `privacidad.test.ts:180`
  lee `miembros` (Respuesta INT-1 · P5).
- `capabase_core/docs/CONTRATO-UI.md`: la fila de equipo (línea 65) deja de nombrar `reset-password` y `temporaryPassword`.
- `capabase_core/docs/PRIVACIDAD.md` §3, punto «Contraseñas en claro» (líneas 47-48): sigue diciendo que solo se guarda la
  huella irreversible, y la frase de las contraseñas temporales que «se muestran una sola vez al admin» se reemplaza por:
  invitar y restablecer el acceso envían enlaces de un solo uso que solo recibe la persona por correo, y de cada enlace
  se guarda solo su SHA-256 (Respuesta RF-08 · PRIVACIDAD).

**NO**
- El módulo de tokens en sí (32 bytes, base64url, solo el SHA-256, consumo atómico, textos del 410, `tokenLink`)
  (→ #18 RF-09 · Spec §1.3, mismo bloque 4; `01-spec-RF-09.md` §3 SÍ). Aquí se usa y se le agregan las funciones que
  RF-08 necesita si RF-09 no las trae.
- El 403 «Confirma tu correo para continuar» al invitar sin correo verificado (→ #18 RF-06 · Spec §1.3, mismo bloque 4;
  `01-spec-RF-06.md` §3 SÍ). Aquí las pruebas parten de admins verificados.
- `POST auth/reset`, que consume el enlace de `reset-link` y cierra las sesiones, y su límite de 3 por hora (→ #18 RF-07 ·
  Spec §1.3, mismo bloque 4; `01-spec-RF-07.md` §3 SÍ).
- El 402 `limite_miembros` contando invitaciones pendientes (→ #18 RF-12 · Spec §1.4, bloque 5) y el 402
  `cuenta_suspendida` en mutaciones de equipo (→ #18 RF-13 · Spec §1.4, bloque 5).
- Registro, reintentos, catálogo, textos, preferencias, HTML y textos de botón de los avisos, incluida la regla general de
  que un correo con token no guarda su enlace ni se reintenta (→ #18 RF-25, RF-26, RF-27, RF-29, RF-30 · Spec §1.7,
  bloque 3; `01-spec-RF-25.md` §3 SÍ líneas 82-83): aquí solo se emiten y se mide lo que deja cada envío.
- Borrar en la baja los `avisos`, `sesiones` y la suscripción de la empresa (→ #18 RF-25, RF-04, RF-11 · Respuesta
  RF-25 · P2): aquí solo tokens e invitaciones.
- Otras partes de `capabase_core/docs/PRIVACIDAD.md`: §2 fila de `sesiones`, §3 «Tokens de sesión» y §7 (→ #18 RF-04 ·
  Spec §1.3, bloque 2; `01-spec-RF-04.md` §4), el párrafo de `intentos` (→ #18 RF-05 · Spec §1.3), la fila de `avisos`
  (→ #18 RF-25 · Spec §1.7) y los cobros y la bitácora de plataforma (→ #18 RF-16 · Spec §1.5).
- Pantalla de aceptar invitación y de invitación vencida (Spec §1.9 RF-36) y sección Equipo con invitaciones pendientes,
  reenviar, anular y contador (Spec §1.9 RF-38): tanda C sin número (recepción «Pedidos hermanos»).
- Métodos del SDK para `resend`, `DELETE team/invitations/:id`, `GET auth/invitation/:token` y `accept` (ver §8).
- Cambiar otros textos de las pantallas: títulos, botones, estados vacíos, quitar persona, cambiar rol; la ayuda del perfil
  jurídico «Si entraste con una contraseña temporal, cámbiala aquí.» (`configuracion/page.tsx:174`) y la ayuda de la
  entrada jurídica (`capausuario_nicho_juridico/app/page.tsx:236`): son de la tanda C (Spec §1.9 RF-36, RF-38).
- Revocar sesiones al quitar a alguien (RF-04, bloque 2), `PATCH team/:id` y `DELETE team/:id`: quedan como están.
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts`; dependencias nuevas; refactor de otras funciones de `capabase.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cuentas/invitaciones.ts` | crear | invitar, listar pendientes, reenviar, anular, datos por token, aceptar, enlace de restablecimiento, borrar en la baja; emite `invitacion` y `recuperar_contrasena`; sin abrir `tokens` directo |
| `capabase_core/src/auth/tokens.ts` | modificar | (lo crea RF-09 en este bloque) solo si RF-09 no lo trae: al crear un token `invitacion`, anular los vigentes con el mismo `email` y el mismo `oid` (los demás tipos, por `tipo` y `email`); listar las invitaciones de una empresa; anular un token por id; borrar los de una empresa y sus personas |
| `capabase_core/src/auth/auth.ts` | modificar | solo quitar `randomPassword` |
| `capabase_core/src/engine/capabase.ts` | modificar | `team`, `invite`, el restablecimiento y la baja (`deleteOrg`) cablean con `cuentas/invitaciones.ts`; se quita la contraseña temporal |
| `capabase_core/src/api/handler.ts` | modificar | las 5 rutas nuevas; aceptar pone la cookie de sesión como `auth/register`; se quita `reset-password` |
| `capabase_core/src/api/rutas.ts` | modificar | `RUTAS`: + `GET auth/invitation/:token` y `POST auth/invitation/:token/accept` (`sesion: false`), + `POST team/invitations/:id/resend`, `DELETE team/invitations/:id`, `POST team/:id/reset-link` (`sesion: true`); − `POST team/:id/reset-password` |
| `capabase_core/src/types.ts` | modificar | tipos de la invitación, de `GET team` y de los datos por token |
| `capabase_core/src/client.ts` | modificar | `team`, `invite` y el método de `reset-link` (reemplaza a `resetMemberPassword`) |
| `capabase_core/src/avisos/avisos.ts` | modificar | solo si RF-25 no lo trae: que un correo con token no guarde el enlace y quede `fallido` sin reintento (C3, C26) |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | fila de equipo (línea 65) |
| `capabase_core/docs/PRIVACIDAD.md` | modificar | solo §3, punto «Contraseñas en claro» (líneas 47-48) |
| `capabase_core/test/invitaciones.test.ts` | crear | pruebas de C1..C19 y C25..C30 |
| `capabase_core/test/aislamiento/casos-invitaciones.ts` | crear | `casos`, `sembrar` y `fotoA` de las 3 rutas nuevas con sesión |
| `capabase_core/test/aislamiento/casos-base.ts` | modificar | solo quitar el caso de `POST team/:id/reset-password` y, si el caso de `GET team` lee la respuesta como lista, que lea `miembros` e `invitaciones` |
| `capabase_core/test/aislamiento.test.ts` | modificar | solo C1 de RF-03: + las 2 públicas en `PUBLICAS_PERMITIDAS` y − `POST team/:id/reset-password` de la lista de rutas con sesión |
| `capabase_core/test/core.test.ts` | modificar | «roles: un lector no puede crear trabajos» entra con invitación aceptada |
| `capabase_core/test/privacidad.test.ts` | modificar | `seedOrg`, bitácora y API HTTP entran con invitación aceptada y `reset-link`; la línea 180 lee `miembros`; mismas aserciones de bitácora, exportación y baja |
| `capausuario_nicho_generico/components/app/settings/team-tab.tsx` | modificar | lo mínimo (§3 SÍ, S11) |
| `capausuario_nicho_juridico/app/(app)/configuracion/page.tsx` | modificar | lo mínimo (§3 SÍ, S11) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-08). Datos de prueba comunes (inventados): `Capabase` con `MemoryStore`, `secret: "s"`, pack de
prueba con `branding.productName: "Producto Prueba"`, `correo` = un doble de `Correo.enviar` que guarda sus llamadas
`{ para, asunto, texto, html }` y responde bien salvo donde se dice (inyectado por `CapabaseConfig.correo`, RF-26),
`vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test")`, reloj fijo con `vi.setSystemTime` en
T = `2026-12-01T12:00:00.000Z`. Empresa A «Empresa Prueba» creada con `POST auth/register` (admin «Admin Prueba»,
`admin@prueba.test`, `secreta123`) y su usuario marcado `correoVerificado: true` directo en `users` (S9). Empresa B
«Empresa Otra» igual, con admin «Admin Otra», `otra@prueba.test`, también marcado `correoVerificado: true`. Un editor y
un lector de A (`editor@prueba.test`, `lector@prueba.test`, contraseña `secreta456`) se insertan directo en `users`.
Llamadas por `createHandlers(app)` con `Request` estándar. «Token de la última llamada» = el grupo 1 de
`/\/acceso\/(?:invitacion|restablecer)\?t=([A-Za-z0-9_-]{43})/` sobre el `texto` de la última llamada al doble.

- **C1** · Dado el admin de A con sesión y ninguna invitación · Cuando `POST team { email: "nueva@prueba.test", name: "Nueva Persona", role: "editor" }`
  · Entonces responde 201 con un cuerpo de claves exactas `email`, `enviada`, `id`, `rol`, `vence`, con `email` =
  `"nueva@prueba.test"`, `rol` = `"editor"`, `new Date(enviada).getTime()` = T y `new Date(vence).getTime()` = T + 604800000;
  la colección `users` no tiene ningún registro con ese correo; y `GET audit` del admin trae una entrada «persona invitada»
  con detalle `nueva@prueba.test (editor)`
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C1 · invitar crea una invitación de 7 días sin usuario»
- **C2** · Dado la invitación de C1 · Cuando se mira el doble de correo · Entonces tiene exactamente 1 llamada, con
  `para` = `"nueva@prueba.test"`, `asunto` = «Admin Prueba te invitó a Empresa Prueba», un `texto` que contiene
  `https://app.prueba.test/acceso/invitacion?t=` seguido de 43 caracteres base64url y que contiene «Vence en 7 días.», y un
  `html` que contiene «Aceptar invitación» y ese mismo enlace; y la colección `avisos` tiene un registro con
  `evento: "invitacion"`, `canal: "correo"` y el `orgId` de A
  · **Respuesta:** issue.md §Respuestas INT-1 · P6 y RF-26 · P1
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C2 · el enlace sale en el correo invitacion»
- **C3** · Dado la invitación de C1 y su token de la última llamada · Cuando se serializa con `JSON.stringify` todo lo que
  devuelve `find()` de las colecciones `tokens`, `avisos`, `users`, `orgs` y `org_audit` · Entonces ninguna serialización
  contiene el token, y la de `avisos` no contiene `acceso/invitacion?t=`
  · **Respuesta:** issue.md §Respuestas INT-1 · P7
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C3 · ni el token ni el enlace quedan en el store»
- **C4** · Dado el token de C2 · Cuando `GET auth/invitation/<token>` sin cookie · Entonces responde 200 con exactamente
  `{ empresa: "Empresa Prueba", invitador: "Admin Prueba", rol: "editor", email: "nueva@prueba.test" }`
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C4 · ver la invitación por su enlace»
- **C5** · Dado el token de C2 · Cuando `POST auth/invitation/<token>/accept { name: "Nueva Persona", password: "clave-nueva-1" }`
  sin cookie · Entonces responde 201 con `Set-Cookie` de la cookie de sesión del pack; `GET auth/me` con esa cookie responde
  200 con `user.email` = `"nueva@prueba.test"`, `user.role` = `"editor"`, `user.name` = `"Nueva Persona"` y `org.id` = id
  de A; el registro de `users` de ese correo tiene `correoVerificado: true`; `sesiones` tiene un registro con su `uid`; y
  `POST auth/login { email: "nueva@prueba.test", password: "clave-nueva-1" }` responde 200
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C5 · aceptar crea el usuario verificado y abre su sesión»
- **C6** · Dado la aceptación de C5 · Cuando se repite `POST auth/invitation/<token>/accept` con `password: "otra-clave-2"`,
  luego `GET auth/invitation/<token>` y luego `GET team` como admin de A · Entonces las dos primeras responden 410 con
  `error` no vacío; `users` sigue con 1 registro de `nueva@prueba.test`; y `GET team` responde 200 con `miembros` que
  contiene `nueva@prueba.test` e `invitaciones` = `[]`
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C6 · el enlace se usa una sola vez»
- **C7** · Dado una invitación creada en T para `tarde@prueba.test` · Cuando `GET auth/invitation/<token>` a
  T + 7 días − 1 minuto, y luego, a T + 7 días + 1 minuto, `GET auth/invitation/<token>` y
  `POST auth/invitation/<token>/accept { name: "Tarde", password: "clave-nueva-1" }` · Entonces la primera responde 200,
  las otras dos 410, y `users` no tiene `tarde@prueba.test`
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C7 · la invitación vence a los 7 días»
- **C8** · Dado una invitación vigente para `corta@prueba.test` · Cuando `POST auth/invitation/<token>/accept { name: "Corta", password: "corta" }`
  · Entonces responde 400 «La contraseña debe tener al menos 8 caracteres», `users` no tiene `corta@prueba.test`, y luego
  `GET auth/invitation/<token>` responde 200
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C8 · contraseña corta no consume el enlace»
- **C9** · Dado el admin de A con sesión · Cuando `POST team` con `{ email: "admin@prueba.test", role: "editor" }` y con
  `{ email: "OTRA@prueba.test", role: "lector" }` (admin de B, en mayúsculas) · Entonces ambas responden 409 «Ya existe
  una cuenta con ese correo», `GET team` trae `invitaciones` = `[]` y el doble de correo tiene 0 llamadas
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C9 · correo con cuenta en esta base responde 409»
- **C10** · Dado una invitación vigente para `doble@prueba.test` y después `POST auth/register { orgName: "Empresa Tercera", name: "Doble", email: "doble@prueba.test", password: "secreta789" }` con respuesta 201
  · Cuando `POST auth/invitation/<token>/accept { name: "Doble", password: "clave-nueva-1" }` · Entonces responde 409
  «Ya existe una cuenta con ese correo» y `users` tiene 1 solo registro de `doble@prueba.test`, de «Empresa Tercera»
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C10 · aceptar con un correo que ya tiene cuenta responde 409»
- **C11** · Dado el admin de A con sesión · Cuando `POST team { email: "no-es-correo", role: "editor" }` y
  `POST team { email: "rol@prueba.test", role: "jefe" }` · Entonces la primera responde 400 «Revisa el correo: no parece
  válido», la segunda 400 «Rol no válido», y el doble de correo tiene 0 llamadas
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C11 · correo o rol inválidos no invitan»
- **C12** · Dado en A: una invitación a `vieja@prueba.test` creada en T; el reloj movido a T + 8 días; invitaciones a
  `uno@prueba.test`, `dos@prueba.test`, `tres@prueba.test` y `cuatro@prueba.test`; la de `tres` aceptada y la de `cuatro`
  anulada con `DELETE team/invitations/:id` · Cuando el admin de A llama `GET team` · Entonces responde 200 con un objeto de
  claves exactas `invitaciones` y `miembros`; `invitaciones` tiene 2 ítems, los de `uno@prueba.test` y `dos@prueba.test`,
  cada uno con claves exactas `email`, `enviada`, `id`, `rol`, `vence`; `miembros` tiene los correos del admin, del editor,
  del lector y de `tres@prueba.test`, y ningún miembro tiene la clave `passwordHash` ni la clave `preferenciasAvisos`
  · **Respuesta:** issue.md §Respuestas RF-27 · P3
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C12 · GET team lista miembros e invitaciones pendientes»
- **C13** · Dado una invitación a `reenvio@prueba.test` creada en T con su token t1 · Cuando a T + 2 días el admin llama
  `POST team/invitations/<id>/resend` · Entonces responde 200; el doble de correo suma 1 llamada con `para` =
  `"reenvio@prueba.test"` y un token t2 distinto de t1; `GET auth/invitation/<t2>` responde 200;
  `GET auth/invitation/<t1>` responde 410; y `GET team` trae en `invitaciones` exactamente 1 ítem con `email` =
  `"reenvio@prueba.test"`, con `new Date(vence).getTime()` = T + 2 días + 604800000
  · **Respuesta:** issue.md §Respuestas RF-09 · P5
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C13 · reenviar manda un enlace nuevo por 7 días y anula el anterior»
- **C14** · Dado una invitación vigente a `anulada@prueba.test` con su token · Cuando el admin llama
  `DELETE team/invitations/<id>` y después se llama `GET auth/invitation/<token>` y
  `POST auth/invitation/<token>/accept { name: "Anulada", password: "clave-nueva-1" }` · Entonces el `DELETE` responde
  200, `GET team` ya no la lista, las otras dos responden 410 y `users` no tiene `anulada@prueba.test`
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C14 · anular deja el enlace sin efecto»
- **C15** · Dado una invitación vigente de A (id I) y el editor y el lector de A con sesión · Cuando cada uno llama
  `POST team { email: "x@prueba.test", role: "lector" }`, `POST team/invitations/<I>/resend`, `DELETE team/invitations/<I>`
  y `POST team/<id del admin>/reset-link`, y además se llaman las cuatro sin cookie · Entonces con sesión las ocho
  responden 403 «Tu rol no permite esta acción», sin cookie las cuatro responden 401 «Tu sesión terminó. Vuelve a entrar.»,
  la invitación I sigue en `GET team` del admin y el doble de correo no suma llamadas
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C15 · solo un admin gestiona invitaciones»
- **C16** · Dado una invitación vigente de A a `secreta@prueba.test` (id I) y el admin de B con sesión · Cuando B llama
  `POST team/invitations/<I>/resend`, `DELETE team/invitations/<I>`, `POST team/<id del editor de A>/reset-link` y
  `GET team` · Entonces las tres primeras responden 404 sin `secreta@prueba.test` ni `editor@prueba.test` en el cuerpo,
  el `GET team` de B no contiene `secreta@prueba.test`, la invitación I sigue en `GET team` de A y el doble de correo no
  suma llamadas (RN-01)
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C16 · invitaciones y miembros de otra empresa responden 404»
- **C17** · Dado el editor de A (contraseña `secreta456`) · Cuando el admin de A llama `POST team/<id del editor>/reset-link`
  · Entonces responde 200 con un cuerpo sin la clave `temporaryPassword`; el doble de correo suma 1 llamada con `para` =
  `"editor@prueba.test"`, `asunto` = «Crea una contraseña nueva», un `texto` con
  `https://app.prueba.test/acceso/restablecer?t=` seguido de 43 caracteres base64url y un `html` que contiene «Crear
  contraseña nueva»; `POST auth/login` del editor con `secreta456` sigue respondiendo 200; y `GET audit` del admin trae
  «acceso restablecido» con detalle `editor@prueba.test`
  · **Respuesta:** issue.md §Respuestas INT-1 · P6 y RF-26 · P1
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C17 · reset-link envía el enlace sin cambiar la contraseña»
- **C18** · Dado el editor de A · Cuando el admin de A llama `POST team/<id del editor>/reset-password` · Entonces responde
  404 «Ruta no encontrada» y `POST auth/login` del editor con `secreta456` sigue respondiendo 200
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C18 · reset-password ya no existe»
- **C19** · Dado una invitación de A creada con `POST team` sin `name` para `sinnombre@prueba.test` · Cuando se acepta con
  `{ name: "", password: "clave-nueva-1" }` · Entonces responde 201 y el usuario creado tiene `name` = `"sinnombre"` (la
  parte antes de la arroba, como hoy al invitar)
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C19 · aceptar sin nombre usa el del correo»
- **C20** · Dado `RUTAS` con las rutas nuevas, `PUBLICAS_PERMITIDAS` con `GET auth/invitation/:token` y
  `POST auth/invitation/:token/accept`, y los casos de `capabase_core/test/aislamiento/casos-invitaciones.ts` (B contra la
  invitación y el editor de A en las 3 rutas nuevas con sesión) · Cuando se corre, desde la raíz (antes,
  `test -d node_modules || pnpm install --frozen-lockfile`),
  `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose` · Entonces sale con código 0 con
  `FileStore` y con `PostgresStore` (RF-03 C1 no encuentra públicas fuera de la lista y C4 no encuentra rutas sin caso ni
  casos sin ruta)
  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** ese comando, código 0
- **C21** · Dado el cambio construido · Cuando se corren desde la raíz
  `grep -rn "temporaryPassword\|resetMemberPassword\|reset-password\|randomPassword" capabase_core/src capabase_core/docs capausuario_nicho_generico/components capausuario_nicho_juridico/app`
  y `grep -n "temporaryPassword\|resetMemberPassword" capabase_core/test/core.test.ts capabase_core/test/privacidad.test.ts`
  · Entonces las dos salidas son vacías (hoy el primero encuentra, entre otras, `capabase_core/src/engine/capabase.ts:321`,
  `capabase_core/src/auth/auth.ts:54` y `capausuario_nicho_generico/components/app/settings/team-tab.tsx:79`; el segundo,
  `core.test.ts:345` y `privacidad.test.ts:75`). `capabase_core/test/invitaciones.test.ts` queda fuera porque C17 y C18
  nombran esas palabras
  · **Verifica:** los dos comandos, salida vacía (grep porque mide que ninguna capa quedó con la contraseña temporal)
- **C22** · Dado el cambio construido · Cuando se corren desde la raíz `grep -l "Invitación enviada" capausuario_nicho_generico/components/app/settings/team-tab.tsx "capausuario_nicho_juridico/app/(app)/configuracion/page.tsx"`
  y `pnpm typecheck` · Entonces el grep imprime las dos rutas (texto del plan `capa_estructura_sass/02-plan-construccion-tandas.md`
  §4, línea 90) y `pnpm typecheck` sale con código 0 (las dos pantallas compilan con `{ miembros, invitaciones }` y el
  método nuevo del SDK)
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta S11)
  · **Verifica:** los dos comandos (grep y typecheck porque los nichos no tienen pruebas de componentes)
- **C23** · Dado el cambio construido · Cuando se corre desde la raíz
  `grep -rln "acceso/invitacion\|acceso/restablecer" capabase_core/src` · Entonces la salida es exactamente la línea
  `capabase_core/src/auth/tokens.ts` (los enlaces los arma solo `tokenLink` de RF-09; `cuentas/invitaciones.ts` lo llama;
  hoy la búsqueda con Grep sobre `capabase_core` no da coincidencias)
  · **Verifica:** ese comando, una sola línea
- **C24** · Dado el cambio construido · Cuando se corren desde la raíz `pnpm --filter @capabase/core test` y
  `grep -c "persona invitada\|acceso restablecido" capabase_core/test/privacidad.test.ts` · Entonces el primero sale con
  código 0, con `core.test.ts` y `privacidad.test.ts` en verde (sus casos entran con una invitación aceptada en vez de la
  contraseña temporal), y el segundo imprime un número ≥ 3 (hoy 3: la lista de acciones de bitácora, el detalle
  `editor@tres.cl (editor)` y el `arrayContaining` de la API siguen)
  · **Respuesta:** issue.md §Respuestas INT-1 · P5
  · **Verifica:** los dos comandos: código 0 y un número ≥ 3
- **C25** · Dado una invitación de A a `repetida@prueba.test` creada en T con su token t1 · Cuando a T + 1 hora el admin
  de A (la misma empresa) llama otra vez `POST team { email: "repetida@prueba.test", role: "lector" }` · Entonces responde
  201; el doble de correo suma 1 llamada con un token t2 distinto de t1; `GET auth/invitation/<t1>` responde 410;
  `GET auth/invitation/<t2>` responde 200 con `rol` = `"lector"`; y `GET team` de A trae en `invitaciones` exactamente 1
  ítem con `email` = `"repetida@prueba.test"`
  · **Respuesta:** issue.md §Respuestas RF-09 · P5 y RF-08 · P1
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C25 · invitar de nuevo desde la misma empresa deja un solo enlace vigente»
- **C26** · Dado el doble de correo cambiado por uno que lanza `Error("falla de prueba")` en toda llamada · Cuando el
  admin de A llama `POST team { email: "falla@prueba.test", role: "lector" }` y después se llama
  `app.avisos.reintentar` con `ahora` = T + 100 horas (en la forma de `01-spec-RF-25.md` C6) · Entonces `POST team`
  responde 201; la colección `avisos` tiene un registro con `evento: "invitacion"`, `canal: "correo"` y
  `estado: "fallido"`, y su `JSON.stringify` no contiene `acceso/invitacion?t=`; el doble recibió 1 sola llamada en total
  (el reintento no envía); `GET team` sigue trayendo la invitación de `falla@prueba.test`; y con el doble vuelto a
  responder bien, `POST team/invitations/<id>/resend` responde 200 y el doble suma 1 llamada con `para` =
  `"falla@prueba.test"` y `https://app.prueba.test/acceso/invitacion?t=` en el `texto`
  · **Respuesta:** issue.md §Respuestas INT-1 · P7
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C26 · un correo de invitación fallido no se reintenta y se reenvía»
- **C27** · Dado en A una invitación pendiente a `pendiente@prueba.test` (token tp) y un `reset-link` enviado al editor;
  y en B una invitación pendiente a `de-b@prueba.test` · Cuando el admin de A llama
  `DELETE org { confirmacion: "Empresa Prueba" }` · Entonces responde 200; el `JSON.stringify` de `find()` de `tokens` no
  contiene el id de A, `pendiente@prueba.test` ni `editor@prueba.test`; `GET auth/invitation/<tp>` responde un código
  ≥ 400; y `GET team` del admin de B sigue trayendo la invitación de `de-b@prueba.test`
  · **Respuesta:** issue.md §Respuestas RF-25 · P2
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C27 · la baja borra las invitaciones y tokens de la empresa»
- **C28** · Dado el editor de A (contraseña `secreta456`) · Cuando el admin de A llama `POST team/<id del editor>/reset-link`
  en T (token r1) y otra vez en T + 1 minuto (token r2), y luego, sin cookie,
  `POST auth/reset { token: r1, password: "clave-nueva-2" }` · Entonces r2 es distinto de r1, `POST auth/reset` con r1
  responde 410 y `POST auth/login` del editor con `secreta456` sigue respondiendo 200
  · **Respuesta:** issue.md §Respuestas RF-09 · P5
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C28 · un reset-link nuevo anula el anterior»
- **C29** · Dado una invitación de A a `compartida@prueba.test` con rol `editor` creada en T (token ta) · Cuando a
  T + 1 hora el admin de B llama `POST team { email: "compartida@prueba.test", role: "lector" }` (token tb, el de la última
  llamada) · Entonces responde 201; tb es distinto de ta; `GET auth/invitation/<ta>` responde 200 con `empresa` =
  `"Empresa Prueba"` y `rol` = `"editor"`; `GET auth/invitation/<tb>` responde 200 con `empresa` = `"Empresa Otra"` y
  `rol` = `"lector"`; y tanto `GET team` de A como `GET team` de B traen en `invitaciones` exactamente 1 ítem con `email` =
  `"compartida@prueba.test"`, el de A con el mismo `id` que tenía antes de la llamada de B
  · **Respuesta:** issue.md §Respuestas RF-08 · P1
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C29 · la invitación de otra empresa no anula la de A»
- **C30** · Dado las invitaciones de C29 (ta de A, tb de B) · Cuando se llama, sin cookie,
  `POST auth/invitation/<tb>/accept { name: "Compartida", password: "clave-nueva-1" }` y después
  `POST auth/invitation/<ta>/accept { name: "Compartida", password: "clave-nueva-2" }` · Entonces la primera responde 201,
  la segunda responde 409 «Ya existe una cuenta con ese correo», y `users` tiene 1 solo registro de
  `compartida@prueba.test`, con el `orgId` de B y `role` = `"lector"`
  · **Respuesta:** issue.md §Respuestas RF-08 · P1
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C30 · aceptada una invitación, la de otra empresa responde 409»
- **C31** · Dado el cambio construido · Cuando se corren desde la raíz
  `git grep -n -i "contraseñas temporales\|una sola vez al admin" -- capabase_core/docs/PRIVACIDAD.md`,
  `awk '/^## 3\./,/^## 4\./' capabase_core/docs/PRIVACIDAD.md | tr -s '\n ' ' ' | grep -c "un solo uso"`,
  `awk '/^## 3\./,/^## 4\./' capabase_core/docs/PRIVACIDAD.md | tr -s '\n ' ' ' | grep -c "SHA-256"` y
  `awk '/^## 3\./,/^## 4\./' capabase_core/docs/PRIVACIDAD.md | tr -s '\n ' ' ' | grep -c "huella irreversible"`
  · Entonces el primero no imprime nada (hoy imprime la línea 47) y los otros tres imprimen `1` (hoy, `0`, `0` y `1`)
  · **Respuesta:** issue.md §Respuestas RF-08 · PRIVACIDAD
  · **Verifica:** los cuatro comandos (un `.md`: no se prueba con vitest)

Camino de error: los 400, 403, 404, 409 y 410 de C6–C11, C13–C18, C25, C28 y C30 con sus mensajes literales de hoy. Regla D
en las pantallas: se conservan el botón deshabilitado y los gerundios que ya tienen («Invitando…» en las dos,
«Restableciendo…» en el genérico).

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base registros de `tokens` (invitación y restablecimiento) y, al aceptar, en `users`
  y `sesiones`; inserta avisos (RF-25); anula tokens al reenviar o invitar de nuevo desde la misma empresa (irreversible:
  un enlace anulado no vuelve a valer) y, en la baja, borra los tokens de la empresa (irreversible, como el resto de la
  baja). Lo irreversible hacia afuera es un correo enviado: las pruebas usan el doble de `Correo.enviar`, nunca Brevo; en
  `dev`, sin `CORREO_PROVEEDOR`, el adaptador es `consola` y no envía. Sin escrituras al orquestador.
- **Riesgo operativo:** cambia la forma de `GET team` y quita `POST team/:id/reset-password`: cualquier cliente que no sea
  las dos pantallas de §4 se rompe. Medido: solo las dos pantallas y el SDK los usan (Grep de `api.team(`,
  `api.invite(`, `api.resetMemberPassword(`). Las personas invitadas antes del cambio ya tienen usuario y no cambian.
- **Riesgo funcional entre tandas:** los enlaces llevan a `/acceso/invitacion` y `/acceso/restablecer`, pantallas de la
  tanda C (Spec §1.9 RF-36): hasta entonces un enlace no tiene página. Lo dice el plan §4 («Solo backend»).
- **Seguridad:** el token en claro solo viaja en el correo (C3); invitaciones ajenas responden 404 (C16); las rutas
  públicas de aceptar no revelan nada sin un token válido; un correo fallido no deja el enlace en `avisos` (C26); una
  empresa no puede anular la invitación de otra invitando el mismo correo (C29).
- **Nivel esperado: alto.** Toca `capabase_core/src/api/**`, `capabase_core/src/engine/**`, `capabase_core/src/auth/**` y
  `capabase_core/src/cuentas/**` (`riesgo.reglas_proyecto` de `factory.config.json`, recepción §Riesgo, skill
  `reglas-proyecto`). Ya es el máximo; nunca auto-merge.
- **S1** · La invitación es un registro de la colección global `tokens` con `tipo: "invitacion"`, `email`, `oid`, `rol`,
  `invitadoPor`, `expira`, `usado?`, `anulado?`, `creado` (diseño §3; `01-spec-RF-09.md` S4); el token lo genera y consume
  el módulo de RF-09, que es el único archivo que abre `tokens` (`01-spec-RF-09.md` C13). Los criterios solo miden el 410
  y que no aparezca en `GET team`.
- **S2** · Enlaces: `tokenLink("invitacion", t)` y `tokenLink("recuperacion", t)` de RF-09 (diseño §6, líneas 177–178;
  `01-spec-RF-09.md` C10).
- **S3** · Formas: `GET auth/invitation/:token` → `{ empresa, invitador, rol, email }` (`04-prompts-v0.md` línea 81); ítem
  de invitación `{ id, email, rol, enviada, vence }` (línea 74); `GET team` → `{ miembros, invitaciones }` con los
  miembros como hoy (`publicUser`, sin `preferenciasAvisos`). `POST team` responde 201 con el ítem; `resend`, `DELETE` y
  `reset-link` con `{ ok: true }`.
- **S4** · Aceptar responde 201 con la sesión y la cookie, igual que `POST auth/register` (`handler.ts:71-75`); el nombre
  vacío cae al de la invitación y si no, a la parte antes de la arroba (`capabase.ts:328`).
- **S5** · `reset-link` usa un token `recuperacion` de 1 h (RF-07, `01-spec-RF-09.md` C3) y el evento
  `recuperar_contrasena` (RF-30); lo consume `POST auth/reset` (RF-07). La contraseña actual sigue valiendo hasta
  entonces. La bitácora conserva «acceso restablecido».
- **S6** · Mensajes reutilizados de `capabase.ts` (líneas 246, 296, 324–326 y 349) y `handler.ts` (líneas 83 y 226). El
  texto del 410 lo fija RF-09 (`01-spec-RF-09.md` M2 para la invitación); los criterios solo exigen el código 410 y un
  `error` no vacío.
- **S7** · Una invitación anulada responde 410 como una usada (`04-prompts-v0.md` línea 121: «Esta invitación venció o fue
  anulada»).
- **S8** · `GET team` responde lo mismo a todo rol con sesión, como hoy (RF-08 «Solo admins, como hoy» se lee sobre las
  acciones). Fuente: Respuesta `issue.md:35` (se acepta el supuesto).
- **S9** · Las pruebas marcan a los admins de A y B `correoVerificado: true` directo en `users` porque RF-06 (mismo bloque)
  exige correo verificado para invitar y una cuenta nueva nace sin verificar (Respuesta RF-06 · P1, `issue.md:32`); el
  editor y el lector insertados sin el campo cuentan como verificados (`01-spec-RF-06.md` §3 SÍ). El nombre del campo
  sale del diseño §3.
- **S10** · `{rol}` del correo `invitacion` lo escribe quien emite; los criterios no fijan su forma. Los textos de los
  botones y el nombre del producto en el HTML los ponen `botonCorreo` y `htmlCorreo` de RF-26 al emitir (Respuesta
  RF-26 · P1, `issue.md:41`): `cuentas/invitaciones.ts` no escribe ningún texto de botón.
- **S11** · Textos provisorios de las pantallas (los reemplaza la tanda C, Spec §1.9 RF-38): aviso tras invitar
  «Invitación enviada» (plan §4); descripción del diálogo de invitar «Le enviaremos un enlace para aceptar la invitación.
  Vence en 7 días.» (RF-08 «envía el enlace», RF-30 fila `invitacion`); aviso tras restablecer «Enviamos el enlace para
  crear una contraseña nueva a {correo}.» y, en el genérico, descripción de la confirmación «Enviaremos a {nombre}
  ({correo}) un enlace para crear una contraseña nueva.» (RF-30 fila `recuperar_contrasena`). Fuente: Respuesta
  `issue.md:35` (se acepta el supuesto). No repiten un cuerpo completo de aviso (Respuesta INT-1 · P4).
- **S12** · RF-08 «crea el usuario verificado» y RF-06 «quedan verificadas» dicen lo mismo: C5 lo prueba aquí.
- **S13** · Con el correo caído, `POST team` responde 201: `avisos.emitir` no lanza (`01-spec-RF-25.md` §3 SÍ) y RN-09 dice
  que el sistema funciona igual sin correo; la invitación queda pendiente para reenviarla (Respuesta INT-1 · P7).
- **S14** · Un solo enlace vigente: para `invitacion`, por `tipo`, `email` y `oid` (Respuesta RF-08 · P1, `issue.md:44`;
  C25 y C29); para `recuperacion` (el de `reset-link`), por `tipo` y `email` (Respuesta RF-09 · P5; C28). La búsqueda va con
  filtro de igualdad, no con predicado (`01-spec-RF-02.md` S5).
- **S15** · La baja borra los tokens de la empresa por su `oid` y por el `uid` de cada persona que tenía al darse de baja
  (Respuesta RF-25 · P2: «sus tokens»; `01-spec-RF-09.md` S7 y C16); la función vive en `auth/tokens.ts` y `deleteOrg`
  solo la llama (cableado, Respuesta INT-1 · P8). Si RF-09 ya la llama en `deleteOrg`, queda una sola llamada
  (`01-spec-RF-09.md` S13).
- **S16** · `invitacion` y `recuperar_contrasena` no se pueden apagar (`apagable: false`, Respuesta RF-27 · P1,
  `issue.md:42`): el correo sale aunque la persona tenga preferencias guardadas. Ningún criterio de esta spec lo mide; es
  de RF-27.
- **S17** · Un `reset-link` crea un token `recuperacion` para el correo del miembro: cuenta para el máximo de 3 por hora de
  `POST auth/forgot` (Respuesta RF-07 · P1, `issue.md:43`: «cuenta los tokens `recuperacion` creados para ese correo»), y
  un `POST auth/forgot` posterior anula el enlace de `reset-link` (`01-spec-RF-07.md` S8). Lo miden las pruebas de RF-07,
  no esta spec.
- **S18** · Aceptada la invitación de una empresa, la invitación de la otra al mismo correo sigue en su `GET team` hasta
  vencer o anularse (pendiente = no aceptada, no anulada, no vencida, §3); aceptarla responde 409 (C30). Ningún criterio
  fija ese listado.

## 7. Preguntas abiertas
Ninguna. La antigua P1 (si la anulación de invitaciones vale entre empresas) la respondió `smorales-ia` en la segunda
ronda (Respuesta RF-08 · P1, `issue.md:44`): solo dentro de la misma empresa → §3, C25, C29, C30, S14.

## 8. Fuera de la Spec
- Métodos del SDK para `resend`, `DELETE team/invitations/:id`, `GET auth/invitation/:token` y `accept`, y las filas nuevas
  de `capabase_core/docs/CONTRATO-UI.md`: los pide el diseño §14, no la Spec; los necesitará la tanda C.
- Eventos de bitácora para reenviar, anular y aceptar una invitación: la Spec no los pide.
- Límite de reenvíos por invitación: la Spec no lo fija.
- Una fila de la colección `tokens` en `PRIVACIDAD.md` §2 (guarda el correo del destinatario mientras el registro exista):
  la Respuesta RF-08 · PRIVACIDAD solo pide §3 y ninguna spec de la tanda la toma.
- La anulación de invitaciones solo dentro de la misma empresa (Respuesta RF-08 · P1) y el 409 al aceptar la segunda son
  decisiones de `smorales-ia` en el issue, todavía sin línea en Spec §1.3 RF-08: conviene sumarlas a la Spec (no lo hace
  esta tarea).

---

<!-- 01-spec-RF-09.md -->
# Spec · tarea 18 · RF-09 Tokens de un solo uso (bloque 4 · verificación, recuperación e invitaciones)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-09`, bloque 4 de 8 · reescrita con las dos rondas de «Respuestas» del issue)

## 1. Objetivo
Un módulo común del núcleo crea, guarda (solo su SHA-256), lee, lista, cuenta, anula, borra y consume una sola vez los
tokens de los enlaces de verificación de correo, recuperación de contraseña, invitación y alta de operador, y arma sus
enlaces con `CAPABASE_APP_URL`. Pedir un enlace nuevo deja un solo token vigente por tipo y correo (la invitación, además,
por empresa); un enlace vencido, usado, anulado o que no existe responde 410 con un mensaje que ofrece pedir otro; la baja
de una empresa borra sus tokens. Es la base de RF-06, RF-07, RF-08 (este bloque) y RF-14 (bloque 6). Solo núcleo.

## 2. Contexto (fuentes)
- Spec §1.3 · **RF-09** (línea 59 de la Spec, leída por el mapa: fila `| RF-09 |`, «Def.» 59 (§1.3); sin ⚠).
  Ojo: el texto fijo del mapa (`docs/brain/spec-mapa.md` líneas 41–42) atribuye «RF-09» a otro sentido (acceso del
  tasador); manda la fila 59 de la Spec (lo anotó la recepción, Dudas).
- Spec §1.3 · RF-06 (enlace de 24 h, `POST auth/verify { token }`), RF-07 (enlace de 1 h, «máximo 3 por correo por
  hora», `POST auth/reset { token, password }`), RF-08 (invitación de 7 días, `GET team` con invitaciones pendientes,
  `DELETE team/invitations/:id`, `GET auth/invitation/:token`, `POST auth/invitation/:token/accept`; 409 por RN-08):
  vencimientos por tipo y quién consume el token. Spec §1.1 · RN-08 (un correo, una cuenta).
- Spec §1.5 · RF-14 (enlace de alta de operador): solo para trazar el NO.
- Spec §1.7 · RF-25 (registro de avisos y reintentos) y RF-29 (eventos con token solo por correo): para trazar el NO.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §3 línea 94 (colección `tokens` global y sus campos), §6 líneas 173–178 («Base común: tokens de un solo uso
  (`auth/tokens.ts`)», 32 bytes, solo SHA-256, `usado` dentro de un `update` atómico, vencimientos, rutas de los
  enlaces) y línea 183 («Token vencido o usado → mensaje claro y botón para pedir otro»), §15 línea 592
  (`CAPABASE_APP_URL`, «sí, en producción»).
- Textos de los estados «vencido» de las pantallas de acceso: `capa_estructura_sass/04-prompts-v0.md` líneas 113, 117
  y 121–122 (fuente visual que Spec §1.9 RF-36 nombra como `v0/acceso`). De ahí salen los mensajes del 410 (S1).
- Código actual (FA-48, medido otra vez el 5-dic-2026, tras la segunda ronda): no existe `capabase_core/src/auth/tokens.ts`
  ni la colección `tokens` (Grep de `["']tokens["']` en `capabase_core`: sin resultados); `Collection.update` serializa
  lectura-modificación-escritura (`store.ts:15`; `FOR UPDATE` en `postgres-store.ts`; cadena serial en `file-store.ts`);
  `Collection.remove(id)` en `store.ts:16`; `HttpError(status, message, code?)` en `util/misc.ts:76` y el handler lo
  responde como `{ error, code }` con su status; `sha256()` hex en `util/misc.ts:13`; la baja de la empresa es
  `deleteOrg` en `capabase_core/src/engine/capabase.ts:1363` y hoy no conoce `tokens`. Pruebas del núcleo en
  `capabase_core/test/` (`api.test.ts`, `core.test.ts`, `postgres-store.test.ts`…).
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (sin `idea_base/`).
- Skill `reglas-proyecto`: `src/auth/**` y `src/engine/**` son riesgo alto; la prueba del núcleo va en
  `capabase_core/test/` (gana sobre los tests co-ubicados de la skill `spec-factory`; se reporta); código en inglés.
- Issue #18, Notas (`issue.md:16`): «Sin dependencias nuevas: node:crypto y fetch» · «capabase.ts delega … y no crece».
  Pedido sin adjuntos.
- Specs hermanas leídas (versión anterior a la segunda ronda; se reescriben en paralelo): `01-spec-RF-06.md` (S6 y S9
  esperan de este módulo el 410 y la anulación al crear), `01-spec-RF-07.md` (S4: un token inexistente o de otro tipo
  responde el mismo 410 que uno usado; §4 lo deja modificar `tokens.ts`), `01-spec-RF-08.md` (S1: la invitación es un
  registro de `tokens`; S14 y P1, que la segunda ronda responde), `01-spec-RF-02.md` (S5: búsquedas con filtro, no con
  predicado), `01-spec-RF-14.md` (NO: no abre `tokens` por fuera de este módulo; usa `listTokens` y `revokeTokens`),
  `01-spec-RF-25.md` (deja a RF-09 los `tokens` en la baja). Grep `→ #18 RF-09` en las demás specs: RF-07 (§3 NO, la
  mecánica del token), RF-08 (§3 NO, el módulo), RF-11 (§3 NO, tokens e invitaciones en la baja), RF-25 (§3 NO, tokens
  en la baja), RF-26 (§3 NO, armar los enlaces): todo está en el SÍ de abajo.
- **Respuestas** (`issue.md` §Respuestas) que esta spec aplica:
  - RF-09 · P5 (`issue.md:31`): pedir un enlace nuevo del mismo tipo para el mismo correo anula los anteriores; queda un
    solo token vigente → C14.
  - RF-08 · P1 (`issue.md:44`, segunda ronda, «precisa RF-09 · P5» y «corrige su S11»): para `invitacion`, crear un token
    anula solo los vigentes con el mismo correo y la misma empresa (`oid`); una invitación de otra empresa nunca anula ni
    cambia la de A; los demás tipos siguen anulando por tipo y correo → C18 y S11 reescrito.
  - RF-07 · P1 (`issue.md:43`, segunda ronda): el máximo de 3 por correo por hora cuenta los tokens `recuperacion` creados
    para ese correo en la hora móvil previa, sea cual sea el resultado (enviado, `fallido` o anulado después) → C19
    (`countTokens`, para que RF-07 cuente sin abrir `tokens`, C13).
  - RF-14 · P2 (`issue.md:46`, segunda ronda): si el correo de alta de operador falla, se anula el token recién creado →
    lo cubre `revokeTokens` por `id` (C15); la ruta es de RF-14 (S15).
  - INT-1 · P7 (`issue.md:28`): los correos con token no guardan el enlace ni el token en `avisos` y no se reintentan;
    del token se guarda solo su SHA-256 → C2 aquí; lo de `avisos` va al NO.
  - RF-25 · P2 (`issue.md:34`): dar de baja la empresa borra también sus `tokens` e invitaciones → C16, C17.
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado → C17 y §4 (una llamada en `deleteOrg`).
  - «Todas las demás preguntas: se acepta el supuesto» (`issue.md:35` y `issue.md:49`): la primera ronda acepta S1
    (mensajes M1 y M2), S9 (inexistente o de otro tipo: el mismo 410) en C7, C8, y S8; RF-09 no tenía preguntas en la
    segunda ronda.

## 3. Alcance
**SÍ**
- Módulo nuevo `capabase_core/src/auth/tokens.ts`, único lugar del núcleo que abre la colección global `tokens`.
- `createToken(store, { tipo, email, uid?, oid?, rol?, invitadoPor? })`: genera 32 bytes con `randomBytes` en base64url
  (43 caracteres), inserta en `tokens` un registro `{ id, tipo, hash, email, …, expira, creado }` con `hash` = SHA-256
  hex del token y devuelve `{ token, record }`. El token en claro no se guarda en ningún campo del registro.
- `tipo` ∈ `verificacion` · `recuperacion` · `invitacion` · `alta_operador`, con `expira` = `creado` + 24 h · 1 h ·
  7 días · 24 h.
- Un solo token vigente: al crear, `createToken` anula los tokens vigentes (sin usar, sin anular, sin vencer) con el
  mismo `tipo` y el mismo `email`; si el `tipo` es `invitacion`, solo los que además tienen el mismo `oid`. Un anulado
  queda en `tokens` con `anulado` verdadero y responde como uno usado. Los de otro tipo, otro correo o (invitación) otra
  empresa no cambian (Respuestas RF-09 · P5 y RF-08 · P1).
- `consumeToken(store, tipo, token)`: busca por el SHA-256 y, **dentro del `mutate` de un solo `update`**, comprueba que
  no esté usado, anulado ni vencido y lo marca `usado`; devuelve el registro. Dos consumos simultáneos del mismo token:
  solo uno sale bien.
- `readToken(store, tipo, token)`: la misma comprobación sin consumir (la usa `GET auth/invitation/:token`).
- Token vencido, usado, anulado, de otro tipo o que no existe → `HttpError` 410 con el mensaje del `tipo` pedido:
  M1 «Este enlace venció o ya se usó. Pide un enlace nuevo.» (`verificacion`, `recuperacion`, `alta_operador`) o
  M2 «Esta invitación venció o fue anulada. Pide a quien te invitó que la envíe de nuevo.» (`invitacion`) (S1, S9); sin
  marcar nada como usado.
- `listTokens(store, filtro)`: los registros vigentes que cumplen un filtro de igualdad (p. ej. `{ tipo: "invitacion",
  oid }`, para las invitaciones pendientes de RF-08 y RF-12) sin el campo `hash`.
- `countTokens(store, filtro, desde)`: cuántos registros cumplen el filtro de igualdad y se crearon en `desde` o después,
  estén vigentes, usados, anulados o vencidos (para el máximo de 3 por hora de RF-07; Respuesta RF-07 · P1). No cambia nada.
- `revokeTokens(store, filtro)`: anula los vigentes que cumplen el filtro (p. ej. `{ id }`, para
  `DELETE team/invitations/:id` de RF-08 y para el token recién creado cuyo correo falló en RF-14) y devuelve cuántos anuló.
- `deleteOrgTokens(store, oid, uids)`: borra de `tokens` todo registro con `oid` = esa empresa o con `uid` en `uids`.
- La baja de la empresa (`DELETE org`, `deleteOrg` del motor) llama a `deleteOrgTokens` con la empresa y los ids de
  sus personas, antes de borrarlas (Respuesta RF-25 · P2); la llamada es la única línea que este cambio agrega a
  `capabase.ts` (Respuesta INT-1 · P8).
- `tokenLink(tipo, token)`: `<CAPABASE_APP_URL sin "/" final>` + `/acceso/verificar?t=` · `/acceso/restablecer?t=` ·
  `/acceso/invitacion?t=` · `/plataforma/alta?t=` + token (S3).
- Las rutas de este bloque que reciben un token (`POST auth/verify`, `POST auth/reset`, `GET auth/invitation/:token`,
  `POST auth/invitation/:token/accept`) responden ese 410 con un token vencido o usado, sin efectos.

**NO**
- El camino que sale bien de cada flujo: marcar `correoVerificado`, reenviar con 1 cada 60 s y el 403 «Confirma tu correo
  para continuar» (→ #18 RF-06 · Spec §1.3, `01-spec-RF-06.md` SÍ), `POST auth/forgot` con su respuesta fija y la
  aplicación del límite de 3 por hora con `countTokens`, guardar la contraseña y cerrar las sesiones en `POST auth/reset`
  (→ #18 RF-07 · Spec §1.3, `01-spec-RF-07.md` SÍ), crear, listar, reenviar y anular invitaciones con sus rutas, aceptar
  una invitación (y su 409 si el correo ya tiene cuenta, Respuesta RF-08 · P1) y `POST team/:id/reset-link` (→ #18 RF-08
  · Spec §1.3, `01-spec-RF-08.md` SÍ): misma tanda, bloque 4. Esas rutas **usan** las funciones de este módulo; no abren
  `tokens` (C13).
- Emitir los correos `verificar_correo`, `recuperar_contrasena` e `invitacion` con el enlace: los arman RF-06…RF-08 con
  `tokenLink` (Spec §1.3; `01-spec-RF-06.md` SÍ, «emite `verificar_correo`»).
- Que el registro del aviso en `avisos` no guarde el enlace ni el token y que esos correos no se reintenten (→ #18 RF-25 ·
  Spec §1.7 · Respuesta INT-1 · P7, `issue.md:28`; `01-spec-RF-25.md` SÍ, línea 83). Este módulo solo no entrega el
  token a nadie más que a quien llama `createToken` (C2).
- Borrar `sesiones`, `avisos`, la suscripción y los demás datos de la baja (Respuesta RF-25 · P2: cada uno con la RF que
  crea su colección, RF-04, RF-25 y RF-11 de esta tanda). Aquí solo `tokens`, que incluye las invitaciones (`01-spec-RF-08.md` S1).
- `capabase_core/docs/PRIVACIDAD.md` (enlaces de un solo uso en vez de contraseñas temporales; solo el SHA-256): lo
  corrige RF-08 en su §4 (→ #18 RF-08 · Spec §1.3; el issue lo pide con palabras, `issue.md:40`).
- Las rutas del alta de operador (`plataforma/auth/setup/:token`, `POST plataforma/operators` con su 502 si el correo falla
  y el campo `enlace` con el proveedor `consola`) y el enlace que se envía al arrancar (→ #18 RF-14 · Spec §1.5, bloque 6,
  `01-spec-RF-14.md` SÍ; Respuestas RF-14 · P2 y P3, `issue.md:46-47`): ahí se usan `createToken`, `consumeToken`,
  `listTokens` y `revokeTokens` con `tipo: "alta_operador"` de este módulo.
- Borrar tokens vencidos (tarea `limpieza`, Spec §1.7 RF-28 → tanda B sin número · recepción «Pedidos hermanos»).
- Casos de `auth/verify…`, `auth/reset` y `auth/invitation…` en la matriz de aislamiento (RF-03 a) y en su lista de
  rutas públicas (Respuesta INT-1 · P1): los agregan las specs que crean esas rutas (RF-06…RF-08, bloque 4). Este módulo
  no agrega rutas.
- Pantallas (estado «vencido», botón «Enviar un enlace nuevo»: Spec §1.9 RF-36 → tanda C sin número · recepción
  «Pedidos hermanos»), el SDK `capabase_core/src/client.ts`, `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md`.
- Cambiar `auth/auth.ts` (token de sesión: RF-04, bloque 2), `handler.ts` (ya responde `HttpError` con su status), otra
  función de `capabase.ts` que no sea `deleteOrg`, o `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`).
- Normalizar el correo (minúsculas, espacios): lo hace quien llama (RF-07 «correo normalizado», Respuesta RF-07 · P1);
  este módulo compara el `email` tal como lo recibe.
- Dependencias nuevas (solo `node:crypto`), un índice nuevo para `hash` en Postgres (`01-spec-RF-02.md` NO).

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/auth/tokens.ts` | crear | `createToken` (con la anulación de los anteriores: por tipo y correo; la invitación, además por `oid`), `consumeToken`, `readToken`, `listTokens`, `countTokens`, `revokeTokens`, `deleteOrgTokens`, `tokenLink`, vencimientos por tipo, M1 y M2 y el tipo del registro |
| `capabase_core/src/engine/capabase.ts` | modificar | solo `deleteOrg`: una llamada a `deleteOrgTokens(…)` con la empresa y los ids de sus personas, antes de borrarlas |
| `capabase_core/test/tokens.test.ts` | crear | pruebas de C1..C12 y C14..C19 (C13 es un comando) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-09). Datos de prueba comunes (inventados): `MemoryStore` salvo donde se dice; hora fijada con
`vi.setSystemTime` en T = `2026-12-01T12:00:00.000Z`; M1 = «Este enlace venció o ya se usó. Pide un enlace nuevo.»;
M2 = «Esta invitación venció o fue anulada. Pide a quien te invitó que la envíe de nuevo.». Cada token de un mismo
criterio que no debe anular a otro lleva un correo distinto (C14 y C18 miden la anulación). Para las rutas: `Capabase` con
`MemoryStore`, `secret: "s"`, cuenta registrada «Estudio Prueba» con `ana@example.com` / `secreta123` (y, donde se dice,
«Estudio Otro» con `beto@example.com` / `secreta456`), llamadas por `createHandlers(app)` con `Request` estándar (como
`capabase_core/test/api.test.ts`); el id de una persona y de su empresa se leen de `GET auth/me`. Los tokens de las
rutas se crean con `createToken(app.store, …)`: la prueba no depende del correo.

- **C1** · Dado un `MemoryStore` vacío · Cuando se llama `createToken(store, { tipo: "verificacion", email: "ana@example.com" })`
  y `createToken(store, { tipo: "verificacion", email: "beto@example.com" })` · Entonces cada `token` cumple
  `/^[A-Za-z0-9_-]{43}$/`, `Buffer.from(token, "base64url").length` = 32 y los dos tokens son distintos
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C1 · 32 bytes aleatorios en base64url»
- **C2** · Dado el `createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_a", rol: "editor", invitadoPor: "usr_a" })` a la hora T
  · Cuando se lee `store.collection("tokens").find()` · Entonces hay exactamente un registro con `tipo` = `"invitacion"`,
  `email` = `"nuevo@example.com"`, `oid` = `"org_a"`, `rol` = `"editor"`, `invitadoPor` = `"usr_a"`, `hash` =
  `createHash("sha256").update(token).digest("hex")`, `new Date(creado).getTime()` = T, sin `usado` ni `anulado` verdaderos;
  y ni `JSON.stringify` de la colección completa ni el del `record` devuelto contienen el `token`
  · **Respuesta:** issue.md §Respuestas INT-1 · P7 («del token se guarda solo su SHA-256»)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C2 · se guarda solo el SHA-256»
- **C3** · Dado un token de cada tipo creado a la hora T · Cuando se leen sus registros · Entonces `new Date(expira).getTime() - T` es
  `86400000` (`verificacion`), `3600000` (`recuperacion`), `604800000` (`invitacion`) y `86400000` (`alta_operador`)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C3 · vencimiento por tipo»
- **C4** · Dado, para cada tipo, dos tokens creados a la hora T, uno para `uno@example.com` y otro para `dos@example.com` ·
  Cuando se llama `consumeToken(store, <tipo>, <el de uno>)` a T + duración − 1 minuto y `consumeToken(store, <tipo>, <el de dos>)`
  a T + duración + 1 minuto · Entonces el primero resuelve con un registro de ese `tipo` y su `email`, y el segundo rechaza con
  `{ status: 410, message: M2 }` si el tipo es `invitacion` y `{ status: 410, message: M1 }` en los otros tres; y el
  registro del segundo sigue sin `usado` verdadero
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C4 · un token vencido responde 410»
- **C5** · Dado un token `recuperacion` creado a la hora T · Cuando se llama `consumeToken(store, "recuperacion", token)` dos veces seguidas a T + 1 minuto
  · Entonces la primera resuelve, el registro en `tokens` queda con `usado` verdadero, y la segunda rechaza con `{ status: 410, message: M1 }`
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C5 · un token usado responde 410»
- **C6** · Dado un token `verificacion` recién creado, en cada store: `MemoryStore`, `FileStore` (carpeta temporal) y `PostgresStore` (PGlite)
  · Cuando se lanzan a la vez dos `consumeToken(store, "verificacion", token)` y se espera con `Promise.allSettled`
  · Entonces exactamente uno queda `fulfilled` y el otro `rejected` con `status` 410, en los tres stores
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C6 · se consume una sola vez dentro de un update atómico»
- **C7** · Dado un token `verificacion` sin usar · Cuando se llama `consumeToken(store, "recuperacion", token)`, luego
  `readToken(store, "invitacion", token)` y después `consumeToken(store, "verificacion", token)` · Entonces la primera
  rechaza con `{ status: 410, message: M1 }`, la segunda con `{ status: 410, message: M2 }` y la tercera resuelve: un
  token de otro tipo no se acepta ni se gasta
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta el supuesto; RF-09 · P2 de la primera ronda, con `01-spec-RF-07.md` S4)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C7 · un token de otro tipo no vale»
- **C8** · Dado un `tokens` con un token creado y una copia de `JSON.stringify(await store.collection("tokens").find())` · Cuando se llama
  `consumeToken(store, "verificacion", "A".repeat(43))` · Entonces rechaza con `{ status: 410, message: M1 }` y el
  `JSON.stringify` de la colección es igual a la copia
  · **Respuesta:** issue.md §Respuestas (línea 35: se acepta el supuesto; RF-09 · P2 de la primera ronda, con `01-spec-RF-07.md` S4)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C8 · un token que no existe no cambia nada»
- **C9** · Dado un token `invitacion` para `uno@example.com` creado a la hora T · Cuando se llama `readToken(store, "invitacion", token)`
  dos veces a T + 1 hora, luego `consumeToken(store, "invitacion", token)` y luego `readToken(store, "invitacion", token)` ·
  Entonces las dos primeras lecturas resuelven con `email` y `rol` del registro y lo dejan sin `usado` verdadero, el
  consumo resuelve, y la última lectura rechaza con `{ status: 410, message: M2 }`; un `readToken` de otro token
  `invitacion` (para `dos@example.com`, creado a T) a T + 7 días + 1 minuto también rechaza con `{ status: 410, message: M2 }`
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C9 · leer sin consumir»
- **C10** · Dado `vi.stubEnv("CAPABASE_APP_URL", "https://app.example.com")` y el token `tok_prueba` · Cuando se llama `tokenLink` con cada tipo,
  y luego con `vi.stubEnv("CAPABASE_APP_URL", "https://app.example.com/")` · Entonces devuelve exactamente
  `https://app.example.com/acceso/verificar?t=tok_prueba` (`verificacion`), `https://app.example.com/acceso/restablecer?t=tok_prueba` (`recuperacion`),
  `https://app.example.com/acceso/invitacion?t=tok_prueba` (`invitacion`) y `https://app.example.com/plataforma/alta?t=tok_prueba` (`alta_operador`),
  igual con y sin la barra final
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C10 · enlaces con CAPABASE_APP_URL»
- **C11** · Dado la cuenta de Ana, un token `verificacion` de Ana (`email`, `uid` y `oid` de Ana) ya consumido con
  `consumeToken(app.store, "verificacion", token)`, y un token `recuperacion` de Ana creado a la hora T · Cuando
  `POST auth/verify { token: <el de verificación> }` con la cookie de Ana, y `POST auth/reset { token: <el de recuperación>,
  password: "clave-nueva-1" }` sin cookie a T + 61 minutos · Entonces ambas responden 410 con cuerpo `error` = M1, y
  `POST auth/login { email: "ana@example.com", password: "secreta123" }` responde 200 (la contraseña no cambió)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C11 · verificar y restablecer con enlace vencido o usado»
- **C12** · Dado un token `invitacion` (`email: "nuevo@example.com"`, `oid` = empresa de Ana, `rol: "editor"`, `invitadoPor` = id de Ana) ya consumido
  con `consumeToken`, y otro con `email: "otro@example.com"` y los mismos `oid`, `rol` e `invitadoPor` creado a la hora T ·
  Cuando `GET auth/invitation/<el consumido>` y, a T + 7 días + 1 minuto, `POST auth/invitation/<el otro>/accept { name:
  "Otro Prueba", password: "secreta456" }`, ambas sin cookie · Entonces las dos responden 410 con cuerpo `error` = M2, y
  `app.store.collection("users").find()` no trae ningún usuario con `email` = `"nuevo@example.com"` ni `"otro@example.com"`
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C12 · invitación vencida o usada»
- **C13** · Dado el bloque 4 construido · Cuando se corre `grep -rlE "[\"']tokens[\"']" capabase_core/src` desde la raíz · Entonces la salida es
  exactamente la línea `capabase_core/src/auth/tokens.ts` (la colección se abre en un solo módulo; RF-06…RF-08, la baja y
  luego RF-14 llaman a sus funciones)
  · **Verifica:** el comando, con salida de una sola línea (hoy la búsqueda equivalente con Grep sobre `capabase_core` no da
  resultados). No es vitest porque mide dónde vive el acceso, no un comportamiento.
- **C14** · Dado, a la hora T, `a1 = createToken(store, { tipo: "verificacion", email: "ana@example.com" })`,
  `b1 = createToken(store, { tipo: "verificacion", email: "beto@example.com" })`,
  `r1 = createToken(store, { tipo: "recuperacion", email: "ana@example.com" })` e
  `i1 = createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_a" })` · Cuando a T + 1 minuto se
  crean `a2 = createToken(store, { tipo: "verificacion", email: "ana@example.com" })` e
  `i2 = createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_a" })` y después se consumen, en este
  orden, `a1`, `i1`, `a2`, `i2`, `b1` y `r1` con su tipo · Entonces `a1` rechaza con `{ status: 410, message: M1 }`, `i1`
  con `{ status: 410, message: M2 }` y los otros cuatro resuelven; antes de esos consumos, los registros de `a1` e `i1`
  siguen en `tokens` con `anulado` verdadero y sin `usado` verdadero, y los de `b1` y `r1` sin `anulado` verdadero
  · **Respuesta:** issue.md §Respuestas RF-09 · P5
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C14 · un enlace nuevo anula los anteriores del mismo tipo y correo»
- **C15** · Dado, a la hora T, tres tokens `invitacion` de `oid: "org_a"` (para `uno@`, `dos@` y `tres@example.com`), uno de
  `oid: "org_b"` (`cuatro@example.com`) y uno `recuperacion` de `oid: "org_a"` (`cinco@example.com`), con el de `uno@` ya
  consumido · Cuando a T + 1 minuto se llama `listTokens(store, { tipo: "invitacion", oid: "org_a" })`, luego
  `revokeTokens(store, { id: <id del de dos@> })` y otra vez `listTokens` con el mismo filtro, y a T + 7 días + 1 minuto
  una tercera vez · Entonces la primera lista trae solo los `email` `dos@` y `tres@example.com` y ninguno de sus registros
  tiene el campo `hash`; `revokeTokens` devuelve 1; la segunda lista trae solo `tres@example.com`;
  `readToken(store, "invitacion", <el de dos@>)` rechaza con `{ status: 410, message: M2 }`; y la tercera lista es `[]`
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C15 · listar los vigentes y anular a mano»
- **C16** · Dado un `tokens` con: `invitacion` `{ email: "uno@example.com", oid: "org_a" }`, `verificacion`
  `{ email: "ana@example.com", uid: "usr_a" }` (sin `oid`), `recuperacion` `{ email: "carla@example.com", uid: "usr_c",
  oid: "org_a" }`, `invitacion` `{ email: "dos@example.com", oid: "org_b" }` y `verificacion` `{ email: "beto@example.com",
  uid: "usr_b", oid: "org_b" }` · Cuando se llama `deleteOrgTokens(store, "org_a", ["usr_a"])` · Entonces `tokens` queda con
  exactamente 2 registros, los de `dos@example.com` y `beto@example.com`
  · **Respuesta:** issue.md §Respuestas RF-25 · P2
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C16 · borrar los tokens de una empresa»
- **C17** · Dado las cuentas de Ana («Estudio Prueba») y de Beto («Estudio Otro») y, creados con `createToken(app.store, …)`,
  un `invitacion` `{ email: "nuevo@example.com", oid: <empresa de Ana>, rol: "editor", invitadoPor: <id de Ana> }`, un
  `recuperacion` `{ email: "ana@example.com", uid: <id de Ana>, oid: <empresa de Ana> }` y un `invitacion`
  `{ email: "otro@example.com", oid: <empresa de Beto>, rol: "lector", invitadoPor: <id de Beto> }` · Cuando Ana llama con
  su cookie `DELETE /api/org { confirmacion: "Estudio Prueba" }` · Entonces responde 200; `app.store.collection("tokens").find()`
  no trae ningún registro con `oid` = empresa de Ana ni `uid` = id de Ana; el `invitacion` de `otro@example.com` sigue ahí
  con el mismo `id`; y `GET auth/invitation/<el de nuevo@>` sin cookie responde 410 con cuerpo `error` = M2
  · **Respuesta:** issue.md §Respuestas RF-25 · P2 e INT-1 · P8
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C17 · la baja de la empresa borra sus tokens»
- **C18** · Dado, a la hora T, `iA = createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_a" })` y
  `rA = createToken(store, { tipo: "recuperacion", email: "carla@example.com", uid: "usr_c", oid: "org_a" })` · Cuando a
  T + 1 minuto se crean `iB = createToken(store, { tipo: "invitacion", email: "nuevo@example.com", oid: "org_b" })` y
  `rB = createToken(store, { tipo: "recuperacion", email: "carla@example.com", uid: "usr_c2", oid: "org_b" })` · Entonces
  el registro de `iA` sigue sin `anulado` ni `usado` verdaderos y con los mismos `id`, `oid`, `expira` y `hash` que antes;
  el de `rA` queda con `anulado` verdadero; `listTokens(store, { tipo: "invitacion", oid: "org_a" })` trae un solo
  registro, el de `iA`; `consumeToken(store, "invitacion", iB)` resuelve con `oid` = `"org_b"` y después
  `readToken(store, "invitacion", iA)` resuelve con `oid` = `"org_a"`; `consumeToken(store, "recuperacion", rA)` rechaza
  con `{ status: 410, message: M1 }` y `consumeToken(store, "recuperacion", rB)` resuelve
  · **Respuesta:** issue.md §Respuestas RF-08 · P1 (segunda ronda: la invitación anula solo dentro de la misma empresa; los
  demás tipos, por tipo y correo)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C18 · una invitación de otra empresa no anula la de A»
- **C19** · Dado, con `carla@example.com`: `r1` `recuperacion` creado a T, `r2` `recuperacion` creado a T + 10 minutos (anula
  `r1`) y consumido a T + 11 minutos, `r3` `recuperacion` creado a T + 20 minutos; y además, a T + 20 minutos, un
  `recuperacion` para `otra@example.com` y un `verificacion` para `carla@example.com`, y una copia de
  `JSON.stringify(await store.collection("tokens").find())` · Cuando se llama
  `countTokens(store, { tipo: "recuperacion", email: "carla@example.com" }, new Date(Date.now() - 3600000))` a T + 30
  minutos y otra vez a T + 65 minutos, y a T + 65 minutos con `email: "otra@example.com"` · Entonces devuelve 3, luego 2
  (`r1`, creado antes de T + 5 minutos, ya no cuenta) y luego 1; y el `JSON.stringify` de la colección sigue igual a la copia
  · **Respuesta:** issue.md §Respuestas RF-07 · P1 (cuenta los creados en la hora móvil previa, sea cual sea su resultado)
  · **Verifica:** `capabase_core/test/tokens.test.ts` › «C19 · contar los tokens creados desde una hora»

Camino de error: el 410 con M1 o M2 de C4, C5, C7, C8, C9, C11, C12, C14, C15, C17 y C18 (vencido, usado, de otro tipo,
que no existe, anulado o de una empresa dada de baja), siempre sin efectos. No hay pantalla en esta RF: la Regla D no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base una colección nueva `tokens` (un `insert` por enlace; un `update` que marca
  `usado` o `anulado`, irreversible: un token consumido o anulado no vuelve a valer). Borra registros de `tokens` en la
  baja de una empresa, que ya es irreversible hoy (`deleteOrg`). No modifica datos existentes de otras colecciones.
  Guarda el correo del destinatario (dato personal) mientras el registro exista; su borrado por vencimiento es la tarea
  `limpieza` de la tanda B (Spec §1.7 RF-28). Sin escrituras al orquestador.
- **Seguridad:** el token en claro solo sale en el valor de retorno y en el enlace (C2); el consumo es atómico (C6); un
  token de otro tipo no abre otro flujo y no revela si existe (C7, C8: el mismo 410); un enlace nuevo deja sin valor
  los anteriores (C14), así que un correo viejo filtrado no sirve; una empresa no puede anular la invitación de otra (C18).
  El token y el enlace no van a logs ni a avisos a Sentry (skill `stack-app` §Sentry). Que el registro de `avisos` no
  guarde el enlace es de RF-25 (Respuesta INT-1 · P7, `01-spec-RF-25.md` SÍ).
- **Nivel esperado: alto.** Lo suben `capabase_core/src/auth/tokens.ts` (`src/auth/**`) y `capabase_core/src/engine/capabase.ts`
  (`src/engine/**`), ambos en `riesgo.reglas_proyecto` de `factory.config.json` y en la skill `reglas-proyecto`. Ya es el
  máximo; nunca auto-merge.
- **S1** · Mensajes del 410: M2 es literal de `04-prompts-v0.md` líneas 121–122 (estado vencido de la invitación); M1 une
  el estado vencido de verificación («Este enlace venció o ya se usó», línea 113) con «Pedir un enlace nuevo» (línea 117)
  para cumplir «un mensaje que ofrece pedir otro» (RF-09) en el texto de la API (aceptado, `issue.md:35`).
- **S2** · Vencimientos: 24 h (RF-06), 1 h (RF-07), 7 días (RF-08); el alta de operador, 24 h, sale del diseño §6 línea 176
  (RF-14 no lo fija; la Respuesta RF-14 · BLOQUEADA, `issue.md:21`, dice «Vence en 24 horas» en el correo de alta).
- **S3** · Rutas de los enlaces (`/acceso/verificar`, `/acceso/restablecer`, `/acceso/invitacion`, `/plataforma/alta`, parámetro `t`): diseño §6 líneas 177–178.
- **S4** · Campos del registro (`id, tipo, hash, email, oid?, uid?, rol?, invitadoPor?, expira, usado?, creado`): diseño §3
  línea 94, más `anulado?` para la anulación (Respuesta RF-09 · P5; el diseño no la tenía). `hash` en hexadecimal con
  `sha256()` de `util/misc.ts:13` (se reutiliza, FA-125). El formato de fecha (ISO o milisegundos) lo elige el
  constructor; los criterios lo leen con `new Date(...)`.
- **S5** · Nombres de funciones en inglés (`createToken`, `consumeToken`, `readToken`, `listTokens`, `countTokens`,
  `revokeTokens`, `deleteOrgTokens`, `tokenLink`), como `signToken` y `verifyToken` de `auth/auth.ts` (skill
  `reglas-proyecto`: código en inglés); los valores de `tipo` y los campos son los del diseño §3 en español.
- **S6** · `tokens` es global (diseño §3), no una colección por empresa: la lista blanca de RF-03 (b) no la alcanza
  (`01-spec-RF-03.md` S1 nombra `jobs`, `catalog_items`, `org_audit`); C13 la acota a un módulo. Por eso `listTokens`,
  `countTokens`, `revokeTokens` y `deleteOrgTokens` viven aquí: RF-07 (contar), RF-08 (pendientes y anular), RF-12
  (contar pendientes), RF-14 (anular el recién creado) y la baja no abren la colección (diseño §6: «Base común … `auth/tokens.ts`»).
- **S7** · Quien crea un token `verificacion` o `recuperacion` pasa el `uid` y el `oid` de la persona (RF-06, RF-07 y
  `reset-link` de RF-08 lo crean para una persona que ya existe); `invitacion` lleva `oid`. Así `deleteOrgTokens` alcanza
  todos los tokens de la empresa: por `oid`, y por `uid` los que no lo traigan (C16).
- **S8** · `CAPABASE_APP_URL` se lee de `process.env` cada vez que se arma un enlace (así C10 lo cambia con `vi.stubEnv`).
  Sin la variable, la Spec no fija la base del enlace y ningún criterio la mide (aceptado, `issue.md:35`; ver §8).
- **S9** · Un token que no existe o de otro tipo responde el mismo 410 con el mensaje del `tipo` pedido, sin efectos:
  así lo espera `01-spec-RF-07.md` S4 (aceptado, `issue.md:35`), no revela qué tokens existen y cabe en el «4xx» de
  `01-spec-RF-06.md` C19.
- **S10** · Las búsquedas por `email` y `oid` (anular al crear), por `oid`/`uid` (baja) y por `tipo`/`email` (contar) van
  con el filtro de igualdad de RF-02 (`find({ tipo, email })`), no con un predicado `(t) => t.email === …`: lo exige
  `01-spec-RF-02.md` S5 y su C11 lo mide sobre todo `capabase_core/src`. La búsqueda por `hash` también puede ir con
  filtro; la condición de fecha de `countTokens` se aplica sobre lo que devuelve el filtro.
- **S11** · (Corregido por la Respuesta RF-08 · P1, `issue.md:44`.) La anulación al crear una `invitacion` mira el correo y
  el `oid`: dos invitaciones al mismo correo desde empresas distintas siguen vigentes las dos, y la segunda que se acepte
  responde 409 en la ruta de RF-08 (RN-08). `verificacion`, `recuperacion` y `alta_operador` anulan por tipo y correo,
  aunque traigan otro `oid` (C18, `rA` y `rB`).
- **S12** · `POST auth/verify` se prueba con la cookie de Ana: vale tanto si RF-06 la deja pública como si exige sesión.
- **S13** · Si la reescritura de `01-spec-RF-08.md` también toma las invitaciones en la baja (Respuesta RF-25 · P2), es la
  misma llamada a `deleteOrgTokens` de C17: el constructor del bloque 4 deja una sola.
- **S14** · `countTokens` recibe `desde` como `Date` y cuenta `creado` ≥ `desde`; RF-07 lo llama con su hora móvil
  (`Date.now() − 1 h`) y decide el 3. Si la reescritura de `01-spec-RF-07.md` en paralelo nombra otra función o firma para
  contar, el constructor del bloque 4 deja una sola en `auth/tokens.ts` (sin abrir `tokens` desde `cuentas/`, C13) y C19
  se cumple con ella.
- **S15** · El 502 de `POST plataforma/operators` cuando el correo falla (Respuesta RF-14 · P2, `issue.md:46`) anula el
  token recién creado con `revokeTokens(store, { id })` (C15); no hace falta otra función.

## 7. Preguntas abiertas
Ninguna. Las cinco de la primera versión quedaron respondidas en `issue.md` §Respuestas (P4 por INT-1 · P7; P5 por
RF-09 · P5; P1, P2 y P3 aceptando el supuesto: S1, S9 y S8). La segunda ronda precisó P5 (RF-08 · P1 → C18, S11) y sumó
el conteo de RF-07 · P1 (C19, S14).

## 8. Fuera de la Spec
- Variable `CAPABASE_APP_URL` en `capabase_core/README.md` (lista de variables) y su valor por ambiente en Doppler: el
  diseño §15 la lista; la Spec solo la nombra.
- Qué base usa el enlace sin `CAPABASE_APP_URL` (desarrollo): ni la Spec ni el diseño lo dicen (S8).
- Índice de expresión sobre `hash` en Postgres: RF-02 solo pide los de `orgId` y `email`.
- La anulación al crear un enlace nuevo (Respuestas RF-09 · P5 y RF-08 · P1: por tipo y correo; la invitación, además por
  empresa), el 410 de un token inexistente y el conteo por hora que incluye los anulados y fallidos (Respuesta RF-07 · P1)
  son decisiones de `smorales-ia` en el issue, todavía sin línea en Spec §1.3 RF-07 / RF-09: conviene sumarlas a la Spec
  (no lo hace esta tarea).
