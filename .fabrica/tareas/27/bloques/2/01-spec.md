# Spec · bloque 2/9 · acceso (tarea 27)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «RF-36 · C1». -->

- **Bloque:** 2/9 · **RF:** RF-36 · **Base:** no

---

<!-- 01-spec-RF-36.md -->
# Spec · tarea 27 · RF-36 · Pantallas de acceso (bloque 2 de la tanda)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #27 · **Bloque:** 2/9 «acceso» (depende del bloque 1: RF-34 y RF-35) · **Rehecha con:** `issue.md` §Respuestas (06-12)

## 1. Objetivo
Quien no tiene sesión en cualquiera de los dos nichos puede entrar, crear la cuenta de su empresa, confirmar su correo,
pedir y crear una contraseña nueva y aceptar una invitación. Lo hace desde pantallas comunes de `@capabase/estructura`
conectadas al núcleo. Al entrar vuelve a la pantalla que pidió (`?volver=`). Crear cuenta muestra los días de prueba
que el núcleo entrega. Así los enlaces de los correos (`/acceso/verificar`, `/acceso/restablecer`, `/acceso/invitacion`)
llevan a una pantalla real y cada nicho deja de tener su propio acceso.

## 2. Contexto (fuentes)
- **Spec RF-36** (§1.9): entrar, crear cuenta (empresa, nombre, correo, contraseña), confirmar correo, olvidé mi
  contraseña, crear contraseña nueva, aceptar invitación y aviso de enlace vencido, según `v0/acceso`.
- Spec RF-34 (§1.9): el paquete, componentes por props y contenedores que usan el SDK; se adapta v0 sin lo simulado;
  móvil a 375 px; textos RN-06. Spec RF-35 (§1.9): los nichos re-exportan `/entrar`, `/crear-cuenta` y `/acceso/*`.
- Endpoints del núcleo (tanda A, #18): RF-04 (`POST auth/login`), RF-05 (intentos), RF-06 (`POST auth/verify`,
  `POST auth/verify/resend`), RF-07 (`POST auth/forgot`, `POST auth/reset`, 8 caracteres), RF-08
  (`GET auth/invitation/:token`, `POST auth/invitation/:token/accept`, 409 por RN-08), RF-09 (410 si el enlace venció o ya
  se usó). RF-10 (`GET plans` pública) · RF-11 (`CAPABASE_DIAS_PRUEBA`, 14 por omisión). RN-06 · RN-07 (los días de
  prueba son datos) · RN-08.
- **Respuestas del responsable** (`issue.md` §Respuestas), que mandan sobre la spec anterior:
  RF-36 · P1 (sin casilla de términos) · RF-36 · P2 (`GET plans` suma `diasPrueba`, la línea de prueba en Crear cuenta y el
  cambio al núcleo en este bloque) · RF-36 · P3 (`pack.branding.lineasAcceso` y `correoSoporte`, opcionales) · RF-36 · P4
  (la portada la enlaza el bloque 1) · RF-35 · P1 (`/entrar?volver=<ruta>` y, tras entrar, vuelta a esa ruta) · INT-1 · P1
  (el archivo de página del nicho importa su pantalla del paquete y la exporta por defecto, pasando solo valores del nicho)
  · INT-1 · P2 (`jsdom` y Testing Library los suma el bloque 1) · INT-1 · P3 (piezas compartidas en `src/comun/`) · RF-34 ·
  P1 (lista de variables de color ampliada). Regla común: un dato nuevo del núcleo entra solo si es un campo o una ruta de
  lectura chica.
- Sin ⚠ en el mapa para RF-34…RF-42.
- ADR-034 (pantallas comunes en `@capabase/estructura`, montadas por cada nicho) · ADR-045 (ningún término de rubro en la
  interfaz común). RO: ninguna aplica.
- Diseño (fuera de la Spec; la Spec lo nombra en su §1): `capa_estructura_sass/01-diseno-construccion.md` §6 (flujos),
  §13.1 (componentes por props, contenedores con el SDK, errores del núcleo tal como vienen, carga en cada acción) y §13.2
  (rutas públicas).
- Fuente visual (Spec RF-36 «según v0/acceso»): `capa_estructura_sass/v0/acceso/components/estructura/acceso/*.tsx` y
  `…/comun/{piezas.tsx,use-accion.ts,roles.ts}`. Los textos literales de los criterios salen de esos archivos.
- Specs hermanas de la tanda: `01-spec-RF-35.md` (módulos `capa_estructura_sass/src/rutas/<módulo>.tsx` con `notFound()`,
  comodín `app/acceso/[...ruta]/page.tsx`, su S2), `01-spec-RF-34.md` (primitivas de `src/ui/`; su NO deja
  `components/estructura/comun/*` al bloque que lo use), `01-spec-RF-39.md` C1 y `01-spec-RF-42.md` C1 (`api.plans()`
  resuelve el arreglo `items`), `01-spec-INT-1.md` (la página de bienvenida del nicho pasa `hrefInicio="/dashboard"`).
- Código medido (FA-48):
  - Los 6 endpoints de acceso ya existen: `capabase_core/src/api/handler.ts:148-176` y `:225`.
  - Sus mensajes: `capabase_core/src/auth/tokens.ts:69,71`, `capabase_core/src/auth/intentos.ts:13`,
    `capabase_core/src/engine/capabase.ts:377-378,399`, `capabase_core/src/cuentas/recuperacion.ts:19` y
    `capabase_core/src/api/handler.ts:154`.
  - El SDK (`capabase_core/src/client.ts:79-87`) solo tiene `login`, `register`, `logout`, `me` y `updateProfile`. No tiene
    verificar, reenviar, pedir enlace, restablecer, leer o aceptar invitación, ni `plans`.
  - `GET plans` entrega hoy solo `{ items }` (`handler.ts:178`). Los días de prueba salen de `diasPrueba()`, que no se
    exporta (`capabase_core/src/plataforma/suscripciones.ts:22-26`: entero positivo o 14).
  - `capabase_core/test/planes.test.ts:207` compara el cuerpo entero con `{ items: [] }`.
  - `PackBranding` (`capabase_core/src/types.ts:245-251`) no tiene `lineasAcceso` ni `correoSoporte`. `packInfo()` entrega
    `branding` tal cual (`capabase_core/src/engine/capabase.ts:323`).
  - Los enlaces de los correos traen `?t=<token>` (`capabase_core/src/auth/tokens.ts:62-64`).
  - El inicio de cada nicho es `/dashboard` en el genérico (`capausuario_nicho_generico/components/app/access-card.tsx:41`)
    e `/inicio` en el jurídico (`capausuario_nicho_juridico/app/page.tsx:78`).
  - `capa_estructura_sass/src/` todavía no existe: lo crea el bloque 1.

## 3. Alcance
**SÍ**
- **Núcleo, días de prueba** (Respuesta RF-36 · P2). `GET plans` (pública) responde
  `{ items, diasPrueba }`. `diasPrueba` sale de la misma regla que usa crear cuenta (`CAPABASE_DIAS_PRUEBA`: entero
  positivo, si no, 14), y para eso esa regla se exporta desde `capabase_core/src/plataforma/suscripciones.ts`. `items` no
  cambia. La prueba vieja `capabase_core/test/planes.test.ts` › «C8 · sin planes visibles…» pasa a comparar `items` con
  `[]`, sin aflojar nada más.
- **Núcleo, marca** (Respuesta RF-36 · P3). `PackBranding` suma `lineasAcceso?: string[]` y `correoSoporte?: string`.
  Llegan a `GET pack` por `branding`, sin cambiar el motor.
- **SDK** (`capabase_core/src/client.ts`), siete métodos nuevos:
  - `verifyEmail(token)` → `POST /auth/verify { token }`
  - `resendVerification()` → `POST /auth/verify/resend`
  - `forgotPassword(email)` → `POST /auth/forgot { email }`; devuelve `{ ok, mensaje }`
  - `resetPassword(token, password)` → `POST /auth/reset { token, password }`
  - `invitation(token)` → `GET /auth/invitation/<encodeURIComponent(token)>`; devuelve `DatosInvitacion`
  - `acceptInvitation(token, { name, password })` → `POST /auth/invitation/<token codificado>/accept`; devuelve `Session`
  - `trialDays()` → `GET /plans`; devuelve `diasPrueba` si es un entero mayor que 0 y, si no, `0` (S5)
- **Piezas comunes** en `capa_estructura_sass/src/comun/` (Respuesta INT-1 · P3), adaptadas de
  `v0/acceso/components/estructura/comun/`:
  - `piezas.tsx`: `BotonAccion` (el botón con gerundio), `MensajeError`, `Campo`, `CampoPassword`, `RequisitoPassword` y
    `MINIMO_PASSWORD` (= 8)
  - `use-accion.ts`: `useAccion`, `correoValido` y `enfocarPrimerError`
  - `roles.ts`: `etiquetaRol` y `descripcionRol`

  Los bloques siguientes las reutilizan.
- **Componentes de presentación** en `capa_estructura_sass/src/acceso/`, adaptados de `v0/acceso`: mismos textos, datos y
  acciones async por props, y las primitivas de `src/ui/` del bloque 1. Son `AccesoMarco` (con `Marca` e `Isotipo`),
  `FormEntrar`, `FormCrearCuenta`, `EstadoVerificacion`, `FormOlvide`, `FormRestablecer` y `TarjetaInvitacion`, más sus
  partes (`EncabezadoTarjeta`, `EstadoMensaje`, `EnlaceTexto`).
- `AccesoMarco` recibe `lineasAcceso?` y `correoSoporte?` (Respuesta RF-36 · P3):
  - dibuja el panel «Así funciona {productName}» solo si hay líneas, y como máximo las 3 primeras;
  - dibuja el pie «¿Necesitas ayuda? Escríbenos» solo si hay correo.
- `FormCrearCuenta` tiene cuatro campos y ninguna casilla de términos (Respuesta RF-36 · P1). Recibe `diasPrueba?: number`
  y muestra «Incluye {n} días de prueba con todas las funciones. No pedimos tarjeta.» solo si `n > 0` (Respuesta RF-36 · P2).
- **Destino tras entrar** (Respuesta RF-35 · P1): una función pura `destinoTrasEntrar(volver, hrefInicio)` en
  `capa_estructura_sass/src/acceso/destino.ts`.
  - Devuelve `volver` si es una ruta relativa del mismo sitio: un texto que empieza con `/` y cuyo segundo carácter no es `/`
    ni `\` (S6).
  - Si no, devuelve `hrefInicio`.
- **Contenedores** (componentes cliente) en `capa_estructura_sass/src/acceso/paginas.tsx`. Llaman al SDK
  `@capabase/core/client`, navegan con `next/navigation` y se dibujan dentro de `AccesoMarco`.
  - Todos reciben `ValoresAcceso = { productName: string; hrefInicio: string; lineasAcceso?: string[]; correoSoporte?: string }`.
  - `PaginaEntrar` además recibe `volver?: string`.
  - `PaginaVerificar`, `PaginaRestablecer` y `PaginaInvitacion` además reciben `token: string`.
  - `PaginaCrearCuenta` y `PaginaOlvide` no reciben nada más.
- Enlaces entre pantallas:
  - entrar ↔ crear cuenta (`/entrar`, `/crear-cuenta`)
  - entrar → `/acceso/olvide`
  - olvidé → `/entrar`
  - restablecer → `/entrar` y `/acceso/olvide`
  - verificación lista → `hrefInicio`
- A dónde se va después de cada acción:
  - Tras entrar: `router.replace(destinoTrasEntrar(volver, hrefInicio))`.
  - Tras crear la cuenta o aceptar la invitación: `router.replace(hrefInicio)`.
- Aviso de enlace vencido (410) en verificar, restablecer e invitación, cada uno con su salida: pedir otro enlace, o el
  texto de la invitación.
- Errores y progreso:
  - Los errores del núcleo salen tal como vienen (`ApiError.message`) bajo el formulario, con `role="alert"`.
  - Cada formulario valida en el navegador antes de llamar al SDK.
  - Mientras la acción está en vuelo, el botón queda deshabilitado y dice su gerundio (Regla D).
- **Módulos de ruta del paquete** (los deja el bloque 1 con `notFound()`, `01-spec-RF-35.md` §3 y S2). Este bloque llena:
  - `src/rutas/entrar.tsx`: dibuja `PaginaEntrar` con los valores del nicho y `volver` = `searchParams.volver` (solo si es
    texto).
  - `src/rutas/crear-cuenta.tsx`: dibuja `PaginaCrearCuenta`.
  - `src/rutas/acceso.tsx`: según `params.ruta` dibuja `PaginaVerificar` (`["verificar"]`), `PaginaOlvide` (`["olvide"]`),
    `PaginaRestablecer` (`["restablecer"]`) o `PaginaInvitacion` (`["invitacion"]`), con `token` = `searchParams.t` (o `""`).
    Cualquier otro tramo llama a `notFound()`.
- **Páginas de los nichos** (Respuesta INT-1 · P1). Son los tres archivos de acceso de cada nicho que deja el bloque 1:
  `app/entrar/page.tsx`, `app/crear-cuenta/page.tsx` y `app/acceso/[...ruta]/page.tsx`.
  - Cada uno importa su módulo de `@capabase/estructura/rutas/<módulo>` y lo exporta por defecto pasándole `params` y
    `searchParams` de Next.
  - Le pasa también `productName = pack.branding.productName`, `lineasAcceso = pack.branding.lineasAcceso` y
    `correoSoporte = pack.branding.correoSoporte`.
  - Y `hrefInicio`: `"/dashboard"` en el genérico, `"/inicio"` en el jurídico.
- Textos según RN-06 y sin términos de rubro (ADR-045).
- Sin anchos fijos que desborden a 375 px (RF-34).
- Solo variables de color que existen en los dos nichos (Respuesta RF-34 · P1).

**NO**
- La casilla «Acepto los términos y la política de privacidad» de `v0/acceso` (`form-crear-cuenta.tsx:103-123`) y sus
  enlaces. Entra con la RF de páginas legales (Respuesta RF-36 · P1).
- Que los nichos llenen `lineasAcceso` y `correoSoporte` en su `lib/pack.ts`: los completa el responsable después
  (Respuesta RF-36 · P3).
- Enlazar la portada de cada nicho a `/entrar` y `/crear-cuenta`, y qué pasa con su tarjeta de acceso
  (`capausuario_nicho_*/app/page.tsx`). Es del bloque 1 de esta tanda (→ #27 bloque 1 · Spec RF-35 · Respuesta RF-36 · P4).
- La redirección del middleware a `/entrar?volver=<ruta>` y el `matcher` (→ #27 bloque 1 · Spec RF-35 · Respuesta
  RF-35 · P1). Este bloque solo lee `volver` al entrar.
- Pasar `volver` a crear cuenta, a la invitación o a otras pantallas: la respuesta lo fija solo para «tras entrar».
- `api.plans()` con el arreglo de planes (→ #27 bloque 5 · Spec RF-39 y bloque 8 · Spec RF-42; `01-spec-RF-39.md` C1,
  `01-spec-RF-42.md` C1). Este bloque no lo agrega ni lo cambia.
- Primitivas de `src/ui/`, el `package.json` del paquete, su configuración de pruebas (`jsdom`, Testing Library),
  `transpilePackages`, `@source`, las dependencias de los nichos y `pnpm-lock.yaml` (→ #27 bloque 1 · Spec RF-34 y RF-35 ·
  Respuesta INT-1 · P2). Si falta una primitiva o la configuración, se anota como pendiente y no se crea aquí.
- Crear `src/lib/formato.ts`: estas pantallas no formatean fechas ni montos (Respuesta INT-1 · P3).
- Llevar al admin a `/bienvenida` la primera vez (→ #27 bloque 3 · Spec RF-37).
- La franja «Confirma tu correo» con «Reenviar» dentro de la app (→ #27 bloque 6 · Spec RF-40).
- Redirigir a quien ya tiene sesión y abre `/entrar` (la Spec no lo pide).
- Avisos emergentes (`sonner`) de las demos de v0 (`app/demo/acceso/_demos.tsx`).
- Cambiar otros endpoints, mensajes o reglas del núcleo (`src/auth/**`, `src/cuentas/**`, `src/engine/**`, y en
  `src/api/**` todo lo que no sea `GET plans`). Tampoco se cambia `items` de `GET plans` ni la regla de días de prueba.
- Exportar las pantallas de acceso desde la raíz del paquete (`src/index.ts`): los nichos las usan por `rutas/*`.
- Copiar `lib/mock.ts`, `app/demo/**`, temporizadores (`setTimeout`) o la marca de demostración de v0.
- Actualizar `capabase_core/docs/CONTRATO-UI.md` o `capabase_core/README.md` (ver §8).

## 4. Archivos a tocar
<!-- Una ruta exacta por fila: de aquí salen el carril (alcance.mjs) y el CE1. -->
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/suscripciones.ts` | modificar | exporta la regla de días de prueba que ya usa (sin cambiarla) |
| `capabase_core/src/api/handler.ts` | modificar | `GET plans` suma `diasPrueba` |
| `capabase_core/src/types.ts` | modificar | `PackBranding.lineasAcceso?` y `PackBranding.correoSoporte?` |
| `capabase_core/src/client.ts` | modificar | los siete métodos del SDK de §3 |
| `capabase_core/test/planes-dias-prueba.test.ts` | crear | tests de C5 y C7 |
| `capabase_core/test/planes.test.ts` | modificar | su C8 compara `items` con `[]` (el cuerpo ahora trae `diasPrueba`) |
| `capabase_core/test/client-acceso.test.ts` | crear | tests de C1–C4 y C6 (con `fetch` simulado) |
| `capa_estructura_sass/src/comun/piezas.tsx` | crear | `BotonAccion`, `MensajeError`, `Campo`, `CampoPassword`, `RequisitoPassword`, `MINIMO_PASSWORD` |
| `capa_estructura_sass/src/comun/use-accion.ts` | crear | `useAccion`, `correoValido`, `enfocarPrimerError` |
| `capa_estructura_sass/src/comun/roles.ts` | crear | `etiquetaRol`, `descripcionRol` |
| `capa_estructura_sass/src/acceso/acceso-marco.tsx` | crear | `AccesoMarco`, `Marca`, `Isotipo` |
| `capa_estructura_sass/src/acceso/partes.tsx` | crear | `EncabezadoTarjeta`, `EstadoMensaje`, `EnlaceTexto` |
| `capa_estructura_sass/src/acceso/form-entrar.tsx` | crear | `FormEntrar` |
| `capa_estructura_sass/src/acceso/form-crear-cuenta.tsx` | crear | `FormCrearCuenta` (sin casilla; línea de prueba con `diasPrueba > 0`) |
| `capa_estructura_sass/src/acceso/estado-verificacion.tsx` | crear | `EstadoVerificacion` |
| `capa_estructura_sass/src/acceso/form-olvide.tsx` | crear | `FormOlvide` |
| `capa_estructura_sass/src/acceso/form-restablecer.tsx` | crear | `FormRestablecer` |
| `capa_estructura_sass/src/acceso/tarjeta-invitacion.tsx` | crear | `TarjetaInvitacion` |
| `capa_estructura_sass/src/acceso/destino.ts` | crear | `destinoTrasEntrar` |
| `capa_estructura_sass/src/acceso/paginas.tsx` | crear | los seis contenedores con el SDK y el tipo `ValoresAcceso` |
| `capa_estructura_sass/src/acceso/index.ts` | crear | exporta componentes, contenedores, `ValoresAcceso` y `destinoTrasEntrar` |
| `capa_estructura_sass/src/acceso/componentes.test.tsx` | crear | tests de C8, C9, C14 (parte del formulario), C15, C16, C25, C31 |
| `capa_estructura_sass/src/acceso/paginas.test.tsx` | crear | tests de C10–C14, C17–C24, C26–C30 (SDK y `next/navigation` simulados) |
| `capa_estructura_sass/src/acceso/rutas.test.tsx` | crear | tests de C11 (`destinoTrasEntrar`), C32 y C33 |
| `capa_estructura_sass/src/rutas/entrar.tsx` | modificar | dibuja `PaginaEntrar` (lo deja el bloque 1 con `notFound()`) |
| `capa_estructura_sass/src/rutas/crear-cuenta.tsx` | modificar | dibuja `PaginaCrearCuenta` |
| `capa_estructura_sass/src/rutas/acceso.tsx` | modificar | elige la pantalla por `params.ruta`; tramo desconocido → `notFound()` |
| `capausuario_nicho_generico/app/entrar/page.tsx` | modificar | pasa los valores del nicho al módulo `rutas/entrar` |
| `capausuario_nicho_generico/app/crear-cuenta/page.tsx` | modificar | igual, `rutas/crear-cuenta` |
| `capausuario_nicho_generico/app/acceso/[...ruta]/page.tsx` | modificar | igual, `rutas/acceso` |
| `capausuario_nicho_juridico/app/entrar/page.tsx` | modificar | igual, jurídico |
| `capausuario_nicho_juridico/app/crear-cuenta/page.tsx` | modificar | igual, jurídico |
| `capausuario_nicho_juridico/app/acceso/[...ruta]/page.tsx` | modificar | igual, jurídico |

Los archivos de `src/rutas/` y de las páginas de los nichos los crea el bloque 1 (`01-spec-RF-35.md` §4). Si alguno ya
pasa estos valores con estos nombres, no se toca (S2).

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 27`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Datos y comandos de las pruebas.** Todos los datos son inventados:
- producto «Producto Prueba» y empresa «Empresa Prueba»;
- personas «Ana Prueba» (`ana@prueba.test`) y «Beto Prueba» (`beto@prueba.test`);
- contraseñas `clave-prueba-1` y `clave-prueba-2`;
- tokens `tok-ok`, `tok-reset` y `tok-inv`;
- `hrefInicio = "/inicio-prueba"`, `correoSoporte = "soporte@prueba.test"`;
- líneas de acceso «Línea uno», «Línea dos», «Línea tres» y «Línea cuatro».

Las pruebas del paquete corren con `pnpm --filter @capabase/estructura test`, en `jsdom` y con Testing Library (Respuesta
INT-1 · P2). Las del núcleo corren con `pnpm --filter @capabase/core test`, en `MemoryStore` y sin red.

**Del cambio**

*Núcleo y SDK*
- **C1** · Dado `fetch` simulado que responde 200 `{"ok":true}` · Cuando se llama `api.verifyEmail("tok-ok")` y luego
  `api.resendVerification()` · Entonces:
  - la primera petición es `POST /api/auth/verify` con cuerpo `{"token":"tok-ok"}`;
  - la segunda es `POST /api/auth/verify/resend`;
  - las dos llevan `credentials: "same-origin"`;
  - cada promesa resuelve `{ ok: true }`.

  · **Verifica:** `capabase_core/test/client-acceso.test.ts` › «C1 · verificar y reenviar»
- **C2** · Dado `fetch` simulado que responde 200 · Cuando se llama `api.forgotPassword("ana@prueba.test")` y
  `api.resetPassword("tok-reset", "clave-prueba-1")` · Entonces:
  - las peticiones son `POST /api/auth/forgot` con `{"email":"ana@prueba.test"}` y `POST /api/auth/reset` con
    `{"token":"tok-reset","password":"clave-prueba-1"}`;
  - `forgotPassword` resuelve el `{ ok, mensaje }` que devolvió el servidor.

  · **Verifica:** `capabase_core/test/client-acceso.test.ts` › «C2 · pedir enlace y restablecer»
- **C3** · Dado `fetch` simulado · Cuando se llama `api.invitation("a/b+c")` y
  `api.acceptInvitation("a/b+c", { name: "Beto Prueba", password: "clave-prueba-2" })` · Entonces:
  - las peticiones son `GET /api/auth/invitation/a%2Fb%2Bc` y `POST /api/auth/invitation/a%2Fb%2Bc/accept` con
    `{"name":"Beto Prueba","password":"clave-prueba-2"}`;
  - cada una resuelve el JSON de su respuesta (`DatosInvitacion` y `Session`).

  · **Verifica:** `capabase_core/test/client-acceso.test.ts` › «C3 · leer y aceptar invitación»
- **C4** · Dado `fetch` simulado que responde 410 `{"error":"Este enlace venció o ya se usó. Pide un enlace nuevo."}` ·
  Cuando se llama `api.resetPassword("tok-reset", "clave-prueba-1")` · Entonces la promesa se rechaza con un `ApiError`
  de `status` 410 y `message` «Este enlace venció o ya se usó. Pide un enlace nuevo.»
  · **Verifica:** `capabase_core/test/client-acceso.test.ts` › «C4 · 410 llega como ApiError»
- **C5** · Dado el núcleo con los tres planes sembrados, sin sesión · Cuando se llama `GET /api/plans` · Entonces responde
  200 en los cuatro casos:
  - con `CAPABASE_DIAS_PRUEBA="7"`: `diasPrueba: 7` e `items` con los ids `["inicial","profesional","empresa"]`;
  - con `""`: `diasPrueba: 14`;
  - con `"abc"`: `diasPrueba: 14`;
  - con `"7"` y solo planes ocultos: el cuerpo es exactamente `{ "items": [], "diasPrueba": 7 }`.

  La suite `capabase_core/test/planes.test.ts` sigue en verde.
  · **Respuesta:** issue.md §Respuestas RF-36 · P2
  · **Verifica:** `capabase_core/test/planes-dias-prueba.test.ts` › «C5 · GET plans entrega los días de prueba» y
  `pnpm --filter @capabase/core test -- planes` sin fallos
- **C6** · Dado `fetch` simulado · Cuando se llama `api.trialDays()` · Entonces hace un solo `fetch` `GET /api/plans` con
  `credentials: "same-origin"` y resuelve, según la respuesta:
  - `{"items":[],"diasPrueba":14}` → `14`;
  - `{"items":[]}` → `0`;
  - `{"items":[],"diasPrueba":0}` → `0`;
  - `{"items":[],"diasPrueba":-3}` → `0`;
  - `{"items":[],"diasPrueba":"14"}` → `0`.

  Si la respuesta es 500 `{"error":"Algo no salió bien. Inténtalo de nuevo en unos segundos."}`, se rechaza con
  `ApiError` 500.
  · **Respuesta:** issue.md §Respuestas RF-36 · P2
  · **Verifica:** `capabase_core/test/client-acceso.test.ts` › «C6 · días de prueba desde GET plans»
- **C7** · Dado un pack con `branding: { productName: "Producto Prueba", jobNoun: {…}, lineasAcceso: ["Línea uno"],
  correoSoporte: "soporte@prueba.test" }` · Cuando se llama `GET /api/pack` sin sesión · Entonces `branding.lineasAcceso`
  es `["Línea uno"]` y `branding.correoSoporte` es `"soporte@prueba.test"`. Con un pack sin esos campos, `branding` no
  trae ninguna de las dos claves.
  · **Respuesta:** issue.md §Respuestas RF-36 · P3
  · **Verifica:** `capabase_core/test/planes-dias-prueba.test.ts` › «C7 · la marca lleva líneas de acceso y correo de soporte»

*Marco*
- **C8** · Dado `AccesoMarco` con `productName="Producto Prueba"`, `lineasAcceso` con las 4 líneas de ejemplo y
  `correoSoporte="soporte@prueba.test"` · Cuando se dibuja · Entonces:
  - muestra «Producto Prueba» y el título «Así funciona Producto Prueba»;
  - muestra «Línea uno», «Línea dos» y «Línea tres», y no muestra «Línea cuatro»;
  - tiene un enlace «Escríbenos» con `href="mailto:soporte@prueba.test"`.

  Dibujado sin `lineasAcceso` (o con `[]`) y sin `correoSoporte`, no aparece «Así funciona», ni «¿Necesitas ayuda?», ni
  ningún `href` que empiece con `mailto:`.
  · **Respuesta:** issue.md §Respuestas RF-36 · P3
  · **Verifica:** `capa_estructura_sass/src/acceso/componentes.test.tsx` › «C8 · marco con y sin panel ni pie»

*Entrar*
- **C9** · Dado `FormEntrar` con `productName="Producto Prueba"` · Cuando se envía con los campos vacíos, y después con
  el correo `ana@` y una contraseña · Entonces:
  - muestra el título «Entra a Producto Prueba»;
  - en el primer envío muestra «Escribe tu correo.» y «Escribe tu contraseña.»;
  - en el segundo muestra «Escribe un correo válido, por ejemplo nombre@empresa.cl.»;
  - `onEntrar` no se llama en ninguno de los dos envíos.

  · **Verifica:** `capa_estructura_sass/src/acceso/componentes.test.tsx` › «C9 · entrar valida antes de llamar»
- **C10** · Dado `PaginaEntrar` con `hrefInicio="/inicio-prueba"`, sin `volver`, y `api.login` que resuelve una `Session` ·
  Cuando la persona escribe `ana@prueba.test` y `clave-prueba-1` y hace clic en «Entrar» · Entonces:
  - `api.login` se llama una vez con `("ana@prueba.test", "clave-prueba-1")`;
  - `router.replace` se llama con `"/inicio-prueba"`;
  - en la misma pantalla, el enlace «¿Olvidaste tu contraseña?» tiene `href="/acceso/olvide"` y «Crear una cuenta» tiene
    `href="/crear-cuenta"`.

  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C10 · entrar lleva al inicio del nicho»
- **C11** · Dado `hrefInicio="/inicio-prueba"` · Cuando se llama `destinoTrasEntrar(volver, "/inicio-prueba")` · Entonces
  devuelve:
  - `"/configuracion/plan?pago=confirmando"` para `volver = "/configuracion/plan?pago=confirmando"`;
  - `"/bienvenida"` para `"/bienvenida"`;
  - `"/inicio-prueba"` para `undefined`, `""`, `"configuracion/plan"`, `"https://otro.test/x"`, `"//otro.test/x"`,
    `"/\\otro.test"` y `"javascript:alert(1)"`.

  Y dado `PaginaEntrar` con `volver="/configuracion/plan?pago=confirmando"` y `api.login` que resuelve, al entrar
  `router.replace` se llama con `"/configuracion/plan?pago=confirmando"`. Con `volver="https://otro.test/x"`, se llama con
  `"/inicio-prueba"`.
  · **Respuesta:** issue.md §Respuestas RF-35 · P1
  · **Verifica:** `capa_estructura_sass/src/acceso/rutas.test.tsx` › «C11 · destino tras entrar» y
  `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C11 · entrar vuelve a la ruta pedida»
- **C12** · Dado `PaginaEntrar` y `api.login` que rechaza con `ApiError(401, "El correo o la contraseña no coinciden")` (y,
  en un segundo caso, con `ApiError(429, "Demasiados intentos. Espera unos minutos y vuelve a intentar.")`) · Cuando hace
  clic en «Entrar» con datos válidos · Entonces:
  - un elemento `role="alert"` muestra ese mensaje literal;
  - `router.replace` no se llama;
  - el botón vuelve a decir «Entrar» y queda habilitado.

  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C12 · error de entrar tal como viene»

*Crear cuenta*
- **C13** · Dado `PaginaCrearCuenta` con `productName="Producto Prueba"` y `api.trialDays` que resuelve `0` · Cuando se
  dibuja · Entonces:
  - muestra «Crea tu cuenta en Producto Prueba»;
  - muestra los campos «Nombre de la empresa», «Tu nombre», «Correo» y «Contraseña», con la ayuda «Mínimo 8 caracteres»;
  - el enlace «Entrar» tiene `href="/entrar"`;
  - no muestra ninguna casilla (`role="checkbox"`), ni el texto «términos», ni el texto «política de privacidad».

  · **Respuesta:** issue.md §Respuestas RF-36 · P1
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C13 · crear cuenta con cuatro campos y sin casilla»
- **C14** · Dado `PaginaCrearCuenta` y `api.trialDays` en una promesa controlada · Cuando se monta y la promesa resuelve
  `14` · Entonces:
  - mientras está pendiente, no aparece el texto «días de prueba»;
  - al resolver se ve «Incluye 14 días de prueba con todas las funciones. No pedimos tarjeta.»;
  - `api.trialDays` se llamó una vez.

  Si resuelve `0`, o rechaza con `ApiError(0, "No hay conexión con el servidor. Revisa tu conexión e inténtalo de nuevo.")`,
  no aparece «días de prueba», no hay `role="alert"` y el botón «Crear cuenta» sigue habilitado.
  Dado `FormCrearCuenta` con `diasPrueba={14}`, se ve esa misma línea; con `diasPrueba={0}` o sin la prop, no se ve.
  · **Respuesta:** issue.md §Respuestas RF-36 · P2
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C14 · línea de días de prueba» y
  `capa_estructura_sass/src/acceso/componentes.test.tsx` › «C14 · línea de prueba solo con días»
- **C15** · Dado `FormCrearCuenta` · Cuando se envía vacío, y después con contraseña `1234567` · Entonces:
  - muestra «Escribe el nombre de tu empresa.», «Escribe tu nombre.», «Escribe tu correo.» y «La contraseña debe tener al
    menos 8 caracteres.»;
  - `onCrear` no se llama en ninguno de los dos envíos.

  · **Verifica:** `capa_estructura_sass/src/acceso/componentes.test.tsx` › «C15 · crear cuenta valida antes de llamar»
- **C16** · Dado `FormCrearCuenta` con los cuatro campos `" Empresa Prueba "`, `"Ana Prueba"`, `"ana@prueba.test"` y
  `"clave-prueba-1"` · Cuando hace clic en «Crear cuenta» · Entonces `onCrear` recibe exactamente
  `{ empresa: "Empresa Prueba", nombre: "Ana Prueba", email: "ana@prueba.test", password: "clave-prueba-1" }`: recortado y
  sin `aceptaTerminos`.
  · **Respuesta:** issue.md §Respuestas RF-36 · P1
  · **Verifica:** `capa_estructura_sass/src/acceso/componentes.test.tsx` › «C16 · crear cuenta entrega los datos»
- **C17** · Dado `PaginaCrearCuenta` con `hrefInicio="/inicio-prueba"` y `api.register` que resuelve · Cuando envía los
  datos de C16 · Entonces:
  - `api.register` se llama con
    `{ orgName: "Empresa Prueba", name: "Ana Prueba", email: "ana@prueba.test", password: "clave-prueba-1" }`;
  - `router.replace` se llama con `"/inicio-prueba"`.

  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C17 · crear cuenta abre la sesión y va al inicio»
- **C18** · Dado `PaginaCrearCuenta` y `api.register` que rechaza con `ApiError(409, "Ya existe una cuenta con ese correo")`
  (y, en otro caso, con `ApiError(403, "El registro está cerrado. Pide una invitación a tu administrador.")`) · Cuando envía
  datos válidos · Entonces `role="alert"` muestra ese mensaje literal y `router.replace` no se llama.
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C18 · error de crear cuenta tal como viene»

*Confirmar correo*
- **C19** · Dado `PaginaVerificar` con `token="tok-ok"` y `hrefInicio="/inicio-prueba"`, dibujada dentro de
  `<React.StrictMode>`, y `api.verifyEmail` que resuelve después de una promesa controlada · Cuando se monta · Entonces:
  - mientras la promesa está pendiente se ve «Confirmando tu correo…»;
  - al resolver se ve «Tu correo quedó confirmado» y un enlace «Ir al inicio» con `href="/inicio-prueba"`;
  - `api.verifyEmail` se llamó exactamente una vez, con `"tok-ok"`.

  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C19 · confirma el correo una sola vez»
- **C20** · Dado `PaginaVerificar` y `api.verifyEmail` que rechaza con `ApiError(410, "Este enlace venció o ya se usó. Pide
  un enlace nuevo.")` · Cuando se monta · Entonces se ve «Este enlace venció o ya se usó» y el botón «Enviar un enlace nuevo».
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C20 · enlace de confirmación vencido»
- **C21** · Dado el estado de C20 y `api.resendVerification` que resuelve · Cuando hace clic en «Enviar un enlace nuevo» ·
  Entonces:
  - mientras está en vuelo, el botón dice «Enviando…» y está deshabilitado;
  - al resolver se ve «Te enviamos un enlace nuevo. Revisa también la carpeta de spam.» y el botón dice «Enviar otro enlace»;
  - si `api.resendVerification` rechaza con `ApiError(401, "Tu sesión terminó. Vuelve a entrar.")`, `role="alert"` muestra
    ese mensaje literal.

  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C21 · pedir otro enlace de confirmación»
- **C22** · Dado `PaginaVerificar` y `api.verifyEmail` que rechaza con `ApiError(0, "No hay conexión con el servidor. Revisa
  tu conexión e inténtalo de nuevo.")` · Cuando se monta · Entonces `role="alert"` muestra ese mensaje literal, y no se ve
  «Tu correo quedó confirmado» ni «Este enlace venció o ya se usó».
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C22 · error que no es 410 no se disfraza de vencido»

*Olvidé mi contraseña*
- **C23** · Dado `PaginaOlvide` y `api.forgotPassword` que resuelve · Cuando envía vacío y después `ana@prueba.test` ·
  Entonces:
  - en el primer envío muestra «¿Olvidaste tu contraseña?» y «Escribe el correo de tu cuenta.», sin llamar al SDK;
  - en el segundo, `api.forgotPassword` se llama con `"ana@prueba.test"`;
  - después se ve «Revisa tu correo», «Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva.
    Revisa también la carpeta de spam.» y un enlace «Volver a entrar» con `href="/entrar"`.

  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C23 · pedir enlace responde siempre lo mismo»
- **C24** · Dado `PaginaOlvide` y `api.forgotPassword` que rechaza con `ApiError(0, "No hay conexión con el servidor.
  Revisa tu conexión e inténtalo de nuevo.")` · Cuando envía `ana@prueba.test` · Entonces `role="alert"` muestra ese
  mensaje literal, el formulario sigue visible y no se ve «Revisa tu correo».
  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C24 · error al pedir enlace»

*Crear contraseña nueva*
- **C25** · Dado `FormRestablecer` · Cuando envía vacío, y después con `clave-prueba-1` y la repetición `clave-prueba-9` ·
  Entonces:
  - muestra el título «Crea una contraseña nueva»;
  - en el primer envío muestra «La contraseña debe tener al menos 8 caracteres.» y «Repite la contraseña nueva.»;
  - en el segundo muestra «Las contraseñas no coinciden. Escríbelas de nuevo.»;
  - `onGuardar` no se llama.

  · **Verifica:** `capa_estructura_sass/src/acceso/componentes.test.tsx` › «C25 · restablecer valida antes de llamar»
- **C26** · Dado `PaginaRestablecer` con `token="tok-reset"` y `api.resetPassword` que resuelve · Cuando escribe
  `clave-prueba-1` dos veces y hace clic en «Guardar contraseña» · Entonces:
  - `api.resetPassword` se llama con `("tok-reset", "clave-prueba-1")`;
  - se ve «Tu contraseña cambió», «Cerramos tus demás sesiones.» y un enlace «Entrar» con `href="/entrar"`;
  - `router.replace` no se llama: restablecer no abre sesión (RF-07).

  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C26 · contraseña nueva guardada»
- **C27** · Dado `PaginaRestablecer` · Cuando guarda una contraseña válida · Entonces:
  - si `api.resetPassword` rechaza con `ApiError(410, "Este enlace venció o ya se usó. Pide un enlace nuevo.")`, se ve
    «Este enlace venció o ya se usó» y un enlace «Pedir un enlace nuevo» con `href="/acceso/olvide"`;
  - si rechaza con `ApiError(400, "La contraseña debe tener al menos 8 caracteres")`, el formulario sigue y `role="alert"`
    muestra ese mensaje literal.

  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C27 · enlace de restablecer vencido»

*Aceptar invitación*
- **C28** · Dado `PaginaInvitacion` con `token="tok-inv"` y `productName="Producto Prueba"`, y `api.invitation` que resuelve
  `{ empresa: "Empresa Prueba", invitador: "Ana Prueba", rol: "editor", email: "beto@prueba.test" }` después de una promesa
  controlada · Cuando se monta · Entonces:
  - mientras está pendiente, no hay botón «Aceptar invitación»;
  - al resolver se ve «Ana Prueba te invitó a Empresa Prueba», «Editor» y «Crea y revisa trabajos.»;
  - hay un campo «Correo» de solo lectura con `beto@prueba.test` y el texto «La invitación es para este correo.»;
  - `api.invitation` se llamó con `"tok-inv"`.

  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C28 · muestra la invitación»
- **C29** · Dado el estado final de C28, `hrefInicio="/inicio-prueba"` y `api.acceptInvitation` que resuelve · Cuando envía
  sin nombre, y después con `Beto Prueba` y `clave-prueba-2` · Entonces:
  - en el primer envío muestra «Escribe tu nombre.» sin llamar al SDK;
  - en el segundo, `api.acceptInvitation` se llama con `("tok-inv", { name: "Beto Prueba", password: "clave-prueba-2" })`;
  - `router.replace` se llama con `"/inicio-prueba"`.

  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C29 · aceptar la invitación abre la sesión»
- **C30** · Dado `PaginaInvitacion` y `api.invitation` que rechaza con `ApiError(410, "Esta invitación venció o fue anulada.
  Pide a quien te invitó que la envíe de nuevo.")` · Cuando se monta · Entonces:
  - se ve «Esta invitación venció o fue anulada» y «Pide a quien te invitó que la envíe de nuevo.», sin formulario;
  - con la invitación vigente, si `api.acceptInvitation` rechaza con `ApiError(410, …)`, la pantalla pasa a ese mismo estado;
  - si rechaza con `ApiError(409, "Ya existe una cuenta con ese correo")`, `role="alert"` muestra ese mensaje literal.

  · **Verifica:** `capa_estructura_sass/src/acceso/paginas.test.tsx` › «C30 · invitación vencida o correo con cuenta»

*Regla D (progreso de cada acción)*
- **C31** · Dado cada formulario con su acción como una promesa pendiente · Cuando se envía con datos válidos · Entonces el
  botón queda deshabilitado, con `aria-busy`, y dice su gerundio:

  | Formulario | Botón | En vuelo |
  |---|---|---|
  | `FormEntrar` | «Entrar» | «Entrando…» |
  | `FormCrearCuenta` | «Crear cuenta» | «Creando cuenta…» |
  | `FormOlvide` | «Enviar enlace» | «Enviando…» |
  | `FormRestablecer` | «Guardar contraseña» | «Guardando…» |
  | `TarjetaInvitacion` | «Aceptar invitación» | «Aceptando…» |

  Al rechazarse la promesa con `new Error("Fallo de prueba")`, el botón vuelve a su texto original y queda habilitado, y
  `role="alert"` muestra «Fallo de prueba».
  · **Verifica:** `capa_estructura_sass/src/acceso/componentes.test.tsx` › «C31 · botón en vuelo y vuelta atrás»

*Módulos de ruta del paquete*
- **C32** · Dado el `default` de `capa_estructura_sass/src/rutas/acceso.tsx`, `notFound` de `next/navigation` simulado para
  que lance, y los valores `{ productName: "Producto Prueba", hrefInicio: "/inicio-prueba" }` · Cuando se llama y se espera
  su resultado con `params = Promise.resolve({ ruta })` y `searchParams = Promise.resolve({ t: "tok-ok" })` · Entonces:
  - `ruta = ["verificar"]` devuelve un elemento cuyo `type` es `PaginaVerificar`, con `props.token === "tok-ok"`,
    `props.productName === "Producto Prueba"` y `props.hrefInicio === "/inicio-prueba"`;
  - `["olvide"]` devuelve `PaginaOlvide`;
  - `["restablecer"]` devuelve `PaginaRestablecer` con `token` `"tok-ok"`;
  - `["invitacion"]` devuelve `PaginaInvitacion` con `token` `"tok-ok"`;
  - con `searchParams` vacío, `["verificar"]` devuelve `token` `""`;
  - `["otra"]` y `["verificar", "x"]` llaman a `notFound` (la promesa se rechaza con lo que lanza el simulado).

  · **Respuesta:** issue.md §Respuestas INT-1 · P1
  · **Verifica:** `capa_estructura_sass/src/acceso/rutas.test.tsx` › «C32 · /acceso/* elige su pantalla»
- **C33** · Dado el `default` de `capa_estructura_sass/src/rutas/entrar.tsx` · Cuando se llama con los valores de C32,
  `lineasAcceso: ["Línea uno"]`, `correoSoporte: "soporte@prueba.test"` y un `searchParams` · Entonces:
  - con `searchParams = Promise.resolve({ volver: "/bienvenida" })`, devuelve un elemento `PaginaEntrar` con
    `props.volver === "/bienvenida"` y esos cuatro valores del nicho;
  - con `{ volver: ["/a", "/b"] }`, devuelve `props.volver === undefined`.

  Y el `default` de `src/rutas/crear-cuenta.tsx` devuelve un elemento `PaginaCrearCuenta` con los mismos valores del nicho.
  · **Respuesta:** issue.md §Respuestas RF-35 · P1 e INT-1 · P1
  · **Verifica:** `capa_estructura_sass/src/acceso/rutas.test.tsx` › «C33 · entrar y crear cuenta reciben los valores del nicho»

*Páginas de los nichos (grep: no hay pantalla que probar con vitest; el build del gate compila los tipos)*
- **C34** · Dado el repo con el cambio · Cuando se corren estos cuatro comandos · Entonces ninguno imprime nada, ni en la
  salida ni como error. Así los 6 archivos existen, importan de `rutas/*` y pasan la marca y el inicio de su nicho.
  - `grep -L "@capabase/estructura/rutas/" capausuario_nicho_generico/app/entrar/page.tsx capausuario_nicho_generico/app/crear-cuenta/page.tsx 'capausuario_nicho_generico/app/acceso/[...ruta]/page.tsx' capausuario_nicho_juridico/app/entrar/page.tsx capausuario_nicho_juridico/app/crear-cuenta/page.tsx 'capausuario_nicho_juridico/app/acceso/[...ruta]/page.tsx'`
  - el mismo comando con el patrón `"lineasAcceso"` en lugar de `"@capabase/estructura/rutas/"`, y otra vez con `"correoSoporte"`
  - `grep -L '"/dashboard"' capausuario_nicho_generico/app/entrar/page.tsx capausuario_nicho_generico/app/crear-cuenta/page.tsx 'capausuario_nicho_generico/app/acceso/[...ruta]/page.tsx'`
  - `grep -L '"/inicio"' capausuario_nicho_juridico/app/entrar/page.tsx capausuario_nicho_juridico/app/crear-cuenta/page.tsx 'capausuario_nicho_juridico/app/acceso/[...ruta]/page.tsx'`

  · **Respuesta:** issue.md §Respuestas INT-1 · P1 y RF-36 · P3
  · **Verifica:** los comandos, todos con salida vacía

*Reglas del paquete (grep sobre el código nuevo)*
- **C35** · Dado el repo con el cambio · Cuando se corren estos dos comandos · Entonces ninguno imprime nada:
  - `grep -rnE "¡|\bIA\b|OpenAI|Anthropic|Claude|GPT|Gemini|lib/mock|setTimeout|localStorage|sessionStorage" capa_estructura_sass/src/acceso capa_estructura_sass/src/comun`
  - `grep -rniE "notar|escritura|abogad|jur[ií]dic|compraventa|inmobiliari|m[ée]dic|paciente" capa_estructura_sass/src/acceso capa_estructura_sass/src/comun`

  Esto cubre RN-06, ADR-045, «sin lo simulado» de RF-34, y que el token del enlace no se guarda en el navegador.
  · **Verifica:** los dos comandos, salida vacía. Sobre `capa_estructura_sass/v0/acceso/components` hoy también dan vacío.
- **C36** · Dado el repo con el cambio · Cuando se corre
  `grep -rnE "(^|[^-])w-\[[0-9]{3,}px\]|min-w-\[[0-9]{3,}px\]" capa_estructura_sass/src/acceso capa_estructura_sass/src/comun`
  · Entonces no imprime nada: ningún ancho fijo de 100 px o más que desborde a 375 px (`max-w-[420px]` sí está permitido)
  · **Verifica:** el comando, salida vacía. La vista a 375 px la miran además el revisor de UI y las capturas del PR.
- **C37** · Dado el repo con el cambio · Cuando se corre
  `grep -rnE "(white|black|(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3})\b|#[0-9a-fA-F]{3,8}\b|(oklch|rgba?|hsla?)\(|-(secondary|popover|accent)(-foreground)?\b|(destructive|warning|success)-foreground" capa_estructura_sass/src/acceso capa_estructura_sass/src/comun`
  · Entonces no imprime nada: ningún color fijo, ni tono de la paleta de Tailwind, ni variable que falta en algún nicho.
  Texto sobre `--primary`: `text-primary-foreground`; texto sobre `--destructive`: `text-background`.
  · **Respuesta:** issue.md §Respuestas RF-34 · P1
  · **Verifica:** el comando, salida vacía. Sobre `capa_estructura_sass/v0/acceso/components` hoy también da vacío; sobre
  `v0/acceso/app/globals.css` marca sus colores, prueba de que el patrón detecta.

## 6. Riesgos y supuestos
- **Riesgo de datos:** sin escrituras nuevas.
  - `GET plans` sigue siendo una lectura.
  - El paquete llama a endpoints que ya existen y que sí escriben: crear empresa y persona, gastar un token, cambiar la
    contraseña, crear la persona invitada.
  - Los tests simulan `fetch` y el SDK, o usan `MemoryStore`; ninguno toca una base real ni envía correos. Sin orquestador.
- **Riesgo de seguridad:**
  - `volver` es una redirección abierta en potencia. Solo se aceptan rutas que empiezan con una sola `/` (C11, S6).
  - El token llega en la URL (`?t=`). No se guarda en `localStorage` ni en `sessionStorage` (C35), no se escribe en
    `console` ni en avisos a Sentry, y no se agrega a enlaces salientes.
  - Las contraseñas solo viajan al SDK.
  - `GET plans` pública ahora entrega `diasPrueba`: es un dato de producto que crear cuenta muestra (RN-07), no un secreto.
    No entrega el valor crudo de la variable, sino el número ya validado.
  - Para el revisor de seguridad: ninguna ruta nueva del handler; `GET plans` sigue sin sesión (`rutas.ts:35`); nada de
    `.data/`, `.env*` ni `idea_base/`.
- **Nivel esperado de este bloque: alto.**
  - Lo suben `capabase_core/src/api/handler.ts` y `capabase_core/src/plataforma/suscripciones.ts`
    (`riesgo.reglas_proyecto` de `factory.config.json` y skill `reglas-proyecto`: `src/api/**` afecta a todos los nichos).
  - Además el código pasa de las 400 líneas de `frenos.limite_lineas_riesgo` (medio).
  - La tanda completa ya sale alta por el bloque 1 (`next.config.ts`, `middleware.ts`, `package.json`, `pnpm-lock.yaml`).
  - Tocar `src/auth/**`, `src/cuentas/**`, `src/engine/**`, un `middleware.ts` o un `package.json` sería hallazgo de
    alcance.
- **S1** · Lo que este bloque supone que dejó el bloque 1. Si falta algo, se anota como pendiente del bloque 1 y no se
  agregan dependencias aquí.
  - El paquete con `src/ui/`: botón con variantes `default`/`outline`/`ghost` y `asChild`, campo y etiqueta.
  - `pnpm --filter @capabase/estructura test` corriendo `*.test.tsx` con `jsdom` y Testing Library (Respuesta INT-1 · P2,
    que reemplaza RF-34 · S3).
  - `src/rutas/{entrar,crear-cuenta,acceso}.tsx` con `notFound()`, y las seis páginas de acceso de los nichos
    (`01-spec-RF-35.md` §4).
- **S2** · Si el bloque 1 ya hizo que una página del nicho pase los valores de §3 con esos nombres, esa página no se toca.
  Si no, este bloque la completa sin cambiar la ruta del archivo. Fuente: Respuesta INT-1 · P1 y `01-spec-RF-35.md` S2.
- **S3** · `productName`, `lineasAcceso` y `correoSoporte` los pasa cada nicho desde `pack.branding`
  (`capausuario_nicho_*/lib/pack.ts`), como la portada actual (`capausuario_nicho_generico/app/page.tsx:14`). El contenedor
  no pide `api.pack()`. El inicio es `/dashboard` en el genérico e `/inicio` en el jurídico, medido en el código (§2), el
  mismo que `01-spec-INT-1.md` usa para la bienvenida.
- **S4** · Un error que no es 410 al confirmar el correo se muestra tal cual en vez del aviso de vencido (diseño §13.1,
  «errores del núcleo tal como vienen»). Así no se manda a pedir otro enlace cuando el enlace sí servía.
- **S5** · Los días de prueba se leen con un método propio, `api.trialDays()`, y no con `api.plans()`. Así no choca con el
  contrato de las specs hermanas, donde `api.plans()` resuelve el arreglo `items` (`01-spec-RF-39.md` C1,
  `01-spec-RF-42.md` C1). RF-42 puede reutilizar `trialDays()` para su propia línea de prueba (Respuesta RF-42 · P2).
  Es una decisión técnica, no de producto.
- **S6** · «Solo rutas relativas del mismo sitio» (Respuesta RF-35 · P1) se lee como: empieza con `/` y el segundo carácter
  no es `/` ni `\`. Los navegadores tratan `//host` y `/\host` como otro sitio.
- **S7** · «Hasta 3 textos» (Respuesta RF-36 · P3) se lee como: el marco dibuja como máximo las 3 primeras líneas. El tipo
  `string[]` no fija el largo.

## 7. Preguntas abiertas
- P1 · Con `CAPABASE_DIAS_PRUEBA=1`, el texto literal de la respuesta queda «Incluye 1 días de prueba…». ¿Va en singular
  («1 día»)? · **Bloquea:** no (por omisión son 14; la spec usa el texto literal de la respuesta) · **Se resuelve con:**
  `issue.md` §Respuestas RF-36 · P2 y RN-06; respuesta de smorales-ia.

## 8. Fuera de la Spec
- Actualizar `capabase_core/docs/CONTRATO-UI.md` y `capabase_core/README.md` con las rutas de acceso, `diasPrueba` en
  `GET plans` y los campos nuevos de `branding`. Lo pide el diseño §14, no la Spec.
- Las demos de v0 (`app/demo/acceso/**`), sus avisos emergentes y la marca de demostración de `lib/mock.ts`.
