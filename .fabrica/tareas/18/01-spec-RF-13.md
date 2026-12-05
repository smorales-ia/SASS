# Spec · tarea 18 · RF-13 · Solo lectura en cuenta suspendida (tanda A, bloque 5)

Estado: LISTA

- **Interfaz:** APP · **Tipo:** feat · **Scope:** fabrica-saas-documental · **Issue:** #18 (tanda, `· solo RF-13`) · **Tanda:** bloque 5/8 «planes, límites y estado» (RF-10, RF-11, RF-12, RF-13)

## 1. Objetivo
Cuando la suscripción de una empresa está `suspendida`, el motor rechaza con 402 `cuenta_suspendida` toda mutación de
trabajos, mantenedores, plantillas y equipo (salvo quitar personas), y deja disponible ver, descargar, exportar, ajustes
y lo demás. Así una cuenta impaga o con la prueba vencida no pierde nada y puede llevarse sus datos (RN-02), y la regla
vive en un solo lugar del núcleo. Solo motor y pruebas: la franja en pantalla es de la tanda C.

## 2. Contexto (fuentes)
- Spec §1.4 · **RF-13** (fila del mapa: línea 68, 1 línea; sin ⚠): 402 `cuenta_suspendida` con su texto literal en toda
  mutación de trabajos, mantenedores, plantillas y equipo (salvo quitar miembros); ver, descargar, exportar, ajustes,
  perfil de facturación y plan siguen disponibles; «la regla se aplica en un solo lugar del motor».
- Spec §1.1 · **RN-02** (nada se borra por falta de pago ni por fin de la prueba; suspendida = solo lectura, puede ver,
  descargar y exportar todo) · **RN-06** (textos fijos, sobrios).
- Spec §1.4 · **RF-11** (estados `prueba`, `activa`, `pago_pendiente`, `suspendida` con motivo) y su spec hermana
  `01-spec-RF-11.md` §3 (colección `suscripciones` con `estado` y `suspendidaPor`; única puerta
  `capabase_core/src/plataforma/suscripciones.ts`, su C14; franja `suspendida` con el mismo literal, su C7) ·
  **RF-12** (`miembros` = «personas + invitaciones pendientes»: de ahí S2). Mismo bloque 5.
- Spec §1.3 · **RF-08** y su spec `01-spec-RF-08.md` §3 NO líneas 86-87: deja a esta RF «el 402 `cuenta_suspendida` en
  mutaciones de equipo (→ #18 RF-13)». Rutas de equipo tras el bloque 4: `POST team`, `PATCH team/:id`,
  `DELETE team/:id`, `POST team/:id/reset-link`, `POST team/invitations/:id/resend`, `DELETE team/invitations/:id`.
- Spec §1.2 · **RF-03** y `01-spec-RF-03.md` §3: tabla `RUTAS` de `capabase_core/src/api/rutas.ts` (`metodo`, `patron`,
  `sesion`) con las rutas de hoy de `jobs`, `catalogs` y `templates`.
- `01-spec-RF-10.md` §3 NO línea 63 y `01-spec-RF-11.md` §3 NO líneas 65-66 dejan la regla de solo lectura a esta RF
  (`→ #18 RF-13`): está en el SÍ. `01-spec-RF-27.md` S6 da por hecho que las preferencias de avisos siguen editables con
  la cuenta suspendida: esta spec lo mide en C4.
- Diseño de apoyo (no es la Spec; el issue lo da como supuesto; si choca, manda la Spec):
  `capa_estructura_sass/01-diseno-construccion.md` §7.2 (tabla de estados: `suspendida` = «ver, descargar y exportar;
  ajustes, equipo (solo quitar) y plan»; «toda mutación de `jobs`, `catalogs`, `templates` y `team` (salvo quitar
  miembros) responde 402») y §16 («Exportar y borrar siguen funcionando también en cuentas suspendidas», ver P4).
- Código medido: `capabase_core/src/util/misc.ts:76-80` (`HttpError(status, message, code)`),
  `capabase_core/src/api/handler.ts:228` (un `HttpError` sale como `{ error, code }` con su status) y
  `capabase_core/src/engine/capabase.ts` (cada mutación de los cuatro grupos es un método del motor con `requireRole`;
  `feedback` y `compare` también escriben en el trabajo, líneas 1161-1164 y 1233-1234).
- ADR-002 (lo común va al núcleo) · ADR-034 (capa estructural propia) · RO-26 (pnpm desde la raíz) · RO-86 (datos
  inventados, nunca `idea_base/`) · RO-45 (`.data/` nunca se sube).
- Skill `reglas-proyecto`: prueba del núcleo en `capabase_core/test/` (gana sobre los tests co-ubicados de la skill
  `spec-factory`; se reporta); `src/engine/**` y `src/api/**` son riesgo alto.
- Issue #18, Notas (`issue.md:16`): «Solo backend: API, motor y pruebas» · «capabase.ts delega … y no crece».
- Pedido: sin adjuntos. Respuestas: el issue trae la sección vacía.

## 3. Alcance
**SÍ**
- Con la suscripción de la empresa de la sesión en `estado: "suspendida"` (cualquier `suspendidaPor`), estas
  mutaciones responden 402 con cuerpo `{ "error": "Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir
  generando documentos, activa un plan.", "code": "cuenta_suspendida" }` y no cambian nada:
  - trabajos: toda ruta de `RUTAS` con método distinto de GET cuyo patrón empieza por `jobs` (hoy 13: `POST jobs`,
    `PATCH jobs/:id`, `DELETE jobs/:id`, `POST jobs/:id/files`, `DELETE jobs/:id/files/:archivo`,
    `POST jobs/:id/folder/import`, `POST jobs/:id/process`, `PATCH jobs/:id/fields`, `POST jobs/:id/approve`,
    `POST jobs/:id/regenerate`, `POST jobs/:id/cancel`, `POST jobs/:id/feedback`, `POST jobs/:id/compare`);
  - mantenedores: las de `catalogs` (`POST catalogs/:catalogo`, `PATCH` y `PUT catalogs/:catalogo/:id`,
    `DELETE catalogs/:catalogo/:id`);
  - plantillas: las de `templates` (`PUT`, `POST` y `DELETE templates/:id/docx`);
  - equipo: las de `team` salvo `DELETE team/:id` y `DELETE team/invitations/:id` (`POST team`, `PATCH team/:id`,
    `POST team/:id/reset-link`, `POST team/invitations/:id/resend`).
- El 402 sale con la sesión válida y un rol que alcanza para la acción, sin importar el estado del trabajo (p. ej. un
  trabajo ya `generada`) ni el contenido del cuerpo, salvo lo que el handler necesita leer antes del motor (el archivo de
  un formulario).
- Una mutación rechazada no envía correos ni avisos (`reset-link`, `resend` y `POST team` no llaman a `Correo.enviar`).
- Con la cuenta `suspendida` siguen respondiendo como hoy: toda ruta GET (ver, descargar archivos y salidas,
  `GET org/export`, `GET account`, `GET plans`), `PATCH settings` (ajustes), `PATCH auth/profile`,
  `PUT notifications/preferences`, `DELETE team/:id` (quitar a una persona), `DELETE team/invitations/:id` (anular una
  invitación pendiente, S2) y `DELETE org`.
- Con la suscripción en `prueba`, `activa` o `pago_pendiente`, ninguna de esas mutaciones responde 402
  `cuenta_suspendida`; al volver de `suspendida` a `activa` la siguiente mutación funciona sin reiniciar (el estado se lee
  en cada mutación).
- La regla vive en el motor, no en el handler: llamar al método del motor directamente (sin pasar por `createHandlers`)
  con una sesión de una empresa suspendida rechaza igual.
- La regla y su texto están en un solo lugar: un módulo nuevo `capabase_core/src/plataforma/solo-lectura.ts` que lee el
  estado por la puerta de RF-11 (`capabase_core/src/plataforma/suscripciones.ts`) y que las mutaciones de los cuatro
  grupos llaman; el texto literal aparece una sola vez en `capabase_core/src` (la franja `suspendida` de RF-11 lo
  importa en vez de repetirlo).

**NO**
- La colección `suscripciones`, sus estados, `GET account` y la franja `suspendida` (→ #18 RF-11 · Spec §1.4,
  `01-spec-RF-11.md` §3 SÍ, mismo bloque 5): aquí solo se lee el estado.
- Cambiar el estado de una cuenta: suspender o reactivar desde la consola (→ #18 RF-16 · Spec §1.5 · `issue.md:14`,
  bloque 7); fin de prueba, impago y cancelación (Spec §1.6 RF-18…RF-24 y §1.7 RF-28, tanda B sin número de issue,
  recepción «Pedidos hermanos»). Las pruebas fijan el estado directo en la colección.
- Los 402 `limite_trabajos` y `limite_miembros` (→ #18 RF-12 · Spec §1.4 · `issue.md:14`, mismo bloque 5) y el 403
  «Confirma tu correo para continuar» (→ #18 RF-06 · Spec §1.3, `01-spec-RF-06.md`, bloque 4).
- La sesión de soporte de solo lectura (→ #18 RF-17 · Spec §1.5 · `issue.md:14`, bloque 7): es otra regla (rol efectivo
  lector), no esta.
- Rutas de perfil de facturación y de plan (`account/billing-profile`, `account/subscribe`, `account/change-plan`…: Spec
  §1.6, tanda B sin número de issue): no existen aún; como no son de los cuatro grupos, esta regla no las toca.
- Detener los procesos de un trabajo que ya estaban en curso al suspender, ni la purga de retención actual (no son una
  petición de la persona; la purga no es «por falta de pago»).
- Pantallas: la franja y el manejo del 402 en la app de cada nicho (Spec §1.9 RF-40, tanda C sin número; el issue pide
  «Solo backend»). Métodos del SDK `capabase_core/src/client.ts` y `capabase_core/docs/CONTRATO-UI.md` (§8).
- Rutas nuevas o cambios en `capabase_core/src/api/rutas.ts` y `capabase_core/src/api/handler.ts`: el handler ya
  serializa `{ error, code }` con el status del `HttpError`.
- Editar `capausuario_nicho_*/app/api/[...path]/route.ts` (skill `reglas-proyecto`), los tests existentes (incluidos los
  de bloques cerrados), dependencias nuevas o refactor de otras funciones de `capabase.ts`.

## 4. Archivos a tocar
| Ruta | Acción | Qué |
|---|---|---|
| `capabase_core/src/plataforma/solo-lectura.ts` | crear | el texto literal, el código `cuenta_suspendida` y la función que, con la sesión, lee el estado (por `plataforma/suscripciones.ts`) y lanza el `HttpError(402, …)` |
| `capabase_core/src/engine/capabase.ts` | modificar | cada método de mutación de trabajos, mantenedores, plantillas y equipo (salvo quitar persona y anular invitación) llama a esa función al empezar; sin lógica de estado aquí |
| `capabase_core/src/cuentas/invitaciones.ts` | modificar | (lo crea RF-08, bloque 4) solo si `POST team`, `reset-link` o `resend` no pasan por un método de `capabase.ts`: la misma llamada al empezar |
| `capabase_core/src/plataforma/cuenta.ts` | modificar | (lo crea RF-11, mismo bloque) solo para importar el texto de `solo-lectura.ts` en la franja `suspendida` en vez de repetirlo |
| `capabase_core/test/solo-lectura.test.ts` | crear | pruebas de C1…C7 |

## 5. Criterios de aceptación
**Estándar** (toda tarea; los mide `node scripts/fabrica/alcance.mjs verificar 18`; no se repiten abajo):
CE1 el diff solo trae archivos de §4 y de la carpeta de la tarea · CE2 ninguna línea agregada con un
secreto · CE3 `brain:check` sin errores · CE4 no aplica (no toca plantillas copia de producción).

**Del cambio** (datos inventados). Partida común «E»: `Capabase` armado como la matriz de RF-03
(`capabase_core/test/aislamiento.test.ts`: pack de prueba con un mantenedor, una plantilla fija y un tipo de cotejo,
carpeta temporal, `LocalStorage`, `LocalGateway`, `secret: "s"`) con `MemoryStore` y un doble de `Correo.enviar`
(`CapabaseConfig.correo`, RF-26) que cuenta sus llamadas. Mientras la suscripción está en `prueba`: «Empresa Prueba»
creada con `POST /api/auth/register` (admin `admin@prueba.test`, con `correoVerificado: true` puesto directo en `users`);
un editor `editor@prueba.test` (insertado en `users` con `hashPassword`); una invitación pendiente a
`pendiente@prueba.test` creada con `POST /api/team`; un trabajo con un archivo subido y procesado hasta `generada` (con
una salida); un ítem del mantenedor; y una copia Word propia de la plantilla fija subida con `PUT templates/:id/docx`.
«Suspender» = `app.store.paraEmpresa(<id de la empresa>).collection("suscripciones").update(<id>, (x) => { x.estado =
"suspendida"; x.suspendidaPor = "operador"; })`. Sesiones por `POST /api/auth/login`; llamadas por `createHandlers(app)`
con `Request` estándar. «402 de RF-13» = status 402 y cuerpo JSON igual (`toEqual`) a
`{ "error": "Tu cuenta está suspendida: puedes ver y exportar tus datos. Para seguir generando documentos, activa un plan.", "code": "cuenta_suspendida" }`.
«Foto de E» = los registros de la empresa en `jobs`, `catalog_items` y `users`, sus invitaciones pendientes (`GET team`
→ `invitaciones`) y los bytes de `GET templates/:id/docx`.

- **C1** · Dado E suspendida, la sesión del admin y la foto de E · Cuando la prueba toma de `RUTAS` cada entrada con
  `sesion: true`, `metodo` ≠ `GET`, primer segmento del `patron` en `jobs`, `catalogs`, `templates` o `team`, salvo
  `DELETE team/:id` y `DELETE team/invitations/:id`, y la llama con los ids de E (el trabajo, su archivo, el ítem, la
  plantilla fija, el editor, la invitación) y un cuerpo válido (JSON o el formulario con un `.docx` donde la ruta pide
  archivo) · Entonces cada una responde el 402 de RF-13; la lista llamada incluye las 24 rutas de §3 SÍ (con los bloques
  1 y 4 construidos); una ruta de esa lista para la que la prueba no tiene ids ni cuerpo hace fallar la prueba; la foto
  de E es igual (`toEqual`) a la de antes; y el doble de correo no se llamó
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C1 · cuenta suspendida: toda mutación de trabajos, mantenedores, plantillas y equipo responde 402»
- **C2** · Dado E suspendida y la sesión de `editor@prueba.test` · Cuando llama `POST /api/jobs` con
  `{ "templateId": "<la plantilla fija>" }` y `POST /api/catalogs/<mantenedor>` con un ítem válido · Entonces ambas
  responden el 402 de RF-13 y la empresa sigue con 1 trabajo y 1 ítem
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C2 · el editor también recibe 402»
- **C3** · Dado E suspendida y la sesión del admin · Cuando llama `GET /api/jobs`, `GET /api/jobs/<id>`,
  `GET /api/jobs/<id>/files/<archivo>?download=1`, `GET /api/jobs/<id>/outputs/<salida>?format=docx&download=1`,
  `GET /api/org/export`, `GET /api/catalogs/<mantenedor>`, `GET /api/templates`, `GET /api/templates/<id>/docx`,
  `GET /api/team`, `GET /api/settings`, `GET /api/account` y `GET /api/plans` · Entonces cada una responde 200; la del
  archivo trae los mismos bytes que se subieron, la de la salida un cuerpo no vacío, `GET /api/org/export` un zip
  (`Content-Type: application/zip`) y `GET /api/account` `estado: "suspendida"`
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C3 · cuenta suspendida: ver, descargar y exportar siguen»
- **C4** · Dado E suspendida y la sesión del admin · Cuando llama, en este orden, `PATCH /api/settings` con
  `{ "orgName": "Empresa Prueba Dos" }`, `PATCH /api/auth/profile` con `{ "name": "Admin Prueba" }`,
  `PUT /api/notifications/preferences` con `{ "correo": { "trabajo_listo": false } }`,
  `DELETE /api/team/invitations/<id de la invitación>` y `DELETE /api/team/<id del editor>` · Entonces las cinco
  responden 200 (ninguna con `code: "cuenta_suspendida"`); después `GET /api/settings` trae `name: "Empresa Prueba Dos"`
  y `GET /api/team` ya no trae al editor ni a la invitación
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C4 · ajustes, perfil, avisos y quitar personas siguen»
- **C5** · Dado E suspendida y la sesión del admin · Cuando llama `DELETE /api/org` con
  `{ "confirmacion": "Empresa Prueba" }` · Entonces responde 200 `{ "ok": true }` y `orgs` ya no tiene la empresa
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C5 · dar de baja la empresa sigue disponible»
- **C6** · Dado E con la suscripción fijada directo, un caso por estado, en `prueba`, `activa` y `pago_pendiente`, y la
  sesión del admin · Cuando llama `POST /api/jobs` con `{ "templateId": "<la plantilla fija>" }` y
  `POST /api/catalogs/<mantenedor>` con un ítem válido · Entonces ambas responden 201 en los tres estados; y dado E
  suspendida, tras un `POST /api/jobs` que responde el 402 de RF-13, cuando la suscripción pasa a `activa` directo en la
  colección, el siguiente `POST /api/jobs` responde 201 sin crear un `Capabase` nuevo
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C6 · solo el estado suspendida bloquea y se lee en cada mutación»
- **C7** · Dado E suspendida y `session` = la sesión del admin que devuelve `await app.login("admin@prueba.test", <su
  contraseña>)` · Cuando se llama directo al motor `app.createJob(session, { templateId: "<la plantilla fija>" })` y
  `app.createCatalogItem(session, "<mantenedor>", <ítem válido>)` · Entonces ambas promesas rechazan con un `HttpError`
  de `status` 402, `code` `"cuenta_suspendida"` y `message` igual al texto del 402 de RF-13, y la empresa sigue con 1
  trabajo y 1 ítem
  · **Verifica:** `capabase_core/test/solo-lectura.test.ts` › «C7 · la regla está en el motor, no en el handler»
- **C8** · Dado el cambio construido (bloque 5 completo, con RF-11) · Cuando se corre desde la raíz
  `grep -rn "Tu cuenta está suspendida: puedes ver y exportar tus datos" capabase_core/src | wc -l` · Entonces imprime
  `1`, y `grep -rln "Tu cuenta está suspendida: puedes ver y exportar tus datos" capabase_core/src` imprime solo
  `capabase_core/src/plataforma/solo-lectura.ts` (hoy ambos no encuentran nada: medido con Grep sobre `capabase_core/src`)
  · **Verifica:** los dos comandos (grep y no vitest: mide que la regla y su texto viven en un solo lugar, RF-13)
- **C9** · Dado el cambio completo · Cuando se corren `pnpm --filter @capabase/core test` y
  `pnpm --filter capausuario_nicho_juridico test` desde la raíz · Entonces ambos terminan con código 0 (las cuentas de las
  pruebas existentes quedan en `prueba` y siguen pudiendo mutar)
  · **Verifica:** los dos comandos (antes, `test -d node_modules || pnpm install --frozen-lockfile`; skill `reglas-proyecto`)

Camino de error y Regla D: el camino de error es el 402 de RF-13 con su texto literal (C1, C2, C7). No hay pantalla en
esta RF: el feedback de progreso no aplica.

## 6. Riesgos y supuestos
- **Riesgo de datos:** esta RF no escribe en la base: solo lee el estado de la suscripción en cada mutación de los cuatro
  grupos. Una lectura por `plataforma/suscripciones.ts` de una empresa sin suscripción la crea en `prueba` (RF-11 C12):
  esa escritura es de RF-11, y en producción ocurre en la primera mutación de cada empresa existente si antes nadie pidió
  `GET account`. Ninguna prueba escribe en una base real ni llama al orquestador: `MemoryStore`, carpeta temporal y
  correo doble, con datos inventados (RO-86, RO-45).
- **Riesgo de servicio:** un error en la regla deja a todas las empresas sin poder crear trabajos (402 o 500 en cada
  mutación). En esta tanda ninguna empresa real queda `suspendida` (solo la consola de RF-16 o la tanda B cambian el
  estado), y C6 y C9 comprueban que `prueba`, `activa` y `pago_pendiente` siguen mutando.
- **Riesgo de seguridad:** el 402 no revela datos (cuerpo fijo); con la cuenta suspendida una sesión de B que pide una
  mutación con un id de A puede recibir 402 en vez de 404, lo que tampoco dice si ese id existe (RN-01).
- **Nivel esperado: alto.** Toca `capabase_core/src/engine/capabase.ts` y crea `capabase_core/src/plataforma/**`
  (`riesgo.reglas_proyecto` de `factory.config.json`; skill `reglas-proyecto` §revisor-riesgo); `cuentas/**` también es
  alto. Ya es el máximo; nunca auto-merge.
- **Dependencia de bloques:** C1 llama las rutas de equipo de RF-08 (bloque 4) y C4 la de preferencias de RF-27
  (bloque 3); si uno quedó PARCIAL, la lista de C1 sale de `RUTAS` igual y C4 usa solo las rutas que existen. C3, C6 y
  C8 dependen de RF-11 en el mismo bloque (`GET account`, la colección y la franja).
- **Choque a cuidar en el bloque 5:** la franja `suspendida` de RF-11 (su C7) usa el mismo texto; C8 exige que esté
  escrito una sola vez, así que `plataforma/cuenta.ts` lo importa de `solo-lectura.ts`. No cambia ningún criterio de RF-11.
- **S1** · Campos del registro de suscripción `estado` y `suspendidaPor`: `01-spec-RF-11.md` §3 SÍ y diseño §3.
- **S2** · «Salvo quitar miembros» incluye anular una invitación pendiente (`DELETE team/invitations/:id`): la misma §1.4
  cuenta como miembros a «personas + invitaciones pendientes» (RF-12), y el diseño §7.2 dice «equipo (solo quitar)».
  Ver P1.
- **S3** · «Toda mutación de trabajos» = toda ruta de `jobs` que no es GET, también `feedback` y `compare`: ambas
  escriben en el trabajo (`capabase.ts:1163` y `capabase.ts:1234`). Igual `DELETE jobs/:id` (ver P4).
- **S4** · Lo que no es de los cuatro grupos sigue sin cambios (sesiones, contraseña, verificación, avisos, ajustes,
  perfil, `DELETE org`): RF-13 nombra solo esos cuatro y lista «ajustes, perfil de facturación y plan» entre lo que sigue.
- **S5** · El 402 no depende del estado del trabajo ni del cuerpo (§3 SÍ): RF-13 dice «toda mutación … responde 402» sin
  excepciones por estado. El orden frente al 403 de rol y frente a los 402 de RF-12 no lo fija la Spec (P2, P3): las
  pruebas usan roles que alcanzan y empresas bajo sus límites.
- **S6** · Solo `estado: "suspendida"` bloquea; `prueba` con `pruebaHasta` ya pasado sigue mutando hasta que la tarea
  `prueba` de la tanda B la suspenda (RF-11 S6).

## 7. Preguntas abiertas
- P1 · ¿Anular una invitación pendiente (`DELETE team/invitations/:id`) cuenta como «quitar miembros» y sigue disponible
  con la cuenta suspendida (S2), o se bloquea como las demás mutaciones de equipo? · **Bloquea:** no (S2 sale de la
  definición de miembros de RF-12) · **Se resuelve con:** Spec §1.4 RF-13.
- P2 · Un lector de una empresa suspendida que intenta crear un trabajo: ¿403 «Tu rol no permite esta acción» o 402
  `cuenta_suspendida`? · **Bloquea:** no (ningún Cn lo fija) · **Se resuelve con:** Spec §1.4 RF-13.
- P3 · Una empresa suspendida y además sobre su límite de trabajos: ¿402 `cuenta_suspendida` o 402 `limite_trabajos`? ·
  **Bloquea:** no (ningún Cn lo fija) · **Se resuelve con:** Spec §1.4 RF-12 y RF-13.
- P4 · El diseño §16 dice que «borrar» sigue funcionando en cuentas suspendidas (Ley 21.719); RF-13 bloquea «toda
  mutación de trabajos», incluido `DELETE jobs/:id`. Manda la Spec: se bloquea, y dar de baja la empresa completa sigue
  (C5). ¿Se quiere permitir borrar un trabajo suelto? · **Bloquea:** no · **Se resuelve con:** Spec §1.4 RF-13 y §1.1 RN-02.

## 8. Fuera de la Spec
- Una fila de bitácora por cada mutación rechazada: la Spec no la pide.
- Que el SDK (`capabase_core/src/client.ts`) exponga el `code` del error y el contrato de interfaz lo documente: lo pide
  el diseño §14 para las pantallas, no la Spec; el issue acota la tanda a «API, motor y pruebas».
