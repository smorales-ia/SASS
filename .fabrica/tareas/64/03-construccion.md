# Construcción · tarea 64 · bloque 3/7 «ingreso con Google y segundo factor» · vuelta 1
Estado: LISTA

## Archivos
Todas las rutas están en §4 de RF-50 o de RF-51, salvo `capabase_core/test/solo-lectura.test.ts` (ver «Desvíos»).

| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| capabase_core/src/auth/segundo-factor.ts | A | `SegundoFactor`: inscribir (pendiente cifrado con llave propia), confirmar, `pasoAlEntrar` (la decisión única del paso, S9), `segundoPaso` (challenge firmado de 5 min con huella del estado: se gasta con cualquier ingreso), desactivar (409 con la exigencia), códigos nuevos, quitar; `borrarSegundoFactor` (la única forma de quitar, la usa también RF-50 · P6) y `avisarSegundoFactor`. Fallos del código en `intentos` con correo + IP |
| capabase_core/src/auth/google.ts | A | `POR_CONFIRMAR_GOOGLE` (S3), `configGoogle` (variables leídas en cada petición), inicio con `state`/`nonce`/PKCE S256, `volverSeguro` (S7), canje con `fetch` POST de formulario + `AbortSignal.timeout`, `leerTokenId` (emisor, audiencia, `exp`, `nonce`, y al final `email_verified` → motivo `correo`), `CookiesGoogle` (inicio y alta pendiente firmadas, 10 min) |
| capabase_core/src/plataforma/totp.ts | M | exporta `nuevosCodigosRespaldo(cantidad)` y `hashCodigoRespaldo` (mismas piezas de RF-14) |
| capabase_core/src/plataforma/operadores.ts | M | usa esas dos piezas: mismo formato, mismo hash, 8 códigos; sin cambio de comportamiento |
| capabase_core/src/index.ts | M | `ingresoGoogleActivo(env)` pura |
| capabase_core/src/types.ts | M | `User.googleSub` y campos del factor; `PublicUser` los omite y suma `segundoFactor?: boolean`; `OrgSettings.exigirSegundoFactor?`; `PasoSegundoFactor` |
| capabase_core/src/api/rutas.ts | M | 4 públicas (`POST auth/login/totp`, `GET auth/google`, `GET auth/google/vuelta`, `POST auth/google/cuenta`) y 5 con sesión (`auth/totp/*`, `DELETE team/:id/totp`) |
| capabase_core/src/api/handler.ts | M | `auth/login` responde el paso sin cookie; `auth/login/totp`; las 3 de Google (404 sin las variables, 302 al inicio, 303 en la vuelta, cookies con `Path=/api/auth/google`, `conCookies` para varias `Set-Cookie`); `exigirMismoOrigen` y cuerpo acotado (`bodyAcotado`, 16 KB) en las dos públicas que escriben (RO-118, RO-110); las 5 con sesión |
| capabase_core/src/engine/capabase.ts | M | `entrar` (puede devolver el paso) y `login` compatible (la usan las pruebas viejas); `abrirSesion`; `loginTotp`; `totpSetup/Enable/Disable/BackupCodes`; `removeMemberTotp` (rol → sí mismo → 404); `entrarConGoogle` (S5, P6, S6) y `crearCuentaConGoogle`; `publicUser` sin datos privados; `createAccount` con `googleSub`; `exigirSegundoFactor` como booleano y su rótulo (S7) |
| capabase_core/src/cuentas/invitaciones.ts | M | `aceptarConGoogle`: mismo correo → crea y entra; otro correo u otra invitación vencida/anulada → sin cambios |
| capabase_core/src/client.ts | M | `login` con el paso; `loginTotp`, `googleSignup`, `totpSetup/Enable/Disable/BackupCodes`, `removeMemberTotp` |
| capabase_core/src/avisos/textos.ts · catalogo.ts | M | los 3 avisos de C16: usuario, solo correo, no apagables |
| capabase_core/README.md | M | variables `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, URI de vuelta y rutas nuevas |
| capabase_core/docs/PRIVACIDAD.md | M | fila «Personas» (secreto cifrado, huellas, `sub` de Google) y las 3 acciones de bitácora |
| capabase_core/test/solo-lectura.test.ts | M | **fuera de §4** (desvío): `DELETE team/:id/totp` a `EXCEPTUADAS` |
| capa_estructura_sass/src/acceso/boton-google.tsx | A | `BotonGoogle` (enlace con primitivas) y `hrefInicioGoogle(env, consulta)` para las rutas del servidor |
| capa_estructura_sass/src/acceso/form-empresa-google.tsx | A | nombre de la empresa con los textos de Crear cuenta; `useAccion` con `mantenerTrasExito` |
| capa_estructura_sass/src/acceso/form-segundo-factor.tsx | A | `PasoCodigo`, `InscribirFactor` (QR + clave en grupos + primer código) y `CodigosRespaldo`, con `CodigoQr` y `BotonCopiar` del operador |
| capa_estructura_sass/src/acceso/form-entrar.tsx · form-crear-cuenta.tsx | M | prop `hrefGoogle`; Entrar además `errorInicial` en la zona de error del formulario |
| capa_estructura_sass/src/acceso/tarjeta-invitacion.tsx | M | props `hrefGoogle` y `errorGoogle` |
| capa_estructura_sass/src/acceso/paginas.tsx | M | `PaginaEntrar` (error de Google, botón, paso del código, inscripción y códigos), `PaginaGoogle`, `PaginaCrearCuenta`/`PaginaInvitacion` con Google |
| capa_estructura_sass/src/acceso/index.ts | M | exporta lo nuevo |
| capa_estructura_sass/src/rutas/entrar.tsx · crear-cuenta.tsx · acceso.tsx | M | interruptor leído en el servidor, `error`, tramo `google` |
| capa_estructura_sass/src/componentes/configuracion/seccion-segundo-factor.tsx | A | tarjeta «Segundo factor» (estado, activar, desactivar, generar, interruptor para admin) |
| capa_estructura_sass/src/componentes/configuracion/index.ts | M | exporta la tarjeta |
| capa_estructura_sass/src/contenedores/configuracion/pagina-seguridad.tsx | M | monta la tarjeta con el SDK |
| capa_estructura_sass/src/componentes/configuracion/seccion-equipo.tsx | M | «Quitar segundo factor» en el menú de un miembro con factor, con confirmación (ADR-010) |
| capa_estructura_sass/src/contenedores/configuracion/pagina-equipo.tsx | M | `segundoFactor` del miembro y `api.removeMemberTotp` |

## Criterios → test que lo cubre
Medido en esta vuelta, desde la raíz:
- `(cd capabase_core && TZ=UTC pnpm exec vitest run test/google.test.ts test/segundo-factor.test.ts test/aislamiento.test.ts test/integracion-cobro.test.ts test/integracion-cuentas.test.ts test/avisos-catalogo.test.ts test/avisos-textos.test.ts test/avisos-preferencias.test.ts test/client-acceso.test.ts)` → 9 archivos, 127 pasados.
- `(cd capa_estructura_sass && pnpm exec vitest run src/acceso src/contenedores/configuracion src/componentes)` → 12 archivos, 100 pasados.
- Suites completas: `capabase_core` 72 archivos / 895 pasados; `capa_estructura_sass` 40 / 228; `capausuario_nicho_juridico` 8 / 18.
- `pnpm typecheck` → los 4 paquetes en 0 · `pnpm lint` en 0 · `pnpm brain:check` → «ERRORES (0)» · `node scripts/fabrica/base-vigente.mjs revisar --spec .fabrica/tareas/64/01-spec.md` → «SIN PLANTILLAS», sale 0.

- RF-50 · C1 a C18 y C25 → `capabase_core/test/google.test.ts` › cada caso por su nombre (verdes); C25 además `grep -c GOOGLE_CLIENT_SECRET capabase_core/README.md` ≥ 1
- RF-50 · C19 a C24 → `capa_estructura_sass/src/acceso/google.test.tsx` › C19 … C24 (verdes)
- RF-50 · C26 → `test/aislamiento.test.ts` › «C1 · RUTAS contiene las rutas de hoy…» (verde)
- RF-50 · C27 y RF-51 · C24 → `test/integracion-cobro.test.ts` › «C8 · RUTAS final…» y `test/integracion-cuentas.test.ts` › «C10 · RUTAS trae…» (verdes; las listas traen las 4 públicas nuevas)
- RF-51 · C1 a C15 y C17 a C22 → `capabase_core/test/segundo-factor.test.ts` › cada caso (verdes)
- RF-51 · C16 → `test/avisos-textos.test.ts` › «C16 · textos del segundo factor» (verde; catálogo y preferencias en verde con 22/19/13)
- RF-51 · C23 → `test/aislamiento.test.ts` › «C23 · rutas del segundo factor en la matriz» (verde; C4–C8 de la matriz en verde con los 5 casos)
- RF-51 · C25 → `test/client-acceso.test.ts` › «C25 · SDK del segundo factor»
- RF-51 · C26 a C28 → `capa_estructura_sass/src/acceso/paginas.test.tsx` › C26, C27, C28
- RF-51 · C29 a C33 → `src/contenedores/configuracion/pagina-seguridad.test.tsx` › C29 … C33
- RF-51 · C34 → `src/contenedores/configuracion/pagina-equipo.test.tsx` › C34

## Pendientes del aprobador (vuelta 2 o 3)
- No aplica (vuelta 1).

## Desvíos
- **`capabase_core/test/solo-lectura.test.ts` (fuera de §4, CE1):** su «C1 · cuenta suspendida…» arma la lista desde `RUTAS`
  (grupo `team`, no GET, menos `EXCEPTUADAS`) y exige que cada ruta tenga fila en su tabla: la ruta nueva
  `DELETE team/:id/totp` la ponía en rojo sin importar el comportamiento. La spec (S5) la deja disponible con la cuenta
  suspendida, igual que `DELETE team/:id`, así que la sumé a `EXCEPTUADAS` (una línea con su comentario). Es el caso de
  RO-99 que §4 no listó. Si el director prefiere no llevarlo, la alternativa es que el probador lo ajuste en la vuelta 2.
- `app.login` del motor se conserva con su tipo (la usan ~10 pruebas viejas fuera de §4); el nuevo `app.entrar` devuelve el
  paso y es el que usa `POST auth/login`. `app.login` con el paso pendiente responde 401 «Tu sesión terminó. Vuelve a
  entrar.» sin abrir nada (solo uso programático).
- Textos que la spec no fija y que escribí con piezas existentes: descripción del diálogo de Equipo «Se borrarán su app de
  autenticación vinculada y sus códigos de respaldo. Le avisaremos por correo.»; encabezados al entrar «Configura tu app
  de autenticación» (leyenda del alta del operador) con la descripción «Tu empresa exige el segundo factor.» (literal del
  409) y «Tus códigos de respaldo» (del alta del operador); descripción del paso del código adaptada de la entrada del
  operador. Los rótulos del pedido (S6, S8) van tal cual.
- `POST auth/login/totp` y `POST auth/google/cuenta` exigen el mismo origen y acotan el cuerpo a 16 KB (RO-118, RO-110);
  un cuerpo mayor responde 400 con el genérico del SDK. La spec no lo pide; las pruebas no mandan `Origin`.
- Las cookies de Google se llaman `<cookie de sesión>_google` y `<cookie de sesión>_google_alta`, con `Path=/api/auth/google`.

## Riesgos para el resto de la tanda (para INT-1 y el director)
- Como dice §3 NO y §6 de RF-50: hasta INT-1, la vuelta de Google de quien tiene el factor activo (o exigido) y el correo
  confirmado **abre la sesión sin el código**. `entrarConGoogle` ya pasa por `abrirSesion`; INT-1 debe llamar antes a
  `segundoFactor.pasoAlEntrar` (la decisión única). Si INT-1 queda parcial, el PR no debe llegar a `dev`.
- `POST auth/google/cuenta` no cuenta en el límite por IP de crear cuenta (RF-47, lo une INT-1 · C6).
- Nota fuera de alcance (FA-128): `capa_estructura_sass/src/componentes/configuracion/etiquetas-avisos.ts` no está en §4:
  los 3 avisos nuevos salen en Preferencias con el rótulo derivado (lo observó el probador). `capabase_core/docs/CONTRATO-UI.md`
  no nombra los métodos nuevos del SDK.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno de los del candado.
