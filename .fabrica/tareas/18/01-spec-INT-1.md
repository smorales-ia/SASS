# Spec · tarea 18 · INT-1 · Integración de la tanda A (bloque 8)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 8/8 «integración» (INT-1)

## 1. Objetivo
Probar juntas las piezas que los bloques 1–7 construyen por separado en el núcleo: la cuenta que nace en `prueba`, la
verificación, la invitación aceptada, la recuperación que cierra sesiones, los avisos que salen por correo con el texto
fijo, los límites del plan y, con la consola, la suspensión y la reactivación. No agrega comportamiento: solo pruebas de
integración (API, motor y correo simulado), sin pantallas.

## 2. Contexto (fuentes)
- Specs de la tanda (fuente de cada criterio; se citan por RF y Cn): `01-spec-RF-01.md` … `01-spec-RF-13.md`,
  `01-spec-RF-15.md` … `01-spec-RF-17.md`, `01-spec-RF-25.md` … `01-spec-RF-27.md`, `01-spec-RF-29.md`, `01-spec-RF-30.md`.
  `01-spec-RF-14.md` está **BLOQUEADO** (asunto y cuerpo del correo de alta de operador, mensaje del TOTP errado y
  respuesta a una IP no permitida): ningún criterio de aquí usa esos textos (ver §6 S1).
- Spec §1.1 · RN-01, RN-02, RN-04, RN-06, RN-07, RN-08, RN-09 · Spec §1.2 · RF-01…RF-03 · Spec §1.3 · RF-04…RF-09 ·
  Spec §1.4 · RF-10…RF-13 · Spec §1.5 · RF-14…RF-17 · Spec §1.7 · RF-25…RF-27, RF-29, RF-30 y su tabla «Textos de
  avisos». Leídas por el mapa (`docs/brain/spec-mapa.md`); ninguna con ⚠. El texto fijo del mapa da a «RF-09» otro
  sentido; aquí manda la fila 59 de la Spec (tokens de un solo uso), como en la recepción.
- Skill `spec-factory` §Tanda (cuatro clases: navegación, permisos, estados, documentos) · referencia de la fábrica
  §Tanda (los tests de un bloque cerrado no se tocan).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre los tests co-ubicados de la skill
  `spec-factory`; se reporta); «la prueba del jurídico sigue en verde»; textos sin signos de exclamación.
- Skill `stack-app` §Doppler y §Sentry: un secreto nunca en un log, un error ni un informe.
- ADR-002 · ADR-034 · ADR-010 · RO-26 (pnpm desde la raíz) · RO-45 (`.data/` no se sube) · RO-86 (datos inventados).
- Issue #18, «Notas» (`issue.md:16`): «Solo backend: API, motor y pruebas» · «Correo y Brevo con fetch simulado».
- Pedido: sin adjuntos. Respuestas: la sección del issue está vacía.

## 3. Alcance
**SÍ**
- Recorrido de una cuenta nueva: crear cuenta → suscripción en `prueba` con sus franjas → invitar rechazado sin correo
  verificado → verificar → invitar → aceptar la invitación → sesión de la persona invitada (une RF-04, RF-06, RF-08,
  RF-09, RF-11, RF-12).
- Recuperación que cruza bloques: enlace de restablecimiento del admin → restablecer → todas las sesiones de esa persona
  cerradas → aviso `contrasena_cambiada` en la app y por correo (une RF-04, RF-07, RF-08, RF-25, RF-29, RF-30).
- Correos de la tanda por Brevo simulado: destinatario, asunto y cuerpo de la tabla de RF-30, en el orden en que los
  disparan los flujos; sin imágenes ni recursos remotos (une RF-06…RF-08, RF-25, RF-26, RF-29, RF-30).
- Ningún token en claro queda guardado en la base después del recorrido (une RF-07 C5, RF-08 C3, RF-09).
- Correo que falla al crear la cuenta: queda pendiente sin datos sensibles en el error y el reintento lo envía (une
  RF-06 C11, RF-25 C5–C7, RF-26 C6).
- Catálogo, textos y preferencias dicen lo mismo de cada evento (une RF-27 C1, RF-29 C1–C4, RF-30 C1).
- Un evento que no se apaga sale por correo aunque la persona haya intentado apagarlo, disparado por un flujo real (une
  RF-27 C4/C8, RF-04 C12, RF-30).
- Límite de miembros del plan con invitaciones pendientes y anuladas (une RF-08, RF-10, RF-11, RF-12).
- Permisos por rol (admin, editor, lector, sin sesión) en las rutas de la app que agregan los bloques 2–5.
- `RUTAS` final con las rutas de la app de todos los bloques y la matriz de aislamiento completa con todos los
  `casos-*.ts` (une RF-03 C1/C4 con RF-04, RF-06, RF-07, RF-08, RF-10, RF-11, RF-25, RF-27).
- Con la consola (bloques 6 y 7): las rutas `plataforma/…` rechazan la sesión de un usuario de empresa; suspender →
  solo lectura → reactivar, con avisos, correos y las dos bitácoras (une RF-11, RF-13, RF-15, RF-16, RF-25, RF-30); la
  consola no expone tokens de los avisos que dejaron los flujos de la app (une RF-15 C8, RF-16, RF-06, RF-08).
- Toda la suite del núcleo, la del jurídico y el typecheck en verde con los 7 bloques juntos.
- Solo si un criterio de aquí falla por la costura entre dos bloques: el arreglo mínimo en `capabase_core/src/avisos/avisos.ts`
  (token en el registro del aviso) o en `capabase_core/src/api/rutas.ts` (una ruta de la tanda sin entrada), y los
  archivos de casos de la matriz que ningún bloque creó (§4).

**NO**
- Comportamiento nuevo: ninguna regla, ruta, texto ni estado que no esté en una spec de la tanda. Si para que dos bloques
  calcen falta una regla, es una pregunta (§7), no un cambio aquí.
- Rehacer un bloque o cambiar los tests de un bloque cerrado (`capabase_core/test/*.test.ts` de los bloques 1–7 y los
  `casos-*.ts` que ya existen) (referencia de la fábrica §Tanda).
- El alta de operador, el TOTP y `CAPABASE_OPERADOR_IPS` (→ #18 RF-14 · Spec §1.5, bloque 6, BLOQUEADO): aquí solo se usa
  una sesión de operador ya obtenida.
- Pantallas, enlaces entre pantallas y el SDK `capabase_core/src/client.ts` (Spec §1.9, tanda C sin número · recepción
  «Pedidos hermanos»; issue «Solo backend»). La pantalla de equipo mínima es de RF-08 y no se toca aquí.
- Tareas programadas, cobro y bienvenida (Spec §1.6, §1.7 RF-28, §1.8: tanda B sin número · recepción «Pedidos hermanos»).
- El botón del correo y su texto (RF-26 P1; ver §7 P6): ningún criterio de aquí lo mide.
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`), dependencias nuevas, `package.json`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/integracion-cuentas.test.ts` | crear | C1…C11 (bloques 1–5 juntos, sin consola) |
| `capabase_core/test/integracion-consola.test.ts` | crear | C12…C14 (necesitan la sesión de operador de los bloques 6 y 7) |
| `capabase_core/test/aislamiento/casos-sesiones.ts` | crear | solo si no existe al llegar a INT-1: casos de la matriz para `GET auth/sessions`, `DELETE auth/sessions/:id`, `POST auth/sessions/close-others`, `POST auth/password` (`01-spec-RF-04.md` no lo tiene en su §4; P2) |
| `capabase_core/test/aislamiento/casos-notificaciones.ts` | crear | solo si no existe al llegar a INT-1: casos de la matriz para `GET notifications`, `POST notifications/:id/read`, `POST notifications/read-all` (`01-spec-RF-25.md` no lo tiene en su §4; P2) |
| `capabase_core/src/avisos/avisos.ts` | modificar | solo si C5 falla: que el registro del aviso no guarde el enlace con el token (RF-09); nada más |
| `capabase_core/src/api/rutas.ts` | modificar | solo si C10 encuentra una ruta de la app de la tanda sin su entrada; nada más |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Todo inventado. Datos comunes de `capabase_core/test/integracion-cuentas.test.ts`: antes de crear el
motor, `vi.stubEnv` con `CAPABASE_APP_URL=https://app.prueba.test`, `CORREO_PROVEEDOR=brevo`,
`BREVO_API_KEY=clave-falsa-de-prueba`, `CORREO_REMITENTE=avisos@prueba.test` y `CAPABASE_PLAN_PRUEBA` y
`CAPABASE_DIAS_PRUEBA` vacíos (plan `profesional`, 14 días); `fetch` simulado con `vi.stubGlobal` que responde 201
`{"messageId":"m-1"}` y anota cada llamada; `Capabase` con `FileStore` en una carpeta temporal `<tmp>/db`, `secret: "s"`
y un pack de prueba con `branding.productName: "Producto Prueba"` y una plantilla; reloj con
`vi.useFakeTimers({ toFake: ["Date"] })` en T = `2026-12-01T12:00:00.000Z` (09:00 del 1 de diciembre en Santiago),
avanzado 1 minuto antes de cada paso. Llamadas por `createHandlers(app)` con `Request` estándar. **Correo** = llamada
del `fetch` simulado a `https://api.brevo.com/v3/smtp/email`, con su cuerpo JSON; «esperar el envío» = `vi.waitFor` sobre
el `fetch` (hasta 1 s); **token de un correo** = grupo 1 de `/\?t=([A-Za-z0-9_-]{43})/` sobre su `textContent`.

**El recorrido** (R1…R12, en este orden, sobre un motor nuevo):
R1 `POST /api/auth/register { orgName: "Empresa Prueba", name: "Ana", email: "ana@prueba.test", password: "secreta123" }`
(cookie A1) · R2 `GET /api/account` con A1 · R3 `POST /api/team { email: "beto@prueba.test", name: "Beto", role: "editor" }`
con A1 · R4 `POST /api/auth/verify { token: <token del correo a ana@prueba.test> }` sin cookie · R5 `GET /api/account` con
A1 · R6 el mismo `POST /api/team` de R3 · R7 `GET /api/auth/invitation/<token del correo a beto@prueba.test>` sin cookie
· R8 `POST /api/auth/invitation/<ese token>/accept { name: "Beto", password: "secreta456" }` (cookie B1) · R9
`POST /api/auth/login { email: "beto@prueba.test", password: "secreta456" }` (cookie B2) · R10
`POST /api/team/<id de Beto>/reset-link` con A1 · R11 `POST /api/auth/reset { token: <token del correo «Crea una
contraseña nueva»>, password: "clave-nueva-1" }` sin cookie · R12 `POST /api/auth/login { email: "beto@prueba.test",
password: "clave-nueva-1" }` (cookie B3). **Cuenta base** = un motor nuevo con R1, R4, R6 y R8 hechos (Ana admin
verificada con A1, Beto editor con B1).

- **C1** · Dado un motor nuevo · Cuando se hacen R1…R5 · Entonces R1 responde 201 con `Set-Cookie`; R2 responde 200 con
  `estado: "prueba"`, `plan.id: "profesional"` y en `franjas` un ítem con `tipo: "correo_sin_verificar"` y
  `texto: "Confirma tu correo"` y otro con `tipo: "prueba"` y `texto: "Te quedan 14 días de prueba"`; R3 responde 403
  con `error` = «Confirma tu correo para continuar» y no hubo correo a `beto@prueba.test`; R4 responde 200; y R5 trae
  `estado: "prueba"` y ningún ítem de `franjas` con `tipo: "correo_sin_verificar"`
  · **Integración:** estados (une RF-04 C3 · RF-06 C1, C3, C5 · RF-11 C2, C8)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C1 · cuenta nueva: prueba, verificación e invitar»
- **C2** · Dado R1…R5 hechos · Cuando se hacen R6, R7 y R8, y después `GET /api/auth/me` y `GET /api/auth/sessions` con
  B1, y `GET /api/team`, `GET /api/audit` y `GET /api/account` con A1 · Entonces R6 responde 201; R7 responde 200 con
  exactamente `{ empresa: "Empresa Prueba", invitador: "Ana", rol: "editor", email: "beto@prueba.test" }`; R8 responde
  201 con `Set-Cookie`; `auth/me` trae `user.role: "editor"`, `user.correoVerificado: true` y `org.id` = la empresa de
  Ana; `auth/sessions` trae 1 ítem con `actual: true`; `team` trae en `miembros` a `beto@prueba.test` e `invitaciones: []`;
  `audit` trae una entrada «persona invitada» con detalle `beto@prueba.test (editor)`; y `account` trae `uso.miembros: 2`
  · **Integración:** estados (une RF-08 C1, C4, C5, C12 · RF-06 C12 · RF-04 C8 · RF-11 C10)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C2 · la invitación aceptada deja una persona verificada con sesión»
- **C3** · Dado R1…R9 hechos · Cuando se llama `GET /api/auth/sessions` con B1, se hacen R10, R11 y R12, y después
  `GET /api/auth/me` con B1, con B2 y con A1, `GET /api/auth/sessions` y `GET /api/notifications` con B3 y
  `GET /api/audit` con A1 · Entonces la primera `auth/sessions` trae 2 ítems; R10 responde 200 sin la clave
  `temporaryPassword`; R11 responde 200 sin `Set-Cookie`; `auth/me` con B1 y con B2 responde 401 con `error` = «Tu sesión
  terminó. Vuelve a entrar.» y con A1 responde 200; R12 responde 200; `auth/sessions` con B3 trae exactamente 1 ítem;
  `notifications` con B3 trae un ítem con `evento: "contrasena_cambiada"` y `unread` ≥ 1; y `audit` trae una entrada
  «acceso restablecido» cuyo detalle contiene `beto@prueba.test`
  · **Integración:** estados (une RF-08 C17 · RF-07 C6 · RF-04 C8, C15 · RF-25 C9 · RF-29 C2, C3)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C3 · restablecer cierra las sesiones de la persona y la avisa»
- **C4** · Dado el recorrido R1…R12 hecho y esperado el envío · Cuando se leen los correos en orden · Entonces son
  exactamente 4, con (`to[0].email`, `subject`) = (`ana@prueba.test`, «Confirma tu correo»), (`beto@prueba.test`, «Ana te
  invitó a Empresa Prueba»), (`beto@prueba.test`, «Crea una contraseña nueva») y (`beto@prueba.test`, «Tu contraseña
  cambió»); cada uno con método `POST`, cabecera `api-key` = `clave-falsa-de-prueba` y `sender.email` =
  `avisos@prueba.test`; el `textContent` del 1.º contiene «Hola Ana. Para confirmar tu correo en Producto Prueba, usa
  este enlace: https://app.prueba.test/acceso/verificar?t=<su token>. Vence en 24 horas.»; el del 2.º contiene
  `https://app.prueba.test/acceso/invitacion?t=` seguido de su token y «Vence en 7 días.»; el del 3.º contiene
  `https://app.prueba.test/acceso/restablecer?t=` seguido de su token y «Vence en 1 hora.»; el del 4.º contiene «La
  contraseña de tu cuenta en Producto Prueba cambió el 1 de diciembre de 2026. Cerramos tus demás sesiones. Si no fuiste
  tú, escríbenos respondiendo este correo.»; ningún `subject` ni `textContent` contiene `{`, `}`, `!` ni `¡`; y ningún
  `htmlContent`, si viene, contiene (sin distinguir mayúsculas) `<img`, `<script` ni `src=`
  · **Integración:** documentos (une RF-06 C1 · RF-08 C2, C17 · RF-07 C7 · RF-26 C5, C12 · RF-29 C3 · RF-30 C2, C6 ·
  RF-09 `tokenLink`)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C4 · los correos de la tanda salen por Brevo con el texto fijo»
- **C5** · Dado el recorrido R1…R12 hecho y los 3 tokens de los correos 1.º, 2.º y 3.º de C4 · Cuando se leen todos los
  archivos bajo `<tmp>/db` · Entonces ningún archivo contiene ninguno de los 3 tokens, y el SHA-256 en hexadecimal de cada
  token (`createHash("sha256").update(t).digest("hex")`) aparece en al menos un archivo
  · **Integración:** documentos (une RF-09 «se guarda solo su SHA-256» · RF-07 C5 · RF-08 C3 · RF-25 C1 · RF-06 C1)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C5 · ningún token en claro queda en la base»
- **C6** · Dado un motor nuevo y el `fetch` simulado respondiendo 500 a toda llamada · Cuando se hace R1, después se
  lee la colección `avisos` de la empresa de Ana, se cambia el `fetch` para que responda 201 y se llama
  `await app.avisos.reintentar(<T + 2 h>)` · Entonces R1 responde 201 con `Set-Cookie`; antes del reintento hay un
  registro con `evento: "verificar_correo"`, `canal: "correo"`, `estado: "pendiente"`, `intentos: 1` y un `error` que
  contiene `respondió 500` y no contiene `clave-falsa-de-prueba` ni `ana@prueba.test`; después del reintento ese registro
  tiene `estado: "enviado"` y hubo un correo más a `ana@prueba.test` con `subject` «Confirma tu correo»
  · **Integración:** documentos (une RF-06 C11 · RF-25 C5, C7 · RF-26 C6 · RN-09)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C6 · un correo que falla queda pendiente y el reintento lo envía»
- **C7** · Dado `catalogoAvisos` de `capabase_core/src/avisos/catalogo.ts`, `TEXTOS_AVISOS` de
  `capabase_core/src/avisos/textos.ts` y la cuenta base · Cuando se compara cada evento de los dos módulos y Ana llama
  `GET /api/notifications/preferences` con A1 · Entonces las claves de los dos módulos son las mismas 17; para cada
  evento, `catalogoAvisos[e].asunto === TEXTOS_AVISOS[e].asunto` y `catalogoAvisos[e].cuerpo === TEXTOS_AVISOS[e].cuerpo`;
  los `evento` de `items` son exactamente los del catálogo con `"correo"` en `canales` y `destinatarios` distinto de
  `"operadores"`; y en cada ítem `bloqueado === !catalogoAvisos[evento].apagable`
  · **Integración:** documentos (une RF-27 C1 · RF-29 C1, C3, C4 · RF-30 C1, C11)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C7 · catálogo, textos y preferencias dicen lo mismo»
- **C8** · Dado la cuenta base, esperado el envío · Cuando Ana llama `PUT /api/notifications/preferences
  { "correo": { "contrasena_cambiada": false } }` con A1 y después `POST /api/auth/password { current: "secreta123",
  next: "clave-nueva-2" }` con A1 · Entonces el `PUT` responde 200 con el ítem `contrasena_cambiada` en `correo: true` y
  `bloqueado: true`; el `POST` responde 200; y tras esperar el envío hay un correo nuevo a `ana@prueba.test` con
  `subject` «Tu contraseña cambió»
  · **Integración:** documentos (une RF-27 C4, C8 · RF-04 C12 · RF-30 C8 · RF-26 C5)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C8 · un aviso de seguridad llega aunque se intente apagar»
- **C9** · Dado `vi.stubEnv("CAPABASE_PLAN_PRUEBA", "inicial")` antes de crear el motor y la cuenta base (2 personas) ·
  Cuando Ana, con A1, llama `POST /api/team { email: "carla@prueba.test", role: "lector" }`, luego
  `POST /api/team { email: "dario@prueba.test", role: "lector" }`, luego `DELETE /api/team/invitations/<id de la de
  Carla>`, luego `GET /api/auth/invitation/<token del correo a carla@prueba.test>` sin cookie, luego otra vez el
  `POST /api/team` de Dario y por último `GET /api/account` · Entonces el primero responde 201; el segundo 402 con cuerpo
  `{ "error": "Tu plan permite 3 personas. Cambia de plan o quita a alguien para invitar.", "code": "limite_miembros" }`
  y sin correo a `dario@prueba.test`; el `DELETE` 200; el `GET` de la invitación 410; el segundo de Dario 201; y
  `account` trae `limites: { trabajosMes: 30, miembros: 3 }` y `uso.miembros: 3`
  · **Integración:** estados (une RF-12 C6, C7 · RF-08 C14 · RF-10 semilla `inicial` · RF-11 C3, C10)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C9 · el límite de miembros cuenta invitaciones pendientes y anuladas»
- **C10** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` con los bloques 1–5 construidos · Cuando la prueba busca
  sus entradas · Entonces trae con `sesion: false` `POST auth/verify`, `POST auth/forgot`, `POST auth/reset`,
  `GET auth/invitation/:token`, `POST auth/invitation/:token/accept` y `GET plans`; con `sesion: true`
  `GET auth/sessions`, `DELETE auth/sessions/:id`, `POST auth/sessions/close-others`, `POST auth/password`,
  `POST auth/verify/resend`, `GET notifications`, `POST notifications/:id/read`, `POST notifications/read-all`,
  `GET notifications/preferences`, `PUT notifications/preferences`, `POST team/invitations/:id/resend`,
  `DELETE team/invitations/:id`, `POST team/:id/reset-link` y `GET account`; y ninguna entrada `POST team/:id/reset-password`.
  Además, `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose` desde la raíz sale con código 0
  (la completitud de RF-03 C4 no encuentra ruta con sesión sin caso ni caso sin ruta, con `FileStore` y `PostgresStore`)
  · **Integración:** permisos (une RF-03 C1, C4, C5 · RF-04 · RF-06 C13 · RF-07 C13 · RF-08 C20 · RF-10 · RF-11 C13 ·
  RF-25 · RF-27 C11, C12)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C10 · RUTAS trae las rutas de la app de toda la tanda» y el comando, código 0
- **C11** · Dado la cuenta base y Eva (`eva@prueba.test`, rol `lector`, `correoVerificado: true`,
  `hashPassword("secreta789")`) insertada directo en `users` de la empresa de Ana, con su cookie E1 de `POST /api/auth/login`
  · Cuando Beto (B1) y Eva (E1) llaman `POST /api/team { email: "x@prueba.test", role: "lector" }` y
  `POST /api/team/<id de Ana>/reset-link`; Ana, Beto y Eva llaman `GET /api/notifications`,
  `GET /api/notifications/preferences`, `GET /api/account` y `GET /api/auth/sessions`; y esas cuatro se llaman sin cookie
  ni `Authorization` · Entonces las 4 llamadas de Beto y Eva a `team` responden 403 con `error` = «Tu rol no permite esta
  acción» y el número de correos del `fetch` simulado no cambia con ellas; las 12 con sesión responden 200; y las 4 sin
  sesión responden 401 con `error` = «Tu sesión terminó. Vuelve a entrar.»
  · **Integración:** permisos (une RF-08 C15 · RF-25 C13, C14 · RF-27 C9, C10 · RF-11 C11 · RF-04 C17)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C11 · lo que ve y hace cada rol de la app»

**Con la consola** (necesitan los bloques 6 y 7 en `listo`; ver §6 S1). Datos comunes de
`capabase_core/test/integracion-consola.test.ts`: los mismos de arriba con `MemoryStore` en vez de `FileStore`; Ana
registrada con R1 y verificada con R4; un trabajo de Ana creado con `POST /api/jobs { templateId: <id de la plantilla>,
name: "Trabajo Prueba" }` con A1 (201); y la **cookie de operador** de «Operador Prueba» (`operador@prueba.test`), la que
emite RF-14 al terminar `POST /api/plataforma/auth/totp`, obtenida con su flujo (token `alta_operador` de `createToken` y
código de `totp`) o con el ayudante de prueba que deje el bloque 6. M = `{ motivo: "Motivo de prueba" }`.

- **C12** · Dado lo común de la consola y el token de `POST /api/auth/login` de Ana · Cuando se llama cada entrada de
  `RUTAS` cuyo `patron` empieza con `plataforma/` y no con `plataforma/auth/` (`:id` cambiado por el id de la empresa de
  Ana y cualquier otro `:nombre` por `x_no_existe`, cuerpo `{}`) dos veces: con A1 como cookie y con
  `Authorization: Bearer <token de Ana>`, y `GET /api/plataforma/summary` con la cookie de operador · Entonces hay al menos
  22 entradas así; las llamadas con la sesión de Ana responden 401 y ningún cuerpo contiene «Empresa Prueba» ni
  `porEstado`; y la del operador responde 200
  · **Integración:** permisos (une RF-15 C11 · RF-16 C1, C2 · RF-17 C14)
  · **Verifica:** `capabase_core/test/integracion-consola.test.ts` › «C12 · la consola rechaza la sesión de una empresa»
- **C13** · Dado lo común de la consola · Cuando el operador llama `POST /api/plataforma/orgs/<id de Ana>/suspend` con M;
  Ana con A1 llama `POST /api/jobs` (mismo cuerpo), `GET /api/jobs`, `GET /api/account` y `GET /api/notifications`; el
  operador llama `GET /api/plataforma/orgs?estado=suspendida` y `POST /api/plataforma/orgs/<id de Ana>/reactivate` con M;
  Ana llama otra vez `POST /api/jobs` y `GET /api/account` y después `GET /api/audit`; y el operador `GET /api/plataforma/audit`
  · Entonces `suspend` responde 200; el primer `POST jobs` 402 con cuerpo `{ "error": "Tu cuenta está suspendida: puedes
  ver y exportar tus datos. Para seguir generando documentos, activa un plan.", "code": "cuenta_suspendida" }`; `GET jobs`
  200 con el trabajo de Ana; el primer `account` trae `estado: "suspendida"`, `motivoSuspension: "operador"` y un ítem de
  `franjas` con `tipo: "suspendida"` y ese mismo texto; `notifications` trae un ítem con `evento: "cuenta_suspendida"`; la
  lista de la consola tiene exactamente un ítem, de `nombre` «Empresa Prueba»; `reactivate` responde 200; el segundo
  `POST jobs` 201; el segundo `account` trae `estado: "activa"` y ningún ítem de `franjas` con `tipo: "suspendida"`; `audit`
  trae al menos 2 entradas cuyo detalle contiene «Motivo de prueba»; `plataforma/audit` trae una entrada con
  `accion: "suspend"` y otra con `accion: "reactivate"`, ambas con `orgId` = la empresa de Ana; y hubo correos a
  `ana@prueba.test` con `subject` «Tu cuenta quedó suspendida» y, después, «Tu cuenta está activa»
  · **Integración:** estados (une RF-16 C3, C4, C5 · RF-13 C1, C3, C6 · RF-11 C7 · RF-15 C5 · RF-25 C9 · RF-29 C2 ·
  RF-30 C2 · RF-26 C5 · RN-02 · RN-04)
  · **Verifica:** `capabase_core/test/integracion-consola.test.ts` › «C13 · suspender deja solo lectura y reactivar la devuelve»
- **C14** · Dado lo común de la consola, Ana con A1 que llamó `POST /api/team { email: "beto@prueba.test", role:
  "editor" }` (201), esperado el envío, y los tokens de los dos correos (a Ana y a Beto) · Cuando el operador llama
  `GET /api/plataforma/orgs/<id de Ana>` y `GET /api/plataforma/notifications` · Entonces ambas responden 200; la primera
  trae en `avisos` ítems con `evento` `verificar_correo` e `invitacion`, cada uno sin las claves `asunto`, `cuerpo` ni
  `clave`; la segunda trae ítems de esos dos eventos sin las claves `cuerpo` ni `clave`; y el texto de ninguna de las dos
  respuestas contiene alguno de los dos tokens ni `https://app.prueba.test/acceso/`
  · **Integración:** documentos (une RF-15 C8 · RF-16 §3 «Avisos» · RF-06 C1 · RF-08 C2 · RF-09)
  · **Verifica:** `capabase_core/test/integracion-consola.test.ts` › «C14 · la consola no expone los enlaces con token»
- **C15** · Dado los 7 bloques y este construidos · Cuando se corren desde la raíz `pnpm --filter @capabase/core test`,
  `pnpm --filter capausuario_nicho_juridico test` y `pnpm typecheck` (antes, `test -d node_modules || pnpm install
  --frozen-lockfile`) · Entonces los tres terminan con código 0 y la salida de vitest del núcleo trae
  `integracion-cuentas.test.ts` y `integracion-consola.test.ts` sin «failed»
  · **Integración:** estados (une el «suite en verde» de cada spec de la tanda: RF-01 C10 · RF-02 C13 · RF-08 C22, C24 ·
  RF-12 C10 · RF-13 C9 · RF-15 C19)
  · **Verifica:** los tres comandos, código 0

- **No aplica: navegación** — la tanda no crea pantallas ni enlaces entre pantallas: el issue pide «Solo backend»
  (`issue.md:16`) y las pantallas a las que llevan los enlaces de los correos (`/acceso/verificar`, `/acceso/invitacion`,
  `/acceso/restablecer`, `/configuracion/plan`) son de la tanda C (Spec §1.9 · recepción «Pedidos hermanos»). Lo único de
  pantalla, el mínimo de la pestaña de equipo de cada nicho, queda dentro de una sola pantalla (`01-spec-RF-08.md` C22).
  Que cada enlace lleve su token a la ruta de la API que lo consume lo miden C1–C4.

Camino de error y Regla D: los caminos de error son el 403 de C1 y C11, el 401 de C3, C11 y C12, el 402 de C9 y C13, el
410 de C9 y el correo pendiente de C6, todos con sus mensajes literales de las specs de cada bloque. Sin pantalla nueva:
el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura a una base real ni al orquestador: `FileStore` en carpeta temporal y
  `MemoryStore`, datos inventados (RO-45, RO-86). Ningún correo real: Brevo con `fetch` simulado (issue «Notas»).
- **Riesgo de seguridad:** C5 y C14 son la red contra una fuga de tokens entre bloques (registro del aviso, consola); C12
  contra una ruta de la consola abierta a una sesión de empresa.
- **Nivel esperado:** los dos tests y los `casos-*.ts` son `bajo` por sí solos; `capabase_core/src/api/rutas.ts`, si se
  toca, es `alto` (`riesgo.reglas_proyecto` de `factory.config.json` · skill `reglas-proyecto` §revisor-riesgo). La tanda
  entera ya es **alto** por `auth/**`, `api/**`, `engine/**`, `datos/**`, `cuentas/**` y `plataforma/**`: nunca auto-merge.
- **Riesgo de la tanda en la auditoría final:** el auditor juzga todas las specs juntas sobre el diff completo; P1, P4, P5
  y P8 son criterios de bloques que, escritos como están, fallan con la tanda entera aunque cada bloque pase su gate.
- **S1** · `01-spec-RF-14.md` está BLOQUEADO y `01-spec-RF-15.md` §6 dice que sin el bloque 6 el 7 no se puede probar. Si
  al llegar a INT-1 el bloque 6 o el 7 no está en `listo`, C12–C14 no se construyen ni se prueban y el PR los lista como
  pendientes con la causa del bloque (referencia de la fábrica §Tanda: un bloque bloqueado deja la tanda PARCIAL); C1–C11
  y C15 (sin `integracion-consola.test.ts`) siguen. Fuente: `01-spec-RF-14.md` línea 1 y §6 de `01-spec-RF-15.md`.
- **S2** · C10 y C12 no dependen de la marca que RF-14 dé a las rutas de operador en `RUTAS` (P3): C10 mira solo rutas de
  la app y C12 recorre las `plataforma/…` por su patrón.
- **S3** · El orden de los correos de C4 es el de los pasos R1…R12, porque cada `emitir` espera su primer envío.
  Fuente: `01-spec-RF-25.md` S2.
- **S4** · `{fecha}` de `contrasena_cambiada` es «1 de diciembre de 2026» (R11 a las 09:11 de Santiago, `formatDateLong`).
  Fuente: `01-spec-RF-30.md` S1.
- **S5** · «Ana te invitó a Empresa Prueba»: `{invitador}` = nombre de quien invita, como en `01-spec-RF-08.md` C2.
- **S6** · Las 22 rutas de C12 = 3 de RF-15 + 18 de RF-16 + 1 de RF-17 (las 3 de `plataforma/operators` que cita RF-14 ya
  están entre las 18). Fuente: §3 de esas tres specs.

## 7. Preguntas abiertas
Todas técnicas o de coordinación entre specs de la tanda; ninguna bloquea esta spec. Las que dicen «antes del bloque k»
conviene resolverlas reescribiendo la spec del bloque antes de construirlo.
- P1 · `01-spec-RF-03.md` C1 exige que las rutas `sesion: false` sean «exactamente» las 5 de hoy; RF-06, RF-07, RF-08,
  RF-10 y RF-14 agregan rutas públicas, y solo `01-spec-RF-08.md` §4 parcha esa prueba (en el bloque 4). `GET plans`
  (bloque 5) la vuelve a romper · **Bloquea:** no · **Se resuelve con:** reescribir RF-03 C1 a «contiene» antes del bloque 1
  (Spec §1.2 RF-03 a solo pide casos para las rutas con sesión).
- P2 · Rutas con sesión sin archivo de casos de la matriz en su §4: las 4 de RF-04 (bloque 2) y las 3 de `notifications`
  de RF-25 (bloque 3; `01-spec-RF-27.md` §6 dice que esos casos «son de RF-25», y RF-25 no los tiene). RF-03 C4 queda en rojo
  en el gate de esos bloques · **Bloquea:** no · **Se resuelve con:** agregar `casos-sesiones.ts` al §4 de RF-04 y
  `casos-notificaciones.ts` al de RF-25 antes de construirlos; si no, los crea INT-1 (§4).
- P3 · Choque directo: `01-spec-RF-14.md` C21 pone `GET/POST plataforma/operators` y `DELETE plataforma/operators/:id` con
  `sesion: false`; `01-spec-RF-16.md` C1 exige las mismas rutas con «ninguno con `sesion: false`» · **Bloquea:** no ·
  **Se resuelve con:** la reescritura de RF-14 cuando llegue su respuesta (una marca de operador distinta de `sesion`, o
  `sesion: false` en RF-16 C1).
- P4 · `01-spec-RF-30.md` C11 pide que «Confirma tu correo» y «No pudimos cobrar tu plan» solo estén en
  `capabase_core/src/avisos/textos.ts`; RF-06 C15 pone «Confirma tu correo para continuar» en `cuentas/verificacion.ts` y
  RF-11 pone las franjas «Confirma tu correo» y «No pudimos cobrar tu plan» en `plataforma/cuenta.ts` · **Bloquea:** no ·
  **Se resuelve con:** reescribir el patrón de RF-30 C11 (p. ej. solo «Cerramos tus demás sesiones») antes del bloque 3.
- P5 · `01-spec-RF-03.md` C12, `01-spec-RF-04.md` C19 y `01-spec-RF-15.md` C19 piden `core.test.ts` y `privacidad.test.ts`
  sin cambios en el diff de la rama; `01-spec-RF-06.md` y `01-spec-RF-08.md` los cambian a propósito (RF-08 P2) ·
  **Bloquea:** no · **Se resuelve con:** quitar esos dos archivos de esos tres `git diff` (o medir solo «en verde»).
- P6 · Nadie arma el HTML de cada correo: RF-26 crea `htmlCorreo` y deja el texto del botón a RF-29/RF-30 (su P1); RF-30
  deja el HTML y el botón a RF-26; RF-25 llama `Correo.enviar` sin decir con qué `html`. Spec §1.7 RF-26 pide «un botón
  con el enlace» y la tabla de RF-30 no trae su texto · **Bloquea:** no (C4 no mide el botón) · **Se resuelve con:** una
  línea en Spec §1.7 (texto del botón por evento) y la spec de RF-25 o RF-26 (quién llama a `htmlCorreo`).
- P7 · C5 (ningún token guardado) y C6 (reintento) juntos: un correo de seguridad que falla se reintenta con el cuerpo
  guardado, que ya no lleva el enlace con token (`01-spec-RF-25.md` P1, `01-spec-RF-07.md` P2, `01-spec-RF-08.md` P3) ·
  **Bloquea:** no (C6 no mide el enlace del reintento) · **Se resuelve con:** Spec §1.3 RF-09 y §1.7 RF-25.
- P8 · `01-spec-RF-01.md` C9 mide que `capabase.ts` no crezca contra `origin/dev`, pero los bloques 3–7 le agregan
  cableado (`app.avisos`, `app.correo`, siembra de planes, `account`, soporte…) y el auditor lo mide sobre la tanda entera ·
  **Bloquea:** no · **Se resuelve con:** reescribir RF-01 C9 para medir solo el bloque 1, o aceptar que el cableado lo crezca.
- P9 · `cuenta_suspendida` y `cuenta_reactivada`: `01-spec-RF-29.md` C4 los deja sin apagar y `01-spec-RF-27.md` S1 dice que
  se pueden apagar mientras su P1 no se responda; C7 hace que las preferencias sigan al catálogo · **Bloquea:** no · **Se
  resuelve con:** Spec §1.7 RF-27 (qué eventos son «de cobro»).

## 8. Fuera de la Spec
- Pruebas de las pantallas a las que llevan los enlaces de los correos y de la consola `/plataforma`: tanda C (Spec §1.9).
- Métodos del SDK `capabase_core/src/client.ts` para las rutas nuevas: los pide el diseño §14, no la Spec.
