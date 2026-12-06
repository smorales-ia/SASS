# Spec · tarea 27 · RF-36 · Pantallas de acceso (bloque 2 de la tanda)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 · **Bloque:** 2/9 «acceso» (depende del bloque 1: RF-34 y RF-35)

## 1. Objetivo
Las personas sin sesión de cualquier nicho pueden entrar, crear la cuenta de su empresa, confirmar su correo, pedir y
crear una contraseña nueva, y aceptar una invitación desde pantallas comunes del paquete `@capabase/estructura`,
conectadas a los endpoints públicos que ya existen en el núcleo. Así cada nicho deja de tener su propio acceso y los
enlaces de los correos (`/acceso/verificar`, `/acceso/restablecer`, `/acceso/invitacion`) llevan a una pantalla real.

## 2. Contexto (fuentes)
- **Spec RF-36** (§1.9): entrar, crear cuenta (empresa, nombre, correo, contraseña), confirmar correo, olvidé mi
  contraseña, crear contraseña nueva, aceptar invitación y aviso de enlace vencido, según `v0/acceso`.
- Spec RF-34 (§1.9): el paquete, primitivas en `src/ui/` con variables CSS, contenedores que usan el SDK, se adapta v0
  sin copiar lo simulado, móvil a 375 px, textos RN-06. Spec RF-35 (§1.9): rutas comunes `/entrar`, `/crear-cuenta`,
  `/acceso/*` re-exportadas por los dos nichos.
- Endpoints que usan estas pantallas, ya construidos en la tanda A: RF-04 (`POST auth/login`), RF-05 (mensaje de
  intentos), RF-06 (`POST auth/verify`, `POST auth/verify/resend`), RF-07 (`POST auth/forgot`, `POST auth/reset`, 8
  caracteres), RF-08 (`GET auth/invitation/:token`, `POST auth/invitation/:token/accept`, 409 por RN-08), RF-09 (410 de
  un enlace vencido o usado). RN-06 (textos sobrios, sin «!» ni nombres de IA), RN-07 (días de prueba son datos), RN-08.
- Sin ⚠ en el mapa para RF-34…RF-42.
- ADR-034 (pantallas comunes en `@capabase/estructura`, montadas por cada nicho) · ADR-045 (ningún término de rubro en la
  interfaz común; `grep` en cero). RO: ninguna aplica.
- Diseño (fuera de la Spec, la Spec lo nombra en su §1): `capa_estructura_sass/01-diseno-construccion.md` §6 (flujos),
  §13.1 (componentes por props, contenedores con el SDK, errores del núcleo tal como vienen, carga en cada acción), §13.2
  (rutas públicas), §14 (el SDK suma un método por endpoint).
- Fuente visual (Spec RF-36 «según v0/acceso»): `capa_estructura_sass/v0/acceso/components/estructura/acceso/*.tsx`,
  `…/comun/{piezas.tsx,use-accion.ts,roles.ts}` y el prompt `capa_estructura_sass/04-prompts-v0.md` §2. Los textos
  literales de los criterios salen de esos archivos.
- Código medido (FA-48): el núcleo ya tiene los 6 endpoints (`capabase_core/src/api/handler.ts:165-176` y `:225`) y sus
  mensajes (`capabase_core/src/auth/tokens.ts:69,71`, `capabase_core/src/engine/capabase.ts:376-378,399`,
  `capabase_core/src/cuentas/recuperacion.ts:18-19`, `capabase_core/src/api/handler.ts:154`); el SDK
  (`capabase_core/src/client.ts`) solo tiene `login`, `register`, `logout`, `me` y `updateProfile`: **faltan** los
  métodos de verificar, reenviar, pedir enlace, restablecer, leer y aceptar invitación. `capa_estructura_sass/src/` no
  existe todavía (lo crea el bloque 1). Los enlaces de los correos apuntan a `/acceso/verificar`, `/acceso/restablecer` y
  `/acceso/invitacion` con `?t=<token>` (`capabase_core/src/auth/tokens.ts:62-64`, `:198-201`). El destino actual
  tras entrar es `/dashboard` en el genérico (`capausuario_nicho_generico/components/app/access-card.tsx:41`) e
  `/inicio` en el jurídico (`capausuario_nicho_juridico/app/page.tsx:78`).

## 3. Alcance
**SÍ**
- **SDK** (`capabase_core/src/client.ts`), seis métodos nuevos con los tipos que ya exporta `client-types`:
  `verifyEmail(token)` → `POST /auth/verify { token }` · `resendVerification()` → `POST /auth/verify/resend` ·
  `forgotPassword(email)` → `POST /auth/forgot { email }` (devuelve `{ ok, mensaje }`) ·
  `resetPassword(token, password)` → `POST /auth/reset { token, password }` · `invitation(token)` →
  `GET /auth/invitation/<token codificado con encodeURIComponent>` (devuelve `DatosInvitacion`) ·
  `acceptInvitation(token, { name, password })` → `POST /auth/invitation/<token codificado>/accept` (devuelve `Session`).
- **Componentes de presentación** en `capa_estructura_sass/src/acceso/`, adaptados de `v0/acceso` (mismos textos,
  props de datos y acciones async, primitivas de `src/ui/` del bloque 1): `AccesoMarco` (con `Marca` e `Isotipo`),
  `FormEntrar`, `FormCrearCuenta`, `EstadoVerificacion`, `FormOlvide`, `FormRestablecer`, `TarjetaInvitacion` y sus
  partes (`EncabezadoTarjeta`, `EstadoMensaje`, `EnlaceTexto`).
- **Piezas comunes** en `capa_estructura_sass/src/comun/`: `BotonAccion`, `MensajeError`, `Campo`, `CampoPassword`,
  `RequisitoPassword`, `MINIMO_PASSWORD` (= 8), `useAccion`, `correoValido`, `enfocarPrimerError`, `etiquetaRol`,
  `descripcionRol` (de `v0/acceso/components/estructura/comun/`).
- **Contenedores** (componentes cliente) en `capa_estructura_sass/src/acceso/paginas.tsx`, que llaman al SDK
  `@capabase/core/client` y navegan con `next/navigation`. Todos reciben
  `{ productName: string; hrefInicio: string; puntos?: string[]; correoSoporte?: string }` y los de enlace, además,
  `token: string`: `PaginaEntrar`, `PaginaCrearCuenta`, `PaginaVerificar` (token), `PaginaOlvide`,
  `PaginaRestablecer` (token), `PaginaInvitacion` (token). Cada uno se dibuja dentro de `AccesoMarco`.
- Enlaces entre pantallas: entrar ↔ crear cuenta (`/entrar`, `/crear-cuenta`), entrar → `/acceso/olvide`,
  restablecer → `/entrar` y `/acceso/olvide`, olvidé → `/entrar`, verificación lista → `hrefInicio`.
- Tras entrar, crear la cuenta o aceptar la invitación: `router.replace(hrefInicio)`.
- Aviso de enlace vencido (410) en verificar, restablecer e invitación, con su salida (pedir otro enlace o el texto de
  la invitación).
- Errores del núcleo tal como vienen (`ApiError.message`) bajo el formulario, con `role="alert"`; validación local antes
  de llamar al SDK; botón deshabilitado con gerundio mientras la acción está en vuelo (Regla D).
- **Rutas en los dos nichos**: un archivo por ruta pública (`/entrar`, `/crear-cuenta`, `/acceso/verificar`,
  `/acceso/olvide`, `/acceso/restablecer`, `/acceso/invitacion`) que dibuja el contenedor del paquete con
  `productName = pack.branding.productName`, `token` = el parámetro `t` de la URL (o `""`) y `hrefInicio` =
  `"/dashboard"` (genérico) o `"/inicio"` (jurídico).
- Textos según RN-06 y sin términos de rubro (ADR-045); sin anchos fijos que desborden a 375 px (RF-34).

**NO**
- Primitivas `src/ui/` (botón, campo, etiqueta, casilla), `package.json` del paquete, su configuración de pruebas,
  `transpilePackages`, `@source` de Tailwind, dependencias de los nichos y `pnpm-lock.yaml` (RF-34 y RF-35 · bloque 1 de
  esta tanda · Spec §1.9). Si el bloque 1 no dejó una primitiva que estas pantallas usan, se anota como pendiente; no se
  crea aquí.
- La casilla «Acepto los términos y la política de privacidad» de `v0/acceso` (`form-crear-cuenta.tsx:103-123`): RF-36
  enumera los campos (empresa, nombre, correo, contraseña), `POST auth/register` no recibe aceptación y ningún nicho
  tiene páginas de términos ni de privacidad pública (Glob `capausuario_nicho_generico/app/**/page.tsx`). Ver §7 P1.
- La línea «Incluye {diasPrueba} días de prueba con todas las funciones. No pedimos tarjeta.» de
  `form-crear-cuenta.tsx:131-133`: los días de prueba son datos (RN-07, `CAPABASE_DIAS_PRUEBA`) y ningún endpoint
  público los entrega; una constante en el paquete viola RN-07. Ver §7 P2.
- Llevar al admin a `/bienvenida` la primera vez que entra (RF-37 · bloque 3 de esta tanda).
- La franja «Confirma tu correo» con «Reenviar» dentro de la app (RF-40 · bloque 6 de esta tanda).
- Quitar la tarjeta de acceso de la portada de cada nicho o enlazar la portada a `/entrar` y `/crear-cuenta`
  (`capausuario_nicho_*/app/page.tsx`, diseño §13.2; montaje RF-35 · bloque 1). Ver §7 P4.
- El `matcher` del middleware: estas rutas son públicas y no se agregan (C28 lo comprueba); el resto del `matcher` es
  RF-35.
- Redirigir a quien ya tiene sesión y abre `/entrar` (la Spec no lo pide).
- Avisos emergentes (`sonner`) de las demos de v0 (`app/demo/acceso/_demos.tsx`): son de la demostración, no de los
  componentes.
- Actualizar `capabase_core/docs/CONTRATO-UI.md` con las rutas nuevas (diseño §14; la Spec no lo pide): ver §8.
- Cambiar endpoints, mensajes o reglas del núcleo (`capabase_core/src/api/**`, `src/auth/**`, `src/cuentas/**`,
  `src/engine/**`): todo lo que estas pantallas necesitan ya responde.
- Copiar `lib/mock.ts`, `app/demo/**`, temporizadores (`setTimeout`) o la marca de demostración de v0.

## 4. Archivos a tocar
<!-- Una ruta exacta por fila: de aquí salen el carril (alcance.mjs) y el CE1. -->
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/client.ts` | modificar | los seis métodos del SDK de §3 |
| `capabase_core/test/client-acceso.test.ts` | crear | tests de C1–C4 (con `fetch` simulado) |
| `capa_estructura_sass/src/comun/piezas.tsx` | crear | `BotonAccion`, `MensajeError`, `Campo`, `CampoPassword`, `RequisitoPassword`, `MINIMO_PASSWORD` |
| `capa_estructura_sass/src/comun/use-accion.ts` | crear | `useAccion`, `correoValido`, `enfocarPrimerError` |
| `capa_estructura_sass/src/comun/roles.ts` | crear | `etiquetaRol`, `descripcionRol` |
| `capa_estructura_sass/src/acceso/acceso-marco.tsx` | crear | `AccesoMarco`, `Marca`, `Isotipo` |
| `capa_estructura_sass/src/acceso/partes.tsx` | crear | `EncabezadoTarjeta`, `EstadoMensaje`, `EnlaceTexto` |
| `capa_estructura_sass/src/acceso/form-entrar.tsx` | crear | `FormEntrar` |
| `capa_estructura_sass/src/acceso/form-crear-cuenta.tsx` | crear | `FormCrearCuenta` (sin casilla de términos ni línea de prueba) |
| `capa_estructura_sass/src/acceso/estado-verificacion.tsx` | crear | `EstadoVerificacion` |
| `capa_estructura_sass/src/acceso/form-olvide.tsx` | crear | `FormOlvide` |
| `capa_estructura_sass/src/acceso/form-restablecer.tsx` | crear | `FormRestablecer` |
| `capa_estructura_sass/src/acceso/tarjeta-invitacion.tsx` | crear | `TarjetaInvitacion` |
| `capa_estructura_sass/src/acceso/paginas.tsx` | crear | los seis contenedores con el SDK |
| `capa_estructura_sass/src/acceso/index.ts` | crear | exporta componentes y contenedores |
| `capa_estructura_sass/src/acceso/componentes.test.tsx` | crear | tests de C5, C6, C10, C11, C20, C26 |
| `capa_estructura_sass/src/acceso/paginas.test.tsx` | crear | tests de C7–C9, C12–C19, C21–C25 (SDK y `next/navigation` simulados) |
| `capausuario_nicho_generico/app/entrar/page.tsx` | crear | ruta `/entrar` → `PaginaEntrar` |
| `capausuario_nicho_generico/app/crear-cuenta/page.tsx` | crear | ruta `/crear-cuenta` → `PaginaCrearCuenta` |
| `capausuario_nicho_generico/app/acceso/verificar/page.tsx` | crear | ruta `/acceso/verificar` → `PaginaVerificar` |
| `capausuario_nicho_generico/app/acceso/olvide/page.tsx` | crear | ruta `/acceso/olvide` → `PaginaOlvide` |
| `capausuario_nicho_generico/app/acceso/restablecer/page.tsx` | crear | ruta `/acceso/restablecer` → `PaginaRestablecer` |
| `capausuario_nicho_generico/app/acceso/invitacion/page.tsx` | crear | ruta `/acceso/invitacion` → `PaginaInvitacion` |
| `capausuario_nicho_juridico/app/entrar/page.tsx` | crear | igual, jurídico |
| `capausuario_nicho_juridico/app/crear-cuenta/page.tsx` | crear | igual, jurídico |
| `capausuario_nicho_juridico/app/acceso/verificar/page.tsx` | crear | igual, jurídico |
| `capausuario_nicho_juridico/app/acceso/olvide/page.tsx` | crear | igual, jurídico |
| `capausuario_nicho_juridico/app/acceso/restablecer/page.tsx` | crear | igual, jurídico |
| `capausuario_nicho_juridico/app/acceso/invitacion/page.tsx` | crear | igual, jurídico |

Si el bloque 1 ya dejó alguno de estos archivos (por ejemplo, una ruta de nicho o una pieza de `src/comun/`), la
acción pasa a «modificar» y se conserva lo que el bloque 1 exporta (ver §6 S2).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

Datos de ejemplo de todos los tests (inventados): producto «Producto Prueba», empresa «Empresa Prueba», personas «Ana
Prueba» (`ana@prueba.test`) y «Beto Prueba» (`beto@prueba.test`), contraseñas `clave-prueba-1` y `clave-prueba-2`,
tokens `tok-ok`, `tok-reset`, `tok-inv`, `hrefInicio = "/inicio-prueba"`. Las pruebas del paquete corren con
`pnpm --filter @capabase/estructura test`; las del SDK con `pnpm --filter @capabase/core test`.

**Del cambio**

*SDK*
- **C1** · Dado `fetch` simulado que responde 200 `{"ok":true}` · Cuando se llama `api.verifyEmail("tok-ok")` y luego
  `api.resendVerification()` · Entonces la primera petición es `POST /api/auth/verify` con cuerpo `{"token":"tok-ok"}` y
  la segunda `POST /api/auth/verify/resend`, ambas con `credentials: "same-origin"`, y cada promesa resuelve `{ ok: true }`
  · **Verifica:** `capabase_core/test/client-acceso.test.ts` › «C1 · verificar y reenviar»
- **C2** · Dado `fetch` simulado que responde 200 · Cuando se llama `api.forgotPassword("ana@prueba.test")` y
  `api.resetPassword("tok-reset", "clave-prueba-1")` · Entonces las peticiones son `POST /api/auth/forgot` con
  `{"email":"ana@prueba.test"}` y `POST /api/auth/reset` con `{"token":"tok-reset","password":"clave-prueba-1"}`, y
  `forgotPassword` resuelve el `{ ok, mensaje }` que devolvió el servidor
  · **Verifica:** `capabase_core/test/client-acceso.test.ts` › «C2 · pedir enlace y restablecer»
- **C3** · Dado `fetch` simulado · Cuando se llama `api.invitation("a/b+c")` y
  `api.acceptInvitation("a/b+c", { name: "Beto Prueba", password: "clave-prueba-2" })` · Entonces las peticiones son
  `GET /api/auth/invitation/a%2Fb%2Bc` y `POST /api/auth/invitation/a%2Fb%2Bc/accept` con
  `{"name":"Beto Prueba","password":"clave-prueba-2"}`, y resuelven el JSON de la respuesta (`DatosInvitacion` y
  `Session`)
  · **Verifica:** `capabase_core/test/client-acceso.test.ts` › «C3 · leer y aceptar invitación»
- **C4** · Dado `fetch` simulado que responde 410 `{"error":"Este enlace venció o ya se usó. Pide un enlace nuevo."}` ·
  Cuando se llama `api.resetPassword("tok-reset", "clave-prueba-1")` · Entonces la promesa se rechaza con un `ApiError`
  de `status` 410 y `message` «Este enlace venció o ya se usó. Pide un enlace nuevo.»
  · **Verifica:** `capabase_core/test/client-acceso.test.ts` › «C4 · 410 llega como ApiError»

*Marco*
- **C5** · Dado `AccesoMarco` con `productName="Producto Prueba"`, `puntos` de 3 líneas y
  `correoSoporte="soporte@prueba.test"` · Cuando se dibuja · Entonces muestra «Producto Prueba», el título «Así funciona
  Producto Prueba» con las 3 líneas y un enlace «Escríbenos» con `href="mailto:soporte@prueba.test"`; y dibujado sin
  `puntos` ni `correoSoporte`, no aparece «Así funciona» ni «¿Necesitas ayuda?» (ningún `mailto:` vacío)
  · **Verifica:** `capa_estructura_sass/src/acceso/componentes.test.tsx` › «C5 · marco con y sin panel ni pie»

*Entrar*
- **C6** · Dado `FormEntrar` con `productName="Producto Prueba"` · Cuando se envía con los campos vacíos, y después con
  el correo `ana@` y una contraseña · Entonces muestra el título «Entra a Producto Prueba», los errores «Escribe tu
  correo.» y «Escribe tu contraseña.», y luego «Escribe un correo válido, por ejemplo nombre@empresa.cl.»; `onEntrar` no
  se llama en ninguno de los dos envíos
  · **Verifica:** `capa_estructura_sass/src/acceso/componentes.test.tsx` › «C6 · entrar valida antes de llamar»
- **C7** · Dado `PaginaEntrar` con `hrefInicio="/inicio-prueba"` y `api.login` que resuelve una `Session` · Cuando la
  persona escribe `ana@prueba.test` y `clave-prueba-1` y hace clic en «Entrar» · Entonces `api.login` se llama una vez
  con `("ana@prueba.test", "clave-prueba-1")` y `router.replace` con `"/inicio-prueba"`; en la misma pantalla el enlace
  «¿Olvidaste tu contraseña?» tiene `href="/acceso/olvide"` y «Crear una cuenta» `href="/crear-cuenta"`
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C7 · entrar lleva al inicio del nicho»
- **C8** · Dado `PaginaEntrar` y `api.login` que rechaza `ApiError(401, "El correo o la contraseña no coinciden")` (y, en
  un segundo caso, `ApiError(429, "Demasiados intentos. Espera unos minutos y vuelve a intentar.")`) · Cuando hace clic en
  «Entrar» con datos válidos · Entonces un elemento `role="alert"` muestra ese mensaje literal, `router.replace` no se
  llama y el botón vuelve a decir «Entrar» habilitado
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C8 · error de entrar tal como viene»

*Crear cuenta*
- **C9** · Dado `PaginaCrearCuenta` con `productName="Producto Prueba"` · Cuando se dibuja · Entonces muestra «Crea tu
  cuenta en Producto Prueba», los campos «Nombre de la empresa», «Tu nombre», «Correo» y «Contraseña» con la ayuda
  «Mínimo 8 caracteres», el enlace «Entrar» con `href="/entrar"`, y **no** muestra ninguna casilla (`role="checkbox"`),
  el texto «términos» ni el texto «días de prueba»
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C9 · crear cuenta con cuatro campos»
- **C10** · Dado `FormCrearCuenta` · Cuando se envía vacío, y después con contraseña `1234567` · Entonces muestra «Escribe
  el nombre de tu empresa.», «Escribe tu nombre.», «Escribe tu correo.» y «La contraseña debe tener al menos 8
  caracteres.»; `onCrear` no se llama en ninguno de los dos envíos
  · **Verifica:** `capa_estructura_sass/src/acceso/componentes.test.tsx` › «C10 · crear cuenta valida antes de llamar»
- **C11** · Dado `FormCrearCuenta` con los cuatro campos `" Empresa Prueba "`, `"Ana Prueba"`, `"ana@prueba.test"`,
  `"clave-prueba-1"` · Cuando hace clic en «Crear cuenta» · Entonces `onCrear` recibe
  `{ empresa: "Empresa Prueba", nombre: "Ana Prueba", email: "ana@prueba.test", password: "clave-prueba-1" }` (recortado,
  sin `aceptaTerminos`)
  · **Verifica:** `capa_estructura_sass/src/acceso/componentes.test.tsx` › «C11 · crear cuenta entrega los datos»
- **C12** · Dado `PaginaCrearCuenta` con `hrefInicio="/inicio-prueba"` y `api.register` que resuelve · Cuando envía los
  datos de C11 · Entonces `api.register` se llama con
  `{ orgName: "Empresa Prueba", name: "Ana Prueba", email: "ana@prueba.test", password: "clave-prueba-1" }` y
  `router.replace` con `"/inicio-prueba"`
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C12 · crear cuenta abre la sesión y va al inicio»
- **C13** · Dado `PaginaCrearCuenta` y `api.register` que rechaza `ApiError(409, "Ya existe una cuenta con ese correo")`
  (y en otro caso `ApiError(403, "El registro está cerrado. Pide una invitación a tu administrador.")`) · Cuando envía
  datos válidos · Entonces `role="alert"` muestra ese mensaje literal y `router.replace` no se llama
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C13 · error de crear cuenta tal como viene»

*Confirmar correo*
- **C14** · Dado `PaginaVerificar` con `token="tok-ok"`, `hrefInicio="/inicio-prueba"`, dibujada dentro de
  `<React.StrictMode>`, y `api.verifyEmail` que resuelve después de una promesa controlada · Cuando se monta · Entonces
  mientras la promesa está pendiente se ve «Confirmando tu correo…»; al resolver se ve «Tu correo quedó confirmado» y un
  enlace «Ir al inicio» con `href="/inicio-prueba"`; `api.verifyEmail` se llamó **exactamente una vez**, con `"tok-ok"`
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C14 · confirma el correo una sola vez»
- **C15** · Dado `PaginaVerificar` y `api.verifyEmail` que rechaza `ApiError(410, "Este enlace venció o ya se usó. Pide un
  enlace nuevo.")` · Cuando se monta · Entonces se ve «Este enlace venció o ya se usó» y el botón «Enviar un enlace nuevo»
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C15 · enlace de confirmación vencido»
- **C16** · Dado el estado de C15 y `api.resendVerification` que resuelve · Cuando hace clic en «Enviar un enlace nuevo»
  · Entonces mientras está en vuelo el botón dice «Enviando…» y está deshabilitado; al resolver se ve «Te enviamos un
  enlace nuevo. Revisa también la carpeta de spam.» y el botón dice «Enviar otro enlace»; con `api.resendVerification`
  que rechaza `ApiError(401, "Tu sesión terminó. Vuelve a entrar.")`, `role="alert"` muestra ese mensaje literal
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C16 · pedir otro enlace de confirmación»
- **C17** · Dado `PaginaVerificar` y `api.verifyEmail` que rechaza `ApiError(0, "No hay conexión con el servidor. Revisa
  tu conexión e inténtalo de nuevo.")` · Cuando se monta · Entonces `role="alert"` muestra ese mensaje literal y no se ve
  «Tu correo quedó confirmado» ni «Este enlace venció o ya se usó»
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C17 · error que no es 410 no se disfraza de vencido»

*Olvidé mi contraseña*
- **C18** · Dado `PaginaOlvide` y `api.forgotPassword` que resuelve · Cuando envía vacío y después `ana@prueba.test` ·
  Entonces primero muestra «¿Olvidaste tu contraseña?» y «Escribe el correo de tu cuenta.» sin llamar al SDK; luego
  `api.forgotPassword` se llama con `"ana@prueba.test"` y se ve «Revisa tu correo», «Si el correo está registrado, te
  enviamos un enlace para crear una contraseña nueva. Revisa también la carpeta de spam.» y un enlace «Volver a entrar»
  con `href="/entrar"`
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C18 · pedir enlace responde siempre lo mismo»
- **C19** · Dado `PaginaOlvide` y `api.forgotPassword` que rechaza `ApiError(0, "No hay conexión con el servidor. Revisa
  tu conexión e inténtalo de nuevo.")` · Cuando envía `ana@prueba.test` · Entonces `role="alert"` muestra ese mensaje
  literal, el formulario sigue visible y no se ve «Revisa tu correo»
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C19 · error al pedir enlace»

*Crear contraseña nueva*
- **C20** · Dado `FormRestablecer` · Cuando envía vacío, después con `clave-prueba-1` y repetición `clave-prueba-9` ·
  Entonces muestra «Crea una contraseña nueva», «La contraseña debe tener al menos 8 caracteres.» y «Repite la contraseña
  nueva.», y luego «Las contraseñas no coinciden. Escríbelas de nuevo.»; `onGuardar` no se llama
  · **Verifica:** `capa_estructura_sass/src/acceso/componentes.test.tsx` › «C20 · restablecer valida antes de llamar»
- **C21** · Dado `PaginaRestablecer` con `token="tok-reset"` y `api.resetPassword` que resuelve · Cuando escribe
  `clave-prueba-1` dos veces y hace clic en «Guardar contraseña» · Entonces `api.resetPassword` se llama con
  `("tok-reset", "clave-prueba-1")`, se ve «Tu contraseña cambió», «Cerramos tus demás sesiones.» y un enlace «Entrar» con
  `href="/entrar"`, y `router.replace` no se llama (restablecer no abre sesión, RF-07)
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C21 · contraseña nueva guardada»
- **C22** · Dado `PaginaRestablecer` y `api.resetPassword` que rechaza `ApiError(410, "Este enlace venció o ya se usó.
  Pide un enlace nuevo.")` · Cuando guarda una contraseña válida · Entonces se ve «Este enlace venció o ya se usó» y un
  enlace «Pedir un enlace nuevo» con `href="/acceso/olvide"`; y si rechaza `ApiError(400, "La contraseña debe tener al
  menos 8 caracteres")`, el formulario sigue y `role="alert"` muestra ese mensaje literal
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C22 · enlace de restablecer vencido»

*Aceptar invitación*
- **C23** · Dado `PaginaInvitacion` con `token="tok-inv"`, `productName="Producto Prueba"` y `api.invitation` que
  resuelve `{ empresa: "Empresa Prueba", invitador: "Ana Prueba", rol: "editor", email: "beto@prueba.test" }` después de
  una promesa controlada · Cuando se monta · Entonces mientras está pendiente no hay botón «Aceptar invitación»; al
  resolver se ve «Ana Prueba te invitó a Empresa Prueba», «Editor», «Crea y revisa trabajos.», un campo «Correo» de solo
  lectura con `beto@prueba.test` y «La invitación es para este correo.»; `api.invitation` se llamó con `"tok-inv"`
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C23 · muestra la invitación»
- **C24** · Dado el estado final de C23, `hrefInicio="/inicio-prueba"` y `api.acceptInvitation` que resuelve · Cuando
  envía sin nombre, y después con `Beto Prueba` y `clave-prueba-2` · Entonces primero muestra «Escribe tu nombre.» sin
  llamar al SDK; luego `api.acceptInvitation` se llama con
  `("tok-inv", { name: "Beto Prueba", password: "clave-prueba-2" })` y `router.replace` con `"/inicio-prueba"`
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C24 · aceptar la invitación abre la sesión»
- **C25** · Dado `PaginaInvitacion` y `api.invitation` que rechaza `ApiError(410, "Esta invitación venció o fue anulada.
  Pide a quien te invitó que la envíe de nuevo.")` · Cuando se monta · Entonces se ve «Esta invitación venció o fue
  anulada» y «Pide a quien te invitó que la envíe de nuevo.» sin formulario; y con la invitación vigente, si
  `api.acceptInvitation` rechaza `ApiError(410, …)` se pasa a ese mismo estado, y si rechaza
  `ApiError(409, "Ya existe una cuenta con ese correo")`, `role="alert"` muestra ese mensaje literal
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C25 · invitación vencida o correo con cuenta»

*Regla D (progreso de cada acción)*
- **C26** · Dado cada formulario con su acción como promesa pendiente: `FormEntrar` («Entrar»), `FormCrearCuenta`
  («Crear cuenta»), `FormOlvide` («Enviar enlace»), `FormRestablecer` («Guardar contraseña»), `TarjetaInvitacion`
  («Aceptar invitación») · Cuando se envía con datos válidos · Entonces el botón queda deshabilitado con `aria-busy` y dice
  «Entrando…», «Creando cuenta…», «Enviando…», «Guardando…» y «Aceptando…» respectivamente; al rechazarse la promesa con
  `new Error("Fallo de prueba")` vuelve a su texto original, habilitado, y `role="alert"` muestra «Fallo de prueba»
  · **Verifica:** `capa_estructura_sass/src/acceso/componentes.test.tsx` › «C26 · botón en vuelo y vuelta atrás»

*Montaje y reglas del paquete (grep: no hay pantalla que probar con vitest)*
- **C27** · Dado el repo con el cambio · Cuando se corre
  `grep -L "@capabase/estructura" capausuario_nicho_generico/app/entrar/page.tsx capausuario_nicho_generico/app/crear-cuenta/page.tsx capausuario_nicho_generico/app/acceso/verificar/page.tsx capausuario_nicho_generico/app/acceso/olvide/page.tsx capausuario_nicho_generico/app/acceso/restablecer/page.tsx capausuario_nicho_generico/app/acceso/invitacion/page.tsx capausuario_nicho_juridico/app/entrar/page.tsx capausuario_nicho_juridico/app/crear-cuenta/page.tsx capausuario_nicho_juridico/app/acceso/verificar/page.tsx capausuario_nicho_juridico/app/acceso/olvide/page.tsx capausuario_nicho_juridico/app/acceso/restablecer/page.tsx capausuario_nicho_juridico/app/acceso/invitacion/page.tsx`
  · Entonces no imprime nada, ni en la salida ni como error (los 12 archivos existen e importan del paquete); y
  `grep -L '"/dashboard"' capausuario_nicho_generico/app/entrar/page.tsx capausuario_nicho_generico/app/crear-cuenta/page.tsx capausuario_nicho_generico/app/acceso/verificar/page.tsx capausuario_nicho_generico/app/acceso/invitacion/page.tsx`
  y `grep -L '"/inicio"' capausuario_nicho_juridico/app/entrar/page.tsx capausuario_nicho_juridico/app/crear-cuenta/page.tsx capausuario_nicho_juridico/app/acceso/verificar/page.tsx capausuario_nicho_juridico/app/acceso/invitacion/page.tsx`
  tampoco imprimen nada
  · **Verifica:** los tres comandos, salida vacía
- **C28** · Dado el repo con el cambio · Cuando se corre
  `grep -nE '"/(entrar|crear-cuenta|acceso)' capausuario_nicho_generico/middleware.ts capausuario_nicho_juridico/middleware.ts`
  · Entonces no imprime nada: las rutas de acceso siguen públicas (diseño §13.2) · **Verifica:** el comando, salida vacía
  (hoy, antes del cambio, también vacía)
- **C29** · Dado el repo con el cambio · Cuando se corre
  `grep -rnE --exclude-dir=.fabrica "¡|\bIA\b|OpenAI|Anthropic|Claude|GPT|Gemini|lib/mock|setTimeout|localStorage|sessionStorage" capa_estructura_sass/src/acceso capa_estructura_sass/src/comun`
  y `grep -rniE --exclude-dir=.fabrica "notar|escritura|abogad|jur[ií]dic|compraventa|inmobiliari|m[ée]dic|paciente" capa_estructura_sass/src/acceso capa_estructura_sass/src/comun`
  · Entonces ninguno imprime nada (RN-06, ADR-045, RF-34 «sin lo simulado», el token del enlace no se guarda en el
  navegador) · **Verifica:** los dos comandos, salida vacía (sobre `capa_estructura_sass/v0/acceso/components` hoy dan
  vacío)
- **C30** · Dado el repo con el cambio · Cuando se corre
  `grep -rnE --exclude-dir=.fabrica "(^|[^-])w-\[[0-9]{3,}px\]|min-w-\[[0-9]{3,}px\]" capa_estructura_sass/src/acceso capa_estructura_sass/src/comun`
  · Entonces no imprime nada (ningún ancho fijo de 100 px o más que desborde a 375 px; `max-w-[420px]` está permitido)
  · **Verifica:** el comando, salida vacía. La vista a 375 px la miran además el revisor de UI y las capturas del PR.

## 6. Riesgos y supuestos
- **Riesgo de datos:** el paquete no escribe en la base: llama a endpoints que ya existen y que sí escriben (crear
  empresa y persona, gastar un token, cambiar la contraseña, crear la persona invitada). Los tests simulan el SDK y
  `fetch`; ninguno toca una base real ni envía correos. Sin orquestador.
- **Riesgo de seguridad:** el token llega en la URL (`?t=`); no se guarda en `localStorage`/`sessionStorage` (C29), no
  se escribe en `console` ni en avisos a Sentry, y no se agrega a enlaces salientes. Las contraseñas solo viajan al
  SDK. Las seis rutas son públicas: no se agregan al `matcher` (C28). Ningún cambio en `src/api/**`, `src/auth/**` ni
  `src/engine/**`.
- **Nivel esperado de este bloque:** `medio` por tamaño (los archivos son de nivel bajo: componentes, `app/**` fuera de
  `app/api/**`, `capabase_core/src/client.ts` no está en `riesgo.reglas_proyecto`; pero el código superará las 400
  líneas de `frenos.limite_lineas_riesgo`). La tanda completa sale `alto` por el bloque 1 (`next.config.ts`,
  `middleware.ts`, `package.json`, `pnpm-lock.yaml`). Lo subiría a alto tocar `capabase_core/src/api/**`,
  `src/auth/**`, `src/cuentas/**`, `src/engine/**`, un `middleware.ts`, un `next.config.ts` o un `package.json`.
- **S1** · El bloque 1 deja el paquete con `src/ui/` (botón con variantes `default`/`outline`/`ghost` y `asChild`,
  campo, etiqueta), la forma de importarlas, y `pnpm --filter @capabase/estructura test` corriendo archivos
  `*.test.tsx` con entorno DOM (Spec RF-34). Si no, los tests de este bloque no corren: se anota como pendiente del
  bloque 1, no se agregan dependencias aquí.
- **S2** · Si el bloque 1 ya creó una ruta de §4 en un nicho (montaje de RF-35) o una pieza de `src/comun/`, este bloque
  la completa en el mismo archivo sin cambiar su export. Fuente: Spec RF-35 (re-exporta las rutas) y el orden de bloques
  de la tanda (el bloque 1 se construye antes de que existan estas pantallas).
- **S3** · `productName` lo pasa cada nicho desde `pack.branding.productName` (`capausuario_nicho_*/lib/pack.ts`), igual
  que la portada actual del genérico (`capausuario_nicho_generico/app/page.tsx:14`); el contenedor no pide `api.pack()`.
- **S4** · Sin fuente para `puntos` y `correoSoporte` (no están en `PackBranding`, `capabase_core/src/types.ts:245-251`),
  las rutas de los nichos no los pasan y el marco se dibuja sin panel ni pie (C5). Ver P3.
- **S5** · Un error que no es 410 al confirmar el correo se muestra tal cual (diseño §13.1 «errores del núcleo tal como
  vienen») en vez del aviso de vencido, para no mandar a pedir otro enlace cuando el enlace sí servía.

## 7. Preguntas abiertas
- P1 · ¿Crear cuenta lleva la casilla «Acepto los términos y la política de privacidad» de `v0/acceso`, y a qué páginas
  enlaza? · **Bloquea:** no (la spec la deja fuera: RF-36 enumera los campos y no hay páginas de términos) ·
  **Se resuelve con:** Spec RF-36; una RF de páginas legales si se quiere.
- P2 · ¿Crear cuenta muestra «Incluye {n} días de prueba…»? Exige que un endpoint público entregue los días de prueba
  (RN-07 prohíbe la constante) · **Bloquea:** no (la spec la deja fuera) · **Se resuelve con:** Spec RF-10/RF-11
  (`GET plans` o `GET pack` con los días de prueba).
- P3 · ¿Qué tres líneas («Así funciona {producto}») y qué correo de soporte muestra cada nicho en el marco de acceso? ·
  **Bloquea:** no (sin ellas el marco no muestra panel ni pie, S4) · **Se resuelve con:** `pack.branding` o una línea en
  la Spec RF-35.
- P4 · La portada de cada nicho sigue con su tarjeta de acceso hasta que el montaje (RF-35, diseño §13.2) la enlace a
  `/entrar` y `/crear-cuenta`; ¿lo hace el bloque 1 o el de integración? · **Bloquea:** no ·
  **Se resuelve con:** `01-spec-RF-35.md` y `01-spec-INT-1.md` de esta tanda.

## 8. Fuera de la Spec
- Actualizar `capabase_core/docs/CONTRATO-UI.md` con las rutas y estados de acceso (lo pide el diseño §14, no la Spec).
- Las demos de v0 (`app/demo/acceso/**`), sus avisos emergentes y la marca de demostración de `lib/mock.ts`.
