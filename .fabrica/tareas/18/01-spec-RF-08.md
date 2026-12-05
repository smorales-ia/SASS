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
