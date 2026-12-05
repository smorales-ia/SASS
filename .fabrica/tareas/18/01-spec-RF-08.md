# Spec · tarea 18 · RF-08 Invitaciones por enlace (bloque 4 · verificación, recuperación e invitaciones)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-08`)

## 1. Objetivo
Invitar a una persona deja de crear su usuario con una contraseña temporal: el admin crea una invitación de 7 días, el
núcleo envía el enlace por correo y la persona invitada lo abre, ve empresa, quién invita, rol y correo, y al aceptar
crea su usuario verificado con su propia contraseña. El admin ve, reenvía y anula invitaciones pendientes, y
«restablecer acceso» pasa a enviar un enlace. Núcleo (motor, API y pruebas) y lo mínimo de la pantalla de equipo de
cada nicho para que no se rompa.

## 2. Contexto (fuentes)
- Spec §1.3 · **RF-08** (fila del mapa: línea 58, 1 línea; sin ⚠).
- Spec §1.1 · **RN-08** (un correo pertenece a una sola cuenta por SaaS) · **RN-01** (dato de otra empresa: 404 como si
  no existiera) · **RN-06** (textos fijos, sobrios, sin signos de exclamación).
- Spec §1.3 · **RF-09** (tokens de un solo uso, 410 vencido o usado, enlaces con `CAPABASE_APP_URL`) · **RF-06** («las
  personas que aceptan una invitación quedan verificadas»; sin verificar no se puede invitar) · **RF-07** (recuperación:
  token de 1 h y `POST auth/reset`) · **RF-04** (sesión en servidor: aceptar abre una sesión). RF-06, RF-07 y RF-09 son
  del mismo bloque 4; RF-04 del bloque 2.
- Spec §1.7 · **RF-30** tabla «Textos de avisos», filas `invitacion` y `recuperar_contrasena` · **RF-25** (`avisos.emitir`)
  · **RF-26** (`Correo.enviar`, inyectable por `CapabaseConfig.correo`). Bloque 3.
- Specs hermanas que dejan algo a esta: `01-spec-RF-30.md` §3 NO («emitir `invitacion` (RF-08): → #18 bloque 4») y
  `01-spec-RF-04.md` §3 NO (`POST team/:id/reset-link` reemplaza a `team/:id/reset-password`, RF-08). Ambos están en el SÍ.
- `01-spec-RF-03.md` (bloque 1): `RUTAS` en `capabase_core/src/api/rutas.ts`, casos de la matriz en
  `capabase_core/test/aislamiento/casos-*.ts`, completitud (C4) y lista fija de rutas públicas y con sesión (C1). Ver P1.
- Diseño de apoyo (el issue lo da como supuesto; si choca, manda la Spec): `capa_estructura_sass/01-diseno-construccion.md`
  §2 (`cuentas/` lleva las invitaciones), §3 (colección global `tokens`, tipo `invitacion`), §6 (enlaces
  `…/acceso/invitacion?t=…` y `…/acceso/restablecer?t=…`; tabla «Invitar», «Aceptar invitación», «Restablecer el acceso
  de un miembro»), §14 (rutas).
- `capa_estructura_sass/04-prompts-v0.md` línea 74 (`Invitacion { id, email, rol, enviada, vence }`) y línea 81
  (`DatosInvitacion { empresa, invitador, rol, email }`): lo que consumirán las pantallas de la tanda C.
- `capa_estructura_sass/02-plan-construccion-tandas.md` §4 «Tanda A», líneas 88–90: la pantalla de equipo muestra
  «Invitación enviada» en vez de la contraseña.
- ADR-002 (todo en el núcleo) · ADR-034 (capa estructural propia) · ADR-010 (nada se envía sin una persona: aquí el
  correo lo dispara el admin) · RO-26 · RO-86.
- Skill `reglas-proyecto`: `src/engine/**`, `src/auth/**`, `src/api/**` son riesgo alto; la prueba del núcleo va en
  `capabase_core/test/` (gana sobre los tests co-ubicados de la skill `spec-factory`; se reporta).
- Issue #18, Notas: «de las pantallas actuales, solo lo mínimo para que la invitación sin contraseña temporal no rompa la
  pantalla de equipo de cada nicho» · «capabase.ts delega … y no crece» · «Sin dependencias nuevas».
- Pedido: sin adjuntos. Respuestas: el issue trae la sección vacía.

## 3. Alcance
**SÍ**
- `POST team { email, name?, role }` (solo admin) crea una invitación que vence a los 7 días, envía el enlace por correo
  y responde 201 con la invitación; no crea usuario ni devuelve contraseña temporal. Deja en la bitácora «persona
  invitada» con `<correo> (<rol>)`, como hoy.
- El correo es el evento `invitacion` de RF-30 (asunto y cuerpo de su fila), emitido por `avisos.emitir`, con el enlace
  `<CAPABASE_APP_URL>/acceso/invitacion?t=<token>`.
- El token de la invitación en claro no queda guardado en ningún registro del store (RF-09 «se guarda solo su SHA-256»).
- `POST team` con un correo que ya tiene cuenta en esta base (de cualquier empresa) responde 409 «Ya existe una cuenta
  con ese correo» sin crear invitación ni enviar correo (RN-08). Correo inválido y rol inválido: los 400 de hoy.
- `GET team` responde `{ miembros, invitaciones }`: los miembros como hoy y las invitaciones pendientes (no aceptadas,
  no anuladas, no vencidas) de la empresa.
- `POST team/invitations/:id/resend` (solo admin): envía un enlace nuevo y la invitación vence 7 días después del reenvío.
- `DELETE team/invitations/:id` (solo admin): anula la invitación; su enlace deja de valer (410).
- `GET auth/invitation/:token` (sin sesión) responde `{ empresa, invitador, rol, email }`.
- `POST auth/invitation/:token/accept { name, password }` (sin sesión) crea el usuario en la empresa y con el rol de la
  invitación, con el correo verificado, abre su sesión (cookie, registro en `sesiones`) y consume el token: un segundo
  uso, un enlace vencido o anulado responden 410 sin crear usuario. Contraseña de menos de 8 caracteres: 400 y el token
  sigue sirviendo. Si el correo ya tiene cuenta al aceptar: 409 «Ya existe una cuenta con ese correo» (RN-08).
- `POST team/:id/reset-link` (solo admin) reemplaza a `POST team/:id/reset-password`: envía al miembro el correo
  `recuperar_contrasena` de RF-30 con `<CAPABASE_APP_URL>/acceso/restablecer?t=<token>`, no cambia su contraseña y deja
  «acceso restablecido» en la bitácora, como hoy. `POST team/:id/reset-password` deja de existir (404).
- Rol distinto de admin en las cuatro rutas de admin: 403 «Tu rol no permite esta acción». Invitación o miembro de otra
  empresa: 404 y nada cambia (RN-01).
- La lógica vive en `capabase_core/src/cuentas/invitaciones.ts`; `capabase.ts` y `handler.ts` delegan.
- `RUTAS` (bloque 1) gana las 5 rutas nuevas y pierde `POST team/:id/reset-password`; sus casos de aislamiento van en un
  archivo nuevo `casos-invitaciones.ts`.
- SDK (`capabase_core/src/client.ts`): `team` con la forma nueva, `invite` sin contraseña temporal y `resetMemberPassword`
  reemplazado por un método que llama a `reset-link` (lo usan las dos pantallas de equipo).
- Pantalla de equipo de cada nicho, solo lo mínimo: lee `miembros` de la respuesta nueva; tras invitar cierra el diálogo
  y muestra «Invitación enviada» (sin contraseña); «restablecer» llama al método nuevo y avisa que se envió el enlace; los
  textos que hablan de contraseña temporal se reemplazan (S11) y los diálogos de contraseña temporal se quitan.
- Las pruebas existentes que entraban con la contraseña temporal (`core.test.ts`, `privacidad.test.ts`) pasan a entrar
  con una invitación aceptada, con las mismas aserciones.
- `capabase_core/docs/CONTRATO-UI.md`: la fila de equipo (línea 65) deja de nombrar `reset-password` y `temporaryPassword`.

**NO**
- El módulo de tokens (32 bytes, base64url, solo el SHA-256, consumo atómico, texto del 410) (→ #18 RF-09 · Spec §1.3,
  mismo bloque 4). Aquí se usa.
- El 403 «Confirma tu correo para continuar» al invitar sin correo verificado (→ #18 RF-06 · Spec §1.3, mismo bloque 4).
  Aquí las pruebas parten de un admin verificado.
- `POST auth/reset`, que consume el enlace de `reset-link` y cierra las sesiones (→ #18 RF-07 · Spec §1.3, mismo bloque 4).
- El 402 `limite_miembros` contando invitaciones pendientes (→ #18 RF-12 · Spec §1.4, bloque 5) y el 402
  `cuenta_suspendida` en mutaciones de equipo (→ #18 RF-13 · Spec §1.4, bloque 5).
- Texto, catálogo y registro de los avisos (→ #18 RF-25, RF-29, RF-30 · Spec §1.7, bloque 3): aquí solo se emiten.
- Pantalla de aceptar invitación y de invitación vencida (Spec §1.9 RF-36) y sección Equipo con invitaciones pendientes,
  reenviar, anular y contador (Spec §1.9 RF-38): tanda C sin número (recepción «Pedidos hermanos»).
- Métodos del SDK para `resend`, `DELETE team/invitations/:id`, `GET auth/invitation/:token` y `accept` (ver §8).
- Cambiar otros textos de las pantallas de equipo (títulos, botones, estados vacíos, quitar persona, cambiar rol).
- Revocar sesiones al quitar a alguien (RF-04, bloque 2), `PATCH team/:id` y `DELETE team/:id`: quedan como están.
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts`; dependencias nuevas; refactor de otras funciones de `capabase.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/cuentas/invitaciones.ts` | crear | invitar, listar pendientes, reenviar, anular, datos por token, aceptar, enlace de restablecimiento; emite `invitacion` y `recuperar_contrasena` |
| `capabase_core/src/engine/capabase.ts` | modificar | `team`, `invite` y el restablecimiento delegan en `cuentas/invitaciones.ts`; se quita la contraseña temporal |
| `capabase_core/src/api/handler.ts` | modificar | las 5 rutas nuevas; aceptar pone la cookie de sesión como `auth/register`; se quita `reset-password` |
| `capabase_core/src/api/rutas.ts` | modificar | `RUTAS`: + `GET auth/invitation/:token` y `POST auth/invitation/:token/accept` (`sesion: false`), + `POST team/invitations/:id/resend`, `DELETE team/invitations/:id`, `POST team/:id/reset-link` (`sesion: true`); − `POST team/:id/reset-password` |
| `capabase_core/src/types.ts` | modificar | tipos de la invitación, de `GET team` y de los datos por token |
| `capabase_core/src/client.ts` | modificar | `team`, `invite` y el método de `reset-link` (reemplaza a `resetMemberPassword`) |
| `capabase_core/src/avisos/avisos.ts` | modificar | solo si hace falta para que el registro del aviso no guarde el enlace con el token (C3) |
| `capabase_core/docs/CONTRATO-UI.md` | modificar | fila de equipo (línea 65) |
| `capabase_core/test/invitaciones.test.ts` | crear | pruebas de C1..C19 |
| `capabase_core/test/aislamiento/casos-invitaciones.ts` | crear | casos de la matriz de RF-03 para las 3 rutas nuevas con sesión |
| `capabase_core/test/aislamiento/casos-base.ts` | modificar | solo quitar el caso de `POST team/:id/reset-password` (la ruta deja de existir; ver P1) |
| `capabase_core/test/aislamiento.test.ts` | modificar | solo las listas fijas de C1 de RF-03: las 2 públicas nuevas y sin `reset-password` (ver P1) |
| `capabase_core/test/core.test.ts` | modificar | «roles: un lector no puede crear trabajos» entra con invitación aceptada |
| `capabase_core/test/privacidad.test.ts` | modificar | `seedOrg`, bitácora y API HTTP entran con invitación aceptada y `reset-link`; mismas aserciones |
| `capausuario_nicho_generico/components/app/settings/team-tab.tsx` | modificar | lo mínimo (§3 SÍ, S11) |
| `capausuario_nicho_juridico/app/(app)/configuracion/page.tsx` | modificar | lo mínimo (§3 SÍ, S11) |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de `.fabrica/tareas/18/` · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (solo RF-08). Datos de prueba comunes (inventados): `Capabase` con `MemoryStore`, `secret: "s"`, pack de
prueba con `branding.productName: "Producto Prueba"`, `correo` = un doble de `Correo.enviar` que guarda sus llamadas
(inyectado por `CapabaseConfig.correo`, RF-26), `vi.stubEnv("CAPABASE_APP_URL", "https://app.prueba.test")`, reloj fijo
con `vi.setSystemTime` en T = `2026-12-01T12:00:00.000Z`. Empresa A «Empresa Prueba» creada con `POST auth/register`
(admin «Admin Prueba», `admin@prueba.test`, `secreta123`) y su usuario marcado `correoVerificado: true` directo en `users`
(S9). Empresa B «Empresa Otra» igual, con `otra@prueba.test`. Un editor y un lector de A (`editor@prueba.test`,
`lector@prueba.test`, contraseña `secreta456`) se insertan directo en `users`. Llamadas por `createHandlers(app)` con
`Request` estándar. «Token de la última llamada» = el grupo 1 de `/\/acceso\/(?:invitacion|restablecer)\?t=([A-Za-z0-9_-]{43})/`
sobre el `texto` de la última llamada al doble.

- **C1** · Dado el admin de A con sesión y ninguna invitación · Cuando `POST team { email: "nueva@prueba.test", name: "Nueva Persona", role: "editor" }`
  · Entonces responde 201 con un cuerpo de claves exactas `email`, `enviada`, `id`, `rol`, `vence`, con `email` =
  `"nueva@prueba.test"`, `rol` = `"editor"`, `new Date(enviada).getTime()` = T y `new Date(vence).getTime()` = T + 604800000;
  la colección `users` no tiene ningún registro con ese correo; y `GET audit` del admin trae una entrada «persona invitada»
  con detalle `nueva@prueba.test (editor)`
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C1 · invitar crea una invitación de 7 días sin usuario»
- **C2** · Dado la invitación de C1 · Cuando se mira el doble de correo · Entonces tiene exactamente 1 llamada, con
  `para` = `"nueva@prueba.test"`, `asunto` = «Admin Prueba te invitó a Empresa Prueba», un `texto` que contiene
  `https://app.prueba.test/acceso/invitacion?t=` seguido de 43 caracteres base64url y que contiene «Vence en 7 días.»; y
  la colección `avisos` tiene un registro con `evento: "invitacion"`, `canal: "correo"` y el `orgId` de A
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C2 · el enlace sale en el correo invitacion»
- **C3** · Dado la invitación de C1 y su token de la última llamada · Cuando se serializa con `JSON.stringify` todo lo que
  devuelve `find()` de las colecciones `tokens`, `avisos`, `users`, `orgs` y `org_audit` · Entonces ninguna serialización
  contiene el token (RF-09 «se guarda solo su SHA-256»)
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C3 · el token en claro no queda en el store»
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
  `{ email: "OTRA@prueba.test", role: "lector" }` (usuario de B, en mayúsculas) · Entonces ambas responden 409 «Ya existe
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
  del lector y de `tres@prueba.test`, y ningún miembro tiene la clave `passwordHash`
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C12 · GET team lista miembros e invitaciones pendientes»
- **C13** · Dado una invitación a `reenvio@prueba.test` creada en T con su token t1 · Cuando a T + 2 días el admin llama
  `POST team/invitations/<id>/resend` · Entonces responde 200; el doble de correo suma 1 llamada con `para` =
  `"reenvio@prueba.test"` y un token t2 distinto de t1; `GET auth/invitation/<t2>` responde 200; y en `GET team` esa
  invitación tiene `new Date(vence).getTime()` = T + 2 días + 604800000
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C13 · reenviar manda un enlace nuevo por 7 días»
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
  `"editor@prueba.test"`, `asunto` = «Crea una contraseña nueva» y un `texto` con
  `https://app.prueba.test/acceso/restablecer?t=` seguido de 43 caracteres base64url; `POST auth/login` del editor con
  `secreta456` sigue respondiendo 200; y `GET audit` del admin trae «acceso restablecido» con detalle `editor@prueba.test`
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C17 · reset-link envía el enlace sin cambiar la contraseña»
- **C18** · Dado el editor de A · Cuando el admin de A llama `POST team/<id del editor>/reset-password` · Entonces responde
  404 «Ruta no encontrada» y `POST auth/login` del editor con `secreta456` sigue respondiendo 200
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C18 · reset-password ya no existe»
- **C19** · Dado una invitación de A creada con `POST team` sin `name` para `sinnombre@prueba.test` · Cuando se acepta con
  `{ name: "", password: "clave-nueva-1" }` · Entonces responde 201 y el usuario creado tiene `name` = `"sinnombre"` (la
  parte antes de la arroba, como hoy al invitar)
  · **Verifica:** `capabase_core/test/invitaciones.test.ts` › «C19 · aceptar sin nombre usa el del correo»
- **C20** · Dado `RUTAS` con las rutas nuevas y los casos de `capabase_core/test/aislamiento/casos-invitaciones.ts`
  (B contra la invitación y el editor de A en las 3 rutas nuevas con sesión) · Cuando se corre, desde la raíz,
  `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose` · Entonces sale con código 0 con
  `FileStore` y con `PostgresStore` (la completitud de RF-03 C4 no encuentra rutas sin caso ni casos sin ruta)
  · **Verifica:** ese comando, código 0
- **C21** · Dado el cambio construido · Cuando se corren desde la raíz
  `grep -rn "temporaryPassword\|resetMemberPassword\|reset-password" capabase_core/src capabase_core/docs capausuario_nicho_generico/components capausuario_nicho_juridico/app`
  y `grep -n "temporaryPassword\|resetMemberPassword" capabase_core/test/core.test.ts capabase_core/test/privacidad.test.ts`
  · Entonces las dos salidas son vacías (hoy el primero encuentra, entre otras, `capabase_core/src/engine/capabase.ts:321`
  y `capausuario_nicho_generico/components/app/settings/team-tab.tsx:79`; el segundo, `core.test.ts:345` y
  `privacidad.test.ts:75`). `capabase_core/test/invitaciones.test.ts` queda fuera porque C17 y C18 nombran esas palabras
  · **Verifica:** los dos comandos, salida vacía (grep porque mide que ninguna capa quedó con la contraseña temporal)
- **C22** · Dado el cambio construido · Cuando se corren desde la raíz `grep -l "Invitación enviada" capausuario_nicho_generico/components/app/settings/team-tab.tsx "capausuario_nicho_juridico/app/(app)/configuracion/page.tsx"`
  y `pnpm typecheck` · Entonces el grep imprime las dos rutas (texto del plan `capa_estructura_sass/02-plan-construccion-tandas.md`
  §4, línea 90) y `pnpm typecheck` sale con código 0 (las dos pantallas compilan con `{ miembros, invitaciones }` y el
  método nuevo del SDK)
  · **Verifica:** los dos comandos (grep y typecheck porque los nichos no tienen pruebas de componentes)
- **C23** · Dado el cambio construido · Cuando se corre desde la raíz `grep -rln "acceso/invitacion" capabase_core/src` ·
  Entonces la salida es exactamente la línea `capabase_core/src/cuentas/invitaciones.ts` (hoy vacía: lo corrí con Grep
  sobre `capabase_core` sin coincidencias)
  · **Verifica:** ese comando, una sola línea
- **C24** · Dado el cambio construido · Cuando se corre `pnpm --filter @capabase/core test` · Entonces sale con código 0,
  con `core.test.ts` y `privacidad.test.ts` en verde (sus casos entran con una invitación aceptada en vez de la contraseña
  temporal) y sin quitar ninguna de sus aserciones sobre bitácora («persona invitada», «acceso restablecido»), exportación
  ni baja
  · **Verifica:** el comando, código 0; y `git diff origin/dev...HEAD -- capabase_core/test/core.test.ts capabase_core/test/privacidad.test.ts ':(exclude).fabrica'`
  solo cambia las líneas que llamaban a `invite`, `resetMemberPassword`, `temporaryPassword` o `app.team(`

Camino de error: los 400, 403, 404, 409 y 410 de C6–C11 y C14–C18 con sus mensajes literales de hoy. Regla D en las
pantallas: se conservan el botón deshabilitado y los gerundios que ya tienen («Invitando…» en las dos, «Restableciendo…»
en el genérico).

## 6. Riesgos y supuestos
- **Riesgo de datos:** escribe en la base registros de `tokens` (invitación y restablecimiento) y, al aceptar, en `users`
  y `sesiones`; inserta avisos (RF-25). No borra datos existentes. Lo irreversible es un correo enviado: las pruebas usan
  el doble de `Correo.enviar`, nunca Brevo; en `dev`, sin `CORREO_PROVEEDOR`, el adaptador es `consola` y no envía.
- **Riesgo operativo:** cambia la forma de `GET team` y quita `POST team/:id/reset-password`: cualquier cliente que no sea
  las dos pantallas de §4 se rompe. Medido: solo las dos pantallas y el SDK los usan (Grep de `api.team(`,
  `api.invite(`, `api.resetMemberPassword(`). Las personas invitadas antes del cambio ya tienen usuario y no cambian.
- **Riesgo funcional entre tandas:** los enlaces llevan a `/acceso/invitacion` y `/acceso/restablecer`, pantallas de la
  tanda C (Spec §1.9 RF-36): hasta entonces un enlace no tiene página. Lo dice el plan §4 («Solo backend»).
- **Seguridad:** el token en claro solo viaja en el correo (C3); invitaciones ajenas responden 404 (C16); las rutas
  públicas de aceptar no revelan nada sin un token válido.
- **Nivel esperado: alto.** Toca `capabase_core/src/api/**`, `capabase_core/src/engine/**` y `capabase_core/src/cuentas/**`
  (`riesgo.reglas_proyecto` de `factory.config.json`, recepción §Riesgo, skill `reglas-proyecto`). Ya es el máximo.
- **S1** · La invitación es un registro de la colección global `tokens` con `tipo: "invitacion"`, `email`, `oid`, `rol`,
  `invitadoPor`, `expira`, `usado?`, `creado` (diseño §3); el token lo genera y consume el módulo de RF-09.
- **S2** · Enlaces: `<CAPABASE_APP_URL>/acceso/invitacion?t=<token>` y `<CAPABASE_APP_URL>/acceso/restablecer?t=<token>`
  (diseño §6, líneas 177–178; RF-09 «con `CAPABASE_APP_URL`»).
- **S3** · Formas: `GET auth/invitation/:token` → `{ empresa, invitador, rol, email }` (`04-prompts-v0.md` línea 81); ítem
  de invitación `{ id, email, rol, enviada, vence }` (línea 74); `GET team` → `{ miembros, invitaciones }` con los
  miembros como hoy (`publicUser`). `POST team` responde 201 con el ítem; `resend`, `DELETE` y `reset-link` con `{ ok: true }`.
- **S4** · Aceptar responde 201 con la sesión y la cookie, igual que `POST auth/register` (`handler.ts:71-75`); el nombre
  vacío cae al de la invitación y si no, a la parte antes de la arroba (`capabase.ts:328`).
- **S5** · `reset-link` usa un token de recuperación de 1 h (RF-07) y el evento `recuperar_contrasena` (RF-30); lo consume
  `POST auth/reset` (RF-07). La contraseña actual sigue valiendo hasta entonces. La bitácora conserva «acceso restablecido».
- **S6** · Mensajes reutilizados de `capabase.ts` (líneas 245–247, 296, 324–326, 349) y `handler.ts:226`. El texto del 410
  lo fija RF-09; los criterios solo exigen el código 410 y un `error` no vacío.
- **S7** · Una invitación anulada responde 410 como una usada (`04-prompts-v0.md` línea 121: «Esta invitación venció o fue
  anulada»).
- **S8** · `GET team` responde lo mismo a todo rol con sesión, como hoy (RF-08 «Solo admins, como hoy» se lee sobre las
  acciones; ver P5).
- **S9** · Las pruebas marcan al admin `correoVerificado: true` directo en `users` porque RF-06 (mismo bloque) exige correo
  verificado para invitar; el nombre del campo sale del diseño §3.
- **S10** · `{rol}` del correo `invitacion` lo escribe quien emite; los criterios no fijan su forma.
- **S11** · Textos provisorios de las pantallas (los reemplaza la tanda C, Spec §1.9 RF-38): aviso tras invitar
  «Invitación enviada» (plan §4); descripción del diálogo de invitar «Le enviaremos un enlace para aceptar la invitación.
  Vence en 7 días.» (RF-08 «envía el enlace», RF-30 fila `invitacion`); aviso tras restablecer «Enviamos el enlace para
  crear una contraseña nueva a {correo}.» y, en el genérico, descripción de la confirmación «Enviaremos a {nombre}
  ({correo}) un enlace para crear una contraseña nueva.» (RF-30 fila `recuperar_contrasena`). Ver P6.
- **S12** · RF-08 «crea el usuario verificado» y RF-06 «quedan verificadas» dicen lo mismo: C5 lo prueba aquí.

## 7. Preguntas abiertas
- P1 · `01-spec-RF-03.md` (bloque 1, aún sin construir) fija listas exactas: C1 «las de `sesion: false` son exactamente»
  5 y «las 43 rutas con sesión» incluye `POST team/:id/reset-password`; `casos-base.ts` tendrá su caso. RF-08 «reemplaza»
  esa ruta y agrega 2 públicas (RF-06 y RF-07 agregan más), así que RF-03 C1 y C4 fallan en el bloque 4 sin tocar tests
  del bloque 1, que la referencia de la fábrica §Tanda deja quietos. Esta spec los toca en lo mínimo (§4). Conviene que la
  spec de RF-03 cambie C1 a «contiene» antes de construir el bloque 1 · **Bloquea:** no · **Se resuelve con:** Spec §1.3
  RF-08 («reemplaza a `reset-password`») · `01-spec-RF-03.md` §3 y C1.
- P2 · `core.test.ts` y `privacidad.test.ts` entran con la contraseña temporal y deben cambiar (C24); eso choca con
  `01-spec-RF-03.md` C12 y `01-spec-RF-04.md` C19, que piden esos archivos sin cambios en todo el diff de la rama · **Bloquea:**
  no · **Se resuelve con:** Spec §1.3 RF-08 («ya no devuelve contraseña temporal») y el bloque de integración INT-1.
- P3 · El cuerpo del correo `invitacion` lleva el token y RF-25 guarda `cuerpo` para reintentar; esta spec aplica RF-09 al
  pie de la letra (C3: el token no se guarda), así que un correo de invitación fallido no se reintenta con el enlace: el
  admin lo reenvía (C13). Si `smorales-ia` prefiere guardar el enlace, C3 cambia · **Bloquea:** no · **Se resuelve con:**
  Spec §1.3 RF-09 y §1.7 RF-25; `01-spec-RF-25.md` P1.
- P4 · Tras reenviar, ¿el enlace anterior deja de valer? C13 no lo fija; con «se guarda solo su SHA-256» lo natural es un
  solo token vigente por invitación · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-08 y RF-09.
- P5 · ¿Un editor o lector ve las invitaciones pendientes (correos ajenos) en `GET team`? (S8) · **Bloquea:** no · **Se
  resuelve con:** Spec §1.3 RF-08 y §1.9 RF-38.
- P6 · Textos provisorios de S11 para las pantallas actuales · **Bloquea:** no · **Se resuelve con:** Spec §1.9 RF-38 y
  `capa_estructura_sass/04-prompts-v0.md` línea 171 («Enviar enlace para restablecer contraseña»).
- P7 · Invitar un correo que ya tiene una invitación pendiente (en esta empresa o en otra): ¿se crea otra, se reenvía la
  misma o responde 409? La Spec no lo dice; ningún criterio lo fija · **Bloquea:** no · **Se resuelve con:** Spec §1.3 RF-08 y RN-08.
- P8 · `DELETE org` no conoce `tokens`: las invitaciones pendientes de una empresa dada de baja (con correos) quedarían
  hasta la limpieza · **Bloquea:** no · **Se resuelve con:** Spec §1.7 RF-28 (`limpieza` borra tokens vencidos, tanda B).

## 8. Fuera de la Spec
- Métodos del SDK para `resend`, `DELETE team/invitations/:id`, `GET auth/invitation/:token` y `accept`, y las filas nuevas
  de `capabase_core/docs/CONTRATO-UI.md`: los pide el diseño §14, no la Spec; los necesitará la tanda C.
- Eventos de bitácora para reenviar, anular y aceptar una invitación: la Spec no los pide.
- Límite de reenvíos por invitación: la Spec no lo fija.
