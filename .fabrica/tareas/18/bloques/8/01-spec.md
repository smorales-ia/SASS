# Spec · bloque 8/8 · integración (tarea 18)

Estado: LISTA
<!-- La compone scripts/fabrica/estado.mjs al empezar el bloque con las specs de la fase specs; no se edita a mano.
     Con varias RF, los criterios se citan con su RF: «INT-1 · C1». -->

- **Bloque:** 8/8 · **RF:** INT-1 · **Base:** no

---

<!-- 01-spec-INT-1.md -->
# Spec · tarea 18 · INT-1 · Integración de la tanda A (bloque 8)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 · **Tanda:** bloque 8/8 «integración» (INT-1)
- **Reescrita con las Respuestas del issue, primera y segunda ronda** (`issue.md:18-49`). Lo que cambia frente a la versión
  anterior: RF-27 · P1 (C7 deja de apoyarse en el supuesto S3 de RF-29), RF-14 · P3 (C18: sin `enlace` con Brevo), RF-26 · P1
  (C17 suma `botonCorreo`; C19 mide el producto en el HTML de `soporte_ingreso`), y tres criterios nuevos al final: C20
  (RF-14 · P2: invitación de operador con Brevo caído), C21 (RF-16 · P1: la baja conserva cobros y bitácora de plataforma) y
  C22 (RF-08 · P1: la invitación de otra empresa sobrevive a la baja de A). La numeración C1…C19 se conserva: otras specs de la
  tanda la citan.

## 1. Objetivo
Probar juntas, en el núcleo, las piezas que los bloques 1–7 construyen por separado: la cuenta que nace en `prueba`, la
verificación, la invitación aceptada, la recuperación que cierra sesiones, los correos que salen por Brevo con su texto fijo y
su botón, los que no se apagan, los límites del plan, la baja de la empresa (lo que borra y lo que conserva) y, con la consola,
el rechazo a una sesión de empresa, la suspensión y la reactivación, el alta de otro operador (también con el correo caído) y
la sesión de soporte. No agrega comportamiento: solo pruebas de integración (API, motor y correo simulado), sin pantallas.

## 2. Contexto (fuentes)
- Specs de la tanda (fuente de cada criterio; se citan por RF y Cn): `01-spec-RF-01.md` … `01-spec-RF-17.md`,
  `01-spec-RF-25.md` … `01-spec-RF-27.md`, `01-spec-RF-29.md` y `01-spec-RF-30.md`, todas `Estado: LISTA` y reescritas con
  las dos rondas de Respuestas. Sus numeraciones se conservan (cada una lo dice en su cabecera); las nuevas que se usan aquí:
  RF-08 C29, C30 · RF-14 C29, C30 · RF-16 C25, C26 · RF-25 C24, C25 · RF-29 C12.
- Spec §1.1 · RN-01, RN-02, RN-04, RN-06, RN-07, RN-08, RN-09 · Spec §1.2 · RF-01…RF-03 · Spec §1.3 · RF-04…RF-09 ·
  Spec §1.4 · RF-10…RF-13 · Spec §1.5 · RF-14…RF-17 · Spec §1.7 · RF-25…RF-27, RF-29, RF-30 y su tabla «Textos de avisos».
  Leídas por el mapa (`docs/brain/spec-mapa.md`); ninguna con ⚠. El texto fijo del mapa da a «RF-09» otro sentido; aquí manda
  la fila 59 de la Spec (tokens de un solo uso), como en la recepción.
- Skill `spec-factory` §Tanda (cuatro clases: navegación, permisos, estados, documentos) · referencia de la fábrica §Tanda (los
  tests de un bloque cerrado no se tocan).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre los tests co-ubicados de la skill
  `spec-factory`; se reporta); «la prueba del jurídico sigue en verde»; montos como texto canónico; textos sin signos de
  exclamación.
- Skill `stack-app` §Doppler y §Sentry: un secreto nunca en un log, un error ni un informe.
- ADR-002 · ADR-034 · ADR-010 · RO-26 (pnpm desde la raíz) · RO-45 (`.data/` no se sube) · RO-86 (datos inventados).
- Issue #18, «Notas» (`issue.md:16`): «Solo backend: API, motor y pruebas» · «Correo y Brevo con fetch simulado» ·
  «`capabase.ts` delega en ellos y no crece».
- **Respuestas, primera ronda** (`issue.md:18-35`, de `smorales-ia`):
  - INT-1 · P1 (`issue.md:22`): RF-03 C1 pasa a «contiene»; cada bloque suma sus públicas a la lista permitida → C10.
  - INT-1 · P2 (`issue.md:23`): `casos-sesiones.ts` es de RF-04 y `casos-notificaciones.ts` de RF-25 → fuera de §4; C10.
  - INT-1 · P3 (`issue.md:24`): las rutas del operador llevan `operador: true` en `RUTAS`, fuera de la matriz → C10, C12.
  - INT-1 · P4 (`issue.md:25`): la búsqueda de RF-30 mide solo cuerpos completos (C17 de aquí no busca frases cortas).
  - INT-1 · P5 (`issue.md:26`): `core.test.ts` y `privacidad.test.ts` solo tienen que pasar en verde → C15.
  - INT-1 · P6 (`issue.md:27`): `htmlCorreo` en todo correo y el texto del botón por evento → C4, C13, C18, C19.
  - INT-1 · P7 (`issue.md:28`): los correos con token no guardan enlace ni token en `avisos` y no se reintentan → C5, C6,
    C14, C18, C20.
  - INT-1 · P8 (`issue.md:29`): desde el bloque 2, `capabase.ts` crece solo con cableado → C17.
  - INT-1 · P9 (`issue.md:30`): qué eventos no se apagan → C7, C8, C13, C19.
  - RF-14 (`issue.md:21`): asunto y cuerpo de `alta_operador` → C18.
  - RF-09 · P5 (`issue.md:31`): un enlace nuevo del mismo tipo anula los anteriores → C6, C20.
  - RF-06 · P1 (`issue.md:32`): quien ya existía queda verificado (lo prueba `01-spec-RF-06.md` C18; aquí no cambia ningún Cn).
  - RF-27 · P3 (`issue.md:33`): `GET team` no devuelve `preferenciasAvisos` → C2.
  - RF-25 · P2 (`issue.md:34`): la baja borra `avisos`, `sesiones`, `tokens`, suscripción e invitaciones → C16, C21, C22.
- **Respuestas, segunda ronda** (`issue.md:38-49`):
  - RF-05 · P1 (`issue.md:39`) y RF-08 · PRIVACIDAD (`issue.md:40`): `capabase_core/docs/PRIVACIDAD.md` lo corrigen RF-04,
    RF-05 y RF-08; «INT-1 no toca `PRIVACIDAD.md`» → §3 NO; `privacidad.test.ts` en verde → C15.
  - RF-26 · P1 (`issue.md:41`): `htmlCorreo(asunto, cuerpo, boton?, producto?)` con el producto en todo HTML y los textos del
    botón en `botonCorreo` de `avisos/correo.ts` → C4, C17, C19.
  - RF-27 · P1 (`issue.md:42`): `apagable` por evento en `catalogo.ts`; `operador_pago_manual` fuera de las preferencias → C7.
  - RF-07 · P1 (`issue.md:43`): el máximo de 3 por hora cuenta tokens creados (lo prueba RF-07; aquí no cambia ningún Cn).
  - RF-08 · P1 (`issue.md:44`): la anulación de invitaciones vale solo dentro de la misma empresa → C22.
  - RF-14 · P1 (`issue.md:45`): las 3 rutas de `plataforma/operators` son de RF-14 → S5 (sin cambio de cifra).
  - RF-14 · P2 (`issue.md:46`): correo de alta de operador caído → 502 y el token se anula → C20.
  - RF-14 · P3 (`issue.md:47`): con Brevo la respuesta de la invitación nunca trae `enlace` → C18, C20.
  - RF-16 · P1 (`issue.md:48`): la baja no borra `cobros` ni `bitacora_plataforma`; la consola lista el cobro con `empresa`
    vacío → C21.
  - «Todas las demás preguntas abiertas: se acepta el supuesto» (`issue.md:49`).
- Pedido: sin adjuntos.

## 3. Alcance
**SÍ**
- Recorrido de una cuenta nueva: crear cuenta → suscripción en `prueba` con sus franjas → invitar rechazado sin correo
  verificado → verificar → invitar → aceptar la invitación → sesión de la persona invitada, sin las preferencias de nadie en
  `GET team` (une RF-04, RF-06, RF-08, RF-09, RF-11, RF-12, RF-27).
- Recuperación que cruza bloques: enlace de restablecimiento del admin → restablecer → todas las sesiones de esa persona
  cerradas → aviso `contrasena_cambiada` en la app y por correo (une RF-04, RF-07, RF-08, RF-25, RF-29, RF-30).
- Correos de la tanda por Brevo simulado: destinatario, asunto, cuerpo de la tabla de RF-30, botón de `botonCorreo` y nombre
  del producto en el HTML, en el orden en que los disparan los flujos; sin imágenes ni recursos remotos (une RF-06…RF-08,
  RF-25, RF-26, RF-29, RF-30).
- Ningún token en claro queda guardado en la base después del recorrido (une RF-07, RF-08, RF-09, RF-25).
- Correos que fallan: el de verificación queda `fallido` y no se reintenta; uno sin token (`contrasena_cambiada`) queda
  `pendiente` y el reintento lo envía; reenviar la verificación da un enlace nuevo que sirve (une RF-06, RF-25, RF-26, RF-30).
- Catálogo, textos y preferencias dicen lo mismo de cada evento, con `apagable` de la Respuesta RF-27 · P1 (une RF-27, RF-29,
  RF-30).
- Un evento que no se apaga sale por correo aunque la persona haya intentado apagarlo, disparado por un flujo real: cambio de
  contraseña, suspensión, reactivación e ingreso de soporte (une RF-04, RF-16, RF-17, RF-27, RF-30).
- Límite de miembros del plan con invitaciones pendientes y anuladas (une RF-08, RF-10, RF-11, RF-12).
- Permisos por rol (admin, editor, lector, sin sesión) en las rutas de la app que agregan los bloques 2–5; la sesión de una
  empresa en las rutas de la consola; la sesión de soporte en solo lectura.
- `RUTAS` final: las públicas de la app son exactamente las de hoy más las que suman los bloques 4 y 5; las de la consola
  llevan `operador: true`; la matriz de aislamiento completa pasa con todos los `casos-*.ts` (une RF-03 con RF-04,
  RF-06…RF-11, RF-14…RF-17, RF-25, RF-27).
- La baja de la empresa borra, junto con lo de hoy, sus `sesiones`, `tokens` (invitaciones y enlaces), `avisos` y
  suscripción, y no toca otra empresa ni la invitación que otra empresa hizo al mismo correo (une RF-04, RF-08, RF-09, RF-11,
  RF-25).
- La baja de la empresa conserva sus `cobros` y las filas de `bitacora_plataforma` que la nombran, y la consola sigue
  listando ese cobro con `empresa` vacío (une RF-16, RF-25).
- `capabase.ts` con los 7 bloques juntos no tiene lógica de ningún módulo nuevo (une RF-04, RF-06, RF-09, RF-12, RF-13,
  RF-14…RF-16, RF-25, RF-26, RF-30).
- Con la consola (bloques 6 y 7): las rutas `plataforma/…` rechazan la sesión de un usuario de empresa; suspender → solo
  lectura → reactivar, con avisos, correos y las dos bitácoras; la consola no expone tokens y no reintenta un correo con token;
  invitar a otro operador manda su correo por Brevo sin dejarlo en `avisos` ni devolver el enlace, y con Brevo caído responde
  502 y anula el enlace; entrar como soporte deja la sesión de solo lectura, la franja, la bitácora y el correo a los admins
  (une RF-11, RF-13…RF-17, RF-25, RF-26, RF-30).
- Toda la suite del núcleo, la del jurídico y el typecheck en verde con los 7 bloques juntos.
- Solo si C10 o C12 encuentran una ruta de la tanda sin su entrada en `RUTAS` o sin su marca: la entrada que falta en
  `capabase_core/src/api/rutas.ts` (§4).

**NO**
- Comportamiento nuevo: ninguna regla, ruta, texto ni estado que no esté en una spec de la tanda. Si para que dos bloques
  calcen falta una regla, es una pregunta (§7), no un cambio aquí.
- Rehacer un bloque o cambiar los tests de un bloque cerrado: los `capabase_core/test/*.test.ts` de los bloques 1–7,
  `capabase_core/test/aislamiento.test.ts` con su `PUBLICAS_PERMITIDAS`, los `casos-*.ts` (incluidos `casos-sesiones.ts` de
  RF-04 y `casos-notificaciones.ts` de RF-25, Respuesta INT-1 · P2) y `capabase_core/test/ayudantes/operador.ts` de RF-14
  (aquí solo se usa) (referencia de la fábrica §Tanda).
- `capabase_core/docs/PRIVACIDAD.md` (→ #18 RF-04, RF-05, RF-08, RF-16 y RF-25 · Spec §1.3, §1.5, §1.7; Respuesta RF-05 · P1:
  «INT-1 no toca `PRIVACIDAD.md`»).
- El envío del enlace de alta al arrancar, el TOTP y `CAPABASE_OPERADOR_IPS` (→ #18 RF-14 · Spec §1.5, bloque 6,
  `01-spec-RF-14.md` §3 SÍ): aquí la sesión de operador sale del ayudante de RF-14.
- Pantallas, enlaces entre pantallas y el SDK `capabase_core/src/client.ts` (Spec §1.9, tanda C sin número · recepción
  «Pedidos hermanos»; issue «Solo backend»). La pantalla de equipo mínima es de RF-08 y no se toca aquí.
- Tareas programadas (la tarea `avisos` que llamará a `avisos.reintentar` y la `limpieza` que borraría cobros y bitácora por
  plazo), cobro con proveedor y bienvenida (Spec §1.6, §1.7 RF-28, §1.8: tanda B sin número · recepción «Pedidos hermanos»):
  aquí `avisos.reintentar` se llama directo.
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`), dependencias nuevas, `package.json`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/test/integracion-cuentas.test.ts` | crear | C1…C11, C16 y C22 (bloques 1–5 juntos, sin consola) |
| `capabase_core/test/integracion-consola.test.ts` | crear | C12…C14 y C18…C21 (necesitan la sesión de operador de los bloques 6 y 7) |
| `capabase_core/src/api/rutas.ts` | modificar | solo si C10 o C12 encuentran una ruta de la tanda sin su entrada o sin `operador: true`; nada más |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un secreto · CE3
`brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio.** Todo inventado.

**Datos comunes de `capabase_core/test/integracion-cuentas.test.ts`** (C1…C11, C16 y C22): antes de crear el motor,
`vi.stubEnv` con `CAPABASE_APP_URL=https://app.prueba.test`, `CORREO_PROVEEDOR=brevo`,
`BREVO_API_KEY=clave-falsa-de-prueba`, `CORREO_REMITENTE=avisos@prueba.test` y `CAPABASE_PLAN_PRUEBA`,
`CAPABASE_DIAS_PRUEBA`, `CAPABASE_OPERADOR_EMAIL` y `CAPABASE_OPERADOR_IPS` vacíos (plan `profesional`, 14 días); `fetch`
simulado con `vi.stubGlobal` que responde 201 `{"messageId":"m-1"}` y anota cada llamada (también las que responde con
error); `Capabase` con `dataDir` = una carpeta temporal `<tmp>` (su `FileStore` queda en `<tmp>/db`), `secret: "s"` y un pack
de prueba con `branding.productName: "Producto Prueba"` y una plantilla; reloj con `vi.useFakeTimers({ toFake: ["Date"] })`
en T = `2026-12-01T12:00:00.000Z` (09:00 del 1 de diciembre en Santiago). Llamadas por `createHandlers(app)` con `Request`
estándar. **Correo** = llamada del `fetch` simulado a `https://api.brevo.com/v3/smtp/email`, con su cuerpo JSON; «esperar el
envío» = `vi.waitFor` sobre el `fetch` (hasta 1 s); **token de un correo** = grupo 1 de `/\?t=([A-Za-z0-9_-]{43})/` sobre su
`textContent`; **botones de un correo** = los `<a ` de su `htmlContent`, cada uno con su `href` (con `&amp;` leído como `&`) y
su texto. M2 = «Esta invitación venció o fue anulada. Pide a quien te invitó que la envíe de nuevo.» (`01-spec-RF-09.md`).

**El recorrido** (R1…R12, en este orden, sobre un motor nuevo; R1 y R2 en T y, desde R3, el reloj avanza 1 minuto antes de
cada paso): R1 `POST /api/auth/register { orgName: "Empresa Prueba", name: "Ana", email: "ana@prueba.test", password:
"secreta123" }` (cookie A1) · R2 `GET /api/account` con A1 · R3 `POST /api/team { email: "beto@prueba.test", name: "Beto",
role: "editor" }` con A1 · R4 `POST /api/auth/verify { token: <token del correo a ana@prueba.test> }` sin cookie · R5
`GET /api/account` con A1 · R6 el mismo `POST /api/team` de R3 · R7 `GET /api/auth/invitation/<token del correo a
beto@prueba.test>` sin cookie · R8 `POST /api/auth/invitation/<ese token>/accept { name: "Beto", password: "secreta456" }`
(cookie B1) · R9 `POST /api/auth/login { email: "beto@prueba.test", password: "secreta456" }` (cookie B2) · R10
`POST /api/team/<id de Beto>/reset-link` con A1 · R11 `POST /api/auth/reset { token: <token del correo «Crea una
contraseña nueva»>, password: "clave-nueva-1" }` sin cookie · R12 `POST /api/auth/login { email: "beto@prueba.test",
password: "clave-nueva-1" }` (cookie B3). **Cuenta base** = un motor nuevo con R1, R4, R6 y R8 hechos (Ana admin verificada
con A1, Beto editor con B1).

**Datos comunes de `capabase_core/test/integracion-consola.test.ts`** (C12…C14 y C18…C21; necesitan los bloques 6 y 7 en
`listo`, ver §6 S1), en un motor nuevo por criterio: los mismos de arriba con `new MemoryStore()` como `store` en vez de
`dataDir`; Ana registrada con R1 y verificada con R4; un trabajo de Ana creado con `POST /api/jobs { templateId: <id de la
plantilla>, name: "Trabajo Prueba" }` con A1 (201); la **cookie de operador** OP de «Operador Prueba»
(`operador@prueba.test`) que devuelve `entrarComoOperador(app, handlers, { email: "operador@prueba.test", nombre: "Operador
Prueba" })` de `capabase_core/test/ayudantes/operador.ts` (RF-14). M = `{ motivo: "Motivo de prueba" }`. Los correos se
cuentan por su `to[0].email` (los del ayudante, si hay, no cuentan). M7 = «No pudimos enviar el correo de acceso. Vuelve a
intentar en unos minutos.» y M1 = «Este enlace venció o ya se usó. Pide un enlace nuevo.» (`01-spec-RF-14.md`).

- **C1** · Dado un motor nuevo · Cuando se hacen R1…R5 · Entonces R1 responde 201 con `Set-Cookie`; R2 responde 200 con
  `estado: "prueba"`, `plan.id: "profesional"` y en `franjas` un ítem con `tipo: "correo_sin_verificar"` y
  `texto: "Confirma tu correo"` y otro con `tipo: "prueba"` y `texto: "Te quedan 14 días de prueba"`; R3 responde 403 con
  `error` = «Confirma tu correo para continuar» y no hubo correo a `beto@prueba.test`; R4 responde 200; y R5 trae
  `estado: "prueba"` y ningún ítem de `franjas` con `tipo: "correo_sin_verificar"`
  · **Integración:** estados (une RF-04 C3 · RF-06 C1, C3, C5 · RF-11 C2, C8)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C1 · cuenta nueva: prueba, verificación e invitar»
- **C2** · Dado R1…R5 hechos · Cuando se hacen R6, R7 y R8, y después `GET /api/auth/me` y `GET /api/auth/sessions` con B1,
  y `GET /api/team`, `GET /api/audit` y `GET /api/account` con A1 · Entonces R6 responde 201; R7 responde 200 con exactamente
  `{ empresa: "Empresa Prueba", invitador: "Ana", rol: "editor", email: "beto@prueba.test" }`; R8 responde 201 con
  `Set-Cookie`; `auth/me` trae `user.role: "editor"`, `user.correoVerificado: true` y `org.id` = la empresa de Ana;
  `auth/sessions` trae 1 ítem con `actual: true`; `team` trae en `miembros` a `beto@prueba.test`, `invitaciones: []` y su
  texto no contiene `preferenciasAvisos` ni `passwordHash`; `audit` trae una entrada «persona invitada» con detalle
  `beto@prueba.test (editor)`; y `account` trae `uso.miembros: 2`
  · **Respuesta:** issue.md §Respuestas RF-27 · P3
  · **Integración:** estados (une RF-08 C1, C4, C5, C12 · RF-06 C12 · RF-04 C8 · RF-11 C10 · RF-27 C13)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C2 · la invitación aceptada deja una persona verificada con sesión»
- **C3** · Dado R1…R9 hechos · Cuando se llama `GET /api/auth/sessions` con B1, se hacen R10, R11 y R12, y después
  `GET /api/auth/me` con B1, con B2 y con A1, `GET /api/auth/sessions` y `GET /api/notifications` con B3 y `GET /api/audit`
  con A1 · Entonces la primera `auth/sessions` trae 2 ítems; R10 responde 200 sin la clave `temporaryPassword`; R11 responde
  200 sin `Set-Cookie`; `auth/me` con B1 y con B2 responde 401 con `error` = «Tu sesión terminó. Vuelve a entrar.» y con A1
  responde 200; R12 responde 200; `auth/sessions` con B3 trae exactamente 1 ítem; `notifications` con B3 trae un ítem con
  `evento: "contrasena_cambiada"` y `unread` ≥ 1; y `audit` trae una entrada «acceso restablecido» cuyo detalle contiene
  `beto@prueba.test`
  · **Integración:** estados (une RF-08 C17 · RF-07 C6, C7 · RF-04 C8, C15 · RF-25 C9 · RF-29 C2, C3)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C3 · restablecer cierra las sesiones de la persona y la avisa»
- **C4** · Dado el recorrido R1…R12 hecho y esperado el envío · Cuando se leen los correos en orden · Entonces son exactamente
  4, con (`to[0].email`, `subject`) = (`ana@prueba.test`, «Confirma tu correo»), (`beto@prueba.test`, «Ana te invitó a
  Empresa Prueba»), (`beto@prueba.test`, «Crea una contraseña nueva») y (`beto@prueba.test`, «Tu contraseña cambió»); cada uno
  con método `POST`, cabecera `api-key` = `clave-falsa-de-prueba` y `sender.email` = `avisos@prueba.test`; el `textContent`
  del 1.º contiene «Hola Ana. Para confirmar tu correo en Producto Prueba, usa este enlace:
  https://app.prueba.test/acceso/verificar?t=<su token>. Vence en 24 horas.»; el del 2.º contiene
  `https://app.prueba.test/acceso/invitacion?t=` seguido de su token y «Vence en 7 días.»; el del 3.º contiene
  `https://app.prueba.test/acceso/restablecer?t=` seguido de su token y «Vence en 1 hora.»; el del 4.º contiene «La contraseña
  de tu cuenta en Producto Prueba cambió el 1 de diciembre de 2026. Cerramos tus demás sesiones. Si no fuiste tú, escríbenos
  respondiendo este correo.»; los tres primeros tienen exactamente un botón cada uno, con `href` = el enlace de su
  `textContent` y texto «Confirmar mi correo», «Aceptar invitación» y «Crear contraseña nueva», en ese orden; el 4.º no tiene
  botones; el `htmlContent` de los 4 contiene «Producto Prueba» y no contiene (sin distinguir mayúsculas) `<img`, `<script` ni
  `src=`; y ningún `subject` ni `textContent` contiene `{`, `}`, `!` ni `¡`
  · **Respuesta:** issue.md §Respuestas INT-1 · P6 y RF-26 · P1
  · **Integración:** documentos (une RF-06 C1, C21 · RF-08 C2, C17 · RF-07 C7 · RF-25 C16, C24 · RF-26 C5, C11, C12, C15,
  C16 · RF-29 C3 · RF-30 C2, C8 · RF-09 C10)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C4 · los correos de la tanda salen por Brevo con su texto y su botón»
- **C5** · Dado el recorrido R1…R12 hecho y los 3 tokens de los correos 1.º, 2.º y 3.º de C4 · Cuando se leen todos los
  archivos bajo `<tmp>` · Entonces ningún archivo contiene ninguno de los 3 tokens ni el texto `?t=`, y el SHA-256 en
  hexadecimal de cada token (`createHash("sha256").update(t).digest("hex")`) aparece en al menos un archivo
  · **Respuesta:** issue.md §Respuestas INT-1 · P7
  · **Integración:** documentos (une RF-09 C2 · RF-07 C5 · RF-08 C3 · RF-25 C17 · RF-06 C20)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C5 · ningún token en claro queda en la base»
- **C6** · Dado un motor nuevo y el `fetch` simulado respondiendo 500 a toda llamada · Cuando se hace R1 en T; con el reloj en
  T + 2 min, Ana con A1 llama `POST /api/auth/password { current: "secreta123", next: "clave-nueva-2" }`; se lee la colección
  `avisos` (`app.store.collection("avisos").find()`); el `fetch` pasa a responder 201, el reloj va a T + 3 h y se llama
  `await app.avisos.reintentar(new Date())`; y en T + 3 h Ana con A1 llama `POST /api/auth/verify/resend`, después
  `POST /api/auth/verify` sin cookie con el token del correo nuevo y después `GET /api/auth/me` con A1 · Entonces R1 y el
  cambio de contraseña responden 201 y 200; antes del reintento hay un registro `evento: "verificar_correo"`,
  `canal: "correo"`, `estado: "fallido"`, `intentos: 1` y otro `evento: "contrasena_cambiada"`, `canal: "correo"`,
  `estado: "pendiente"`, `intentos: 1`, ambos con un `error` que contiene `respondió 500` y no contiene
  `clave-falsa-de-prueba` ni `ana@prueba.test`, y el `JSON.stringify` de la colección no contiene `?t=`; el reintento agrega
  exactamente 1 correo, a `ana@prueba.test` con `subject` «Tu contraseña cambió», y deja ese registro en `estado: "enviado"` y
  el de `verificar_correo` en `fallido`; `resend` responde 200 y agrega 1 correo a `ana@prueba.test` con `subject` «Confirma
  tu correo» cuyo token es distinto del token del correo de R1; `auth/verify` responde 200; y `auth/me` trae
  `user.correoVerificado: true`
  · **Respuesta:** issue.md §Respuestas INT-1 · P7 y RF-09 · P5
  · **Integración:** documentos (une RF-06 C8, C11 · RF-25 C5, C6, C7, C18 · RF-26 C6 · RF-30 C11 · RF-04 C12 · RN-09)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C6 · un correo con token que falla no se reintenta y uno sin token sí»
- **C7** · Dado `catalogoAvisos` de `capabase_core/src/avisos/catalogo.ts`, `TEXTOS_AVISOS` de
  `capabase_core/src/avisos/textos.ts` y la cuenta base · Cuando se compara cada evento de los dos módulos y Ana llama
  `GET /api/notifications/preferences` con A1 · Entonces las claves de los dos módulos son las mismas 17; para cada evento,
  `catalogoAvisos[e].asunto === TEXTOS_AVISOS[e].asunto` y `catalogoAvisos[e].cuerpo === TEXTOS_AVISOS[e].cuerpo`; los eventos
  con `apagable: true` en `catalogoAvisos` son exactamente `bienvenida`, `bienvenida_recordatorio`, `prueba_por_terminar`,
  `cuota_80`, `cuota_100` y `trabajo_listo`, y los 11 restantes tienen `apagable: false` (incluido `operador_pago_manual`);
  los `evento` de `items` son exactamente los del catálogo con `"correo"` en `canales` y `destinatarios` distinto de
  `"operadores"`, y entre ellos no está `operador_pago_manual`; en cada ítem `bloqueado === !catalogoAvisos[evento].apagable`;
  los ítems con `bloqueado: true` son exactamente `verificar_correo`, `recuperar_contrasena`, `contrasena_cambiada`,
  `invitacion`, `pago_recibido`, `pago_fallido`, `prueba_terminada`, `cuenta_suspendida`, `cuenta_reactivada` y
  `soporte_ingreso`; y los de `bloqueado: false`, exactamente `prueba_por_terminar`, `cuota_80`, `cuota_100`,
  `trabajo_listo`, `bienvenida` y `bienvenida_recordatorio`
  · **Respuesta:** issue.md §Respuestas INT-1 · P9 y RF-27 · P1 (segunda ronda)
  · **Integración:** documentos (une RF-27 C1 · RF-29 C1, C3, C4, C5, C12 · RF-30 C1)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C7 · catálogo, textos y preferencias dicen lo mismo»
- **C8** · Dado la cuenta base, esperado el envío · Cuando Ana llama `PUT /api/notifications/preferences
  { "correo": { "contrasena_cambiada": false } }` con A1 y después `POST /api/auth/password { current: "secreta123",
  next: "clave-nueva-2" }` con A1 · Entonces el `PUT` responde 200 con el ítem `contrasena_cambiada` en `correo: true` y
  `bloqueado: true`; el `POST` responde 200; y tras esperar el envío hay un correo nuevo a `ana@prueba.test` con `subject` «Tu
  contraseña cambió»
  · **Respuesta:** issue.md §Respuestas INT-1 · P9 y RF-27 · P1
  · **Integración:** documentos (une RF-27 C4, C8 · RF-04 C12 · RF-30 C8 · RF-26 C5)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C8 · un aviso de seguridad llega aunque se intente apagar»
- **C9** · Dado `vi.stubEnv("CAPABASE_PLAN_PRUEBA", "inicial")` antes de crear el motor y la cuenta base (2 personas) ·
  Cuando Ana, con A1, llama `POST /api/team { email: "carla@prueba.test", role: "lector" }`, luego
  `POST /api/team { email: "dario@prueba.test", role: "lector" }`, luego `DELETE /api/team/invitations/<id de la de Carla>`,
  luego `GET /api/auth/invitation/<token del correo a carla@prueba.test>` sin cookie, luego otra vez el `POST /api/team` de
  Dario y por último `GET /api/account` · Entonces el primero responde 201; el segundo 402 con cuerpo `{ "error": "Tu plan
  permite 3 personas. Cambia de plan o quita a alguien para invitar.", "code": "limite_miembros" }` y sin correo a
  `dario@prueba.test`; el `DELETE` 200; el `GET` de la invitación 410; el segundo de Dario 201; y `account` trae
  `limites: { trabajosMes: 30, miembros: 3 }` y `uso.miembros: 3`
  · **Integración:** estados (une RF-12 C6, C7 · RF-08 C14 · RF-10 semilla `inicial` · RF-11 C3, C10)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C9 · el límite de miembros cuenta invitaciones pendientes y anuladas»
- **C10** · Dado `RUTAS` de `capabase_core/src/api/rutas.ts` con los 7 bloques construidos · Cuando la prueba busca sus
  entradas · Entonces las entradas con `sesion: false` y sin `operador: true` son exactamente `GET health`, `GET pack`,
  `POST auth/login`, `POST auth/register`, `POST auth/logout`, `POST auth/verify`, `POST auth/forgot`, `POST auth/reset`,
  `GET auth/invitation/:token`, `POST auth/invitation/:token/accept` y `GET plans`; trae con `sesion: true` y sin
  `operador: true` `GET auth/sessions`, `DELETE auth/sessions/:id`, `POST auth/sessions/close-others`, `POST auth/password`,
  `POST auth/verify/resend`, `GET notifications`, `POST notifications/:id/read`, `POST notifications/read-all`,
  `GET notifications/preferences`, `PUT notifications/preferences`, `POST team/invitations/:id/resend`,
  `DELETE team/invitations/:id`, `POST team/:id/reset-link` y `GET account`; ninguna entrada `POST team/:id/reset-password`;
  y ninguna entrada cuyo `patron` empieza con `plataforma/` carece de `operador: true`. Además,
  `pnpm --filter @capabase/core exec vitest run aislamiento --reporter=verbose` desde la raíz sale con código 0 (RF-03 C1 no
  encuentra públicas fuera de `PUBLICAS_PERMITIDAS` y C4 no encuentra ruta con sesión de empresa sin caso ni caso sin ruta,
  con `FileStore` y `PostgresStore`)
  · **Respuesta:** issue.md §Respuestas INT-1 · P1, P2 y P3
  · **Integración:** permisos (une RF-03 C1, C4, C5 · RF-04 C20 · RF-06 C13, C14 · RF-07 C15 · RF-08 C20 · RF-10 C11 ·
  RF-11 C13 · RF-14 C25 · RF-25 C20 · RF-27 C11, C12)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C10 · RUTAS trae las rutas de toda la tanda con su marca» y el comando, código 0
- **C11** · Dado la cuenta base y Eva (`eva@prueba.test`, rol `lector`, `correoVerificado: true`, `hashPassword("secreta789")`)
  insertada directo en `users` de la empresa de Ana, con su cookie E1 de `POST /api/auth/login` · Cuando Beto (B1) y Eva (E1)
  llaman `POST /api/team { email: "x@prueba.test", role: "lector" }` y `POST /api/team/<id de Ana>/reset-link`; Ana, Beto y
  Eva llaman `GET /api/notifications`, `GET /api/notifications/preferences`, `GET /api/account` y `GET /api/auth/sessions`; y
  esas cuatro se llaman sin cookie ni `Authorization` · Entonces las 4 llamadas de Beto y Eva a `team` responden 403 con
  `error` = «Tu rol no permite esta acción» y el número de correos del `fetch` simulado no cambia con ellas; las 12 con sesión
  responden 200; y las 4 sin sesión responden 401 con `error` = «Tu sesión terminó. Vuelve a entrar.»
  · **Integración:** permisos (une RF-08 C15 · RF-25 C13, C14 · RF-27 C9, C10 · RF-11 C11 · RF-04 C17)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C11 · lo que ve y hace cada rol de la app»
- **C12** · Dado lo común de la consola y el token de `POST /api/auth/login` de Ana · Cuando se leen las entradas de `RUTAS`
  cuyo `patron` empieza con `plataforma/`, y se llama cada una que no empieza con `plataforma/auth/` (`:id` cambiado por el id
  de la empresa de Ana y cualquier otro `:nombre` por `x_no_existe`, cuerpo `{}`) dos veces: con A1 como cookie y con
  `Authorization: Bearer <token de Ana>`; y se llaman `GET /api/plataforma/summary` con OP y `GET /api/auth/me` con el valor de
  OP puesto en la cookie `sessionCookieName(app.pack.id)` · Entonces las entradas `plataforma/` son exactamente 27, todas con
  `operador: true`: 5 que empiezan con `plataforma/auth/`, con `sesion: false`, y 22 con `sesion: true`; las 44 llamadas con la
  sesión de Ana responden 401 con `error` = «Tu sesión terminó. Vuelve a entrar.» y ningún cuerpo contiene «Empresa Prueba»
  ni `porEstado`; `summary` con OP responde 200 con `porEstado.prueba` = 1; y `auth/me` con el valor de OP responde 401
  · **Respuesta:** issue.md §Respuestas INT-1 · P3 y RF-14 · P1
  · **Integración:** permisos (une RF-14 C17, C25 · RF-15 C1, C11 · RF-16 C1, C2 · RF-17 C14, C16)
  · **Verifica:** `capabase_core/test/integracion-consola.test.ts` › «C12 · la consola rechaza la sesión de una empresa»
- **C13** · Dado lo común de la consola y Ana con A1 que llamó `PUT /api/notifications/preferences { "correo": {
  "cuenta_suspendida": false, "cuenta_reactivada": false } }` · Cuando el operador llama
  `POST /api/plataforma/orgs/<id de Ana>/suspend` con M; Ana con A1 llama `POST /api/jobs` (mismo cuerpo), `GET /api/jobs`,
  `GET /api/account` y `GET /api/notifications`; el operador llama `GET /api/plataforma/orgs?estado=suspendida` y
  `POST /api/plataforma/orgs/<id de Ana>/reactivate` con M; Ana llama otra vez `POST /api/jobs` y `GET /api/account` y después
  `GET /api/audit`; el operador llama `GET /api/plataforma/audit`; y se espera el envío · Entonces el `PUT` responde 200 con
  esos dos ítems en `correo: true` y `bloqueado: true`; `suspend` responde 200; el primer `POST jobs` 402 con cuerpo
  `{ "error": "Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.",
  "code": "cuenta_suspendida" }`; `GET jobs` 200 con un texto que contiene el id del trabajo de Ana; el primer `account` trae
  `estado: "suspendida"`, `motivoSuspension: "operador"` y un ítem de `franjas` con `tipo: "suspendida"` y ese mismo texto;
  `notifications` trae un ítem con `evento: "cuenta_suspendida"`; la lista de la consola tiene exactamente un ítem, de
  `nombre` «Empresa Prueba»; `reactivate` responde 200; el segundo `POST jobs` 201; el segundo `account` trae
  `estado: "activa"` y ningún ítem de `franjas` con `tipo: "suspendida"`; `audit` trae al menos 2 entradas cuyo detalle
  contiene «Motivo de prueba» y cuyo `by` contiene «Operador Prueba»; `plataforma/audit` trae una entrada con
  `accion: "suspend"` y otra con `accion: "reactivate"`, ambas con `orgId` = la empresa de Ana; y hubo, en ese orden, un correo
  a `ana@prueba.test` con `subject` «Tu cuenta quedó suspendida», cuyo `textContent` contiene «quedó suspendida (Motivo de
  prueba)» y cuyo único botón tiene texto «Abrir Producto Prueba» y `href` `https://app.prueba.test/configuracion/plan`, y otro
  con `subject` «Tu cuenta está activa», sin botones
  · **Respuesta:** issue.md §Respuestas INT-1 · P6, P9 y RF-27 · P1
  · **Integración:** estados (une RF-16 C3, C4, C5 · RF-13 C1, C3, C6 · RF-11 C7 · RF-15 C5 · RF-25 C9, C16 · RF-27 C4 ·
  RF-29 C2, C4 · RF-30 C2 · RF-26 C5, C15 · RN-02 · RN-04)
  · **Verifica:** `capabase_core/test/integracion-consola.test.ts` › «C13 · suspender deja solo lectura, reactivar la devuelve y ambos avisan»
- **C14** · Dado lo común de la consola, el `fetch` simulado cambiado para responder 500, Ana con A1 que llamó
  `POST /api/team { email: "beto@prueba.test", role: "editor" }` (201), el `fetch` vuelto a responder 201, y los tokens del
  correo de verificación de Ana y del correo (fallido) a Beto · Cuando el operador llama `GET /api/plataforma/orgs/<id de Ana>`,
  `GET /api/plataforma/notifications?estado=fallido` y `POST /api/plataforma/notifications/<id del ítem de evento invitacion de
  esa lista>/retry` · Entonces las dos primeras responden 200; la primera trae en `avisos` ítems con `evento`
  `verificar_correo` e `invitacion`, cada ítem con claves dentro de `["canal", "error", "estado", "evento", "fecha", "id",
  "intentos"]`; la segunda trae un ítem con `evento: "invitacion"` y `estado: "fallido"`, y ningún ítem con la clave `cuerpo`
  ni `clave`; el `retry` responde 409, el `fetch` no suma llamadas y ese aviso sigue `fallido`; y el texto de ninguna de las
  tres respuestas contiene alguno de los dos tokens ni `https://app.prueba.test/acceso/`
  · **Respuesta:** issue.md §Respuestas INT-1 · P7
  · **Integración:** documentos (une RF-15 C8 · RF-16 C20, C22 · RF-06 C1 · RF-08 C2, C26 · RF-25 C18 · RF-09)
  · **Verifica:** `capabase_core/test/integracion-consola.test.ts` › «C14 · la consola no expone los enlaces con token ni los reintenta»
- **C15** · Dado los 7 bloques y este construidos · Cuando se corren desde la raíz (antes, `test -d node_modules || pnpm
  install --frozen-lockfile`) `pnpm --filter @capabase/core test`, `pnpm --filter capausuario_nicho_juridico test`,
  `pnpm typecheck` y
  `git diff origin/dev...HEAD -- capabase_core/test/api.test.ts capabase_core/test/plantillas.test.ts capabase_core/test/postgres-store.test.ts capabase_core/test/s3-storage.test.ts ':(exclude).fabrica'`
  · Entonces los tres primeros terminan con código 0 (incluidas `core.test.ts` y `privacidad.test.ts`, que solo tienen que
  pasar), la salida de vitest del núcleo trae `integracion-cuentas.test.ts` y `integracion-consola.test.ts` sin «failed», y el
  cuarto no imprime nada
  · **Respuesta:** issue.md §Respuestas INT-1 · P5 y RF-05 · P1
  · **Integración:** estados (une el «suite en verde» de cada spec de la tanda: RF-01 C10 · RF-02 C13 · RF-03 C12 · RF-04
  C19 · RF-06 C17 · RF-08 C22, C24 · RF-12 C10 · RF-13 C9 · RF-14 C28 · RF-15 C19 · RF-17 C19)
  · **Verifica:** los cuatro comandos: código 0 en los tres primeros y el cuarto sin salida
- **C16** · (en `integracion-cuentas.test.ts`) Dado el recorrido R1…R10 hecho (Beto con B1 y B2, y un enlace de
  restablecimiento sin usar, token tr), Ana con A1 que invitó a `carla@prueba.test` con
  `POST /api/team { email: "carla@prueba.test", role: "lector" }` (token tc), otra empresa registrada con
  `POST /api/auth/register { orgName: "Otra Empresa", name: "Olga", email: "olga@prueba.test", password: "secreta321" }`
  (cookie O1), y una foto de los registros de `sesiones`, `tokens`, `avisos` y `suscripciones`
  (`app.store.collection(<nombre>).find()`) cuyo `JSON.stringify` contiene el id de la empresa de Olga o el id de Olga ·
  Cuando Ana llama `DELETE /api/org { "confirmacion": "Empresa Prueba" }` con A1, se toma de nuevo la foto de Olga y después
  se llaman `GET /api/auth/invitation/<tc>` y `POST /api/auth/reset { token: tr, password: "clave-nueva-3" }` sin cookie,
  `GET /api/auth/me` con B1 y `GET /api/auth/me` y `GET /api/account` con O1 · Entonces el `DELETE` responde 200; el
  `JSON.stringify` de `find()` de cada una de las cuatro colecciones no contiene el id de la empresa de Ana, el id de Ana, el id
  de Beto ni `carla@prueba.test`; la foto de Olga es igual (`toEqual`) a la de antes y no está vacía en ninguna de las cuatro;
  la invitación y el restablecimiento responden 410; `auth/me` con B1 responde 401; y con O1, `auth/me` responde 200 y
  `account` 200 con `estado: "prueba"`
  · **Respuesta:** issue.md §Respuestas RF-25 · P2
  · **Integración:** estados (une RF-04 C22 · RF-08 C27 · RF-09 C16, C17 · RF-11 §3 «`DELETE org`» · RF-25 C19)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C16 · la baja borra lo de la empresa en las colecciones nuevas y no toca otra»
- **C17** · Dado los 7 bloques y este construidos · Cuando se corre desde la raíz
  `grep -cE 'createHash|htmlCorreo|botonCorreo|textoAviso|formatDateLong|Confirma tu correo|Tu plan permite|Tu cuenta está suspendida|Este enlace venció|"(sesiones|tokens|avisos|suscripciones|operadores|cobros|planes|bitacora_plataforma)"' capabase_core/src/engine/capabase.ts`
  · Entonces imprime `0` (hoy también: el mismo patrón no tiene coincidencias en ese archivo, medido con Grep): el motor no
  arma tokens, correos, botones, textos ni fechas de avisos, no lleva los mensajes de los bloques y no abre sus colecciones;
  solo crea los módulos y delega (grep porque mide dónde vive la lógica, no un comportamiento)
  · **Respuesta:** issue.md §Respuestas INT-1 · P8 y RF-26 · P1 (`botonCorreo` vive en `avisos/correo.ts`)
  · **Integración:** estados (une RF-04 C18 · RF-06 C15, C16 · RF-09 C13 · RF-12 §4 · RF-13 C8, C10 · RF-14 C26 · RF-15 C18 ·
  RF-16 C25 · RF-25 C22, C25 · RF-30 C13)
  · **Verifica:** ese comando, salida `0`
- **C18** · (en `integracion-consola.test.ts`) Dado lo común de la consola · Cuando el operador llama
  `POST /api/plataforma/operators { email: "otro.operador@prueba.test" }` con OP, se espera el envío y, con el token de ese
  correo, se llama `GET /api/plataforma/auth/setup/<token>` sin cookie y el operador llama `GET /api/plataforma/audit` ·
  Entonces la invitación responde 201, su cuerpo no trae la clave `enlace` y su texto no contiene el token; hay exactamente 1
  correo a `otro.operador@prueba.test`, con `subject` «Tu acceso a la consola de Producto Prueba», `textContent` que contiene
  «Te dieron acceso a la consola de Producto Prueba. Crea tu contraseña y configura tu app de autenticación en
  https://app.prueba.test/plataforma/alta?t=<su token>. Vence en 24 horas.» y un único botón con texto «Crear mi acceso» y
  `href` = ese enlace; `setup` responde 200 con `email: "otro.operador@prueba.test"`; el `JSON.stringify` de
  `app.store.collection("avisos").find()` no contiene `otro.operador@prueba.test` ni el token; el de
  `app.store.collection("tokens").find()` no contiene el token y sí su SHA-256 en hexadecimal; y `plataforma/audit` trae una
  fila sin `orgId` con el nombre «Operador Prueba»
  · **Respuesta:** issue.md §Respuestas RF-14, RF-14 · P3, INT-1 · P6 y P7
  · **Integración:** documentos (une RF-14 C8, C20 · RF-16 C24 · RF-09 C2, C10 · RF-26 C5, C11, C15)
  · **Verifica:** `capabase_core/test/integracion-consola.test.ts` › «C18 · invitar a otro operador manda su correo por Brevo sin dejarlo en avisos»
- **C19** · (en `integracion-consola.test.ts`) Dado lo común de la consola y Ana con A1 que llamó
  `PUT /api/notifications/preferences { "correo": { "soporte_ingreso": false } }` · Cuando el operador llama
  `POST /api/plataforma/orgs/<id de Ana>/impersonate { motivo: "Revisar un trabajo con error" }` con OP (cookie de soporte S);
  con S se llaman `GET /api/auth/me`, `GET /api/jobs`, `GET /api/account`, `POST /api/jobs` (mismo cuerpo) y
  `POST /api/team { email: "x@prueba.test", role: "lector" }`; Ana con A1 llama `GET /api/audit` y `GET /api/notifications`; y
  se espera el envío · Entonces el `PUT` responde 200 con `soporte_ingreso` en `correo: true` y `bloqueado: true`;
  `impersonate` responde 200 con un `Set-Cookie` que empieza con `sessionCookieName(app.pack.id) + "="`; con S, `auth/me`
  responde 200 con `user.role: "lector"` y `org.id` = la empresa de Ana, `GET jobs` 200 con un texto que contiene el id del
  trabajo de Ana, `account` 200 con un ítem de `franjas` de `tipo: "soporte"` cuyo `texto` empieza con «Sesión de soporte de
  Operador Prueba · solo lectura · termina a las », y `POST jobs` y `POST team` 403 con `error` = «Tu rol no permite esta
  acción»; `audit` de Ana trae una entrada «ingreso de soporte» con `by` = «Operador Prueba» y detalle que contiene «Revisar un
  trabajo con error»; `notifications` de Ana trae un ítem con `evento: "soporte_ingreso"`; y hay exactamente 1 correo a
  `ana@prueba.test` con `subject` «Ingreso de soporte en tu cuenta», `textContent` que contiene «Operador Prueba ingresó a
  Empresa Prueba en modo solo lectura el 1 de diciembre de 2026 por este motivo: Revisar un trabajo con error.», sin botones y
  con un `htmlContent` que contiene «Producto Prueba»
  · **Respuesta:** issue.md §Respuestas INT-1 · P6, P9, RF-27 · P1 y RF-26 · P1
  · **Integración:** permisos (une RF-17 C1, C2, C3, C6, C8, C10, C12 · RF-11 · RF-04 · RF-27 C4 · RF-29 C4 · RF-26 C11,
  C16)
  · **Verifica:** `capabase_core/test/integracion-consola.test.ts` › «C19 · soporte entra en solo lectura, queda en la bitácora y avisa aunque se intente apagar»
- **C20** · (en `integracion-consola.test.ts`) Dado lo común de la consola y, después del ayudante, el `fetch` simulado
  cambiado para responder 500 · Cuando el operador llama `POST /api/plataforma/operators { email: "otro.operador@prueba.test" }`
  con OP (t1 = el token de la llamada del `fetch` a ese correo, que respondió 500); se lee `app.store.collection("avisos").find()`;
  el `fetch` vuelve a responder 201; el operador repite el mismo `POST` (t2 = el token de su correo); y se llaman
  `GET /api/plataforma/auth/setup/<t1>` y `GET /api/plataforma/auth/setup/<t2>` sin cookie · Entonces el primer `POST`
  responde 502 con `error` = M7 y su texto no contiene t1; el `JSON.stringify` de esa lectura de `avisos` no contiene
  `otro.operador@prueba.test` ni t1; el segundo `POST` responde 201 sin la clave `enlace` en el cuerpo; t2 es distinto de t1;
  `setup/<t1>` responde 410 con `error` = M1; y `setup/<t2>` responde 200 con `email: "otro.operador@prueba.test"`
  · **Respuesta:** issue.md §Respuestas RF-14 · P2, RF-14 · P3 e INT-1 · P7
  · **Integración:** documentos (une RF-14 C21, C29 · RF-26 C6 · RF-09 · RF-16 C24)
  · **Verifica:** `capabase_core/test/integracion-consola.test.ts` › «C20 · invitar a otro operador con Brevo caído responde 502 y anula el enlace»
- **C21** · (en `integracion-consola.test.ts`) Dado lo común de la consola · Cuando el operador llama
  `POST /api/plataforma/orgs/<id de Ana>/payments { monto: "45000", fecha: "2026-11-30", medio: "transferencia", periodo:
  "2026-12", motivo: "Motivo de prueba" }` y `POST /api/plataforma/orgs/<id de Ana>/extend-trial { dias: 7, motivo: "Motivo
  de prueba" }` con OP; se toma una foto (`structuredClone`) de `app.store.paraEmpresa(<id de Ana>).collection("cobros").find()`
  y de `app.store.collection("bitacora_plataforma").find()`; Ana llama `DELETE /api/org { "confirmacion": "Empresa Prueba" }`
  con A1; y después el operador llama `GET /api/plataforma/payments` y `GET /api/plataforma/audit` y se llama
  `GET /api/auth/me` con A1 · Entonces `payments` responde 201 y `extend-trial` 200; el `DELETE` responde 200; los cobros de
  Ana y la bitácora de plataforma son iguales (`toEqual`) a la foto, con exactamente 1 cobro de `monto` estrictamente igual
  (`===`) a `"45000"`; `GET plataforma/payments` responde 200 con un ítem de `monto: "45000"` y `empresa: ""`;
  `GET plataforma/audit` responde 200 con una entrada `accion: "payments"` y otra `accion: "extend-trial"`, ambas con `orgId` =
  la empresa de Ana; el `JSON.stringify` de la bitácora de plataforma no contiene `ana@prueba.test`; el `JSON.stringify` de
  `find()` de `sesiones`, `tokens`, `avisos` y `suscripciones` (`app.store.collection(<nombre>)`) no contiene el id de la
  empresa de Ana; y `auth/me` con A1 responde 401
  · **Respuesta:** issue.md §Respuestas RF-16 · P1 y RF-25 · P2
  · **Integración:** estados (une RF-16 C8, C9, C25, C26 · RF-25 C19 · RF-04 C22 · RF-09 C16, C17 · RF-11)
  · **Verifica:** `capabase_core/test/integracion-consola.test.ts` › «C21 · la baja borra lo de la empresa y conserva sus cobros y la bitácora de plataforma»
- **C22** · (en `integracion-cuentas.test.ts`) Dado la cuenta base, otra empresa registrada con
  `POST /api/auth/register { orgName: "Otra Empresa", name: "Olga", email: "olga@prueba.test", password: "secreta321" }`
  (cookie O1) y verificada con `POST /api/auth/verify { token: <token del correo a olga@prueba.test> }` · Cuando Ana con A1
  llama `POST /api/team { email: "carla@prueba.test", role: "lector" }` (token ta, del correo «Ana te invitó a Empresa
  Prueba»); Olga con O1 llama `POST /api/team { email: "carla@prueba.test", role: "editor" }` (token to, del correo «Olga te
  invitó a Otra Empresa»); se llaman `GET /api/auth/invitation/<ta>` y `GET /api/auth/invitation/<to>` sin cookie; Ana llama
  `DELETE /api/org { "confirmacion": "Empresa Prueba" }` con A1; se llaman otra vez las dos `GET /api/auth/invitation/…`; y
  después `POST /api/auth/invitation/<to>/accept { name: "Carla", password: "secreta654" }` sin cookie (cookie C1),
  `GET /api/auth/me` con C1 y `GET /api/team` con O1 · Entonces los dos `POST /api/team` responden 201; antes de la baja, `ta`
  responde 200 con `empresa: "Empresa Prueba"` y `rol: "lector"` y `to` 200 con `empresa: "Otra Empresa"` y `rol: "editor"`;
  el `DELETE` responde 200; después de la baja, `ta` responde 410 con `error` = M2 y `to` 200 con `empresa: "Otra Empresa"`;
  el `accept` responde 201 con `Set-Cookie`; `auth/me` con C1 trae `user.role: "editor"` y `org.id` = la empresa de Olga; y
  `team` de O1 trae en `miembros` a `carla@prueba.test` e `invitaciones: []`
  · **Respuesta:** issue.md §Respuestas RF-08 · P1 y RF-25 · P2
  · **Integración:** estados (une RF-08 C27, C29, C30 · RF-09 C16, C17 · RF-06 C3 · RF-25 C19 · RN-08)
  · **Verifica:** `capabase_core/test/integracion-cuentas.test.ts` › «C22 · la invitación de otra empresa al mismo correo sobrevive a la baja de A»

- **No aplica: navegación** — la tanda no crea pantallas ni enlaces entre pantallas: el issue pide «Solo backend»
  (`issue.md:16`) y las pantallas a las que llevan los enlaces de los correos (`/acceso/verificar`, `/acceso/invitacion`,
  `/acceso/restablecer`, `/plataforma/alta`, `/configuracion/plan`) son de la tanda C (Spec §1.9 · recepción «Pedidos
  hermanos»). Lo único de pantalla, el mínimo de la pestaña de equipo de cada nicho, queda dentro de una sola pantalla
  (`01-spec-RF-08.md` C22). Que cada enlace lleve su token a la ruta de la API que lo consume lo miden C1–C4, C18, C20 y C22.

Camino de error y Regla D: los caminos de error son el 403 de C1, C11 y C19, el 401 de C3, C11, C12, C16 y C21, el 402 de C9
y C13, el 409 de C14, el 410 de C9, C16, C20 y C22, el 502 de C20 y los correos fallidos de C6, C14 y C20, todos con sus
mensajes literales de las specs de cada bloque. Sin pantalla nueva: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** ninguna escritura a una base real ni al orquestador: `FileStore` en carpeta temporal y `MemoryStore`,
  datos inventados (RO-45, RO-86). Ningún correo real: Brevo con `fetch` simulado y una clave falsa (issue «Notas»). C16, C21 y
  C22 prueban una baja (borrado irreversible en producción) solo sobre la carpeta temporal o la memoria; C21 prueba además lo
  que la baja **no** borra (cobros y bitácora de plataforma), que en producción queda guardado hasta la tarea `limpieza` de la
  tanda B (Respuesta RF-16 · P1).
- **Riesgo de seguridad:** C5, C14, C18 y C20 son la red contra una fuga de tokens entre bloques (registro del aviso, consola,
  correo y respuesta del alta de operador); C12 contra una ruta de la consola abierta a una sesión de empresa; C16, C21 y C22
  contra datos de una empresa que la baja deja atrás o datos de otra que borra; C21 contra correos de personas en la bitácora
  de plataforma que sobrevive a la baja.
- **Nivel esperado:** los dos tests son `bajo` por sí solos; `capabase_core/src/api/rutas.ts`, si se toca, es `alto`
  (`riesgo.reglas_proyecto` de `factory.config.json` · skill `reglas-proyecto` §revisor-riesgo: `src/api/**`). La tanda entera
  ya es **alto** por `auth/**`, `api/**`, `engine/**`, `datos/**`, `cuentas/**` y `plataforma/**`: nunca auto-merge.
- **S1** · Si al llegar a INT-1 el bloque 6 o el 7 no está en `listo`, C12–C14 y C18–C21 no se construyen ni se prueban y el PR
  los lista como pendientes con la causa del bloque (referencia de la fábrica §Tanda: un bloque bloqueado deja la tanda
  PARCIAL); C1–C11, C15 (sin `integracion-consola.test.ts`), C16, C17 y C22 siguen. Fuente: `01-spec-RF-15.md` §6 (sin el
  bloque 6 el 7 no se prueba) y `01-spec-RF-14.md` §4 (el ayudante `entrarComoOperador`).
- **S2** · El orden de los correos de C4 y C13 es el de los pasos, porque cada `emitir` espera su primer envío. Fuente:
  `01-spec-RF-25.md` S2.
- **S3** · `{fecha}` es «1 de diciembre de 2026» (los pasos ocurren el 1 de diciembre en Santiago, `formatDateLong`). Fuente:
  `01-spec-RF-30.md` C8 y su S1, aceptado en `issue.md:35`.
- **S4** · «Ana te invitó a Empresa Prueba» y «Olga te invitó a Otra Empresa»: `{invitador}` = nombre de quien invita, como en
  `01-spec-RF-08.md` C2.
- **S5** · Las 27 entradas `plataforma/` de C12 = 8 de RF-14 (5 de `plataforma/auth/` y las 3 de `plataforma/operators…`,
  Respuesta RF-14 · P1) + 3 de RF-15 + 15 de RF-16 + 1 de RF-17. Fuente: `01-spec-RF-14.md` C25, `01-spec-RF-15.md` §3,
  `01-spec-RF-16.md` C1 y `01-spec-RF-17.md` C16.
- **S6** · C1 lee `GET account` en el mismo instante que el alta (R1 y R2 en T): RF-11 no fija el redondeo de los días
  restantes entre dos instantes (`01-spec-RF-11.md` S9, aceptado en `issue.md:35`), así que C1 no lo mide.
- **S7** · El enlace de `cuenta_suspendida` lleva a `https://app.prueba.test/configuracion/plan` y su botón es «Abrir
  {producto}» (todo otro evento con enlace, Respuesta INT-1 · P6). Fuente: `01-spec-RF-16.md` C4 y `01-spec-RF-26.md` C15.
- **S8** · La foto de Olga en C16 se toma y se compara antes de cualquier llamada con O1 (una llamada con sesión puede cambiar
  el uso de su registro de `sesiones`). Fuente: `01-spec-RF-04.md` C8 (`ultimoUso`).
- **S9** · En C20 el token t1 se lee del cuerpo que el `fetch` simulado anotó aunque respondió 500: el adaptador `brevo` manda
  el correo completo y rechaza por el status (`01-spec-RF-26.md` C5 y C6); con eso `POST plataforma/operators` responde 502
  (`01-spec-RF-14.md` C29, que lo prueba con un doble que lanza).
- **S10** · En C21, `extend-trial` de 7 días vale sobre una cuenta en `prueba` (`01-spec-RF-16.md` C8) y `payments` no cambia
  la suscripción (`01-spec-RF-16.md` C9); el nombre de la acción en la bitácora es el de la ruta (`01-spec-RF-16.md` §3).

## 7. Preguntas abiertas
Ninguna. Las de la primera versión las respondió el issue en su primera ronda (P1, P2 y P3 → C10 y C12 y §4 sin los
`casos-*.ts`; P4 → RF-30; P5 → C15; P6 → C4, C13, C18 y C19; P7 → C5, C6, C14 y C18; P8 → C17; P9 → C7, C8, C13 y C19), y las
de la segunda ronda que tocan a esta spec quedan en C7, C17, C18, C19, C20, C21 y C22 (§2).

## 8. Fuera de la Spec
- Pruebas de las pantallas a las que llevan los enlaces de los correos y de la consola `/plataforma`: tanda C (Spec §1.9).
- Métodos del SDK `capabase_core/src/client.ts` para las rutas nuevas: los pide el diseño §14, no la Spec.
- Las Respuestas del issue que deciden producto (texto del botón por evento, correos con token sin reintento, `apagable` de
  cada evento, un solo enlace vigente y solo dentro de la misma empresa para invitaciones, borrado en la baja y conservación de
  cobros y bitácora de plataforma, 502 y `enlace` con `consola` en el alta de operador) no están en Spec §1.3, §1.5 ni §1.7:
  aquí se usan como manda la skill `spec-factory` §Respuestas; llevarlas a la Spec es de `smorales-ia`.
